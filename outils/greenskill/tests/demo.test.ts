// #90 : la démo avant/après. Les deux versions sont des .txt (un .ts volontairement mauvais
// ferait échouer la Quality Gate du défi Toyota) ; on les analyse comme du TypeScript.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { analyser } from "../src/analyse";

const fixture = (nom: string) => readFileSync(join(__dirname, "fixtures", nom), "utf8").replaceAll("\r\n", "\n");
const avant = analyser([{ chemin: "demo/avant.ts", contenu: fixture("demo-avant.txt") }]);
const apres = analyser([{ chemin: "demo/apres.ts", contenu: fixture("demo-apres.txt") }]);

describe("démo GreenSkill avant/après", () => {
  it("le code gourmand est noté C", () => {
    expect(avant.note).toBe("C");
  });

  it("le code gourmand touche les 3 ressources du sujet : entrées-sorties, mémoire, CPU", () => {
    const familles = new Set(avant.detections.map((d) => d.categorie));
    expect(familles.has("réseau") || familles.has("entrées-sorties")).toBe(true);
    expect(familles.has("entrées-sorties")).toBe(true);
    expect(familles.has("mémoire")).toBe(true);
    expect(familles.has("algorithmes")).toBe(true);
  });

  it("le même code corrigé est noté A, sans aucune détection", () => {
    expect(apres.detections).toEqual([]);
    expect(apres.score).toBe(100);
    expect(apres.note).toBe("A");
  });
});
