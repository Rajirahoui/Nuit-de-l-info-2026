// GreenSkill #30 : aucun écran du casino n'embarque le musée (donnees/inventions et ses JSON).
// Les pages n'envoient déjà que les champs utiles ; ce test vérifie que le code des écrans ne ramène pas
// tout le reste par ses imports. On suit les imports de chaque composant client, comme le fait le navigateur.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = path.join(process.cwd(), "src");
const DIRECTIVE = /^\s*(?:\/\/[^\n]*\n\s*)*["']use (client|server)["']/;
// import … from "x" / export … from "x" / import "x" ; le groupe 1 est ce qui est importé, le groupe 2 le module.
const IMPORT = /(?:^|\n)\s*(?:import|export)\s+(?:([^"';]*?)\s+from\s+)?["']([^"']+)["']/g;

const lire = (fichier: string) => readFileSync(fichier, "utf8");
const directive = (fichier: string) => DIRECTIVE.exec(lire(fichier))?.[1];

/** Vrai si l'import disparaît à la compilation : `import type …`, ou seulement des `type X` entre accolades. */
function seulementDesTypes(importe: string | undefined): boolean {
  if (importe === undefined) return false;
  if (/^type\b/.test(importe)) return true;
  const accolades = /^\{([^}]*)\}$/.exec(importe.trim());
  return accolades !== null && accolades[1].split(",").every((nom) => nom.trim() === "" || /^type\b/.test(nom.trim()));
}

function resoudre(depuis: string, module: string): string | undefined {
  const base = module.startsWith("@/") ? path.join(SRC, module.slice(2)) : path.resolve(path.dirname(depuis), module);
  return [base, `${base}.ts`, `${base}.tsx`].find((candidat) => existsSync(candidat) && /\.(ts|tsx|json)$/.test(candidat));
}

/** Tous les fichiers de l'appli que le navigateur charge avec cet écran. Une action serveur n'est qu'une référence : on ne la suit pas. */
function charges(ecran: string): string[] {
  const vus = new Set<string>();
  const aVoir = [ecran];
  for (let fichier = aVoir.pop(); fichier; fichier = aVoir.pop()) {
    if (vus.has(fichier)) continue;
    vus.add(fichier);
    if (fichier.endsWith(".json")) continue;
    for (const [, importe, module] of lire(fichier).matchAll(IMPORT)) {
      if (!/^(\.|@\/)/.test(module) || seulementDesTypes(importe)) continue;
      const cible = resoudre(fichier, module);
      if (cible && directive(cible) !== "server") aVoir.push(cible);
    }
  }
  return [...vus].map((fichier) => path.relative(SRC, fichier).split(path.sep).join("/"));
}

function fichiersDe(dossier: string): string[] {
  return readdirSync(dossier, { withFileTypes: true }).flatMap((entree) => {
    const chemin = path.join(dossier, entree.name);
    return entree.isDirectory() ? fichiersDe(chemin) : [chemin];
  });
}

const ECRANS = [...fichiersDe(path.join(SRC, "app/casino")), path.join(SRC, "app/machine-404.tsx")]
  .filter((fichier) => /\.tsx$/.test(fichier) && !/\.test\./.test(fichier) && directive(fichier) === "client")
  .map((fichier) => path.relative(SRC, fichier).split(path.sep).join("/"));

describe("écrans du casino", () => {
  it("le test regarde bien tous les écrans", () => {
    expect(ECRANS.sort()).toEqual([
      "app/casino/blackjack/table.tsx",
      "app/casino/bluff/jeu.tsx",
      "app/casino/bouton-son.tsx",
      "app/casino/cadre.tsx",
      "app/casino/collection/tirage.tsx",
      "app/casino/course/course.tsx",
      "app/casino/jackpot/machine.tsx",
      "app/casino/roulette/roulette.tsx",
      "app/machine-404.tsx",
    ]);
  });

  it("suit les imports, sauf les types et les actions serveur", () => {
    const course = charges(path.join(SRC, "app/casino/course/course.tsx"));
    expect(course).toContain("app/casino/course/etat.ts");
    expect(course).toContain("lib/jeux/refus.ts");
    expect(course).not.toContain("lib/jeux/course/actions.ts"); // "use server" : une référence, pas du code
    expect(course).not.toContain("lib/cartes/collection.ts"); // importé pour un type seulement
  });

  it.each(ECRANS)("%s n'embarque pas le musée", (ecran) => {
    const musee = charges(path.join(SRC, ecran)).filter((fichier) => fichier.startsWith("lib/donnees/"));
    expect(musee).toEqual([]);
  });
});
