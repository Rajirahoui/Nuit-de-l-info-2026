import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Le lecteur à voix haute lit le chemin de la page (il coupe la voix quand on en change).
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { LienEvitement, PanneauA11y } from "./panneau";

describe("LienEvitement", () => {
  it("mène au contenu principal (#contenu), premier élément atteint au clavier", () => {
    expect(renderToStaticMarkup(<LienEvitement />)).toBe('<a href="#contenu" class="a11y-evitement">Aller au contenu</a>');
  });
});

describe("PanneauA11y", () => {
  const html = renderToStaticMarkup(<PanneauA11y />);

  it("s'ouvre avec un vrai bouton qui dit s'il est ouvert et ce qu'il contrôle", () => {
    const bouton = /<button[^>]*type="button"[^>]*aria-expanded="false"[^>]*aria-controls="([^"]+)"[^>]*>Accessibilité<\/button>/.exec(html);
    expect(bouton).not.toBeNull();
    expect(html).toMatch(new RegExp(`id="${bouton![1]}"[^>]*hidden`));
  });

  it("propose la taille du texte en 3 choix regroupés et légendés", () => {
    expect(html).toMatch(/<fieldset[^>]*><legend[^>]*>Taille du texte<\/legend>/);
    expect(html.match(/type="radio"/g)).toHaveLength(3);
    for (const libelle of ["Normale", "Grande", "Très grande"]) expect(html).toContain(libelle);
  });

  it("propose les 3 modes en cases à cocher, chacune avec son libellé", () => {
    expect(html.match(/type="checkbox"/g)).toHaveLength(3);
    for (const libelle of ["Espacer le texte", "Contraste renforcé", "Lecture épurée"]) {
      expect(html).toMatch(new RegExp(`<label[^>]*>(<input[^>]*>)?${libelle}`));
    }
  });

  it("permet de revenir aux réglages par défaut", () => {
    expect(html).toMatch(/<button[^>]*type="button"[^>]*>Réinitialiser<\/button>/);
  });

  it("propose la lecture à voix haute, ou explique quoi faire si le navigateur ne sait pas lire", () => {
    expect(html).toMatch(/role="group" aria-labelledby="([^"]+)"[^>]*><p id="\1"[^>]*>Lecture à voix haute<\/p>/);
    expect(html).not.toMatch(/<h[1-6]/);
    expect(html).toMatch(/lecteur d(&#x27;|')écran/);
  });
});
