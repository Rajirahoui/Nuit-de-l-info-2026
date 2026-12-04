// Actions du serveur MCP (#27) : composer un parcours, enregistrer une proposition ou une visite.
// L'accès à la base passe par une interface réduite du client Supabase : testé sur PGlite + migrations.
import { chercher, listerSalles, type InventionAvecGrade } from "../../../lib/donnees/inventions";

/** Le client Supabase du serveur, réduit à ce que les actions utilisent. */
export type BaseTables = {
  from(table: "propositions" | "visites"): {
    insert(ligne: Record<string, unknown>): {
      select(colonnes: "id"): {
        single(): PromiseLike<{ data: { id: string } | null; error: { message: string } | null }>;
      };
    };
  };
};

export type NouvelleProposition = { titre: string; annee: number; salle_id: string; texte: string };
export type NouvelleVisite = { theme: string; duree_minutes: number; public_vise: string; invention_ids: string[] };

export type Depot = {
  ajouterProposition(p: NouvelleProposition): Promise<string>;
  ajouterVisite(v: NouvelleVisite): Promise<string>;
};

/** Minutes passées devant chaque invention d'une visite. */
export const MINUTES_PAR_INVENTION = 2;

/**
 * Nombre maximal d'inventions dans une visite : la limite de la base (contrainte sur `visites.invention_ids`,
 * migration `…_musee.sql` du 3 décembre). Au-delà, l'enregistrement serait refusé ; les deux valeurs changent ensemble.
 */
export const INVENTIONS_PAR_VISITE_MAX = 30;

function normaliser(texte: string): string {
  return texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/**
 * Parcours d'une visite : la salle nommée dans le thème, sinon les inventions qui parlent du thème.
 * Environ 2 minutes par invention ; les plus marquantes d'abord, puis dans l'ordre chronologique.
 */
export function composerParcours(theme: string, dureeMinutes: number): InventionAvecGrade[] {
  const mots = normaliser(theme).split(/[^a-z0-9]+/).filter(Boolean);
  const salle = listerSalles().find((s) => mots.includes(s.id) || mots.includes(normaliser(s.nom)));

  let candidates = salle ? chercher({ salle: salle.id }) : chercher({ motCle: theme });
  if (!salle && candidates.length === 0) {
    // Une seule passe : chaque invention est normalisée une fois, et non une fois par mot du thème.
    const longs = mots.filter((m) => m.length >= 4);
    candidates = chercher({}).filter((i) => {
      const texte = normaliser(`${i.titre} ${i.texte}`);
      return longs.some((m) => texte.includes(m));
    });
  }

  const nombre = Math.min(INVENTIONS_PAR_VISITE_MAX, Math.max(1, Math.floor(dureeMinutes / MINUTES_PAR_INVENTION)));
  return candidates
    .sort((a, b) => b.impact - a.impact || a.annee - b.annee)
    .slice(0, nombre)
    .sort((a, b) => a.annee - b.annee);
}

async function inserer(base: BaseTables, table: "propositions" | "visites", ligne: Record<string, unknown>): Promise<string> {
  const { data, error } = await base.from(table).insert(ligne).select("id").single();
  if (error || !data) throw new Error(error?.message ?? "enregistrement_impossible");
  return data.id;
}

/** Écrit avec la clé secrète du serveur. Une proposition reste « en attente » (valeur par défaut de la base). */
export function depotSupabase(base: BaseTables): Depot {
  return {
    ajouterProposition: (p) => inserer(base, "propositions", { ...p }),
    ajouterVisite: (v) => inserer(base, "visites", { ...v }),
  };
}
