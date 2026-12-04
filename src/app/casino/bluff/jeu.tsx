'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { CarteMisable } from '../../../lib/cartes/collection';
import { nouvelleManche, repondre, type MancheServie } from '../../../lib/jeux/bluff/actions';
import type { Pari } from '../../../lib/jeux/bluff/bluff';
import { jouer } from '../../../lib/sons/sons';
import type { ReponseCroupier } from '../../../lib/jeux/croupier/actions';
import { MESSAGES_REFUS } from '../../../lib/jeux/refus';
import { Bulle, ZoneCroupier } from '../croupier';
import { useFocusSurDemande } from '../focus';
import { demanderExplication } from './demander-explication';
import styles from './jeu.module.css';
import { ApercuCartes, type CartesTcg } from '../apercu-cartes';

type Resultat = Extract<Awaited<ReturnType<typeof repondre>>, { ok: true }>;

function phrase(r: Resultat, titre: (id: string) => string): string {
  const verite = r.etaitVraie ? 'Cette invention est bien au musée.' : 'Bluff ! Cette invention n’existe pas.';
  if (r.carteGagnee) return `${verite} Gagné : tu gardes ta carte et tu gagnes « ${titre(r.carteGagnee)} ».`;
  if (r.cartePerdue) return `${verite} Perdu : ta carte « ${titre(r.cartePerdue)} » reste sur la table.`;
  return `${verite} ${r.gagne ? 'Bien vu !' : 'Raté !'}`;
}

/** Jeu du bluff (#37) : la mise est une vraie carte de la collection, et le croupier explique (#95). */
export function Jeu({
  premiereManche,
  salles,
  titres,
  cartes: cartesDeLaPage,
  cartesTcg = {},
}: {
  /** La carte à juger et le jeton de sa manche : la vérité reste sur le serveur. */
  premiereManche: MancheServie;
  salles: Record<string, string>;
  titres: Record<string, string>;
  /** null : visiteur non connecté, il joue pour le score. */
  cartes: CarteMisable[] | null;
  /** Les cartes au design TCG, dessinées par la page. */
  cartesTcg?: CartesTcg;
}) {
  const router = useRouter();
  const [manche, setManche] = useState(premiereManche);
  const { carte, jeton } = manche;
  const [mise, setMise] = useState(cartesDeLaPage?.[0]?.id ?? '');
  const [resultat, setResultat] = useState<Resultat | null>(null);
  // Les explications arrivent à part, quand Claude a répondu : rangées par manche, une réponse en retard
  // ne s'affiche pas sur la carte suivante et n'efface pas la sienne.
  const [explications, setExplications] = useState<Record<string, ReponseCroupier>>({});
  const explication = explications[jeton];
  const [reflechit, setReflechit] = useState<string | null>(null);
  // Après une mise, l'action renvoie la collection à jour : elle remplace celle de la page tant que la page n'en envoie pas une autre.
  const [cartesAJour, setCartesAJour] = useState<{ pour: CarteMisable[] | null; cartes: CarteMisable[] } | null>(null);
  const cartes = cartesAJour?.pour === cartesDeLaPage ? cartesAJour.cartes : cartesDeLaPage;
  const [score, setScore] = useState({ justes: 0, manches: 0 });
  const [erreur, setErreur] = useState('');
  const [enAttente, demarrer] = useTransition();
  // « Vrai » et « Bluff » disparaissent avec la réponse, « Carte suivante » avec la nouvelle carte : le focus suit.
  const [resultatRef, focaliserResultat] = useFocusSurDemande<HTMLParagraphElement>();
  const [carteRef, focaliserCarte] = useFocusSurDemande<HTMLHeadingElement>();
  const titre = (id: string) => titres[id] ?? id;
  // La fiche de la carte jouée : montrée après la réponse seulement, et si l'invention existe (#94).
  const fiche = resultat?.etaitVraie && Object.keys(titres).find((id) => titres[id] === carte.titre);
  const peutMiser = cartes !== null && cartes.length > 0;
  // Après une défaite, la carte perdue peut avoir quitté la collection : on retombe sur la première qui reste.
  const miseValide = cartes?.some((c) => c.id === mise) ? mise : (cartes?.[0]?.id ?? '');

  /** Hors de la transition et sans action serveur : « Carte suivante » n'attend pas le croupier. */
  function expliquer(mancheJouee: string) {
    setReflechit(mancheJouee);
    demanderExplication(mancheJouee)
      .then((reponse) => reponse && setExplications((avant) => ({ ...avant, [mancheJouee]: reponse })))
      // La manche est jugée et la mise réglée : si le croupier se tait, ce n'est pas une mise ratée.
      .catch(() => undefined)
      .finally(() => setReflechit((enCours) => (enCours === mancheJouee ? null : enCours)));
  }

  function parier(pari: Pari) {
    demarrer(async () => {
      try {
        const r = await repondre(jeton, pari, peutMiser ? miseValide : undefined);
        if (!r.ok) {
          setErreur(MESSAGES_REFUS[r.code]);
          // Manche déjà jouée ou expirée (page restée ouverte) : le croupier distribue une autre carte.
          if (r.code === 'manche_terminee') setManche(await nouvelleManche());
          return;
        }
        focaliserResultat();
        setResultat(r);
        if (r.gagne) jouer('jeton');
        setScore((s) => ({ justes: s.justes + (r.gagne ? 1 : 0), manches: s.manches + 1 }));
        setErreur('');
        // La collection a changé : l'action la renvoie à jour. Si elle n'a pas pu la relire, la page se rafraîchit.
        if (r.cartes) setCartesAJour({ pour: cartesDeLaPage, cartes: r.cartes });
        else if (r.carteGagnee || r.cartePerdue) router.refresh();
        expliquer(jeton);
      } catch {
        setErreur('Le croupier n’a pas compris la mise. Réessaie.');
      }
    });
  }

  function suivante() {
    demarrer(async () => {
      try {
        const nouvelle = await nouvelleManche();
        focaliserCarte();
        setManche(nouvelle);
        setResultat(null);
        setErreur('');
      } catch {
        setErreur('Le croupier cherche ses cartes. Réessaie dans un instant.');
      }
    });
  }

  return (
    <section className="flex w-full flex-col gap-4" aria-busy={enAttente}>
      <p className="text-sm">
        Score : <strong>{score.justes}</strong> / {score.manches}
      </p>

      {/* Une nouvelle manche remonte la carte (clé) : elle se retourne. Le tampon est décoratif, le verdict est écrit dessous. */}
      <article
        key={jeton}
        className={`${styles.carte} relative overflow-hidden rounded-2xl border-4 border-[#C9A227] bg-[#FFF7E6] p-5 text-[#1A1030] shadow-[0_8px_0_rgba(0,0,0,0.35)]`}
      >
        <h2 ref={carteRef} tabIndex={-1} className="text-xl font-medium text-[#1A1030]! outline-none">
          {carte.titre}
        </h2>
        <p className="text-sm opacity-70">
          {carte.annee} · {salles[carte.salle] ?? carte.salle}
        </p>
        <p className="mt-2">{carte.texte}</p>
        {resultat && (
          <span
            aria-hidden="true"
            className={`${styles.tampon} absolute right-4 top-4 rounded-lg border-4 px-3 py-1 font-[family-name:var(--font-bungee)] text-2xl ${resultat.etaitVraie ? 'border-emerald-700 text-emerald-700' : 'border-[#D7263D] text-[#D7263D]'}`}
          >
            {resultat.etaitVraie ? 'Au musée' : 'Bluff !'}
          </span>
        )}
      </article>

      {resultat ? (
        <>
          <p ref={resultatRef} tabIndex={-1} className="font-medium outline-none">
            {phrase(resultat, titre)}
          </p>
          {fiche && (
            <Link className="w-fit underline" href={`/inventions/${fiche}`}>
              Voir sa fiche au musée
            </Link>
          )}
          {resultat.celebration && <p className="text-lg font-bold">{resultat.celebration}</p>}
          {resultat.carteGagnee && <ApercuCartes ids={[resultat.carteGagnee]} cartes={cartesTcg} libelle="Ta nouvelle carte" />}
          <ZoneCroupier reflechit={reflechit === jeton}>
            {explication && <Bulle reponse={explication} />}
          </ZoneCroupier>
          <button type="button" onClick={suivante} disabled={enAttente} className="w-fit rounded border px-4 py-2 disabled:opacity-50">
            Carte suivante
          </button>
        </>
      ) : (
        <>
          {cartes === null && (
            <p>
              <Link className="underline" href="/compte?suite=/casino/bluff">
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
              <select value={miseValide} onChange={(e) => setMise(e.target.value)} disabled={enAttente} className="min-w-0 flex-1 rounded border px-2 py-1">
                {cartes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titre} ({c.grade}, ×{c.quantite})
                  </option>
                ))}
              </select>
            </label>
          )}
          {peutMiser && <ApercuCartes ids={[miseValide]} cartes={cartesTcg} libelle="Ta carte misée" />}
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
