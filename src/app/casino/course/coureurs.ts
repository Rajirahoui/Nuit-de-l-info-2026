// Choix des coureurs d'une course : lu par la page, sur le serveur. À part de etat.ts, que l'écran importe :
// ce fichier lit le musée, l'écran n'a pas à l'embarquer (GreenSkill #30).
import { chercher, listerSalles } from "../../../lib/donnees/inventions";
// Le nombre de coureurs est fixé dans lib/jeux/course : le serveur refuse toute autre course (verifierCourse).
import { NOMBRE_COUREURS } from "../../../lib/jeux/course/course";

/** 4 inventions de 4 salles différentes, sans Mythique (hors échelle, elle écraserait la course). */
export function choisirCoureurs(hasard: () => number, nombre = NOMBRE_COUREURS): string[] {
  const salles = listerSalles().map((s) => s.id);
  const restantes = [...salles];
  const ids: string[] = [];
  while (ids.length < nombre && restantes.length > 0) {
    const salle = restantes.splice(Math.floor(hasard() * restantes.length), 1)[0];
    const candidates = chercher({ salle }).filter((i) => !i.mythique);
    if (candidates.length > 0) ids.push(candidates[Math.floor(hasard() * candidates.length)].id);
  }
  return ids;
}
