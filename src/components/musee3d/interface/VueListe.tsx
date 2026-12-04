import Link from "next/link";
import { lienDe } from "../plan/liens";
import type { ElementMusee, IdZone, PlanMusee } from "../plan/types";

/** Ordre de la visite, et titre d'une zone dont le plan ne donne pas le nom. */
const VISITE: [IdZone, string][] = [
  ["atrium", "Atrium"],
  ["sante", "Santé"],
  ["espace", "Espace"],
  ["numerique", "Numérique"],
  ["climat", "Climat"],
  ["defis", "Salle des défis"],
  ["jeu", "Salle de jeu"],
  ["boutique", "Boutique"],
];

function libelle(e: ElementMusee): [string, string] {
  switch (e.type) {
    case "invention":
      return [e.titre, `${e.annee} · ${e.grade}`];
    case "salle":
      return [`Toute la salle ${e.nom}`, e.accroche];
    case "defi":
      return [e.nom, `Objectif ${e.objectif}`];
    case "jeu":
      return [e.nom, "Casino des inventions"];
    case "produit":
      return [e.nom, "Boutique"];
  }
}

/** « Toute la visite » (#74) : les mêmes œuvres que la 3D, en liens, au clavier et sans WebGL. */
export function VueListe({ plan }: { plan: PlanMusee }) {
  return (
    <>
      {VISITE.map(([id, secours]) => {
        const zone = plan.zones[id];
        const elements = zone ? [...zone.cadres, ...zone.objets] : [];
        if (elements.length === 0) return null;
        return (
          <section key={id} aria-labelledby={`liste-${id}`}>
            <h2 id={`liste-${id}`}>{zone.nom || secours}</h2>
            <ul>
              {elements.map((e) => {
                const [titre, detail] = libelle(e);
                return (
                  <li key={`${e.type}-${e.id}`}>
                    <Link href={lienDe(e)}>
                      {titre}
                      <small>{detail}</small>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
