import type { Metadata } from 'next';
import Link from 'next/link';
import { gabaritDe, listerProduits, prixDe } from '../../lib/boutique/produits';
import { euros, note } from './format';

export const metadata: Metadata = { title: 'Boutique du musée' };

const LIBELLE_GABARIT = { simple: 'Produit simple', technique: 'Équipement technique' } as const;

export default function Boutique() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Boutique du musée</h1>
      <p className="opacity-80">Des articles de sport d&apos;aujourd&apos;hui, et ce qu&apos;ils doivent aux inventions de demain.</p>
      <ul className="grid gap-4 sm:grid-cols-2">
        {listerProduits().map((p) => (
          <li key={p.supermodelId} className="rounded border p-4">
            <p className="text-sm opacity-70">{LIBELLE_GABARIT[gabaritDe(p)]}</p>
            <h2 className="text-lg font-semibold">
              <Link href={`/boutique/${p.supermodelId}`} className="underline">
                {p.webLabel}
              </Link>
            </h2>
            <p>
              À partir de {euros(prixDe(p).min)} · {note(p.reviews.notation)}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
