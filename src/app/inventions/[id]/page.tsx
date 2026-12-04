import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FilAriane } from '../../../components/a11y/fil-ariane';
import { PASTILLE } from '../../../lib/cartes/grades';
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
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10 sm:py-14">
      <div className="text-muted">
        <FilAriane
          etapes={[
            { href: '/salles', libelle: 'Salles' },
            { href: `/salles/${invention.salle}`, libelle: nomSalle },
          ]}
        />
      </div>
      <article className="flex flex-wrap items-start gap-10">
        {photo && (
          <figure className="m-0 flex min-w-0 flex-[1_1_420px] flex-col gap-2.5">
            {/* Photo libre (Wikimedia Commons), déjà dimensionnée : pas d'optimisation next/image nécessaire. */}
            {/* Cadre doré de la maquette : bordure bronze, filet or à l'intérieur, ombre portée. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.fichier}
              alt={invention.titre}
              width={photo.largeur}
              height={photo.hauteur}
              className="box-border block h-auto w-full max-w-full border-[16px] border-[#8A6A1C] shadow-[0_24px_48px_rgba(28,25,23,0.28)] [outline:3px_solid_#C9A227] [outline-offset:-10px]"
            />
            <figcaption className="text-[13px] leading-normal text-muted">
              Photo : {photo.auteur} · {photo.licence} ·{' '}
              <a href={photo.source} className="text-ink underline" target="_blank" rel="noopener noreferrer">
                source (Wikimedia Commons, nouvel onglet)
              </a>
            </figcaption>
          </figure>
        )}
        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-4">
          <p className="surtitre">{`${invention.annee} · ${nomSalle}`}</p>
          <h1 className="titre-page">{invention.titre}</h1>
          <p className="chapeau">{invention.texte}</p>
          <dl className="carte flex-row flex-wrap gap-x-8 gap-y-3">
            <div>
              <dt className="text-sm text-muted">Année</dt>
              <dd className="font-semibold">{invention.annee}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Impact</dt>
              <dd className="font-semibold">{invention.impact} sur 4</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Carte</dt>
              <dd className="mt-0.5">
                <span className={`inline-block rounded-full px-3 py-0.5 text-xs font-bold ${PASTILLE[invention.grade]}`}>
                  {invention.grade}
                </span>
              </dd>
            </div>
          </dl>
          <p className="flex flex-wrap gap-2.5">
            <Link href={urlVoir(invention.id)} className="bouton bouton-nuit">
              Voir dans le musée
            </Link>
            <Link href={urlVoir("course")} className="bouton bouton-clair">
              Jouer cette carte
            </Link>
            <Link href={`/salles/${invention.salle}`} className="bouton bouton-clair">
              Retour à la salle {nomSalle}
            </Link>
          </p>
        </div>
      </article>
    </main>
  );
}
