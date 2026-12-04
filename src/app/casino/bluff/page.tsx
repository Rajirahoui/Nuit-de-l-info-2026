import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { chercher, listerSalles } from '../../../lib/donnees/inventions';
import { nouvelleManche } from '../../../lib/jeux/bluff/actions';
import { clientVisiteur, joueurConnecte } from '../../../lib/supabase/serveur';
import { trierCartes } from '../collection/cartes';
import type { CarteMisable } from '../course/course';
import { Jeu } from './jeu';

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
export async function PremiereCarte() {
  await connection();
  const salles = Object.fromEntries(listerSalles().map((s) => [s.id, s.nom]));
  // Seuls les titres partent au navigateur, pour nommer la carte gagnée (pas les textes : GreenSkill #30).
  const titres = Object.fromEntries(chercher({}).map((i) => [i.id, i.titre]));
  const carte = await nouvelleManche();
  if (!(await joueurConnecte())) return <Jeu premiereCarte={carte} salles={salles} titres={titres} cartes={null} />;

  const { data } = await (await clientVisiteur()).from('collection').select('invention_id, quantite');
  // Une Mythique est le plafond : la miser ne peut rien rapporter.
  const cartes: CarteMisable[] = trierCartes(data ?? [])
    .filter((c) => c.grade !== 'Mythique')
    .map(({ id, titre, grade, quantite }) => ({ id, titre, grade, quantite }));
  return <Jeu premiereCarte={carte} salles={salles} titres={titres} cartes={cartes} />;
}
