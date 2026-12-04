// Tests du rapport GreenSkill (Vitest, lancés par npm test)
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "vitest";
import { executer, majHistorique, rapportHtml, rapportMarkdown, statutDe } from "./rapport.mjs";

const resultat = {
  version: 1,
  date: "2026-12-04T02:10:00.000Z",
  score: 72,
  note: "C",
  detections: [
    {
      id: "reseau-boucle:src/a.tsx:42", regle: "reseau-boucle", famille: "reseau", severite: "critique",
      fichier: "src/a.tsx", ligne: 42, occurrences: 30,
      message: "fetch dans une boucle <script>", gain: { ko: 0, requetes: 29, rendus: 0 },
    },
    {
      id: "chaine-concat:src/b.ts:7", regle: "chaine-concat", famille: "algo", severite: "mineure",
      fichier: "src/b.ts", ligne: 7, occurrences: 1,
      message: "concaténation dans une boucle", gain: { ko: 1, requetes: 0, rendus: 0 },
    },
  ],
  totaux: { ko: 1, requetes: 29, rendus: 0 },
};

test("statutDe : à traiter par défaut, sinon le statut enregistré", () => {
  assert.equal(statutDe("x", {}), "a_traiter");
  assert.equal(statutDe("x", { x: "ignoree" }), "ignoree");
  // Clé « règle:fichier » sans ligne ; la clé exacte (avec ligne) l'emporte.
  assert.equal(statutDe("r:src/a.ts:42", { "r:src/a.ts": "ignoree" }), "ignoree");
  assert.equal(statutDe("r:src/a.ts:42", { "r:src/a.ts:42": "traitee", "r:src/a.ts": "ignoree" }), "traitee");
});

test("majHistorique : ajoute l'analyse, et remplace celle de même date", () => {
  const h1 = majHistorique([], resultat);
  assert.deepEqual(h1, [{ date: resultat.date, score: 72, note: "C", detections: 2, totaux: resultat.totaux }]);
  const h2 = majHistorique(h1, { ...resultat, score: 80, note: "B" });
  assert.equal(h2.length, 1);
  assert.equal(h2[0].score, 80);
  const h3 = majHistorique(h2, { ...resultat, date: "2026-12-04T05:00:00.000Z", score: 90, note: "A" });
  assert.deepEqual(h3.map((a) => a.score), [80, 90]);
});

test("rapportMarkdown : score, note, détections triées par sévérité, statut", () => {
  const md = rapportMarkdown(resultat, [], { "chaine-concat:src/b.ts:7": "traitee" });
  assert.match(md, /Score : 72\/100 · note C/);
  assert.ok(md.indexOf("critique") < md.indexOf("mineure"));
  assert.match(md, /`src\/a\.tsx:42`/);
  assert.match(md, /traitée/);
  assert.match(md, /29 requêtes/);
});

test("rapportMarkdown : avant/après quand l'historique a au moins 2 analyses", () => {
  const historique = [
    { date: "2026-12-04T01:00:00.000Z", score: 55, note: "D", detections: 9, totaux: { ko: 300, requetes: 40, rendus: 12 } },
    { date: resultat.date, score: 72, note: "C", detections: 2, totaux: resultat.totaux },
  ];
  const md = rapportMarkdown(resultat, historique, {});
  assert.match(md, /Avant \/ après/);
  assert.match(md, /55 \(D\) → 72 \(C\)/);
});

test("rapportHtml : autonome, échappé, dépliable, avec courbe", () => {
  const historique = majHistorique([{ date: "2026-12-04T01:00:00.000Z", score: 55, note: "D", detections: 9, totaux: resultat.totaux }], resultat);
  const html = rapportHtml(resultat, historique, {});
  assert.match(html, /^<!doctype html>/);
  assert.doesNotMatch(html, /<script/i);
  assert.match(html, /&lt;script&gt;/);
  assert.equal((html.match(/<details/g) ?? []).length, 2);
  assert.match(html, /<svg/);
  assert.doesNotMatch(html, /https?:\/\//);
});

test("executer : écrit les 2 rapports et l'historique dans .greenskill/", () => {
  const dossier = mkdtempSync(join(tmpdir(), "greenskill-"));
  const gs = join(dossier, ".greenskill");
  mkdirSync(gs);
  writeFileSync(join(gs, "resultat.json"), JSON.stringify(resultat));
  executer(dossier);
  executer(dossier);
  assert.ok(existsSync(join(gs, "rapport-greenskill.md")));
  assert.ok(existsSync(join(dossier, "rapport-greenskill.html")));
  const historique = JSON.parse(readFileSync(join(gs, "historique.json"), "utf8"));
  assert.equal(historique.length, 1);
});
