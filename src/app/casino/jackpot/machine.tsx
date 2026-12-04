'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Salle } from '../../../lib/donnees/inventions';
import { hasard } from '../../../lib/jeux/hasard';
import { jouer } from '../../../lib/sons/sons';
import { jackpot, tirerRouleaux, type CarteJackpot, type Resultat, type Rouleaux } from '../../../lib/jeux/jackpot/jackpot';

type Tirage = { rouleaux: Rouleaux; resultat: Resultat };

export function Machine({ musee, salles }: { musee: CarteJackpot[]; salles: Pick<Salle, 'id' | 'nom'>[] }) {
  const [tirage, setTirage] = useState<Tirage | null>(null);

  const nomSalle = (id: string) => salles.find((s) => s.id === id)?.nom ?? id;

  const tirer = () => {
    const rouleaux = tirerRouleaux(hasard);
    const resultat = jackpot(musee, rouleaux);
    setTirage({ rouleaux, resultat });
    if (resultat.gagnant) jouer('jeton');
  };

  return (
    <section className="flex w-full flex-col gap-4">
      <button type="button" onClick={tirer} className="self-start rounded border px-4 py-2">
        Tirer les rouleaux
      </button>

      {/* Seul le résultat du tirage est annoncé aux lecteurs d'écran : le bouton reste en place, le focus aussi.
          La zone existe dès le départ, vide : un lecteur d'écran annonce ce qui arrive dans une zone qu'il connaît déjà. */}
      <div aria-live="polite" className="flex w-full flex-col gap-4">
        {tirage && (
          <>
            <p className="text-lg">
              {nomSalle(tirage.rouleaux.salle)} · années {tirage.rouleaux.epoque} · {tirage.rouleaux.theme}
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
      </div>
    </section>
  );
}
