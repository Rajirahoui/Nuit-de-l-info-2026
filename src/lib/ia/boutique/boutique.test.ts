import { describe, expect, it, vi } from "vitest";
import type { ResultatIA } from "../claude";
import { adapterTexte, trierAvis, type Avis, type Demandeur, type FicheProduit } from "./boutique";

const fiche: FicheProduit = {
  nom: "Vélo gravel cadre aluminium",
  texte:
    "Notre gamme gravel en aluminium est conçue pour le confort et le plaisir. Transmission 12 vitesses, pneus de 45 mm. " +
    "Freins à disques hydrauliques pour les descentes. Géométrie pensée pour les longues sorties.",
};

const avis: Avis[] = [
  { note: 5, texte: "Top." },
  { note: 2, texte: "Le dérailleur s'est déréglé après 300 km, le service atelier l'a réparé sous garantie." },
  { note: 4, texte: "Très confortable sur les chemins, un peu lourd dans les montées raides." },
];

function ia(texte: string) {
  return vi.fn<Demandeur>(async () => ({ ok: true, texte }));
}

const enPanne = async (): Promise<ResultatIA> => ({ ok: false, raison: "indisponible" });

describe("adapterTexte", () => {
  it("demande à l'IA un texte pour le niveau choisi, la fiche passant comme donnée", async () => {
    const demander = ia("Un vélo pour rouler loin sur les chemins, confortable et sûr.");
    const resultat = await adapterTexte(fiche, "debutant", demander);
    expect(resultat).toEqual({ texte: "Un vélo pour rouler loin sur les chemins, confortable et sûr.", source: "ia" });
    const demande = demander.mock.calls[0][0];
    expect(demande.consigne).toMatch(/débutant/);
    expect(demande.texteVisiteur).toContain("Transmission 12 vitesses");
    expect(demande.message).not.toContain("Transmission 12 vitesses");
  });

  it("change de consigne selon le niveau", async () => {
    const demander = ia("Texte.");
    await adapterTexte(fiche, "debutant", demander);
    await adapterTexte(fiche, "confirme", demander);
    const [debutant, confirme] = demander.mock.calls.map(([d]) => d.consigne);
    expect(debutant).not.toBe(confirme);
    expect(confirme).toMatch(/confirmé/);
  });

  it("se replie sans IA : le début de la fiche pour un débutant, la fiche entière pour un confirmé", async () => {
    const debutant = await adapterTexte(fiche, "debutant", null);
    const confirme = await adapterTexte(fiche, "confirme", null);
    expect(debutant.source).toBe("repli");
    expect(debutant.texte).toBe(
      "Notre gamme gravel en aluminium est conçue pour le confort et le plaisir. Transmission 12 vitesses, pneus de 45 mm.",
    );
    expect(confirme).toEqual({ texte: fiche.texte, source: "repli" });
  });

  it("se replie quand l'IA est en panne, lève une erreur ou répond vide ou trop long", async () => {
    expect((await adapterTexte(fiche, "debutant", enPanne)).source).toBe("repli");
    const leve = async (): Promise<ResultatIA> => {
      throw new Error("réseau");
    };
    expect((await adapterTexte(fiche, "debutant", leve)).source).toBe("repli");
    expect((await adapterTexte(fiche, "debutant", ia("   "))).source).toBe("repli");
    expect((await adapterTexte(fiche, "debutant", ia("x".repeat(2000)))).source).toBe("repli");
  });
});

describe("trierAvis", () => {
  it("suit l'ordre et le résumé donnés par l'IA", async () => {
    const demander = ia(JSON.stringify({ ordre: [1, 2, 0], resume: "Confortable ; dérailleur à surveiller." }));
    const resultat = await trierAvis(avis, demander);
    expect(resultat).toEqual({
      avis: [avis[1], avis[2], avis[0]],
      resume: "Confortable ; dérailleur à surveiller.",
      source: "ia",
    });
  });

  it("envoie les avis comme donnée (texte de visiteurs), jamais dans le message", async () => {
    const demander = ia(JSON.stringify({ ordre: [0, 1, 2], resume: "Résumé." }));
    await trierAvis(avis, demander);
    const demande = demander.mock.calls[0][0];
    expect(demande.texteVisiteur).toContain("dérailleur");
    expect(demande.message).not.toContain("dérailleur");
  });

  it("complète un ordre incomplet et ignore les indices inconnus ou en double", async () => {
    const demander = ia(JSON.stringify({ ordre: [2, 2, 9], resume: "Résumé." }));
    const resultat = await trierAvis(avis, demander);
    expect(resultat.avis).toEqual([avis[2], avis[0], avis[1]]);
    expect(resultat.source).toBe("ia");
  });

  it("se replie sans IA : avis les plus détaillés d'abord, résumé chiffré", async () => {
    const resultat = await trierAvis(avis, null);
    expect(resultat.source).toBe("repli");
    expect(resultat.avis).toEqual([avis[1], avis[2], avis[0]]);
    expect(resultat.resume).toBe("Note moyenne 3,7/5 sur 3 avis : 2 positifs, 0 mitigé, 1 négatif.");
  });

  it("se replie quand la réponse n'est pas le JSON attendu", async () => {
    expect((await trierAvis(avis, ia("Voici mon tri : le 2 d'abord."))).source).toBe("repli");
    expect((await trierAvis(avis, ia(JSON.stringify({ ordre: "1,2", resume: "x" })))).source).toBe("repli");
    expect((await trierAvis(avis, enPanne)).source).toBe("repli");
  });

  it("ne dépasse pas la taille de texte visiteur acceptée par lib/ia", async () => {
    const beaucoup = Array.from({ length: 40 }, (_, i) => ({ note: 3, texte: `Avis ${i} `.repeat(40) }));
    const demander = ia(JSON.stringify({ ordre: [0], resume: "Résumé." }));
    const resultat = await trierAvis(beaucoup, demander);
    expect(demander.mock.calls[0][0].texteVisiteur!.length).toBeLessThanOrEqual(2000);
    expect(resultat.avis).toHaveLength(40);
  });

  it("renvoie une liste vide sans appeler l'IA quand il n'y a pas d'avis", async () => {
    const demander = ia("{}");
    expect(await trierAvis([], demander)).toEqual({ avis: [], resume: "Pas encore d'avis.", source: "repli" });
    expect(demander).not.toHaveBeenCalled();
  });
});
