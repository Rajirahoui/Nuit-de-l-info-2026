import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { chercher, listerSalles } from '../../../lib/donnees/inventions';
import { nouvelleManche } from '../../../lib/jeux/bluff/actions';
import { clientVisiteur, joueurConnecte } from '../../../lib/supabase/serveur';
import { cartesMisables, COLLECTION_INDISPONIBLE } from '../collection/cartes';
import { Jeu } from './jeu';
import { cartesTcg } from '../cartes-tcg';

export const metadata: Metadata = { title: 'Bluff : vrai ou faux futur' };

export default function BluffPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start gap-6 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Bluff : vrai ou faux futur</h1>
      <p className="text-sm opacity-80">
        Cette invention est-elle au musée, ou le croupier bluffe-t-il ? Mise une carte de ta collection : gagné, tu la
        gardes et tu en gagnes une du grade au-dessus ; perdu, tu la laisses sur la table. Aucun argent réel.
      </p>
      <Suspense fallback={<p>Le croupier prépare une carte…</p>}>
        <PremiereCarte />
      </Suspense>
    </main>
  );
}

// La carte est tirée à chaque requête : on attend la requête avant de lire le hasard,
// sinon Next figerait la carte au build (cacheComponents). La règle du jeu est dans lib/jeux/bluff.
// Le serveur garde la manche (carte et vérité) : l'écran ne reçoit que la carte et le jeton pour y répondre.
export async function PremiereCarte() {
  await connection();
  const salles = Object.fromEntries(listerSalles().map((s) => [s.id, s.nom]));
  // Seuls les titres partent au navigateur, pour nommer la carte gagnée (pas les textes : GreenSkill #30).
  const titres = Object.fromEntries(chercher({}).map((i) => [i.id, i.titre]));
  const manche = await nouvelleManche();
  if (!(await joueurConnecte())) return <Jeu premiereManche={manche} salles={salles} titres={titres} cartes={null} />;

  const { data } = await (await clientVisiteur()).from('collection').select('invention_id, quantite');
  if (!data) return <p role="alert">{COLLECTION_INDISPONIBLE}</p>;
  return <Jeu cartesTcg={cartesTcg()} premiereManche={manche} salles={salles} titres={titres} cartes={cartesMisables(data)} />;
}
