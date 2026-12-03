// Lecture à voix haute (#34), partie testable : découpage du texte et choix de la voix.
// Chrome coupe les énoncés trop longs : on lit donc la page par morceaux de quelques phrases.

export const TAILLE_MORCEAU = 220;

function couperEntreMots(phrase: string, max: number): string[] {
  const morceaux: string[] = [];
  let courant = "";
  for (const mot of phrase.split(" ")) {
    const essai = courant ? `${courant} ${mot}` : mot;
    if (essai.length > max && courant) {
      morceaux.push(courant);
      courant = mot;
    } else {
      courant = essai;
    }
  }
  if (courant) morceaux.push(courant);
  return morceaux;
}

/** Découpe un texte en morceaux d'au plus `max` caractères, entre les phrases, sinon entre les mots. */
export function decouperEnMorceaux(texte: string, max = TAILLE_MORCEAU): string[] {
  const propre = texte.replace(/\s+/g, " ").trim();
  if (!propre) return [];
  const phrases = propre.match(/[^.!?…]+[.!?…]*/g)?.map((p) => p.trim()).filter(Boolean) ?? [propre];

  const morceaux: string[] = [];
  let courant = "";
  for (const phrase of phrases.flatMap((p) => (p.length > max ? couperEntreMots(p, max) : [p]))) {
    const essai = courant ? `${courant} ${phrase}` : phrase;
    if (essai.length > max && courant) {
      morceaux.push(courant);
      courant = phrase;
    } else {
      courant = essai;
    }
  }
  if (courant) morceaux.push(courant);
  return morceaux;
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
