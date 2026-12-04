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

  // Les listes de l'élément courant ({m.colors.map}) ne sont plus signalées (#118) : la liste intérieure vient d'ailleurs.
  it("classe un .map imbriqué dans le JSX en mineure (fiche-simple.tsx)", () => {
    const code = [
      "export function FicheSimple({ lots, couleurs }: { lots: Lot[]; couleurs: Couleur[] }) {",
      "  return (",
      "    <ul>",
      "      {lots.map((m) => (",
      "        <li key={m.modelId}>",
      "          {couleurs.map((c) => (",
      "            <span key={c.colorHexa} style={{ background: c.colorHexa }} />",
      "          ))}",
      "          Lot de {m.lot}, {couleurs.map((c) => c.colorLabel).join(' et ')}",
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

describe("GreenSkill : une boucle intérieure de taille fixe ou sur l'élément courant n'est pas quadratique", () => {
  const imbriquees = (contenu: string) =>
    analyser([{ chemin: "src/lib/scene.js", contenu }]).detections.filter((d) => d.categorie === "algorithmes" && d.titre !== "Recherche linéaire dans une boucle");

  it("ignore un tableau écrit dans le code et un appel à arguments numériques (zones du musée 3D)", () => {
    const code = [
      "function rayons(slots, levels) {",
      "  for (const s of slots) {",
      "    [-0.6, 0.6].forEach((dx) => poser(s, dx));",
      "    for (const ry of [0, Math.PI]) tourner(s, ry);",
      "  }",
      "  levels.forEach((y) => {",
      "    along(3).forEach((dx) => poser(y, dx)); along(2, 1.0).forEach((dx) => poser(y, dx));",
      "    if (y > 1) [-0.27, 0.27].forEach((dx) => poser(y, dx)); else [0].forEach((dx) => poser(y, dx));",
      "  });",
      "}",
    ].join("\n");
    expect(imbriquees(code)).toEqual([]);
  });

  it("ignore des bornes constantes : nombre, const numérique ou table écrite du fichier, while borné", () => {
    const code = [
      "const TAILLE = 512, n = 4;",
      "const NOM_MAX = 63;",
      "const F = [[0, 1, 0], [1, 0, 0]];",
      "function texture(trouves) {",
      "  for (let y = 0; y < TAILLE; y++) {",
      "    for (let x = 0; x < TAILLE / 2; x++) {",
      "      for (let f = 0; f < F.length; f++) comparer(x, y, f);",
      "      for (let k = 0; k < n; k++) for (let q = 0; q <= 7; q++) peindre(x, y, k, q);",
      "    }",
      "  }",
      "  for (const t of trouves) {",
      "    while (debut > 0 && t.index - debut < NOM_MAX) debut--;",
      "  }",
      "}",
    ].join("\n");
    expect(imbriquees(code)).toEqual([]);
  });

  it("ignore le parcours parent → enfants : chaque élément n'est vu qu'une fois (boutique, cadres 3D, JSX)", () => {
    const code = [
      "const BANDE = [\"7\", \"BAR\", \"cerise\"];",
      "function lots(produit, strips) {",
      "  for (const st of strips) {",
      "    st.forEach((q) => pousser(q));",
      "    for (let i = 0; i < st.length - 1; i++) relier(st, i);",
      "  }",
      "  return produit.models.map((m) => {",
      "    const prix = Math.min(...m.skus.map((s) => s.price));",
      "    return { prix, couleurs: m.colors.map((c) => c.hexa), rendu: (",
      "      <div>{BANDE.map((b) => <span key={b} />)}</div>",
      "    ) };",
      "  });",
      "}",
    ].join("\n");
    expect(imbriquees(code)).toEqual([]);
  });

  it("détecte toujours une boucle triangulaire, un appel par tour et une ligne dont une seule boucle est légère", () => {
    const triangle = ["function paires(n) {", "  for (let i = 0; i < n; i++) {", "    for (let j = 0; j < i; j++) comparer(i, j);", "  }", "}"].join("\n");
    const appel = ["function visite(mots) {", "  for (const mot of mots) {", "    for (const i of chercher({ motCle: mot })) vus.set(i.id, i);", "  }", "}"].join("\n");
    const mixte = ["function cadre(strips, profil) {", "  for (const st of strips) {", "    st.forEach((q) => { for (const p of profil) pousser(q, p); });", "  }", "}"].join("\n");
    expect(imbriquees(triangle)).toHaveLength(1);
    expect(imbriquees(appel)).toHaveLength(1);
    expect(imbriquees(mixte)).toHaveLength(1);
  });
});

describe("GreenSkill : chercher dans l'élément courant ou dans une liste fixe n'est pas une recherche n × m", () => {
  const recherches = (contenu: string) =>
    analyser([{ chemin: "src/app/boutique/page.tsx", contenu }]).detections.filter((d) => d.titre.startsWith("Recherche linéaire"));

  it("ignore p.models.find dans listerProduits().map((p) => …) et [\"a\", \"b\"].includes (boutique)", () => {
    const code = [
      "export default function Boutique() {",
      "  return listerProduits().map((p) => {",
      "    const image = p.models.find((m) => m.image)?.image;",
      "    const promo = [\"soldes\", \"destockage\"].includes(p.etiquette);",
      "    return { image, promo };",
      "  });",
      "}",
    ].join("\n");
    expect(recherches(code)).toEqual([]);
  });

  it("détecte toujours une recherche dans une autre liste à chaque tour", () => {
    const code = ["function communs(a, b) {", "  for (const x of a) {", "    if (b.includes(x)) garder(x);", "  }", "}"].join("\n");
    expect(recherches(code)).toHaveLength(1);
  });
});

describe("GreenSkill : les assouplissements ne masquent pas les vraies doubles boucles (revue #118)", () => {
  const signalees = (lignes: string[]) =>
    analyser([{ chemin: "src/x.js", contenu: lignes.join("\n") }]).detections.filter((d) => d.titre.startsWith("Boucles") || d.titre.startsWith("Listes"));

  it.each([
    ["une MAJUSCULE qui n'est pas une constante numérique", ["function f(points) {", "  const N = points.length;", "  for (let i = 0; i < N; i++) {", "    for (let j = i + 1; j < N; j++) comparer(points[i], points[j]);", "  }", "}"]],
    ["un triangle dont l'index vient de entries()", ["function f(arr) {", "  for (const [i, a] of arr.entries()) {", "    for (let j = 0; j < i; j++) comparer(a, arr[j]);", "  }", "}"]],
    ["une méthode à argument numérique (slice(1))", ["function f(points) {", "  for (const a of points) {", "    points.slice(1).forEach((b) => comparer(a, b));", "  }", "}"]],
    ["une copie étalée [...liste]", ["function f(points) {", "  for (const a of points) {", "    [...points].forEach((b) => comparer(a, b));", "  }", "}"]],
    ["un for…of sur une copie étalée", ["function f(points) {", "  for (const a of points) {", "    for (const c of [...points]) comparer(a, c);", "  }", "}"]],
    ["new Array(n).fill(0).map", ["function f(lignes, n) {", "  for (const l of lignes) {", "    new Array(n).fill(0).map((_, k) => l * k);", "  }", "}"]],
    ["un nom déclaré const numérique ailleurs, mais variable ici", ["const n = 0;", "function f(items) {", "  let n = items.length;", "  for (let i = 0; i < n; i++) {", "    for (let j = 0; j < n; j++) comparer(i, j);", "  }", "}"]],
    ["un paramètre homonyme d'une const numérique", ["const n = 4;", "function f(n) {", "  for (let i = 0; i < n; i++) {", "    for (let j = 0; j < n; j++) comparer(i, j);", "  }", "}"]],
  ])("signale %s", (_, lignes) => {
    expect(signalees(lignes as string[])).toHaveLength(1);
  });
});
