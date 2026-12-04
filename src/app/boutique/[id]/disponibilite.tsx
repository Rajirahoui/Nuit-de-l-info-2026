'use client';

import { useState } from 'react';
import type { Lot, TailleEnVente } from '../../../lib/boutique/disponibilite';
import type { CreditPhoto } from '../../../lib/boutique/produits';
import { euros } from '../format';

/** Une photo du musée (#121) porte son crédit : auteur, licence et lien vers la source. */
export function Photo({ src, alt, credit }: { src: string; alt: string; credit?: CreditPhoto }) {
  // Image déjà réduite (serveur de Decathlon, ou photo du musée en 1280 px) : pas d'optimisation next/image nécessaire.
  // eslint-disable-next-line @next/next/no-img-element
  const image = <img src={src} alt={alt} width={640} height={640} className="h-auto w-full max-w-sm rounded border bg-white" />;
  if (!credit) return image;
  return (
    <figure className="flex flex-col gap-1">
      {image}
      <figcaption className="text-xs opacity-80">
        Photo : {credit.author}, {credit.license},{' '}
        <a href={credit.source} className="underline" rel="noopener noreferrer" target="_blank">
          {credit.title} sur Wikimedia Commons
        </a>
      </figcaption>
    </figure>
  );
}

/** Le stock et le délai de la taille choisie. */
export function ChoixTaille({ tailles }: { tailles: TailleEnVente[] }) {
  const [taille, setTaille] = useState(tailles[0]?.taille);
  // Un modèle sans aucune taille au catalogue : rien à choisir, rien à annoncer.
  if (tailles.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2">
        Taille
        <select className="rounded border px-2 py-1" value={taille} onChange={(e) => setTaille(e.target.value)}>
          {tailles.map((t) => (
            <option key={t.taille}>{t.taille}</option>
          ))}
        </select>
      </label>
      <p role="status" className="font-medium">
        {tailles.find((t) => t.taille === taille)?.texte}
      </p>
    </div>
  );
}

/** « 3,99 €, soit 1,33 € la paire » ; le seul prix pour un article vendu à l'unité, « dès » s'il dépend de la taille. */
function prixDuLot(lot: Lot): string {
  if (lot.paires > 1) return `${euros(lot.prix)}, soit ${euros(lot.prixParPaire)} la paire`;
  return lot.prixVariable ? `Dès ${euros(lot.prix)}` : euros(lot.prix);
}

/** Les lots d'un produit simple : le lot choisi change la photo et le stock, un lot épuisé est grisé. */
export function ChoixLot({ lots }: { lots: Lot[] }) {
  const [id, setId] = useState((lots.find((l) => !l.epuise) ?? lots[0]).id);
  const choisi = lots.find((l) => l.id === id)!;

  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <Photo src={choisi.photo} alt={choisi.nom} credit={choisi.credit} />
      <div className="flex flex-col gap-3">
        {lots.map((lot) => (
          <label key={lot.id} className={`flex items-center gap-3 rounded border p-3 ${lot.epuise ? 'opacity-60' : 'cursor-pointer'}`}>
            <input type="radio" name="lot" checked={lot.id === id} disabled={lot.epuise} onChange={() => setId(lot.id)} />
            <span className="flex gap-1" aria-hidden="true" data-decoratif>
              {lot.couleurs.map((c) => (
                <span key={c} className="inline-block h-6 w-6 rounded-full border" style={{ background: c }} />
              ))}
            </span>
            <span className="flex flex-col">
              <span>{lot.nom}</span>
              <span className="text-sm">
                {lot.epuise ? <strong>Épuisé</strong> : prixDuLot(lot)}
              </span>
            </span>
          </label>
        ))}
        <ChoixTaille tailles={choisi.tailles} />
      </div>
    </div>
  );
}
