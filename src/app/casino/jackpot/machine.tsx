'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Salle } from '../../../lib/donnees/inventions';
import { jouer } from '../../../lib/sons/sons';
import { jackpot, tirerRouleaux, type CarteJackpot, type Resultat, type Rouleaux } from '../../../lib/jeux/jackpot/jackpot';

type Tirage = { rouleaux: Rouleaux; resultat: Resultat };

export function Machine({ musee, salles }: { musee: CarteJackpot[]; salles: Pick<Salle, 'id' | 'nom'>[] }) {
  const [tirage, setTirage] = useState<Tirage | null>(null);

  const nomSalle = (id: string) => salles.find((s) => s.id === id)?.nom ?? id;

  const tirer = () => {
    const rouleaux = tirerRouleaux(Math.random);
    const resultat = jackpot(musee, rouleaux);
    setTirage({ rouleaux, resultat });
    if (resultat.gagnant) jouer('jeton');
  };

  return (
    <section className="flex w-full flex-col gap-4" aria-live="polite">
      <button type="button" onClick={tirer} className="self-start rounded border px-4 py-2">
        Tirer les rouleaux
      </button>

      {tirage && (
        <>
          <p className="text-lg">
            {nomSalle(tirage.rouleaux.salle)} · {tirage.rouleaux.epoque}s · {tirage.rouleaux.theme}
          </p>

          {tirage.resultat.gagnant ? (
            <>
              <p className="font-medium">Jackpot ! Ta visite :</p>
              <ol className="flex w-full flex-col gap-2">
                {tirage.resultat.visite.map((inv) => (
                  <li key={inv.id} className="rounded border p-3">
                    <Link className="font-medium underline" href={`/inventions/${inv.id}`}>
                      {inv.titre}
                    </Link>{' '}
                    · {inv.annee}
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p className="font-medium">Pas de chance cette fois : aucune invention ne correspond. Retente.</p>
          )}
        </>
      )}
    </section>
  );
}
