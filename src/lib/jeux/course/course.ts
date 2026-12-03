import { gradeDe, type Grade, type Invention } from "../../donnees/inventions";

export type Coureur = Pick<Invention, "id" | "impact" | "annee" | "mythique">;
export type Cote = { id: string; probabilite: number };

const RANG: Record<Grade, number> = { Commune: 1, Rare: 2, Épique: 3, Légendaire: 4, Mythique: 5 };

/** Vitesse d'un coureur : son grade (1 à 5), plus un bonus d'année (0 en 2006, 0,8 en 2046) qui ne dépasse jamais un grade. */
export function poids(c: Coureur): number {
  return RANG[gradeDe(c)] + (c.annee - 2006) / 50;
}

/** Probabilité de victoire de chaque coureur, à afficher avant la mise. */
export function cotes(coureurs: Coureur[]): Cote[] {
  if (coureurs.length < 2) throw new Error("Une course demande au moins 2 coureurs");
  const total = coureurs.reduce((s, c) => s + poids(c), 0);
  return coureurs.map((c) => ({ id: c.id, probabilite: poids(c) / total }));
}

/** Gagnant de la course, tiré au sort selon les cotes. Même graine → même gagnant (tests, rejouabilité). */
export function tirer(coureurs: Coureur[], graine: number): string {
  let reste = aleatoire(graine);
  const c = cotes(coureurs);
  for (const { id, probabilite } of c) {
    reste -= probabilite;
    if (reste < 0) return id;
  }
  return c[c.length - 1].id; // arrondi flottant : la somme des cotes peut valoir 0,9999…
}

export const GRADES = Object.keys(RANG) as Grade[];

/** Grade juste au-dessus ; Mythique reste Mythique. */
export function gradeSuperieur(g: Grade): Grade {
  return GRADES[Math.min(RANG[g], GRADES.length - 1)];
}

export type Mise = { carte: Grade; pari: string };
export type Reglement = { gagne: boolean; gain: Grade | null; perte: Grade | null };

/** Gagné : on garde la carte misée et on gagne une carte du grade au-dessus. Perdu : la carte misée est perdue. */
export function regler(mise: Mise, gagnant: string): Reglement {
  return mise.pari === gagnant
    ? { gagne: true, gain: gradeSuperieur(mise.carte), perte: null }
    : { gagne: false, gain: null, perte: mise.carte };
}

/** mulberry32 : un nombre dans [0, 1) déterminé par la graine. */
function aleatoire(graine: number): number {
  let t = (graine + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
