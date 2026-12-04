import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FilAriane } from '../../../components/a11y/fil-ariane';
import { BORDURE, PASTILLE } from '../../../lib/cartes/grades';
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
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10 sm:py-14">
      <div className="flex flex-col gap-3">
        <div className="text-muted">
          <FilAriane etapes={[{ href: '/salles', libelle: 'Salles' }]} ici={salle.nom} />
        </div>
        <p className="surtitre">Salle</p>
        <h1 className="titre-page">{salle.nom}</h1>
        <p className="chapeau">{salle.accroche}</p>
        <p className="max-w-[62ch] leading-relaxed text-[#44403C]">{salle.texte}</p>
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {inventionsDeSalle(salle.id).map((i) => (
          <li key={i.id}>
            <Link className={`carte carte-lien border-2 ${BORDURE[i.grade]}`} href={`/inventions/${i.id}`}>
              <p className="flex flex-wrap items-center gap-2">
                <span className="puce">{i.annee}</span>
                <span className={`rounded-full px-3 py-0.5 text-xs font-bold ${PASTILLE[i.grade]}`}>{i.grade}</span>
              </p>
              <h2 className="text-xl font-semibold">{i.titre}</h2>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/casino" className="bouton bouton-clair self-start">
        Tenter sa chance au casino des inventions
      </Link>
    </main>
  );
}
