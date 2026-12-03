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

/** La visite et ses inventions, ou null (id invalide, visite absente, base indisponible). */
export async function lireVisite(base: BaseLecture, id: string): Promise<Visite | null> {
  if (!UUID.test(id)) return null;
  const { data, error } = await base
    .from("visites")
    .select("theme, duree_minutes, public_vise, invention_ids")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  const ids = (data.invention_ids as string[]) ?? [];
  return {
    theme: String(data.theme),
    duree_minutes: Number(data.duree_minutes),
    public_vise: String(data.public_vise),
    inventions: ids.map(trouverInvention).filter((i): i is InventionAvecGrade => i !== undefined),
  };
}
