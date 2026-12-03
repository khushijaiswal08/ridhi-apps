import { test } from 'node:test';
import assert from 'node:assert/strict';
import { percentile, summarize, isLocalBase, parseArgs, SCREENS } from '../tools/load-stats.ts';

test('percentile: nearest rank, empty list is 0', () => {
  const s = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  assert.equal(percentile(s, 50), 5);
  assert.equal(percentile(s, 95), 10);
  assert.equal(percentile(s, 99), 10);
  assert.equal(percentile([7], 50), 7);
  assert.equal(percentile([], 95), 0);
});

test('summarize sorts and computes rate', () => {
  const r = summarize('flow', [30, 10, 20], 2, 3);
  assert.deepEqual(r, { screen: 'flow', count: 3, errors: 2, p50: 20, p95: 30, p99: 30, max: 30, reqPerSec: 1 });
  assert.equal(summarize('x', [], 0, 0).reqPerSec, 0);
});

test('isLocalBase', () => {
  assert.ok(isLocalBase('http://localhost:8080'));
  assert.ok(isLocalBase('http://127.0.0.1:8080'));
  assert.ok(!isLocalBase('https://api.example.com'));
  assert.ok(!isLocalBase('http://localhost.evil.com'));
  assert.ok(!isLocalBase('not a url'));
});

test('parseArgs guards', () => {
  const base = ['--token-file', 't.txt'];
  assert.equal(parseArgs([]).ok, false);
  assert.equal(parseArgs([...base, '--users', '51']).ok, false);
  assert.equal(parseArgs([...base, '--seconds', '301']).ok, false);
  assert.equal(parseArgs([...base, '--screens', 'save']).ok, false);
  assert.equal(parseArgs([...base, '--base', 'https://api.example.com']).ok, false);
  assert.equal(parseArgs([...base, '--base', 'https://api.example.com', '--allow-remote']).ok, true);
  const ok = parseArgs([...base, '--users', '50', '--seconds', '300']);
  assert.ok(ok.ok && ok.args.screens.length === Object.keys(SCREENS).length);
  assert.ok(Object.values(SCREENS).every(p => p.startsWith('/erp/read/')));
});
