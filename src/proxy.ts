import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { produitInconnu } from './lib/boutique/produits';

/** Renouvelle la session du joueur avant l'affichage de la page. */
export async function proxy(requete: NextRequest) {
  // Fiche boutique inconnue (/boutique/999) : avec Cache Components, notFound() dans la page arrive après
  // l'envoi d'un statut 200. On réécrit donc ici vers une adresse sans page : vrai 404, page « introuvable » (#97).
  if (produitInconnu(requete.nextUrl.pathname)) return NextResponse.rewrite(new URL('/boutique-introuvable', requete.url));

  let reponse = NextResponse.next({ request: requete });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !cle) return reponse; // sans clés, le musée reste visitable

  const supabase = createServerClient(url, cle, {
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
  await supabase.auth.getClaims();
  return reponse;
}

export const config = {
  matcher: ['/((?!_next/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|avif|ico|mp3|json|txt)$).*)'],
};
