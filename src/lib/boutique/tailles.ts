// Recherche d'une taille dans un guide des tailles (#31).
// Aucune donnée importée ici : le chercheur de taille (composant client) n'embarque que ces quelques lignes.

export type LigneTaille = { taille: string; min: number; max: number };

/**
 * La taille qui couvre la mesure, dans un guide rangé de la plus petite taille à la plus grande.
 * Pile sur une limite : la plus petite, comme le conseille Decathlon.
 * Entre deux tranches (pointure 38,5 entre « 35/38 » et « 39/42 ») : celle du dessus.
 */
export function tailleDans(lignes: readonly LigneTaille[], mesure: number): string | undefined {
  const [premiere] = lignes;
  if (!premiere || !Number.isFinite(mesure) || mesure < premiere.min) return undefined;
  return lignes.find((l) => mesure <= l.max)?.taille;
}
