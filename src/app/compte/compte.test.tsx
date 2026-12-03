import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = { signUp: vi.fn(), signInWithPassword: vi.fn(), signOut: vi.fn(), getClaims: vi.fn() };
const lignes: Record<string, unknown> = { profils: { pseudo: 'Alice' }, coins: { solde: 140 } };
const from = (table: string) => ({ select: () => ({ single: async () => ({ data: lignes[table] }) }) });

vi.mock('@supabase/ssr', () => ({ createServerClient: () => ({ auth, from }) }));
vi.mock('next/headers', () => ({ cookies: async () => ({ getAll: () => [], set: () => {} }) }));
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirection ${url}`);
  },
}));

import { connecter, deconnecter, inscrire } from './actions';
import { Espace } from './espace';

const saisie = (champs: Record<string, string>) => {
  const f = new FormData();
  Object.entries({ email: ' adresse ', motDePasse: 'un-mot-de-passe', ...champs }).forEach(([k, v]) => f.set(k, v));
  return f;
};
const vide = { message: '' };

beforeEach(() => vi.resetAllMocks());

describe('inscription', () => {
  it('crée le compte avec son pseudo, puis ouvre la page compte', async () => {
    auth.signUp.mockResolvedValue({ data: { session: {} }, error: null });
    await expect(inscrire(vide, saisie({ pseudo: ' Alice ' }))).rejects.toThrow('redirection /compte');
    expect(auth.signUp).toHaveBeenCalledWith({ email: 'adresse', password: 'un-mot-de-passe', options: { data: { pseudo: 'Alice' } } });
  });

  it('refuse un pseudo trop court sans appeler Supabase', async () => {
    expect((await inscrire(vide, saisie({ pseudo: ' a ' }))).message).toContain('pseudo');
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it('demande de confirmer l’e-mail quand Supabase l’exige', async () => {
    auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    expect((await inscrire(vide, saisie({ pseudo: 'Alice' }))).message).toContain('lien reçu par e-mail');
  });

  it('explique une erreur connue, et reste clair sur une erreur inconnue', async () => {
    auth.signUp.mockResolvedValueOnce({ data: {}, error: { code: 'user_already_exists' } });
    expect((await inscrire(vide, saisie({ pseudo: 'Alice' }))).message).toContain('existe déjà');
    auth.signUp.mockResolvedValueOnce({ data: {}, error: { code: 'mystere' } });
    expect((await inscrire(vide, saisie({ pseudo: 'Alice' }))).message).toContain('Réessaie');
  });
});

describe('connexion', () => {
  it('ouvre la page compte', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    await expect(connecter(vide, saisie({}))).rejects.toThrow('redirection /compte');
  });

  it('signale un mauvais mot de passe', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { code: 'invalid_credentials' } });
    expect((await connecter(vide, saisie({}))).message).toBe('E-mail ou mot de passe incorrect.');
  });

  it('se déconnecte', async () => {
    await expect(deconnecter()).rejects.toThrow('redirection /compte');
    expect(auth.signOut).toHaveBeenCalled();
  });
});

describe('page compte', () => {
  it('propose de créer un compte ou de se connecter', async () => {
    auth.getClaims.mockResolvedValue({ data: null });
    const html = renderToStaticMarkup(await Espace());
    expect(html).toContain('Créer mon compte');
    expect(html).toContain('Me connecter');
  });

  it('affiche le pseudo, les coins et le lien vers la collection', async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: 'id' } } });
    const html = renderToStaticMarkup(await Espace());
    expect(html).toContain('Alice');
    expect(html).toContain('140 coins');
    expect(html).toContain('href="/casino/collection"');
  });
});
