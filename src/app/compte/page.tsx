import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Espace } from './espace';

export const metadata: Metadata = { title: 'Mon compte' };

export default function Compte() {
  return (
    <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col items-start gap-6 px-5 py-10 sm:px-6 sm:py-14">
      <Suspense fallback={<p>Chargement du compte…</p>}>
        <Espace />
      </Suspense>
    </main>
  );
}
