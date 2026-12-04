// Accès au contenu du musée (salles et inventions). Vocabulaire : 01_CERVEAU_SUJET/GLOSSAIRE.md (dark-brain).
import { gradeDe } from "../cartes/grades";
import inventionsJson from "./inventions.json";
import sallesJson from "./salles.json";

export type IdSalle = "sante" | "climat" | "espace" | "numerique" | "sport" | "societe";

export type Salle = {
  id: IdSalle;
  nom: string;
  accroche: string;
  texte: string;
};

/** Impact de 1 à 4 : il fixe le grade de la carte. */
export type Impact = 1 | 2 | 3 | 4;

export type Grade = "Commune" | "Rare" | "Épique" | "Légendaire" | "Mythique";

export type Invention = {
  id: string;
  titre: string;
  annee: number;
  salle: IdSalle;
  impact: Impact;
  texte: string;
  /** Hors échelle : seulement les cartes Claude et CGI. */
  mythique?: boolean;
};

export type InventionAvecGrade = Invention & { grade: Grade };

export type Criteres = {
  motCle?: string;
  annee?: number;
  salle?: string;
};

const SALLES = sallesJson as Salle[];
const INVENTIONS = inventionsJson as Invention[];

// `gradeDe` vit dans cartes/grades (fichier sans données, importable par un écran) ; on le réexporte tel quel.
export { gradeDe };

function avecGrade(invention: Invention): InventionAvecGrade {
  return { ...invention, grade: gradeDe(invention) };
}

/** Minuscules et sans accents, pour une recherche tolérante. */
function normaliser(texte: string): string {
  return texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function listerSalles(): Salle[] {
  return SALLES;
}

/** Le nom d'une salle pour l'affichage ; son identifiant si les données ne la connaissent pas (jamais un texte vide). */
export function nomDeSalle(id: string): string {
  return SALLES.find((s) => s.id === id)?.nom ?? id;
}

export function inventionsDeSalle(idSalle: string): InventionAvecGrade[] {
  return INVENTIONS.filter((i) => i.salle === idSalle)
    .sort((a, b) => a.annee - b.annee)
    .map(avecGrade);
}

export function trouverInvention(id: string): InventionAvecGrade | undefined {
  const invention = INVENTIONS.find((i) => i.id === id);
  return invention && avecGrade(invention);
}

export function chercher({ motCle, annee, salle }: Criteres): InventionAvecGrade[] {
  const mot = motCle ? normaliser(motCle.trim()) : "";
  return INVENTIONS.filter(
    (i) =>
      (annee === undefined || i.annee === annee) &&
      (salle === undefined || i.salle === salle) &&
      (mot === "" || normaliser(`${i.titre} ${i.texte}`).includes(mot)),
  ).map(avecGrade);
}
