import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Espace, type Recherche } from './espace';

export const metadata: Metadata = { title: 'Mon compte' };

/** `searchParams` est lu dans l'espace, sous le Suspense : la page reste rendue d'avance (Cache Components). */
export default function Compte({ searchParams }: { searchParams: Promise<Recherche> }) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-start gap-6 px-6 py-10 sm:py-14">
      <Suspense fallback={<p>Chargement du compte…</p>}>
        <Espace recherche={searchParams} />
      </Suspense>
    </main>
  );
}
