import { describe, expect, it, vi } from "vitest";
import { CHAUSSETTES, VELO, avisDe, trouverProduit } from "../../boutique/produits";
import { avisTries } from "./actions";
import { ficheDe } from "./boutique";
import { adapterTexte, trierAvis, type Demandeur } from "./boutique";

// Boutique niveau 4 (#100) : le niveau change ce que l'IA reçoit, la longueur du texte et l'ordre des avis.
const fiche = { nom: "Vélo", texte: "Un vélo. Pour la ville. Solide.", composants: "cadre : aluminium ; freins : à disque" };

describe("texte selon le niveau (#100)", () => {
  it("confirmé : l'IA reçoit les composants et vise environ 200 mots", async () => {
    const demander = vi.fn<Demandeur>(async () => ({ ok: true, texte: "Cadre aluminium, freins à disque." }));
    await adapterTexte(fiche, "confirme", demander);
    const [demande] = demander.mock.calls[0];
    expect(demande.consigne).toMatch(/Environ 200 mots/);
    expect(demande.consigne).toMatch(/composants/);
    expect(demande.texteVisiteur).toContain("Composants : cadre : aluminium");
  });

  it("débutant : ni composants ni texte long", async () => {
    const demander = vi.fn<Demandeur>(async () => ({ ok: true, texte: "Un vélo facile." }));
    await adapterTexte(fiche, "debutant", demander);
    const [demande] = demander.mock.calls[0];
    expect(demande.consigne).toMatch(/80 mots au plus/);
    expect(demande.texteVisiteur).not.toContain("Composants");
  });

  it("confirmé, sans IA : le repli cite aussi les composants", async () => {
    expect((await adapterTexte(fiche, "confirme", null)).texte).toBe(`${fiche.texte} Composants : ${fiche.composants}`);
  });

  it("la fiche d'un confirmé porte les composants du JSON Decathlon, pas celle d'un débutant", async () => {
    const velo = trouverProduit(VELO)!;
    expect(ficheDe(velo, "debutant").composants).toBeUndefined();
    const composants = ficheDe(velo, "confirme").composants!;
    expect(composants).toContain(velo.functionalities[0].functionalityTitle.toLowerCase());
    expect(composants.length).toBeLessThanOrEqual(1200);
  });
});

describe("avis selon le niveau (#100)", () => {
  const avis = [
    { note: 2, texte: "Les freins ont grincé au bout de 300 km, le dérailleur a dû être réglé deux fois." },
    { note: 5, texte: "Facile !" },
    { note: 4, texte: "Confortable pour aller au travail." },
  ];

  it("sans IA : le débutant voit les mieux notés d'abord, le confirmé les plus détaillés", async () => {
    expect((await trierAvis(avis, null, "debutant")).avis.map((a) => a.note)).toEqual([5, 4, 2]);
    expect((await trierAvis(avis, null, "confirme")).avis.map((a) => a.note)).toEqual([2, 4, 5]);
  });

  it("l'IA sait pour quel niveau elle trie", async () => {
    const demander = vi.fn<Demandeur>(async () => ({ ok: false, raison: "indisponible" }));
    await trierAvis(avis, demander, "debutant");
    await trierAvis(avis, demander, "confirme");
    const [debutant, confirme] = demander.mock.calls.map(([d]) => d.consigne);
    expect(debutant).toMatch(/débute/);
    expect(confirme).toMatch(/techniques/);
  });

  it("avisTries trie les vrais avis du produit pour chaque niveau, et refuse un niveau inconnu", async () => {
    const debutant = await avisTries(CHAUSSETTES, "debutant");
    expect(debutant.avis).toHaveLength(avisDe(CHAUSSETTES).length);
    expect(debutant.avis[0].note).toBe(Math.max(...avisDe(CHAUSSETTES).map((a) => a.note)));
    // @ts-expect-error : un client peut envoyer n'importe quoi
    await expect(avisTries(CHAUSSETTES, "champion")).rejects.toThrow("niveau");
  });
});
