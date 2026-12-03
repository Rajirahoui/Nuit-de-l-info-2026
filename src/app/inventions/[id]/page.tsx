import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BORDURE } from '../../../lib/cartes/grades';
import { chercher, listerSalles, trouverInvention } from '../../../lib/donnees/inventions';

type Props = { params: Promise<{ id: string }> };

/** Toutes les fiches sont prérendues au build. */
export function generateStaticParams() {
  return chercher({}).map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const invention = trouverInvention((await params).id);
  return { title: invention?.titre ?? 'Invention introuvable', description: invention?.texte };
}

export default async function FicheInvention({ params }: Props) {
  const invention = trouverInvention((await params).id);
  if (!invention) notFound();
  const salle = listerSalles().find((s) => s.id === invention.salle);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-12">
      <nav aria-label="Fil d'Ariane" className="text-sm">
        <Link href="/salles" className="underline">
          Salles
        </Link>{' '}
        /{' '}
        <Link href={`/salles/${invention.salle}`} className="underline">
          {salle?.nom}
        </Link>
      </nav>
      <article className={`flex flex-col gap-4 rounded border-2 p-6 ${BORDURE[invention.grade]}`}>
        <h1 className="text-3xl font-semibold tracking-tight">{invention.titre}</h1>
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          <div>
            <dt className="text-sm">Année</dt>
            <dd className="font-semibold">{invention.annee}</dd>
          </div>
          <div>
            <dt className="text-sm">Impact</dt>
            <dd className="font-semibold">{invention.impact} sur 4</dd>
          </div>
          <div>
            <dt className="text-sm">Carte</dt>
            <dd className="font-semibold">{invention.grade}</dd>
          </div>
        </dl>
        <p className="text-lg">{invention.texte}</p>
      </article>
      <p className="flex flex-wrap gap-6">
        <Link href={`/salles/${invention.salle}`} className="underline">
          Retour à la salle {salle?.nom}
        </Link>
        <Link href="/casino/collection" className="underline">
          Jouer cette carte
        </Link>
      </p>
    </main>
  );
}
