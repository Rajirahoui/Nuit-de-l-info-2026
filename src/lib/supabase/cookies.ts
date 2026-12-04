import type { CookieOptionsWithName } from '@supabase/ssr';

/**
 * Réglages des cookies de session, pour le proxy et pour le client du visiteur.
 * Aucun code du navigateur ne lit la session (tout passe par le serveur) : le cookie est donc interdit
 * au JavaScript de la page (`httpOnly`), ce qui le protège d'un script injecté. En production, il ne voyage qu'en https.
 */
export function optionsCookies(): CookieOptionsWithName {
  return { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' };
}
