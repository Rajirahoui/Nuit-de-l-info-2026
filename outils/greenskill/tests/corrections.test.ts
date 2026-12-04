// #89 : chaque règle du détecteur a son avant/après dans corrections.md, que le skill montre à l'utilisateur.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { regleDe } from "../src/contrat";

const racine = join(__dirname, "..", "..", "..");
const source = readFileSync(join(racine, "outils/greenskill/src/analyse.ts"), "utf8");
const corrections = readFileSync(join(racine, ".claude/skills/greenskill-analyser/corrections.md"), "utf8");

// Les titres des détections, lus dans le code : une nouvelle règle sans correction fait échouer ce test.
const titres = [
  ...[...source.matchAll(/titre: [`"]([^`"$]+)/g)].map((m) => m[1]),
  ...[...source.matchAll(/titre: jsx \? "([^"]+)" : "([^"]+)"/g)].flatMap((m) => [m[1], m[2]]),
];
const regles = [...new Set(titres.map(regleDe))];

describe("corrections.md", () => {
  it("couvre toutes les règles du détecteur", () => {
    expect(regles.length).toBeGreaterThanOrEqual(10);
    for (const r of regles) expect(corrections, r).toContain(`## \`${r}\``);
  });

  it("donne un avant et un après pour chaque règle", () => {
    for (const r of regles) {
      const section = corrections.split(`## \`${r}\``)[1].split("\n## ")[0];
      expect(section, r).toMatch(/\*\*Avant\*\*/);
      expect(section, r).toMatch(/\*\*Après\*\*/);
    }
  });

  it("conseille une requête groupée pour le réseau, pas un Promise.all de requêtes", () => {
    const n1 = corrections.split("## `requete-ou-await-dans-une-boucle`")[1].split("\n## ")[0];
    expect(n1).toContain('.in("invention_id", ids)');
  });
});
