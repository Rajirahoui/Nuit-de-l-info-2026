"use client";

import { MachineASous, useRouleaux } from "../components/machine-a-sous/machine-a-sous";
import { ROULEAUX, messageMachine, toursTermines } from "../lib/jeux/machine-404/machine-404";
import { jouer } from "../lib/sons/sons";

const ROULEAUX_404 = ROULEAUX.map(({ id, chiffre, rouge }) => ({ id, valeur: chiffre, rouge }));

/** Machine à sous de la 404 : elle tourne dès l'arrivée, puis s'arrête colonne par colonne sur 4 · 0 · 4. */
export function Machine404({ police }: { police: string }) {
  // Lancers commencés : le premier part tout seul. Les tours terminés s'en déduisent (toursTermines),
  // au lieu d'un compteur tenu par un minuteur, qui comptait une relance de trop quand la page réapparaissait.
  const { arrets, enCours, lancers, lancer } = useRouleaux(true, () => jouer("jeton"));
  const tours = toursTermines(lancers, enCours);

  return (
    <div className="flex flex-col items-center gap-5">
      <MachineASous
        police={police}
        titre="Bandit 404"
        rouleaux={ROULEAUX_404}
        arrets={arrets}
        enCours={enCours}
        description="Les rouleaux affichent 4, 0, 4."
        libelle="Tenter ma chance"
        onLancer={lancer}
      />

      <div className="flex min-h-14 flex-col items-center gap-1.5 text-center">
        <p aria-live="polite" className="m-0 text-[17px] font-semibold text-[#FFD23F]">
          {messageMachine(tours, enCours)}
        </p>
        {tours > 1 && <p className="m-0 text-sm text-[#B9AEDB]">Relances : {tours - 1}</p>}
      </div>
    </div>
  );
}
