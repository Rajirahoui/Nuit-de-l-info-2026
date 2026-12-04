// Logique de l'écran de la course (#21) : affichage des cotes, messages d'erreur.
// Aucune donnée du musée ici : l'écran importe ce fichier (le choix des coureurs est dans coureurs.ts, côté serveur).
import { MESSAGES_REFUS, type CodeRefus } from "../../../lib/jeux/refus";

export function pourcentage(probabilite: number): string {
  return `${Math.max(1, Math.round(probabilite * 100))} %`;
}

/** Largeur de la barre d'un coureur : sa cote avant la course ; après, le gagnant file au bout et les autres s'arrêtent à 60 %. */
export function largeurBarre(probabilite: number, couru: boolean, gagnant: boolean): string {
  if (!couru) return `${Math.round(probabilite * 100)}%`;
  return gagnant ? "100%" : "60%";
}

/** Le refus renvoyé par `courir` (code), ou sans code la panne : en production, le message d'une erreur levée n'arrive pas ici. */
export function messageErreur(code?: CodeRefus): string {
  return code ? MESSAGES_REFUS[code] : "La course n'a pas pu partir. Réessaie dans un instant.";
}
