import { trouverInvention } from "../donnees/inventions";
import { BONUS_MYTHIQUE } from "./collection";

/** Message à afficher quand le joueur gagne une carte mythique (Claude, CGI) ; null pour les autres. */
export function messageCarte(inventionId: string): string | null {
  const invention = trouverInvention(inventionId);
  if (!invention?.mythique) return null;
  const coins = BONUS_MYTHIQUE.toLocaleString("fr-FR").replace(/\s/g, " ");
  return `Jackpot ! Carte ${invention.titre} : +${coins} coins`;
}
