// Bluff « vrai ou faux futur » : on montre une invention, vraie (du musée) ou inventée,
// et le visiteur mise sur « vrai » ou « bluff ». Vocabulaire : GLOSSAIRE (dark-brain).
import { gradeSuperieur } from "../../cartes/grades";
import { chercher, type Grade, type IdSalle } from "../../donnees/inventions";
import type { Reglement } from "../course/course";
import bluffsJson from "./bluffs.json";

/** Ce que voit le visiteur : rien qui trahisse si la carte est vraie. */
export type CarteBluff = { titre: string; annee: number; salle: IdSalle; texte: string };
export type Pari = "vrai" | "bluff";
export type Manche = { carte: CarteBluff; estVraie: boolean };
export type MiseBluff = { carte: Grade; pari: Pari };

/** Bluffs écrits à la main : le repli quand l'IA n'est pas là. */
export const BLUFFS = bluffsJson as CarteBluff[];

function normaliser(texte: string): string {
  return texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

const IDS_PAR_TITRE = new Map(chercher({}).map((i) => [normaliser(i.titre), i.id]));

/** L'invention du musée qui porte ce titre, s'il y en a une. */
export function idAuMusee(titre: string): string | undefined {
  return IDS_PAR_TITRE.get(normaliser(titre));
}

/** Vrai si ce titre est celui d'une invention du musée : c'est ce qui fait foi pour juger une manche. */
export function estAuMusee(titre: string): boolean {
  return idAuMusee(titre) !== undefined;
}

function carteDe({ titre, annee, salle, texte }: CarteBluff): CarteBluff {
  return { titre, annee, salle, texte };
}

function piocher<T>(liste: T[], hasard: () => number): T {
  return liste[Math.floor(hasard() * liste.length)];
}

/**
 * Une manche : une chance sur deux d'avoir une vraie invention.
 * `hasard` renvoie un nombre dans [0, 1) ; passé en paramètre pour des tests reproductibles.
 */
export function tirerManche(vraies: CarteBluff[], fausses: CarteBluff[], hasard: () => number): Manche {
  const estVraie = hasard() < 0.5;
  return { carte: carteDe(piocher(estVraie ? vraies : fausses, hasard)), estVraie };
}

/** Le visiteur a-t-il vu juste ? */
export function juger(pari: Pari, estVraie: boolean): boolean {
  return (pari === "vrai") === estVraie;
}

/** Même règle que la course : gagné, le grade au-dessus ; perdu, la carte misée. */
export function regler(mise: MiseBluff, estVraie: boolean): Reglement {
  return juger(mise.pari, estVraie)
    ? { gagne: true, gain: gradeSuperieur(mise.carte), perte: null }
    : { gagne: false, gain: null, perte: mise.carte };
}
