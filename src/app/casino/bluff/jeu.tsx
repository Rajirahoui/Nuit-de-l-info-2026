'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { messageCarte } from '../../../lib/cartes/celebration';
import { expliquer, nouvelleManche, repondre } from '../../../lib/jeux/bluff/actions';
import { jouer } from '../../../lib/sons/sons';
import type { CarteBluff, Pari } from '../../../lib/jeux/bluff/bluff';
import type { ReponseCroupier } from '../../../lib/jeux/croupier/actions';
import type { CarteMisable } from '../course/course';

type Resultat = Awaited<ReturnType<typeof repondre>>;

const ERREURS: Record<string, string> = {
  carte_absente: 'Tu n’as plus cette carte : choisis-en une autre.',
  non_connecte: 'Connecte-toi pour miser une carte.',
};

/** Jeu du bluff (#37) : la mise est une vraie carte de la collection, et le croupier explique (#95). */
export function Jeu({
  premiereCarte,
  salles,
  titres,
  cartes,
}: {
  premiereCarte: CarteBluff;
  salles: Record<string, string>;
  titres: Record<string, string>;
  /** null : visiteur non connecté, il joue pour le score. */
  cartes: CarteMisable[] | null;
}) {
  const router = useRouter();
  const [carte, setCarte] = useState(premiereCarte);
  const [mise, setMise] = useState(cartes?.[0]?.id ?? '');
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [explication, setExplication] = useState<ReponseCroupier | null>(null);
  const [score, setScore] = useState({ justes: 0, manches: 0 });
  const [erreur, setErreur] = useState('');
  const [enAttente, demarrer] = useTransition();
  const titre = (id: string | null) => (id ? (titres[id] ?? id) : '');
  // La fiche de la carte jouée : montrée après la réponse seulement, et si l'invention existe (#94).
  const fiche = resultat?.etaitVraie && Object.keys(titres).find((id) => titres[id] === carte.titre);
  const peutMiser = cartes !== null && cartes.length > 0;
  // Après une défaite, la carte perdue peut avoir quitté la collection : on retombe sur la première qui reste.
  const miseValide = cartes?.some((c) => c.id === mise) ? mise : (cartes?.[0]?.id ?? '');

  function parier(pari: Pari) {
    demarrer(async () => {
      try {
        const r = await repondre(carte.titre, pari, peutMiser ? miseValide : undefined);
        setResultat(r);
        if (r.gagne) jouer('jeton');
        setScore((s) => ({ justes: s.justes + (r.gagne ? 1 : 0), manches: s.manches + 1 }));
        setErreur('');
        if (r.carteGagnee || r.cartePerdue) router.refresh(); // la collection a changé
        setExplication(await expliquer(carte));
      } catch (e) {
        setErreur(ERREURS[e instanceof Error ? e.message : ''] ?? 'Le croupier n’a pas compris la mise. Réessaie.');
      }
    });
  }

  function suivante() {
    demarrer(async () => {
      try {
        setCarte(await nouvelleManche());
        setResultat(null);
        setExplication(null);
        setErreur('');
      } catch {
        setErreur('Le croupier cherche ses cartes. Réessaie dans un instant.');
      }
    });
  }

  function phrase(r: Resultat): string {
    const verite = r.etaitVraie ? 'Cette invention est bien au musée.' : 'Bluff ! Cette invention n’existe pas.';
    if (r.carteGagnee) return `${verite} Gagné : tu gardes ta carte et tu gagnes « ${titre(r.carteGagnee)} ».`;
    if (r.cartePerdue) return `${verite} Perdu : ta carte « ${titre(r.cartePerdue)} » reste sur la table.`;
    return `${verite} ${r.gagne ? 'Bien vu !' : 'Raté !'}`;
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
          {fiche && (
            <Link className="w-fit underline" href={`/inventions/${fiche}`}>
              Voir sa fiche au musée
            </Link>
          )}
          {resultat.carteGagnee && messageCarte(resultat.carteGagnee) && (
            <p className="text-lg font-bold">{messageCarte(resultat.carteGagnee)}</p>
          )}
          {explication && (
            <p className="rounded border-l-4 border-amber-500 bg-amber-500/10 p-3">
              <span className="font-medium">Le croupier : </span>
              {explication.texte}
            </p>
          )}
          <button type="button" onClick={suivante} disabled={enAttente} className="w-fit rounded border px-4 py-2 disabled:opacity-50">
            Carte suivante
          </button>
        </>
      ) : (
        <>
          {cartes === null && (
            <p>
              <Link className="underline" href="/compte">
                Connecte-toi
              </Link>{' '}
              pour miser une carte de ta collection. Sans compte, tu joues pour le score.
            </p>
          )}
          {cartes !== null && cartes.length === 0 && (
            <p>
              Il te faut une carte à miser.{' '}
              <Link className="underline" href="/casino/collection">
                Tire ta carte gratuite
              </Link>
              , ou joue pour le score.
            </p>
          )}
          {peutMiser && (
            <label className="flex items-center gap-2">
              Carte misée
              <select value={miseValide} onChange={(e) => setMise(e.target.value)} disabled={enAttente} className="rounded border px-2 py-1">
                {cartes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titre} ({c.grade}, ×{c.quantite})
                  </option>
                ))}
              </select>
            </label>
          )}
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
