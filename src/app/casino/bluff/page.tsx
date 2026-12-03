import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { listerSalles } from '@/lib/donnees/inventions';
import { nouvelleManche } from '@/lib/jeux/bluff/actions';
import { Jeu } from './jeu';

export const metadata: Metadata = { title: 'Bluff : vrai ou faux futur' };

export default function BluffPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-6 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Bluff : vrai ou faux futur</h1>
      <p className="text-sm opacity-80">
        Cette invention est-elle au musée, ou le croupier bluffe-t-il ? Mise une carte : gagné, tu montes d&apos;un
        grade ; perdu, tu la laisses sur la table.
      </p>
      <Suspense fallback={<p>Le croupier prépare une carte…</p>}>
        <PremiereCarte />
      </Suspense>
    </main>
  );
}

// La carte est tirée à chaque requête : on attend la requête avant de lire le hasard,
// sinon Next figerait la carte au build (cacheComponents). La règle du jeu est dans lib/jeux/bluff.
async function PremiereCarte() {
  await connection();
  const salles = Object.fromEntries(listerSalles().map((s) => [s.id, s.nom]));
  return <Jeu premiereCarte={await nouvelleManche()} salles={salles} />;
}
