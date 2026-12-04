#!/usr/bin/env node
// Rapports GreenSkill (tâche #29) : lit .greenskill/resultat.json (format : format-resultat.md),
// met à jour .greenskill/historique.json, écrit .greenskill/rapport-greenskill.md et rapport-greenskill.html.
// Usage : node .claude/skills/greenskill-analyser/rapport.mjs [racine du repo]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ORDRE_SEVERITE = { critique: 0, majeure: 1, mineure: 2 };
const LIBELLE_STATUT = { a_traiter: "à traiter", traitee: "traitée", ignoree: "ignorée" };
const LIBELLE_FAMILLE = { reseau: "Réseau", rendu: "Rendus", poids: "Poids", algo: "Algorithmes", memoire: "Mémoire", es: "Entrées-sorties" };
const COULEUR_NOTE = { A: "#1a7f37", B: "#4c9a2a", C: "#b08800", D: "#c2410c", E: "#b91c1c" };

export function statutDe(id, statuts) {
  // Clé exacte, sinon « règle:fichier » sans ligne (statut qui tient quand le fichier bouge).
  return statuts[id] ?? statuts[id.replace(/:\d+$/, "")] ?? "a_traiter";
}

/** Ajoute l'analyse à l'historique ; une analyse de même date remplace la précédente. */
export function majHistorique(historique, resultat) {
  const entree = {
    date: resultat.date,
    score: resultat.score,
    note: resultat.note,
    detections: resultat.detections.length,
    totaux: resultat.totaux,
  };
  return [...historique.filter((a) => a.date !== resultat.date), entree].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
}

function trier(detections) {
  return [...detections].sort(
    (a, b) => ORDRE_SEVERITE[a.severite] - ORDRE_SEVERITE[b.severite] || b.occurrences - a.occurrences,
  );
}

function gainTexte({ ko = 0, requetes = 0, rendus = 0 }) {
  const morceaux = [];
  if (ko) morceaux.push(`${ko} Ko`);
  if (requetes) morceaux.push(`${requetes} requêtes`);
  if (rendus) morceaux.push(`${rendus} rendus`);
  return morceaux.join(", ") || "—";
}

function avantApres(historique) {
  if (historique.length < 2) return null;
  return { avant: historique[0], apres: historique[historique.length - 1] };
}

export function rapportMarkdown(resultat, historique, statuts) {
  const lignes = [
    "# Rapport GreenSkill",
    "",
    `Score : ${resultat.score}/100 · note ${resultat.note} · ${resultat.detections.length} détections · analyse du ${resultat.date}`,
    "",
    `Gain possible : ${gainTexte(resultat.totaux)}.`,
    "",
    "## Recommandations",
    "",
    "| Sévérité | Famille | Où | Problème | Gain | Statut |",
    "|---|---|---|---|---|---|",
    ...trier(resultat.detections).map(
      (d) =>
        `| ${d.severite} | ${LIBELLE_FAMILLE[d.famille] ?? d.famille} | \`${d.fichier}:${d.ligne}\` | ${d.message.replaceAll("|", "\\|")} (×${d.occurrences}) | ${gainTexte(d.gain)} | ${LIBELLE_STATUT[statutDe(d.id, statuts)]} |`,
    ),
  ];
  const aa = avantApres(historique);
  if (aa) {
    lignes.push(
      "",
      "## Avant / après",
      "",
      `Score : ${aa.avant.score} (${aa.avant.note}) → ${aa.apres.score} (${aa.apres.note})`,
      "",
      "| | Avant | Après |",
      "|---|---|---|",
      `| Détections | ${aa.avant.detections} | ${aa.apres.detections} |`,
      `| Ko gaspillés | ${aa.avant.totaux.ko} | ${aa.apres.totaux.ko} |`,
      `| Requêtes en trop | ${aa.avant.totaux.requetes} | ${aa.apres.totaux.requetes} |`,
      `| Rendus en trop | ${aa.avant.totaux.rendus} | ${aa.apres.totaux.rendus} |`,
    );
  }
  return lignes.join("\n") + "\n";
}

function echapper(texte) {
  return String(texte)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function courbe(historique) {
  const l = 600;
  const h = 160;
  const pas = historique.length > 1 ? (l - 40) / (historique.length - 1) : 0;
  const points = historique.map((a, i) => [20 + i * pas, h - 20 - (a.score / 100) * (h - 40)]);
  const ligne = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const ronds = points
    .map(
      ([x, y], i) =>
        `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"><title>${echapper(historique[i].date)} : ${historique[i].score}/100</title></circle>`,
    )
    .join("");
  return `<svg viewBox="0 0 ${l} ${h}" role="img" aria-label="Évolution du score sur ${historique.length} analyses">
  <line x1="20" y1="${h - 20}" x2="${l - 20}" y2="${h - 20}" class="axe"/>
  <polyline points="${ligne}" class="courbe"/>${ronds}
</svg>`;
}

export function rapportHtml(resultat, historique, statuts) {
  const couleur = COULEUR_NOTE[resultat.note] ?? "#555";
  const details = trier(resultat.detections)
    .map(
      (d) => `<details class="${echapper(d.severite)}">
  <summary><span class="badge">${echapper(d.severite)}</span> ${echapper(d.message)} <span class="gain">${echapper(gainTexte(d.gain))}</span></summary>
  <dl>
    <dt>Où</dt><dd><code>${echapper(d.fichier)}:${d.ligne}</code> (×${d.occurrences})</dd>
    <dt>Famille</dt><dd>${echapper(LIBELLE_FAMILLE[d.famille] ?? d.famille)}</dd>
    <dt>Règle</dt><dd><code>${echapper(d.regle)}</code></dd>
    <dt>Statut</dt><dd>${LIBELLE_STATUT[statutDe(d.id, statuts)]}</dd>
  </dl>
</details>`,
    )
    .join("\n");
  const aa = avantApres(historique);
  const tableau = aa
    ? `<h2>Avant / après</h2>
<table>
  <thead><tr><th></th><th>Avant</th><th>Après</th></tr></thead>
  <tbody>
    <tr><th>Score</th><td>${aa.avant.score} (${aa.avant.note})</td><td>${aa.apres.score} (${aa.apres.note})</td></tr>
    <tr><th>Détections</th><td>${aa.avant.detections}</td><td>${aa.apres.detections}</td></tr>
    <tr><th>Ko gaspillés</th><td>${aa.avant.totaux.ko}</td><td>${aa.apres.totaux.ko}</td></tr>
    <tr><th>Requêtes en trop</th><td>${aa.avant.totaux.requetes}</td><td>${aa.apres.totaux.requetes}</td></tr>
    <tr><th>Rendus en trop</th><td>${aa.avant.totaux.rendus}</td><td>${aa.apres.totaux.rendus}</td></tr>
  </tbody>
</table>`
    : "";
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rapport GreenSkill</title>
<style>
  :root { --fond: #f6f8f4; --texte: #1c2a1e; --carte: #fff; --bord: #d5e0d2; --vert: #1a7f37; }
  @media (prefers-color-scheme: dark) { :root { --fond: #0f1a12; --texte: #e3ede4; --carte: #17241a; --bord: #2c4031; --vert: #4ac26b; } }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px 16px; background: var(--fond); color: var(--texte); font: 16px/1.5 system-ui, sans-serif; }
  main { max-width: 860px; margin: 0 auto; }
  h1 { margin: 0 0 16px; }
  .score { display: flex; gap: 24px; align-items: center; flex-wrap: wrap; background: var(--carte); border: 1px solid var(--bord); border-radius: 12px; padding: 20px; }
  .note { width: 88px; height: 88px; border-radius: 50%; display: grid; place-items: center; font-size: 44px; font-weight: 700; color: #fff; background: ${couleur}; }
  .chiffre { font-size: 36px; font-weight: 700; }
  details { background: var(--carte); border: 1px solid var(--bord); border-left: 6px solid var(--bord); border-radius: 8px; margin: 8px 0; padding: 10px 14px; }
  details.critique { border-left-color: #b91c1c; } details.majeure { border-left-color: #c2410c; } details.mineure { border-left-color: #b08800; }
  summary { cursor: pointer; }
  .badge { font-size: 12px; text-transform: uppercase; font-weight: 700; margin-right: 6px; }
  .gain { float: right; color: var(--vert); font-weight: 600; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 4px 12px; margin: 10px 0 0; }
  dt { font-weight: 600; } dd { margin: 0; overflow-wrap: anywhere; }
  table { width: 100%; border-collapse: collapse; background: var(--carte); }
  th, td { border: 1px solid var(--bord); padding: 6px 10px; text-align: left; }
  svg { width: 100%; height: auto; background: var(--carte); border: 1px solid var(--bord); border-radius: 8px; }
  .axe { stroke: var(--bord); } .courbe { fill: none; stroke: var(--vert); stroke-width: 3; } circle { fill: var(--vert); }
</style>
</head>
<body>
<main>
<h1>Rapport GreenSkill</h1>
<section class="score" aria-label="Score">
  <div class="note" aria-label="Note ${echapper(resultat.note)}">${echapper(resultat.note)}</div>
  <div><div class="chiffre">${resultat.score}/100</div>
  <div>${resultat.detections.length} détections · gain possible : ${echapper(gainTexte(resultat.totaux))}</div>
  <div><small>Analyse du ${echapper(resultat.date)}</small></div></div>
</section>
<h2>Recommandations</h2>
${details || "<p>Aucune détection.</p>"}
${tableau}
<h2>Évolution du score</h2>
${courbe(historique)}
</main>
</body>
</html>
`;
}

function lireJson(chemin, defaut) {
  return existsSync(chemin) ? JSON.parse(readFileSync(chemin, "utf8")) : defaut;
}

export function executer(racine) {
  const gs = join(racine, ".greenskill");
  const resultat = lireJson(join(gs, "resultat.json"), null);
  if (!resultat) throw new Error(`Pas de ${join(gs, "resultat.json")} : lance d'abord l'analyse.`);
  const statuts = lireJson(join(gs, "statuts.json"), {});
  const historique = majHistorique(lireJson(join(gs, "historique.json"), []), resultat);
  writeFileSync(join(gs, "historique.json"), JSON.stringify(historique, null, 2) + "\n");
  writeFileSync(join(gs, "rapport-greenskill.md"), rapportMarkdown(resultat, historique, statuts));
  writeFileSync(join(racine, "rapport-greenskill.html"), rapportHtml(resultat, historique, statuts));
  return { resultat, historique };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { resultat } = executer(resolve(process.argv[2] ?? "."));
  console.log(`GreenSkill : ${resultat.score}/100, note ${resultat.note}. Rapports : .greenskill/rapport-greenskill.md, rapport-greenskill.html`);
}
