// Génère le SQL qui charge les salles et les inventions dans Supabase (tâche #54).
// Idempotent : on peut le relancer après chaque changement de contenu, sans doublon.
// Les colonnes suivent les types de ./inventions ; à garder alignées sur les tables de supabase/ (#9).
import type { Invention, Salle } from "./inventions";

type Valeur = string | number | boolean | undefined;

export function echapper(valeur: Valeur): string {
  if (valeur === undefined) return "null";
  if (typeof valeur === "string") return `'${valeur.replaceAll("'", "''")}'`;
  return String(valeur);
}

function insert(table: string, colonnes: string[], lignes: Valeur[][]): string {
  const valeurs = lignes.map((l) => `  (${l.map(echapper).join(", ")})`).join(",\n");
  const majs = colonnes
    .filter((c) => c !== "id")
    .map((c) => `${c} = excluded.${c}`)
    .join(", ");
  return `insert into ${table} (${colonnes.join(", ")}) values\n${valeurs}\non conflict (id) do update set ${majs};`;
}

export function versSql(salles: Salle[], inventions: Invention[]): string {
  return [
    "-- Généré par src/lib/donnees/vers-sql.ts depuis salles.json et inventions.json. Ne pas modifier à la main.",
    "begin;",
    insert(
      "salles",
      ["id", "nom", "accroche", "texte"],
      salles.map((s) => [s.id, s.nom, s.accroche, s.texte]),
    ),
    insert(
      "inventions",
      ["id", "titre", "annee", "salle", "impact", "texte", "mythique"],
      inventions.map((i) => [i.id, i.titre, i.annee, i.salle, i.impact, i.texte, i.mythique ?? false]),
    ),
    "commit;",
    "",
  ].join("\n\n");
}
