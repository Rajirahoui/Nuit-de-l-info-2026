// Cœur de la commande GreenSkill (#89, #90), testable sans processus : cli.ts ne fait que l'appeler.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ResultatContrat } from "./contrat";

// Import par URL : Node (retrait des types, sans résolution d'extension) charge les .ts directement ; TypeScript garde les types.
const charger = (chemin: string) => import(new URL(chemin, import.meta.url).href);
const { analyser } = (await charger("./analyse.ts")) as typeof import("./analyse");
const { doitAnalyser, estIgnoree, versContrat } = (await charger("./contrat.ts")) as typeof import("./contrat");
const { listerFichiers } = (await charger("./fichiers.ts")) as typeof import("./fichiers");

export type Sortie = { texte: string; code: 0 | 1 };

const lire = (chemin: string) => readFileSync(chemin, "utf8").replaceAll("\r\n", "\n");

/** Analyse les cibles (ou src/) : le JSON du skill avec --json, sinon un résumé lisible. */
export function analyserCibles(cibles: string[], racine: string, json: boolean, maintenant = () => new Date()): Sortie {
  let chemins: string[];
  try {
    chemins = listerFichiers(cibles, racine, doitAnalyser);
  } catch (e) {
    return { texte: `GreenSkill : ${(e as Error).message}\n`, code: 1 };
  }
  const fichiers = chemins.map((chemin) => ({ chemin, contenu: lire(join(racine, chemin)) }));
  const ignoree = estIgnoree(join(racine, ".greenskill", "statuts.json"));
  const rapport = analyser(fichiers, ignoree);
  const resultat: ResultatContrat = versContrat(rapport, maintenant().toISOString());
  if (json) return { texte: JSON.stringify(resultat, null, 2) + "\n", code: 0 };
  const lignes = [`GreenSkill : ${resultat.score}/100, note ${resultat.note}, ${fichiers.length} fichiers analysés.`];
  // Une détection ignorée (statut posé par le skill) reste listée, marquée : elle sort seulement du score.
  resultat.detections.forEach((d, i) =>
    lignes.push(`  [${d.severite}] ${d.fichier}:${d.ligne} ${d.message} (×${d.occurrences})${ignoree(rapport.detections[i]) ? " — ignorée" : ""}`),
  );
  return { texte: lignes.join("\n") + "\n", code: 0 };
}

/**
 * Démo avant/après (#90) : analyse les deux fixtures, écrit chaque résultat puis le rapport, une seconde d'écart,
 * pour que l'historique du rapport montre C → A. `executerRapport` : la fonction `executer` de rapport.mjs.
 */
export function rejouerDemo(racine: string, executerRapport: (dossier: string) => unknown, maintenant = () => Date.now()): Sortie {
  const dossier = join(racine, ".greenskill-demo");
  rmSync(dossier, { recursive: true, force: true });
  mkdirSync(join(dossier, ".greenskill"), { recursive: true });
  const t0 = maintenant();
  const notes = ["avant", "apres"].map((etape, i) => {
    const contenu = lire(join(racine, "outils", "greenskill", "tests", "fixtures", `demo-${etape}.txt`));
    const resultat = versContrat(analyser([{ chemin: `demo/${etape}.ts`, contenu }]), new Date(t0 + i * 1000).toISOString());
    writeFileSync(join(dossier, ".greenskill", "resultat.json"), JSON.stringify(resultat, null, 2) + "\n");
    executerRapport(dossier);
    return `${resultat.score}/100 (${resultat.note})`;
  });
  return { texte: `Démo GreenSkill : avant ${notes[0]} → après ${notes[1]}. Rapport : .greenskill-demo/rapport-greenskill.html\n`, code: 0 };
}
