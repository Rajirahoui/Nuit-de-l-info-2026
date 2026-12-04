import { describe, it, expect } from "vitest";
// Module pas encore branché : le test doit échouer (rouge) avant l'implémentation.
import { ratioContraste as contraste } from "../components/a11y/contraste";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(__dirname, "globals.css"), "utf8");

describe("Thème commun : contraste de la maquette", () => {
  it("l'encre et le gris sont lisibles sur le papier (≥ 4,5)", () => {
    expect(contraste("#1C1917", "#FAFAF9")).toBeGreaterThanOrEqual(4.5);
    expect(contraste("#57534E", "#FAFAF9")).toBeGreaterThanOrEqual(4.5);
  });

  it("les variables de la maquette existent dans globals.css", () => {
    for (const variable of ["--ink", "--night", "--gold", "--paper", "--line", "--muted", "--display", "--text"]) {
      expect(css).toContain(`${variable}:`);
    }
  });
});
