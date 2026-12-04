import { describe, expect, it, vi } from "vitest";
import { BLUFFS, type CarteBluff } from "./bluff";
import { creerReserve, fabriquerBluff, type BluffFabrique, type Demandeur } from "./ia";

const zero = () => 0;

const inventee: CarteBluff = {
  titre: "La montre qui traduit les aboiements",
  annee: 2037,
  salle: "numerique",
  texte: "Un collier et une montre reliés traduisent en phrases simples ce que le chien veut dire. Les refuges l'adoptent en premier.",
};

function repondant(texte: string): Demandeur {
  return vi.fn(async () => ({ ok: true as const, texte }));
}

describe("fabriquerBluff", () => {
  it("utilise le bluff écrit par l'IA quand il est valide", async () => {
    const resultat = await fabriquerBluff(repondant(JSON.stringify(inventee)), zero);
    expect(resultat).toEqual({ carte: inventee, source: "ia" });
  });

  it("retrouve le JSON même entouré de texte ou d'un bloc de code", async () => {
    const texte = "Voici :\n```json\n" + JSON.stringify(inventee) + "\n```";
    const resultat = await fabriquerBluff(repondant(texte), zero);
    expect(resultat.source).toBe("ia");
  });

  it("donne à l'IA des consignes fixes et des exemples du musée, sans texte de visiteur", async () => {
    const demander = repondant(JSON.stringify(inventee));
    await fabriquerBluff(demander, zero);
    const demande = vi.mocked(demander).mock.calls[0][0];
    expect(demande.consigne).toMatch(/JSON/);
    expect(demande.message).toMatch(/2006/);
    expect(demande).not.toHaveProperty("texteVisiteur");
  });

  it("se replie sur un bluff écrit à la main sans IA", async () => {
    const resultat = await fabriquerBluff(null, zero);
    expect(resultat).toEqual({ carte: BLUFFS[0], source: "repli" });
  });

  it("se replie quand l'IA est en panne", async () => {
    const demander: Demandeur = async () => ({ ok: false as const });
    expect((await fabriquerBluff(demander, zero)).source).toBe("repli");
  });

  it("se replie quand l'appel lève une erreur", async () => {
    const demander: Demandeur = async () => {
      throw new Error("réseau");
    };
    expect((await fabriquerBluff(demander, zero)).source).toBe("repli");
  });

  it.each([
    ["sans accolades", "Désolé, je ne peux pas."],
    ["avec des accolades mais illisible", "Voici : {titre: pas du JSON}"],
  ])("se replie quand la réponse n'est pas du JSON (%s)", async (_cas, texte) => {
    expect((await fabriquerBluff(repondant(texte), zero)).source).toBe("repli");
  });

  it("se replie quand un champ sort des règles (année, salle, longueur)", async () => {
    for (const casse of [
      { ...inventee, annee: 2099 },
      { ...inventee, salle: "cuisine" },
      { ...inventee, texte: "x".repeat(500) },
      { ...inventee, titre: "" },
    ]) {
      expect((await fabriquerBluff(repondant(JSON.stringify(casse)), zero)).source).toBe("repli");
    }
  });

  it("se replie quand l'IA recopie une vraie invention du musée", async () => {
    const copie = { ...inventee, titre: "Les ciseaux génétiques CRISPR-Cas9" };
    expect((await fabriquerBluff(repondant(JSON.stringify(copie)), zero)).source).toBe("repli");
  });

  it("ne garde que les champs de la carte", async () => {
    const resultat = await fabriquerBluff(repondant(JSON.stringify({ ...inventee, vrai: false })), zero);
    expect(Object.keys(resultat.carte).sort()).toEqual(["annee", "salle", "texte", "titre"]);
  });
});

describe("creerReserve", () => {
  it("est vide au départ : la manche prend alors le repli", () => {
    const reserve = creerReserve(async () => ({ carte: inventee, source: "ia" }), 3);
    expect(reserve.prendre()).toBeUndefined();
  });

  it("garde les bluffs de l'IA et les sert un par un", async () => {
    const reserve = creerReserve(async () => ({ carte: inventee, source: "ia" }), 3);
    await reserve.remplir();
    expect(reserve.taille()).toBe(1);
    expect(reserve.prendre()).toEqual(inventee);
    expect(reserve.prendre()).toBeUndefined();
  });

  it("ne garde pas les bluffs de repli (ils sont déjà disponibles sans attendre)", async () => {
    const reserve = creerReserve(async () => ({ carte: BLUFFS[0], source: "repli" }), 3);
    await reserve.remplir();
    expect(reserve.taille()).toBe(0);
  });

  it("ne dépasse pas sa taille maximale", async () => {
    const fabriquer = vi.fn(async (): Promise<BluffFabrique> => ({ carte: inventee, source: "ia" }));
    const reserve = creerReserve(fabriquer, 2);
    for (let i = 0; i < 5; i++) await reserve.remplir();
    expect(reserve.taille()).toBe(2);
    expect(fabriquer).toHaveBeenCalledTimes(2);
  });

  it("ne lance pas deux remplissages en même temps", async () => {
    const fabriquer = vi.fn(async (): Promise<BluffFabrique> => ({ carte: inventee, source: "ia" }));
    const reserve = creerReserve(fabriquer, 5);
    await Promise.all([reserve.remplir(), reserve.remplir(), reserve.remplir()]);
    expect(fabriquer).toHaveBeenCalledTimes(1);
  });

  it("dit si un remplissage servirait : pas pendant qu'un autre tourne, ni quand elle est pleine", async () => {
    const reserve = creerReserve(async () => ({ carte: inventee, source: "ia" }), 1);
    expect(reserve.aBesoin()).toBe(true);
    const enCours = reserve.remplir();
    expect(reserve.aBesoin()).toBe(false); // un remplissage tourne déjà
    await enCours;
    expect(reserve.aBesoin()).toBe(false); // pleine
    reserve.prendre();
    expect(reserve.aBesoin()).toBe(true);
  });

  it("survit à une erreur pendant le remplissage", async () => {
    const reserve = creerReserve(async () => {
      throw new Error("panne");
    }, 2);
    await expect(reserve.remplir()).resolves.toBeUndefined();
    expect(reserve.taille()).toBe(0);
  });
});
