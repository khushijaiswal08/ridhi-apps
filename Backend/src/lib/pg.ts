/* A direct Postgres connection to Supabase (through its pooler), so one business action can save in ONE transaction:
 * everything is written, or nothing is. The REST client in db.ts stays for the routes that already use it.
 *
 * Setting: DATABASE_URL (or SUPABASE_DB_URL) = the "Transaction pooler" string from Supabase -> Connect.
 * It holds the database password, so it lives in Backend/.env (never committed) or the server's environment. */

import pg from 'pg';

export interface Sql {
  query<T = any>(text: string, params?: unknown[]): Promise<T[]>;
}

export class PgDb {
  pool: pg.Pool;
  constructor(url: string, max = 5) {
    // Supabase's pooler uses a certificate Node does not know; the link is still encrypted.
    this.pool = new pg.Pool({ connectionString: url, max, ssl: { rejectUnauthorized: false }, idleTimeoutMillis: 30_000 });
    this.pool.on('error', () => { /* a dropped idle connection: the pool makes a new one */ });
  }

  async query<T = any>(text: string, params: unknown[] = []): Promise<T[]> {
    return (await this.pool.query(text, params)).rows as T[];
  }

  /** Run `work` inside one transaction. Any error rolls everything back and is thrown again.
   *  `asEmail` makes the database see the signed-in person (core.me_email()), as the browser path does. */
  async tx<T>(work: (sql: Sql) => Promise<T>, asEmail?: string): Promise<T> {
    const c = await this.pool.connect();
    try {
      await c.query('begin');
      if (asEmail) {
        await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ email: asEmail, role: 'authenticated' })]);
      }
      const out = await work({ query: async (t, p = []) => (await c.query(t, p)).rows });
      await c.query('commit');
      return out;
    } catch (e) {
      await c.query('rollback').catch(() => {});
      throw e;
    } finally {
      c.release();
    }
  }

  /** For /health: can we reach the database, and how fast. */
  async ping(): Promise<{ ok: boolean; ms: number; error?: string }> {
    const t0 = Date.now();
    try { await this.pool.query('select 1'); return { ok: true, ms: Date.now() - t0 }; }
    catch (e: any) { return { ok: false, ms: Date.now() - t0, error: String(e?.message || e).slice(0, 120) }; }
  }

  close(): Promise<void> { return this.pool.end(); }
}

export function pgFromEnv(env: (k: string) => string): PgDb | null {
  const url = env('DATABASE_URL') || env('SUPABASE_DB_URL');
  return url ? new PgDb(url) : null;
}
