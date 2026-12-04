import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "musee3d.css"), "utf8");
const auDoigt = /@media \(pointer: coarse\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";

describe("musée 3D au doigt (#131)", () => {
  it("laisse voir la suite de l'accueil : le musée prend au plus 72 % de l'écran", () => {
    expect(auDoigt).toMatch(/\.musee3d \{\s*height: min\(calc\(100dvh - 4rem\), 72dvh\);/);
  });

  it("laisse défiler la page d'un glissement vertical sur la scène", () => {
    expect(auDoigt).toMatch(/\.musee3d #scene \{\s*touch-action: pan-y;/);
  });
});
