import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { dureeCourse, Piste, positionArrivee } from "./piste";

const coureurs = [
  { id: "a", titre: "Favori", probabilite: 0.5 },
  { id: "b", titre: "Outsider", probabilite: 0.1 },
];

describe("piste de la course", () => {
  it("le gagnant passe la ligne ; les autres s'arrêtent avant, d'autant plus loin que leur cote est forte", () => {
    expect(positionArrivee(0.1, true)).toBe(100);
    expect(positionArrivee(0.5, false)).toBeGreaterThan(positionArrivee(0.1, false));
    expect(positionArrivee(1, false)).toBeLessThan(100);
  });

  it("le gagnant arrive le premier", () => {
    expect(parseFloat(dureeCourse(3, true))).toBeLessThan(parseFloat(dureeCourse(0, false)));
  });

  it("avant la course, tout le monde est au départ ; après, le gagnant porte la coupe", () => {
    const avant = renderToStaticMarkup(<Piste coureurs={coureurs} gagnant={null} />);
    expect(avant.match(/left:calc\(0% - 0rem\)/g)).toHaveLength(2);
    const apres = renderToStaticMarkup(<Piste coureurs={coureurs} gagnant="b" />);
    expect(apres).toContain("🏆");
    expect(apres).toContain("left:calc(100% - 9rem)");
    expect(apres).toContain('aria-hidden="true"');
  });
});
