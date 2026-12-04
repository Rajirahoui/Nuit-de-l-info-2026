import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { listerDefis, titreDefis, trouverDefi } from "./defis";

describe("défis de la Nuit de l'Info", () => {
  it("liste nos 5 défis, avec les identifiants attendus par la salle 3D", () => {
    expect(listerDefis().map((d) => d.id)).toEqual(["greenskill", "mcp", "ux", "tps", "cameleon"]);
  });

  it("titre la rubrique avec le nombre de défis des données", () => {
    expect(titreDefis()).toBe("Nos 5 défis");
    expect(titreDefis()).toBe(`Nos ${listerDefis().length} défis`);
  });

  it("trouve un défi par son id", () => {
    expect(trouverDefi("greenskill")?.nom).toBe("GreenSkill");
    expect(trouverDefi("mcp")?.partenaire).toBe("Cyberg");
    expect(trouverDefi("inconnu")).toBeUndefined();
  });

  it("donne pour chacun un objectif, un texte et un lien « où le voir » qui marche", () => {
    for (const d of listerDefis()) {
      expect(d.nom.length, d.id).toBeGreaterThan(3);
      expect(d.objectif.length, d.id).toBeGreaterThan(20);
      expect(d.texte.length, d.id).toBeGreaterThan(80);
      if (d.ou.startsWith("/")) {
        // Lien interne : la page doit exister dans l'appli.
        expect(existsSync(join(process.cwd(), "src/app", d.ou, "page.tsx")), d.ou).toBe(true);
      } else {
        expect(d.ou, d.id).toMatch(/^https:\/\/github\.com\/Rajirahoui\/Nuit-de-l-info-2026\//);
      }
    }
  });

  it("dit pour le casino qu'il n'y a aucun argent réel", () => {
    expect(trouverDefi("ux")?.texte).toMatch(/aucun argent réel/i);
  });
});
