import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

// On teste ce que la page envoie à la machine, pas la machine.
vi.mock("./machine", () => ({ Machine: () => null }));

import JackpotPage, { metadata } from "./page";
import { Machine } from "./machine";

type PropsMachine = Parameters<typeof Machine>[0];

/** L'élément <Machine> que la page place dans son <main>. */
function machineDeLaPage(): ReactElement<PropsMachine> {
  const page = JackpotPage() as ReactElement<{ children: ReactElement<PropsMachine>[] }>;
  expect(page.type).toBe("main");
  return page.props.children.find((enfant) => enfant.type === Machine)!;
}

describe("page du jackpot", () => {
  it("a son titre d'onglet", () => {
    expect(metadata.title).toBe("Jackpot de parcours");
  });

  it("envoie tout le musée à la machine, sans les textes des inventions (GreenSkill #30)", () => {
    const { musee } = machineDeLaPage().props;
    expect(musee).toHaveLength(30);
    for (const carte of musee) expect(Object.keys(carte).filter((champ) => champ !== "mythique").sort()).toEqual(["annee", "id", "impact", "salle", "titre"]);
    expect(musee.filter((carte) => carte.mythique).map((carte) => carte.id).sort()).toEqual(["cgi", "claude"]);
  });

  it("envoie le nom des 6 salles, sans leurs textes", () => {
    const { salles } = machineDeLaPage().props;
    expect(salles).toHaveLength(6);
    for (const salle of salles) expect(Object.keys(salle).sort()).toEqual(["id", "nom"]);
  });
});
