import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { proxy } from './proxy';

type Options = {
  cookieOptions: object;
  cookies: { getAll: () => { name: string; value: string }[]; setAll: (l: unknown[], e: object) => void };
  global: { fetch: typeof fetch };
};
const getClaims = vi.fn();
const recu = vi.hoisted(() => ({ options: undefined as unknown, cookiesLus: [] as { name: string; value: string }[], claims: null as object | null }));
vi.mock('@supabase/ssr', () => ({
  createServerClient: (_url: string, _cle: string, options: Options) => {
    recu.options = options;
    return {
      auth: {
        getClaims: getClaims.mockImplementation(async () => {
          recu.cookiesLus = options.cookies.getAll();
          options.cookies.setAll([{ name: 'session', value: 'neuve', options: {} }], { 'cache-control': 'no-store' });
          return { data: recu.claims && { claims: recu.claims } };
        }),
      },
    };
  },
}));
afterEach(() => {
  recu.claims = null;
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function avecCles() {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://base.test');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'cle-de-test');
}

it('laisse passer sans rien faire tant que les clés Supabase manquent', async () => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  expect((await proxy(new NextRequest('http://localhost/'))).status).toBe(200);
  expect(getClaims).not.toHaveBeenCalled();
});

it('renvoie la session renouvelée au navigateur', async () => {
  avecCles();
  const reponse = await proxy(new NextRequest('http://localhost/', { headers: { cookie: 'session=ancienne' } }));
  expect(recu.cookiesLus).toEqual([{ name: 'session', value: 'ancienne' }]);
  expect(reponse.cookies.get('session')?.value).toBe('neuve');
  expect(reponse.headers.get('cache-control')).toBe('no-store');
});

it('pose des cookies de session illisibles par le JavaScript de la page, et en https seulement en production', async () => {
  avecCles();
  await proxy(new NextRequest('http://localhost/'));
  expect((recu.options as Options).cookieOptions).toEqual({ httpOnly: true, sameSite: 'lax', secure: false });

  vi.stubEnv('NODE_ENV', 'production');
  await proxy(new NextRequest('http://localhost/'));
  expect((recu.options as Options).cookieOptions).toEqual({ httpOnly: true, sameSite: 'lax', secure: true });
});

it('laisse passer la page quand Supabase ne répond pas, et le note dans les logs', async () => {
  avecCles();
  const journal = vi.spyOn(console, 'error').mockImplementation(() => {});
  getClaims.mockImplementationOnce(async () => {
    throw new DOMException('trop long', 'TimeoutError');
  });
  const reponse = await proxy(new NextRequest('http://localhost/'));
  expect(reponse.status).toBe(200);
  expect(journal).toHaveBeenCalledWith(expect.stringContaining('TimeoutError'));
});

it("n'attend pas Supabase sans fin : chaque appel part avec un délai", async () => {
  avecCles();
  const appel = vi.fn<typeof fetch>(async () => new Response('{}'));
  vi.stubGlobal('fetch', appel);
  await proxy(new NextRequest('http://localhost/'));
  await (recu.options as Options).global.fetch('http://base.test/auth/v1/user', { method: 'GET' });
  const [adresse, init] = appel.mock.calls[0];
  expect(adresse).toBe('http://base.test/auth/v1/user');
  expect(init?.method).toBe('GET');
  expect(init?.signal).toBeInstanceOf(AbortSignal);
});

it("répond 404 (page introuvable) pour une fiche de la boutique qui n'existe pas, avant l'affichage (#97)", async () => {
  const reponse = await proxy(new NextRequest('http://localhost/boutique/999'));
  expect(reponse.headers.get('x-middleware-rewrite')).toContain('/boutique-introuvable');
  expect(getClaims).not.toHaveBeenCalled();
});

it("répond 404, pas une erreur 500, pour une adresse de fiche mal encodée", async () => {
  const reponse = await proxy(new NextRequest('http://localhost/boutique/%E0%A4%A'));
  expect(reponse.headers.get('x-middleware-rewrite')).toContain('/boutique-introuvable');
});

it.each(['/salles/cuisine', '/inventions/inconnue', '/defis/inconnu'])('répond 404 pour la fiche inconnue %s, pas un faux 200', async (chemin) => {
  const reponse = await proxy(new NextRequest(`http://localhost${chemin}`));
  expect(reponse.headers.get('x-middleware-rewrite')).toMatch(/-introuvable$/);
  expect(getClaims).not.toHaveBeenCalled();
});

it.each(['/salles/sante', '/inventions/crispr-cas9', '/defis/greenskill'])('laisse passer la vraie fiche %s', async (chemin) => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  const reponse = await proxy(new NextRequest(`http://localhost${chemin}`));
  expect(reponse.headers.get('x-middleware-rewrite')).toBeNull();
});

it('laisse passer les vraies fiches de la boutique', async () => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  const reponse = await proxy(new NextRequest('http://localhost/boutique/342976'));
  expect(reponse.headers.get('x-middleware-rewrite')).toBeNull();
});

describe('jeux du casino réservés aux joueurs connectés (#134)', () => {
  it.each(['/casino/course', '/casino/bluff', '/casino/blackjack', '/casino/jackpot', '/casino/roulette'])(
    'sans compte, %s renvoie à la connexion puis au jeu',
    async (jeu) => {
      avecCles();
      const reponse = await proxy(new NextRequest(`http://localhost${jeu}`));
      expect(reponse.status).toBe(307);
      expect(reponse.headers.get('location')).toBe(`http://localhost/compte?suite=${jeu}`);
      expect(reponse.cookies.get('session')?.value).toBe('neuve');
    },
  );

  it('connecté, le joueur ouvre le jeu', async () => {
    avecCles();
    recu.claims = { sub: 'joueur-1' };
    expect((await proxy(new NextRequest('http://localhost/casino/course'))).status).toBe(200);
  });

  it.each(['/casino', '/casino/collection', '/casino/course/autre', '/boutique'])('sans compte, %s reste ouvert', async (chemin) => {
    avecCles();
    expect((await proxy(new NextRequest(`http://localhost${chemin}`))).status).toBe(200);
  });

  it("Supabase en panne : l'erreur renvoyée (pas levée) ne fait pas passer un joueur connecté pour un visiteur", async () => {
    avecCles();
    const journal = vi.spyOn(console, 'error').mockImplementation(() => {});
    getClaims.mockImplementationOnce(async () => ({ data: null, error: { name: 'AuthRetryableFetchError', message: 'fetch failed' } }));
    expect((await proxy(new NextRequest('http://localhost/casino/bluff'))).status).toBe(200);
    expect(journal).toHaveBeenCalledWith(expect.stringContaining('AuthRetryableFetchError'));
  });

  it('Supabase muet : la page du jeu prend le relais, pas de renvoi', async () => {
    avecCles();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    getClaims.mockImplementationOnce(async () => {
      throw new DOMException('trop long', 'TimeoutError');
    });
    expect((await proxy(new NextRequest('http://localhost/casino/bluff'))).status).toBe(200);
  });
});
