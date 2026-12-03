// Boutique niveau 4 (#32) : IA contextuelle, pas un chatbot.
// - adapterTexte : la description d'un produit réécrite pour un débutant ou un confirmé ;
// - trierAvis : les avis clients triés du plus utile au moins utile, avec un résumé.
// Toujours un repli sans IA. À appeler côté serveur seulement, avec `demanderAClaude` (#14)
// et le même `limiteurIA` que le reste de l'appli.
import { z } from "zod";
import { MAX_TEXTE_VISITEUR, type DemandeIA, type ResultatIA } from "../claude";

export type Niveau = "debutant" | "confirme";
/** Ce dont l'IA a besoin d'un produit du JSON Decathlon (#24) : à construire depuis la fiche. */
export type FicheProduit = { nom: string; texte: string };
export type Avis = { note: number; texte: string };
export type Source = "ia" | "repli";

export type Demandeur = (demande: DemandeIA) => Promise<ResultatIA>;

const TEXTE_IA_MAX = 800;
const AVIS_TEXTE_MAX = 200;

const CONSIGNES: Record<Niveau, string> = {
  debutant:
    "Tu réécris la fiche d'un article de sport pour un visiteur débutant : des mots simples, à quoi il sert, " +
    "pour qui, ce qu'il apporte au quotidien. Pas de jargon technique non expliqué.",
  confirme:
    "Tu réécris la fiche d'un article de sport pour un visiteur confirmé : les caractéristiques techniques " +
    "précises, ce qu'elles changent dans la pratique, les limites à connaître.",
};

const REGLES_TEXTE =
  " 80 mots au plus, en français, en texte simple sans Markdown (le texte est affiché tel quel et lu par les " +
  "lecteurs d'écran). N'invente aucune caractéristique absente de la fiche.";

async function demanderSansPanne(demander: Demandeur | null, demande: DemandeIA): Promise<string | undefined> {
  if (!demander) return undefined;
  try {
    const reponse = await demander(demande);
    return reponse.ok ? reponse.texte.trim() : undefined;
  } catch {
    return undefined;
  }
}

function phrases(texte: string): string[] {
  return texte.trim().split(/(?<=[.!?])\s+/);
}

/** Repli : les deux premières phrases pour un débutant, la fiche entière pour un confirmé. */
function texteDeRepli(fiche: FicheProduit, niveau: Niveau): string {
  return niveau === "debutant" ? phrases(fiche.texte).slice(0, 2).join(" ") : fiche.texte;
}

export async function adapterTexte(
  fiche: FicheProduit,
  niveau: Niveau,
  demander: Demandeur | null,
): Promise<{ texte: string; source: Source }> {
  // La fiche vient d'un tiers (JSON Decathlon) : elle part comme donnée, pas comme instruction.
  const texte = await demanderSansPanne(demander, {
    consigne: CONSIGNES[niveau] + REGLES_TEXTE,
    message: `Réécris la fiche du produit « ${fiche.nom} » pour ce niveau.`,
    texteVisiteur: fiche.texte,
  });
  if (!texte || texte.length > TEXTE_IA_MAX) return { texte: texteDeRepli(fiche, niveau), source: "repli" };
  return { texte, source: "ia" };
}

const CONSIGNE_AVIS =
  "Tu tries les avis clients d'un article de sport, du plus utile au moins utile pour décider d'acheter : " +
  "un avis utile est précis (usage, durée, défaut ou qualité concrète), un avis vague l'est peu, quelle que soit sa note. " +
  'Réponds uniquement avec un objet JSON : {"ordre": [numéros des avis], "resume": string}. ' +
  "Le résumé fait 40 mots au plus, en texte simple : points forts puis points faibles cités par les clients.";

const schemaTri = z.object({
  ordre: z.array(z.number().int()),
  resume: z.string().trim().min(1).max(400),
});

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

/** Les avis numérotés, coupés pour tenir dans la taille de texte visiteur acceptée par lib/ia. */
function avisPourIA(avis: Avis[]): string {
  const lignes: string[] = [];
  let taille = 0;
  for (const [i, a] of avis.entries()) {
    const ligne = `${i}. (${a.note}/5) ${a.texte.slice(0, AVIS_TEXTE_MAX).replace(/\s+/g, " ")}`;
    if (taille + ligne.length + 1 > MAX_TEXTE_VISITEUR) break;
    lignes.push(ligne);
    taille += ligne.length + 1;
  }
  return lignes.join("\n");
}

/** L'ordre de l'IA, sans doublon ni indice inconnu, complété par les avis qu'elle n'a pas classés. */
function appliquerOrdre(avis: Avis[], ordre: number[]): Avis[] {
  const vus = new Set<number>();
  for (const i of ordre) if (i >= 0 && i < avis.length) vus.add(i);
  for (const i of avis.keys()) vus.add(i);
  return [...vus].map((i) => avis[i]);
}

function pluriel(n: number, mot: string): string {
  return `${n} ${mot}${n >= 2 ? "s" : ""}`;
}

/** Repli : les avis les plus détaillés d'abord, et un résumé chiffré. */
function triDeRepli(avis: Avis[]): { avis: Avis[]; resume: string } {
  const tries = [...avis].sort((a, b) => b.texte.length - a.texte.length);
  const moyenne = (avis.reduce((s, a) => s + a.note, 0) / avis.length).toFixed(1).replace(".", ",");
  const positifs = avis.filter((a) => a.note >= 4).length;
  const negatifs = avis.filter((a) => a.note <= 2).length;
  const mitiges = avis.length - positifs - negatifs;
  return {
    avis: tries,
    resume:
      `Note moyenne ${moyenne}/5 sur ${avis.length} avis : ` +
      `${pluriel(positifs, "positif")}, ${pluriel(mitiges, "mitigé")}, ${pluriel(negatifs, "négatif")}.`,
  };
}

export async function trierAvis(
  avis: Avis[],
  demander: Demandeur | null,
): Promise<{ avis: Avis[]; resume: string; source: Source }> {
  if (avis.length === 0) return { avis: [], resume: "Pas encore d'avis.", source: "repli" };
  // Les avis sont écrits par des clients : ils partent balisés comme donnée (texteVisiteur).
  const reponse = await demanderSansPanne(demander, {
    consigne: CONSIGNE_AVIS,
    message: "Trie ces avis et résume-les.",
    texteVisiteur: avisPourIA(avis),
  });
  const tri = reponse === undefined ? undefined : schemaTri.safeParse(extraireJson(reponse));
  if (!tri?.success) return { ...triDeRepli(avis), source: "repli" };
  return { avis: appliquerOrdre(avis, tri.data.ordre), resume: tri.data.resume, source: "ia" };
}
