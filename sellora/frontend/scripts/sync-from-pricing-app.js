#!/usr/bin/env node
/* ONE-WAY COPY: Pricing-App → sellora/frontend. Never writes anything inside Pricing-App/.
 *
 *   node scripts/sync-from-pricing-app.js            copy, and print what changed
 *   node scripts/sync-from-pricing-app.js --check    only say what WOULD change; exit 1 if anything would
 *
 * What is copied (byte for byte, except the test path fixes below):
 *   Pricing-App/src/          → sellora/frontend/src/          (the app's source: page, styles, src/app/<group>/*.js, ORDER)
 *   Pricing-App/public/*      → sellora/frontend/public/       (every static page and file, NOT index.html: that one is built
 *                                                                here by scripts/assemble.js)
 *   Pricing-App/tests/        → sellora/frontend/tests/        (the test suites; files named sellora-* are ours and never touched)
 *
 * A file that is gone from Pricing-App is removed from the copy too (inside those three folders only).
 *
 * TEST PATH FIXES. The copied tests sit one folder deeper (sellora/frontend/tests instead of Pricing-App/tests), so a test
 * that reads a file outside its own app — the Apps Script files, firestore.rules, the rules draft, docs/sales-metrics.md —
 * is pointed back at the real one in Pricing-App/ or Pricing-API/ (read only). Each fix is listed in REWRITES; the count of
 * each is printed so a fix that stops matching is noticed. */
'use strict';
const fs = require('fs'), path = require('path');

const FRONT = path.join(__dirname, '..');
const REPO = path.join(FRONT, '..', '..');
const PA = path.join(REPO, 'Pricing-App');

const IGNORE = new Set(['.last-assembled.sha256', 'deps.json', 'node_modules', '.DS_Store', 'Thumbs.db']);
const OURS = name => /^sellora-/.test(name);   // our own files inside a synced folder

/* [what it fixes, regex, replacement] — applied to tests/*.js only. */
const REWRITES = [
  ['Apps Script files (Pricing-API/*.gs)', /__dirname, '\.\.', '\.\.', 'Pricing-API'/g, "__dirname, '..', '..', '..', 'Pricing-API'"],
  ['firestore.rules', /__dirname, '\.\.', 'firestore\.rules'/g, "__dirname, '..', '..', '..', 'Pricing-App', 'firestore.rules'"],
  ['ROOT/firestore.rules', /path\.join\(ROOT, 'firestore\.rules'\)/g, "path.join(ROOT, '..', '..', 'Pricing-App', 'firestore.rules')"],
  ['ROOT/../Pricing-API', /path\.join\(ROOT, '\.\.', 'Pricing-API'\)/g, "path.join(ROOT, '..', '..', 'Pricing-API')"],
  ['ROOT/docs/sales-metrics.md', /path\.join\(ROOT, 'docs', 'sales-metrics\.md'\)/g, "path.join(ROOT, '..', '..', 'Pricing-App', 'docs', 'sales-metrics.md')"],
  ['database.rules.next.json', /__dirname, '\.\.', 'database\.rules\.next\.json'/g, "__dirname, '..', '..', '..', 'Pricing-App', 'database.rules.next.json'"],
  ['docs/sales-metrics.md', /__dirname, '\.\.', 'docs', 'sales-metrics\.md'/g, "__dirname, '..', '..', '..', 'Pricing-App', 'docs', 'sales-metrics.md'"],
  ['repo root (git commands)', /path\.join\(__dirname, '\.\.', '\.\.'\)/g, "path.join(__dirname, '..', '..', '..')"],
];

function walk(dir, rel = '') {
  if (!fs.existsSync(path.join(dir, rel))) return [];
  return fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap(d => {
    if (IGNORE.has(d.name)) return [];
    const r = rel ? rel + '/' + d.name : d.name;
    return d.isDirectory() ? walk(dir, r) : [r];
  });
}

const counts = Object.fromEntries(REWRITES.map(r => [r[0], 0]));
function testText(buf) {
  let s = buf.toString('utf8');
  for (const [name, re, rep] of REWRITES) s = s.replace(re, () => { counts[name]++; return rep; });
  return Buffer.from(s, 'utf8');
}

/* One folder: source → target. `skip(rel)` leaves a source file out; `transform(rel, buf)` changes its bytes. */
function plan(srcDir, dstDir, { skip = () => false, transform = null } = {}) {
  const src = walk(srcDir).filter(r => !skip(r));
  const want = new Map(src.map(r => {
    const buf = fs.readFileSync(path.join(srcDir, r));
    return [r, transform ? transform(r, buf) : buf];
  }));
  const have = new Set(walk(dstDir).filter(r => !skip(r) && !OURS(path.posix.basename(r))));
  const ops = [];
  for (const [r, buf] of want) {
    const p = path.join(dstDir, r);
    if (!fs.existsSync(p)) ops.push({ op: 'added', p, buf, r });
    else if (!fs.readFileSync(p).equals(buf)) ops.push({ op: 'changed', p, buf, r });
  }
  for (const r of have) if (!want.has(r)) ops.push({ op: 'removed', p: path.join(dstDir, r), r });
  return ops;
}

function main() {
  const check = process.argv.includes('--check');
  if (!fs.existsSync(path.join(PA, 'src', 'app', 'ORDER'))) {
    console.error('Pricing-App/src/app/ORDER not found — run this inside the ridhi-apps repository.');
    process.exit(2);
  }
  const groups = [
    ['src', plan(path.join(PA, 'src'), path.join(FRONT, 'src'))],
    ['public', plan(path.join(PA, 'public'), path.join(FRONT, 'public'), { skip: r => r === 'index.html' })],
    ['tests', plan(path.join(PA, 'tests'), path.join(FRONT, 'tests'), {
      transform: (r, buf) => (r.endsWith('.js') ? testText(buf) : buf),
    })],
  ];
  let total = 0;
  for (const [name, ops] of groups) {
    total += ops.length;
    const by = k => ops.filter(o => o.op === k);
    console.log(`${name}/: ${ops.length ? `${by('added').length} added, ${by('changed').length} changed, ${by('removed').length} removed` : 'no change'}`);
    for (const o of ops) console.log(`  ${o.op.padEnd(7)} ${name}/${o.r}`);
    if (check) continue;
    for (const o of ops) {
      if (o.op === 'removed') fs.rmSync(o.p);
      else { fs.mkdirSync(path.dirname(o.p), { recursive: true }); fs.writeFileSync(o.p, o.buf); }
    }
  }
  console.log('test path fixes: ' + Object.entries(counts).map(([k, n]) => `${k} ×${n}`).join(', '));
  if (check) {
    console.log(total ? `${total} file(s) differ from Pricing-App — run: node scripts/sync-from-pricing-app.js` : 'sellora/frontend is in step with Pricing-App');
    process.exit(total ? 1 : 0);
  }
  console.log(total ? `${total} file(s) copied or removed. Next: node scripts/assemble.js` : 'Already in step with Pricing-App — nothing copied.');
}

if (require.main === module) main();
module.exports = { REWRITES };
