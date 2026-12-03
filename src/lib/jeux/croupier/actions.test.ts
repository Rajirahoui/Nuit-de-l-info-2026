import { beforeEach, describe, expect, it, vi } from "vitest";

const etat = vi.hoisted(() => ({
  demandes: [] as { message: string }[],
  resultat: { ok: true, texte: "Faites vos jeux !" } as unknown,
  quotaOk: true,
  visiteurs: [] as string[],
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.9" }),
}));

vi.mock("../../ia/claude", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../ia/claude")>()),
  demanderAClaude: async (demande: { message: string }) => {
    etat.demandes.push(demande);
    return etat.resultat;
  },
}));

vi.mock("../../ia/quota", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../ia/quota")>()),
  limiteurIA: {
    autoriser: (visiteur: string) => {
      etat.visiteurs.push(visiteur);
      return etat.quotaOk ? { ok: true, restant: 5 } : { ok: false, reessayerDansMs: 1000 };
    },
  },
}));

import { commentaireDuCroupier, indiceDuCroupier } from "./actions";

const coureurs = ["crispr-cas9", "pancreas-artificiel", "fusee-reutilisable"];

beforeEach(() => {
  etat.demandes = [];
  etat.visiteurs = [];
  etat.resultat = { ok: true, texte: "Faites vos jeux !" };
  etat.quotaOk = true;
});

describe("indiceDuCroupier", () => {
  it("demande l'indice à Claude avec les cotes calculées côté serveur", async () => {
    expect(await indiceDuCroupier(coureurs, "debutant")).toEqual({ texte: "Faites vos jeux !", source: "ia" });
    expect(etat.demandes[0].message).toContain("Les ciseaux génétiques CRISPR-Cas9");
    expect(etat.visiteurs).toEqual(["203.0.113.9"]);
  });

  it("affiche le texte de repli quand l'IA ne répond pas", async () => {
    etat.resultat = { ok: false, raison: "indisponible" };
    const reponse = await indiceDuCroupier(coureurs, "debutant");
    expect(reponse.source).toBe("repli");
    expect(reponse.texte).toMatch(/favori/i);
  });

  it("n'appelle pas Claude quand le visiteur a dépassé son quota, et donne le repli", async () => {
    etat.quotaOk = false;
    expect((await indiceDuCroupier(coureurs, "expert")).source).toBe("repli");
    expect(etat.demandes).toHaveLength(0);
  });

  it("refuse des coureurs inconnus ou un niveau inventé par le client", async () => {
    await expect(indiceDuCroupier(["invention-pirate"], "debutant")).rejects.toThrow();
    await expect(indiceDuCroupier(coureurs, "tricheur" as never)).rejects.toThrow("Niveau");
  });
});

describe("commentaireDuCroupier", () => {
  it("donne l'explication et la salle recommandée après la course", async () => {
    const reponse = await commentaireDuCroupier(coureurs, "fusee-reutilisable");
    expect(reponse).toEqual({
      explication: { texte: "Faites vos jeux !", source: "ia" },
      salle: { texte: "Faites vos jeux !", source: "ia" },
    });
    expect(etat.demandes).toHaveLength(2);
  });

  it("garde chaque partie en repli si l'IA échoue", async () => {
    etat.resultat = { ok: false, raison: "erreur" };
    const reponse = await commentaireDuCroupier(coureurs, "fusee-reutilisable");
    expect(reponse.explication.texte).toContain("La fusée qui revient se poser");
    expect(reponse.salle.texte).toContain("salle Espace");
  });

  it("refuse un gagnant qui ne faisait pas partie de la course", async () => {
    await expect(commentaireDuCroupier(coureurs, "vaccins-arnm")).rejects.toThrow("gagnant");
  });
});
