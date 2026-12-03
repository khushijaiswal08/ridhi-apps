/* LOAD TEST of the backend's READ routes only (POST /erp/read/<screen>). Never calls save or action routes.
 *   node tools/load-test.ts --base http://localhost:8080 --token-file C:/path/token.txt --users 10 --seconds 60 --screens od,flow
 * Runs N concurrent loops; each loop cycles through the screens. Prints per-screen count, errors, p50/p95/p99/max ms, req/s.
 * Refuses a non-local base unless --allow-remote. Caps: users <= 50, seconds <= 300. The token is never printed. */
import { readFileSync } from 'node:fs';
import { parseArgs, summarize, SCREENS } from './load-stats.ts';

const parsed = parseArgs(process.argv.slice(2));
if (!parsed.ok) { console.error(parsed.error); process.exit(1); }
const a = parsed.args;

let idToken = '';
try { idToken = readFileSync(a.tokenFile, 'utf8').trim(); } catch { console.error('Could not read the token file.'); process.exit(1); }
if (!idToken) { console.error('The token file is empty.'); process.exit(1); }

const REQ_TIMEOUT_MS = 30_000;
const ms: Record<string, number[]> = {}, errs: Record<string, number> = {}, errSamples: Record<string, string> = {};
for (const s of a.screens) { ms[s] = []; errs[s] = 0; }

async function once(screen: string): Promise<void> {
  const t0 = performance.now();
  let error = '';
  try {
    const res = await fetch(a.base + SCREENS[screen], { method: 'POST', headers: { 'content-type': 'application/json', 'accept-encoding': 'gzip' },
      body: JSON.stringify({ idToken, limit: 50 }), signal: AbortSignal.timeout(REQ_TIMEOUT_MS) });
    const text = await res.text();
    if (!res.ok) error = 'HTTP ' + res.status;
    else { try { const j = JSON.parse(text); if (j?.ok !== true) error = String(j?.error ?? 'ok:false').slice(0, 120); } catch { error = 'not JSON'; } }
  } catch (e) { error = (e as Error).name === 'TimeoutError' ? 'timeout' : String((e as Error).message).slice(0, 120); }
  const took = performance.now() - t0;
  if (error) { errs[screen]++; errSamples[screen] ??= error.split(idToken).join('<token>'); }
  else ms[screen].push(Math.round(took));
}

const end = Date.now() + a.seconds * 1000;
console.log(`Load test: ${a.users} users x ${a.seconds}s on ${a.base} screens=${a.screens.join(',')}`);
const started = Date.now();
await Promise.all(Array.from({ length: a.users }, async (_, u) => {
  let i = u;   // spread users across screens
  while (Date.now() < end) { await once(a.screens[i % a.screens.length]); i++; }
}));
const secs = (Date.now() - started) / 1000;

const rows = a.screens.map(s => ({ ...summarize(s, ms[s], errs[s], secs), firstError: errSamples[s] }));
console.table(rows);
const total = rows.reduce((n, r) => n + r.count, 0), totalErr = rows.reduce((n, r) => n + r.errors, 0);
console.log(`Total ok=${total} errors=${totalErr} in ${secs.toFixed(1)}s -> ${(total / secs).toFixed(1)} req/s (client-side numbers only)`);
