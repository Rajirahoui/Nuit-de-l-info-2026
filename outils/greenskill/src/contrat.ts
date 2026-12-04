// Passe du rapport du détecteur (analyse.ts, #26) au format lu par le skill /greenskill-analyser (#29).
// Format : .claude/skills/greenskill-analyser/format-resultat.md
import type { Detection, Gain, Rapport } from "./analyse";

export type Famille = "reseau" | "rendu" | "poids" | "algo" | "memoire" | "es";

export interface DetectionContrat {
  id: string;
  regle: string;
  famille: Famille;
  severite: Detection["severite"];
  fichier: string;
  ligne: number;
  occurrences: number;
  message: string;
  gain: Gain;
}

export interface ResultatContrat {
  version: 1;
  date: string;
  score: number;
  note: Rapport["note"];
  detections: DetectionContrat[];
  totaux: Gain;
}

const FAMILLE: Record<Detection["categorie"], Famille> = {
  réseau: "reseau",
  "re-rendus": "rendu",
  poids: "poids",
  algorithmes: "algo",
  mémoire: "memoire",
  "entrées-sorties": "es",
};

/** « Bibliothèque entière importée : lodash » → « bibliotheque-entiere-importee ». */
export function regleDe(titre: string): string {
  return titre
    .split(/[:(]/)[0]
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function versContrat(rapport: Rapport, date: string): ResultatContrat {
  const detections = rapport.detections.map((d) => {
    const regle = regleDe(d.titre);
    return {
      id: `${regle}:${d.fichier}:${d.ligne}`,
      regle,
      famille: FAMILLE[d.categorie],
      severite: d.severite,
      fichier: d.fichier,
      ligne: d.ligne,
      occurrences: d.occurrences,
      message: d.titre,
      gain: { ...d.gain },
    };
  });
  const totaux = detections.reduce(
    (t, d) => ({ ko: t.ko + d.gain.ko, requetes: t.requetes + d.gain.requetes, rendus: t.rendus + d.gain.rendus }),
    { ko: 0, requetes: 0, rendus: 0 },
  );
  return { version: 1, date, score: rapport.score, note: rapport.note, detections, totaux };
}

const IGNORES = /(^|\/)(node_modules|\.next|out|build|coverage|fixtures|\.git|\.greenskill)\//;

/** Code source JS/TS à analyser : ni tests, ni fixtures, ni dossiers générés. */
export function doitAnalyser(chemin: string): boolean {
  return /\.(ts|tsx|js|jsx|mjs)$/.test(chemin) && !/\.test\.\w+$/.test(chemin) && !IGNORES.test(chemin);
}
