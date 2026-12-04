// #89, #90 : le cœur de la commande, appelé directement (couvert par Vitest).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { analyserCibles, rejouerDemo } from "../src/commande";

const racine = join(__dirname, "..", "..", "..");
const fixe = () => new Date("2026-12-04T02:00:00.000Z");
let bac: string;

beforeAll(() => {
  bac = mkdtempSync(join(tmpdir(), "greenskill-commande-"));
  mkdirSync(join(bac, "src"), { recursive: true });
  writeFileSync(join(bac, "src", "gourmand.ts"), readFileSync(join(racine, "outils/greenskill/tests/fixtures/demo-avant.txt")));
  writeFileSync(join(bac, "src", "propre.ts"), "export const x = 1;\n");
});

afterAll(() => {
  rmSync(bac, { recursive: true, force: true });
});

describe("analyserCibles", () => {
  it("résume un fichier propre", () => {
    expect(analyserCibles(["src/propre.ts"], bac, false, fixe)).toEqual({ texte: "GreenSkill : 100/100, note A, 1 fichiers analysés.\n", code: 0 });
  });

  it("liste les détections d'un fichier gourmand, une par ligne", () => {
    const { texte, code } = analyserCibles(["src/gourmand.ts"], bac, false, fixe);
    expect(code).toBe(0);
    expect(texte).toMatch(/^GreenSkill : 66\/100, note C, 1 fichiers analysés\./);
    expect(texte).toContain("[critique] src/gourmand.ts:");
    expect(texte).toContain("Requête ou await dans une boucle (N+1)");
  });

  it("écrit le JSON du skill avec la date donnée", () => {
    const { texte } = analyserCibles([], bac, true, fixe);
    const r = JSON.parse(texte);
    expect(r.date).toBe("2026-12-04T02:00:00.000Z");
    expect(r.detections.length).toBeGreaterThan(0);
    expect(r.totaux.requetes).toBeGreaterThan(0);
  });

  it("refuse une cible absente, code 1", () => {
    expect(analyserCibles(["src/nexistepas"], bac, false, fixe)).toEqual({ texte: "GreenSkill : Introuvable : src/nexistepas\n", code: 1 });
  });

  it("exclut du score les détections marquées ignorées", () => {
    const resultat = JSON.parse(analyserCibles(["src/gourmand.ts"], bac, true, fixe).texte);
    mkdirSync(join(bac, ".greenskill"), { recursive: true });
    writeFileSync(
      join(bac, ".greenskill", "statuts.json"),
      JSON.stringify(Object.fromEntries(resultat.detections.map((d: { id: string }) => [d.id, "ignoree"]))),
    );

    expect(JSON.parse(analyserCibles(["src/gourmand.ts"], bac, true, fixe).texte)).toMatchObject({ score: 100, note: "A" });
    // Toujours listées, marquées ignorées : le 100/100 ne cache rien.
    expect(analyserCibles(["src/gourmand.ts"], bac, false, fixe).texte).toMatch(/\[critique\] src\/gourmand\.ts:\d+ .+ — ignorée\n/);
  });
});

describe("rejouerDemo", () => {
  it("écrit les deux analyses, appelle le rapport deux fois et annonce C → A", () => {
    const appels: string[] = [];
    const { texte, code } = rejouerDemo(racine, (d) => appels.push(d), () => 0);
    expect(code).toBe(0);
    expect(texte).toBe("Démo GreenSkill : avant 66/100 (C) → après 100/100 (A). Rapport : .greenskill-demo/rapport-greenskill.html\n");
    expect(appels).toHaveLength(2);
    const resultat = JSON.parse(readFileSync(join(racine, ".greenskill-demo", ".greenskill", "resultat.json"), "utf8"));
    expect(resultat).toMatchObject({ score: 100, note: "A", date: "1970-01-01T00:00:01.000Z" });
    expect(existsSync(join(racine, ".greenskill-demo"))).toBe(true);
    rmSync(join(racine, ".greenskill-demo"), { recursive: true, force: true });
  });
});
