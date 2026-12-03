import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import type { Base } from '../cartes/collection';

const MIGRATIONS = path.join(process.cwd(), 'supabase/migrations');

/** Postgres embarqué : les rôles de Supabase, puis toutes les migrations. */
export async function baseDeTest() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema public, auth to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);
  for (const fichier of readdirSync(MIGRATIONS).sort()) {
    await db.exec(readFileSync(path.join(MIGRATIONS, fichier), 'utf8'));
  }
  return db;
}

/** Exécute une requête avec le rôle et le compte donnés, comme le ferait l'API Supabase. */
export async function enTantQue(db: PGlite, role: string, compte: string | null, sql: string, valeurs: unknown[] = []) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [compte ?? '']);
  await db.exec(`set role ${role}`);
  try {
    return await db.query<Record<string, unknown>>(sql, valeurs);
  } finally {
    await db.exec('reset role');
  }
}

/** Le client Supabase du serveur, réduit à `rpc`. */
export function clientServeur(db: PGlite): Base {
  return {
    async rpc(fonction, args) {
      const noms = Object.keys(args).map((nom, i) => `${nom} => $${i + 1}`);
      try {
        const { rows } = await enTantQue(db, 'service_role', null, `select public.${fonction}(${noms}) as valeur`, Object.values(args));
        return { data: rows[0].valeur, error: null };
      } catch (e) {
        return { data: null, error: { message: (e as Error).message } };
      }
    },
  };
}
