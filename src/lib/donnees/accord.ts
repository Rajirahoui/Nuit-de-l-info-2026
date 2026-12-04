// L'accord en nombre des compteurs affichés (« 1 invention », « 5 inventions »).

/** Le nombre suivi du mot, au pluriel à partir de 2 comme en français (« 0 étape », « 1 étape », « 2 étapes »). */
export function compter(nombre: number, mot: string): string {
  return `${nombre} ${mot}${nombre >= 2 ? "s" : ""}`;
}
