// Garde-fous de l'usine TPS (défi Toyota) : ce que son scan attend du repo, vérifié à chaque PR.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const paquet = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
const appel = readFileSync(".github/workflows/appeler-tps-challenge.yml", "utf8");

describe("ce que l'usine TPS attend du repo", () => {
  it("lance les tests avec « npm test » suivi de ses options de couverture : le script reste une commande vitest nue", () => {
    // « a && b » ou un script enveloppe : les options de l'usine n'arrivent plus à vitest, pas de lcov, couverture lue à 0 %.
    expect(paquet.scripts.test).toBe("vitest run");
  });

  it("ne porte pas les seuils de couverture dans le script que l'usine lance", () => {
    expect(paquet.scripts.test).not.toContain("thresholds");
    expect(paquet.scripts["test:coverage"]).toContain("--coverage.thresholds");
  });

  it("ne tolère aucun avertissement ESLint", () => {
    expect(paquet.scripts.lint).toBe("eslint --max-warnings 0");
  });

  it("garde le fichier d'appel conforme au modèle : workflow de l'usine en v1, sur main", () => {
    expect(appel).toContain("uses: Haingue/nuitdelinfo2026/.github/workflows/quality.yml@v1");
    expect(appel).toMatch(/branches: \[main\]/);
  });
});
