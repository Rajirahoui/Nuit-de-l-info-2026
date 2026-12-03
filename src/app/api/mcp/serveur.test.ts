import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { beforeEach, describe, expect, it } from "vitest";
import { creerServeurMcp } from "./serveur";

type Resultat = { content: { type: string; text: string }[]; isError?: boolean };

let client: Client;

beforeEach(async () => {
  const [cote1, cote2] = InMemoryTransport.createLinkedPair();
  client = new Client({ name: "test", version: "0.0.0" });
  await Promise.all([creerServeurMcp().connect(cote1), client.connect(cote2)]);
});

async function appeler(name: string, args: Record<string, unknown>) {
  return (await client.callTool({ name, arguments: args })) as Resultat;
}

function json(resultat: Resultat) {
  return JSON.parse(resultat.content[0].text);
}

describe("serveur MCP du musée", () => {
  it("expose les 4 tools avec une description", async () => {
    const { tools } = await client.listTools();
    const noms = tools.map((t) => t.name).sort();
    expect(noms).toEqual(["chercher_invention", "composer_visite", "consulter_fiche", "proposer_invention"]);
    for (const tool of tools) expect(tool.description?.length).toBeGreaterThan(20);
  });

  describe("chercher_invention", () => {
    it("trouve par mot-clé, sans tenir compte des accents ni de la casse", async () => {
      const resultat = await appeler("chercher_invention", { motCle: "GENETIQUES" });
      const ids = json(resultat).map((i: { id: string }) => i.id);
      expect(ids).toContain("crispr-cas9");
    });

    it("filtre par salle et par année", async () => {
      const resultat = await appeler("chercher_invention", { salle: "sante", annee: 2012 });
      const inventions = json(resultat);
      expect(inventions.length).toBeGreaterThan(0);
      for (const i of inventions) {
        expect(i.salle).toBe("sante");
        expect(i.annee).toBe(2012);
      }
    });

    it("renvoie un résumé court (sans le texte complet) avec le grade", async () => {
      const [premiere] = json(await appeler("chercher_invention", { motCle: "crispr" }));
      expect(premiere).toEqual({
        id: "crispr-cas9",
        titre: "Les ciseaux génétiques CRISPR-Cas9",
        annee: 2012,
        salle: "sante",
        grade: expect.any(String),
      });
    });

    it("dit clairement quand rien ne correspond", async () => {
      const resultat = await appeler("chercher_invention", { motCle: "zzz-introuvable" });
      expect(resultat.isError).toBeFalsy();
      expect(resultat.content[0].text).toMatch(/aucune invention/i);
    });

    it("refuse une salle inconnue", async () => {
      const resultat = await appeler("chercher_invention", { salle: "cuisine" });
      expect(resultat.isError).toBe(true);
    });
  });

  describe("consulter_fiche", () => {
    it("renvoie la fiche complète d'une invention", async () => {
      const fiche = json(await appeler("consulter_fiche", { id: "crispr-cas9" }));
      expect(fiche.titre).toBe("Les ciseaux génétiques CRISPR-Cas9");
      expect(fiche.texte.length).toBeGreaterThan(0);
      expect(fiche.grade).toBeDefined();
    });

    it("signale une erreur pour un id inconnu", async () => {
      const resultat = await appeler("consulter_fiche", { id: "machine-a-voyager" });
      expect(resultat.isError).toBe(true);
      expect(resultat.content[0].text).toMatch(/chercher_invention/);
    });
  });
});
