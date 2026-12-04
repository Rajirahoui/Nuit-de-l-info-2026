// @vitest-environment happy-dom
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { bouton, envoyer, monter } from "../../../components/a11y/test/dom";
import type { EtatAchat } from "../../../lib/cartes/achat/actions";

// L'achat passe par une action serveur (Supabase) : ici on la remplace pour suivre ce que le visiteur voit.
const acheterCarteSport = vi.hoisted(() => vi.fn());
vi.mock("../../../lib/cartes/achat/actions", () => ({ acheterCarteSport }));

import { AchatCarte } from "./achat-carte";

const carte = { id: "velo-libre-service", titre: "Le vélo en libre-service", grade: "Commune", prix: 20 } as const;

afterEach(() => {
  document.body.innerHTML = "";
});

describe("achat de la carte d'un produit, au clic", () => {
  it("bloque le bouton pendant l'achat, puis annonce le résultat avec un lien vers la collection", async () => {
    const achat = Promise.withResolvers<EtatAchat>();
    acheterCarteSport.mockReturnValueOnce(achat.promise);
    const { conteneur } = await monter(<AchatCarte produitId="342976" carte={carte} />);
    const statut = conteneur.querySelector('[role="status"]')!;
    expect(statut.textContent?.trim()).toBe("");
    expect(statut.querySelector("a")).toBeNull();

    await envoyer(conteneur.querySelector("form")!);
    expect(acheterCarteSport).toHaveBeenCalledWith("342976");
    const enCours = bouton(conteneur, "Achat…")!;
    expect(enCours.disabled).toBe(true);

    await act(async () =>
      achat.resolve({ message: "Carte achetée. Il te reste 80 coins.", lien: { href: "/casino/collection", texte: "Voir ma collection" } }),
    );
    expect(bouton(conteneur, "Acheter pour 20 coins")!.disabled).toBe(false);
    expect(statut.textContent).toContain("Carte achetée. Il te reste 80 coins.");
    expect(statut.querySelector("a")?.getAttribute("href")).toBe("/casino/collection");
    expect(statut.querySelector("a")?.textContent).toBe("Voir ma collection");
  });

  it("annonce un refus sans lien quand les coins manquent", async () => {
    acheterCarteSport.mockResolvedValueOnce({ message: "Il te faut 20 coins pour cette carte." });
    const { conteneur } = await monter(<AchatCarte produitId="342976" carte={carte} />);
    await envoyer(conteneur.querySelector("form")!);
    const statut = conteneur.querySelector('[role="status"]')!;
    expect(statut.textContent).toContain("Il te faut 20 coins pour cette carte.");
    expect(statut.querySelector("a")).toBeNull();
  });
});
