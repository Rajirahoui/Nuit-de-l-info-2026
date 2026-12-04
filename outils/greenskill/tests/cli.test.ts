// #89 : la commande elle-même, lancée comme la lance le jury (npm run greenskill -- …).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const racine = join(__dirname, "..", "..", "..");
const cli = join(racine, "outils", "greenskill", "src", "cli.ts");

function lancer(...args: string[]): { sortie: string; code: number } {
  try {
    const sortie = execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", cli, ...args], {
      cwd: racine,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { sortie, code: 0 };
  } catch (e) {
    const erreur = e as { stdout?: string; stderr?: string; status?: number };
    return { sortie: `${erreur.stdout ?? ""}${erreur.stderr ?? ""}`, code: erreur.status ?? 1 };
  }
}

afterAll(() => {
  rmSync(join(racine, ".greenskill-demo"), { recursive: true, force: true });
});

describe("npm run greenskill", () => {
  it("analyse un fichier et dit le score", () => {
    const { sortie, code } = lancer("src/lib/donnees/inventions.ts");
    expect(code).toBe(0);
    expect(sortie).toMatch(/^GreenSkill : \d+\/100, note [A-E], 1 fichiers analysés\./);
  }, 30_000);

  it("écrit le JSON du skill avec --json", () => {
    const { sortie } = lancer("--json", "src/lib/donnees");
    const resultat = JSON.parse(sortie);
    expect(resultat.version).toBe(1);
    expect(resultat.detections).toEqual([]);
    expect(resultat.totaux).toEqual({ ko: 0, requetes: 0, rendus: 0 });
  }, 30_000);

  it("refuse une cible absente avec un message clair et un code d'erreur", () => {
    const { sortie, code } = lancer("src/nexistepas");
    expect(code).toBe(1);
    expect(sortie).toContain("Introuvable : src/nexistepas");
  }, 30_000);

  it("rejoue la démo : avant C, après A, rapport HTML écrit", () => {
    const { sortie, code } = lancer("--demo");
    expect(code).toBe(0);
    expect(sortie).toContain("avant 66/100 (C) → après 100/100 (A)");
    expect(existsSync(join(racine, ".greenskill-demo", "rapport-greenskill.html"))).toBe(true);
    const historique = JSON.parse(readFileSync(join(racine, ".greenskill-demo", ".greenskill", "historique.json"), "utf8"));
    expect(historique.map((h: { note: string }) => h.note)).toEqual(["C", "A"]);
  }, 30_000);
});
