// #90 : règles mémoire, entrées-sorties et CPU. Le code gourmand est écrit ici en chaînes,
// jamais dans un vrai .ts (il ferait échouer la Quality Gate du défi Toyota).
import { describe, expect, it } from "vitest";
import { analyser } from "../src/analyse";

const detections = (code: string, chemin = "src/exemple.ts") =>
  analyser([{ chemin, contenu: code }]).detections;
const titres = (code: string, chemin?: string) => detections(code, chemin).map((d) => d.titre);

describe("réseau : requête ou await dans une boucle (N+1)", () => {
  it("détecte un await dans une boucle for, en critique", () => {
    const code = ["async function charger(ids) {", "  for (const id of ids) {", "    await lire(id);", "  }", "}"].join("\n");
    const d = detections(code).find((x) => x.titre.startsWith("Requête ou await dans une boucle"));
    expect(d?.severite).toBe("critique");
    expect(d?.categorie).toBe("réseau");
    expect(d?.ligne).toBe(3);
  });

  it("détecte une requête Supabase dans un map, même sous Promise.all", () => {
    const code = [
      "export async function cartes(ids) {",
      "  return Promise.all(ids.map((id) => {",
      "    return base.from(\"collection\").select(\"*\").eq(\"id\", id);",
      "  }));",
      "}",
    ].join("\n");
    expect(titres(code)).toContain("Requête ou await dans une boucle (N+1)");
  });

  it("ne compte pas deux fois un fetch dans une boucle (déjà « Appel réseau dans une boucle »)", () => {
    const code = ["async function f(urls) {", "  for (const u of urls) {", "    await fetch(u);", "  }", "}"].join("\n");
    expect(titres(code)).toEqual(["Appel réseau dans une boucle"]);
  });

  it("laisse passer un await hors boucle et une requête groupée", () => {
    const code = ["async function f(ids) {", "  const { data } = await base.from(\"collection\").select(\"*\").in(\"id\", ids);", "  return data;", "}"].join("\n");
    expect(titres(code)).toEqual([]);
  });
});

describe("entrées-sorties : lecture de fichier dans une boucle", () => {
  it("détecte readFileSync dans une boucle", () => {
    const code = ["function tout(fichiers) {", "  for (const f of fichiers) {", "    const t = readFileSync(f, \"utf8\");", "  }", "}"].join("\n");
    const d = detections(code).find((x) => x.titre === "Lecture de fichier dans une boucle");
    expect(d?.categorie).toBe("entrées-sorties");
    expect(d?.severite).toBe("majeure");
  });
});

describe("mémoire", () => {
  it("détecte une copie profonde par JSON.parse(JSON.stringify())", () => {
    const code = "const copie = JSON.parse(JSON.stringify(etat));";
    const d = detections(code).find((x) => x.titre.startsWith("Copie profonde par JSON"));
    expect(d?.categorie).toBe("mémoire");
  });

  it("détecte un écouteur jamais retiré et une minuterie jamais arrêtée", () => {
    const code = [
      "export function suivre() {",
      "  window.addEventListener(\"resize\", recalculer);",
      "  setInterval(rafraichir, 1000);",
      "}",
    ].join("\n");
    const d = detections(code).filter((x) => x.titre.startsWith("Écouteur ou minuterie jamais retiré"));
    expect(d).toHaveLength(1);
    expect(d[0].categorie).toBe("mémoire");
    expect(d[0].occurrences).toBe(2);
  });

  it("laisse passer un écouteur retiré, une minuterie arrêtée ou un écouteur lié à un AbortController", () => {
    const retire = [
      "useEffect(() => {",
      "  window.addEventListener(\"resize\", f);",
      "  const t = setInterval(g, 1000);",
      "  return () => { window.removeEventListener(\"resize\", f); clearInterval(t); };",
      "}, []);",
    ].join("\n");
    const signal = "cible.addEventListener(\"click\", f, { signal: ac.signal });";
    expect(titres(retire)).toEqual([]);
    expect(titres(signal)).toEqual([]);
  });
});

describe("CPU", () => {
  it("détecte une recherche linéaire (includes, find) dans une boucle", () => {
    const code = ["function communs(a, b) {", "  for (const x of a) {", "    if (b.includes(x)) garder(x);", "  }", "}"].join("\n");
    const d = detections(code).find((x) => x.titre.startsWith("Recherche linéaire dans une boucle"));
    expect(d?.categorie).toBe("algorithmes");
  });

  it("détecte aussi « s = s + … » dans une boucle, pas seulement « += »", () => {
    const code = ["function f(mots) {", "  let s = \"\";", "  for (const m of mots) {", "    s = s + m + \",\";", "  }", "}"].join("\n");
    expect(titres(code)).toContain("Chaîne concaténée dans une boucle");
  });
});
