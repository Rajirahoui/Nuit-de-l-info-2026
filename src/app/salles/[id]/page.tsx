import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BORDURE } from '../../../lib/cartes/grades';
import { inventionsDeSalle, listerSalles } from '../../../lib/donnees/inventions';

type Props = { params: Promise<{ id: string }> };

const salleDe = async (params: Props['params']) => {
  const { id } = await params;
  return listerSalles().find((s) => s.id === id);
};

/** Les 6 salles sont prérendues au build. */
export function generateStaticParams() {
  return listerSalles().map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const salle = await salleDe(params);
  return { title: salle ? `Salle ${salle.nom}` : 'Salle introuvable' };
}

export default async function PageSalle({ params }: Props) {
  const salle = await salleDe(params);
  if (!salle) notFound();

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-12">
      <nav aria-label="Fil d'Ariane" className="text-sm">
        <Link href="/salles" className="underline">
          Salles
        </Link>{' '}
        / {salle.nom}
      </nav>
      <h1 className="text-3xl font-semibold tracking-tight">{salle.nom}</h1>
      <p className="text-lg">{salle.accroche}</p>
      <p>{salle.texte}</p>
      <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {inventionsDeSalle(salle.id).map((i) => (
          <li key={i.id} className={`rounded border-2 p-4 ${BORDURE[i.grade]}`}>
            <p className="text-sm">
              {i.annee} · {i.grade}
            </p>
            <h2 className="font-semibold">
              <Link className="underline" href={`/inventions/${i.id}`}>
                {i.titre}
              </Link>
            </h2>
          </li>
        ))}
      </ul>
      <Link href="/casino" className="self-start underline">
        Tenter sa chance au casino des inventions
      </Link>
    </main>
  );
}
