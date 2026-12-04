import { GRADES } from "../../cartes/grades";
import { chercher, gradeDe, trouverInvention, type Grade, type Invention } from "../../donnees/inventions";

export type Coureur = Pick<Invention, "id" | "impact" | "annee" | "mythique">;
/** Un coureur relu dans le musée : on connaît aussi sa salle. */
export type CoureurDuMusee = Coureur & Pick<Invention, "salle">;
export type Cote = { id: string; probabilite: number };

/** Une course mise en jeu oppose toujours 4 inventions (voir `choisirCoureurs`, écran de la course). */
export const NOMBRE_COUREURS = 4;

/** Les coureurs sont relus côté serveur : le client n'envoie que des ids, jamais de stats. */
export function coureursDe(ids: string[]): CoureurDuMusee[] {
  if (new Set(ids).size !== ids.length) throw new Error("Coureur en double");
  return ids.map((id) => {
    const invention = trouverInvention(id);
    if (!invention) throw new Error(`Invention inconnue : ${id}`);
    return invention;
  });
}

/**
 * Une course où l'on mise ressemble à celles que tire la page : 4 inventions, de 4 salles différentes, sans Mythique.
 * Les ids viennent du navigateur : sans ce contrôle, une course à 2 coureurs donne un favori à 84 %.
 */
export function verifierCourse(coureurs: CoureurDuMusee[]): void {
  if (coureurs.length !== NOMBRE_COUREURS) throw new Error(`Une course se joue à ${NOMBRE_COUREURS} coureurs`);
  if (coureurs.some((c) => c.mythique)) throw new Error("Une Mythique ne court pas");
  if (new Set(coureurs.map((c) => c.salle)).size !== coureurs.length) throw new Error("Les coureurs viennent de salles différentes");
}

/** Vitesse d'un coureur : son grade (1 à 5), plus un bonus d'année (0 en 2006, 0,8 en 2046) qui ne dépasse jamais un grade. */
export function poids(c: Coureur): number {
  return GRADES.indexOf(gradeDe(c)) + 1 + (c.annee - 2006) / 50;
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
  // Le dernier coureur prend ce qui reste : pas de cas à part si la somme des cotes vaut 0,9999… (arrondi flottant).
  for (const { id, probabilite } of c.slice(0, -1)) {
    reste -= probabilite;
    if (reste < 0) return id;
  }
  return c[c.length - 1].id;
}

/** La carte gagnée : une invention du grade donné, tirée au hasard. Même graine → même carte. */
export function carteGagnee(grade: Grade, graine: number): string {
  const candidates = chercher({}).filter((i) => i.grade === grade);
  return candidates[Math.floor(aleatoire(graine + 1) * candidates.length)].id;
}

/** mulberry32 : un nombre dans [0, 1) déterminé par la graine. */
function aleatoire(graine: number): number {
  let t = Math.trunc(graine + 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
