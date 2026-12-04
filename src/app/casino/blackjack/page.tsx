import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { chercher } from '@/lib/donnees/inventions';
import { carteDeBlackjack, melanger } from '@/lib/jeux/blackjack/blackjack';
import { hasard } from '@/lib/jeux/hasard';
import { Table } from './table';

export const metadata: Metadata = { title: 'Blackjack des dates' };

export default function BlackjackPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-6 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Blackjack des dates</h1>
      <p className="text-sm opacity-80">
        Chaque carte vaut l&apos;écart d&apos;années avec la précédente. Ne dépasse pas 21.
      </p>
      <Suspense fallback={<p>Mélange du paquet…</p>}>
        <Paquet />
      </Suspense>
    </main>
  );
}

// Le paquet est mélangé à chaque requête : on attend la requête avant de lire le hasard,
// sinon Next figerait l'ordre au build (cacheComponents). La règle du jeu est dans blackjack.ts.
export async function Paquet() {
  await connection();
  // Seuls id, titre et année partent au navigateur (GreenSkill #30).
  const cartes = melanger(chercher({}).map(carteDeBlackjack), hasard);
  return <Table cartes={cartes} />;
}
