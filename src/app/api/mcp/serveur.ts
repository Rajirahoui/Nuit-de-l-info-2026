// Serveur MCP du musée : lecture sur lib/donnees (#25) ; les tools qui écrivent (#27) passent par
// `ecriture(options.ecritureAutorisee, …)` de ./securite (#28).
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { chercher, trouverInvention, type InventionAvecGrade } from "../../../lib/donnees/inventions";

const SALLES = ["sante", "climat", "espace", "numerique", "sport", "societe"] as const;

function texte(contenu: unknown, isError = false) {
  const text = typeof contenu === "string" ? contenu : JSON.stringify(contenu, null, 2);
  return { content: [{ type: "text" as const, text }], ...(isError && { isError }) };
}

function resume({ id, titre, annee, salle, grade }: InventionAvecGrade) {
  return { id, titre, annee, salle, grade };
}

export type OptionsServeur = {
  /** Vrai seulement si la requête porte le bon jeton (voir `jetonValide`). */
  ecritureAutorisee: boolean;
};

export function creerServeurMcp(options: OptionsServeur = { ecritureAutorisee: false }): McpServer {
  void options; // utilisé par les tools d'écriture de #27
  const serveur = new McpServer({ name: "musee-2046", version: "1.0.0" });

  serveur.registerTool(
    "chercher_invention",
    {
      title: "Chercher une invention",
      description:
        "Cherche des inventions du musée (2006-2046) par mot-clé, année et/ou salle. " +
        "Tous les critères sont facultatifs et se combinent. Renvoie une liste courte " +
        "(id, titre, année, salle, grade) ; utilise consulter_fiche avec l'id pour le détail.",
      inputSchema: {
        motCle: z
          .string()
          .min(1)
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
      return texte(trouvees.map(resume));
    },
  );

  serveur.registerTool(
    "consulter_fiche",
    {
      title: "Consulter la fiche d'une invention",
      description:
        "Renvoie la fiche complète d'une invention du musée (titre, année, salle, impact, grade, texte) " +
        "à partir de son id, obtenu avec chercher_invention.",
      inputSchema: {
        id: z.string().min(1).describe("Identifiant de l'invention, par exemple « crispr-cas9 »."),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ id }) => {
      const invention = trouverInvention(id);
      if (!invention) {
        return texte(`Aucune invention avec l'id « ${id} ». Utilise chercher_invention pour trouver le bon id.`, true);
      }
      return texte(invention);
    },
  );

  return serveur;
}
