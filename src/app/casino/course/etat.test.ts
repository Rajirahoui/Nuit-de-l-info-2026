import { describe, expect, it } from "vitest";
import { chercher } from "../../../lib/donnees/inventions";
import { coureursDe, verifierCourse } from "../../../lib/jeux/course/course";
import { choisirCoureurs } from "./coureurs";
import { largeurBarre, messageErreur, pourcentage } from "./etat";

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

  it("ne tire que des courses que le serveur accepte (verifierCourse), quel que soit le hasard", () => {
    for (let i = 0; i < 500; i++) {
      let n = i / 500;
      const hasard = () => ((n += 0.6180339887) % 1);
      expect(() => verifierCourse(coureursDe(choisirCoureurs(hasard)))).not.toThrow();
    }
    expect(() => verifierCourse(coureursDe(choisirCoureurs(() => 0)))).not.toThrow();
    expect(() => verifierCourse(coureursDe(choisirCoureurs(() => 0.999999)))).not.toThrow();
  });

  it("ne prend jamais plus d'un coureur par salle, même si on en demande plus qu'il n'y a de salles", () => {
    const ids = choisirCoureurs(() => 0, 10);
    expect(ids).toHaveLength(6);
    expect(new Set(ids.map((id) => chercher({}).find((i) => i.id === id)!.salle)).size).toBe(6);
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

describe("largeurBarre", () => {
  it.each([
    ["avant la course : la cote du coureur", 0.3333, false, false, "33%"],
    ["après la course : le gagnant file au bout", 0.3333, true, true, "100%"],
    ["après la course : les autres s'arrêtent à 60 %", 0.3333, true, false, "60%"],
  ])("%s", (_cas, probabilite, couru, gagnant, largeur) => {
    expect(largeurBarre(probabilite, couru, gagnant)).toBe(largeur);
  });
});

describe("messageErreur", () => {
  it("traduit les refus renvoyés par le serveur, mot pour mot", () => {
    expect(messageErreur("non_connecte")).toBe("Connecte-toi pour miser une carte de ta collection.");
    expect(messageErreur("carte_absente")).toBe("Tu n'as plus cette carte : choisis-en une autre.");
    expect(messageErreur("trop_de_mises")).toMatch(/^Tu mises très vite/);
  });

  it("donne un message générique pour une panne (pas de code)", () => {
    expect(messageErreur()).toBe("La course n'a pas pu partir. Réessaie dans un instant.");
  });
});
