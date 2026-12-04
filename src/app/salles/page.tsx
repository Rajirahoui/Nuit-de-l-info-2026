import type { Metadata } from 'next';
import Link from 'next/link';
import { compter } from '../../lib/donnees/accord';
import { inventionsDeSalle, listerSalles } from '../../lib/donnees/inventions';

export const metadata: Metadata = { title: 'Les salles du musée' };

export default function Salles() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Les salles du musée</h1>
      <ul className="grid gap-4 sm:grid-cols-2">
        {listerSalles().map((s) => (
          <li key={s.id} className="rounded border p-4">
            <h2 className="text-xl font-semibold">
              <Link className="underline" href={`/salles/${s.id}`}>
                {s.nom}
              </Link>
            </h2>
            <p>{s.accroche}</p>
            <p className="text-sm">{compter(inventionsDeSalle(s.id).length, 'invention')}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
