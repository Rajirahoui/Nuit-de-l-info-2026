const EUROS = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

export function euros(montant: number): string {
  return EUROS.format(montant);
}

/** « À partir de 3,79 € » ; rien quand la fiche n'a aucune taille au catalogue, donc aucun prix (`prixDe`). */
export function aPartirDe(prix: number | null): string {
  return prix === null ? "" : `À partir de ${euros(prix)}`;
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

/**
 * La garantie Decathlon (« 2\nGarantie à vie pour le cadre… » : des années, puis un détail éventuel)
 * en une phrase : « 2 ans. Garantie à vie pour le cadre… » ; « 1 » → « 1 an. ».
 */
export function garantie(brut: string): string {
  const [annees, ...detail] = brut.split("\n");
  return [`${annees} an${annees === "1" ? "" : "s"}.`, ...detail].join(" ");
}

/** « 11.3 kg » → « 11,3 kg » : la virgule décimale du français. */
export function poids(brut: string | undefined): string {
  return (brut ?? "").replace(".", ",");
}
