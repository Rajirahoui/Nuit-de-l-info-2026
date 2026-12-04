// @vitest-environment happy-dom
import { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import ErreurGlobale from "./global-error";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SECRET = "Cannot read properties of undefined (reading 'session')";

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("erreur globale du musée (#126)", () => {
  it("remplace la mise en page racine : son propre document en français, avec un titre d'onglet", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const html = renderToStaticMarkup(<ErreurGlobale error={new Error(SECRET)} retry={() => {}} />);
    expect(html).toMatch(/^<html lang="fr"[^>]*>/);
    expect(html).toContain("<body");
    expect(html).toContain("<title>Oups · Musée des réussites</title>");
    expect(html).toContain("Le musée");
    expect(html).toMatch(/<h1[^>]*>Oups, le musée ne répond pas<\/h1>/);
    expect(html).toContain("Une action n&#x27;a pas abouti, souvent une coupure de réseau.");
    expect(html).toMatch(/<a[^>]*href="\/"[^>]*>Revenir à l&#x27;accueil<\/a>/);
    expect(html).not.toContain(SECRET);
  });

  it("le bouton « Réessayer » appelle retry(), et l'erreur reste dans la console seulement", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const erreur = new Error(SECRET);
    const retry = vi.fn();
    // Le composant rend <html> : on le monte sur le document entier, comme Next.
    const racine = createRoot(document);
    await act(async () => racine.render(<ErreurGlobale error={erreur} retry={retry} />));
    const bouton = document.querySelector("button")!;
    expect(bouton.textContent).toBe("Réessayer");
    await act(async () => bouton.click());
    expect(retry).toHaveBeenCalledTimes(1);
    expect(document.body.innerHTML).not.toContain(SECRET);
    expect(console.error).toHaveBeenCalledWith(erreur);
    act(() => racine.unmount());
  });
});
