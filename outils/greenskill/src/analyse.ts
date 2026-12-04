// GreenSkill : détecteur de code gourmand. Familles et ressources visées (#90) :
// réseau (requêtes en boucle, N+1) et entrées-sorties (fichiers lus en boucle) → E/S ;
// re-rendus et algorithmes (boucles imbriquées, recherches linéaires, chaînes) → CPU ;
// mémoire (copies profondes, écouteurs et minuteries jamais retirés) → mémoire ; poids → réseau et mémoire.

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
  categorie: "réseau" | "re-rendus" | "poids" | "algorithmes" | "mémoire" | "entrées-sorties";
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
// Concaténation de chaîne : « x += "..." » (littéral dans la même instruction : « y += 2) { g.fillStyle = `…` » n'en est pas une)
// ou « x = x + ... », avec un littéral entre guillemets.
const RE_CONCAT_CHAINE = /\+=[^;{}]*["'`]|(\b[\w.$]+)\s*=\s*\1\s*\+/;
const RE_LITTERAL = /["'`]/;
// #90 — N+1 : un await (hors « for await ») ou une requête Supabase (.from("table"), .rpc("fn")) dans une boucle.
const RE_AWAIT = /\bawait\s/;
const RE_FOR_AWAIT = /\bfor\s+await\b/;
// Lecture d'un flux morceau par morceau (reader.read(), reader.cancel()) : même idiome que « for await », pas une requête par tour.
const RE_LECTURE_FLUX = /\bawait\s+[\w.]+\.(read|cancel)\(\s*\)/;
const RE_REQUETE_BASE = /\.(from|rpc)\s*\(\s*["'`]/;
// #90 — entrées-sorties : lecture de fichier dans une boucle.
const RE_LECTURE_FICHIER = /\b(readFileSync|readFile|statSync)\s*\(/;
// #90 — mémoire : copie profonde qui sérialise tout l'objet.
const RE_COPIE_JSON = /JSON\.parse\(\s*JSON\.stringify\(/;
// #90 — CPU : recherche linéaire dans une boucle (coût n × m).
const RE_RECHERCHE = /\.(includes|find|findIndex|indexOf|some)\(/;
const RE_RECHERCHE_G = new RegExp(RE_RECHERCHE.source, "g");
// #90 — mémoire : écouteurs et minuteries posés mais jamais retirés (un écouteur lié à un AbortController se retire seul).
const RE_AJOUT_ECOUTEUR = /\.addEventListener\(/g;
const RE_RETRAIT_ECOUTEUR = /\.removeEventListener\(/g;
const RE_MINUTERIE = /\bsetInterval\(/g;
const RE_ARRET_MINUTERIE = /\bclearInterval\(/g;

const compter = (texte: string, re: RegExp) => (texte.match(re) ?? []).length;

/** Écouteurs et minuteries d'un fichier qui ne sont jamais retirés, et la ligne du premier. */
function fuites(lignes: string[]): { nombre: number; ligne: number } {
  const sansSignal = lignes.filter((l) => !/\bsignal\b/.test(l)).join("\n");
  const tout = lignes.join("\n");
  const nombre =
    Math.max(0, compter(sansSignal, RE_AJOUT_ECOUTEUR) - compter(tout, RE_RETRAIT_ECOUTEUR)) +
    Math.max(0, compter(tout, RE_MINUTERIE) - compter(tout, RE_ARRET_MINUTERIE));
  const premiere = lignes.findIndex((l) => (/\.addEventListener\(/.test(l) && !/\bsignal\b/.test(l)) || /\bsetInterval\(/.test(l));
  return { nombre, ligne: premiere + 1 };
}

// #118 — Boucle intérieure qui ne fait pas un carré des données : taille fixe écrite dans le code (tableau littéral
// sans copie étalée, borne en nombre ou en const numérique du fichier, table « const T = [a, b] », fonction appelée
// avec des nombres comme « along(3) ») ou parcours de l'élément courant d'une boucle englobante (parent → enfants).
// Le nom ne suffit jamais : une MAJUSCULE n'est pas une constante tant qu'elle n'est pas déclarée avec un littéral.
const RE_FOR = /\bfor\s*\(/g;
const RE_FOR_COMPTEUR = /\bfor\s*\([^;)]*;\s*[\w$.]+\s*<=?\s*([^;\s][^;]*);/g;
const RE_FOR_OF = /\bfor\s*\(\s*(?:const|let|var)\s+(\[[^\]]*\]|\{[^}]*\}|[\w$]+)\s+of\s+/g;
const RE_WHILE = /\bwhile\s*\(([^)]*)/g;
const RE_PARCOURS = /\.(?:forEach|map)\s*\(/g;
// Premier paramètre d'un forEach/map : l'élément (le second est l'index).
const RE_PARAM_PARCOURS = /\.(?:forEach|map)\s*\(\s*(?:\(\s*(\[[^\]]*\]|\{[^}]*\}|[\w$]+)|([\w$]+)\s*=>)/g;
const RE_ARGS_NUMERIQUES = /^\s*-?[\d.]+(\s*,\s*-?[\d.]+)*\s*$/;
const RE_IDENTIFIANT = /[A-Za-z_$][\w$]*/g;
const RE_CHAINE = /(?<![\w$])[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*/g;

const identifiants = (texte: string) => texte.match(RE_IDENTIFIANT) ?? [];

/** Noms des éléments parcourus par les boucles de la ligne (for…of, premier paramètre de forEach/map). */
function elementsDeBoucle(texte: string): string[] {
  const noms: string[] = [];
  for (const m of texte.matchAll(RE_FOR_OF)) noms.push(...identifiants(m[1]));
  for (const m of texte.matchAll(RE_PARAM_PARCOURS)) noms.push(...identifiants(m[1] ?? m[2] ?? ""));
  return noms;
}

/** Indice du crochet qui ferme celui ouvert en `debut`. */
function fermante(texte: string, debut: number): number {
  let d = 0;
  for (let i = debut; i < texte.length; i++) {
    if (texte[i] === "[") d++;
    else if (texte[i] === "]" && --d === 0) return i;
  }
  return -1;
}

/** Tableau écrit en entier à partir de `debut` (« [a, b] ») : fermé, sans copie étalée « ...liste ». */
function tableauLitteral(texte: string, debut: number): boolean {
  const fin = fermante(texte, debut);
  return fin > debut && !texte.slice(debut, fin).includes("...");
}

/**
 * Constantes du fichier : « const n = 4 » (nombre) et « const T = [a, b] » (table écrite en entier).
 * Un nom lié ailleurs autrement (let, var, paramètre, autre const) n'en est pas une : la portée n'est pas suivie.
 */
function constantesDuFichier(contenu: string): { constantes: Set<string>; tables: Set<string> } {
  const constantes = new Set<string>();
  const tables = new Set<string>();
  const autres = new Set<string>();
  for (const decl of contenu.matchAll(/\bconst\s+([^;]+)/g)) {
    for (const m of decl[1].matchAll(/(?<![\w$])([A-Za-z_$][\w$]*)\s*(?::[^=,]+)?=(?![=>])/g)) {
      const suite = decl[1].slice(m.index + m[0].length).trimStart();
      if (/^-?\d[\d.]*\s*(,|$)/.test(suite)) constantes.add(m[1]);
      else if (suite.startsWith("[") && tableauLitteral(suite, 0)) tables.add(m[1]);
      else autres.add(m[1]);
    }
  }
  for (const m of contenu.matchAll(/\b(?:let|var)\s+([A-Za-z_$][\w$]*)/g)) autres.add(m[1]);
  for (const m of contenu.matchAll(/\bfunction\b[^(]*\(([^)]*)\)|\(([^()]*)\)\s*=>|(?<![\w$])([A-Za-z_$][\w$]*)\s*=>/g)) {
    for (const nom of identifiants(m[1] ?? m[2] ?? m[3] ?? "")) autres.add(nom);
  }
  for (const nom of autres) {
    constantes.delete(nom);
    tables.delete(nom);
  }
  return { constantes, tables };
}

type Connus = { elements: Set<string>; constantes: Set<string>; tables: Set<string> };

/** Une liste qu'on peut parcourir sans carré : l'élément courant (ou un de ses enfants) ou une table fixe. */
const racineFixe = (racine: string, connus: Connus) => connus.elements.has(racine) || connus.tables.has(racine);

/** Une borne faite de nombres, de consts numériques, ou de « x.length » d'un élément courant ou d'une table fixe. */
function borneFixe(expr: string, connus: Connus): boolean {
  return (expr.match(RE_CHAINE) ?? []).every((c) => {
    const [racine, ...suite] = c.split(".").map((morceau) => morceau.trim());
    // Un nom seul doit être une const numérique : un index « i » n'est pas une borne fixe (« j < i » est un triangle).
    return suite.length === 0 ? connus.constantes.has(racine) : racineFixe(racine, connus);
  });
}

/** Indice de l'ouvrante qui ferme le dernier caractère de `texte`. */
function ouvrante(texte: string, ouvre: string, ferme: string): number {
  let d = 0;
  for (let i = texte.length - 1; i >= 0; i--) {
    if (texte[i] === ferme) d++;
    else if (texte[i] === ouvre && --d === 0) return i;
  }
  return -1;
}

/** Racine de la chaîne « a.b.c » qui termine `texte` (« ...a.b » : copie étalée de a.b ; « f().b » : aucune). */
function racineEnFin(texte: string): string {
  const t = texte.trimEnd();
  let i = t.length;
  while (i > 0 && /[\w$.]/.test(t[i - 1])) i--;
  const chaine = t.slice(i).startsWith("...") ? t.slice(i + 3) : t.slice(i);
  return /^[A-Za-z_$][\w$]*/.exec(chaine)?.[0] ?? "";
}

/** Ce qu'un forEach/map/includes… parcourt (le texte qui le précède) est-il de taille fixe ou un enfant de l'élément courant ? */
function receveurFixe(avant: string, connus: Connus): boolean {
  const t = avant.trimEnd();
  if (t.endsWith("]")) {
    const debut = ouvrante(t, "[", "]");
    if (debut < 0) return false;
    const precedent = t.slice(0, debut).trimEnd();
    // « [a, b] » est un tableau littéral (aussi après « if (…) », « else », « return ») ; « T[i] » une case de table.
    const motCle = /\b(else|return|of|in|do)$/.test(precedent) || (precedent.endsWith(")") && /\b(if|while|for)\s*$/.test(precedent.slice(0, ouvrante(precedent, "(", ")"))));
    if (motCle || !/[\w$)\]]$/.test(precedent)) return tableauLitteral(t, debut);
    return racineFixe(racineEnFin(precedent), connus);
  }
  if (t.endsWith(")")) {
    const debut = ouvrante(t, "(", ")");
    const appelant = t.slice(0, Math.max(debut, 0)).trimEnd();
    // « along(3) » : une fonction appelée avec des nombres ; pas une méthode (« liste.slice(1) ») ni un « new ».
    return debut >= 0 && RE_ARGS_NUMERIQUES.test(t.slice(debut + 1, -1)) && /(^|[^.\w$])[A-Za-z_$][\w$]*$/.test(appelant) && !/\bnew\s+[\w$]+$/.test(appelant);
  }
  return racineFixe(racineEnFin(t), connus);
}

/** Toutes les boucles ouvertes sur la ligne sont-elles de taille fixe ou sur l'élément courant ? */
function boucleLegere(texte: string, connus: Connus): boolean {
  const verdicts: boolean[] = [];
  const compteurs = [...texte.matchAll(RE_FOR_COMPTEUR)];
  const forOf = [...texte.matchAll(RE_FOR_OF)];
  // Un for d'une autre forme (décompte, for…in) : inconnu, donc pas léger.
  if (compteurs.length + forOf.length !== compter(texte, RE_FOR)) return false;
  for (const m of compteurs) verdicts.push(borneFixe(m[1], connus));
  for (const m of forOf) {
    const apres = texte.slice(m.index + m[0].length);
    const chaine = apres.match(/^([A-Za-z_$][\w$]*)(?:\s*\.\s*[\w$]+)*\s*\)/);
    verdicts.push(apres.startsWith("[") ? tableauLitteral(apres, 0) : chaine !== null && racineFixe(chaine[1], connus));
  }
  for (const m of texte.matchAll(RE_WHILE)) {
    const bornes = [...m[1].matchAll(/<=?\s*([\w$.]+)/g)].map((b) => b[1]);
    verdicts.push(!m[1].includes("||") && bornes.some((b) => /^\d/.test(b) || borneFixe(b, connus)));
  }
  for (const m of texte.matchAll(RE_PARCOURS)) verdicts.push(receveurFixe(texte.slice(0, m.index), connus));
  return verdicts.length > 0 && verdicts.every(Boolean);
}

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
    // Éléments parcourus par chaque boucle de la pile (même ordre que boucles).
    const elementsParBoucle: string[][] = [];
    const { constantes, tables } = constantesDuFichier(contenu);
    // Un « await x.read() » ne lit un flux que si le fichier en ouvre un (getReader).
    const litUnFlux = /\.getReader\(\)/.test(contenu);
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
      const connus = { elements: new Set([...elementsParBoucle.flat(), ...elementsDeBoucle(texte)]), constantes, tables };
      if (bouclePlusUne && boucles.length > 0 && !boucleLegere(texte, connus)) {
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

      // #90 — N+1 : une requête ou un await par tour de boucle (le fetch a déjà sa propre règle).
      const reseauDirect = RE_RESEAU.test(texte);
      const requete = (RE_AWAIT.test(texte) && !RE_FOR_AWAIT.test(texte) && !(litUnFlux && RE_LECTURE_FLUX.test(texte))) || RE_REQUETE_BASE.test(texte);
      if (boucles.length > 0 && requete && !reseauDirect) {
        detections.push({
          titre: "Requête ou await dans une boucle (N+1)",
          categorie: "réseau",
          severite: "critique",
          fichier: chemin,
          ligne: numero,
          occurrences: 1,
          gain: { ko: 0, requetes: 1, rendus: 0 },
        });
      }

      // #90 — entrées-sorties : un fichier relu à chaque tour de boucle.
      if (boucles.length > 0 && RE_LECTURE_FICHIER.test(texte)) {
        detections.push({
          titre: "Lecture de fichier dans une boucle",
          categorie: "entrées-sorties",
          severite: "majeure",
          fichier: chemin,
          ligne: numero,
          occurrences: 1,
          gain: { ko: 0, requetes: 0, rendus: 0 },
        });
      }

      // #90 — mémoire : JSON.parse(JSON.stringify(x)) sérialise puis recopie tout l'objet.
      if (RE_COPIE_JSON.test(texte)) {
        detections.push({
          titre: "Copie profonde par JSON (parse de stringify)",
          categorie: "mémoire",
          severite: "majeure",
          fichier: chemin,
          ligne: numero,
          occurrences: 1,
          gain: { ko: 0, requetes: 0, rendus: 0 },
        });
      }

      // #90 — CPU : includes/find dans une boucle = une boucle cachée dans la boucle.
      // #118 — sauf si chaque recherche porte sur l'élément courant ou une liste de taille fixe (receveurFixe).
      const rechercheLegere = [...texte.matchAll(RE_RECHERCHE_G)].every((m) => receveurFixe(texte.slice(0, m.index), connus));
      if (boucles.length > 0 && RE_RECHERCHE.test(texte) && !RE_BOUCLE.test(texte) && !rechercheLegere) {
        detections.push({
          titre: "Recherche linéaire dans une boucle (includes, find)",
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
      if (RE_BOUCLE.test(texte) && delta > 0) {
        boucles.push(avant + 1);
        elementsParBoucle.push(elementsDeBoucle(texte));
      }
      const fonctionInterne = avant > 0 && RE_FONCTION.test(texte);
      if ((RE_HOOK_EFFET.test(texte) || fonctionInterne) && delta > 0) effets.push(avant + 1);

      niveau += delta;

      // Fermeture : on dépile dès que la profondeur repasse sous le niveau d'ouverture.
      while (boucles.length && niveau < boucles[boucles.length - 1]) {
        boucles.pop();
        elementsParBoucle.pop();
      }
      while (effets.length && niveau < effets[effets.length - 1]) effets.pop();
    });

    // #90 — mémoire : écouteurs et minuteries du fichier jamais retirés (compte sur tout le fichier).
    const fuite = fuites(lignes);
    if (fuite.nombre > 0) {
      detections.push({
        titre: "Écouteur ou minuterie jamais retiré (fuite mémoire)",
        categorie: "mémoire",
        severite: "majeure",
        fichier: chemin,
        ligne: fuite.ligne,
        occurrences: fuite.nombre,
        gain: { ko: 0, requetes: 0, rendus: 0 },
      });
    }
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
