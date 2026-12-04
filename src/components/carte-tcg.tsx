import Link from 'next/link';
import type { Grade, IdSalle, InventionAvecGrade } from '../lib/donnees/inventions';
import { chercher, nomDeSalle } from '../lib/donnees/inventions';
import photosJson from '../lib/donnees/photos.json';

// Carte à collectionner du casino (#136), façon TCG : cadre aux couleurs du grade, photo de l'invention,
// puissance (l'impact), type (salle et année), texte, rareté et numéro dans le musée.
// Styles : `.tcg` dans globals.css. Reflet holographique pour les Légendaires et les Mythiques.

type Photo = { fichier: string };
const PHOTOS: Record<string, Photo | undefined> = photosJson;

/** Illustration de secours quand l'invention n'a pas de photo : l'emblème de sa salle (jamais un logo de marque). */
const EMBLEME: Record<IdSalle, string> = {
  sante: '🧬',
  climat: '🌱',
  espace: '🚀',
  numerique: '💻',
  sport: '🏅',
  societe: '🤝',
};

/** Classe CSS du grade, sans accent. */
export const CLASSE_GRADE: Record<Grade, string> = {
  Commune: 'tcg-commune',
  Rare: 'tcg-rare',
  Épique: 'tcg-epique',
  Légendaire: 'tcg-legendaire',
  Mythique: 'tcg-mythique',
};

const MUSEE = chercher({});

/** Le numéro de la carte dans le musée, sur deux chiffres : « 07/30 ». */
export function numeroDe(id: string): string {
  const total = String(MUSEE.length);
  const rang = MUSEE.findIndex((i) => i.id === id) + 1;
  return `${String(rang).padStart(total.length, '0')}/${total}`;
}

type Props = {
  invention: InventionAvecGrade;
  /** Exemplaires possédés : badge « ×2 » au-delà de 1. */
  quantite?: number;
  href?: string;
};

export function CarteTCG({ invention, quantite = 1, href = `/inventions/${invention.id}` }: Props) {
  const { id, titre, annee, salle, impact, texte, grade } = invention;
  const photo = PHOTOS[id];
  const mythique = grade === 'Mythique';
  return (
    <Link className={`tcg ${CLASSE_GRADE[grade]}`} href={href}>
      <span className="tcg-cadre">
        <span className="tcg-tete">
          <span className="tcg-nom">{titre}</span>
          <span className="tcg-puissance" aria-hidden="true">
            {mythique ? '∞' : impact}
          </span>
        </span>
        <span className="tcg-image">
          {photo ? (
            // Photo libre déjà dimensionnée (Wikimedia Commons, crédits sur la fiche) : décorative ici, le titre dit tout.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo.fichier} alt="" loading="lazy" decoding="async" />
          ) : (
            <span className="tcg-embleme" aria-hidden="true">
              {mythique ? '✨' : EMBLEME[salle]}
            </span>
          )}
        </span>
        <span className="tcg-type">
          {nomDeSalle(salle)} · {annee}
        </span>
        <span className="tcg-texte">{texte}</span>
        <span className="tcg-pied">
          <span className="tcg-grade">{grade}</span>
          <span>
            <span aria-hidden="true">{mythique ? '★★★★★' : '★'.repeat(impact) + '☆'.repeat(4 - impact)}</span>
            <span className="sr-only">{mythique ? 'Puissance hors échelle' : `Puissance ${impact} sur 4`}</span>
          </span>
          <span>
            <span className="sr-only">Carte numéro </span>
            {numeroDe(id)}
          </span>
        </span>
      </span>
      {quantite > 1 && (
        <span className="tcg-exemplaires">
          ×{quantite}
          <span className="sr-only"> exemplaires</span>
        </span>
      )}
    </Link>
  );
}
