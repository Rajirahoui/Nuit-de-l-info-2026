// @vitest-environment happy-dom
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ElementMusee, IdZone, PlanMusee, ZonePlan } from "../plan/types";
import { VueListe } from "./VueListe";

const ZONES: IdZone[] = ["atrium", "sante", "espace", "numerique", "climat", "defis", "jeu", "boutique"];
const vide: ZonePlan = { nom: "", cadres: [], objets: [] };
const crispr: ElementMusee = { type: "invention", id: "crispr-cas9", titre: "Les ciseaux génétiques CRISPR-Cas9", annee: 2012, grade: "Légendaire", image: null, credit: null };
const salle: ElementMusee = { type: "salle", id: "sante", nom: "Santé", accroche: "Soigner mieux" };

function plan(zones: Partial<Record<IdZone, ZonePlan>>): PlanMusee {
  return { zones: { ...Object.fromEntries(ZONES.map((z) => [z, vide])), ...zones } as Record<IdZone, ZonePlan> };
}

const rendre = (p: PlanMusee) => {
  document.body.innerHTML = renderToStaticMarkup(<VueListe plan={p} />);
  return document.body;
};

describe("vue liste du musée 3D : toute la visite sans 3D (#74)", () => {
  it("donne un vrai lien vers sa page à chaque élément du plan", () => {
    const page = rendre(
      plan({
        sante: { nom: "Santé", cadres: [crispr, salle], objets: [] },
        jeu: { nom: "Salle de jeu", cadres: [], objets: [{ type: "jeu", id: "bluff", nom: "Bluff : vrai ou faux futur" }] },
        boutique: { nom: "Sport", cadres: [], objets: [{ type: "produit", id: "velo", nom: "Vélo de ville" }] },
      }),
    );
    const liens = [...page.querySelectorAll("a")].map((a) => [a.getAttribute("href"), a.textContent]);
    expect(liens).toEqual([
      ["/inventions/crispr-cas9", "Les ciseaux génétiques CRISPR-Cas92012 · Légendaire"],
      ["/salles/sante", "Toute la salle SantéSoigner mieux"],
      ["/casino/bluff", "Bluff : vrai ou faux futurCasino des inventions"],
      ["/boutique/velo", "Vélo de villeBoutique"],
    ]);
  });

  it("titre chaque zone par le nom de sa salle, dans l'ordre de la visite", () => {
    const page = rendre(
      plan({
        jeu: { nom: "Salle de jeu", cadres: [], objets: [{ type: "jeu", id: "course", nom: "Course d'inventions" }] },
        sante: { nom: "Santé", cadres: [crispr], objets: [] },
        defis: { nom: "Salle des défis", cadres: [{ type: "defi", id: "greenskill", nom: "GreenSkill", objectif: "sobriété" }], objets: [] },
      }),
    );
    expect([...page.querySelectorAll("h2")].map((h) => h.textContent)).toEqual(["Santé", "Salle des défis", "Salle de jeu"]);
    expect(page.querySelector('a[href="/defis/greenskill"]')?.textContent).toBe("GreenSkillObjectif sobriété");
  });

  it("omet les zones vides et garde un titre aux zones sans nom", () => {
    const page = rendre(plan({ atrium: { nom: "", cadres: [crispr], objets: [] } }));
    expect([...page.querySelectorAll("h2")].map((h) => h.textContent)).toEqual(["Atrium"]);
    expect(page.querySelectorAll("section")).toHaveLength(1);
  });
});
