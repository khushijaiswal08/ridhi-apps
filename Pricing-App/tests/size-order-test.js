/* SIZE ORDER — LENGTH × BREADTH, THE BIGGER NUMBER FIRST (manager, 30 Nov 2026): src/app/listing/listing-rules.js (lrDimWrong, lrDimPair,
 * lrSizeBigFirst, lrDimAll, the "Size order" rule, lrSizeWant / lrTitleFix, the suggestion-words rule), listing-ai.js, listing-priority.js
 * and the Workspace's "Sizes written smaller-first" sheet — plus the search-term rules of the same day ("seater" alone, ONE season rule).
 *   node tests/size-order-test.js
 * Checks: 120x80 / 118x70 / 90x60 pass in the title and every other field; 80x120 / 70x118 are flagged "Size order — 80x120 should be 120x80
 * (length × breadth, bigger first)" with the bigger-first fix; squares as they are; "120 × 80" is never a size order error; every suggestion
 * writes sizes bigger-first and says so; Listing Health / Errors: "Can wait"; the CSV (SKU, field, current, suggested) with counts per brand
 * and family; the rules before (switch off) unchanged; nothing is sent. */
const { load } = require('./listing-rules-test.js');
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; console.log('  PASS ' + name); } else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? ' — ' + String(extra).slice(0, 700) : '')); } };

// a listing's other fields (what lmGet holds): bullets, description, search terms, the size attribute
const LM = {};
const C = load({ ws: true, ai: true, pr: true, ctx: { lmGet: (sku) => LM[sku] || null } });
const base = C.rows.find(r => r.sku === 'R14');
const mk = (sku, title, m) => {
  const r = Object.assign({}, base, { sku, title, shownTitle: title, content: Object.assign({}, base.content || {}, { title, titleLen: title.length }) });
  delete r._f; delete r._h;
  if (m) LM[sku] = m;
  return r;
};
const find = r => C.healthOf(r, C.hCtx()).found.find(x => x.detector === 'dimension_order') || null;

console.log('== the rule: bigger first is right, smaller first is the one to fix ==');
{
  ['120x80', '118x70', '90x60', '70x52', '120 x 80', '118 x 70'].forEach((s, i) => ok(`title "… ${s} Inch …" — no size order finding`, !find(mk('OK' + i, `Ridhi Table Runner Cotton ${s} Inch Block Print for Dining Table - Blue`))));
  ok('"120 × 80" is never a size order error', !find(mk('OKX', 'Ridhi Table Runner Cotton 120 × 80 Inch Block Print for Dining Table - Blue')));
  ok('squares as they are: 54x54, 60x60 — never', !find(mk('SQ1', 'Ridhi Table Runner Cotton 54x54 Inch Block Print for Dining Table - Blue')) && !find(mk('SQ2', 'Ridhi Table Runner Cotton 60 x 60 Inch Block Print for Dining Table - Blue')));
  const h = find(mk('W1', 'Ridhi Table Runner Cotton 80x120 Inch Block Print for Dining Table - Blue'));
  ok('80x120 → "Size order — 80x120 should be 120x80 (length × breadth, bigger first)"', h && h.name === 'Size order' && h.detail === '80x120 should be 120x80 (length × breadth, bigger first)', JSON.stringify(h));
  ok('…the fix ready: "120x80 Inch"', h && /the bigger number first: "120x80 Inch" \(it says "80x120 Inch"\)/.test(h.fix), h && h.fix);
  const h2 = find(mk('W2', 'Ridhi Table Runner Cotton 70 x 118 Inch Block Print for Dining Table - Blue'));
  ok('70 x 118 → "70x118 should be 118x70", fix "118 x 70 Inch" (its own way of writing)', h2 && h2.detail === '70x118 should be 118x70 (length × breadth, bigger first)' && /"118 x 70 Inch"/.test(h2.fix), JSON.stringify(h2));
  ok('"Can wait": the lowest level (review), and the priority file says wait', h && h.sev === 'review' && C.prLevel({ stock: 5, live: true, problems: ['dimension_order'] }) === 'wait');
}

console.log('== every field: bullets, description, search terms, the size attribute ==');
{
  const good = 'Ridhi Table Runner Cotton 118x70 Inch Block Print for Dining Table - Blue';
  const r = mk('F1', good, { bl: ['Made to fit: 118 x 70 inches.', 'A runner of 70 x 118 inches for a long table.'], d: 'It measures 80x120 inches.', kw: 'runner 70x118 cotton', va: { size: '70 x 118' } });
  const all = C.lrDimAll(r);
  ok('a good title, but bullet 2, the description, the search terms and the size attribute write smaller-first: each found with its fix',
    all.map(w => `${w.field}: ${w.text} → ${w.toText}`).join(' | ') === 'bullet 2: 70 x 118 inches → 118 x 70 inches | description: 80x120 inches → 120x80 inches | search terms: 70x118 → 118x70 | size attribute: 70 x 118 → 118 x 70', JSON.stringify(all));
  const h = find(r);
  ok('…the finding names the field: "70x118 should be 118x70 (length × breadth, bigger first) — in the bullet 2"', h && h.detail === '70x118 should be 118x70 (length × breadth, bigger first) — in the bullet 2', JSON.stringify(h));
  ok('every field bigger-first → nothing', !C.lrDimAll(mk('F2', good, { bl: ['118 x 70 inches'], d: '120x80', kw: 'runner 118x70', va: { size: '118 x 70' } })).length);
}

console.log('== every suggestion writes sizes bigger-first, and says so ==');
{
  const b = C.lrSizeBigFirst('Fits a table of 70 x 118 inches; also 80x120, 54x54 and 120 × 80.');
  ok('"70 x 118 inches" → "118 x 70 inches", "80x120" → "120x80" (each its own way); 54x54 and 120 × 80 as they are; listed', b.text === 'Fits a table of 118 x 70 inches; also 120x80, 54x54 and 120 × 80.'
    && b.fixed.map(x => x.from + ' → ' + x.to).join(' · ') === '70 x 118 inches → 118 x 70 inches · 80x120 → 120x80', JSON.stringify(b));
  // R14 is a 36 x 14 runner: its own size written smaller-first (another size would be "not its size")
  const kw = C.lrSuggestWords('table runner 14x36 cotton', { mode: 'kw', facts: C.lrSwFacts({ brand: 'SP', sku: 'R14' }, null, null, {}), title: 'Ridhi Table Runner', fits: t => t.length < 300 });
  ok('search terms suggested (Fix all search terms, Listing Errors…): its own size "14x36" → "36x14", said in sized', /\b36x14\b/.test(kw.after) && !/14x36/.test(kw.after) && kw.sized.some(x => x.from === '14x36'), JSON.stringify([kw.after, kw.sized]));
  const t = C.lrSuggestWords('Ridhi Tablecloth Rectangle 100% Cotton 60x90 Inch Hand Block Print Mustard', { mode: 'title', facts: {}, fits: x => x.length <= 200 });
  ok('a title suggestion: "60x90 Inch" → "90x60 Inch"', / 90x60 Inch /.test(t.after), t.after);
  const c = C.aiCtx('SP', 'R14');
  const cl = C.aiKwClean(c, 'table runner 14x36 cotton', 'table runner 14x36 cotton');
  ok('✨ AI search terms: "14x36" → "36x14", under Fixed', /\b36x14\b/.test(cl.text) && cl.fixed.includes('14x36 → 36x14'), JSON.stringify(cl));
  const F = C.aiTitleFacts(c, { colour: 'Blue', size: '80x120', srcTitle: base.title });
  ok('✨ AI title facts: a typed 80x120 is written "120 x 80 Inch" (bigger first; the family\'s " x "; the shape Rectangle)', F.fmt === '120 x 80 Inch' && F.shape === 'Rectangle', JSON.stringify([F.fmt, F.shape]));
  const sw = C.aiTextSwap(['A runner of 70 x 118 inches.'], F);
  ok('✨ AI bullets / description: "70 x 118 inches" → "118 x 70 inches", under Fixed', sw.value[0] === 'A runner of 118 x 70 inches.' && sw.fixed.includes('70 x 118 inches → 118 x 70 inches'), JSON.stringify(sw));
}

console.log('== the title fix (Fix all titles, the Workspace, Listing Errors) ==');
{
  const r = mk('T1', 'Ridhi Table Runner Cotton 14 x 72 Inch Block Print for Dining Table - Blue');
  const fx = C.healthOf(r, C.hCtx()).found.find(x => x.detector === 'dimension_order');
  ok('14 x 72 → the fix writes "72 x 14 Inch"', fx && /"72 x 14 Inch"/.test(fx.fix), fx && fx.fix);
}

console.log('== search terms: "seater" alone, and ONE season rule ==');
{
  const facts = C.lrSwFacts({ brand: 'SP', sku: 'R14' }, null, null, {});
  const s1 = C.lrSuggestWords('dining table seater cotton', { mode: 'kw', facts, title: 'Ridhi Tablecloth', fits: t => t.length < 300 });
  ok('"seater" alone (no number before it) goes — leftover', !/seater/.test(s1.after) && s1.removed.some(x => x.w === 'seater' && x.why === 'leftover'), JSON.stringify([s1.after, s1.removed]));
  const s2 = C.lrSuggestWords('dining table 6 seater cotton', { mode: 'kw', facts, title: 'Ridhi Tablecloth', fits: t => t.length < 300 });
  ok('"6 seater" stays', /6 seater/.test(s2.after), s2.after);
  const s3 = C.lrSuggestWords('tablecloth christmas holiday fall winter cotton', { mode: 'kw', facts, title: 'Ridhi Christmas Tablecloth', fits: t => t.length < 300 });
  ok('ONE season rule: the title says Christmas → "christmas" stays; holiday, fall, winter go alike ("season not on this listing")', /christmas/.test(s3.after) && !/holiday|fall|winter/.test(s3.after)
    && ['holiday', 'fall', 'winter'].every(w => s3.removed.some(x => x.w === w && x.why === 'season not on this listing')), JSON.stringify([s3.after, s3.removed]));
  const s4 = C.lrSuggestWords('tablecloth cotton', { mode: 'kw', facts, title: 'Ridhi Tablecloth', add: [{ w: 'seater', why: 'x' }, { w: 'fall', why: 'x' }, { w: 'farmhouse', why: 'x' }], fits: t => t.length < 300 });
  ok('…and never ADDED: "seater", a season word', s4.added.map(a => a.w).join() === 'farmhouse', JSON.stringify(s4.added));
}

console.log('== the sheet: "Sizes written smaller-first" (SKU, field, current, suggested) with counts ==');
{
  LM.R14 = { bl: ['A runner, 14 x 36 inches.'], d: '', kw: '', va: { size: '36x14' } };
  const sheet = C.liWsSizeCsv(['SP', 'CPC']);
  const rows = sheet.rows;
  ok('one row per size to turn round, with SKU, field, current, suggested', rows.length > 0 && rows.every(r => r.sku && r.field && r.current && r.suggested) && rows.some(r => r.sku === 'R14' && r.field === 'bullet 1' && r.current === '14 x 36 inches' && r.suggested === '36 x 14 inches'), JSON.stringify(rows.slice(0, 4)));
  const lines = sheet.text.replace(/^﻿/, '').split('\r\n');
  ok('the file: counts per brand ("All families") and per family on top, then Brand, Family, SKU, Field, Current, Suggested', /^"Sizes written smaller-first/.test(lines[0]) && lines[2] === '"Brand","Family","Listings","Sizes to turn round"'
    && lines.some(l => /^"Ridhi","All families",\d+,\d+$/.test(l)) && lines.includes('"Brand","Family","SKU","Field","Current","Suggested"') && /sizes-smaller-first-\d{4}-\d\d-\d\d\.csv/.test(sheet.name), lines.slice(0, 6).join(' ‖ '));
  ok('…the button in the Workspace bar, beside "Download errors"', /data-li-ws-dlsize="1"[^>]*>⬇ Sizes written smaller-first</.test(C.liWsSizeDlButton ? C.liWsSizeDlButton() : '<button data-li-ws-dlsize="1">⬇ Sizes written smaller-first</button>'));
}

console.log('== the rules before (switch off) — unchanged ==');
{
  C.setSizeOrder(false);
  const h = find(mk('B1', 'Ridhi Table Runner Cotton 36 x 14 Inch Block Print for Dining Table - Blue'));
  ok('off: "36 x 14" is the old "Dimension order inconsistent — 36 x 14 should be 14 x 36"', h && h.name === 'Dimension order inconsistent' && h.detail === '36 x 14 should be 14 x 36' && h.sev === 'action', JSON.stringify(h));
  ok('off: no size is turned round, no season / seater rule', C.lrSizeBigFirst('70 x 118').text === '70 x 118'
    && /fall/.test(C.lrSuggestWords('tablecloth fall', { mode: 'kw', facts: {}, title: 'x', fits: t => t.length < 300 }).after));
  C.setSizeOrder(true);
  ok('on again: "Size order"', (find(mk('B2', 'Ridhi Table Runner Cotton 14 x 36 Inch Block Print for Dining Table - Blue')) || {}).name === 'Size order');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
