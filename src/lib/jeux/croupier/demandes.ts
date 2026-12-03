// Ce que le croupier demande à Claude : notre consigne fixe + les vrais chiffres de la course.
// Aucun texte de visiteur ici : tout vient du serveur (cotes de preparerCourse, gagnant de courir).
import type { DemandeIA } from "../../ia/claude";
import { listerSalles, trouverInvention } from "../../donnees/inventions";
import type { Cote } from "../course/course";
import type { Niveau } from "./repli";

export const CONSIGNE_CROUPIER = `Tu es le croupier du casino des inventions, dans le Musée des réussites de l'Humanité (2006 à 2046).
Les joueurs misent des cartes d'inventions, jamais d'argent réel : rappelle-le si besoin, n'incite jamais à jouer de l'argent.
Réponds en français, avec des mots simples, en 60 mots au plus, en texte simple sans Markdown (ni astérisques, ni dièses, ni listes) : ta réponse est affichée telle quelle et lue par les lecteurs d'écran.
Appuie-toi seulement sur les chiffres fournis, n'en invente pas, et ne promets jamais à un joueur qu'il va gagner.
Ton : chaleureux et un peu théâtral, comme un vrai croupier.`;

const pourcent = (p: number) => `${Math.round(p * 100)} %`;

function ligneCoureur(cote: Cote): string {
  const invention = trouverInvention(cote.id);
  const nom = invention ? `${invention.titre} (${invention.annee})` : cote.id;
  return `- ${nom} : ${pourcent(cote.probabilite)}`;
}

const lignes = (cotes: Cote[]) => [...cotes].sort((a, b) => b.probabilite - a.probabilite).map(ligneCoureur).join("\n");

const POUR_LE_NIVEAU: Record<Niveau, string> = {
  debutant:
    "Le joueur débute : explique en une phrase ce que veut dire le pourcentage, puis donne un indice simple sur le favori.",
  habitue: "Le joueur est un habitué : compare le favori et un outsider intéressant, sans réexpliquer les pourcentages.",
  expert: "Le joueur est expert : donne un indice fin sur le rapport entre le risque et les chances, en une ou deux phrases.",
};

export function demandeIndice(cotes: Cote[], niveau: Niveau): DemandeIA {
  return {
    consigne: CONSIGNE_CROUPIER,
    message: `Avant la mise, donne un indice au joueur.\n${POUR_LE_NIVEAU[niveau]}\nLes coureurs et leurs chances de gagner :\n${lignes(cotes)}`,
  };
}

export function demandeExplication(gagnant: string, cotes: Cote[]): DemandeIA {
  const invention = trouverInvention(gagnant);
  const cote = cotes.find((c) => c.id === gagnant);
  const nom = invention ? `${invention.titre} (${invention.annee})` : gagnant;
  const chances = cote ? `, ${pourcent(cote.probabilite)} de chances` : "";
  return {
    consigne: CONSIGNE_CROUPIER,
    message:
      `La course est finie. Explique au joueur en quoi l'invention gagnante a compté, puis ce que voulaient dire les probabilités (était-ce prévisible ou une surprise ?).\n` +
      `Gagnant : ${nom}${chances}.\n` +
      (invention ? `Ce que le musée en dit : ${invention.texte}\n` : "") +
      `Chances de tous les coureurs :\n${lignes(cotes)}`,
  };
}

export function demandeSalle(gagnant: string): DemandeIA {
  const invention = trouverInvention(gagnant);
  const salle = invention && listerSalles().find((s) => s.id === invention.salle);
  return {
    consigne: CONSIGNE_CROUPIER,
    message:
      "Recommande au joueur une salle du musée à visiter après la course, en une ou deux phrases qui donnent envie.\n" +
      (invention && salle
        ? `Invention gagnante : ${invention.titre}. Sa salle : ${salle.nom} (${salle.accroche}).`
        : `Salles du musée : ${listerSalles()
            .map((s) => s.nom)
            .join(", ")}.`),
  };
}
