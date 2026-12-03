import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Espace } from './espace';

export const metadata: Metadata = { title: 'Mon compte' };

export default function Compte() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-6 px-6 py-12">
      <Suspense fallback={<p>Chargement du compte…</p>}>
        <Espace />
      </Suspense>
    </main>
  );
}
