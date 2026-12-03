import Link from 'next/link';
import { clientVisiteur, joueurConnecte } from '../../lib/supabase/serveur';
import { connecter, deconnecter, inscrire } from './actions';
import { Formulaire } from './formulaire';

/** Les formulaires pour un visiteur, le profil pour un joueur connecté. */
export async function Espace() {
  if (!(await joueurConnecte())) {
    return (
      <>
        <h1 className="text-3xl font-semibold">Mon compte</h1>
        <p>Un compte garde ta collection de cartes et tes coins. Aucun argent réel n’est demandé.</p>
        <div className="flex w-full flex-col gap-12 sm:flex-row">
          <Formulaire titre="Créer un compte" bouton="Créer mon compte" nouveau action={inscrire} />
          <Formulaire titre="Se connecter" bouton="Me connecter" action={connecter} />
        </div>
      </>
    );
  }

  const supabase = await clientVisiteur();
  const [profil, coins] = await Promise.all([
    supabase.from('profils').select('pseudo').single(),
    supabase.from('coins').select('solde').single(),
  ]);
  return (
    <>
      <h1 className="text-3xl font-semibold">{profil.data?.pseudo ?? 'Mon compte'}</h1>
      <p>{coins.data ? `${coins.data.solde} coins` : 'Solde indisponible pour le moment.'}</p>
      <Link className="underline" href="/casino/collection">
        Voir ma collection
      </Link>
      <form action={deconnecter}>
        <button type="submit" className="rounded border border-current px-4 py-2">Me déconnecter</button>
      </form>
    </>
  );
}
