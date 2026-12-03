import { describe, expect, it } from "vitest";
import { analyser } from "../src/analyse";

const rendus = (chemin: string, contenu: string) =>
  analyser([{ chemin, contenu }]).detections.filter((d) => d.categorie === "re-rendus");

describe("GreenSkill : pas de faux positif sur les re-rendus", () => {
  it("ignore une méthode nommée setXxx (cookies Supabase), qui n'est pas un setState", () => {
    const code = [
      "export function client() {",
      "  return creer({",
      "    cookies: {",
      "      setAll(liste) {",
      "        liste.forEach((c) => magasin.set(c.name, c.value));",
      "      },",
      "    },",
      "  });",
      "}",
    ].join("\n");
    expect(rendus("src/proxy.ts", code)).toEqual([]);
  });

  it("détecte toujours un vrai setState pendant le rendu", () => {
    const code = ["function Liste() {", "  setValeur(1);", "}"].join("\n");
    expect(rendus("src/app/Liste.tsx", code)).toHaveLength(1);
  });
});
