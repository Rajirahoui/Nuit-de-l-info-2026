import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Espace } from './espace';

export const metadata: Metadata = { title: 'Ma collection' };

export default function Collection() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-start gap-6 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Ma collection</h1>
      <Suspense fallback={<p>Chargement de tes cartes…</p>}>
        <Espace />
      </Suspense>
    </main>
  );
}
