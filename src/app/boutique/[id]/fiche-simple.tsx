// Gabarit « produit simple » : on achète par lots, on veut savoir si ça tient et comment l'entretenir.
import { lotsDe } from '../../../lib/boutique/disponibilite';
import { prixDe, type ProduitDecathlon } from '../../../lib/boutique/produits';
import { euros, garantie, note, paragraphes } from '../format';
import { SelonNiveau } from './contexte-niveau';
import { ChoixLot } from './disponibilite';
import { TableauCaracteristiques } from './fiche-technique';

export function FicheSimple({ produit }: { produit: ProduitDecathlon }) {
  const prix = prixDe(produit);
  const climat = produit.climateImpactKgCO2e;
  const lots = lotsDe(produit);
  // Un sac ou une tente se vendent à l'unité : on ne parle de lot que pour un vrai lot (#121).
  const parLots = lots.some((l) => l.paires > 1);
  const { notation, count } = produit.reviews;

  return (
    <article className="flex flex-col gap-8" data-gabarit="simple">
      <header className="flex flex-col gap-3">
        <p className="text-sm uppercase tracking-wide opacity-70">
          {produit.brandLabel} · {produit.natureLabel}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">{produit.webLabel}</h1>
        <p className="text-lg">{produit.catchline}</p>
        <p>
          {prix !== null && (
            <>
              À partir de <strong className="text-2xl">{euros(prix)}</strong> ·{' '}
            </>
          )}
          {count > 0 ? `${note(notation)} sur ${count.toLocaleString('fr-FR')} avis` : 'Pas encore d’avis'}
        </p>
      </header>

      <section aria-labelledby="lots" className="flex flex-col gap-3">
        <h2 id="lots" className="text-xl font-semibold">
          {parLots ? 'Choisir son lot' : 'Choisir son modèle'}
        </h2>
        <ChoixLot lots={lots} />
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
        <p>Garantie : {garantie(produit.guarantee)}</p>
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
