import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Espace } from './espace';

export const metadata: Metadata = { title: 'Ma collection' };

/** Ma collection, sur papier comme la boutique (#134). */
export default function Collection() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10 sm:py-14">
      <div className="flex flex-col gap-3">
        <p className="surtitre">Casino des inventions · tes cartes</p>
        <h1 className="titre-page">Ma collection</h1>
        <p className="chapeau">Chaque invention gagnée au casino devient une carte. Une carte gratuite t&apos;attend à intervalle régulier.</p>
      </div>
      <Suspense fallback={<p>Chargement de tes cartes…</p>}>
        <Espace />
      </Suspense>
    </main>
  );
}
