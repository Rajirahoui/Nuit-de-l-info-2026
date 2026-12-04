import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Rapport } from "../src/analyse";
import { doitAnalyser, estIgnoree, versContrat } from "../src/contrat";

const rapport: Rapport = {
  score: 77,
  note: "B",
  detections: [
    {
      titre: "Appel réseau dans une boucle",
      categorie: "réseau",
      severite: "critique",
      fichier: "src/a.ts",
      ligne: 4,
      occurrences: 3,
      gain: { ko: 0, requetes: 3, rendus: 0 },
    },
    {
      titre: "Bibliothèque entière importée : lodash",
      categorie: "poids",
      severite: "mineure",
      fichier: "src/b.ts",
      ligne: 1,
      occurrences: 1,
      gain: { ko: 70, requetes: 0, rendus: 0 },
    },
  ],
};

describe("versContrat", () => {
  const sortie = versContrat(rapport, "2026-12-04T00:00:00.000Z");

  it("garde score, note et date, en version 1", () => {
    expect(sortie).toMatchObject({ version: 1, date: "2026-12-04T00:00:00.000Z", score: 77, note: "B" });
  });

  it("traduit la catégorie en famille et le titre en règle stable", () => {
    expect(sortie.detections.map((d) => [d.famille, d.regle])).toEqual([
      ["reseau", "appel-reseau-dans-une-boucle"],
      ["poids", "bibliotheque-entiere-importee"],
    ]);
  });

  it("donne un id stable <regle>:<fichier>:<ligne> et le titre en message", () => {
    expect(sortie.detections[0].id).toBe("appel-reseau-dans-une-boucle:src/a.ts:4");
    expect(sortie.detections[1].message).toBe("Bibliothèque entière importée : lodash");
  });

  it("additionne les gains dans totaux", () => {
    expect(sortie.totaux).toEqual({ ko: 70, requetes: 3, rendus: 0 });
  });
});

describe("doitAnalyser", () => {
  it("garde le code source JS/TS, sans tests, fixtures ni dossiers générés", () => {
    expect(doitAnalyser("src/app/page.tsx")).toBe(true);
    expect(doitAnalyser("src/lib/donnees/inventions.ts")).toBe(true);
    expect(doitAnalyser("src/lib/donnees/inventions.test.ts")).toBe(false);
    // Support de test (base Postgres embarquée des tests) : jamais exécuté pour un visiteur.
    expect(doitAnalyser("src/lib/supabase/base-de-test.ts")).toBe(false);
    expect(doitAnalyser("src/lib/contest.ts")).toBe(true);
    expect(doitAnalyser("src/lib/ab-test.ts")).toBe(true);
    expect(doitAnalyser("outils/greenskill/tests/fixtures/gourmand.txt")).toBe(false);
    expect(doitAnalyser("node_modules/react/index.js")).toBe(false);
    expect(doitAnalyser(".next/server/app.js")).toBe(false);
    expect(doitAnalyser("src/lib/donnees/inventions.json")).toBe(false);
  });
});

describe("familles mémoire et entrées-sorties (#90)", () => {
  it("passent dans le format du skill", () => {
    const sortie = versContrat(
      {
        score: 84,
        note: "B",
        detections: [
          { titre: "Copie profonde par JSON (parse de stringify)", categorie: "mémoire", severite: "majeure", fichier: "src/a.ts", ligne: 1, occurrences: 1, gain: { ko: 0, requetes: 0, rendus: 0 } },
          { titre: "Lecture de fichier dans une boucle", categorie: "entrées-sorties", severite: "majeure", fichier: "src/b.ts", ligne: 3, occurrences: 1, gain: { ko: 0, requetes: 0, rendus: 0 } },
        ],
      },
      "2026-12-04T01:00:00.000Z",
    );
    expect(sortie.detections.map((d) => [d.famille, d.regle])).toEqual([
      ["memoire", "copie-profonde-par-json"],
      ["es", "lecture-de-fichier-dans-une-boucle"],
    ]);
  });
});

describe("estIgnoree", () => {
  it("reconnaît par son id une détection au statut ignoree, et seulement celle-là", () => {
    const fichier = join(mkdtempSync(join(tmpdir(), "greenskill-")), "statuts.json");
    writeFileSync(
      fichier,
      JSON.stringify({
        "appel-reseau-dans-une-boucle:src/a.ts:4": "ignoree",
        "bibliotheque-entiere-importee:src/b.ts:1": "traitee",
      }),
    );
    expect(rapport.detections.map(estIgnoree(fichier))).toEqual([true, false]);
  });

  it("reconnaît aussi une clé « règle:fichier » sans ligne : le statut tient quand le fichier bouge", () => {
    const fichier = join(mkdtempSync(join(tmpdir(), "greenskill-")), "statuts.json");
    writeFileSync(fichier, JSON.stringify({ "appel-reseau-dans-une-boucle:src/a.ts": "ignoree", "bibliotheque-entiere-importee:src/b.ts:1": "a_traiter" }));
    expect(rapport.detections.map(estIgnoree(fichier))).toEqual([true, false]);
  });

  it("sans fichier de statuts (clone neuf), rien n'est ignoré", () => {
    expect(rapport.detections.map(estIgnoree(join(tmpdir(), "absent", "statuts.json")))).toEqual([false, false]);
  });
});
