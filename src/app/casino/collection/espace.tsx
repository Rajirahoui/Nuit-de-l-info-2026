import Link from 'next/link';
import { intervalleSecondes } from '../../../lib/cartes/gratuite/gratuite';
import { BORDURE } from '../../../lib/cartes/grades';
import { clientVisiteur, joueurConnecte } from '../../../lib/supabase/serveur';
import { attente, trierCartes } from './cartes';
import { Tirage } from './tirage';

export async function Espace() {
  if (!(await joueurConnecte())) {
    return (
      <p>
        <Link className="underline" href="/compte">
          Crée un compte ou connecte-toi
        </Link>{' '}
        pour commencer ta collection.
      </p>
    );
  }

  const supabase = await clientVisiteur();
  const [collection, coins] = await Promise.all([
    supabase.from('collection').select('invention_id, quantite'),
    supabase.from('coins').select('solde, dernier_tirage_gratuit').single(),
  ]);
  if (!collection.data || !coins.data) {
    return <p role="alert">Ta collection est indisponible pour le moment. Réessaie dans un instant.</p>;
  }

  const cartes = trierCartes(collection.data);
  const dernierTirage: string | null = coins.data.dernier_tirage_gratuit;
  return (
    <>
      <p className="text-lg">
        <strong>{coins.data.solde}</strong> coins · <strong>{cartes.length}</strong> {cartes.length > 1 ? 'cartes différentes' : 'carte'}
      </p>
      <Tirage secondes={attente(dernierTirage, intervalleSecondes(process.env.INTERVALLE_CARTE_GRATUITE))} dernierTirage={dernierTirage} />
      {cartes.length === 0 && <p>Ta collection est vide. Tire ta première carte, elle est gratuite.</p>}
      <ul className="grid w-full gap-4 sm:grid-cols-2 md:grid-cols-3">
        {cartes.map((c) => (
          <li key={c.id} className={`rounded border-2 p-4 ${BORDURE[c.grade]}`}>
            <p className="text-sm">
              {c.grade} · {c.annee}
            </p>
            <h2 className="font-semibold">
              <Link className="underline" href={`/inventions/${c.id}`}>
                {c.titre}
              </Link>
            </h2>
            {c.quantite > 1 && <p className="text-sm">{c.quantite} exemplaires</p>}
          </li>
        ))}
      </ul>
    </>
  );
}
