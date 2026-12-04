// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ErreurMusee from "./error";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Message technique qui ne doit jamais arriver sous les yeux du visiteur.
const SECRET = "fetch failed: ECONNRESET 10.0.0.12:5432";

let racine: Root;
let conteneur: HTMLDivElement;

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  conteneur = document.createElement("div");
  document.body.append(conteneur);
  racine = createRoot(conteneur);
});

afterEach(() => {
  act(() => racine.unmount());
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

async function afficher(erreur: unknown, retry = vi.fn()) {
  await act(async () => racine.render(<ErreurMusee error={erreur} retry={retry} />));
  return retry;
}

describe("page d'erreur du musée (#126)", () => {
  it("parle français et tutoie : surtitre, titre, phrase rassurante", async () => {
    await afficher(new Error(SECRET));
    expect(conteneur.querySelector(".surtitre")?.textContent).toBe("Le musée");
    expect(conteneur.querySelector("h1")?.textContent).toBe("Oups, la salle ne répond pas");
    expect(conteneur.querySelector(".chapeau")?.textContent).toBe(
      "Une action n'a pas abouti, souvent une coupure de réseau. Le reste du musée est ouvert.",
    );
    expect(conteneur.textContent).not.toMatch(/something went wrong|try again/i);
  });

  it("le bouton « Réessayer » relance le segment avec retry()", async () => {
    const retry = await afficher(new Error(SECRET));
    const bouton = conteneur.querySelector("button")!;
    expect(bouton.textContent).toBe("Réessayer");
    expect(bouton.className).toContain("bouton-nuit");
    expect(retry).not.toHaveBeenCalled();
    await act(async () => bouton.click());
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("propose de revenir à l'accueil", async () => {
    await afficher(new Error(SECRET));
    const lien = conteneur.querySelector("a")!;
    expect(lien.textContent).toBe("Revenir à l'accueil");
    expect(lien.getAttribute("href")).toBe("/");
    expect(lien.className).toContain("bouton-clair");
  });

  it("n'affiche jamais le message technique, ni le digest, mais le garde dans la console", async () => {
    const erreur = Object.assign(new Error(SECRET), { digest: "digest-1234" });
    await afficher(erreur);
    expect(conteneur.innerHTML).not.toContain(SECRET);
    expect(conteneur.innerHTML).not.toContain("digest-1234");
    expect(console.error).toHaveBeenCalledWith(erreur);
  });

  it("tient bon quand la valeur lancée n'est pas une Error", async () => {
    await afficher(SECRET);
    expect(conteneur.querySelector("h1")?.textContent).toBe("Oups, la salle ne répond pas");
    expect(conteneur.innerHTML).not.toContain(SECRET);
  });
});
