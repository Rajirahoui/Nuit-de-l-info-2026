// Serveur MCP du musée : lecture sur lib/donnees (#25) ; les tools qui écrivent (#27) passent par
// `ecriture(options.ecritureAutorisee, …)` de ./securite (#28). Démasquer un bobard (#93) : même juge que le Bluff.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { chercher, trouverInvention, type InventionAvecGrade } from "../../../lib/donnees/inventions";
import { estAuMusee } from "../../../lib/jeux/bluff/bluff";
import { composerParcours, depotSupabase, type BaseTables, type Depot } from "./actions";
import { ecriture, LIMITES, moderer } from "./securite";

const SALLES = ["sante", "climat", "espace", "numerique", "sport", "societe"] as const;

function texte(contenu: unknown, isError = false) {
  const text = typeof contenu === "string" ? contenu : JSON.stringify(contenu, null, 2);
  return { content: [{ type: "text" as const, text }], ...(isError && { isError }) };
}

/** Lien de la fiche sur le site : l'assistant peut le donner, l'humain n'a qu'à cliquer (#93). */
function lienFiche(origine: string, id: string): string {
  return `${origine}/inventions/${id}`;
}

function resume({ id, titre, annee, salle, grade }: InventionAvecGrade, origine: string) {
  return { id, titre, annee, salle, grade, lien: lienFiche(origine, id) };
}

/** Même titre, accents et casse mis à part. */
function memeTitre(a: string, b: string): boolean {
  return a.localeCompare(b, "fr", { sensitivity: "base" }) === 0;
}

const PROCHES_MAX = 5;
/** Longueur maximale d'un identifiant d'invention, la même que dans la base (colonne `invention_id`). */
const ID_MAX = 100;

export type OptionsServeur = {
  /** Vrai seulement si la requête porte le bon jeton (voir `jetonValide`). */
  ecritureAutorisee: boolean;
  /** Adresse publique du site, pour le lien des visites. */
  origine?: string;
  /** Accès à la base pour écrire ; créé seulement quand un tool écrit (les tests en passent un faux). */
  depot?: () => Depot | Promise<Depot>;
};

const ORIGINE_PAR_DEFAUT = "https://ndli.maxdevtech.fr";
const PUBLIC_MAX = 60;

async function depotParDefaut(): Promise<Depot> {
  const { clientServeur } = await import("../../../lib/supabase/serveur");
  return depotSupabase(clientServeur() as unknown as BaseTables);
}

const INDISPONIBLE = "Le musée n'arrive pas à enregistrer pour l'instant. Réessaie dans un moment.";

/** La panne reste lisible dans les logs du serveur ; l'IA ne reçoit que la phrase ci-dessus. */
function noterPanne(erreur: unknown) {
  console.error(`[mcp] enregistrement impossible : ${erreur instanceof Error ? erreur.message : String(erreur)}`);
}

const SANS_ECRITURE: OptionsServeur = { ecritureAutorisee: false };

export function creerServeurMcp(options: OptionsServeur = SANS_ECRITURE): McpServer {
  const serveur = new McpServer({ name: "musee-2046", version: "1.0.0" });
  const depot = options.depot ?? depotParDefaut;
  const origine = (options.origine ?? ORIGINE_PAR_DEFAUT).replace(/\/$/, "");

  serveur.registerTool(
    "chercher_invention",
    {
      title: "Chercher une invention",
      description:
        "Cherche des inventions du musée (2006-2046) par mot-clé, année et/ou salle. " +
        "Tous les critères sont facultatifs et se combinent. Renvoie une liste courte " +
        "(id, titre, année, salle, grade, lien de la fiche) ; utilise consulter_fiche avec l'id pour le détail.",
      inputSchema: {
        motCle: z
          .string()
          .min(1)
          .max(LIMITES.theme)
          .optional()
          .describe("Mot cherché dans le titre et le texte, sans tenir compte des accents ni de la casse."),
        annee: z.number().int().min(2006).max(2046).optional().describe("Année exacte de l'invention."),
        salle: z.enum(SALLES).optional().describe("Salle du musée."),
      },
      annotations: { readOnlyHint: true },
    },
    async (criteres) => {
      const trouvees = chercher(criteres);
      if (trouvees.length === 0) {
        return texte("Aucune invention ne correspond. Essaie un autre mot-clé ou retire un critère.");
      }
      return texte(trouvees.map((i) => resume(i, origine)));
    },
  );

  serveur.registerTool(
    "consulter_fiche",
    {
      title: "Consulter la fiche d'une invention",
      description:
        "Renvoie la fiche complète d'une invention du musée (titre, année, salle, impact, grade, texte, lien) " +
        "à partir de son id, obtenu avec chercher_invention.",
      inputSchema: {
        // Borné : l'id revient dans la réponse quand il est inconnu, un texte sans fin n'a pas à faire l'aller-retour.
        id: z.string().min(1).max(ID_MAX).describe("Identifiant de l'invention, par exemple « crispr-cas9 »."),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ id }) => {
      const invention = trouverInvention(id);
      if (!invention) {
        return texte(`Aucune invention avec l'id « ${id} ». Utilise chercher_invention pour trouver le bon id.`, true);
      }
      return texte({ ...invention, lien: lienFiche(origine, id) });
    },
  );

  serveur.registerTool(
    "demasquer_bobard",
    {
      title: "Démasquer un bobard",
      description:
        "Vérifie auprès du musée qu'une invention existe vraiment, avec le même juge que le jeu Bluff du casino. " +
        "Donne un titre ou un mot-clé. Verdict : « vrai » (c'est le titre d'une invention du musée), " +
        "« proche » (pas sous ce nom, mais des inventions en parlent) ou « bobard » (rien au musée), avec les liens des fiches.",
      inputSchema: {
        titre: z.string().min(1).max(LIMITES.titre).describe("Titre ou nom de l'invention à vérifier, par exemple « la téléportation »."),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ titre }) => {
      const mot = titre.trim();
      if (mot.length < 2) return texte("Donne le titre ou un mot-clé de l'invention à vérifier.", true);
      const proches = chercher({ motCle: mot })
        .sort((a, b) => Number(memeTitre(b.titre, mot)) - Number(memeTitre(a.titre, mot)))
        .slice(0, PROCHES_MAX)
        .map((i) => resume(i, origine));
      if (estAuMusee(mot)) {
        return texte({ verdict: "vrai", message: "Vrai : cette invention est bien au musée. Le croupier n'aurait pas pu bluffer.", inventions: proches });
      }
      if (proches.length > 0) {
        return texte({ verdict: "proche", message: "Pas sous ce nom, mais le musée a ces inventions qui en parlent.", inventions: proches });
      }
      return texte({
        verdict: "bobard",
        message: "Bobard démasqué : rien de tel au musée (2006-2046). Au casino, le croupier l'aurait mis en jeu.",
        inventions: [],
      });
    },
  );

  serveur.registerTool(
    "proposer_invention",
    {
      title: "Proposer une invention",
      description:
        "Propose une nouvelle invention pour le musée (2006-2046). Elle est enregistrée « en attente » et n'est " +
        "publiée qu'après relecture par l'équipe. Textes modérés : pas de lien, de HTML ni de coordonnées. " +
        "Demande l'accord de l'utilisateur avant d'appeler ce tool. Nécessite un jeton.",
      inputSchema: {
        // Longueurs vérifiées sans les espaces autour : c'est ce texte-là qui est enregistré (contraintes de la base).
        titre: z.string().trim().min(3).max(LIMITES.titre).describe("Nom court de l'invention."),
        annee: z.number().int().min(2006).max(2046).describe("Année de l'invention, de 2006 à 2046."),
        salle: z.enum(SALLES).describe("Salle du musée où elle irait."),
        texte: z.string().trim().min(10).max(LIMITES.texte).describe("Explication courte et accessible : ce que c'est, pourquoi c'est une réussite."),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    ecriture(options.ecritureAutorisee, async ({ titre, annee, salle, texte: corps }) => {
      for (const champ of [moderer(titre, LIMITES.titre), moderer(corps, LIMITES.texte)]) {
        if (!champ.ok) return texte(champ.raison, true);
      }
      try {
        const id = await (await depot()).ajouterProposition({ titre, annee, salle_id: salle, texte: corps });
        return texte(`Proposition enregistrée (n° ${id}), en attente de modération : elle sera publiée après relecture par l'équipe du musée.`);
      } catch (erreur) {
        noterPanne(erreur);
        return texte(INDISPONIBLE, true);
      }
    }),
  );

  serveur.registerTool(
    "composer_visite",
    {
      title: "Composer une visite",
      description:
        "Compose une visite guidée du musée sur un thème (une salle comme climat ou espace, ou un mot comme Lune), " +
        "pour une durée et un public donnés, l'enregistre et renvoie son lien à ouvrir dans le navigateur. " +
        "Environ 2 minutes par invention. Nécessite un jeton.",
      inputSchema: {
        theme: z.string().trim().min(2).max(LIMITES.theme).describe("Salle (santé, climat, espace, numérique, sport, société) ou mot-clé."),
        duree_minutes: z.number().int().min(5).max(240).describe("Durée de la visite en minutes, de 5 à 240."),
        public_vise: z.string().trim().min(2).max(PUBLIC_MAX).describe("À qui s'adresse la visite, par exemple « collégien » ou « famille »."),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    ecriture(options.ecritureAutorisee, async ({ theme, duree_minutes, public_vise }) => {
      for (const champ of [moderer(theme, LIMITES.theme), moderer(public_vise, PUBLIC_MAX)]) {
        if (!champ.ok) return texte(champ.raison, true);
      }
      const parcours = composerParcours(theme, duree_minutes);
      if (parcours.length === 0) {
        return texte(
          "Aucune invention ne correspond à ce thème. Essaie une salle : santé, climat, espace, numérique, sport ou société.",
          true,
        );
      }
      try {
        const id = await (await depot()).ajouterVisite({
          theme,
          duree_minutes,
          public_vise,
          invention_ids: parcours.map((i) => i.id),
        });
        return texte({
          lien: `${origine}/visites/${id}`,
          duree_minutes,
          inventions: parcours.map(({ titre, annee, salle }) => ({ titre, annee, salle })),
        });
      } catch (erreur) {
        noterPanne(erreur);
        return texte(INDISPONIBLE, true);
      }
    }),
  );

  return serveur;
}
