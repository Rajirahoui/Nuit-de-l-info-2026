import Link from 'next/link';
import { clientVisiteur, joueurConnecte } from '../../lib/supabase/serveur';
import { connecter, deconnecter, inscrire } from './actions';
import { Formulaire } from './formulaire';
import { suiteSure } from './suite';

export type Recherche = Record<string, string | string[] | undefined>;

/**
 * Les formulaires pour un visiteur, le profil pour un joueur connecté.
 * `recherche` : les paramètres de l'adresse ; `suite` y dit à quel jeu revenir après la connexion (#132).
 */
export async function Espace({ recherche }: { recherche?: Promise<Recherche> } = {}) {
  if (!(await joueurConnecte())) {
    const suite = suiteSure((await recherche)?.suite);
    return (
      <>
        <div className="flex flex-col gap-3">
          <p className="surtitre">Casino des inventions</p>
          <h1 className="titre-page">Mon compte</h1>
          <p className="chapeau">Un compte garde ta collection de cartes et tes coins. Aucun argent réel n’est demandé.</p>
        </div>
        <div className="flex w-full flex-col gap-5 md:flex-row md:items-start">
          <Formulaire titre="Créer un compte" bouton="Créer mon compte" nouveau suite={suite} action={inscrire} />
          <Formulaire titre="Se connecter" bouton="Me connecter" suite={suite} action={connecter} />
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
      <div className="flex flex-col gap-3">
        <p className="surtitre">Casino des inventions</p>
        <h1 className="titre-page">{profil.data?.pseudo ?? 'Mon compte'}</h1>
      </div>
      <div className="carte w-full max-w-xl gap-5">
        <p className="text-lg font-semibold">{coins.data ? `${coins.data.solde} coins` : 'Solde indisponible pour le moment.'}</p>
        <div className="flex flex-wrap gap-3">
          <Link className="bouton bouton-nuit" href="/casino/collection">
            Voir ma collection
          </Link>
          <Link className="bouton bouton-clair" href="/casino">
            Retour au casino
          </Link>
          <form action={deconnecter}>
            <button type="submit" className="bouton bouton-clair">
              Me déconnecter
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
