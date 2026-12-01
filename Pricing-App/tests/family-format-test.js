/* Create Listing — "Follow the family" (src/app/listing/family-format.js, 2 Dec 2026): a new child written in its family's format — the
 * same bullet headings (text, style, order), sentences and description; only its own colour, size and shape. Real Listing Rules, listing
 * cache reader, AI file and Create Listing in a stub page; the backend mocked (?cache=, ?ai=ask) — no Amazon, no Claude, nothing sent.
 *   1 a parent with 6 children whose bullets use SIZE: / MATERIAL: / INCLUDES: / CARE: / DESIGN: (CAPS + colon) and one odd sibling
 *     ("Size –" …); the new child Rust Orange 90x60, copied from the ODD sibling → the family's 5 headings, order, style; its own colour /
 *     size; no sibling's colour or size; within the limits;
 *   2 the siblings disagree → the majority chosen ("6 of 7 children"), the other shown, "Use RTC308-12080 as the model" works;
 *   3 the AI (follow_family) answer with a changed heading → rejected, our rules used; a good one kept; an older backend (no follow_family):
 *     its bullets with other headings replaced by the family's;
 *   4 New listing tab: 2 colours × 2 sizes → all 4 rows the same headings; a row's heading changed → "Apply this heading to all rows?" Yes
 *     / No; another child's colour in a row is flagged;
 *   5 ListingAI.gs follow_family: its facts, its answer checked (headings changed → refused).
 *   node tests/family-format-test.js */
const fs = require('fs'), path = require('path');
const { load } = require('./listing-rules-test.js');
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; console.log('  PASS ' + name); } else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? ' — ' + String(extra).slice(0, 900) : '')); } };
const H = 3600000;
const IST = ms => new Date(ms + 5.5 * H).toISOString().slice(0, 16).replace('T', ' ');
const A = sku => 'B0' + sku.replace(/[^A-Z0-9]/gi, '').toUpperCase().padEnd(8, 'X').slice(0, 8);
const strip = html => String(html).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const wait = ms => new Promise(r => setTimeout(r, ms));

// the family: RTC305-P — six children in CAPS + colon, one odd sibling with "Title Case –"
const T = (c, shape, z) => `Ridhi ${c} Hand Block Print ${shape} Tablecloth ${z} Inch`;
const CAPS = (c, shape, z) => [
  `SIZE: ${z} Inch ${shape} — fits a dining table for six to eight people, with an even drop on every side.`,
  'MATERIAL: 100% cotton, soft and thick; hand block printed by artisans with carved wooden blocks.',
  `INCLUDES: 1 Tablecloth ${z} Inch — folded and ready to gift.`,
  'CARE: Machine wash cold with like colours; tumble dry low; iron warm.',
  `DESIGN: Marigold print in ${c} — goes with plain plates and with patterned ones.`];
const ODD = (c, shape, z) => [
  `Size – ${z} Inch ${shape}, fits a dining table for six to eight people.`,
  'Material – 100% cotton, hand block printed by artisans.',
  `Includes – 1 Tablecloth ${z} Inch.`,
  'Care – Machine wash cold; tumble dry low.',
  `Design – Marigold print in ${c}.`];
const DESC = (c, z) => `A ${c} tablecloth, ${z} inches, printed by hand on soft cotton with carved wooden blocks.\n\nMachine wash cold with like colours; tumble dry low.\n\nFrom Ridhi — hand block printed home textiles.`;
const KIDS = [
  ['RTC305-12080', 'Natural Sage', '120x80', 'Rectangle'], ['RTC305-9060', 'Natural Sage', '90x60', 'Rectangle'],
  ['RTC306-12080', 'Indigo Blue', '120x80', 'Rectangle'], ['RTC306-9060', 'Indigo Blue', '90x60', 'Rectangle'],
  ['RTC307-12080', 'Sage Garden', '120x80', 'Rectangle'], ['RTC307-70R', 'Sage Garden', '70', 'Round'],
  ['RTC308-12080', 'Moss Green', '120x80', 'Rectangle', true]].map(([sku, c, z, shape, odd]) => ({ sku, c, z, shape, odd,
  t: T(c, shape, z), bl: (odd ? ODD : CAPS)(c, shape, z), d: DESC(c, z), kw: `${shape.toLowerCase()} tablecloth ${c.toLowerCase()} hand block print table cover cotton`,
  va: { color: c, size: shape === 'Round' ? `${z} Inch Round` : z, item_shape: shape, material: 'Cotton', pattern: 'Floral' } }));
const PARENT = 'RTC305-P';
const OTHER_COLOURS = ['Natural Sage', 'Indigo Blue', 'Sage Garden', 'Moss Green'];

const AIR = { calls: [], status: 'ready', tasks: null, answer: {} };
const aiFetch = async url => {
  const q = Object.fromEntries(new URL(String(url)).searchParams.entries());
  if (q.task === 'status') return { text: async () => JSON.stringify(Object.assign({ ok: true, ready: AIR.status === 'ready', monthUsd: 1, limitUsd: 80 }, AIR.tasks ? { tasks: AIR.tasks } : {})) };
  AIR.calls.push(q);
  const fn = AIR.answer[q.task];
  const res = fn ? fn(q) : {};
  if (res && res.__fail) return { text: async () => JSON.stringify({ ok: false, reason: res.__fail }) };
  return { text: async () => JSON.stringify({ ok: true, task: q.task, result: res, why: 'x', model: 'claude-sonnet-5-5', costUsd: 0.01, monthUsd: 1, limitUsd: 80, style: null }) };
};
function cacheOf(at) {
  const items = {}, cat = {};
  KIDS.forEach(k => {
    items[k.sku] = { sku: k.sku, asin: A(k.sku), b: 'SP', as: 'BUYABLE,DISCOVERABLE', pt: 'TABLECLOTH', t: k.t, bl: k.bl, d: k.d, hl: [], kw: k.kw, lvl: 'child', psku: PARENT, theme: 'COLOR/SIZE', itk: 'tablecloths',
      va: k.va, img: {}, iss: [], readAt: at, rs: 'Active', price: 40, ch: 'AMAZON_NA', rAt: at, fba: 5, fyp: null, inSupReport: false, sup: null };
    cat[A(k.sku)] = { asin: A(k.sku), t: k.t, brand: '', img: {}, pa: [A(PARENT)], kids: [], theme: 'COLOR/SIZE', tattrs: [], vals: {}, bc: 'Home & Kitchen', rk: { main: null, sub: null }, aplus: null, readAt: at };
  });
  const meta = { v: 2, kind: 'full', startedAt: IST(at), finishedAt: IST(at), upTo: IST(at), lastFull: { finishedAt: IST(at), brands: ['SP', 'CPC'], gaveUp: [] }, hash: 'h9',
    parts: { listings: { SP: ['lmListings_SP_1_0'], CPC: ['lmListings_CPC_1_0'] }, catalog: { SP: ['lmCatalog_SP_1_0'], CPC: ['lmCatalog_CPC_1_0'] } } };
  return { lmMeta: meta, lmListings_SP_1_0: { b: 'SP', items }, lmCatalog_SP_1_0: { b: 'SP', items: cat }, lmListings_CPC_1_0: { b: 'CPC', items: {} }, lmCatalog_CPC_1_0: { b: 'CPC', items: {} } };
}
const memStore = () => { let v = null; return { get: async () => (v ? JSON.parse(JSON.stringify(v)) : null), put: async x => { v = JSON.parse(JSON.stringify(x)); }, del: async () => { v = null; } }; };
async function setup() {
  const now = Date.now(), tabs = cacheOf(now - H);
  let C;
  const baCall = async q => {
    C.asked.push(q);
    if (q.cache) { const d = tabs[q.cache]; if (!d) throw new Error('nothing cached'); return { ok: true, name: q.cache, data: JSON.parse(JSON.stringify(d)) }; }
    if (q.lfix === 'get') return { ok: false, error: 'NOT_FOUND' };
    if (q.lfix === 'schema') return { ok: true, productType: 'TABLECLOTH', attrs: { _required: ['item_name'] } };
    return {};
  };
  C = load({ lm: true, ws: true, sp: true, fa: true, lh: true, ai: true, pr: true, cl: true, baCall, setDoc: async () => {},
    ctx: { imOnly() {}, leOnly() {}, leShow() {}, leListEnsure() {}, imListRender() {}, ME: { email: 'v@example.com' }, parentName: (b, asin, f) => f,
      fetch: aiFetch, API: { url: 'https://backend.test/exec', key: 'k' }, sessionStorage: { getItem: () => null, setItem() {} } } });
  C.asked = [];
  C.setHealthLoaded(true);
  C.LI_WS.stored = true;
  C.SP.log = []; C.FA.log = [];
  C.HEALTH.SP = { at: new Date(), rows: KIDS.map(k => ({ brand: 'SP', sku: k.sku, asin: A(k.sku), parent: A(PARENT), title: k.t, qty: 5, status: 'Active', channel: 'AMAZON_NA', price: 40, aplus: true, aplusAt: now, checked: now,
    content: { titleLen: k.t.length, images: 8, bullets: 5, descLen: 300, title: k.t } })) };
  C.HEALTH.CPC = { at: new Date(), rows: [] };
  C.setCat('SP', Object.fromEntries(KIDS.map(k => [k.sku, { subcat: 'Tablecloth', color: k.va.color, size: k.va.size }])));
  const mem = { copy: null };
  C.lmStoreUse({ get: async () => mem.copy, put: async c => { mem.copy = JSON.parse(JSON.stringify(c)); return true; } });
  await C.lmEnsure(); await C.lmRefresh();
  C.reset();
  C.clStoreUse(memStore());
  if (C.aiStatusCheck) await C.aiStatusCheck();
  return C;
}
const html = C => { C.clDraw(); return C.el('clPane').innerHTML; };
// copy a SKU, type the new child's colour / size / price, Prepare
async function newChild(C, src, colour, size) {
  await C.clClone(src);
  Object.assign(C.getCL(), { colour, size, price: '39.99', sku: 'RTC309-9060' });
  await C.clPrepare();
  return C.getCL();
}
const headsOf = (C, bl) => C.fyHeadsOf(bl);
const FAM = ['SIZE:', 'MATERIAL:', 'INCLUDES:', 'CARE:', 'DESIGN:'];
// every text of a prepared child, in one string
const allText = L => [L.ai.title.text].concat(L.ai.bullets.text, [L.ai.desc.text, L.ai.kw.text]).join('\n');

(async () => {
  console.log('== the heading of a bullet (its exact text, style and the sentence after it) ==');
  {
    AIR.status = 'off';
    const C = await setup();
    const h = s => { const x = C.fyHead(s); return x ? [x.raw, x.style, x.body.slice(0, 12)].join('|') : null; };
    ok('"SIZE: 90x60 …" → SIZE: (CAPS)', h('SIZE: 90x60 Inch Rectangle — fits') === 'SIZE:|CAPS|90x60 Inch R', h('SIZE: 90x60 Inch Rectangle — fits'));
    ok('"Size – 120x80 …" → Size – (Title, dash)', h('Size – 120x80 Inch Rectangle, fits') === 'Size –|Title|120x80 Inch ', h('Size – 120x80 Inch Rectangle, fits'));
    ok('"📏 SIZE | …" → 📏 SIZE | (emoji, bar)', h('📏 SIZE | 120x80 Inch, fits six') === '📏 SIZE ||CAPS|120x80 Inch,', h('📏 SIZE | 120x80 Inch, fits six'));
    ok('"Hand block printed: …" (a lead phrase) → a heading; a plain sentence → none', h('Hand block printed: every piece differs') === 'Hand block printed:|Title|every piece ' && h('Pure cotton, soft and thick.') === null);
  }

  console.log('== 1 · the family learnt; the new child Rust Orange 90x60, copied from the ODD sibling, follows the family ==');
  let C;
  {
    AIR.status = 'off';
    C = await setup();
    await C.clClone('RTC308-12080');
    Object.assign(C.getCL(), { colour: 'Rust Orange', size: '90x60', price: '39.99', sku: 'RTC309-9060' });
    const sk = C.fyFamily();
    ok('the family: 7 children of RTC305-P from the listing cache', sk && sk.n === 7 && C.fyKids().length === 7, sk && sk.n);
    ok('the majority: "6 of 7" use SIZE: / MATERIAL: / INCLUDES: / CARE: / DESIGN:; the model one of them (not the copied odd sibling)', sk.group.rows.length === 6 && sk.heads.join(' ') === FAM.join(' ') && sk.model.m.sku !== 'RTC308-12080', sk.heads.join(' '));
    ok('…two groups shown (the odd one apart)', sk.groups.length === 2 && sk.groups[1].rows.map(r => r.m.sku).join() === 'RTC308-12080');
    C.getCL().step = 2; C.setClWizard && C.setClWizard(true);
    let h = html(C);
    ok('step 2: the family card — "6 of 7 children use these headings", the model named', /data-fy-card/.test(h) && /6 of 7 children use these headings/.test(strip(h)) && new RegExp(`Model: ${sk.model.m.sku}`).test(strip(h)), strip(h).slice(strip(h).indexOf('Follow the family'), strip(h).indexOf('Follow the family') + 300));
    ok('…the skeleton in plain words with the facts marked: "Bullet 1 SIZE: {size} {shape} — fits …", "Bullet 5 DESIGN: Marigold print in {colour} …"', /Bullet 1 SIZE: \{size\} \{shape\} — fits a dining table/.test(strip(h)) && /Bullet 5 DESIGN: Marigold print in \{colour\}/.test(strip(h)) && /<mark class="fy-f">\{size\}<\/mark>/.test(h),
      (strip(h).match(/Bullet 1[^]*?Bullet 2/) || [''])[0]);
    ok('…the copied SKU writes differently: said ("Prepare writes the new child from the family\'s model …")', /data-fy-src/.test(h) && /The SKU you copied \(RTC308-12080\) writes its bullets differently/.test(strip(h)));
    ok('…the options side by side: "6 of 7 children" ✓ the model · "1 of 7 children" with "Use RTC308-12080 as the model"', /data-fy-opts/.test(h) && /✓ the model/.test(h) && /data-fy="model" data-fy-v="RTC308-12080">Use RTC308-12080 as the model/.test(h));
    ok('…"Change family format" offered (unticked)', /data-fy-free(?! checked)/.test(h) && /Change family format/.test(strip(h)));
    C.setClWizard && C.setClWizard(false);
    await C.clPrepare();
    const L = C.getCL();
    const bl = L.ai.bullets.text;
    ok('Prepare: the same 5 headings, in the same order, the same style (CAPS + colon)', headsOf(C, bl).join(' ') === FAM.join(' ') && bl.length === 5, headsOf(C, bl).join(' '));
    ok('…its own colour and size: SIZE: 90x60 Inch Rectangle, INCLUDES: 1 Tablecloth 90x60 Inch, DESIGN: … in Rust Orange', /^SIZE: 90x60 Inch Rectangle — fits a dining table/.test(bl[0]) && /^INCLUDES: 1 Tablecloth 90x60 Inch — folded/.test(bl[2]) && /^DESIGN: Marigold print in Rust Orange — goes with/.test(bl[4]), bl.join(' | '));
    ok('…every other word as the model: MATERIAL and CARE word for word', bl[1] === CAPS('x', 'x', 'x')[1] && bl[3] === CAPS('x', 'x', 'x')[3]);
    ok('…the title in the family\'s order with its own facts: "Ridhi Rust Orange Hand Block Print Rectangle Tablecloth 90x60 Inch"', L.ai.title.text === 'Ridhi Rust Orange Hand Block Print Rectangle Tablecloth 90x60 Inch', L.ai.title.text);
    ok('…the description: the same 3 paragraphs, its own colour and size', L.ai.desc.text.split(/\n\s*\n/).length === 3 && /^A Rust Orange tablecloth, 90 ?x ?60 inches/.test(L.ai.desc.text), L.ai.desc.text);
    const txt = allText(L);
    ok('NO other child\'s colour (Natural Sage, Indigo Blue, Sage Garden, Moss Green) in any field', OTHER_COLOURS.every(c => !new RegExp(c, 'i').test(txt)), OTHER_COLOURS.filter(c => new RegExp(c, 'i').test(txt)));
    ok('NO other child\'s size (120x80, 70) in any field', !/120 ?x ?80|80 ?x ?120|\b70\b/i.test(txt), txt.match(/120 ?x ?80|\b70\b/i));
    ok('within the limits: title ≤ 200, each bullet ≤ 500, search terms ≤ 249 bytes', L.ai.title.text.length <= 200 && bl.every(b => b.length <= 500) && Buffer.byteLength(L.ai.kw.text) <= 249);
    ok('…by our rules (no AI), from the model; the message says the family\'s format', L.fy && L.fy.by === 'rules' && L.fy.model === C.fyFamily().model.m.sku && /Prepared in the family's format \(model RTC30[5-7]/.test(L.msg), L.msg);
    // FY_SHOW=1 node tests/family-format-test.js — the example: the model sibling's bullets and the new child's
    if (process.env.FY_SHOW) { const md = C.fyFamily().model.m; console.log(`\n  MODEL ${md.sku} (${md.va.color} ${md.va.size}):\n    ` + md.bl.join('\n    ') + `\n  ODD ${KIDS[6].sku} (copied):\n    ` + KIDS[6].bl.join('\n    ') + '\n  NEW Rust Orange 90x60:\n    ' + bl.join('\n    ') + '\n    title: ' + L.ai.title.text + '\n'); }
    C.clAiUseAll();
    ok('Use all: the boxes hold the family-format text', C.fyHeadsOf(L.bullets).join(' ') === FAM.join(' ') && L.title === 'Ridhi Rust Orange Hand Block Print Rectangle Tablecloth 90x60 Inch');
    // the rows of this new child (step 3): each against the family
    Object.assign(C.ffS(), { colours: 'Rust Orange', sizes: '90x60\n120x80', prefix: 'RTC', design: '309' });
    const rows = C.ffRows().filter(r => !r.parent);
    const chk = rows.map(r => C.fyRowCheck(r, C.ffRows()));
    ok('step 3 (Existing listing): both rows "Family format ✓" — 90x60 and 120x80 each with only their own size', chk.length === 2 && chk.every(x => x && x.ok), JSON.stringify(chk));
    ok('…the line: "All 2 rows follow the family\'s format (…, 5 headings) ✓"', /All 2 rows follow the family's format \(RTC30[5-7]-[0-9R]+, 5 headings\) ✓/.test(strip(C.fyRowsLine(C.ffRows()))), strip(C.fyRowsLine(C.ffRows())));
    // the compare view: the new row next to the model and one more sibling, headings aligned, the facts marked
    const cmp = C.fyCompareHtml(rows[0], C.ffRows());
    ok('Compare with siblings: the new row next to the model and one more, one line per bullet, headings bold, facts marked', /Compare with siblings/.test(cmp) && (cmp.match(/<th>[^<]*\(model\)<\/th>/g) || []).length === 1 && (cmp.match(/<th>Bullet \d<\/th>/g) || []).length === 5
      && /<b class="fy-hd">SIZE:<\/b> <mark class="fy-f">90x60 Inch<\/mark>/.test(cmp) && /<mark class="fy-f">Rust Orange<\/mark>/.test(cmp), cmp.slice(0, 600));
  }

  console.log('== 2 · the siblings disagree: the majority, or a model picked ==');
  {
    C.fyClick({ dataset: { fy: 'model', fyV: 'RTC308-12080' } });
    const sk = C.fyFamily();
    ok('"Use RTC308-12080 as the model" → the model is RTC308-12080 (picked), its headings "Size – / Material – …"', sk.model.m.sku === 'RTC308-12080' && sk.picked && sk.heads.join(' ') === 'Size – Material – Includes – Care – Design –', sk.heads.join(' '));
    await C.clPrepare();
    const bl = C.getCL().ai.bullets.text;
    ok('Prepare again: written in that format — "Size – 90x60 Inch Rectangle, …", "Design – Marigold print in Rust Orange."', C.fyHeadsOf(bl).join(' ') === 'Size – Material – Includes – Care – Design –' && /^Size – 90x60 Inch Rectangle, fits/.test(bl[0]) && bl[4] === 'Design – Marigold print in Rust Orange.', bl.join(' | '));
    C.getCL().fyModel = ''; C.FY.memo.k = '';
    ok('…the pick undone → the majority again', C.fyFamily().heads.join(' ') === FAM.join(' '));
    C.getCL().fyFree = true;
    ok('"Change family format" ticked → the family is not forced (Prepare as before)', !C.fyActive());
    C.getCL().fyFree = false;
    // a family that breaks a house-style rule: kept, but said
    const f2 = C.fySkeleton([{ sku: 'X1', t: T('Plum', 'Rectangle', '80x120'), bl: CAPS('Plum', 'Rectangle', '80x120'), d: 'd', kw: '', va: { color: 'Plum', size: '80x120' } }], '');
    ok('a family that writes "80x120": kept, flagged "house style says 120x80 … fix the whole family?"', f2.flags.some(f => /The family writes "80x120 Inch" — house style says 120x80 Inch \(bigger first\)\. Kept as the family writes it; fix the whole family\?/.test(f)), f2.flags.join(' | '));
  }

  console.log('== 3 · ✨ AI: follow_family — a changed heading is rejected; an older backend\'s bullets kept to the family ==');
  {
    const good = q => { const d = JSON.parse(q.d); return { title: 'Ridhi Rust Orange Hand Block Print Rectangle Tablecloth 90x60 Inch', bullets: d.model.bullets.map((b, i) => i === 4 ? 'DESIGN: Marigold print in Rust Orange — a warm colour for autumn tables.' : b.replace(/120x80|90x60/g, '90x60').replace(/\b70 Inch Round\b/, '90x60 Inch Rectangle').replace(/Natural Sage|Indigo Blue|Sage Garden/g, 'Rust Orange')),
      description: 'A Rust Orange tablecloth, 90x60 inches, printed by hand.\n\nMachine wash cold.\n\nFrom Ridhi.', kw: 'rectangle tablecloth rust orange hand block print table cover cotton', highlights: 'Rust Orange · 90x60 Inch' }; };
    AIR.status = 'ready'; AIR.tasks = ['title', 'bullets', 'description', 'kw', 'follow_family'];
    AIR.answer.follow_family = q => { const g = good(q); g.bullets[2] = g.bullets[2].replace('INCLUDES:', 'Includes:'); return g; };
    let D = await setup();
    ok('the backend lists follow_family (its status answer) → aiHas', D.aiHas('follow_family'));
    AIR.calls.length = 0;
    let L = await newChild(D, 'RTC305-12080', 'Rust Orange', '90x60');
    const q = AIR.calls.find(x => x.task === 'follow_family');
    const d = q ? JSON.parse(q.d) : {};
    ok('ONE AI question, follow_family, with the skeleton\'s headings, the model\'s text and this child\'s facts (Rust Orange, 90x60 Inch, Rectangle) and the model\'s (was)', AIR.calls.length === 1 && d.heads.join(' ') === FAM.join(' ') && d.model.bullets.length === 5 && d.ours.colour === 'Rust Orange' && d.ours.size === '90x60 Inch' && d.ours.shape === 'Rectangle' && d.was.colour === 'Natural Sage', JSON.stringify(d).slice(0, 400));
    ok('an answer with bullet 3 "Includes:" (not "INCLUDES:") → REJECTED; written by our rules; said', L.fy.note && /rejected: bullet 3 heading "Includes:" vs family "INCLUDES:"/.test(L.fy.note) && L.ai.bullets.by === 'rules' && C.fyHeadsOf(L.ai.bullets.text).join(' ') === FAM.join(' '), L.fy.note);
    AIR.answer.follow_family = good;
    D = await setup();
    L = await newChild(D, 'RTC305-12080', 'Rust Orange', '90x60');
    ok('a good answer (the same headings, its own facts) → kept: ✨ AI, the family\'s headings', !L.fy.note && L.fy.by === 'ai' && L.ai.bullets.by === 'ai' && D.fyHeadsOf(L.ai.bullets.text).join(' ') === FAM.join(' ') && /a warm colour for autumn/.test(L.ai.bullets.text[4]) && /✨ AI/.test(L.msg), L.fy.note || L.msg);
    AIR.answer.follow_family = q => { const g = good(q); g.bullets[0] = g.bullets[0].replace('90x60', '120x80'); return g; };
    D = await setup();
    L = await newChild(D, 'RTC305-12080', 'Rust Orange', '90x60');
    ok('an answer that keeps the model\'s size (120x80) → rejected, our rules', /rejected: .*120x80/.test(L.fy.note || '') && L.ai.bullets.by === 'rules', L.fy.note);
    // an older backend: no follow_family in its status — the usual four questions, bullets with other headings → the family's
    AIR.tasks = null;
    AIR.answer.title = () => ({ title: 'Ridhi Rust Orange Hand Block Print Rectangle Tablecloth 90x60 Inch' });
    AIR.answer.bullets = () => ({ bullets: ['Size: 90x60 Inch Rectangle.', 'Material: cotton.', 'In the box: one tablecloth.', 'Care: wash cold.', 'Design: Rust Orange marigold.'] });
    AIR.answer.description = () => ({ description: 'A Rust Orange tablecloth, 90x60 inches.' });
    AIR.answer.kw = () => ({ kw: 'rectangle tablecloth rust orange cotton' });
    D = await setup();
    AIR.calls.length = 0;
    L = await newChild(D, 'RTC305-12080', 'Rust Orange', '90x60');
    ok('older backend: the usual questions (no follow_family); its bullets had other headings → replaced by the family\'s (our rules), said', !AIR.calls.some(x => x.task === 'follow_family') && AIR.calls.some(x => x.task === 'bullets')
      && L.ai.bullets.by === 'rules' && D.fyHeadsOf(L.ai.bullets.text).join(' ') === FAM.join(' ') && /The AI's bullets were not used: bullet 1 heading "Size:" vs family "SIZE:"/.test(L.fy.note) && L.ai.title.by === 'ai', L.fy.note);
    AIR.status = 'off'; AIR.tasks = null;
  }

  console.log('== 4 · New listing tab: 2 colours × 2 sizes — every row the first child\'s format; a heading changed on one row ==');
  {
    const { setup: wsetup } = require('./stock-import-test.js');
    const N = await wsetup({ tab: 'new' });
    Object.assign(N.cwWb(), { brandName: 'CPC', product: 'Tablecloth', material: '100% Cotton', colours: 'Autumn Vine = 043\nRustic Brown = 040', sizes: '90x60\n120x80', price: '39.99', design: 'Marigold' });
    N.cwSync(); await N.cnGenerate(); await N.cnUse();
    N.getCL().step = 3;
    Object.assign(N.ffS(), { prefix: 'CPC', exempt: true, fulfil: 'FBA' }); N.ffChanged(); await wait(10);
    const base = N.fyBase();
    const rows = () => N.ffRows().filter(r => !r.parent);
    ok('the first child\'s chosen text is the format: its headings', base && base.from === 'first' && base.heads.filter(Boolean).length >= 3, base && base.heads.join(' | '));
    ok('4 rows, every one the same headings as the first', rows().length === 4 && rows().every(r => N.fyHeadsOf(N.ffContent(r).bullets).join('|') === base.heads.join('|')));
    let h = (N.clDraw(), N.el('clPane').innerHTML);
    ok('step 3 says "All 4 rows follow the same format ✓"; each row\'s Check cell "⧉✓"', /All 4 rows follow the same format ✓/.test(strip(h)) && (h.match(/class="fy-tag is-ok"/g) || []).length === 4, (strip(h).match(/All \d rows[^✓]*✓|⚠ \d of \d rows[^—]*/) || [''])[0]);
    // one row's bullet 1 heading changed in its open panel → the question
    const r1 = rows()[1], b0 = N.ffContent(r1).bullets.slice();
    const head0 = N.fyHead(b0[0]).raw, newHead = head0.toUpperCase() === head0 ? 'Hand Printed:' : head0.toUpperCase();
    N.ffSelect(r1.key);
    N.ffInput({ dataset: { ffOver: 'bullets' }, value: [newHead + ' ' + N.fyHead(b0[0]).body].concat(b0.slice(1)).join('\n') });
    ok(`a row's bullet 1 heading "${head0}" → "${newHead}": "Apply this heading to all rows?"`, N.getFF().fyAsk && N.getFF().fyAsk.to === newHead && N.getFF().fyAsk.from === head0, JSON.stringify(N.getFF().fyAsk));
    h = (N.clDraw(), N.el('clPane').innerHTML);
    ok('…asked in the open row: Yes — every row / No — only this row', /data-fy-ask/.test(h) && /Apply this heading to all rows\?/.test(strip(h)) && /data-fy="all"/.test(h) && /data-fy="one"/.test(h));
    N.fyClick({ dataset: { fy: 'all' } });
    ok('Yes → every row\'s bullet 1 starts with the new heading; all 4 rows the same format ✓', rows().every(r => N.ffContent(r).bullets[0].startsWith(newHead + ' ')) && /All 4 rows follow the same format ✓/.test(strip(N.fyRowsLine(N.ffRows()))), rows().map(r => N.ffContent(r).bullets[0].slice(0, 24)).join(' | '));
    // another row: a heading changed, No → only that row, flagged
    const r2 = rows()[2], b2 = N.ffContent(r2).bullets.slice();
    const h2 = N.fyHead(b2[1]).raw, own = 'Fabric:';
    N.ffSelect(r2.key);
    N.ffInput({ dataset: { ffOver: 'bullets' }, value: b2.map((b, i) => (i === 1 ? own + ' ' + N.fyHead(b).body : b)).join('\n') });
    N.fyClick({ dataset: { fy: 'one' } });
    const x2 = N.fyRowCheck(rows()[2], N.ffRows());
    ok(`No → only that row keeps "${own}"; it is flagged as different ("bullet 2 heading "${own}" vs family "${h2}" (kept for this row)")`, !x2.ok && x2.msgs.some(m => m === `bullet 2 heading "${own}" vs family "${h2}" (kept for this row)`) && rows().filter((r, i) => i !== 2).every(r => N.ffContent(r).bullets[1].startsWith(h2)), x2.msgs.join(' | '));
    const chk = N.ffCheck();
    ok('Check rows: a warning (not an error) "Family format: bullet 2 heading …" for that row only', chk.warns.filter(w => /^Family format: bullet 2 heading "Fabric:"/.test(w.msg)).length === 1 && !chk.errs.some(e => /Family format/.test(e.msg)), chk.warns.filter(w => /Family/.test(w.msg)).map(w => w.sku + ' ' + w.msg).join(' | '));
    ok('…the line: "⚠ 1 of 4 rows differs …"; its Check cell "⧉⚠"', /⚠ 1 of 4 rows differs from the same format/.test(strip(N.fyRowsLine(N.ffRows()))) && /fy-tag is-bad/.test((N.clDraw(), N.el('clPane').innerHTML)));
    // another child's colour written into a row → flagged
    const r3 = rows()[3];
    N.ffSelect(r3.key);
    const other = rows().find(r => r.colour !== r3.colour);
    N.ffInput({ dataset: { ffOver: 'desc' }, value: `A ${other.colour} tablecloth for the table.` });
    const x3 = N.fyRowCheck(rows()[3], N.ffRows());
    ok(`another child's colour in a row ("${other.colour}" in ${r3.colour}'s description) → "Another child's fact" warning`, x3.leaks.some(l => l === `the description names ${other.colour} (another child's colour)`) && N.ffCheck().warns.some(w => w.key === r3.key && /^Another child's fact: the description names/.test(w.msg)), x3.leaks.join(' | '));
    const cmpN = N.fyCompareHtml(rows()[0], N.ffRows());
    ok('Compare with siblings (New listing): the row next to two other rows', /Compare with siblings/.test(cmpN) && (cmpN.match(/<th>[A-Z0-9-]+<\/th>/g) || []).length === 2, cmpN.slice(0, 300));
  }

  console.log('== 5 · ListingAI.gs: the follow_family task (deployed by Umesh) ==');
  {
    const gs = fs.readFileSync(path.join(__dirname, '..', '..', 'Pricing-API', 'ListingAI.gs'), 'utf8');
    const G = new Function(gs + '\n;return { AI_SYSTEM, AI_TASKS, aiPageFacts_, aiShapePage_ };')();
    const one = s => s.replace(/'\s*\n\s*'\s*/g, ' ').replace(/\s+/g, ' ');
    const sys = one(G.AI_SYSTEM);
    ok('a page task with its answer shape (title, bullets, description, kw, highlights)', G.AI_TASKS.follow_family && G.AI_TASKS.follow_family.page && Object.keys(G.AI_TASKS.follow_family.schema.properties).join() === 'title,bullets,description,kw,highlights,why');
    ok('the prompt: only the facts change; every heading exactly, in order; never a FACTS.was value', /FOLLOW THE FAMILY \(task follow_family/.test(sys) && /by changing ONLY the facts/.test(sys) && /each starting with exactly its heading from FACTS\.heads in the same order/.test(sys) && /Never add, remove, rename or reorder a heading; never write a FACTS\.was value/.test(sys));
    const f = G.aiPageFacts_('follow_family', 'SP', { d: JSON.stringify({ heads: FAM, model: { title: KIDS[0].t, bullets: KIDS[0].bl, description: KIDS[0].d, kw: KIDS[0].kw }, ours: { colour: 'Rust Orange', size: '90x60 Inch', shape: 'Rectangle' }, was: { colour: 'Natural Sage', size: '120x80' } }) });
    ok('its facts: the headings, the model\'s text (description line breaks kept), ours, was', f.ok && f.facts.heads.join(' ') === FAM.join(' ') && f.facts.model.bullets.length === 5 && /\n\n/.test(f.facts.model.description) && f.facts.ours.colour === 'Rust Orange' && f.facts.was.colour === 'Natural Sage', JSON.stringify(f).slice(0, 300));
    ok('…no colour and no size: refused in plain words (no Claude call)', /Type the new colour or size first/.test(G.aiPageFacts_('follow_family', 'SP', { d: JSON.stringify({ heads: FAM, model: { title: 't', bullets: ['SIZE: a b'] }, ours: {} }) }).reason));
    const ans = bl => G.aiShapePage_('follow_family', { title: 'T', bullets: bl, description: 'd', kw: 'k', highlights: 'h' }, f);
    ok('the answer: a changed heading → refused ("The AI changed the family\'s headings"); the same headings → kept', !ans(['Size: x', 'MATERIAL: x', 'INCLUDES: x', 'CARE: x', 'DESIGN: x']).ok && /changed the family's headings/.test(ans(['Size: x', 'MATERIAL: x', 'INCLUDES: x', 'CARE: x', 'DESIGN: x']).reason)
      && ans(FAM.map(x => x + ' text')).ok && !ans(FAM.slice(0, 4).map(x => x + ' text')).ok);
    ok('the status answer lists the tasks (Sellora asks follow_family only when it is there)', /limitUsd: st\.limit, tasks: Object\.keys\(AI_TASKS\) \}/.test(gs));
  }

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack); process.exit(1); });
