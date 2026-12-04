import type { Metadata } from 'next';
import Link from 'next/link';
import { gabaritDe, listerProduits, prixDe } from '../../lib/boutique/produits';
import { aPartirDe, note } from './format';

export const metadata: Metadata = { title: 'Boutique du musée' };

const LIBELLE_GABARIT = { simple: 'Produit simple', technique: 'Équipement technique' } as const;

export default function Boutique() {
  return (
    <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-8 px-5 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-col gap-3">
        <p className="surtitre">Boutique du musée · salle Sport</p>
        <h1 className="titre-page">Boutique du musée</h1>
        <p className="chapeau">Des articles de sport d&apos;aujourd&apos;hui, et ce qu&apos;ils doivent aux inventions de demain.</p>
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {listerProduits().map((p) => {
          // Une fiche sans modèle (ou sans photo) reste une carte : seulement le texte.
          const image = p.models.find((m) => m.image)?.image;
          return (
            <li key={p.supermodelId}>
              <Link href={`/boutique/${p.supermodelId}`} className="carte carte-lien">
                {image && (
                  // Image déjà réduite par le serveur de Decathlon : pas d'optimisation next/image nécessaire.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="" width={640} height={640} loading="lazy" className="aspect-square w-full rounded-lg bg-white object-contain" />
                )}
                <p className="surtitre">{LIBELLE_GABARIT[gabaritDe(p)]}</p>
                <h2 className="text-xl font-semibold">{p.webLabel}</h2>
                <p className="mt-auto font-semibold">{[aPartirDe(prixDe(p)), note(p.reviews.notation)].filter(Boolean).join(' · ')}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
