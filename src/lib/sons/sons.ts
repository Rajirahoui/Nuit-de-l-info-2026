/** Sons du casino, générés par le navigateur (Web Audio) : aucun fichier à charger. Coupés par défaut. */

export type Son = "jeton" | "carte";
export type Stockage = Pick<Storage, "getItem" | "setItem">;

const CLE = "casino-son";

/** Notes de chaque son : [fréquence en Hz, départ en s, durée en s]. */
const NOTES: Record<Son, [number, number, number][]> = {
  jeton: [
    [1800, 0, 0.04],
    [2400, 0.05, 0.05],
  ],
  carte: [
    [500, 0, 0.06],
    [350, 0.03, 0.08],
  ],
};

export function sonActive(stockage: Stockage): boolean {
  return stockage.getItem(CLE) === "oui";
}

/** Active ou coupe le son, et renvoie le nouvel état. */
export function basculerSon(stockage: Stockage): boolean {
  const actif = !sonActive(stockage);
  stockage.setItem(CLE, actif ? "oui" : "non");
  return actif;
}

let contexte: AudioContext | undefined;

/** Joue un son si le joueur l'a activé. À appeler depuis un composant client, après un clic. */
export function jouer(son: Son, stockage: Stockage = localStorage, creer: () => AudioContext = () => (contexte ??= new AudioContext())) {
  if (!sonActive(stockage)) return;
  try {
    const ctx = creer();
    for (const [frequence, depart, duree] of NOTES[son]) {
      const t = ctx.currentTime + depart;
      const oscillateur = ctx.createOscillator();
      const volume = ctx.createGain();
      oscillateur.type = "triangle";
      oscillateur.frequency.setValueAtTime(frequence, t);
      volume.gain.setValueAtTime(0.15, t);
      volume.gain.exponentialRampToValueAtTime(0.001, t + duree);
      oscillateur.connect(volume).connect(ctx.destination);
      oscillateur.start(t);
      oscillateur.stop(t + duree);
    }
  } catch {
    // Navigateur sans son : le jeu continue en silence.
  }
}
