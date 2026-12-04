'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { CarteBlackjack } from '../../../lib/jeux/blackjack/blackjack';
import { jouer } from '../../../lib/sons/sons';
import { SEUIL, melanger, nouvellePartie, rester, tirer, type Partie } from '../../../lib/jeux/blackjack/blackjack';
import { hasard } from '../../../lib/jeux/hasard';
import styles from './table.module.css';

/** Ce que dit la table quand la partie s'est arrêtée (perdue ou terminée). */
function messageFin({ etat, total }: Partie): string {
  if (etat === 'perdu') return `Perdu : ${total} ans, au-delà de ${SEUIL}.`;
  if (total > 0) return `Partie terminée : ${total} ans. Bien joué.`;
  // S'arrêter sans avoir pioché n'est pas un exploit : pas de « Bien joué » à 0 an.
  return 'Partie terminée sans piocher : 0 an.';
}

export function Table({ cartes }: { cartes: CarteBlackjack[] }) {
  // Le jeu commence avec la première carte posée ; chaque nouvelle partie re-mélange le paquet.
  const [partie, setPartie] = useState<Partie>(() => nouvellePartie(cartes));
  const enCours = partie.etat === 'en-cours';

  return (
    <section className="flex w-full flex-col gap-4">
      {/* Seuls le total et le message de fin sont annoncés aux lecteurs d'écran, pas toute la table. */}
      <div aria-live="polite" className="flex flex-col gap-2">
        <p className="text-lg">
          Total : <strong>{partie.total}</strong> / {SEUIL}
        </p>
        {/* La jauge du total : elle rougit à l'approche du seuil. */}
        <div aria-hidden="true" className="h-3 w-full max-w-md overflow-hidden rounded-full bg-zinc-500/30">
          <div
            className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500 ${partie.total > SEUIL ? 'bg-red-600' : partie.total >= SEUIL - 4 ? 'bg-amber-400' : 'bg-emerald-400'}`}
            style={{ width: `${Math.min(100, (partie.total / SEUIL) * 100)}%` }}
          />
        </div>
        {!enCours && <p className="font-medium">{messageFin(partie)}</p>}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => {
            setPartie(tirer(partie));
            jouer('carte');
          }}
          disabled={!enCours}
          className="rounded border px-4 py-2 disabled:opacity-50"
        >
          Piocher
        </button>
        <button
          type="button"
          onClick={() => setPartie(rester(partie))}
          disabled={!enCours}
          className="rounded border px-4 py-2 disabled:opacity-50"
        >
          Rester
        </button>
        <button
          type="button"
          onClick={() => setPartie(nouvellePartie(melanger(cartes, hasard)))}
          className="rounded border px-4 py-2"
        >
          Nouvelle partie
        </button>
      </div>

      <ol className={`${styles.tapis} flex min-h-52 flex-wrap items-start gap-3 rounded-2xl border-4 border-[#5a3418] p-4 shadow-inner`}>
        {partie.cartes.map((carte, i) => {
          const precedente = partie.cartes[i - 1];
          const ecart = precedente ? Math.abs(carte.annee - precedente.annee) : 0;
          return (
            <li
              key={carte.id}
              className={`${styles.carte} relative flex h-44 w-32 flex-col justify-between rounded-xl border border-zinc-300 bg-[#FFF7E6] p-2 text-[#1A1030] shadow-[0_6px_0_rgba(0,0,0,0.35)]`}
            >
              <Link className="text-sm font-medium leading-tight text-[#1A1030]! underline" href={`/inventions/${carte.id}`}>
                {carte.titre}
              </Link>{' '}
              <span className="self-end font-[family-name:var(--font-bungee)] text-2xl text-[#D7263D]">· {carte.annee}</span>
              {precedente && <span className="absolute -top-2 -right-2 rounded-full bg-[#FFD23F] px-2 text-sm font-bold text-[#1A1030]">(+{ecart})</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
