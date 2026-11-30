/* THE ORDER CONSOLE'S LINES, ANSWERED BY THE SERVER (E2, 30 Nov). The page today downloads ~11 MB of registers and works
 * every order line out in the browser. Here the server keeps the registers (registers-cache: changes only after the first
 * read), works the lines out with the LIVE page's own ordLines(), filters them with the page's own ordApply(), and answers
 * one page of rows. Read only.
 *
 * Fresh enough: the lines are worked out again when the data is older than `maxAgeMs` (default 30 s). Two requests at the
 * same moment share one refresh. A refresh that fails keeps answering the last good lines and says how old they are. */

import { statSync } from 'node:fs';
import { loadPage, type PageApp } from './page-code.ts';
import { SOURCES, mergeBase } from './order-alerts.ts';
import type { RegistersCache } from './registers-cache.ts';

export interface LineFilters { ord?: string; art?: string; sub?: string; col?: string; sz?: string; st?: string; src?: string;
  brand?: string; type?: string; q?: string; d1?: string; d2?: string }
export interface LinesQuery { filters?: LineFilters; sort?: 'new' | 'old'; offset?: number; limit?: number }

const FILTER_KEYS = ['ord', 'art', 'sub', 'col', 'sz', 'st', 'src', 'brand', 'type', 'q', 'd1', 'd2'] as const;
const ST_OK = new Set(['', 'open', 'done', 'tocut', 'cutdone']);
const DATE_OK = /^(\d{4}-\d{2}-\d{2})?$/;
export const MAX_LIMIT = 600;          // the page draws 600 at a time

/** The filters as the page's ordApply wants them, or a plain reason they cannot be used. */
export function checkQuery(x: any): { q: Required<Pick<LinesQuery, 'sort' | 'offset' | 'limit'>> & { filters: Record<string, string> } } | { error: string } {
  const f = (x && typeof x.filters === 'object' && x.filters) || {};
  const filters: Record<string, string> = {};
  for (const k of FILTER_KEYS) {
    const v = f[k] == null ? '' : String(f[k]);
    if (v.length > 200) return { error: `The ${k} filter is too long.` };
    filters[k] = k === 'q' ? v.trim().toLowerCase() : v;
  }
  if (!ST_OK.has(filters.st)) return { error: 'Unknown status filter.' };
  if (!DATE_OK.test(filters.d1) || !DATE_OK.test(filters.d2)) return { error: 'Dates must look like 2026-11-30.' };
  const offset = Number(x?.offset ?? 0), limit = Number(x?.limit ?? MAX_LIMIT);
  if (!Number.isInteger(offset) || offset < 0) return { error: 'offset must be a whole number, 0 or more.' };
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) return { error: `limit must be 1 to ${MAX_LIMIT}.` };
  const sort = x?.sort === 'old' ? 'old' : 'new';
  return { q: { filters, sort, offset, limit } };
}

/** Newest first as the page sorts it (ordNewest): when it was put on the book, then the order date. */
const ms = (v: unknown) => { const t = Date.parse(String(v || '')); return Number.isFinite(t) ? t : 0; };
export function sortLines(rows: any[], sort: 'new' | 'old'): any[] {
  return sort === 'old' ? rows : rows.slice().sort((a, b) => ((b.addedMs || 0) - (a.addedMs || 0)) || (ms(b.orderDate) - ms(a.orderDate)));
}

export interface LinesDeps {
  cache: Pick<RegistersCache, 'refresh' | 'data' | 'complete'>;
  page: () => { path: string; sha?: string };
  storage?: Record<string, string>;
  maxAgeMs?: number;
  now?: () => number;
}

export class OrderLinesService {
  private d: LinesDeps;
  private app: { app: PageApp; key: string; sha: string } | null = null;
  private lines: any[] | null = null;
  private at = 0;
  private release = '';
  private running: Promise<void> | null = null;
  lastError = '';
  constructor(d: LinesDeps) { this.d = d; }

  private pageNow() {
    const src = this.d.page();
    const key = src.path + '|' + statSync(src.path).mtimeMs;
    if (!this.app || this.app.key !== key) this.app = { app: loadPage(src.path, { storage: this.d.storage || {} }), key, sha: src.sha || '' };
    return this.app;
  }

  private async refresh(): Promise<void> {
    const failed = await this.d.cache.refresh();
    if (failed.length || !this.d.cache.complete) throw new Error(`registers not read: ${failed.join(', ') || 'first read incomplete'}`);
    const p = this.pageNow();
    const data: Record<string, unknown> = { ...this.d.cache.data };
    data.pt_baseData = mergeBase(data.pt_baseData, data.pt_baseDone);
    for (const s of SOURCES) s.put(p.app, data[s.path] ?? null);
    const lines = p.app.call<any[]>('ordLines');
    if (!Array.isArray(lines)) throw new Error('the page code gave no order lines');
    this.lines = lines; this.at = (this.d.now || Date.now)(); this.release = p.sha;
  }

  /** The lines, worked out again when older than maxAgeMs. Throws only when there are no good lines at all. */
  async current(): Promise<{ lines: any[]; at: number; release: string; stale: string }> {
    const now = (this.d.now || Date.now)(), max = this.d.maxAgeMs ?? 30_000;
    if (!this.lines || now - this.at > max) {
      if (!this.running) this.running = this.refresh().then(() => { this.lastError = ''; }, e => { this.lastError = String(e?.message || e).slice(0, 200); })
        .finally(() => { this.running = null; });
      await this.running;
    }
    if (!this.lines) throw new Error('Order lines are not ready yet: ' + (this.lastError || 'still reading'));
    return { lines: this.lines, at: this.at, release: this.release, stale: this.lastError };
  }

  /** One page of lines for the Order Console, filtered by the page's own rule. */
  async query(raw: unknown) {
    const chk = checkQuery(raw);
    if ('error' in chk) return { ok: false as const, error: chk.error };
    const { q } = chk;
    const cur = await this.current();
    const filtered = this.app!.app.call<any[]>('ordApply', cur.lines, q.filters);
    const sorted = sortLines(filtered, q.sort);
    return { ok: true as const, release: cur.release.slice(0, 12), at: new Date(cur.at).toISOString(), stale: cur.stale || undefined,
      total: sorted.length, offset: q.offset, rows: sorted.slice(q.offset, q.offset + q.limit) };
  }
}
