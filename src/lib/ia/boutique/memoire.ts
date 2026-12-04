// Mémoire des réponses de l'IA pour la boutique (#32) : un même texte ne se redemande pas à Claude.
// - une réussite est gardée pour de bon (la fiche et les avis ne changent pas) ;
// - une panne de l'IA est gardée un moment : sinon chaque visite de la page rappelle une IA en panne ;
// - deux demandes en même temps partagent le même appel.
// Hors de actions.ts : un fichier « use server » ne peut exporter que des actions.

/** Combien de temps garder une réponse : pour de bon, un moment (panne de l'IA), ou pas du tout (quota du visiteur). */
export type Garde = "toujours" | "un-moment" | "non";

export type Issue<T> = { valeur: T; garde: Garde };

type Options = { dureeEchecMs: number; maintenant?: () => number };

export function creerMemoire<T>({ dureeEchecMs, maintenant = () => Date.now() }: Options) {
  const reussites = new Map<string, T>();
  const echecs = new Map<string, { valeur: T; finMs: number }>();
  const enCours = new Map<string, Promise<T>>();

  function ranger(cle: string, { valeur, garde }: Issue<T>): T {
    if (garde === "toujours") reussites.set(cle, valeur);
    if (garde === "un-moment") echecs.set(cle, { valeur, finMs: maintenant() + dureeEchecMs });
    return valeur;
  }

  return {
    /** La réponse gardée pour cette clé, sinon celle de `calculer` (appelé une seule fois pour les demandes simultanées). */
    obtenir(cle: string, calculer: () => Promise<Issue<T>>): Promise<T> {
      const reussite = reussites.get(cle);
      if (reussite !== undefined) return Promise.resolve(reussite);

      const echec = echecs.get(cle);
      if (echec && maintenant() < echec.finMs) return Promise.resolve(echec.valeur);
      echecs.delete(cle);

      const partage = enCours.get(cle);
      if (partage) return partage;

      const promesse = calculer()
        .then((issue) => ranger(cle, issue))
        .finally(() => enCours.delete(cle));
      enCours.set(cle, promesse);
      return promesse;
    },
  };
}
