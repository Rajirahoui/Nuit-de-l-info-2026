// Limite d'appels à l'IA par visiteur, sur une fenêtre de temps fixe.
// Compteur en mémoire du serveur : fiable avec un seul serveur (le VPS),
// approximatif sur Vercel où chaque instance a le sien (suffisant pour la nuit).

export const QUOTA_PAR_DEFAUT = { max: 20, fenetreMs: 10 * 60_000 };

export type DecisionQuota = { ok: true; restant: number } | { ok: false; reessayerDansMs: number };

type Options = { max: number; fenetreMs: number; maintenant?: () => number };

export function creerLimiteur({ max, fenetreMs, maintenant = Date.now }: Options) {
  const fenetres = new Map<string, { debut: number; appels: number }>();

  function oublierLesFenetresFinies(t: number) {
    for (const [visiteur, fenetre] of fenetres) {
      if (t - fenetre.debut >= fenetreMs) fenetres.delete(visiteur);
    }
  }

  return {
    autoriser(visiteur: string): DecisionQuota {
      const t = maintenant();
      oublierLesFenetresFinies(t);

      const fenetre = fenetres.get(visiteur) ?? { debut: t, appels: 0 };
      if (fenetre.appels >= max) return { ok: false, reessayerDansMs: fenetre.debut + fenetreMs - t };

      fenetre.appels += 1;
      fenetres.set(visiteur, fenetre);
      return { ok: true, restant: max - fenetre.appels };
    },
    /** Nombre de visiteurs suivis (pour les tests). */
    taille: () => fenetres.size,
  };
}
