// Conexão com o PostgreSQL. DATABASE_URL vem do ambiente (ex.: Neon, Supabase, Vercel Postgres).
import { Pool } from 'pg';

declare global { var __lcPool: Pool | undefined; var __lcReady: Promise<void> | undefined; }

export const pool = globalThis.__lcPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || '') ? false : { rejectUnauthorized: false },
  max: 5,
});
globalThis.__lcPool = pool;

/** Cria as tabelas na primeira chamada. Cada documento guarda uma tabela do app (alunos, contas...) por ambiente. */
export function ready() {
  globalThis.__lcReady ??= pool.query(`
    CREATE TABLE IF NOT EXISTS lc_docs (
      id text PRIMARY KEY,
      body jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS lc_audit (
      id bigserial PRIMARY KEY,
      at timestamptz NOT NULL DEFAULT now(),
      action text NOT NULL,
      detail text
    );`).then(() => undefined);
  return globalThis.__lcReady;
}

export async function audit(action: string, detail: string) {
  await ready();
  await pool.query('INSERT INTO lc_audit (action, detail) VALUES ($1, $2)', [action, detail]);
}
