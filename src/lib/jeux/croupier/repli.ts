// Textes du croupier quand l'IA ne répond pas (clé absente, panne, quota) :
// le croupier parle toujours, à partir des vraies cotes et du vrai résultat.
import { listerSalles, trouverInvention } from "../../donnees/inventions";
import type { Cote } from "../course/course";

export type Niveau = "debutant" | "habitue" | "expert";

const pourcent = (p: number) => `${Math.round(p * 100)} %`;

function titreDe(id: string): string {
  return trouverInvention(id)?.titre ?? "Cette invention";
}

function trier(cotes: Cote[]): Cote[] {
  return [...cotes].sort((a, b) => b.probabilite - a.probabilite);
}

export function indiceDeRepli(cotes: Cote[], niveau: Niveau): string {
  const triees = trier(cotes);
  const favori = triees[0];
  const outsider = triees.at(-1);
  if (!favori || !outsider) return "Choisissez une invention et misez une carte : le croupier vous souhaite bonne chance.";

  if (niveau === "debutant") {
    return (
      `Le favori est ${titreDe(favori.id)}, avec ${pourcent(favori.probabilite)} de chances de gagner. ` +
      "Plus le pourcentage est haut, plus l'invention a de chances d'arriver en tête."
    );
  }
  if (niveau === "habitue") {
    return (
      `Favori : ${titreDe(favori.id)} (${pourcent(favori.probabilite)}). ` +
      `Outsider : ${titreDe(outsider.id)} (${pourcent(outsider.probabilite)}).`
    );
  }
  return `Les chances vont de ${pourcent(outsider.probabilite)} à ${pourcent(favori.probabilite)}. À vous de jouer.`;
}

export function explicationDeRepli(gagnant: string, cotes: Cote[]): string {
  const invention = trouverInvention(gagnant);
  const cote = cotes.find((c) => c.id === gagnant);
  const favori = trier(cotes)[0];
  const nom = invention ? `${invention.titre} (${invention.annee})` : "Cette invention";
  if (!cote) return `${nom} a gagné la course.`;

  const verdict =
    favori && favori.id === gagnant ? "Un résultat logique : c'était la favorite." : "Une belle surprise : elle n'était pas favorite.";
  return `${nom} a gagné la course. Elle avait ${pourcent(cote.probabilite)} de chances. ${verdict}`;
}

export function salleDeRepli(gagnant: string): string {
  const invention = trouverInvention(gagnant);
  const salle = invention && listerSalles().find((s) => s.id === invention.salle);
  if (!invention || !salle) return "Prolongez la visite en parcourant les salles du musée.";
  return `Pour en savoir plus sur ${invention.titre}, visitez la salle ${salle.nom} : ${salle.accroche}`;
}
