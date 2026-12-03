import type { Metadata } from 'next';
import { chercher } from '@/lib/donnees/inventions';
import { melanger } from '@/lib/jeux/blackjack/blackjack';
import { Table } from './table';

export const metadata: Metadata = { title: 'Blackjack des dates' };

export default function BlackjackPage() {
  // Ordre mélangé à chaque chargement de la page ; la règle du jeu est dans blackjack.ts.
  const cartes = melanger(chercher({}), Math.random);
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-6 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Blackjack des dates</h1>
      <p className="text-sm opacity-80">
        Chaque carte vaut l&apos;écart d&apos;années avec la précédente. Ne dépasse pas 21.
      </p>
      <Table cartes={cartes} />
    </main>
  );
}
