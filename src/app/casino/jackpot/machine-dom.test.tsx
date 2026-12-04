// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

// Le hasard est fixé à une seule valeur pour les trois rouleaux : aucun test ne dépend du vrai hasard ni de l'ordre des appels.
const tirage = vi.hoisted(() => ({ valeur: 0 }));
vi.mock("../../../lib/jeux/hasard", () => ({ hasard: () => tirage.valeur }));

import { afficher, laisserTourner } from "../test/ecran";
import { Machine } from "./machine";

// Deux Communes de la salle Santé dans les années 2000, données dans le désordre : la visite les remet par année.
const musee = [
  { id: "b", titre: "Invention B", annee: 2009, salle: "sante" as const, impact: 1 as const },
  { id: "a", titre: "Invention A", annee: 2007, salle: "sante" as const, impact: 1 as const },
  { id: "c", titre: "Invention C", annee: 2015, salle: "climat" as const, impact: 4 as const },
];
// La salle « numerique » n'a pas de nom ici : l'écran affiche alors son identifiant.
const salles = [{ id: "sante" as const, nom: "Santé" }];

const GAGNANT = 0; // Santé · années 2000 · Commune : la première valeur de chaque rouleau
const PERDANT = 0.5; // numerique · années 2020 · Épique : aucune invention ici
const hasardFixe = (valeur: number) => {
  tirage.valeur = valeur;
};

// Les rouleaux tournent puis s'arrêtent (minuteurs) : le temps est simulé.
beforeEach(() => void vi.useFakeTimers());

describe("machine du jackpot", () => {
  it("n'affiche aucun tirage avant le premier lancer", async () => {
    const ecran = await afficher(<Machine musee={musee} salles={salles} />);
    expect(ecran.conteneur.querySelector("[aria-live]")!.querySelectorAll("p, li")).toHaveLength(0);
    expect(ecran.conteneur.querySelector("[aria-live]")?.textContent).toBe("");
    expect(ecran.bouton("Tirer les rouleaux").disabled).toBe(false);
  });

  it("combinaison gagnante : affiche les rouleaux et la visite, dans l'ordre des années", async () => {
    hasardFixe(GAGNANT);
    const ecran = await afficher(<Machine musee={musee} salles={salles} />);
    await ecran.appuyer("Tirer les rouleaux");
    await laisserTourner();
    expect(ecran.texte()).toContain("Santé · années 2000 · Commune");
    // Seul le résultat est annoncé aux lecteurs d'écran : le bouton n'est pas dans la zone annoncée.
    const annonce = ecran.conteneur.querySelector("[aria-live]")!;
    expect(annonce.textContent).toContain("Jackpot ! Ta visite :");
    expect(annonce.querySelector("button")).toBeNull();
    expect(ecran.conteneur.querySelectorAll("[aria-live]")).toHaveLength(1);
    expect(ecran.texte()).toContain("Jackpot ! Ta visite :");
    expect([...ecran.conteneur.querySelectorAll("li")].map((li) => li.textContent)).toEqual(["Invention A · 2007", "Invention B · 2009"]);
  });

  it("combinaison sans invention : pas de visite, puis un nouveau tirage remplace l'ancien", async () => {
    hasardFixe(PERDANT);
    const ecran = await afficher(<Machine musee={musee} salles={salles} />);
    await ecran.appuyer("Tirer les rouleaux");
    await laisserTourner();
    expect(ecran.texte()).toContain("numerique · années 2020 · Épique");
    expect(ecran.texte()).toContain("Pas de chance cette fois");
    expect(ecran.conteneur.querySelectorAll("li")).toHaveLength(0);

    hasardFixe(GAGNANT);
    await ecran.appuyer("Tirer les rouleaux");
    await laisserTourner();
    expect(ecran.texte()).toContain("Jackpot ! Ta visite :");
    expect(ecran.texte()).not.toContain("Pas de chance");
  });

  it("les rouleaux tournent sans rien annoncer, puis s'arrêtent sur la salle, l'époque et le grade", async () => {
    hasardFixe(GAGNANT);
    const ecran = await afficher(<Machine musee={musee} salles={salles} />);
    expect(ecran.texte()).toContain("SalleÉpoqueGrade");
    await ecran.appuyer("Tirer les rouleaux");
    // Le bouton reste actif pour le clavier (le focus ne saute pas), mais se dit indisponible
    const bouton = ecran.bouton("Ça tourne…");
    expect(bouton.getAttribute("aria-disabled")).toBe("true");
    bouton.focus();
    expect(document.activeElement).toBe(bouton);
    expect(ecran.conteneur.querySelector("[aria-live]")?.textContent).toBe("");
    await laisserTourner();
    expect(ecran.texte()).toContain("Santéannées 2000Commune");
    expect(ecran.bouton("Tirer les rouleaux").getAttribute("aria-disabled")).toBe("false");
    expect(document.activeElement).toBe(bouton);
  });
});
