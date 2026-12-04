// #89 : la commande vise une portion de code (fichier ou dossier), plus seulement tout src/.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { doitAnalyser } from "../src/contrat";
import { listerFichiers as lister } from "../src/fichiers";

const listerFichiers = (cibles: string[], racine: string) => lister(cibles, racine, doitAnalyser);

let racine: string;

beforeAll(() => {
  racine = mkdtempSync(join(tmpdir(), "greenskill-cibles-"));
  for (const d of ["src/app/casino/course", "src/lib", "src/app/casino/fixtures"]) mkdirSync(join(racine, d), { recursive: true });
  for (const f of [
    "src/app/casino/course/course.tsx",
    "src/app/casino/course/course.test.tsx",
    "src/app/casino/page.tsx",
    "src/app/casino/fixtures/mauvais.ts",
    "src/lib/outil.ts",
    "src/lib/donnees.json",
  ]) writeFileSync(join(racine, f), "export {};\n");
});

describe("listerFichiers", () => {
  it("analyse tout src/ sans cible", () => {
    expect(listerFichiers([], racine)).toEqual(["src/app/casino/course/course.tsx", "src/app/casino/page.tsx", "src/lib/outil.ts"]);
  });

  it("vise un dossier : seulement son code, sans tests ni fixtures", () => {
    expect(listerFichiers(["src/app/casino"], racine)).toEqual(["src/app/casino/course/course.tsx", "src/app/casino/page.tsx"]);
  });

  it("vise un seul fichier (avant : ENOTDIR)", () => {
    expect(listerFichiers(["src/lib/outil.ts"], racine)).toEqual(["src/lib/outil.ts"]);
  });

  it("accepte plusieurs cibles, sans doublon, avec des / ou des \\", () => {
    expect(listerFichiers(["src\\lib", "src/lib/outil.ts", "src/app/casino/page.tsx"], racine)).toEqual([
      "src/app/casino/page.tsx",
      "src/lib/outil.ts",
    ]);
  });

  it("donne un message clair pour une cible absente ou un fichier qui n'est pas du code", () => {
    expect(() => listerFichiers(["src/inexistant"], racine)).toThrow("Introuvable : src/inexistant");
    expect(() => listerFichiers(["src/lib/donnees.json"], racine)).toThrow("Pas du code JS/TS analysable : src/lib/donnees.json");
  });
});
