import type { Metadata } from 'next';
import { chercher, listerSalles } from '@/lib/donnees/inventions';
import { Machine } from './machine';

export const metadata: Metadata = { title: 'Jackpot de parcours' };

export default function JackpotPage() {
  const musee = chercher({});
  const salles = listerSalles();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-6 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Jackpot de parcours</h1>
      <p className="text-sm opacity-80">
        Trois rouleaux : une salle, une époque, un grade. Si la combinaison touche une invention, tu gagnes une visite.
      </p>
      <Machine musee={musee} salles={salles} />
    </main>
  );
}
