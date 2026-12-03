import { describe, expect, it } from "vitest";
import { creerLimiteur, identifierVisiteur, limiteurIA, QUOTA_PAR_DEFAUT } from "./quota";

function horloge(depart = 0) {
  let t = depart;
  return { maintenant: () => t, avancer: (ms: number) => (t += ms) };
}

describe("creerLimiteur", () => {
  it("laisse passer jusqu'au maximum, puis bloque le visiteur", () => {
    const h = horloge();
    const limiteur = creerLimiteur({ max: 2, fenetreMs: 60_000, maintenant: h.maintenant });

    expect(limiteur.autoriser("ip-1")).toEqual({ ok: true, restant: 1 });
    expect(limiteur.autoriser("ip-1")).toEqual({ ok: true, restant: 0 });
    expect(limiteur.autoriser("ip-1")).toEqual({ ok: false, reessayerDansMs: 60_000 });
  });

  it("compte chaque visiteur à part", () => {
    const limiteur = creerLimiteur({ max: 1, fenetreMs: 60_000, maintenant: horloge().maintenant });

    expect(limiteur.autoriser("ip-1").ok).toBe(true);
    expect(limiteur.autoriser("ip-2").ok).toBe(true);
    expect(limiteur.autoriser("ip-1").ok).toBe(false);
  });

  it("dit combien de temps attendre, puis relâche à la fin de la fenêtre", () => {
    const h = horloge();
    const limiteur = creerLimiteur({ max: 1, fenetreMs: 60_000, maintenant: h.maintenant });

    limiteur.autoriser("ip-1");
    h.avancer(45_000);
    expect(limiteur.autoriser("ip-1")).toEqual({ ok: false, reessayerDansMs: 15_000 });

    h.avancer(15_000);
    expect(limiteur.autoriser("ip-1")).toEqual({ ok: true, restant: 0 });
  });

  it("oublie les visiteurs dont la fenêtre est finie, pour ne pas remplir la mémoire", () => {
    const h = horloge();
    const limiteur = creerLimiteur({ max: 1, fenetreMs: 1_000, maintenant: h.maintenant });

    for (let i = 0; i < 50; i++) limiteur.autoriser(`ip-${i}`);
    expect(limiteur.taille()).toBe(50);

    h.avancer(1_000);
    limiteur.autoriser("ip-nouveau");
    expect(limiteur.taille()).toBe(1);
  });

  it("a un quota par défaut raisonnable", () => {
    expect(QUOTA_PAR_DEFAUT).toEqual({ max: 20, fenetreMs: 10 * 60_000 });
  });
});

describe("identifierVisiteur", () => {
  it("prend la dernière adresse de X-Forwarded-For, celle ajoutée par notre proxy", () => {
    const entetes = new Headers({ "x-forwarded-for": "1.1.1.1, 203.0.113.7" });
    expect(identifierVisiteur(entetes)).toBe("203.0.113.7");
  });

  it("se rabat sur X-Real-IP, puis sur une valeur commune", () => {
    expect(identifierVisiteur(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(identifierVisiteur(new Headers())).toBe("inconnu");
  });
});

describe("limiteurIA", () => {
  it("est un limiteur partagé, réglé sur le quota par défaut", () => {
    expect(limiteurIA.autoriser("test-partage")).toEqual({ ok: true, restant: QUOTA_PAR_DEFAUT.max - 1 });
  });
});
