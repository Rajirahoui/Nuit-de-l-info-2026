// Fichiers à analyser (#89) : tout src/ par défaut, ou les cibles données (fichiers ou dossiers).
// Aucun import à l'exécution : cli.ts est lancé par Node avec le retrait des types, sans résolution d'extension.
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

type Filtre = (chemin: string) => boolean;

const versSlash = (chemin: string) => chemin.split(sep).join("/").replaceAll("\\", "/");

function parcourir(dossier: string, racine: string, garder: Filtre): string[] {
  return readdirSync(dossier, { withFileTypes: true }).flatMap((e) => {
    const chemin = join(dossier, e.name);
    const rel = versSlash(relative(racine, chemin));
    if (e.isDirectory()) return garder(`${rel}/x.ts`) ? parcourir(chemin, racine, garder) : [];
    return garder(rel) ? [rel] : [];
  });
}

/**
 * Chemins relatifs (avec des /) du code à analyser, triés et sans doublon.
 * `garder` : le filtre du code analysable (doitAnalyser de contrat.ts).
 */
export function listerFichiers(cibles: string[], racine: string, garder: Filtre): string[] {
  const chemins = (cibles.length ? cibles : ["src"]).flatMap((cible) => {
    // « src\app » tapé sous Windows doit aussi marcher sous Linux (CI, VPS).
    const absolu = join(racine, ...cible.replaceAll("\\", "/").split("/"));
    if (!existsSync(absolu)) throw new Error(`Introuvable : ${cible}`);
    if (statSync(absolu).isFile()) {
      const rel = versSlash(relative(racine, absolu));
      if (!garder(rel)) throw new Error(`Pas du code JS/TS analysable : ${cible}`);
      return [rel];
    }
    return parcourir(absolu, racine, garder);
  });
  return [...new Set(chemins)].sort((a, b) => a.localeCompare(b));
}
