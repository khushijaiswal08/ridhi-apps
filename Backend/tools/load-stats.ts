/* Pure helpers for tools/load-test.ts: argument checks and latency statistics. No network, no files. */

export const SCREENS: Record<string, string> = {
  od: '/erp/read/order-lines',
  flow: '/erp/read/flow',
  'finished-goods': '/erp/read/finished-goods',
  'quality-control': '/erp/read/quality-control',
  'sales-orders': '/erp/read/sales-orders',
  reserve: '/erp/read/reserve',
  ppc: '/erp/read/ppc',
};
export const MAX_USERS = 50;
export const MAX_SECONDS = 300;

/** Nearest-rank percentile of an already SORTED list; 0 for an empty list. */
export function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return 0;
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1];
}

export interface ScreenStats { screen: string; count: number; errors: number; p50: number; p95: number; p99: number; max: number; reqPerSec: number }

export function summarize(screen: string, ms: number[], errors: number, seconds: number): ScreenStats {
  const s = [...ms].sort((a, b) => a - b);
  return { screen, count: s.length, errors, p50: percentile(s, 50), p95: percentile(s, 95), p99: percentile(s, 99),
    max: s.length ? s[s.length - 1] : 0, reqPerSec: seconds > 0 ? Math.round((s.length / seconds) * 10) / 10 : 0 };
}

/** True only for a local base URL (localhost / 127.0.0.1 / ::1). A URL that does not parse is not local. */
export function isLocalBase(base: string): boolean {
  try { const h = new URL(base).hostname; return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1'; }
  catch { return false; }
}

export interface LoadArgs { base: string; tokenFile: string; users: number; seconds: number; screens: string[]; allowRemote: boolean }

/** Parse and check the arguments. Returns the settings or an error message; never runs anything. */
export function parseArgs(argv: string[]): { ok: true; args: LoadArgs } | { ok: false; error: string } {
  const get = (k: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const base = (get('--base') || 'http://localhost:8080').replace(/\/+$/, '');
  const tokenFile = get('--token-file') || '';
  const users = Number(get('--users') ?? 5), seconds = Number(get('--seconds') ?? 30);
  const screens = (get('--screens') || Object.keys(SCREENS).join(',')).split(',').map(s => s.trim()).filter(Boolean);
  const allowRemote = argv.includes('--allow-remote');
  if (!tokenFile) return { ok: false, error: '--token-file is required (a file holding a Firebase idToken).' };
  if (!Number.isInteger(users) || users < 1 || users > MAX_USERS) return { ok: false, error: `--users must be 1..${MAX_USERS}.` };
  if (!Number.isFinite(seconds) || seconds < 1 || seconds > MAX_SECONDS) return { ok: false, error: `--seconds must be 1..${MAX_SECONDS}.` };
  const bad = screens.filter(s => !(s in SCREENS));
  if (bad.length || !screens.length) return { ok: false, error: `Unknown screen(s): ${bad.join(',')}. Allowed: ${Object.keys(SCREENS).join(',')}` };
  if (!/^https?:\/\//.test(base)) return { ok: false, error: '--base must start with http:// or https://' };
  if (!isLocalBase(base) && !allowRemote) return { ok: false, error: `Refusing a non-local base (${base}); pass --allow-remote to load a remote server.` };
  return { ok: true, args: { base, tokenFile, users, seconds, screens, allowRemote } };
}
