// GreenSkill : détecteur de code gourmand (étape 3 : réseau en boucle, re-rendus React).
// Les familles « poids » et « algorithmes/chaînes », le gain détaillé et le score
// arrivent aux étapes suivantes du plan.

export type Severite = "critique" | "majeure" | "mineure";

export interface Fichier {
  chemin: string;
  contenu: string;
}

export interface Gain {
  ko: number;
  requetes: number;
  rendus: number;
}

export interface Detection {
  titre: string;
  categorie: "réseau" | "re-rendus" | "poids" | "algorithmes";
  severite: Severite;
  fichier: string;
  ligne: number;
  occurrences: number;
  gain: Gain;
}

export interface Rapport {
  detections: Detection[];
  score: number;
  note: "A" | "B" | "C" | "D" | "E";
}

const RE_BOUCLE = /\b(for|while)\b[^{]*\{|\.(forEach|map)\s*\(/;
const RE_RESEAU = /\b(fetch|axios\.\w+|XMLHttpRequest)\b\s*\(?/;
// Appel « setXxx(...) » en tête de ligne ; une ligne qui finit par « { » est une définition de méthode.
const RE_SETTER_EN_TETE = /^\s*set[A-Z]\w*\s*\((?!.*\{\s*$)/;
const RE_HOOK_EFFET = /\b(useEffect|useLayoutEffect|useCallback|useMemo)\s*\(|=>\s*\{/;
// Boucle sans accolade sur la ligne (ex. « for (...) resume += t; »).
// Fonction déclarée dans un bloc (gestionnaire de clic, etc.) : son corps ne s'exécute pas au rendu.
const RE_FONCTION = /\bfunction\b/;
// .map ouvert dans une expression JSX (« {liste.map( ») : dessine des éléments affichés, ce n'est pas un algorithme.
const RE_MAP_JSX = /\{\s*\w[\w.?!]*\.map\s*\(/;
const RE_BOUCLE_INLINE = /^\s*(for|while)\s*\(.*\)\s*[^{\s]/;
// Import d'une bibliothèque entière, avec une taille estimée (Ko) à gagner.
const RE_IMPORT_LOURD = /^\s*import\s+(?:[\w*{},]+\s+)+from\s+["'](lodash|moment)["']/;
const POIDS_KO: Record<string, number> = { lodash: 70, moment: 60 };
// Concaténation de chaîne : « x += ... » avec un littéral entre guillemets.
const RE_CONCAT_CHAINE = /\+=/;
const RE_LITTERAL = /["'`]/;

// Compte les accolades ouvrantes et fermantes d'une ligne.
function profondeur(ligne: string): number {
  let d = 0;
  for (const c of ligne) {
    if (c === "{") d++;
    else if (c === "}") d--;
  }
  return d;
}

// « ignoree » : détections jugées fausses (statut du skill) ; listées, mais hors du score.
export function analyser(fichiers: Fichier[], ignoree: (d: Detection) => boolean = () => false): Rapport {
  const detections: Detection[] = [];

  for (const { chemin, contenu } of fichiers) {
    const lignes = contenu.split("\n");
    // Pile des blocs de boucle (profondeur au moment de l'ouverture).
    const boucles: number[] = [];
    // Pile des blocs d'effet, de callback ou de fonction interne : un setState dedans n'est pas un rendu.
    const effets: number[] = [];
    let niveau = 0;

    lignes.forEach((texte, i) => {
      const numero = i + 1;
      const avant = niveau;
      const delta = profondeur(texte);

      // Un appel réseau dans une boucle ouverte (ligne courante ou précédentes).
      if (RE_RESEAU.test(texte) && boucles.length > 0) {
        detections.push({
          titre: "Appel réseau dans une boucle",
          categorie: "réseau",
          severite: "critique",
          fichier: chemin,
          ligne: numero,
          occurrences: 1,
          gain: { ko: 0, requetes: 1, rendus: 0 },
        });
      }

      // Poids : import d'une bibliothèque entière.
      const lourd = RE_IMPORT_LOURD.exec(texte);
      if (lourd) {
        detections.push({
          titre: `Bibliothèque entière importée : ${lourd[1]}`,
          categorie: "poids",
          severite: "mineure",
          fichier: chemin,
          ligne: numero,
          occurrences: 1,
          gain: { ko: POIDS_KO[lourd[1]] ?? 0, requetes: 0, rendus: 0 },
        });
      }

      // Une boucle dans une boucle : coût quadratique.
      const bouclePlusUne = RE_BOUCLE.test(texte) || RE_BOUCLE_INLINE.test(texte);
      if (bouclePlusUne && boucles.length > 0) {
        const jsx = RE_MAP_JSX.test(texte);
        detections.push({
          titre: jsx ? "Listes imbriquées dans le JSX" : "Boucles imbriquées (coût quadratique)",
          categorie: "algorithmes",
          severite: jsx ? "mineure" : "majeure",
          fichier: chemin,
          ligne: numero,
          occurrences: 1,
          gain: { ko: 0, requetes: 0, rendus: 0 },
        });
      }

      // Concaténation de chaîne dans une boucle (ligne courante ou boucle inline).
      const dansBoucle = boucles.length > 0 || RE_BOUCLE_INLINE.test(texte);
      if (dansBoucle && RE_CONCAT_CHAINE.test(texte) && RE_LITTERAL.test(texte)) {
        detections.push({
          titre: "Chaîne concaténée dans une boucle",
          categorie: "algorithmes",
          severite: "mineure",
          fichier: chemin,
          ligne: numero,
          occurrences: 1,
          gain: { ko: 0, requetes: 0, rendus: 0 },
        });
      }

      // Un setState en tête de ligne, hors effet ou callback, déclenche un re-rendu.
      if (RE_SETTER_EN_TETE.test(texte) && effets.length === 0 && avant > 0) {
        detections.push({
          titre: "setState appelé pendant le rendu",
          categorie: "re-rendus",
          severite: "majeure",
          fichier: chemin,
          ligne: numero,
          occurrences: 1,
          gain: { ko: 0, requetes: 0, rendus: 1 },
        });
      }

      // Ouverture de bloc de boucle ou d'effet/callback sur cette ligne.
      if (RE_BOUCLE.test(texte) && delta > 0) boucles.push(avant + 1);
      const fonctionInterne = avant > 0 && RE_FONCTION.test(texte);
      if ((RE_HOOK_EFFET.test(texte) || fonctionInterne) && delta > 0) effets.push(avant + 1);

      niveau += delta;

      // Fermeture : on dépile dès que la profondeur repasse sous le niveau d'ouverture.
      while (boucles.length && niveau < boucles[boucles.length - 1]) boucles.pop();
      while (effets.length && niveau < effets[effets.length - 1]) effets.pop();
    });
  }

  const regroupees = regrouper(detections);
  const score = calculerScore(regroupees.filter((d) => !ignoree(d)));
  return { detections: regroupees, score, note: noter(score) };
}

// Pénalité par détection regroupée, selon sa sévérité. Valeurs proposées, à valider en équipe.
const PENALITE: Record<Severite, number> = { critique: 15, majeure: 8, mineure: 3 };

// Score sur 100 : 100 moins les pénalités, borné entre 0 et 100. Déterministe.
export function calculerScore(detections: Detection[]): number {
  const total = detections.reduce((somme, d) => somme + PENALITE[d.severite], 0);
  return Math.max(0, Math.min(100, 100 - total));
}

// Note A–E à partir du score. Seuils proposés, à valider en équipe.
export function noter(score: number): Rapport["note"] {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  if (score >= 40) return "D";
  return "E";
}

// Regroupe les détections identiques (même titre, même fichier) : on garde la
// première ligne, on compte les occurrences et on additionne les gains.
function regrouper(liste: Detection[]): Detection[] {
  const groupes = new Map<string, Detection>();
  for (const d of liste) {
    const cle = `${d.fichier}|${d.categorie}|${d.titre}`;
    const existant = groupes.get(cle);
    if (!existant) {
      groupes.set(cle, { ...d, gain: { ...d.gain } });
      continue;
    }
    existant.occurrences += d.occurrences;
    existant.gain.ko += d.gain.ko;
    existant.gain.requetes += d.gain.requetes;
    existant.gain.rendus += d.gain.rendus;
  }
  return [...groupes.values()];
}
