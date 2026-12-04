// Les panneaux qui recouvrent le musée 3D : vue liste, plan, carte postale.
// Ouverts et fermés de la même façon par l'interface (avant même que le moteur soit chargé) et par le moteur.

/** Identifiants des panneaux ; le bouton de retour de chacun s'appelle `close-<id>`. */
export const PANNEAUX = ["list", "plan", "photo"] as const;

/** D'où l'on venait en ouvrant chaque panneau, pour y rendre le focus à la fermeture. */
const ouvreurs = new WeakMap<HTMLElement, HTMLElement>();

const retourDe = (panneau: HTMLElement) => panneau.querySelector(`#close-${panneau.id}`) as HTMLElement;

/** Montre le panneau et y place le focus : sur son bouton de retour, ou sur son premier lien quand ce bouton est caché (vue liste sans 3D). */
export function ouvrirPanneau(panneau: HTMLElement) {
  const actif = document.activeElement;
  if (actif instanceof HTMLElement && !panneau.contains(actif)) ouvreurs.set(panneau, actif);
  panneau.hidden = false;
  const retour = retourDe(panneau);
  ((retour.hidden ? panneau.querySelector("a") : retour) as HTMLElement | null)?.focus();
}

/** Cache le panneau et rend le focus à l'élément qui l'avait ouvert. Sans effet quand son bouton de retour est caché : il n'y a pas de 3D où revenir. */
export function fermerPanneau(panneau: HTMLElement) {
  if (retourDe(panneau).hidden) return;
  panneau.hidden = true;
  ouvreurs.get(panneau)?.focus();
}

/** Échap : ferme le panneau ouvert, s'il y en a un. */
export function fermerPanneauOuvert(racine: ParentNode) {
  for (const id of PANNEAUX) {
    const panneau = racine.querySelector(`#${id}`) as HTMLElement;
    if (!panneau.hidden) return fermerPanneau(panneau);
  }
}
