'use server';

import { redirect } from 'next/navigation';
import { clientVisiteur } from '../../lib/supabase/serveur';

export type Etat = { message: string };

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-mail ou mot de passe incorrect.',
  user_already_exists: 'Un compte existe déjà avec cet e-mail. Connecte-toi.',
  email_exists: 'Un compte existe déjà avec cet e-mail. Connecte-toi.',
  email_address_invalid: 'Cette adresse e-mail n’est pas acceptée.',
  email_not_confirmed: 'Ouvre d’abord le lien reçu par e-mail.',
  weak_password: 'Choisis un mot de passe plus long ou plus varié.',
  over_request_rate_limit: 'Trop d’essais. Attends une minute.',
  over_email_send_rate_limit: 'Trop d’inscriptions en ce moment. Réessaie plus tard.',
};
const messageDe = (code?: string) => MESSAGES[code ?? ''] ?? 'Ça n’a pas marché. Réessaie dans un instant.';

const champ = (formulaire: FormData, nom: string) => String(formulaire.get(nom) ?? '');

export async function inscrire(_: Etat, formulaire: FormData): Promise<Etat> {
  const pseudo = champ(formulaire, 'pseudo').trim();
  if (pseudo.length < 2 || pseudo.length > 30) return { message: 'Ton pseudo doit faire entre 2 et 30 caractères.' };

  const supabase = await clientVisiteur();
  const { data, error } = await supabase.auth.signUp({
    email: champ(formulaire, 'email').trim(),
    password: champ(formulaire, 'motDePasse'),
    options: { data: { pseudo } },
  });
  if (error) return { message: messageDe(error.code) };
  if (!data.session) return { message: 'Compte créé. Ouvre le lien reçu par e-mail, puis connecte-toi.' };
  redirect('/compte');
}

export async function connecter(_: Etat, formulaire: FormData): Promise<Etat> {
  const supabase = await clientVisiteur();
  const { error } = await supabase.auth.signInWithPassword({
    email: champ(formulaire, 'email').trim(),
    password: champ(formulaire, 'motDePasse'),
  });
  if (error) return { message: messageDe(error.code) };
  redirect('/compte');
}

export async function deconnecter() {
  await (await clientVisiteur()).auth.signOut({ scope: 'local' });
  redirect('/compte');
}
