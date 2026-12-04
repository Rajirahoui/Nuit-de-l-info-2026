// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";

// Le mélange de « Nouvelle partie » est fixé : aucun test ne dépend du vrai hasard. Avec 0, le paquet a, b, c devient b, c, a.
vi.mock("../../../lib/jeux/hasard", () => ({ hasard: () => 0 }));

import { afficher, type Ecran } from "../test/ecran";
import { Table } from "./table";

// Écarts : a → b = 10 ans, b → c = 25 ans (au-delà de 21 au total).
const a = { id: "a", titre: "Invention A", annee: 2010 };
const b = { id: "b", titre: "Invention B", annee: 2020 };
const c = { id: "c", titre: "Invention C", annee: 2045 };

const cartesPosees = (ecran: Ecran) => [...ecran.conteneur.querySelectorAll("li")].map((li) => li.textContent);
const peutJouer = (ecran: Ecran) => [ecran.bouton("Piocher").disabled, ecran.bouton("Rester").disabled].every((bloque) => !bloque);

describe("table de blackjack", () => {
  it("commence avec la première carte posée, total à 0, sans message de fin", async () => {
    const ecran = await afficher(<Table cartes={[a, b, c]} />);
    expect(ecran.texte()).toContain("Total : 0 / 21");
    expect(cartesPosees(ecran)).toEqual(["Invention A · 2010"]);
    expect(peutJouer(ecran)).toBe(true);
    expect(ecran.texte()).not.toMatch(/Perdu|Partie terminée/);
  });

  it("piocher ajoute l'écart d'années, et dépasser 21 fait perdre et bloque le jeu", async () => {
    const ecran = await afficher(<Table cartes={[a, b, c]} />);
    await ecran.appuyer("Piocher");
    expect(ecran.texte()).toContain("Total : 10 / 21");
    expect(cartesPosees(ecran)).toEqual(["Invention A · 2010", "Invention B · 2020(+10)"]);
    expect(peutJouer(ecran)).toBe(true);

    await ecran.appuyer("Piocher");
    expect(ecran.texte()).toContain("Perdu : 35 ans, au-delà de 21.");
    expect(cartesPosees(ecran)).toHaveLength(3);
    expect(peutJouer(ecran)).toBe(false);
  });

  it.each([
    ["rester arrête la partie avec le total courant", [a, b, c], ["Piocher", "Rester"]],
    ["piocher la dernière carte puis une de plus termine la partie au lieu de planter", [a, b], ["Piocher", "Piocher"]],
  ])("%s", async (_cas, cartes, coups) => {
    const ecran = await afficher(<Table cartes={cartes} />);
    for (const coup of coups) await ecran.appuyer(coup);
    expect(ecran.texte()).toContain("Partie terminée : 10 ans. Bien joué.");
    expect(peutJouer(ecran)).toBe(false);
  });

  it("rester sans avoir pioché : la partie s'arrête à 0 an, sans « Bien joué »", async () => {
    const ecran = await afficher(<Table cartes={[a, b, c]} />);
    await ecran.appuyer("Rester");
    expect(ecran.texte()).toContain("Partie terminée sans piocher : 0 an.");
    expect(ecran.texte()).not.toContain("Bien joué");
    expect(peutJouer(ecran)).toBe(false);
  });

  it("n'annonce aux lecteurs d'écran que le total et le message de fin, pas toute la table", async () => {
    const ecran = await afficher(<Table cartes={[a, b]} />);
    await ecran.appuyer("Piocher");
    await ecran.appuyer("Rester");
    const annonces = [...ecran.conteneur.querySelectorAll("[aria-live]")];
    expect(annonces.map((zone) => zone.textContent)).toEqual(["Total : 10 / 21Partie terminée : 10 ans. Bien joué."]);
    expect(annonces[0].querySelector("button, li")).toBeNull();
  });

  it("nouvelle partie : paquet re-mélangé, total à 0, on peut rejouer", async () => {
    const ecran = await afficher(<Table cartes={[a, b, c]} />);
    await ecran.appuyer("Piocher");
    await ecran.appuyer("Piocher");
    expect(peutJouer(ecran)).toBe(false);

    await ecran.appuyer("Nouvelle partie");
    expect(ecran.texte()).toContain("Total : 0 / 21");
    expect(cartesPosees(ecran)).toEqual(["Invention B · 2020"]);
    expect(peutJouer(ecran)).toBe(true);
    expect(ecran.texte()).not.toMatch(/Perdu/);
  });
});
