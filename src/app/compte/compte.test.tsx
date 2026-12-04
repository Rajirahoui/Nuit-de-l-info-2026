import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const auth = { signUp: vi.fn(), signInWithPassword: vi.fn(), signOut: vi.fn(), getClaims: vi.fn() };
const lignes: Record<string, unknown> = { profils: { pseudo: 'Alice' }, coins: { solde: 140 } };
const from = (table: string) => ({ select: () => ({ single: async () => ({ data: lignes[table] }) }) });

// Chaque test est un visiteur différent (une adresse à lui) : la limite d'essais de l'un ne touche pas les autres,
// quel que soit l'ordre des tests.
const visiteur = vi.hoisted(() => ({ numero: 0, adresse: '' }));

vi.mock('@supabase/ssr', () => ({ createServerClient: () => ({ auth, from }) }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ getAll: () => [], set: () => {} }),
  headers: async () => new Headers({ 'x-forwarded-for': visiteur.adresse }),
}));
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

beforeEach(() => {
  vi.resetAllMocks();
  visiteur.numero += 1;
  visiteur.adresse = `203.0.113.${visiteur.numero}`;
});
afterEach(() => vi.restoreAllMocks());

describe('inscription', () => {
  it('refuse un mot de passe de moins de 8 caractères sans appeler Supabase, même envoyé sans passer par le formulaire', async () => {
    expect((await inscrire(vide, saisie({ pseudo: 'Alice', motDePasse: '7 lettr' }))).message).toBe('Choisis un mot de passe plus long ou plus varié.');
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it('accepte un mot de passe de 8 caractères tout juste', async () => {
    auth.signUp.mockResolvedValue({ data: { session: {} }, error: null });
    await expect(inscrire(vide, saisie({ pseudo: 'Alice', motDePasse: '8 lettre' }))).rejects.toThrow('redirection /compte');
  });

  it('traite un fichier envoyé à la place du pseudo comme un champ vide', async () => {
    const formulaire = saisie({});
    formulaire.set('pseudo', new File(['x'], 'pseudo.txt'));
    expect((await inscrire(vide, formulaire)).message).toMatch(/pseudo/i);
    expect(auth.signUp).not.toHaveBeenCalled();
  });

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

describe('retour au jeu après la connexion', () => {
  it.each(['/casino/course', '/casino/bluff', '/casino/blackjack', '/casino/jackpot', '/casino/roulette', '/casino', '/casino/collection'])('connecté, revient à %s', async (suite) => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    await expect(connecter(vide, saisie({ suite }))).rejects.toThrow(`redirection ${suite}`);
  });

  it('inscrit avec une session, revient au jeu', async () => {
    auth.signUp.mockResolvedValue({ data: { session: {} }, error: null });
    await expect(inscrire(vide, saisie({ pseudo: 'Alice', suite: '/casino/bluff' }))).rejects.toThrow('redirection /casino/bluff');
  });

  it.each(['https://exemple.org', '//exemple.org', '/\\exemple.org', '/casino/course/../../ailleurs', '/casino/', '/casino/inconnu', ' /casino/course', ''])(
    'ne suit jamais une adresse hors de la liste (%j) : retombe sur /compte',
    async (suite) => {
      auth.signInWithPassword.mockResolvedValue({ error: null });
      auth.signUp.mockResolvedValue({ data: { session: {} }, error: null });
      await expect(connecter(vide, saisie({ suite }))).rejects.toThrow(/^redirection \/compte$/);
      await expect(inscrire(vide, saisie({ pseudo: 'Alice', suite }))).rejects.toThrow(/^redirection \/compte$/);
    },
  );

  it('retombe sur /compte quand la suite est un fichier', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    const formulaire = saisie({});
    formulaire.set('suite', new File(['/casino/course'], 'suite.txt'));
    await expect(connecter(vide, formulaire)).rejects.toThrow(/^redirection \/compte$/);
  });
});

describe('limite d’essais par visiteur', () => {
  const ESSAIS_MAX = 60;

  it('arrête un visiteur qui enchaîne les connexions, sans plus appeler Supabase, et lui dit combien attendre', async () => {
    // L'heure du serveur est figée, puis avancée par le test : rien ne dépend du temps réellement écoulé.
    const depart = Date.UTC(2026, 11, 4, 3, 0, 0);
    const horloge = vi.spyOn(Date, 'now').mockReturnValue(depart);
    auth.signInWithPassword.mockResolvedValue({ error: { code: 'invalid_credentials' } });
    for (let essai = 0; essai < ESSAIS_MAX; essai++) {
      expect((await connecter(vide, saisie({}))).message).toBe('E-mail ou mot de passe incorrect.');
    }

    expect((await connecter(vide, saisie({}))).message).toBe('Trop d’essais. Réessaie dans 5 minutes.');
    horloge.mockReturnValue(depart + 4 * 60_000 + 30_000);
    expect((await connecter(vide, saisie({}))).message).toBe('Trop d’essais. Réessaie dans 1 minute.');
    expect(auth.signInWithPassword).toHaveBeenCalledTimes(ESSAIS_MAX);

    horloge.mockReturnValue(depart + 5 * 60_000);
    expect((await connecter(vide, saisie({}))).message).toBe('E-mail ou mot de passe incorrect.');
  });

  it('compte ensemble les connexions et les inscriptions du même visiteur', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { code: 'invalid_credentials' } });
    for (let essai = 0; essai < ESSAIS_MAX; essai++) await connecter(vide, saisie({}));

    expect((await inscrire(vide, saisie({ pseudo: 'Alice' }))).message).toContain('Trop d’essais');
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it('ne bloque pas les autres visiteurs', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { code: 'invalid_credentials' } });
    for (let essai = 0; essai <= ESSAIS_MAX; essai++) await connecter(vide, saisie({}));

    visiteur.adresse = '198.51.100.77';
    expect((await connecter(vide, saisie({}))).message).toBe('E-mail ou mot de passe incorrect.');
  });

  it('ne compte pas un formulaire refusé avant l’appel à Supabase (pseudo ou mot de passe trop court)', async () => {
    for (let essai = 0; essai < ESSAIS_MAX + 5; essai++) await inscrire(vide, saisie({ pseudo: 'a' }));

    auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    expect((await inscrire(vide, saisie({ pseudo: 'Alice' }))).message).toContain('lien reçu par e-mail');
  });
});

describe('page compte', () => {
  it('propose de créer un compte ou de se connecter', async () => {
    auth.getClaims.mockResolvedValue({ data: null });
    const html = renderToStaticMarkup(await Espace());
    expect(html).toContain('Créer mon compte');
    expect(html).toContain('Me connecter');
  });

  it('garde dans les deux formulaires la page de jeu d’où vient le visiteur', async () => {
    auth.getClaims.mockResolvedValue({ data: null });
    const html = renderToStaticMarkup(await Espace({ recherche: Promise.resolve({ suite: '/casino/bluff' }) }));
    expect(html.match(/<input type="hidden" name="suite" value="\/casino\/bluff"\/>/g)).toHaveLength(2);
  });

  it('ne reprend pas une suite hors de la liste, ni une suite en double', async () => {
    auth.getClaims.mockResolvedValue({ data: null });
    for (const suite of ['//exemple.org', ['/casino/bluff', '/casino/course'], undefined]) {
      const html = renderToStaticMarkup(await Espace({ recherche: Promise.resolve({ suite }) }));
      expect(html).not.toContain('name="suite"');
    }
  });

  it('affiche le pseudo, les coins, le lien vers la collection et le retour au casino', async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: 'id' } } });
    const html = renderToStaticMarkup(await Espace());
    expect(html).toContain('Alice');
    expect(html).toContain('140 coins');
    expect(html).toContain('href="/casino/collection"');
    expect(html).toMatch(/<a class="bouton bouton-clair" href="\/casino">Retour au casino<\/a>/);
  });
});
