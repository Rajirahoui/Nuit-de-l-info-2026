// Fabrique un bluff avec l'IA, et se replie sur un bluff écrit à la main au moindre souci.
// Le visiteur n'écrit rien ici : la demande à l'IA est entièrement de nous.
import { z } from "zod";
import { chercher } from "../../donnees/inventions";
import { BLUFFS, estAuMusee, type CarteBluff } from "./bluff";

/** Même forme que `demanderAClaude` de `lib/ia` (#14) : on l'injecte pour tester et pour le repli. */
export type Demandeur = (demande: {
  consigne: string;
  message: string;
}) => Promise<{ ok: true; texte: string } | { ok: false }>;

export type BluffFabrique = { carte: CarteBluff; source: "ia" | "repli" };

const SALLES = ["sante", "climat", "espace", "numerique", "sport", "societe"] as const;

const schemaCarte = z.object({
  titre: z.string().trim().min(5).max(80),
  annee: z.number().int().min(2006).max(2046),
  salle: z.enum(SALLES),
  texte: z.string().trim().min(40).max(200),
});

const CONSIGNE =
  "Tu inventes de fausses inventions pour un jeu de bluff dans un musée des inventions de 2006 à 2046. " +
  "Ta fausse invention doit être crédible, dans le ton des vraies, sans être une invention réelle. " +
  "Réponds uniquement avec un objet JSON : " +
  '{"titre": string (80 caractères max), "annee": entier entre 2006 et 2046, ' +
  `"salle": l'une de ${SALLES.join(", ")}, "texte": string de 40 à 200 caractères, deux phrases simples}.`;

function message(hasard: () => number): string {
  const vraies = chercher({});
  const exemples = [0, 1, 2].map(() => vraies[Math.floor(hasard() * vraies.length)]);
  const salle = SALLES[Math.floor(hasard() * SALLES.length)];
  const annee = 2006 + Math.floor(hasard() * 41);
  return (
    `Exemples de vraies cartes du musée :\n${JSON.stringify(
      exemples.map(({ titre, annee, salle, texte }) => ({ titre, annee, salle, texte })),
    )}\n\n` + `Invente une fausse invention de la salle « ${salle} », vers ${annee}.`
  );
}

/** Le premier objet JSON de la réponse, même entouré de texte ou d'un bloc de code. */
function extraireJson(texte: string): unknown {
  const debut = texte.indexOf("{");
  const fin = texte.lastIndexOf("}");
  if (debut === -1 || fin <= debut) return undefined;
  try {
    return JSON.parse(texte.slice(debut, fin + 1));
  } catch {
    return undefined;
  }
}

function repli(hasard: () => number): BluffFabrique {
  return { carte: BLUFFS[Math.floor(hasard() * BLUFFS.length)], source: "repli" };
}

export async function fabriquerBluff(demander: Demandeur | null, hasard: () => number): Promise<BluffFabrique> {
  if (!demander) return repli(hasard);
  try {
    const reponse = await demander({ consigne: CONSIGNE, message: message(hasard) });
    if (!reponse.ok) return repli(hasard);
    const carte = schemaCarte.safeParse(extraireJson(reponse.texte));
    if (!carte.success || estAuMusee(carte.data.titre)) return repli(hasard);
    return { carte: carte.data, source: "ia" };
  } catch {
    return repli(hasard);
  }
}

/**
 * Réserve de bluffs écrits par l'IA, remplie en arrière-plan. Un bluff IA met plusieurs secondes
 * à venir : le servir à la demande trahirait la réponse (vraie carte = instantanée). La manche
 * prend donc un bluff tout prêt dans la réserve, sinon le repli, et la réserve se remplit après coup.
 */
export function creerReserve(fabriquer: () => Promise<BluffFabrique>, max: number) {
  const cartes: CarteBluff[] = [];
  let enCours = false;

  return {
    prendre: (): CarteBluff | undefined => cartes.shift(),
    taille: (): number => cartes.length,
    /** Faux si `remplir` ne ferait rien (réserve pleine ou remplissage en cours) : à lire avant de dépenser du quota IA. */
    aBesoin: (): boolean => !enCours && cartes.length < max,
    async remplir(): Promise<void> {
      if (enCours || cartes.length >= max) return;
      enCours = true;
      try {
        const bluff = await fabriquer();
        if (bluff.source === "ia") cartes.push(bluff.carte);
      } catch {
        // best-effort : la manche suivante prendra le repli
      } finally {
        enCours = false;
      }
    },
  };
}
