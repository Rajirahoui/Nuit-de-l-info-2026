import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// L'achat passe par une action serveur (Supabase) : ici on ne teste que l'affichage.
vi.mock("../../../lib/cartes/achat/actions", () => ({ acheterCarteSport: async () => ({ message: "" }) }));

import { AchatCarte } from "./achat-carte";

describe("achat de la carte d'un produit", () => {
  it("présente la carte, son grade et son prix en coins, sans argent réel", () => {
    const html = renderToStaticMarkup(
      <AchatCarte produitId="342976" carte={{ id: "velo", titre: "Le vélo en libre-service", grade: "Rare", prix: 50 }} />,
    );
    expect(html).toContain("Le vélo en libre-service (Rare)");
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>Acheter pour 50 coins<\/button>/);
    expect(html).toContain("Aucun argent réel");
    expect(html).toMatch(/role="status"/);
  });
});
