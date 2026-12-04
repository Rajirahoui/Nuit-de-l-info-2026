import type { Metadata } from 'next';
import Link from 'next/link';
import { photoDe } from '../../lib/boutique/disponibilite';
import { creditPhotoDe, gabaritDe, listerProduits, prixDe } from '../../lib/boutique/produits';
import { aPartirDe, note } from './format';

export const metadata: Metadata = { title: 'Boutique du musée' };

const LIBELLE_GABARIT = { simple: 'Produit simple', technique: 'Équipement technique' } as const;

export default function Boutique() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10 sm:py-14">
      <div className="flex flex-col gap-3">
        <p className="surtitre">Boutique du musée · salle Sport</p>
        <h1 className="titre-page">Boutique du musée</h1>
        <p className="chapeau">Des articles de sport d&apos;aujourd&apos;hui, et ce qu&apos;ils doivent aux inventions de demain.</p>
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {listerProduits().map((p) => {
          // Une fiche sans modèle (ou sans photo) reste une carte : seulement le texte.
          const modele = p.models.find((m) => m.image);
          const image = modele && photoDe(modele);
          // Photos du musée (fiches d'exemple) : l'auteur et la licence suivent la photo, jusque sur la carte.
          const credit = modele && creditPhotoDe(modele);
          return (
            <li key={p.supermodelId}>
              <Link href={`/boutique/${p.supermodelId}`} className="carte carte-lien">
                {image && (
                  // Image réduite par photoDe (640 px, format choisi par le serveur de Decathlon ; photo du musée telle quelle).
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="" width={640} height={640} loading="lazy" className="aspect-square w-full rounded-lg bg-white object-contain" />
                )}
                {credit && <p className="text-xs text-muted">Photo : {credit.author}, {credit.license}</p>}
                <p className="surtitre">{LIBELLE_GABARIT[gabaritDe(p)]}</p>
                <h2 className="text-xl font-semibold">{p.webLabel}</h2>
                <p className="mt-auto font-semibold">{[aPartirDe(prixDe(p)), p.reviews.count > 0 ? note(p.reviews.notation) : ''].filter(Boolean).join(' · ')}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
