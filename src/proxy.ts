import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { estJeuReserve } from './app/compte/suite';
import { rubriqueDeFicheInconnue } from './lib/donnees/fiches';
import { optionsCookies } from './lib/supabase/cookies';

/** Supabase lent ou en panne : on n'attend pas plus, le musée reste visitable sans session renouvelée. */
const DELAI_SUPABASE_MS = 4_000;

/** Renouvelle la session du joueur avant l'affichage de la page. */
export async function proxy(requete: NextRequest) {
  // Fiche inconnue (/boutique/999, /salles/cuisine, /inventions/x, /defis/x) : avec Cache Components, notFound()
  // dans la page arrive après l'envoi d'un statut 200. On réécrit donc ici vers une adresse sans page :
  // vrai 404, page « introuvable » (#97).
  const rubrique = rubriqueDeFicheInconnue(requete.nextUrl.pathname);
  if (rubrique) return NextResponse.rewrite(new URL(`/${rubrique}-introuvable`, requete.url));

  let reponse = NextResponse.next({ request: requete });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !cle) return reponse; // sans clés, le musée reste visitable

  const supabase = createServerClient(url, cle, {
    cookieOptions: optionsCookies(),
    global: { fetch: (entree, init) => fetch(entree, { ...init, signal: AbortSignal.timeout(DELAI_SUPABASE_MS) }) },
    cookies: {
      getAll: () => requete.cookies.getAll(),
      setAll(liste, entetes) {
        liste.forEach(({ name, value }) => requete.cookies.set(name, value));
        reponse = NextResponse.next({ request: requete });
        liste.forEach(({ name, value, options }) => reponse.cookies.set(name, value, options));
        Object.entries(entetes).forEach(([nom, valeur]) => reponse.headers.set(nom, valeur));
      },
    },
  });
  let connecte: boolean;
  try {
    // getClaims ne lève pas sur une panne réseau ou un délai dépassé : il renvoie l'erreur. Sans session, `error` est nul.
    const { data, error } = await supabase.auth.getClaims();
    if (error) throw error;
    connecte = Boolean(data?.claims);
  } catch (erreur) {
    console.error(`[proxy] session non renouvelée : ${(erreur as Error)?.name}`);
    return reponse; // Supabase muet : on ne sait pas, la page du jeu dit elle-même qu'il faut un compte
  }

  // Jeu du casino sans compte : on n'ouvre pas la table, on part à la connexion, et on revient au jeu ensuite (#134).
  const chemin = requete.nextUrl.pathname;
  if (connecte || !estJeuReserve(chemin)) return reponse;
  const redirection = NextResponse.redirect(new URL(`/compte?suite=${chemin}`, requete.url));
  reponse.cookies.getAll().forEach((cookie) => redirection.cookies.set(cookie));
  return redirection;
}

export const config = {
  // Exclusions ancrées sur les vrais fichiers statiques : « /boutique/x.json » passe par le proxy et reçoit son 404.
  matcher: ['/((?!_next/|musee3d/|favicon\\.ico$).*)'],
};
