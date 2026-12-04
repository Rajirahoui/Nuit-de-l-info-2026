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

describe("GreenSkill : un setState dans une fonction déclarée n'est pas un rendu", () => {
  it("ignore une fonction de clic déclarée dans le corps du composant (niveau.tsx)", () => {
    const code = [
      "export function TexteSelonNiveau({ id }: { id: string }) {",
      "  const [niveau, setNiveau] = useState<Niveau | null>(null);",
      "  function choisir(choix: Niveau) {",
      "    setNiveau(choix);",
      "  }",
      "  return <button onClick={() => choisir('debutant')} />;",
      "}",
    ].join("\n");
    expect(rendus("src/app/boutique/[id]/niveau.tsx", code)).toEqual([]);
  });

  it("ignore une fonction déclarée dans un if (panneau.tsx)", () => {
    const code = [
      "export function PanneauA11y() {",
      "  const [ouvert, setOuvert] = useState(false);",
      "  if (ouvert) {",
      "    function fermerAvecEchap(evenement: KeyboardEvent<HTMLDivElement>) {",
      "      if (evenement.key !== \"Escape\") return;",
      "      setOuvert(false);",
      "    }",
      "  }",
      "  return null;",
      "}",
    ].join("\n");
    expect(rendus("src/components/a11y/panneau.tsx", code)).toEqual([]);
  });
});

describe("GreenSkill : des listes imbriquées dans le JSX sont du rendu, pas un algorithme", () => {
  const boucles = (chemin: string, contenu: string) =>
    analyser([{ chemin, contenu }]).detections.filter((d) => d.categorie === "algorithmes");

  it("classe un .map imbriqué dans le JSX en mineure (fiche-simple.tsx)", () => {
    const code = [
      "export function FicheSimple({ lots }: { lots: Lot[] }) {",
      "  return (",
      "    <ul>",
      "      {lots.map((m) => (",
      "        <li key={m.modelId}>",
      "          {m.colors.map((c) => (",
      "            <span key={c.colorHexa} style={{ background: c.colorHexa }} />",
      "          ))}",
      "          Lot de {m.lot}, {m.colors.map((c) => c.colorLabel).join(' et ')}",
      "        </li>",
      "      ))}",
      "    </ul>",
      "  );",
      "}",
    ].join("\n");
    const [detection, ...autres] = boucles("src/app/boutique/[id]/fiche-simple.tsx", code);
    expect(autres).toEqual([]);
    expect(detection).toMatchObject({ severite: "mineure", ligne: 6, occurrences: 2 });
  });

  it("garde en majeure une vraie double boucle hors JSX", () => {
    const code = ["function doublons(liste: string[]) {", "  for (const a of liste) {", "    for (const b of liste) {", "      if (a === b) trouves.push(a);", "    }", "  }", "}"].join("\n");
    expect(boucles("src/lib/doublons.ts", code)).toMatchObject([{ titre: "Boucles imbriquées (coût quadratique)", severite: "majeure" }]);
  });
});

describe("GreenSkill : lire un flux morceau par morceau n'est pas un N+1", () => {
  const n1 = (contenu: string) =>
    analyser([{ chemin: "src/app/api/ia/route.ts", contenu }]).detections.filter((d) => d.titre.includes("N+1"));

  it("ignore reader.read() et reader.cancel() dans la boucle de lecture du corps (api/ia/route.ts)", () => {
    const code = [
      "async function lireCorps(request: Request) {",
      "  const lecteur = request.body.getReader();",
      "  let morceau = await lecteur.read();",
      "  while (!morceau.done) {",
      "    if (trop) {",
      "      await lecteur.cancel();",
      "      return undefined;",
      "    }",
      "    morceau = await lecteur.read();",
      "  }",
      "}",
    ].join("\n");
    expect(n1(code)).toEqual([]);
  });

  it("détecte toujours une requête par tour de boucle", () => {
    const code = ["async function charger(ids: string[]) {", "  for (const id of ids) {", "    await depot.lire(id);", "  }", "}"].join("\n");
    expect(n1(code)).toHaveLength(1);
  });
});

describe("GreenSkill : un += numérique n'est pas une chaîne concaténée", () => {
  const concat = (contenu: string) =>
    analyser([{ chemin: "src/components/musee3d/moteur/textures.js", contenu }]).detections.filter((d) => d.titre.startsWith("Chaîne"));

  it("ignore l'incrément de boucle et un += de nombre, même avec un littéral ailleurs sur la ligne (textures du musée 3D)", () => {
    const code = [
      "function rayures(g, S, r) {",
      "  for (let y = 0; y < S; y += 2) { g.fillStyle = `rgba(0,0,0,${r()})`; g.fillRect(0, y, S, 1); }",
      "  for (let i = 0; i < 8; i++) { let x = 0; while (x < S) { const L = 300; g.fillStyle = \"#2E2018\"; x += L; } }",
      "}",
    ].join("\n");
    expect(concat(code)).toEqual([]);
  });

  it("détecte toujours un littéral ajouté à une chaîne dans une boucle", () => {
    const code = ["function liste(noms) {", "  let html = \"\";", "  for (const n of noms) {", "    html += \"<li>\" + n;", "  }", "}"].join("\n");
    expect(concat(code)).toHaveLength(1);
  });
});
