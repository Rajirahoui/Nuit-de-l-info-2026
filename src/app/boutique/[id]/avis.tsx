// Boutique niveau 4 (#32) : les avis triés par l'IA, du plus utile au moins utile, avec un résumé.
import { connection } from 'next/server';
import { avisTries } from '../../../lib/ia/boutique/actions';

function etoiles(note: number): string {
  return '★'.repeat(note) + '☆'.repeat(5 - note);
}

/** Lu à chaque requête (dans un Suspense) : le tri IA ne se fige pas au build. */
export async function AvisTries({ id }: { id: string }) {
  await connection();
  const { avis, resume, source } = await avisTries(id);
  if (avis.length === 0) return null;

  return (
    <section aria-labelledby="avis" className="flex flex-col gap-3">
      <h2 id="avis" className="text-xl font-semibold">
        Avis
      </h2>
      <p className="text-sm opacity-80">
        Avis d&apos;exemple rédigés par l&apos;équipe pour la démo : la fiche Decathlon ne fournit que la note moyenne.{' '}
        {source === 'ia'
          ? 'Triés par l’IA, du plus utile au moins utile pour choisir.'
          : 'Triés du plus détaillé au moins détaillé (IA indisponible).'}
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
    </section>
  );
}
