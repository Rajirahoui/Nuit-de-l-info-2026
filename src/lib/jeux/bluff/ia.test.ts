import { describe, expect, it, vi } from "vitest";
import { BLUFFS, type CarteBluff } from "./bluff";
import { fabriquerBluff, type Demandeur } from "./ia";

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

  it("se replie quand la réponse n'est pas du JSON", async () => {
    expect((await fabriquerBluff(repondant("Désolé, je ne peux pas."), zero)).source).toBe("repli");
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
