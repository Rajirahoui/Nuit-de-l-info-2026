"use server";

// Actions serveur du croupier, à appeler depuis l'écran de la course (#21).
// Le client n'envoie que des ids et un niveau : les cotes sont recalculées ici, et
// le croupier répond toujours, avec Claude si possible, sinon avec le texte de repli.
import { headers } from "next/headers";
import { demanderAClaude, type DemandeIA } from "../../ia/claude";
import { identifierVisiteur, limiteurIA } from "../../ia/quota";
import { cotes as cotesDe, coureursDe } from "../course/course";
import { demandeExplication, demandeIndice, demandeSalle } from "./demandes";
import { explicationDeRepli, indiceDeRepli, salleDeRepli, type Niveau } from "./repli";

export type ReponseCroupier = { texte: string; source: "ia" | "repli" };

const NIVEAUX: readonly Niveau[] = ["debutant", "habitue", "expert"];

async function parler(demande: DemandeIA, repli: string): Promise<ReponseCroupier> {
  const visiteur = identifierVisiteur(await headers());
  if (!limiteurIA.autoriser(visiteur).ok) return { texte: repli, source: "repli" };

  const resultat = await demanderAClaude(demande);
  return resultat.ok && resultat.texte.trim() ? { texte: resultat.texte.trim(), source: "ia" } : { texte: repli, source: "repli" };
}

/** Indice avant la mise, adapté au niveau du joueur. */
export async function indiceDuCroupier(ids: string[], niveau: Niveau): Promise<ReponseCroupier> {
  if (!NIVEAUX.includes(niveau)) throw new Error("Niveau inconnu");
  const cotes = cotesDe(coureursDe(ids));
  return parler(demandeIndice(cotes, niveau), indiceDeRepli(cotes, niveau));
}

/** Après la course : explication du résultat et salle du musée à visiter. */
export async function commentaireDuCroupier(
  ids: string[],
  gagnant: string,
): Promise<{ explication: ReponseCroupier; salle: ReponseCroupier }> {
  if (!ids.includes(gagnant)) throw new Error("Le gagnant doit être un coureur de la course");
  const cotes = cotesDe(coureursDe(ids));
  const [explication, salle] = await Promise.all([
    parler(demandeExplication(gagnant, cotes), explicationDeRepli(gagnant, cotes)),
    parler(demandeSalle(gagnant), salleDeRepli(gagnant)),
  ]);
  return { explication, salle };
}
