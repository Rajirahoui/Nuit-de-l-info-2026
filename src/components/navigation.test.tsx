// @vitest-environment happy-dom
import { existsSync } from "node:fs";
import { join } from "node:path";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

const chemin = vi.hoisted(() => ({ actuel: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => chemin.actuel }));

import { estActif, Navigation, SECTIONS } from "./navigation";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  document.body.innerHTML = "";
});

/** Une route Next existe si son dossier a un page.tsx. */
const pageExiste = (href: string) => existsSync(join(process.cwd(), "src/app", href, "page.tsx"));

describe("sections du menu", () => {
  it("mène aux 5 sections du musée, dans cet ordre", () => {
    expect(SECTIONS.map((s) => s.href)).toEqual(["/salles", "/casino", "/boutique", "/casino/collection", "/compte"]);
  });

  it("ne mène qu'à des pages qui existent", () => {
    for (const s of SECTIONS) expect(pageExiste(s.href), s.href).toBe(true);
  });
});

describe("estActif", () => {
  it("marque la section de la page en cours, et ses sous-pages", () => {
    expect(estActif("/salles", "/salles")).toBe(true);
    expect(estActif("/boutique", "/boutique/342976")).toBe(true);
    expect(estActif("/salles", "/")).toBe(false);
  });

  it("ne marque pas « Casino » sur la collection, qui a son propre lien", () => {
    expect(estActif("/casino", "/casino/collection")).toBe(false);
    expect(estActif("/casino/collection", "/casino/collection")).toBe(true);
    expect(estActif("/casino", "/casino/course")).toBe(true);
  });
});

describe("Navigation", () => {
  it("est une liste de liens nommée, avec aria-current sur la page en cours", async () => {
    chemin.actuel = "/casino/course";
    const conteneur = document.createElement("div");
    document.body.append(conteneur);
    await act(async () => createRoot(conteneur).render(<Navigation />));
    const nav = conteneur.querySelector("nav")!;
    expect(nav.getAttribute("aria-label")).toBe("Menu principal");
    const liens = [...nav.querySelectorAll("a")];
    expect(liens).toHaveLength(5);
    expect(liens.filter((a) => a.getAttribute("aria-current") === "page").map((a) => a.textContent)).toEqual(["Casino"]);
  });
});
