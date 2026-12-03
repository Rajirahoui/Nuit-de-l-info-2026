'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { acheterCarteSport, type EtatAchat } from '../../../lib/cartes/achat/actions';
import type { CarteSport } from '../../../lib/cartes/achat/carte-sport';

/** Boutique (#33) : la carte d'invention liée au produit, payée en coins. */
export function AchatCarte({ produitId, carte }: { produitId: string; carte: CarteSport }) {
  const [etat, acheter, enCours] = useActionState<EtatAchat>(() => acheterCarteSport(produitId), { message: '' });
  return (
    <section aria-labelledby="carte-sport" className="flex flex-col items-start gap-3 rounded border p-4">
      <h2 id="carte-sport" className="text-lg font-semibold">
        La carte de ce produit
      </h2>
      <p>
        {carte.titre} ({carte.grade}), à ajouter à ta collection. Aucun argent réel.
      </p>
      <form action={acheter}>
        <button type="submit" className="rounded bg-foreground px-4 py-2 text-background disabled:opacity-60" disabled={enCours}>
          {enCours ? 'Achat…' : `Acheter pour ${carte.prix} coins`}
        </button>
      </form>
      <p role="status">
        {etat.message}{' '}
        {etat.lien && (
          <Link className="underline" href={etat.lien.href}>
            {etat.lien.texte}
          </Link>
        )}
      </p>
    </section>
  );
}
