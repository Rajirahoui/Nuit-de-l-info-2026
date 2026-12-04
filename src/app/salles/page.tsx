import type { Metadata } from 'next';
import Link from 'next/link';
import { compter } from '../../lib/donnees/accord';
import { inventionsDeSalle, listerSalles } from '../../lib/donnees/inventions';

export const metadata: Metadata = { title: 'Les salles du musée' };

export default function Salles() {
  return (
    <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-8 px-5 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-col gap-3">
        <p className="surtitre">Le musée · 2006 → 2046</p>
        <h1 className="titre-page">Les salles du musée</h1>
        <p className="chapeau">Choisis une salle et découvre ses inventions, d&apos;aujourd&apos;hui à demain.</p>
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {listerSalles().map((s) => (
          <li key={s.id}>
            <Link className="carte carte-lien" href={`/salles/${s.id}`}>
              <h2 className="text-2xl font-semibold">{s.nom}</h2>
              <p className="leading-relaxed text-[#44403C]">{s.accroche}</p>
              <p className="puce mt-auto">{compter(inventionsDeSalle(s.id).length, 'invention')}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
