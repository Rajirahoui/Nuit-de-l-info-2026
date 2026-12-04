// Après la révélation (#95) : le croupier explique pourquoi la carte était vraie ou un bluff.
// La carte est celle que le serveur a distribuée (manches.ts). Un bluff peut avoir été écrit par l'IA :
// son texte part balisé comme une donnée, jamais comme une instruction.
import { MAX_TEXTE_VISITEUR, type DemandeIA } from "../../ia/claude";
import { chercher, listerSalles } from "../../donnees/inventions";
import { CONSIGNE_CROUPIER } from "../croupier/demandes";
import type { CarteBluff } from "./bluff";

function inventionDuTitre(titre: string) {
  return chercher({}).find((i) => i.titre === titre);
}

function nomDeSalle(id: string): string {
  return listerSalles().find((s) => s.id === id)?.nom ?? "du musée";
}

export function demandeExplicationBluff(carte: CarteBluff, etaitVraie: boolean): DemandeIA {
  const invention = etaitVraie ? inventionDuTitre(carte.titre) : undefined;
  if (invention) {
    return {
      consigne: CONSIGNE_CROUPIER,
      message:
        "Le joueur devait deviner si cette invention est au musée. Elle l'est bien. " +
        "Explique en deux phrases ce qui la rendait crédible et pourquoi elle a compté pour l'Humanité.\n" +
        `Invention : ${invention.titre} (${invention.annee}).\nCe que le musée en dit : ${invention.texte}`,
    };
  }
  return {
    consigne: CONSIGNE_CROUPIER,
    message:
      "Le joueur devait deviner si cette invention est au musée. C'était un bluff : elle n'existe pas. " +
      "Explique en deux phrases ce qui aurait dû mettre la puce à l'oreille (une date, une promesse trop belle, un détail invraisemblable). " +
      "La carte inventée est dans le texte du visiteur.",
    texteVisiteur: `${carte.titre} (${carte.annee}) : ${carte.texte}`.slice(0, MAX_TEXTE_VISITEUR),
  };
}

export function explicationBluffDeRepli(carte: CarteBluff, etaitVraie: boolean): string {
  if (etaitVraie) {
    return `Pas de bluff : « ${carte.titre} » est bien exposée dans la salle ${nomDeSalle(carte.salle)}. Allez la voir, elle vaut le détour.`;
  }
  return (
    `Bluff ! « ${carte.titre} » n'existe pas. Un indice qui trahit souvent un bluff : une promesse trop belle ou une date trop précise. ` +
    "Le musée ne garde que des inventions vérifiées."
  );
}
