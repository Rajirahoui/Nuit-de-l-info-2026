// Ligne de commande GreenSkill : npm run greenskill [-- --json] [fichier|dossier…] | npm run greenskill -- --demo
// Tout le travail est dans commande.ts (testé) ; ici on lit les arguments et on écrit la sortie.
// Lancé par Node avec le retrait des types (--experimental-strip-types) : pas d'étape de build.
type Commande = typeof import("./commande");
type Rapport = { executer: (racine: string) => unknown };

// Import par URL : Node charge le .ts directement, TypeScript garde les types ci-dessus.
const charger = (chemin: string) => import(new URL(chemin, import.meta.url).href);
const { analyserCibles, rejouerDemo } = (await charger("./commande.ts")) as Commande;

const args = process.argv.slice(2);
const racine = process.cwd();

const sortie = args.includes("--demo")
  ? rejouerDemo(racine, ((await charger("../../../.claude/skills/greenskill-analyser/rapport.mjs")) as Rapport).executer)
  : analyserCibles(args.filter((a) => !a.startsWith("--")), racine, args.includes("--json"));

(sortie.code === 0 ? process.stdout : process.stderr).write(sortie.texte);
process.exit(sortie.code);
