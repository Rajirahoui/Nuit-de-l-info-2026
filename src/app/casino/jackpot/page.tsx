import type { Metadata } from 'next';
import { chercher, listerSalles } from '@/lib/donnees/inventions';
import { carteDeJackpot } from '@/lib/jeux/jackpot/jackpot';
import { Machine } from './machine';

export const metadata: Metadata = { title: 'Jackpot de parcours' };

export default function JackpotPage() {
  // Seuls les champs utiles au jeu partent au navigateur (GreenSkill #30).
  const musee = chercher({}).map(carteDeJackpot);
  const salles = listerSalles().map(({ id, nom }) => ({ id, nom }));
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
