import { describe, expect, it } from "vitest";
import { chercher } from "../../../lib/donnees/inventions";
import { choisirCoureurs, messageErreur, pourcentage } from "./etat";

describe("choisirCoureurs", () => {
  it("prend 4 inventions de 4 salles différentes, sans Mythique", () => {
    let n = 0;
    const hasard = () => ((n += 0.37) % 1);
    const ids = choisirCoureurs(hasard);
    expect(ids).toHaveLength(4);
    const musee = chercher({});
    const choisies = ids.map((id) => musee.find((i) => i.id === id)!);
    expect(new Set(choisies.map((i) => i.salle)).size).toBe(4);
    expect(choisies.some((i) => i.mythique)).toBe(false);
  });

  it("donne la même course pour le même hasard", () => {
    const suite = () => {
      let n = 0;
      return () => ((n += 0.21) % 1);
    };
    expect(choisirCoureurs(suite())).toEqual(choisirCoureurs(suite()));
  });
});

describe("pourcentage", () => {
  it("arrondit au pour cent", () => {
    expect(pourcentage(0.3333)).toBe("33 %");
    expect(pourcentage(0.005)).toBe("1 %");
  });
});

describe("messageErreur", () => {
  it("traduit les erreurs connues du serveur", () => {
    expect(messageErreur(new Error("non_connecte"))).toMatch(/connecte-toi/i);
    expect(messageErreur(new Error("carte_absente"))).toMatch(/plus cette carte/i);
  });

  it("donne un message générique sinon", () => {
    expect(messageErreur(new Error("boum"))).toMatch(/réessaie/i);
  });
});
