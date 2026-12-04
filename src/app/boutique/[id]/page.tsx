import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { urlVoir } from '../../../components/musee3d/plan/liens';
import { estFicheExemple, gabaritDe, listerProduits, trouverProduit } from '../../../lib/boutique/produits';
import { carteSportDe } from '../../../lib/cartes/achat/carte-sport';
import { AchatCarte } from './achat-carte';
import { FicheSimple } from './fiche-simple';
import { FicheTechnique } from './fiche-technique';
import { BlocsNiveau2 } from '../_niveau2/blocs-niveau2';
import '../_niveau2/moules.css';
import { MOULE } from '../../../lib/boutique/niveau2';
import { AvisTries } from './avis';
import { TexteSelonNiveau } from './niveau';
import { FicheAuNiveau } from './contexte-niveau';

type Props = { params: Promise<{ id: string }> };

/** Les 6 fiches (2 du jeu de données Decathlon, 4 d'exemple) sont prérendues au build. */
export function generateStaticParams() {
  return listerProduits().map((p) => ({ id: p.supermodelId }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const produit = trouverProduit((await params).id);
  return { title: produit ? `${produit.webLabel} · Boutique` : 'Boutique' };
}

/** Fiche caméléon : la mise en page suit le gabarit du produit (simple ou technique). */
export default async function FicheProduit({ params }: Props) {
  const produit = trouverProduit((await params).id);
  if (!produit) notFound();
  const carte = carteSportDe(produit.supermodelId);
  // #99 : un thème par gabarit (quotidien léger, technique), pour reconnaître la fiche sans lire son titre.
  const gabarit = gabaritDe(produit);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-12">
      <nav aria-label="Fil d'Ariane" className="text-sm">
        <Link href="/boutique" className="underline">
          Boutique
        </Link>{' '}
        / {produit.natureLabel} ·{' '}
        <Link href={urlVoir(produit.supermodelId)} className="underline">
          Voir dans le musée
        </Link>
      </nav>
      <div className={`flex flex-col gap-6 ${MOULE[gabarit]}`} data-moule={gabarit}>
        {estFicheExemple(produit) && (
          <p role="note" className="rounded border p-3 text-sm">
            Fiche d&apos;exemple rédigée par l&apos;équipe pour la démo : seuls les chaussettes et le vélo viennent du jeu de
            données Decathlon du défi.
          </p>
        )}
        <FicheAuNiveau>
          {gabarit === 'technique' ? <FicheTechnique produit={produit} /> : <FicheSimple produit={produit} />}
          {carte && <AchatCarte produitId={produit.supermodelId} carte={carte} />}
          <TexteSelonNiveau id={produit.supermodelId} />
          <BlocsNiveau2 supermodelId={produit.supermodelId} />
          <Suspense fallback={<p>Tri des avis…</p>}>
            <AvisTries id={produit.supermodelId} />
          </Suspense>
        </FicheAuNiveau>
      </div>
    </main>
  );
}
