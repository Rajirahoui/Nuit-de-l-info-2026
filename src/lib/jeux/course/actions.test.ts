import { describe, expect, it, vi } from "vitest";
import inventionsJson from "../../donnees/inventions.json";
import { courir, preparerCourse } from "./actions";

const faux = vi.hoisted(() => ({ joueur: null as string | null, parier: vi.fn() }));
vi.mock("../../supabase/serveur", () => ({
  joueurConnecte: async () => faux.joueur,
  clientServeur: () => ({}),
}));
vi.mock("./parier", () => ({ parier: faux.parier }));

const [a, b, c] = inventionsJson.map((i) => i.id);

describe("preparerCourse", () => {
  it("donne les cotes calculées côté serveur à partir des vraies inventions", async () => {
    const cotes = await preparerCourse([a, b, c]);
    expect(cotes.map((x) => x.id)).toEqual([a, b, c]);
    expect(cotes.reduce((s, x) => s + x.probabilite, 0)).toBeCloseTo(1);
  });

  it("refuse une invention inconnue", async () => {
    await expect(preparerCourse([a, "invention-pirate"])).rejects.toThrow("inconnue");
  });

  it("refuse un coureur en double", async () => {
    await expect(preparerCourse([a, a])).rejects.toThrow("double");
  });
});

// En production, Next.js masque le texte d'une erreur levée par une Server Function :
// les refus prévus pour le joueur sont donc renvoyés, pas levés, pour que l'écran affiche le bon message.
describe("courir", () => {
  it("renvoie non_connecte à un visiteur, sans lancer la course", async () => {
    faux.joueur = null;
    expect(await courir([a, b], { carte: a, pari: a })).toEqual({ erreur: "non_connecte" });
    expect(faux.parier).not.toHaveBeenCalled();
  });

  it("renvoie carte_absente quand la carte n'est plus dans la collection (double mise)", async () => {
    faux.joueur = "joueur";
    faux.parier.mockRejectedValueOnce(new Error("carte_absente"));
    expect(await courir([a, b], { carte: a, pari: a })).toEqual({ erreur: "carte_absente" });
  });

  it("laisse passer une vraie panne comme une erreur", async () => {
    faux.joueur = "joueur";
    faux.parier.mockRejectedValueOnce(new Error("base_indisponible"));
    await expect(courir([a, b], { carte: a, pari: a })).rejects.toThrow("base_indisponible");
  });

  it("renvoie le résultat de la course", async () => {
    faux.joueur = "joueur";
    const resultat = { gagnant: a, gagne: true, carteGagnee: c, cartePerdue: null };
    faux.parier.mockResolvedValueOnce(resultat);
    expect(await courir([a, b], { carte: a, pari: a })).toEqual(resultat);
  });
});
