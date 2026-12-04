// Lecture d'une visite composée par l'assistant MCP (#27), côté serveur (clé secrète, la RLS est contournée).
import { trouverInvention, type InventionAvecGrade } from "../../lib/donnees/inventions";

/** Le client Supabase du serveur, réduit à la lecture d'une visite. */
export type BaseLecture = {
  from(table: "visites"): {
    select(colonnes: string): {
      eq(colonne: "id", valeur: string): {
        maybeSingle(): PromiseLike<{ data: Record<string, unknown> | null; error: { message: string } | null }>;
      };
    };
  };
};

export type Visite = {
  theme: string;
  duree_minutes: number;
  public_vise: string;
  inventions: InventionAvecGrade[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * La visite et ses inventions, ou null : id invalide, visite absente, base indisponible, ou ligne incomplète
 * (thème, durée ou public manquant : rien d'affichable, plutôt qu'un « null » écrit dans la page).
 */
export async function lireVisite(base: BaseLecture, id: string): Promise<Visite | null> {
  if (!UUID.test(id)) return null;
  const { data, error } = await base
    .from("visites")
    .select("theme, duree_minutes, public_vise, invention_ids")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  const { theme, duree_minutes, public_vise, invention_ids } = data;
  if (typeof theme !== "string" || typeof duree_minutes !== "number" || typeof public_vise !== "string") return null;
  const ids = Array.isArray(invention_ids) ? invention_ids : [];
  return {
    theme,
    duree_minutes,
    public_vise,
    inventions: ids.map((i) => trouverInvention(String(i))).filter((i): i is InventionAvecGrade => i !== undefined),
  };
}

/**
 * Ouvre une visite par son lien. L'id est vérifié avant d'ouvrir la base : une adresse invalide ne la
 * sollicite pas. Une base non configurée (clés absentes) ou en panne donne null, donc « page introuvable »,
 * jamais une erreur : sans base, le reste du musée se visite quand même.
 */
export async function ouvrirVisite(id: string, ouvrirBase: () => BaseLecture): Promise<Visite | null> {
  if (!UUID.test(id)) return null;
  try {
    return await lireVisite(ouvrirBase(), id);
  } catch {
    return null;
  }
}
