// Gabarit « équipement technique » : on compare des caractéristiques, on choisit sa taille
// d'après la géométrie, et on veut savoir comment l'entretenir à l'atelier.
import { photoDe, taillesEnVente } from '../../../lib/boutique/disponibilite';
import { lienDecathlon, prixDe, taillesDe, type ProduitDecathlon } from '../../../lib/boutique/produits';
import { euros, note, paragraphes } from '../format';
import { SelonNiveau } from './contexte-niveau';
import { ChoixTaille, Photo } from './disponibilite';

type Bloc = ProduitDecathlon['functionalities'][number];

/** Expert (#100) : toutes les caractéristiques d'un coup d'œil, en tableau. */
export function TableauCaracteristiques({ produit }: { produit: ProduitDecathlon }) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="sr-only">Caractéristiques détaillées</caption>
      <tbody>
        {produit.productBenefits.map((b) => (
          <tr key={b.productBenefitLabel} className="border-b">
            <th scope="row" className="py-2 pr-4 align-top font-semibold capitalize">
              {b.productBenefitLabel}
            </th>
            <td className="py-2">{b.productBenefitValue}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Débutant : composants repliés ; expert : dépliés (#100). */
function Composants({ blocs, ouverts }: { blocs: Bloc[]; ouverts: boolean }) {
  return (
    <>
      {blocs.map((b) => (
        <details key={b.functionalityTitle} open={ouverts} className="rounded border p-3">
          <summary className="cursor-pointer font-medium">{b.functionalityTitle.toLowerCase()}</summary>
          <p className="mt-2 whitespace-pre-line">{b.functionalityValue}</p>
        </details>
      ))}
    </>
  );
}

/** Blocs de la fiche Decathlon qui parlent de taille et de position : rangés dans « Géométrie ». */
const GEOMETRIE = /taille|position/i;
/** Le guide des tailles (« CHOISIR LA TAILLE… ») est affiché en tableau par la boutique niveau 2 (#31, #97). */
const GUIDE_TAILLES = /choisir la taille/i;
/** Blocs qui parlent d'entretien ou de protection : rangés dans « Atelier ». */
const ATELIER = /entretien|protection|petites choses/i;

export function FicheTechnique({ produit }: { produit: ProduitDecathlon }) {
  const { min } = prixDe(produit);
  const blocs = produit.functionalities;
  const guideTailles = blocs.filter((b) => GUIDE_TAILLES.test(b.functionalityTitle));
  const geometrie = blocs.filter((b) => GEOMETRIE.test(b.functionalityTitle) && !guideTailles.includes(b));
  const atelier = blocs.filter((b) => ATELIER.test(b.functionalityTitle));
  const composants = blocs.filter((b) => !geometrie.includes(b) && !atelier.includes(b) && !guideTailles.includes(b));
  const modele = produit.models[0];
  const piecesDetachees = lienDecathlon(modele.sparePartsUrl);

  return (
    <article className="flex flex-col gap-8" data-gabarit="technique">
      <header className="grid gap-4 md:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-3">
          <p className="text-sm uppercase tracking-wide opacity-70">
            {produit.brandLabel} · {produit.natureLabel}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">{produit.webLabel}</h1>
          {paragraphes(produit.catchline).map((p) => (
            <p key={p}>{p}</p>
          ))}
          <Photo src={photoDe(modele)} alt={produit.webLabel} />
        </div>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 self-start rounded border p-4 text-sm">
          <dt className="opacity-70">Prix</dt>
          <dd className="font-semibold">{euros(min)}</dd>
          <dt className="opacity-70">Poids</dt>
          <dd>{produit.communicationWeight}</dd>
          <dt className="opacity-70">Avis</dt>
          <dd>
            {note(produit.reviews.notation)} ({produit.reviews.count})
          </dd>
          <dt className="opacity-70">Tailles</dt>
          <dd>{taillesDe(produit).join(', ')}</dd>
        </dl>
      </header>

      <section aria-labelledby="caracteristiques" className="flex flex-col gap-3">
        <h2 id="caracteristiques" className="text-xl font-semibold">
          Caractéristiques
        </h2>
        <SelonNiveau
          debutant={
            <dl className="grid gap-3 sm:grid-cols-2">
              {produit.productBenefits.map((b) => (
                <div key={b.productBenefitLabel} className="rounded border p-3">
                  <dt className="text-sm font-semibold capitalize">{b.productBenefitLabel}</dt>
                  <dd>{b.productBenefitValue}</dd>
                </div>
              ))}
            </dl>
          }
          expert={<TableauCaracteristiques produit={produit} />}
        />
      </section>

      <section aria-labelledby="composants" className="flex flex-col gap-2">
        <h2 id="composants" className="text-xl font-semibold">
          Composants
        </h2>
        <SelonNiveau debutant={<Composants blocs={composants} ouverts={false} />} expert={<Composants blocs={composants} ouverts />} />
      </section>

      <section aria-labelledby="geometrie" className="flex flex-col gap-2">
        <h2 id="geometrie" className="text-xl font-semibold">
          Géométrie et taille
        </h2>
        {geometrie.map((b) => (
          <div key={b.functionalityTitle}>
            <h3 className="font-medium">{b.functionalityTitle.toLowerCase()}</h3>
            <p className="whitespace-pre-line">{b.functionalityValue}</p>
          </div>
        ))}
        {guideTailles.length > 0 && (
          <p>
            <a className="underline" href={`#niveau2-${produit.supermodelId}-tailles`}>
              Guide des tailles Decathlon et taille conseillée
            </a>
          </p>
        )}
        {produit.usageRestriction && <p className="text-sm">{produit.usageRestriction}</p>}
      </section>

      <section aria-labelledby="atelier" className="flex flex-col gap-2">
        <h2 id="atelier" className="text-xl font-semibold">
          Atelier
        </h2>
        <ChoixTaille tailles={taillesEnVente(modele)} />
        <ul className="list-inside list-disc">
          {produit.careInstructions.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        {atelier.map((b) => (
          <details key={b.functionalityTitle} className="rounded border p-3">
            <summary className="cursor-pointer font-medium">{b.functionalityTitle.toLowerCase()}</summary>
            <p className="mt-2 whitespace-pre-line">{b.functionalityValue}</p>
          </details>
        ))}
        {paragraphes(produit.storageAdv).map((p) => (
          <p key={p}>{p}</p>
        ))}
        <p className="whitespace-pre-line">Garantie : {produit.guarantee}</p>
        <ul className="flex flex-wrap gap-4 text-sm">
          {produit.notice && (
            <li>
              <a className="underline" href={produit.notice}>
                Notice d&apos;utilisation
              </a>
            </li>
          )}
          {piecesDetachees && (
            <li>
              <a className="underline" href={piecesDetachees}>
                Pièces détachées
              </a>
            </li>
          )}
        </ul>
      </section>
    </article>
  );
}
