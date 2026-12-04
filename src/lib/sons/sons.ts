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

// Le bouton « Son » du casino lit et change le réglage du navigateur ; ceux qui l'affichent s'abonnent aux changements.
const abonnes = new Set<() => void>();

/** Prévient `rappel` à chaque changement du réglage. Renvoie de quoi se désabonner. */
export function abonnerAuSon(rappel: () => void): () => void {
  abonnes.add(rappel);
  return () => {
    abonnes.delete(rappel);
  };
}

/** Le réglage enregistré dans ce navigateur. Coupé si le stockage est bloqué (cookies refusés). */
export function sonDuNavigateur(): boolean {
  try {
    return sonActive(localStorage);
  } catch {
    return false;
  }
}

/** Active ou coupe le son dans ce navigateur, prévient les abonnés et renvoie le nouvel état (coupé si le stockage est bloqué). */
export function basculerSonDuNavigateur(): boolean {
  try {
    const actif = basculerSon(localStorage);
    abonnes.forEach((rappel) => rappel());
    return actif;
  } catch {
    return false;
  }
}

let contexte: AudioContext | undefined;

function contextePartage(): AudioContext {
  contexte ??= new AudioContext();
  return contexte;
}

/**
 * Joue un son si le joueur l'a activé. À appeler depuis un composant client, après un clic.
 * Ne lève jamais : un stockage bloqué (cookies refusés) ou un navigateur sans son, et le jeu continue en silence.
 */
export function jouer(son: Son, stockage?: Stockage, creer: () => AudioContext = contextePartage) {
  try {
    if (!sonActive(stockage ?? localStorage)) return;
    const ctx = creer();
    // Créé avant le premier geste du joueur (la 404 tourne seule), le contexte reste en pause : on le relance.
    if (ctx.state === "suspended") ctx.resume().catch(() => undefined);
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
    // Stockage bloqué ou navigateur sans son : le jeu continue en silence.
  }
}
