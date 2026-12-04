import Link from 'next/link';
import { intervalleSecondes } from '../../../lib/cartes/gratuite/gratuite';
import { CarteTCG } from '../../../components/carte-tcg';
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
      {/* Cartes TCG (#136) : cadre du grade, photo, puissance, numéro, reflet pour les Légendaires et Mythiques. */}
      <ul className="grid w-full grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-6 pt-2">
        {cartes.map((c) => (
          <li key={c.id}>
            <CarteTCG invention={c} quantite={c.quantite} />
          </li>
        ))}
      </ul>
    </>
  );
}
