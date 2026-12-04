import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FilAriane } from '../../../components/a11y/fil-ariane';
import { BORDURE } from '../../../lib/cartes/grades';
import { chercher, nomDeSalle, trouverInvention } from '../../../lib/donnees/inventions';
import photosJson from '../../../lib/donnees/photos.json';
import { urlVoir } from '../../../components/musee3d/plan/liens';
import type { Photo } from '../../../components/musee3d/plan/types';

/** Largeur et hauteur du fichier, en pixels : la place de l'image est réservée avant son chargement. */
type PhotoMesuree = Photo & { largeur: number; hauteur: number };

const PHOTOS: Record<string, PhotoMesuree | undefined> = photosJson;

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
  const nomSalle = nomDeSalle(invention.salle);
  const photo = PHOTOS[invention.id];

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-12">
      <FilAriane
        etapes={[
          { href: '/salles', libelle: 'Salles' },
          { href: `/salles/${invention.salle}`, libelle: nomSalle },
        ]}
      />
      <article className={`flex flex-col gap-4 rounded border-2 bg-white p-6 ${BORDURE[invention.grade]}`}>
        {photo && (
          <figure className="flex flex-col gap-2">
            {/* Photo libre (Wikimedia Commons), déjà dimensionnée : pas d'optimisation next/image nécessaire. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.fichier}
              alt={invention.titre}
              width={photo.largeur}
              height={photo.hauteur}
              className="max-h-80 w-full rounded object-cover"
            />
            <figcaption className="text-sm text-muted">
              Photo : {photo.auteur} · {photo.licence} ·{' '}
              <a href={photo.source} className="underline" target="_blank" rel="noopener noreferrer">
                source (Wikimedia Commons, nouvel onglet)
              </a>
            </figcaption>
          </figure>
        )}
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
          Retour à la salle {nomSalle}
        </Link>
        <Link href="/casino/course" className="underline">
          Jouer cette carte
        </Link>
        <Link href={urlVoir(invention.id)} className="underline">
          Voir dans le musée
        </Link>
      </p>
    </main>
  );
}
