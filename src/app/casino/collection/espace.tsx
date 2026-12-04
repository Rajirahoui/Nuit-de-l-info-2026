import Link from 'next/link';
import { intervalleSecondes } from '../../../lib/cartes/gratuite/gratuite';
import { BORDURE, PASTILLE } from '../../../lib/cartes/grades';
import { clientVisiteur, joueurConnecte } from '../../../lib/supabase/serveur';
import { attente, COLLECTION_INDISPONIBLE, trierCartes } from './cartes';
import { Tirage } from './tirage';

export async function Espace() {
  if (!(await joueurConnecte())) {
    return (
      <p className="flex flex-wrap items-center gap-3">
        <Link className="bouton bouton-nuit" href="/compte?suite=/casino/collection">
          Crée un compte ou connecte-toi
        </Link>
        <span>pour commencer ta collection.</span>
      </p>
    );
  }

  const supabase = await clientVisiteur();
  const [collection, coins] = await Promise.all([
    supabase.from('collection').select('invention_id, quantite'),
    supabase.from('coins').select('solde, dernier_tirage_gratuit').single(),
  ]);
  if (!collection.data || !coins.data) {
    return <p role="alert">{COLLECTION_INDISPONIBLE}</p>;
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
      <ul className="grid w-full gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cartes.map((c) => (
          <li key={c.id}>
            {/* Carte blanche de la boutique, liseré et pastille aux couleurs du grade (#134). */}
            <Link className={`carte carte-lien border-2 ${BORDURE[c.grade]}`} href={`/inventions/${c.id}`}>
              <p className="flex items-center gap-2 text-sm">
                <span className={`puce ${PASTILLE[c.grade]}`}>{c.grade}</span>
                <span className="text-muted">{c.annee}</span>
              </p>
              <h2 className="text-lg font-semibold">{c.titre}</h2>
              {c.quantite > 1 && <p className="mt-auto text-sm">{c.quantite} exemplaires</p>}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
