/* DRY RUN of the server-built order alert list. READ ONLY: reads the registers from ERP data, works the list out with the
 * page's own code, and compares it with the list the pages wrote. Writes nothing anywhere.
 *   node --env-file=.env tools/alerts-dry-run.ts            (LINE_HOLD=1 to work it out as a page with lineHold on) */
import { pgFromEnv } from '../src/lib/pg.ts';
import { loadPage } from '../src/erp/page-code.ts';
import { SOURCES, buildEntries, diffEntries } from '../src/erp/order-alerts.ts';

const db = pgFromEnv(k => process.env[k] || '');
if (!db) { console.log('DATABASE_URL is not set'); process.exit(1); }
const t0 = Date.now();
const page = new URL('../../Replenish-App/public/index.html', import.meta.url);
const app = loadPage(page.pathname.replace(/^\/([A-Za-z]:)/, '$1'), { storage: process.env.LINE_HOLD === '1' ? { lineHold: '1' } : {} });
const t1 = Date.now();
const lists: Record<string, unknown> = {};
let bytes = 0;
for (const s of [...SOURCES, { path: 'pt_baseDone' }]) {
  const r = await db.query<{ v: unknown; n: number }>(`select core.rt_value($1) as v, length(core.rt_value($1)::text) as n`, [s.path]);
  lists[s.path] = r[0]?.v ?? null; bytes += Number(r[0]?.n || 0);
}
const stored = (await db.query<{ v: any }>(`select core.rt_value('pt_orderAlerts/l') as v`))[0]?.v || {};
const t2 = Date.now();
const next = buildEntries(app, lists);
const t3 = Date.now();
const d = diffEntries(next, stored);
console.log(JSON.stringify({
  ms: { loadPage: t1 - t0, readData: t2 - t1, work: t3 - t2 }, readMB: +(bytes / 1e6).toFixed(1),
  serverLines: next.size, storedLines: Object.keys(stored).length,
  wouldAdd: d.add.length, wouldChange: d.change.length, wouldRemove: d.remove.length,
  sample: { add: d.add.slice(0, 3), change: d.change.slice(0, 3).map(k => ({ k, server: next.get(k), stored: stored[k] })), remove: d.remove.slice(0, 3) },
}, null, 1));
await db.close();
