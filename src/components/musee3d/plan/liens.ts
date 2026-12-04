import type { ElementMusee } from "./types";

const RUBRIQUES: Record<ElementMusee["type"], string> = {
  invention: "/inventions",
  salle: "/salles",
  defi: "/defis",
  produit: "/boutique",
  jeu: "/casino",
};

/** La page 2D qu'ouvre un clic sur l'élément. */
export function lienDe(element: ElementMusee): string {
  return `${RUBRIQUES[element.type]}/${encodeURIComponent(element.id)}`;
}

/** L'adresse qui place le visiteur devant l'élément, dans le musée 3D. */
export function urlVoir(id: string): string {
  return `/?voir=${encodeURIComponent(id)}`;
}

export function idVoir(search: string): string | null {
  return new URLSearchParams(search).get("voir") || null;
}
