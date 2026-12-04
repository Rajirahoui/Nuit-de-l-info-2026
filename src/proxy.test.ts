import { NextRequest } from 'next/server';
import { afterEach, expect, it, vi } from 'vitest';
import { proxy } from './proxy';

const getClaims = vi.fn();
vi.mock('@supabase/ssr', () => ({
  createServerClient: (_url: string, _cle: string, { cookies }: { cookies: { setAll: (l: unknown[], e: object) => void } }) => ({
    auth: { getClaims: getClaims.mockImplementation(async () => cookies.setAll([{ name: 'session', value: 'neuve', options: {} }], { 'cache-control': 'no-store' })) },
  }),
}));
afterEach(() => vi.unstubAllEnvs());

it('laisse passer sans rien faire tant que les clés Supabase manquent', async () => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  expect((await proxy(new NextRequest('http://localhost/'))).status).toBe(200);
  expect(getClaims).not.toHaveBeenCalled();
});

it('renvoie la session renouvelée au navigateur', async () => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://base.test');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'cle-de-test');
  const reponse = await proxy(new NextRequest('http://localhost/'));
  expect(reponse.cookies.get('session')?.value).toBe('neuve');
  expect(reponse.headers.get('cache-control')).toBe('no-store');
});

it("répond 404 (page introuvable) pour une fiche de la boutique qui n'existe pas, avant l'affichage (#97)", async () => {
  const reponse = await proxy(new NextRequest('http://localhost/boutique/999'));
  expect(reponse.headers.get('x-middleware-rewrite')).toContain('/boutique-introuvable');
  expect(getClaims).not.toHaveBeenCalled();
});

it('laisse passer les vraies fiches de la boutique', async () => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  const reponse = await proxy(new NextRequest('http://localhost/boutique/342976'));
  expect(reponse.headers.get('x-middleware-rewrite')).toBeNull();
});
