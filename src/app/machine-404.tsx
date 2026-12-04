"use client";

import { useEffect, useRef, useState } from "react";
import { ARRETS_MS, BANDE, LUMIERES, ROULEAUX, messageMachine, toursTermines } from "../lib/jeux/machine-404/machine-404";
import { jouer } from "../lib/sons/sons";
import styles from "./machine-404.module.css";

/** Machine à sous de la 404 : elle tourne dès l'arrivée, puis s'arrête colonne par colonne sur 4 · 0 · 4. */
export function Machine404({ police }: { police: string }) {
  const [arrets, setArrets] = useState([false, false, false]);
  // Lancers commencés : le premier part tout seul. Les tours terminés s'en déduisent (toursTermines),
  // au lieu d'un compteur tenu par un minuteur, qui comptait une relance de trop quand la page réapparaissait.
  const [lancers, setLancers] = useState(1);
  // Les colonnes déjà arrêtées pour ce lancer : si la page est cachée puis réaffichée, l'effet repart
  // et ne relance que les colonnes qui tournent encore (ni son rejoué, ni arrêt en double).
  const dejaArretees = useRef([false, false, false]);
  const enCours = arrets.some((a) => !a);
  const tours = toursTermines(lancers, enCours);

  useEffect(() => {
    const minuteurs = ARRETS_MS.flatMap((delai, i) =>
      dejaArretees.current[i]
        ? []
        : [
            setTimeout(() => {
              dejaArretees.current[i] = true;
              setArrets((avant) => avant.map((a, j) => a || j === i));
              jouer("jeton");
            }, delai),
          ],
    );
    return () => minuteurs.forEach((minuteur) => clearTimeout(minuteur));
  }, [lancers]);

  // Le bouton est désactivé tant que ça tourne : pas besoin de revérifier ici.
  const relancer = () => {
    dejaArretees.current = [false, false, false];
    setArrets([false, false, false]);
    setLancers((n) => n + 1);
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative mr-10 w-[calc(100%-40px)] max-w-[360px]">
        <div aria-hidden="true" className={`${styles.levier} ${enCours ? styles.tire : ""} absolute -right-[34px] top-24 h-[120px] w-3.5 rounded-md bg-[#B9AEDB]`}>
          <div className="absolute -left-[11px] -top-[26px] size-9 rounded-full bg-[#D7263D] shadow-[inset_-5px_-5px_0_rgba(0,0,0,0.2)]" />
        </div>

        <div className="flex flex-col gap-4 rounded-[28px] bg-[#D7263D] px-5 pb-6 pt-5 shadow-[0_10px_0_#7A0E1E,0_24px_48px_rgba(0,0,0,0.45)]">
          <div aria-hidden="true" className="flex justify-between px-2">
            {LUMIERES.map((lumiere) => (
              <span key={lumiere.id} className={`${lumiere.decalee ? styles.lumiereDecalee : styles.lumiere} size-3 rounded-full bg-[#FFD23F]`} />
            ))}
          </div>
          <p className={`${police} m-0 text-center text-[28px] leading-none text-[#FFF7E6]`}>Bandit 404</p>

          <div className="rounded-2xl bg-[#FFF7E6] p-3 shadow-[inset_0_4px_0_rgba(0,0,0,0.12)]">
            <p className="sr-only">Les rouleaux affichent 4, 0, 4.</p>
            <div aria-hidden="true" className="grid grid-cols-3 gap-2.5">
              {ROULEAUX.map((r, i) => (
                <div key={r.id} className="flex h-[120px] flex-col items-center overflow-hidden rounded-[10px] border-[3px] border-[#1A1030] bg-white">
                  {arrets[i] ? (
                    <span className={`${styles.atterrit} ${police} flex h-[120px] items-center text-[72px] leading-none ${r.rouge ? "text-[#D7263D]" : "text-[#1A1030]"}`}>
                      {r.chiffre}
                    </span>
                  ) : (
                    <div className={`${styles.bande} flex flex-col items-center`} style={{ animationDuration: r.duree }}>
                      {BANDE.map((s) => (
                        <span key={s.id} className={`${police} flex h-[120px] items-center text-[64px] leading-none text-[#1A1030] blur-[1.5px]`}>
                          {s.symbole}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={relancer}
            disabled={enCours}
            className={`${police} min-h-[52px] cursor-pointer rounded-[14px] bg-[#1A1030] text-lg text-[#FFF7E6] shadow-[0_5px_0_#000] disabled:cursor-wait`}
          >
            {enCours ? "Ça tourne…" : "Tenter ma chance"}
          </button>
        </div>
      </div>

      <div className="flex min-h-14 flex-col items-center gap-1.5 text-center">
        <p aria-live="polite" className="m-0 text-[17px] font-semibold text-[#FFD23F]">
          {messageMachine(tours, enCours)}
        </p>
        {tours > 1 && <p className="m-0 text-sm text-[#B9AEDB]">Relances : {tours - 1}</p>}
      </div>
    </div>
  );
}
