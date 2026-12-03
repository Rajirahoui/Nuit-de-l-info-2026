import { describe, expect, it } from "vitest";
import { echapper, versSql } from "./vers-sql";
import type { Invention, Salle } from "./inventions";

const salle: Salle = { id: "sante", nom: "Santé", accroche: "Soigner.", texte: "L'histoire." };
const invention: Invention = {
  id: "test",
  titre: "L'invention d'Aya",
  annee: 2030,
  salle: "sante",
  impact: 2,
  texte: "Un texte.",
};

describe("echapper", () => {
  it("double les apostrophes et entoure de quotes", () => {
    expect(echapper("L'IA")).toBe("'L''IA'");
  });

  it("écrit null pour une valeur absente, et les nombres et booléens tels quels", () => {
    expect(echapper(undefined)).toBe("null");
    expect(echapper(2030)).toBe("2030");
    expect(echapper(true)).toBe("true");
  });
});

describe("versSql", () => {
  const sql = versSql([salle], [invention]);

  it("insère les salles avant les inventions (clé étrangère)", () => {
    expect(sql.indexOf("insert into salles")).toBeLessThan(sql.indexOf("insert into inventions"));
  });

  it("est idempotent : on conflict (id) do update", () => {
    expect(sql.match(/on conflict \(id\) do update/g)).toHaveLength(2);
  });

  it("échappe les textes et met mythique à false par défaut", () => {
    expect(sql).toContain("('test', 'L''invention d''Aya', 2030, 'sante', 2, 'Un texte.', false)");
  });

  it("tient dans une transaction", () => {
    expect(sql.indexOf("begin;")).toBeGreaterThan(-1);
    expect(sql.indexOf("begin;")).toBeLessThan(sql.indexOf("insert into"));
    expect(sql.trim().endsWith("commit;")).toBe(true);
  });

  it("génère tout le musée : 6 salles, 30 inventions", async () => {
    const { listerSalles, chercher } = await import("./inventions");
    const complet = versSql(listerSalles(), chercher({}));
    const lignes = (bloc: string) => complet.split(`insert into ${bloc}`)[1].split(";")[0].match(/^\s+\('/gm) ?? [];
    expect(lignes("salles")).toHaveLength(6);
    expect(lignes("inventions")).toHaveLength(30);
  });
});
