import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { io } from 'next/cache';
import { cookies } from 'next/headers';
import { optionsCookies } from './cookies';

/** Client du visiteur : la RLS s'applique, il ne voit que ses données. */
export async function clientVisiteur() {
  const magasin = await cookies();
  await io(); // Supabase lit l'heure : jamais pendant un prérendu
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookieOptions: optionsCookies(),
    cookies: {
      getAll: () => magasin.getAll(),
      setAll(liste) {
        try {
          liste.forEach(({ name, value, options }) => magasin.set(name, value, options));
        } catch {
          // Pendant l'affichage d'une page, les cookies sont en lecture seule : le proxy les renouvelle.
        }
      },
    },
  });
}

/** Client du serveur : il contourne la RLS. À utiliser pour les cartes et les coins, après `joueurConnecte`. */
export function clientServeur() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** L'identifiant du joueur connecté, vérifié, ou null. */
export async function joueurConnecte(): Promise<string | null> {
  const { data } = await (await clientVisiteur()).auth.getClaims();
  return data?.claims.sub ?? null;
}
