"use client";

// La machine à sous du casino (cadre, lumières, levier, rouleaux qui défilent puis s'arrêtent un par un) :
// la même pour la 404 « Rien ne va plus » et pour le jackpot de parcours (#35).
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ARRETS_MS, BANDE, LUMIERES } from "../../lib/jeux/machine-404/machine-404";
import styles from "./machine-a-sous.module.css";

const DUREES = ["0.32s", "0.28s", "0.36s"];
const tous = (valeur: boolean) => ARRETS_MS.map(() => valeur);

/**
 * Lance les rouleaux et les arrête de gauche à droite (ARRETS_MS). `automatique` : un premier lancer part tout seul.
 * `surArret(i)` est appelé à chaque colonne arrêtée. Si la page est cachée puis réaffichée, l'effet repart
 * et ne relance que les colonnes qui tournent encore (ni son rejoué, ni arrêt en double).
 */
export function useRouleaux(automatique: boolean, surArret: (colonne: number) => void = () => {}) {
  const [lancers, setLancers] = useState(automatique ? 1 : 0);
  const [arrets, setArrets] = useState(() => tous(!automatique));
  const dejaArretees = useRef(tous(!automatique));
  const arreter = useEffectEvent(surArret);

  useEffect(() => {
    const minuteurs = ARRETS_MS.flatMap((delai, i) =>
      dejaArretees.current[i]
        ? []
        : [
            setTimeout(() => {
              dejaArretees.current[i] = true;
              setArrets((avant) => avant.map((a, j) => a || j === i));
              arreter(i);
            }, delai),
          ],
    );
    return () => minuteurs.forEach((minuteur) => clearTimeout(minuteur));
  }, [lancers]);

  // Le bouton est désactivé tant que ça tourne : pas besoin de revérifier ici.
  const lancer = () => {
    dejaArretees.current = tous(false);
    setArrets(tous(false));
    setLancers((n) => n + 1);
  };

  return { arrets, enCours: arrets.some((a) => !a), lancers, lancer };
}

export type Rouleau = { id: string; valeur: string; rouge?: boolean };

type Props = {
  police: string;
  titre: string;
  rouleaux: readonly Rouleau[];
  arrets: boolean[];
  enCours: boolean;
  /** Ce que lit un lecteur d'écran à la place des rouleaux (ils sont décoratifs). */
  description: string;
  libelle: string;
  onLancer: () => void;
  /** Des mots (salle, époque, grade) au lieu de chiffres : machine plus large, texte plus petit. */
  mots?: boolean;
};

export function MachineASous({ police, titre, rouleaux, arrets, enCours, description, libelle, onLancer, mots = false }: Props) {
  const hauteur = mots ? "h-[96px]" : "h-[120px]";
  return (
    <div className={`relative mr-10 w-[calc(100%-40px)] ${mots ? "max-w-[480px]" : "max-w-[360px]"}`}>
      <div aria-hidden="true" className={`${styles.levier} ${enCours ? styles.tire : ""} absolute -right-[34px] top-24 h-[120px] w-3.5 rounded-md bg-[#B9AEDB]`}>
        <div className="absolute -left-[11px] -top-[26px] size-9 rounded-full bg-[#D7263D] shadow-[inset_-5px_-5px_0_rgba(0,0,0,0.2)]" />
      </div>

      <div className="flex flex-col gap-4 rounded-[28px] bg-[#D7263D] px-5 pb-6 pt-5 shadow-[0_10px_0_#7A0E1E,0_24px_48px_rgba(0,0,0,0.45)]">
        <div aria-hidden="true" className="flex justify-between px-2">
          {LUMIERES.map((lumiere) => (
            <span key={lumiere.id} className={`${lumiere.decalee ? styles.lumiereDecalee : styles.lumiere} size-3 rounded-full bg-[#FFD23F]`} />
          ))}
        </div>
        <p className={`${police} m-0 text-center text-[28px] leading-none text-[#FFF7E6]`}>{titre}</p>

        <div className="rounded-2xl bg-[#FFF7E6] p-3 shadow-[inset_0_4px_0_rgba(0,0,0,0.12)]">
          <p className="sr-only">{description}</p>
          <div aria-hidden="true" className="grid grid-cols-3 gap-2.5">
            {rouleaux.map((r, i) => (
              <div key={r.id} className={`flex ${hauteur} flex-col items-center overflow-hidden rounded-[10px] border-[3px] border-[#1A1030] bg-white`}>
                {arrets[i] ? (
                  <span
                    className={`${styles.atterrit} ${police} flex ${hauteur} items-center px-1 text-center leading-tight ${mots ? "text-[11px] break-words sm:text-lg" : "text-[72px] leading-none"} ${r.rouge ? "text-[#D7263D]" : "text-[#1A1030]"}`}
                  >
                    {r.valeur}
                  </span>
                ) : (
                  <div className={`${styles.bande} flex flex-col items-center`} style={{ animationDuration: DUREES[i % DUREES.length] }}>
                    {BANDE.map((s) => (
                      <span key={s.id} className={`${police} flex ${hauteur} items-center text-[64px] leading-none text-[#1A1030] blur-[1.5px]`}>
                        {s.symbole}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* aria-disabled, pas disabled : un bouton désactivé perd le focus clavier, qui repartirait en haut de la page. */}
        <button
          type="button"
          onClick={() => {
            if (!enCours) onLancer();
          }}
          aria-disabled={enCours}
          className={`${police} min-h-[52px] cursor-pointer rounded-[14px] bg-[#1A1030] text-lg text-[#FFF7E6] shadow-[0_5px_0_#000] aria-disabled:cursor-wait`}
        >
          {enCours ? "Ça tourne…" : libelle}
        </button>
      </div>
    </div>
  );
}
