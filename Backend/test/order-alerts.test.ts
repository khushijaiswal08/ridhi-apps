import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeBase, diffEntries, fingerprint } from '../src/erp/order-alerts.ts';
import { patchRecord } from '../src/erp/registers-cache.ts';

test('a changed record from the feed lands at its key; null takes it out; a day/id key goes one level down', () => {
  const list: any = { a: { q: 1 }, '2026-11-01': { x: { q: 2 } } };
  patchRecord(list, 'a', { q: 9 });
  patchRecord(list, 'b', { q: 3 });
  patchRecord(list, '2026-11-01/x', null);
  patchRecord(list, '2026-11-02/y', { q: 4 });
  assert.deepEqual(list, { a: { q: 9 }, b: { q: 3 }, '2026-11-01': {}, '2026-11-02': { y: { q: 4 } } });
});

test('Job Work is the open entries plus every completed day, the open part winning', () => {
  const done = { '2026-11-01': { a: { receivedPieces: 5, x: 1 } }, '_ver': { '2026-11-01': 3 }, '2026-11-02': { b: { receivedPieces: 2 } } };
  const open = { a: { receivedPieces: 7 }, c: { receivedPieces: 1 } };
  const m = mergeBase(open, done) as any;
  assert.deepEqual(Object.keys(m).sort(), ['a', 'b', 'c']);
  assert.equal(m.a.receivedPieces, 7);   // open wins
  assert.equal(m.a.x, 1);                 // fields from both
  assert.equal(m._ver, undefined);        // bookkeeping keys are not entries
});

test('the difference names what to add, change and remove; time and writer do not count', () => {
  const e = (no: string, st: string) => ({ no, sku: 'S', ch: 'AMZ', what: 'w', qty: 1, pr: 0, fs: 0, due: '', dh: '', st, tab: 'ord', id: no + '__S' });
  const next = new Map([['A__S', e('A', 'make')], ['B__S', e('B', 'cut')], ['N__S', e('N', 'cut')]]);
  const stored = { 'A__S': { ...e('A', 'make'), at: 1, w: 'c' }, 'B__S': e('B', 'press'), 'GONE__S': e('GONE', 'cut') };
  assert.deepEqual(diffEntries(next, stored), { add: ['N__S'], change: ['B__S'], remove: ['GONE__S'] });
  assert.equal(fingerprint(null), '');
});
