'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { creerLimiteur, identifierVisiteur } from '../../lib/ia/quota';
import { clientVisiteur } from '../../lib/supabase/serveur';
import { suiteSure } from './suite';

export type Etat = { message: string };

/** Le formulaire l'annonce (« 8 caractères minimum ») : le serveur le vérifie aussi, un envoi direct ne passe pas outre. */
const MOT_DE_PASSE_MIN = 8;

/**
 * Essais de connexion et d'inscription par visiteur. Tous les appels à Supabase partent du serveur, donc de la même
 * adresse : sans cette limite, un seul visiteur qui insiste épuiserait le quota d'authentification de tout le monde.
 * Large exprès : derrière une même box ou le Wi-Fi d'une école, plusieurs joueurs partagent la même adresse.
 */
// 60 : la salle de démo (jury, équipe, visiteurs) sort par la même adresse ; assez bas pour freiner un script.
const ESSAIS = { max: 60, fenetreMs: 5 * 60_000 };
const limiteur = creerLimiteur({ ...ESSAIS, maintenant: () => Date.now() });

/** La phrase à montrer si ce visiteur a trop essayé, sinon undefined (et l'essai est compté). */
async function tropDEssais(): Promise<string | undefined> {
  const decision = limiteur.autoriser(identifierVisiteur(await headers()));
  if (decision.ok) return undefined;
  const minutes = Math.ceil(decision.reessayerDansMs / 60_000);
  return `Trop d’essais. Réessaie dans ${minutes} ${minutes > 1 ? 'minutes' : 'minute'}.`;
}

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

/** Le texte d'un champ. Un fichier envoyé à la place d'un texte compte comme un champ vide (pas « [object File] »). */
function champ(formulaire: FormData, nom: string): string {
  const valeur = formulaire.get(nom);
  return typeof valeur === 'string' ? valeur : '';
}

/** Après la connexion : le jeu d'où vient le joueur s'il est dans la liste fixe des suites, sinon son compte. */
const apresConnexion = (formulaire: FormData) => suiteSure(champ(formulaire, 'suite')) ?? '/compte';

export async function inscrire(_: Etat, formulaire: FormData): Promise<Etat> {
  const pseudo = champ(formulaire, 'pseudo').trim();
  if (pseudo.length < 2 || pseudo.length > 30) return { message: 'Ton pseudo doit faire entre 2 et 30 caractères.' };
  const motDePasse = champ(formulaire, 'motDePasse');
  if (motDePasse.length < MOT_DE_PASSE_MIN) return { message: MESSAGES.weak_password };
  const attente = await tropDEssais();
  if (attente) return { message: attente };

  const supabase = await clientVisiteur();
  const { data, error } = await supabase.auth.signUp({
    email: champ(formulaire, 'email').trim(),
    password: motDePasse,
    options: { data: { pseudo } },
  });
  if (error) return { message: messageDe(error.code) };
  if (!data.session) return { message: 'Compte créé. Ouvre le lien reçu par e-mail, puis connecte-toi.' };
  redirect(apresConnexion(formulaire));
}

export async function connecter(_: Etat, formulaire: FormData): Promise<Etat> {
  const attente = await tropDEssais();
  if (attente) return { message: attente };

  const supabase = await clientVisiteur();
  const { error } = await supabase.auth.signInWithPassword({
    email: champ(formulaire, 'email').trim(),
    password: champ(formulaire, 'motDePasse'),
  });
  if (error) return { message: messageDe(error.code) };
  redirect(apresConnexion(formulaire));
}

export async function deconnecter() {
  await (await clientVisiteur()).auth.signOut({ scope: 'local' });
  redirect('/compte');
}
