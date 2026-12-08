/* L.M.S → Ranking (src/app/reports/labour-ranking.js). Ravi, 8 Dec 2026: "Person A makes a lampshade in 5 days, Person B a
 * tablecloth in 6 — check each against the ideal for that article + colour, A 50 %, B 70 %, and compare them".
 * Pins: working hours (9–6, Sundays off), each part against the ideal of the same article + colour, article ideal when
 * too few, "data kam", the 40/30/20/10 weights over the parts a department has, the person's pieces-weighted %,
 * escaping and a failed read.   node tests/labour-ranking-test.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = path.join(__dirname, '..', 'src', 'app', 'reports');
const SRC = ['labour-time.js', 'labour-printers.js', 'labour-people.js', 'labour-ranking.js'].map(f => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n');
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; console.log('  PASS ' + name); } else { fail++; console.log('  FAIL ' + name + (extra ? ' — ' + extra : '')); } };

function load(fetchAnswer) {
  const els = {};
  const el = id => els[id] || (els[id] = { id, innerHTML: '', value: '', addEventListener() {} });
  const ctx = { console: { warn() {}, log() {} }, setTimeout: f => { f(); return 0; }, clearTimeout() {}, AbortController: class { constructor() { this.signal = {}; } abort() {} },
    esc: s => String(s == null ? '' : s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c])), nf: v => String(v),
    $: el, ptEmpty: (id, msg) => { el(id).innerHTML = 'EMPTY:' + msg; }, Date, Math,
    auth: { currentUser: { getIdToken: async () => 'token' } }, fetch: fetchAnswer || (async () => ({ ok: true, json: async () => [] })) };
  vm.createContext(ctx);
  vm.runInContext('const LBR = { tab: "rank", from: "2026-12-01", to: "2026-12-07" };\n' + SRC + '\nfunction lbrDraw() { lrkRender(); }\n'
    + ';this.__t = { LRK, LABP, LABPE, lrkWorkHours, lrkCleanJobs, lrkItems, lrkPeople, lrkPartPct, lrkFinal, lrkRender, lrkExport };', ctx);
  return { t: ctx.__t, el };
}
const { t } = load();

console.log('L.M.S ranking');
/* India time = UTC + 5:30. Mon 7 Dec 2026. */
const ist = (day, hh, mm = 0) => Date.parse(`${day}T00:00:00Z`) + ((hh - 5) * 60 + (mm - 30)) * 60000;
ok('working hours inside one day: 10:00 → 13:00 = 3', t.lrkWorkHours(ist('2026-12-07', 10), ist('2026-12-07', 13)) === 3);
ok('before 9 am and after 6 pm do not count: 7:00 → 20:00 = 9', t.lrkWorkHours(ist('2026-12-07', 7), ist('2026-12-07', 20)) === 9);
ok('overnight counts only working hours: Mon 17:00 → Tue 10:00 = 2', t.lrkWorkHours(ist('2026-12-07', 17), ist('2026-12-08', 10)) === 2);
ok('Sunday is off: Sat 17:00 → Mon 10:00 = 2', t.lrkWorkHours(ist('2026-12-05', 17), ist('2026-12-07', 10)) === 2);
ok('handed in before it was issued = 0', t.lrkWorkHours(ist('2026-12-07', 13), ist('2026-12-07', 10)) === 0);

/* A job: one piece, issued at `from`, handed in at `to` (India hours, Mon 7 Dec unless given). */
const job = (person, product, colour, from, to, o = {}) => Object.assign({ person, product, colour, pieces: 1, rejected: 0,
  started: new Date(ist(o.day || '2026-12-07', from)).toISOString(), finished: new Date(ist(o.day || '2026-12-07', to)).toISOString() }, o.raw || {});
const quick = (person, product, colour, n) => Array.from({ length: n }, () => job(person, product, colour, 10, 11));   // 1 working hour a piece
const jobs = t.lrkCleanJobs([
  ...quick('Ideal Lamp', 'Lampshade', 'Yellow Citrine', 8),
  job('Person A', 'Lampshade', 'Yellow Citrine', 10, 12),                        // 2 hrs a piece → 50 % of the 1-hour ideal
  ...quick('Ideal Cloth', 'Tablecloth', 'Asparagus Green', 6).map(j => Object.assign(j, { finished: new Date(ist('2026-12-07', 12)).toISOString() })), // 2 hrs
  job('Person B', 'Tablecloth', 'Asparagus Green', 10, 13, { raw: { pieces: 1, rejected: 0 } }),   // 3 hrs vs 2 → 67 %
  job('Few <x>', 'Quilt', 'Rare Colour', 10, 11),                                // only one quilt job: data kam
]);
const people = t.lrkPeople(t.lrkItems(jobs, [], []));
const who = n => people.find(p => p.person === n);
ok('Person A speed = 50 % of the lampshade + Yellow Citrine ideal', who('Person A').parts.speed === 50, who('Person A').parts.speed);
ok('Person B speed = 67 % of the tablecloth + Asparagus Green ideal', who('Person B').parts.speed === 67, who('Person B').parts.speed);
ok('each is measured against their own article, so B ranks above A', people.indexOf(who('Person B')) < people.indexOf(who('Person A')));
ok('the ideal person scores 100 on speed', who('Ideal Lamp').parts.speed === 100);
ok('stitching has no due date: Time is not counted', who('Person A').parts.time === null);
ok('too little work for an article + colour + article = data kam, no %', who('Few <x>').final === null);
ok('data kam people come last', people[people.length - 1].person === 'Few <x>');

const rare = t.lrkPeople(t.lrkItems(t.lrkCleanJobs([...quick('Ideal Lamp', 'Lampshade', 'Yellow Citrine', 8), job('C', 'Lampshade', 'Pink', 10, 12)]), [], []));
const c = rare.find(p => p.person === 'C').groups[0];
ok('a colour with too few jobs uses the whole article\'s ideal', c.ideal && c.ideal.basis === 'article' && c.parts.speed === 50, JSON.stringify(c.ideal));

ok('quality: 5 % rejects against an ideal of 0 % = 95', t.lrkPartPct('quality', 'Stitching', 5, 0) === 95);
ok('a part never goes above 100', t.lrkPartPct('speed', 'Stitching', 0.5, 1) === 100 && t.lrkPartPct('quantity', 'Stitching', 30, 10) === 100);
ok('cutting speed is higher-is-better (pieces a day): 50 of ideal 100 = 50', t.lrkPartPct('speed', 'Cutting', 50, 100) === 50);
ok('final = 40/30/20/10 weights: 50, 100, 25, — → (2000+3000+500)/90 = 61', t.lrkFinal({ speed: 50, quality: 100, quantity: 25, time: null }) === 61);
ok('final over speed alone = speed', t.lrkFinal({ speed: 70, quality: null, quantity: null, time: null }) === 70);
ok('final with nothing measured = null', t.lrkFinal({ speed: null, quality: null, quantity: null, time: null }) === null);

const delivery = (printer, day, due) => ({ printer, kind: 'cut', fabric: 'Cotton', colour: 'Blue', product: 'Napkin', orderDate: '2026-12-01', due, deliveredOn: day, delivered: 10 });
const printers = t.lrkPeople(t.lrkItems([], [...Array.from({ length: 5 }, () => delivery('Fast', '2026-12-03', '2026-12-05')),
  ...Array.from({ length: 2 }, () => delivery('Late', '2026-12-07', '2026-12-05'))], []));
const late = printers.find(p => p.person === 'Late');
ok('printers: Time = deliveries on or before the due date (0 of 2 = 0)', late.parts.time === 0);
ok('printers: speed against the same article + kind + colour (2 days vs 6 = 33)', late.parts.speed === 33, late.parts.speed);
ok('printers: quality is not counted yet', late.parts.quality === null);

const qc = t.lrkPeople(t.lrkItems([], [], [{ dept: 'QC', person: 'Q', product: 'P', colour: 'C', day: '2026-12-01', pieces: 100, rejected: 0, waste: null },
  { dept: 'QC', person: 'Q', product: 'P', colour: 'C', day: '2026-12-02', pieces: 100, rejected: 0, waste: null },
  { dept: 'Stitching', person: 'S', product: 'P', colour: 'C', day: '2026-12-02', pieces: 9, rejected: 0, waste: null }]));
ok('the people list gives QC and cutting days, not stitching (stitching comes from jobs)', qc.length === 1 && qc[0].dept === 'QC');

const mixed = t.lrkPeople(t.lrkItems(t.lrkCleanJobs([...quick('Ideal Lamp', 'Lampshade', 'Yellow Citrine', 8), ...quick('Ideal Cloth', 'Tablecloth', 'Blue', 8),
  job('M', 'Lampshade', 'Yellow Citrine', 10, 12, { raw: { pieces: 1 } }), ...Array.from({ length: 3 }, () => job('M', 'Tablecloth', 'Blue', 10, 11))]), [], []));
const m = mixed.find(p => p.person === 'M');
ok('a person\'s speed % is their articles\' %, weighted by pieces: (50×1 + 100×3) / 4 = 88', m.parts.speed === 88, m.parts.speed);
ok('the main work is the article with most pieces', m.main.product === 'Tablecloth');

const file = t.lrkExport(people);
ok('Excel: one row per person + article + colour, every column filled in', file.rows.length === people.reduce((s, p) => s + p.groups.length, 0)
  && file.rows.every(r => r.length === file.cols.length));

(async () => {
  const shown = load(async () => ({ ok: true, json: async () => [] }));
  shown.t.LRK.jobs = jobs; shown.t.LABP.rows = []; shown.t.LABPE.rows = [];
  shown.t.lrkRender();
  const html = shown.el('lbrBody').innerHTML;
  ok('the table shows people, best first, and escapes names', html.indexOf('Ideal Lamp') < html.indexOf('Person A') && html.includes('Few &lt;x&gt;') && !html.includes('Few <x>'));
  const bad = load(async () => ({ ok: false, status: 401, text: async () => 'permission denied' }));
  await bad.t.lrkRender();
  await new Promise(r => setImmediate(r));
  ok('a failed read shows the reason and Try again', /Could not load L\.M\.S ranking/.test(bad.el('lbrBody').innerHTML) && /lrkRetry/.test(bad.el('lbrBody').innerHTML), bad.el('lbrBody').innerHTML.slice(0, 120));

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
