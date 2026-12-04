'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { GRADES } from '../../../lib/cartes/grades';
import type { Grade } from '../../../lib/donnees/inventions';
import { nouvelleManche, repondre } from '../../../lib/jeux/bluff/actions';
import type { CarteBluff, Pari } from '../../../lib/jeux/bluff/bluff';

type Resultat = Awaited<ReturnType<typeof repondre>>;

/** On ne mise pas une Mythique : c'est le plafond, elle ne peut plus rien gagner. */
const GRADES_MISABLES = GRADES.filter((g) => g !== 'Mythique');

function phrase(r: Resultat): string {
  const verite = r.etaitVraie ? 'Cette invention est bien au musée.' : 'Bluff ! Cette invention n’existe pas.';
  return r.gagne ? `${verite} Gagné : une carte ${r.gain}.` : `${verite} Perdu : ta carte ${r.perte} reste sur la table.`;
}

export function Jeu({ premiereCarte, salles }: { premiereCarte: CarteBluff; salles: Record<string, string> }) {
  const [carte, setCarte] = useState(premiereCarte);
  const [mise, setMise] = useState<Grade>('Commune');
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [score, setScore] = useState({ justes: 0, manches: 0 });
  const [erreur, setErreur] = useState('');
  const [enAttente, demarrer] = useTransition();

  function parier(pari: Pari) {
    demarrer(async () => {
      try {
        const r = await repondre(carte.titre, { carte: mise, pari });
        setResultat(r);
        setScore((s) => ({ justes: s.justes + (r.gagne ? 1 : 0), manches: s.manches + 1 }));
        setErreur('');
      } catch {
        setErreur('Le croupier n’a pas compris la mise. Réessaie.');
      }
    });
  }

  function suivante() {
    demarrer(async () => {
      try {
        setCarte(await nouvelleManche());
        setResultat(null);
        setErreur('');
      } catch {
        setErreur('Le croupier cherche ses cartes. Réessaie dans un instant.');
      }
    });
  }

  return (
    <section className="flex w-full flex-col gap-4" aria-live="polite" aria-busy={enAttente}>
      <p className="text-sm">
        Score : <strong>{score.justes}</strong> / {score.manches}
      </p>

      <article className="rounded border p-4">
        <h2 className="text-xl font-medium">{carte.titre}</h2>
        <p className="text-sm opacity-70">
          {carte.annee} · {salles[carte.salle] ?? carte.salle}
        </p>
        <p className="mt-2">{carte.texte}</p>
      </article>

      {resultat ? (
        <>
          <p className="font-medium">{phrase(resultat)}</p>
          {resultat.invention && (
            <Link className="underline" href={`/inventions/${resultat.invention}`}>
              Voir sa fiche au musée
            </Link>
          )}
          <button type="button" onClick={suivante} disabled={enAttente} className="w-fit rounded border px-4 py-2 disabled:opacity-50">
            Carte suivante
          </button>
        </>
      ) : (
        <>
          <label className="flex items-center gap-2">
            Carte misée
            <select
              value={mise}
              onChange={(e) => setMise(e.target.value as Grade)}
              disabled={enAttente}
              className="rounded border px-2 py-1"
            >
              {GRADES_MISABLES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-3">
            <button type="button" onClick={() => parier('vrai')} disabled={enAttente} className="rounded border px-4 py-2 disabled:opacity-50">
              Vrai
            </button>
            <button type="button" onClick={() => parier('bluff')} disabled={enAttente} className="rounded border px-4 py-2 disabled:opacity-50">
              Bluff
            </button>
          </div>
        </>
      )}

      {erreur && <p role="alert">{erreur}</p>}
    </section>
  );
}
