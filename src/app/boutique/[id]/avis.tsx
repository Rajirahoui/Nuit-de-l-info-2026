// Boutique niveau 4 (#32, #100) : les avis triés par l'IA pour le niveau choisi, du plus utile au moins utile, avec un résumé.
import { connection } from 'next/server';
import { avisTries } from '../../../lib/ia/boutique/actions';
import type { Avis, Source } from '../../../lib/ia/boutique/boutique';
import { SelonNiveau } from './contexte-niveau';

/** Cinq étoiles, pleines pour la note : une note hors de 0 à 5, ou à virgule, est ramenée à l'entier le plus proche. */
function etoiles(note: number): string {
  const pleines = Math.min(5, Math.max(0, Math.round(note)));
  return '★'.repeat(pleines) + '☆'.repeat(5 - pleines);
}

const TRI_DE_REPLI = {
  debutant: 'Les mieux notés d’abord (IA indisponible).',
  confirme: 'Triés du plus détaillé au moins détaillé (IA indisponible).',
};

function ListeAvis({ avis, resume, source, repli }: { avis: Avis[]; resume: string; source: Source; repli: string }) {
  return (
    <>
      <p className="text-sm opacity-80">
        Avis d&apos;exemple rédigés par l&apos;équipe pour la démo : la fiche Decathlon ne fournit que la note moyenne.{' '}
        {source === 'ia' ? 'Triés par l’IA, du plus utile au moins utile pour votre niveau.' : repli}
      </p>
      <p className="rounded border p-3">{resume}</p>
      <ol className="flex flex-col gap-2">
        {avis.map((a) => (
          <li key={a.texte} className="rounded border p-3">
            <p>
              <span aria-hidden="true">{etoiles(a.note)}</span>
              <span className="sr-only">{a.note} sur 5</span>
            </p>
            <p>{a.texte}</p>
          </li>
        ))}
      </ol>
    </>
  );
}

/** Lu à chaque requête (dans un Suspense) : le tri IA ne se fige pas au build. Un tri par niveau, mémorisé. */
export async function AvisTries({ id }: { id: string }) {
  await connection();
  const [debutant, confirme] = await Promise.all([avisTries(id, 'debutant'), avisTries(id, 'confirme')]);
  if (debutant.avis.length === 0) return null;

  return (
    <section aria-labelledby="avis" className="flex flex-col gap-3">
      <h2 id="avis" className="text-xl font-semibold">
        Avis
      </h2>
      <SelonNiveau
        debutant={<ListeAvis {...debutant} repli={TRI_DE_REPLI.debutant} />}
        expert={<ListeAvis {...confirme} repli={TRI_DE_REPLI.confirme} />}
      />
    </section>
  );
}
