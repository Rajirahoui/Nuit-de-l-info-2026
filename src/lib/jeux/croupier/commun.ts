// Ce que partagent les demandes à Claude (demandes.ts) et les textes de repli (repli.ts) du croupier.
import { listerSalles, trouverInvention, type Invention } from "../../donnees/inventions";
import type { Cote } from "../course/course";

/** 0,333 → « 33 % ». */
export const pourcent = (p: number) => `${Math.round(p * 100)} %`;

/** Les cotes, du favori à l'outsider. */
export function trierCotes(cotes: Cote[]): Cote[] {
  return [...cotes].sort((a, b) => b.probabilite - a.probabilite);
}

/** « Titre (année) ». */
export function titreEtAnnee({ titre, annee }: Pick<Invention, "titre" | "annee">): string {
  return `${titre} (${annee})`;
}

/** L'invention et sa salle du musée, quand elles existent. */
export function inventionEtSalle(id: string) {
  const invention = trouverInvention(id);
  const salle = invention && listerSalles().find((s) => s.id === invention.salle);
  return { invention, salle };
}
