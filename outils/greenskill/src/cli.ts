// Ligne de commande GreenSkill : npm run greenskill [-- --json] [fichier|dossier…] | npm run greenskill -- --demo
// Lit le code du repo (src/ par défaut, ou les cibles données), lance le détecteur, écrit le résultat au format du skill.
// --demo : rejoue la démo avant/après de #90 (fixtures .txt) et produit .greenskill-demo/rapport-greenskill.html.
// Lancé par Node avec le retrait des types (--experimental-strip-types) : pas d'étape de build.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Analyse = typeof import("./analyse");
type Contrat = typeof import("./contrat");
type Fichiers = typeof import("./fichiers");
type Rapport = { executer: (racine: string) => unknown };

// Import par URL : Node charge le .ts directement, TypeScript garde les types ci-dessus.
const charger = (chemin: string) => import(new URL(chemin, import.meta.url).href);
const { analyser } = (await charger("./analyse.ts")) as Analyse;
const { doitAnalyser, versContrat } = (await charger("./contrat.ts")) as Contrat;
const { listerFichiers } = (await charger("./fichiers.ts")) as Fichiers;

const args = process.argv.slice(2);
const json = args.includes("--json");
const racine = process.cwd();
const lire = (chemin: string) => readFileSync(chemin, "utf8").replaceAll("\r\n", "\n");

if (args.includes("--demo")) {
  // Avant puis après, une seconde d'écart : le rapport garde les deux dans son historique.
  const { executer } = (await charger("../../../.claude/skills/greenskill-analyser/rapport.mjs")) as Rapport;
  const dossier = join(racine, ".greenskill-demo");
  rmSync(dossier, { recursive: true, force: true });
  mkdirSync(join(dossier, ".greenskill"), { recursive: true });
  const t0 = Date.now();
  const notes = ["avant", "apres"].map((etape, i) => {
    const contenu = lire(new URL(`../tests/fixtures/demo-${etape}.txt`, import.meta.url).pathname.replace(/^\/(\w:)/, "$1"));
    const resultat = versContrat(analyser([{ chemin: `demo/${etape}.ts`, contenu }]), new Date(t0 + i * 1000).toISOString());
    writeFileSync(join(dossier, ".greenskill", "resultat.json"), JSON.stringify(resultat, null, 2) + "\n");
    executer(dossier);
    return `${resultat.score}/100 (${resultat.note})`;
  });
  console.log(`Démo GreenSkill : avant ${notes[0]} → après ${notes[1]}. Rapport : .greenskill-demo/rapport-greenskill.html`);
  process.exit(0);
}

let chemins: string[];
try {
  chemins = listerFichiers(args.filter((a) => !a.startsWith("--")), racine, doitAnalyser);
} catch (e) {
  console.error(`GreenSkill : ${(e as Error).message}`);
  process.exit(1);
}
const fichiers = chemins.map((chemin) => ({ chemin, contenu: lire(join(racine, chemin)) }));
const resultat = versContrat(analyser(fichiers), new Date().toISOString());

if (json) {
  process.stdout.write(JSON.stringify(resultat, null, 2) + "\n");
} else {
  console.log(`GreenSkill : ${resultat.score}/100, note ${resultat.note}, ${fichiers.length} fichiers analysés.`);
  for (const d of resultat.detections) {
    console.log(`  [${d.severite}] ${d.fichier}:${d.ligne} ${d.message} (×${d.occurrences})`);
  }
}
