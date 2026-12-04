import { CarteTCG } from "../../components/carte-tcg";
import { chercher } from "../../lib/donnees/inventions";
import type { CartesTcg } from "./apercu-cartes";

/**
 * Toutes les cartes du musée au design TCG (#136), dessinées côté serveur par la page du jeu : l'écran, dans le
 * navigateur, n'embarque ni le musée ni ses textes (GreenSkill #30), il reçoit des cartes toutes prêtes.
 * shortcut: les 30 cartes partent à chaque page de jeu (quelques ko compressés) ; à restreindre si le musée grandit.
 */
export function cartesTcg(): CartesTcg {
  return Object.fromEntries(chercher({}).map((i) => [i.id, <CarteTCG key={i.id} invention={i} />]));
}
