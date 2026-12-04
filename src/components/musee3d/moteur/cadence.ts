// Cadence du musée 3D (#83) : on compte les images par seconde et, sous 30, on baisse la résolution du rendu
// par paliers ; on la remonte quand la mesure promet de rester fluide. Pur (l'heure est passée en paramètre) :
// testable sans GPU, branché dans la boucle de `demarrer.js`.

/** Sous ce nombre d'images par seconde, le musée saccade : on baisse la résolution. */
export const CIBLE_IPS = 30;
/** Pour remonter, il faut prévoir au moins 20 % de marge au-dessus de la cible (sinon : yoyo). */
const MARGE = 1.2;
/** Une mesure par seconde. */
const FENETRE_MS = 1000;
/**
 * Un trou plus long entre deux images (onglet caché) n'est pas une saccade durable. Une seconde : en dessous, une machine
 * très lente (WebGL logiciel, 3 i/s) doit encore pouvoir baisser sa résolution ; une compilation isolée coûte au plus un palier.
 */
const TROU_MS = 1000;
/** Écart entre deux résolutions (ratio de pixels du rendu). */
const PAS = 0.25;
/** Secondes confortables d'affilée avant de remonter d'un palier. */
const AVANT_REMONTEE = 2;

export type Mesure = { ips: number; ratio: number; change: boolean };

const arrondi = (ratio: number) => Math.round(ratio * 100) / 100;

/**
 * `ratioMax` : la résolution de départ, qu'on ne dépasse jamais ; `ratioMin` : le plancher.
 * `image(maintenantMs)` est appelée à chaque image ; elle rend une mesure une fois par seconde, sinon `null`.
 */
export function creerCadence({ ratioMax, ratioMin }: { ratioMax: number; ratioMin: number }) {
  const plancher = Math.min(ratioMin, ratioMax);
  let ratio = ratioMax;
  let debut: number | null = null;
  let derniere = 0;
  let images = 0;
  let confortables = 0;

  return {
    image(maintenant: number): Mesure | null {
      if (debut === null || maintenant - derniere > TROU_MS) {
        debut = maintenant;
        derniere = maintenant;
        images = 0;
        return null;
      }
      derniere = maintenant;
      images++;
      const duree = maintenant - debut;
      if (duree < FENETRE_MS) return null;

      const ips = Math.round((images * 1000) / duree);
      debut = maintenant;
      images = 0;
      const avant = ratio;
      if (ips < CIBLE_IPS) {
        confortables = 0;
        ratio = Math.max(plancher, arrondi(ratio - PAS));
      } else {
        // Le coût du rendu suit le nombre de pixels, donc le carré du ratio.
        const suivant = Math.min(ratioMax, arrondi(ratio + PAS));
        const prevu = ips * (ratio / suivant) ** 2;
        confortables = suivant > ratio && prevu >= CIBLE_IPS * MARGE ? confortables + 1 : 0;
        if (confortables >= AVANT_REMONTEE) {
          ratio = suivant;
          confortables = 0;
        }
      }
      return { ips, ratio, change: ratio !== avant };
    },
  };
}
