// Lecture à voix haute (#34), partie testable : découpage du texte et choix de la voix.
// Chrome coupe les énoncés trop longs : on lit donc la page par morceaux de quelques phrases.

export const TAILLE_MORCEAU = 220;

/** Regroupe des bouts de texte (au moins un, jamais vide) en morceaux d'au plus `max` caractères, dans l'ordre. */
function regrouper(bouts: string[], max: number): string[] {
  const morceaux: string[] = [];
  let courant = "";
  for (const bout of bouts) {
    const essai = courant ? `${courant} ${bout}` : bout;
    if (essai.length > max && courant) {
      morceaux.push(courant);
      courant = bout;
    } else {
      courant = essai;
    }
  }
  morceaux.push(courant);
  return morceaux;
}

/** Découpe un texte en morceaux d'au plus `max` caractères, entre les phrases, sinon entre les mots. */
export function decouperEnMorceaux(texte: string, max = TAILLE_MORCEAU): string[] {
  const propre = texte.replace(/\s+/g, " ").trim();
  if (!propre) return [];
  // Une phrase finit par une ponctuation suivie d'une espace : « 11.3 kg » et « decathlon.fr » restent entiers.
  const phrases = propre.split(/(?<=[.!?…]) /);
  // Une phrase trop longue est d'abord coupée entre deux mots.
  return regrouper(
    phrases.flatMap((p) => (p.length > max ? regrouper(p.split(" "), max) : [p])),
    max,
  );
}

type Voix = { lang: string; name: string };

/** Voix française du système : de France d'abord, sinon toute voix française. */
export function choisirVoixFrancaise<V extends Voix>(voix: readonly V[]): V | undefined {
  const langue = (v: Voix) => v.lang.replace("_", "-").toLowerCase();
  return voix.find((v) => langue(v) === "fr-fr") ?? voix.find((v) => langue(v).startsWith("fr"));
}

/** Le navigateur sait-il lire à voix haute ? */
export function peutParler(fenetre: object | undefined): boolean {
  return !!fenetre && "speechSynthesis" in fenetre && "SpeechSynthesisUtterance" in fenetre;
}
