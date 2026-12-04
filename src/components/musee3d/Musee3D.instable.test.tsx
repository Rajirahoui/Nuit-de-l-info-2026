// @vitest-environment happy-dom
// TEST DU MONITORING, NE PAS FUSIONNER : reproduit le test instable du musée 3D corrigé par 0de0b0b.
// Sur la machine lente de l'usine TPS, le minuteur de démarrage passait avant le démontage :
// le moteur démarrait avant que le test ait retiré le composant. Ici, la machine lente est simulée.
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import type { Musee } from "./moteur/demarrer";
import type { IdZone, PlanMusee, ZonePlan } from "./plan/types";
import { Musee3D } from "./Musee3D";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const ZONES: IdZone[] = ["atrium", "sante", "espace", "numerique", "climat", "defis", "jeu", "boutique"];
const zone = (nom: string): ZonePlan => ({ nom, cadres: [], objets: [] });
const PLAN: PlanMusee = { zones: Object.fromEntries(ZONES.map((z) => [z, zone(z)])) as Record<IdZone, ZonePlan> };
const fauxMusee = (): Musee => ({ allerA: vi.fn(() => true), allerZone: vi.fn(), mode: vi.fn(), arreter: vi.fn() });

describe("musée 3D, test instable reproduit pour le monitoring", () => {
  it("ne démarre pas si l'accueil est quitté avant le démarrage (machine lente simulée)", async () => {
    const demarrer = vi.fn(async () => fauxMusee());
    const conteneur = document.createElement("div");
    document.body.append(conteneur);
    const racine = createRoot(conteneur);
    await act(async () => racine.render(<Musee3D plan={PLAN} demarrer={demarrer} />));
    // Machine lente : le tour de boucle suivant (minuteur de démarrage) passe avant le démontage.
    await new Promise((r) => setTimeout(r, 5));
    act(() => racine.unmount());
    expect(demarrer, "le moteur démarrait avant que le test ait retiré le composant").not.toHaveBeenCalled();
  });
});
