// Gabarit « produit simple » : on achète par lots, on veut savoir si ça tient et comment l'entretenir.
import { estEpuise, lotDe, prixDe, taillesDe, type ProduitDecathlon } from '../../../lib/boutique/produits';
import { euros, note, paragraphes } from '../format';
import { SelonNiveau } from './contexte-niveau';
import { TableauCaracteristiques } from './fiche-technique';

export function FicheSimple({ produit }: { produit: ProduitDecathlon }) {
  const { min } = prixDe(produit);
  const lots = produit.models.map((m) => ({ ...m, lot: lotDe(m), epuise: estEpuise(m), prix: Math.min(...m.skus.map((s) => s.price)) }));
  const climat = produit.climateImpactKgCO2e;

  return (
    <article className="flex flex-col gap-8" data-gabarit="simple">
      <header className="flex flex-col gap-3">
        <p className="text-sm uppercase tracking-wide opacity-70">
          {produit.brandLabel} · {produit.natureLabel}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">{produit.webLabel}</h1>
        <p className="text-lg">{produit.catchline}</p>
        <p>
          À partir de <strong className="text-2xl">{euros(min)}</strong> · {note(produit.reviews.notation)} sur{' '}
          {produit.reviews.count.toLocaleString('fr-FR')} avis
        </p>
      </header>

      <section aria-labelledby="lots" className="flex flex-col gap-3">
        <h2 id="lots" className="text-xl font-semibold">
          Choisir son lot
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {lots.map((m) => (
            <li key={m.modelId} className="flex items-center gap-3 rounded border p-3">
              <span className="flex gap-1" aria-hidden="true">
                {m.colors.map((c) => (
                  <span key={c.colorHexa} className="inline-block h-6 w-6 rounded-full border" style={{ background: c.colorHexa }} />
                ))}
              </span>
              <span className="flex flex-col">
                <span>
                  Lot de {m.lot}, {m.colors.map((c) => c.colorLabel).join(' et ')}
                </span>
                <span className="text-sm opacity-80">
                  {m.epuise ? (
                    <strong>Épuisé</strong>
                  ) : (
                    <>
                      {euros(m.prix)}, soit {euros(m.prix / m.lot)} la paire
                    </>
                  )}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p>
          Tailles : <strong>{taillesDe(produit).join(' · ')}</strong>
        </p>
      </section>

      <section aria-labelledby="resistance" className="flex flex-col gap-3">
        <h2 id="resistance" className="text-xl font-semibold">
          Ça tient ?
        </h2>
        <SelonNiveau
          debutant={
            <ul className="flex flex-col gap-2">
              {produit.productBenefits.map((b) => (
                <li key={b.productBenefitLabel}>
                  <strong className="capitalize">{b.productBenefitLabel}</strong> : {b.productBenefitValue}
                </li>
              ))}
            </ul>
          }
          expert={<TableauCaracteristiques produit={produit} />}
        />
        {paragraphes(produit.labTests).map((p) => (
          <p key={p} className="text-sm opacity-90">
            {p}
          </p>
        ))}
      </section>

      <section aria-labelledby="entretien" className="flex flex-col gap-2">
        <h2 id="entretien" className="text-xl font-semibold">
          Entretien et durée de vie
        </h2>
        <ul className="list-inside list-disc">
          {produit.careInstructions.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p>Garantie : {produit.guarantee} an{produit.guarantee === '1' ? '' : 's'}.</p>
        {produit.models[0]?.composition && <p className="text-sm opacity-80">{produit.models[0].composition}</p>}
        {climat && (
          <p className="text-sm opacity-80">
            Impact climat : {climat.total.toLocaleString('fr-FR')} kg CO₂e par lot, de la fabrication à la fin de vie.
          </p>
        )}
      </section>
    </article>
  );
}
