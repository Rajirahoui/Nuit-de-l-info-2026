// Salles à la demande (#83, à l'essai, seulement avec ?zones=1 ; sans lui, téléphone compris, tout est construit au démarrage) :
// au démarrage, le moteur ne construit alors que l'atrium.
// Une salle se construit, modèles 3D compris, quand on approche de sa porte ; une salle qu'on ne peut pas voir n'est pas dessinée.
// Pur (positions et portes passées en paramètre) : testable sans GPU, branché dans la boucle de `demarrer.js`.
import type { IdZone, ZonePlan } from "../plan/types";

/** L'atrium : il dessert toutes les salles, et chaque salle n'a qu'une porte, qui donne sur lui. */
export const HALL = "hall";
/** À moins de cette distance d'une porte (en mètres), on construit la salle derrière elle. La porte s'ouvre à 7 m. */
export const APPROCHE = 12;

/** Une porte du moteur : la salle qu'elle ferme, sa position, son ouverture (0 fermée, 1 ouverte), et si on voit à travers. */
export type Porte = { room: string; x: number; z: number; open: number; vitree?: boolean };
type Point = { x: number; z: number };

const traversable = (porte: Porte | undefined) => porte !== undefined && (porte.open > 0 || porte.vitree === true);

/**
 * Les salles visibles depuis la salle `ici` : la sienne toujours. Si sa porte laisse voir (ouverte ou vitrée),
 * ou si l'on est dans l'atrium, on voit aussi l'atrium et chaque salle dont la porte laisse voir.
 */
export function sallesVisibles(ici: string, portes: readonly Porte[]): Set<string> {
  const visibles = new Set([ici]);
  if (ici !== HALL && !traversable(portes.find((p) => p.room === ici))) return visibles;
  visibles.add(HALL);
  for (const porte of portes) if (traversable(porte)) visibles.add(porte.room);
  return visibles;
}

/**
 * La prochaine salle à construire parmi `restantes` : d'abord celle où l'on est, puis celle vers laquelle on glisse
 * (plan, ?voir=), sinon celle dont la porte est la plus proche, à moins de `APPROCHE`. `null` : rien à construire.
 */
export function prochaineSalle(
  restantes: ReadonlySet<string>,
  portes: readonly Porte[],
  salleDe: (x: number, z: number) => string,
  ou: Point,
  cible?: Point | null,
): string | null {
  for (const point of [ou, cible]) {
    const salle = point ? salleDe(point.x, point.z) : null;
    if (salle !== null && restantes.has(salle)) return salle;
  }
  let prochaine: string | null = null;
  let plusPres = APPROCHE;
  for (const porte of portes) {
    const distance = Math.hypot(porte.x - ou.x, porte.z - ou.z);
    if (restantes.has(porte.room) && distance < plusPres) {
      prochaine = porte.room;
      plusPres = distance;
    }
  }
  return prochaine;
}

/* ---------- Noms des salles et audioguide (#127) : ceux de l'appli, lus dans le plan ---------- */

/** Zone du plan de chaque salle du moteur (l'atrium s'appelle `hall`, la salle Numérique `comm`). */
const ZONE_DE_SALLE = new Map<string, IdZone>([
  [HALL, "atrium"], ["comm", "numerique"], ["sante", "sante"], ["espace", "espace"],
  ["climat", "climat"], ["defis", "defis"], ["jeu", "jeu"], ["boutique", "boutique"],
]);
/** Salles sans équivalent dans l'appli : un nom clair, quel que soit le plan. */
const NOM_FIXE = new Map([["jeu", "Casino des inventions"], ["defis", "Salle des défis"]]);
/** Salles du moteur qui accueillent une salle de l'appli sans en être une : « Atrium · salle Société ». */
const ACCUEIL = new Map([[HALL, "Atrium"], ["boutique", "Boutique"]]);

type Zones = Readonly<Partial<Record<IdZone, ZonePlan>>>;

/**
 * Nom d'une salle du moteur (enseigne de porte, HUD, plan J, annonce aux lecteurs d'écran) : celui de la salle
 * de l'appli que le plan y range, sinon `secours` (le nom de la maquette).
 */
export function nomDeSalle(salle: string, zones: Zones, secours: string): string {
  const fixe = NOM_FIXE.get(salle);
  if (fixe) return fixe;
  const zone = ZONE_DE_SALLE.get(salle);
  const nom = zone && zones[zone]?.nom;
  if (!nom) return secours;
  const accueil = ACCUEIL.get(salle);
  return accueil ? `${accueil} · salle ${nom}` : nom;
}

/** Où trouver chaque salle depuis l'atrium, dans l'ordre de l'audioguide. */
const ORIENTATION: [string, string][] = [
  ["jeu", "au nord-ouest"],
  ["comm", "au nord-est"],
  ["climat", "au sud-ouest, sous sa verrière"],
  ["sante", "au nord, sous l’horloge"],
  ["espace", "au sud, derrière toi en entrant"],
  ["defis", "à l’ouest"],
  ["boutique", "à l’est"],
  [HALL, "ici même"],
];
/** Au plus autant d'œuvres citées par conseil, pour qu'il se lise d'un coup d'œil. */
const CITEES = 4;

const enumerer = (noms: string[]) => (noms.length < 2 ? noms.join("") : `${noms.slice(0, -1).join(", ")} et ${noms.at(-1)}`);

/**
 * Les conseils de l'audioguide (touche E), `[texte, salle où aller]` : chacun ne cite que ce que le plan accroche
 * dans la salle (cadres, jeux du casino), jamais une invention absente du musée. `nom` donne le nom de la salle.
 */
export function conseilsAudioguide(zones: Zones, nom: (salle: string) => string): [string, string][] {
  return ORIENTATION.map(([salle, ou]) => {
    const zone = zones[ZONE_DE_SALLE.get(salle) as IdZone];
    const accroches = zone ? [...zone.cadres, ...zone.objets.filter((e) => e.type === "jeu")] : [];
    const titres = accroches.filter((e) => e.type !== "salle").slice(0, CITEES).map((e) => ("titre" in e ? e.titre : e.nom));
    return [titres.length > 0 ? `${nom(salle)}, ${ou} : ${enumerer(titres)}.` : `${nom(salle)}, ${ou}.`, salle];
  });
}
