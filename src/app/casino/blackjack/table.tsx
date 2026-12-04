'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { CarteBlackjack } from '../../../lib/jeux/blackjack/blackjack';
import { jouer } from '../../../lib/sons/sons';
import { SEUIL, melanger, nouvellePartie, rester, tirer, type Partie } from '../../../lib/jeux/blackjack/blackjack';

const messageFin = (partie: Partie): string => {
  if (partie.etat === 'perdu') return `Perdu : ${partie.total} ans, au-delà de ${SEUIL}.`;
  if (partie.etat === 'termine') return `Partie terminée : ${partie.total} ans. Bien joué.`;
  return '';
};

export function Table({ cartes }: { cartes: CarteBlackjack[] }) {
  // Le jeu commence avec la première carte posée ; chaque nouvelle partie re-mélange le paquet.
  const [partie, setPartie] = useState<Partie>(() => nouvellePartie(cartes));
  const enCours = partie.etat === 'en-cours';

  return (
    <section className="flex w-full flex-col gap-4" aria-live="polite">
      <p className="text-lg">
        Total : <strong>{partie.total}</strong> / {SEUIL}
      </p>

      <div className="flex gap-3">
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
          onClick={() => setPartie(nouvellePartie(melanger(cartes, Math.random)))}
          className="rounded border px-4 py-2"
        >
          Nouvelle partie
        </button>
      </div>

      {!enCours && <p className="font-medium">{messageFin(partie)}</p>}

      <ol className="flex flex-col gap-2">
        {partie.cartes.map((carte, i) => {
          const precedente = partie.cartes[i - 1];
          const ecart = precedente ? Math.abs(carte.annee - precedente.annee) : 0;
          return (
            <li key={carte.id} className="rounded border p-3">
              <Link className="font-medium underline" href={`/inventions/${carte.id}`}>
                {carte.titre}
              </Link>{' '}
              · {carte.annee}
              {precedente && <span className="ml-2 text-sm opacity-70">(+{ecart})</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
