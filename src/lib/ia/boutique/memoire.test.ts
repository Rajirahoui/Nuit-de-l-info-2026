import { describe, expect, it, vi } from "vitest";
import { creerMemoire, type Issue } from "./memoire";

// Horloge donnée à la mémoire : le test avance le temps lui-même, sans attendre.
function horloge(depart = 1_000) {
  let t = depart;
  return { maintenant: () => t, avancer: (ms: number) => (t += ms) };
}

/** Un calcul dont le test décide quand il se termine. */
function calculEnAttente<T>() {
  let finir: (issue: Issue<T>) => void = () => {};
  let echouer: (erreur: Error) => void = () => {};
  const promesse = new Promise<Issue<T>>((resolve, reject) => {
    finir = resolve;
    echouer = reject;
  });
  return { calculer: vi.fn(() => promesse), finir, echouer };
}

describe("creerMemoire", () => {
  it("garde une réussite pour de bon : le calcul n'est fait qu'une fois", async () => {
    const h = horloge();
    const memoire = creerMemoire<string>({ dureeEchecMs: 60_000, maintenant: h.maintenant });
    const calculer = vi.fn(async (): Promise<Issue<string>> => ({ valeur: "texte de l'IA", garde: "toujours" }));

    expect(await memoire.obtenir("velo", calculer)).toBe("texte de l'IA");
    h.avancer(24 * 3_600_000);
    expect(await memoire.obtenir("velo", calculer)).toBe("texte de l'IA");
    expect(calculer).toHaveBeenCalledTimes(1);
  });

  it("garde une panne un moment, puis redemande", async () => {
    const h = horloge();
    const memoire = creerMemoire<string>({ dureeEchecMs: 60_000, maintenant: h.maintenant });
    const calculer = vi.fn(async (): Promise<Issue<string>> => ({ valeur: "repli", garde: "un-moment" }));

    expect(await memoire.obtenir("velo", calculer)).toBe("repli");
    h.avancer(59_999);
    expect(await memoire.obtenir("velo", calculer)).toBe("repli");
    expect(calculer).toHaveBeenCalledTimes(1);

    h.avancer(1);
    expect(await memoire.obtenir("velo", calculer)).toBe("repli");
    expect(calculer).toHaveBeenCalledTimes(2);
  });

  it("après une panne oubliée, une réussite remplace le repli", async () => {
    const h = horloge();
    const memoire = creerMemoire<string>({ dureeEchecMs: 60_000, maintenant: h.maintenant });

    await memoire.obtenir("velo", async () => ({ valeur: "repli", garde: "un-moment" }));
    h.avancer(60_000);
    expect(await memoire.obtenir("velo", async () => ({ valeur: "texte de l'IA", garde: "toujours" }))).toBe("texte de l'IA");
    expect(await memoire.obtenir("velo", async () => ({ valeur: "jamais lu", garde: "non" }))).toBe("texte de l'IA");
  });

  it("ne garde pas une réponse marquée « non » (quota du visiteur)", async () => {
    const memoire = creerMemoire<string>({ dureeEchecMs: 60_000, maintenant: horloge().maintenant });
    const calculer = vi.fn(async (): Promise<Issue<string>> => ({ valeur: "repli", garde: "non" }));

    await memoire.obtenir("velo", calculer);
    await memoire.obtenir("velo", calculer);
    expect(calculer).toHaveBeenCalledTimes(2);
  });

  it("partage un calcul en cours entre les demandes simultanées", async () => {
    const memoire = creerMemoire<string>({ dureeEchecMs: 60_000, maintenant: horloge().maintenant });
    const attente = calculEnAttente<string>();

    const premiere = memoire.obtenir("velo", attente.calculer);
    const seconde = memoire.obtenir("velo", attente.calculer);
    attente.finir({ valeur: "texte de l'IA", garde: "toujours" });

    expect(await Promise.all([premiere, seconde])).toEqual(["texte de l'IA", "texte de l'IA"]);
    expect(attente.calculer).toHaveBeenCalledTimes(1);
  });

  it("ne mélange pas deux clés", async () => {
    const memoire = creerMemoire<string>({ dureeEchecMs: 60_000, maintenant: horloge().maintenant });

    expect(await memoire.obtenir("velo:debutant", async () => ({ valeur: "simple", garde: "toujours" }))).toBe("simple");
    expect(await memoire.obtenir("velo:confirme", async () => ({ valeur: "technique", garde: "toujours" }))).toBe("technique");
  });

  it("un calcul qui échoue prévient tous ceux qui l'attendaient, et n'empêche pas le suivant", async () => {
    const memoire = creerMemoire<string>({ dureeEchecMs: 60_000, maintenant: horloge().maintenant });
    const attente = calculEnAttente<string>();

    const premiere = memoire.obtenir("velo", attente.calculer);
    const seconde = memoire.obtenir("velo", attente.calculer);
    attente.echouer(new Error("panne"));

    await expect(premiere).rejects.toThrow("panne");
    await expect(seconde).rejects.toThrow("panne");
    expect(await memoire.obtenir("velo", async () => ({ valeur: "texte de l'IA", garde: "toujours" }))).toBe("texte de l'IA");
  });
});
