'use client';

import Link from 'next/link';
import { useState } from 'react';
import { MachineASous, useRouleaux } from '../../../components/machine-a-sous/machine-a-sous';
import type { Salle } from '../../../lib/donnees/inventions';
import { hasard } from '../../../lib/jeux/hasard';
import { jouer } from '../../../lib/sons/sons';
import { jackpot, tirerRouleaux, type CarteJackpot, type Resultat, type Rouleaux } from '../../../lib/jeux/jackpot/jackpot';

type Tirage = { rouleaux: Rouleaux; resultat: Resultat };
// La police du casino (Bungee), posée par le layout du casino.
const POLICE = 'font-[family-name:var(--font-bungee)]';
const AVANT = [
  { id: 'salle', valeur: 'Salle' },
  { id: 'epoque', valeur: 'Époque' },
  { id: 'grade', valeur: 'Grade' },
];

export function Machine({ musee, salles }: { musee: CarteJackpot[]; salles: Pick<Salle, 'id' | 'nom'>[] }) {
  const [tirage, setTirage] = useState<Tirage | null>(null);

  const nomSalle = (id: string) => salles.find((s) => s.id === id)?.nom ?? id;

  // Le tirage est fait au lancer, mais montré quand la dernière colonne s'arrête : le jeton sonne à ce moment-là si c'est gagné.
  const { arrets, enCours, lancer } = useRouleaux(false, (colonne) => {
    if (colonne === arrets.length - 1 && tirage?.resultat.gagnant) jouer('jeton');
  });

  const tirer = () => {
    const rouleaux = tirerRouleaux(hasard);
    setTirage({ rouleaux, resultat: jackpot(musee, rouleaux) });
    lancer();
  };

  const affiches = tirage
    ? [
        { id: 'salle', valeur: nomSalle(tirage.rouleaux.salle) },
        { id: 'epoque', valeur: `années ${tirage.rouleaux.epoque}` },
        { id: 'grade', valeur: tirage.rouleaux.theme, rouge: tirage.resultat.gagnant },
      ]
    : AVANT;

  return (
    <section className="flex w-full flex-col items-center gap-4">
      <MachineASous
        police={POLICE}
        titre="Jackpot"
        rouleaux={affiches}
        arrets={arrets}
        enCours={enCours}
        description="Trois rouleaux : une salle, une époque, un grade. Le résultat s'affiche sous la machine."
        libelle="Tirer les rouleaux"
        onLancer={tirer}
        mots
      />

      {/* Seul le résultat du tirage est annoncé aux lecteurs d'écran : le bouton reste en place, le focus aussi.
          La zone existe dès le départ, vide : un lecteur d'écran annonce ce qui arrive dans une zone qu'il connaît déjà. */}
      <div aria-live="polite" className="flex w-full flex-col gap-4">
        {tirage && !enCours && (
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
