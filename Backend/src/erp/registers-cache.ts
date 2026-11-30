/* THE REGISTERS, KEPT IN MEMORY AND TOPPED UP WITH WHAT CHANGED (30 Nov). The first read takes every list whole (~37 MB);
 * after that each run asks the database's own change feed (core.rt_changes, the same one ERP pages use) for the records saved
 * since the last read, and patches them in. A list the feed cannot describe (a whole-list save, or very many changes) is
 * read whole again. READ ONLY: this never writes. */

import type { PgDb } from '../lib/pg.ts';

type Obj = Record<string, any>;

/** Put one changed record into a list: key "id" or "day/id" (null = gone). */
export function patchRecord(list: Obj, key: string, value: unknown): void {
  const parts = key.split('/').filter(Boolean);
  let n: Obj = list;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!n[parts[i]] || typeof n[parts[i]] !== 'object') n[parts[i]] = {};
    n = n[parts[i]];
  }
  const last = parts[parts.length - 1];
  if (value == null) delete n[last]; else n[last] = value;
}

export class RegistersCache {
  db: PgDb;
  regs: string[];
  data: Record<string, Obj | null> = {};
  upto: Record<string, number> = {};
  /** what the last refresh did, per list: 'full' | number of records patched */
  last: Record<string, 'full' | number> = {};
  constructor(db: PgDb, regs: string[]) { this.db = db; this.regs = regs; }

  /** One connection, told it is the server (service role), so the change feed answers it. */
  private async withConn<T>(work: (q: (t: string, p?: unknown[]) => Promise<any[]>) => Promise<T>): Promise<T> {
    const c = await this.db.pool.connect();
    try {
      await c.query('begin read only');
      await c.query(`select set_config('request.jwt.claims', '{"role":"service_role"}', true)`);
      const out = await work(async (t, p = []) => (await c.query(t, p)).rows);
      await c.query('commit');
      return out;
    } catch (e) { await c.query('rollback').catch(() => {}); throw e; }
    finally { c.release(); }
  }

  async refresh(): Promise<void> {
    await this.withConn(async q => {
      for (const r of this.regs) {
        const since = this.upto[r];
        if (since != null && this.data[r] !== undefined) {
          const ans = (await q('select core.rt_changes($1, $2) as a', [r, since]))[0]?.a || {};
          if (!ans.full) {
            const ch: Obj = ans.ch || {};
            const list = this.data[r] || (this.data[r] = {});
            for (const [k, v] of Object.entries(ch)) patchRecord(list, k, v);
            this.upto[r] = Number(ans.upto); this.last[r] = Object.keys(ch).length;
            continue;
          }
        }
        const row = (await q('select core.rt_upto() as u, core.rt_value($1) as v', [r]))[0] || {};
        this.data[r] = row.v ?? null; this.upto[r] = Number(row.u); this.last[r] = 'full';
      }
    });
  }
}
