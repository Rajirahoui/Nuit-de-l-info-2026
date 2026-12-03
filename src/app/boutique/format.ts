const EUROS = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

export function euros(montant: number): string {
  return EUROS.format(montant);
}

/** Un texte Decathlon en paragraphes (lignes vides) ; les retours simples restent dans le paragraphe. */
export function paragraphes(texte: string | undefined): string[] {
  return (texte ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** « 4.76 » → « 4,8 / 5 ». */
export function note(notation: number): string {
  return `${notation.toFixed(1).replace(".", ",")} / 5`;
}
