// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CHAUSSETTES, VELO, trouverProduit } from "../../../lib/boutique/produits";

// Boutique niveau 4 (#100) : choisir son niveau change toute la fiche, pas seulement un encadré.
// L'action serveur de réécriture est simulée ; le tri des avis tourne en repli (sans IA).
const ia = vi.hoisted(() => ({ texteSelonNiveau: vi.fn(async () => ({ texte: "Texte réécrit.", source: "ia" })) }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("../../../lib/ia/boutique/actions", async (original) => ({
  ...(await original<typeof import("../../../lib/ia/boutique/actions")>()),
  texteSelonNiveau: ia.texteSelonNiveau,
}));

import { AvisTries } from "./avis";
import { FicheAuNiveau, SelonNiveau } from "./contexte-niveau";
import { FicheSimple } from "./fiche-simple";
import { FicheTechnique } from "./fiche-technique";
import { TexteSelonNiveau } from "./niveau";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  document.body.innerHTML = "";
});

async function fiche(contenu: ReactNode) {
  const racine = document.createElement("div");
  document.body.append(racine);
  await act(async () => createRoot(racine).render(<FicheAuNiveau>{contenu}</FicheAuNiveau>));
  return racine;
}

const choisir = async (racine: HTMLElement, libelle: string) =>
  act(async () => [...racine.querySelectorAll("button")].find((b) => b.textContent === libelle)!.click());

describe("toute la fiche suit le niveau choisi", () => {
  it("vélo : en expert, les caractéristiques passent en tableau et les composants se déplient", async () => {
    const racine = await fiche(
      <>
        <FicheTechnique produit={trouverProduit(VELO)!} />
        <TexteSelonNiveau id={VELO} />
      </>,
    );
    expect(racine.querySelector("table")).toBeNull();
    expect(racine.querySelectorAll("details[open]")).toHaveLength(0);

    await choisir(racine, "Je pratique déjà");
    expect(ia.texteSelonNiveau).toHaveBeenCalledWith(VELO, "confirme");
    expect(racine.querySelector("table caption")?.textContent).toBe("Caractéristiques détaillées");
    expect(racine.querySelectorAll("details[open]").length).toBeGreaterThan(0);

    await choisir(racine, "Je débute");
    expect(racine.querySelector("table")).toBeNull();
  });

  it("chaussettes : en expert, « Ça tient ? » passe aussi en tableau", async () => {
    const racine = await fiche(
      <>
        <FicheSimple produit={trouverProduit(CHAUSSETTES)!} />
        <TexteSelonNiveau id={CHAUSSETTES} />
      </>,
    );
    expect(racine.querySelector("table")).toBeNull();
    await choisir(racine, "Je pratique déjà");
    expect(racine.querySelector("table")).not.toBeNull();
  });

  it("les avis changent d'ordre avec le niveau", async () => {
    const avis = (await AvisTries({ id: CHAUSSETTES }))!;
    const racine = await fiche(
      <>
        {avis}
        <TexteSelonNiveau id={CHAUSSETTES} />
      </>,
    );
    const ordre = () => [...racine.querySelectorAll("ol li")].map((li) => li.textContent);
    const debutant = ordre();
    expect(racine.textContent).toContain("Les mieux notés d’abord");

    await choisir(racine, "Je pratique déjà");
    expect(racine.textContent).toContain("Triés du plus détaillé au moins détaillé");
    expect(ordre()).not.toEqual(debutant);
    expect([...ordre()].sort()).toEqual([...debutant].sort());
  });

  it("hors d'une fiche, un bloc montre la version débutant", async () => {
    const racine = document.createElement("div");
    document.body.append(racine);
    await act(async () => createRoot(racine).render(<SelonNiveau debutant={<p>simple</p>} expert={<p>expert</p>} />));
    expect(racine.textContent).toBe("simple");
  });
});
