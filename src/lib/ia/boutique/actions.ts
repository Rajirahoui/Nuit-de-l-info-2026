"use server";

import { headers } from "next/headers";
import { avisDe, trouverProduit } from "../../boutique/produits";
import { connexionIA, demanderAClaude } from "../claude";
import { identifierVisiteur, limiteurIA } from "../quota";
import { adapterTexte, ficheDe, trierAvis, type Avis, type Demandeur, type Niveau, type Source } from "./boutique";
import { creerMemoire, type Garde } from "./memoire";

const NIVEAUX: Niveau[] = ["debutant", "confirme"];

/** Une panne de l'IA est gardée une minute : pendant ce temps, la page sert le repli sans rappeler Claude. */
const DUREE_ECHEC_MS = 60_000;

type Texte = { texte: string; source: Source };
type AvisResumes = { avis: Avis[]; resume: string; source: Source };

/** Textes déjà réécrits par l'IA : le même produit au même niveau ne recoûte pas d'appel. */
const textes = creerMemoire<Texte>({ dureeEchecMs: DUREE_ECHEC_MS });

/** Avis triés par l'IA, par produit et par niveau : les avis ne changent pas, un seul appel suffit. */
const avisGardes = creerMemoire<AvisResumes>({ dureeEchecMs: DUREE_ECHEC_MS });

/** L'IA, seulement si elle est configurée et que le visiteur est dans son quota ; sinon le repli. */
async function demandeur(): Promise<Demandeur | null> {
  if (connexionIA().mode === "absente") return null;
  try {
    return limiteurIA.autoriser(identifierVisiteur(await headers())).ok ? demanderAClaude : null;
  } catch {
    return null; // hors requête (tests)
  }
}

/**
 * Réussite : gardée. Repli alors que l'IA a été appelée : c'est une panne, gardée un moment.
 * Repli sans appel (pas d'IA, quota du visiteur épuisé) : rien n'est gardé, le visiteur suivant a sa chance.
 */
function gardeDe(source: Source, demander: Demandeur | null): Garde {
  if (source === "ia") return "toujours";
  return demander ? "un-moment" : "non";
}

/** Boutique niveau 4 (#32) : la description du produit réécrite pour un débutant ou un confirmé. */
export async function texteSelonNiveau(id: string, niveau: Niveau): Promise<Texte> {
  if (!NIVEAUX.includes(niveau)) throw new Error("niveau inconnu");
  const produit = trouverProduit(id);
  if (!produit) throw new Error("produit inconnu");

  return textes.obtenir(`${id}:${niveau}`, async () => {
    const demander = await demandeur();
    const valeur = await adapterTexte(ficheDe(produit, niveau), niveau, demander);
    return { valeur, garde: gardeDe(valeur.source, demander) };
  });
}

/** Boutique niveau 4 (#32) : les avis du produit, du plus utile au moins utile pour ce niveau (#100), avec un résumé. */
export async function avisTries(id: string, niveau?: Niveau): Promise<AvisResumes> {
  if (!trouverProduit(id)) throw new Error("produit inconnu");
  if (niveau !== undefined && !NIVEAUX.includes(niveau)) throw new Error("niveau inconnu");

  return avisGardes.obtenir(`${id}:${niveau ?? "tous"}`, async () => {
    const demander = await demandeur();
    const valeur = await trierAvis(avisDe(id), demander, niveau);
    return { valeur, garde: gardeDe(valeur.source, demander) };
  });
}
