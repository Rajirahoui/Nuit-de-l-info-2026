// Logique de l'écran de la course (#21) : choix des coureurs, affichage des cotes, messages d'erreur.
import { chercher, listerSalles } from "../../../lib/donnees/inventions";

export const NOMBRE_COUREURS = 4;

/** 4 inventions de 4 salles différentes, sans Mythique (hors échelle, elle écraserait la course). */
export function choisirCoureurs(hasard: () => number, nombre = NOMBRE_COUREURS): string[] {
  const salles = listerSalles().map((s) => s.id);
  const restantes = [...salles];
  const ids: string[] = [];
  while (ids.length < nombre && restantes.length > 0) {
    const salle = restantes.splice(Math.floor(hasard() * restantes.length), 1)[0];
    const candidates = chercher({ salle }).filter((i) => !i.mythique);
    if (candidates.length > 0) ids.push(candidates[Math.floor(hasard() * candidates.length)].id);
  }
  return ids;
}

export function pourcentage(probabilite: number): string {
  return `${Math.max(1, Math.round(probabilite * 100))} %`;
}

const MESSAGES: Record<string, string> = {
  non_connecte: "Connecte-toi pour miser une carte de ta collection.",
  carte_absente: "Tu n'as plus cette carte : choisis-en une autre.",
};

export function messageErreur(erreur: unknown): string {
  const code = erreur instanceof Error ? erreur.message : "";
  return MESSAGES[code] ?? "La course n'a pas pu partir. Réessaie dans un instant.";
}
