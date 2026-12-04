// Ligne de commande GreenSkill : npm run greenskill [-- --json] [dossier…]
// Lit le code du repo (src/ par défaut), lance le détecteur, écrit le résultat au format du skill.
// Lancé par Node avec le retrait des types (--experimental-strip-types) : pas d'étape de build.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

type Analyse = typeof import("./analyse");
type Contrat = typeof import("./contrat");

// Import par URL : Node charge le .ts directement, TypeScript garde les types ci-dessus.
const { analyser } = (await import(new URL("./analyse.ts", import.meta.url).href)) as Analyse;
const { doitAnalyser, estIgnoree, versContrat } = (await import(new URL("./contrat.ts", import.meta.url).href)) as Contrat;

function lister(dossier: string, racine: string): string[] {
  return readdirSync(dossier, { withFileTypes: true }).flatMap((e) => {
    const chemin = join(dossier, e.name);
    const rel = relative(racine, chemin).split(sep).join("/");
    if (e.isDirectory()) return doitAnalyser(`${rel}/x.ts`) ? lister(chemin, racine) : [];
    return doitAnalyser(rel) ? [rel] : [];
  });
}

const args = process.argv.slice(2);
const json = args.includes("--json");
const dossiers = args.filter((a) => !a.startsWith("--"));
const racine = process.cwd();

const fichiers = (dossiers.length ? dossiers : ["src"])
  .flatMap((d) => lister(join(racine, d), racine))
  .sort((a, b) => a.localeCompare(b))
  .map((chemin) => ({ chemin, contenu: readFileSync(join(racine, chemin), "utf8").replaceAll("\r\n", "\n") }));

const ignoree = estIgnoree(join(racine, ".greenskill", "statuts.json"));
const resultat = versContrat(analyser(fichiers, ignoree), new Date().toISOString());

if (json) {
  process.stdout.write(JSON.stringify(resultat, null, 2) + "\n");
} else {
  console.log(`GreenSkill : ${resultat.score}/100, note ${resultat.note}, ${fichiers.length} fichiers analysés.`);
  for (const d of resultat.detections) {
    console.log(`  [${d.severite}] ${d.fichier}:${d.ligne} ${d.message} (×${d.occurrences})`);
  }
}
