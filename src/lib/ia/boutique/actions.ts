"use server";

import { headers } from "next/headers";
import { avisDe, trouverProduit, type ProduitDecathlon } from "../../boutique/produits";
import { connexionIA, demanderAClaude } from "../claude";
import { identifierVisiteur, limiteurIA } from "../quota";
import { adapterTexte, trierAvis, type Avis, type FicheProduit, type Niveau, type Source } from "./boutique";

const NIVEAUX: Niveau[] = ["debutant", "confirme"];

/** Textes déjà réécrits par l'IA : le même produit au même niveau ne recoûte pas d'appel. */
const deja = new Map<string, string>();

const COMPOSANTS_MAX = 1200;

/** Ce que l'IA réécrit : pour qui, l'accroche, puis les bénéfices (textes Decathlon) ; pour un confirmé, les composants (#100). */
export async function ficheDe(produit: ProduitDecathlon, niveau: Niveau = "debutant"): Promise<FicheProduit> {
  const benefices = produit.productBenefits.map((b) => `${b.productBenefitLabel} : ${b.productBenefitValue}.`);
  const texte = [produit.designedFor, produit.catchline, ...benefices].filter(Boolean).join(" ");
  const fiche: FicheProduit = { nom: produit.webLabel, texte: texte.replace(/\s+/g, " ").trim() };
  if (niveau !== "confirme") return fiche;
  const composants = produit.functionalities.map((f) => `${f.functionalityTitle.toLowerCase()} : ${f.functionalityValue}`).join(" ; ");
  return { ...fiche, composants: composants.replace(/\s+/g, " ").trim().slice(0, COMPOSANTS_MAX) };
}

/** L'IA, seulement si elle est configurée et que le visiteur est dans son quota ; sinon le repli. */
async function demandeur() {
  if (connexionIA().mode === "absente") return null;
  try {
    return limiteurIA.autoriser(identifierVisiteur(await headers())).ok ? demanderAClaude : null;
  } catch {
    return null; // hors requête (tests)
  }
}

/** Boutique niveau 4 (#32) : la description du produit réécrite pour un débutant ou un confirmé. */
export async function texteSelonNiveau(id: string, niveau: Niveau): Promise<{ texte: string; source: Source }> {
  if (!NIVEAUX.includes(niveau)) throw new Error("niveau inconnu");
  const produit = trouverProduit(id);
  if (!produit) throw new Error("produit inconnu");

  const cle = `${id}:${niveau}`;
  const memo = deja.get(cle);
  if (memo) return { texte: memo, source: "ia" };

  const resultat = await adapterTexte(await ficheDe(produit, niveau), niveau, await demandeur());
  if (resultat.source === "ia") deja.set(cle, resultat.texte);
  return resultat;
}

/** Avis triés par l'IA, par produit : les avis ne changent pas, un seul appel suffit. */
const avisDeja = new Map<string, { avis: Avis[]; resume: string }>();

/** Boutique niveau 4 (#32) : les avis du produit, du plus utile au moins utile pour ce niveau (#100), avec un résumé. */
export async function avisTries(id: string, niveau?: Niveau): Promise<{ avis: Avis[]; resume: string; source: Source }> {
  if (!trouverProduit(id)) throw new Error("produit inconnu");
  if (niveau !== undefined && !NIVEAUX.includes(niveau)) throw new Error("niveau inconnu");
  const cle = `${id}:${niveau ?? "tous"}`;
  const memo = avisDeja.get(cle);
  if (memo) return { ...memo, source: "ia" };

  const resultat = await trierAvis(avisDe(id), await demandeur(), niveau);
  if (resultat.source === "ia") avisDeja.set(cle, { avis: resultat.avis, resume: resultat.resume });
  return resultat;
}
