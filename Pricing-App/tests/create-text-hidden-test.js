/* Create Listing — Bullet points, Description, Item Highlights and Search keywords HIDDEN FOR NOW (the team, 2 Dec 2026), the Title kept:
 *   Step 2 / Prepare: the Title only (no AI question, no box for the other four)
 *   the rows: no boxes for them; the flat file: their columns empty (a Full Update of a listing Amazon has keeps Amazon's own text)
 *   never red, never required, never checked (Listing Rules bullets / description / 250 bytes, family format)
 *   one switch: FF_TEXT.off (false brings everything back)
 *   node tests/create-text-hidden-test.js */
const fs = require('fs'), path = require('path');
const { setup } = require('./stock-import-test.js');
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; console.log('  PASS ' + name); } else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? ' — ' + String(extra).slice(0, 900) : '')); } };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const wait = ms => new Promise(r => setTimeout(r, ms));
const click = (C, d) => C.cwClick({ dataset: d, disabled: false });
const TEXT = /^(bullet_point|product_description|generic_keyword|title_differentiation)/;

(async () => {
  console.log('== the switch ==');
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', 'listing', 'flat-file.js'), 'utf8');
  ok('in the app the four texts are hidden: const FF_TEXT = { off: true }', /const FF_TEXT = \{ off: true \};/.test(src));

  const C = await setup({ tab: 'new' });
  C.FF_TEXT.off = true;
  const tpl = C.getFF().tpl.TABLECLOTH;
  const col = re => tpl.cols.find(c => re.test(c.name));
  const name = re => (col(re) || {}).name;
  const textCols = tpl.cols.filter(c => TEXT.test(c.name) && !/A2Q3Y263D00KWC|A1AM78C64UM0Y8/.test(c.name));
  ok('the real TABLECLOTH template has these columns (bullets, description, keywords, highlights)', ['bullet_point', 'product_description', 'generic_keyword', 'title_differentiation'].every(b => textCols.some(c => c.name.startsWith(b))), textCols.map(c => c.name).slice(0, 4));

  console.log('== Step 2 / Prepare: the Title only ==');
  Object.assign(C.cwWb(), { brandName: 'CPC', product: 'Tablecloth', material: '100% Cotton', colours: 'Autumn Vine = 043\nRustic Brown = 040', sizes: '132 Round\n90x60', price: '39.99', design: 'MariGold' });
  C.cwSync(); await C.cnGenerate();
  let h = (C.clDraw(), C.el('clPane').innerHTML);
  const gen = h.slice(h.indexOf('id="cnGen"'));
  ok('New listing: the Title options are there', /<b>Title<\/b>/.test(gen) && /name="cnTitle"/.test(gen));
  ok('…no Bullet points, Item Highlights, Description or Search keywords in the card', !/<b>Bullet points<\/b>|<b>Item Highlights<\/b>|<b>Description<\/b>|<b>Search keywords<\/b>|data-cn-tick/.test(gen), strip(gen).slice(0, 300));
  ok('…"Use selected" puts the title in', /Puts the picked title in the listing\. Nothing is sent\./.test(gen));
  await C.cnUse();
  ok('…used: the title is in the listing; Step 2 done', !!C.getCL().title && C.cwStepState().s2, C.getCL().title);
  ok('Existing listing: Prepare asks / writes the Title only (clAiFields)', JSON.stringify(C.clAiFields()) === JSON.stringify([['title', 'title']]));
  {
    const L = C.getCL(), keep = { mode: L.mode, ai: L.ai, src: L.src };
    L.mode = 'clone'; L.src = 'CPC043-6R';
    L.ai = { title: { text: 'CPC Autumn Vine Hand Block Print Round Tablecloth 132 Inch', by: 'rules', fixed: [], left: [] }, bullets: { text: ['B1'], by: 'rules', fixed: [], left: [] }, desc: { text: 'D', by: 'rules', fixed: [], left: [] }, kw: { text: 'k', by: 'rules', fixed: [], left: [] } };
    const w = C.cwWriteHtml();
    ok('…its card shows the Title, never Bullet points / Description / Search terms', /<div class="cw-sub">Title<\/div>/.test(w) && !/<div class="cw-sub">(Bullet points|Description|Search terms)<\/div>/.test(w), strip(w).slice(0, 200));
    Object.assign(L, keep);
  }
  await click(C, { cw: 'next' });
  ok('step 3', C.getCL().step === 3, C.getCL().step);
  Object.assign(C.ffS(), { prefix: 'CPC', parentSku: 'CPC043-P', exempt: true, fulfil: 'FBA' }); C.ffMakeSkus();
  // text that would break every rule if it were checked: 3 bullets, a short description, 329 bytes of search words
  Object.assign(C.getCL(), { bullets: ['One.', 'Two.', 'Three.'], desc: 'Short.', kw: Array.from({ length: 47 }, (x, i) => 'wordy' + i).join(' ') });
  C.ffChanged(); await wait(5);
  const rows = () => C.ffRows(), kids = () => rows().filter(r => !r.parent), par = () => rows().find(r => r.parent);
  const cells = r => C.ffCells(r, tpl, {}, par().sku);
  const at = (r, re) => cells(r)[tpl.cols.findIndex(c => re.test(c.name))];

  console.log('== the rows: no boxes for them ==');
  C.ffSelect(kids()[0].key);
  const ed = C.ffEditorHtml(rows());
  ok('the open row: its Title box, no Bullet points / Description / Search terms / Item Highlights boxes', /data-ff-over="title"/.test(ed) && !/data-ff-over="(bullets|desc|kw|hl)"/.test(ed), ed.match(/data-ff-over="[a-z]+"/g));
  h = (C.clDraw(), C.el('clPane').innerHTML);
  ok('the rows\' help says the title only', /Each row gets the chosen title with its own colour, size and shape/.test(strip(h)));
  ok('no family-format line or tags in the rows (they judge bullets)', !/data-fy-rows|fy-tag/.test(h));

  console.log('== the flat file: their columns empty, the Title kept ==');
  ok('every child: the title written', kids().every(r => /Tablecloth/.test(at(r, /^item_name/))), kids().map(r => at(r, /^item_name/)));
  ok('every row (the parent too): bullets, description, keywords, highlights EMPTY', rows().every(r => textCols.every(c => cells(r)[tpl.cols.indexOf(c)] === '')), rows().map(r => textCols.map(c => cells(r)[tpl.cols.indexOf(c)]).filter(Boolean).length));
  ok('…not red, not asked (Excel would mark Bullet Point / Product Description red)', kids().every(r => { const v = {}; cells(r).forEach((x, j) => { v[tpl.cols[j].i] = x; }); return !C.ffRedUs(tpl, v).us.some(x => textCols.some(c => c.i === x.i)); }) && textCols.every(c => !C.ffNeed(kids()[0], c, C.ffConcept(c.name), { tpl, vals: {} })));
  const n = C.ffNeedOf(kids()[0], rows());
  ok('…the row\'s count leaves them out ("Required 7/7", no Bullet Point / Product Description missing)', !n.req[2].concat(n.cond[2]).some(l => /Bullet|Description|Keyword|Highlight/i.test(l)), C.ffNeedWords(n) + ' ' + n.req[2].concat(n.cond[2]).join(', '));

  console.log('== Check rows: never checked ==');
  let chk = C.ffCheck();
  const textMsg = /bullet|description|search terms|bytes|Family format|Another child|Item Highlights/i;
  ok('3 bullets, a 6-character description, 329 bytes of search words: no error, no warning about them', !chk.errs.concat(chk.warns).some(e => textMsg.test(e.msg) || /^(Bullets|Description|Search terms|Text|Family)$/.test(e.col)), chk.errs.concat(chk.warns).filter(e => textMsg.test(e.msg)).map(e => e.msg).slice(0, 3).join(' | '));
  // everything else typed: 0 red cells, the file read like Excel too
  C.ffInput({ dataset: { ffFill: name(/^style\[/) }, value: 'Farmhouse', tagName: 'SELECT' });
  C.ffInput({ dataset: { ffFill: name(/^pattern\[/) }, value: 'Floral', tagName: 'SELECT' });
  ['132 round', '90x60'].forEach(z => [[/^item_package_dimensions.*length\.value$/, '24'], [/^item_package_dimensions.*width\.value$/, '16'], [/^item_package_dimensions.*height\.value$/, '3'], [/^item_weight.*#1\.value$/, '2.5']].forEach(([re, v]) => C.ffInput({ dataset: { ffFz: name(re) + '|' + z }, value: v })));
  chk = C.ffCheck();
  ok('Check rows: no error, 0 red cells (bullets and description empty)', !chk.errs.length && chk.red === 0, chk.red + ' ' + chk.errs.map(e => e.msg).slice(0, 4).join(' | '));
  const x = await C.ffBuildXlsx();
  const rc = await C.ffRedCellsOfFile(x.bytes);
  ok('the downloaded .xlsm read like Excel: 0 red cells', rc.rules && rc.red.length === 0, rc.red.slice(0, 6).map(r => `row ${r.r} ${r.sku} ${r.label}`).join(' · '));
  const txt = C.ffBuildTxt().text.split('\r\n'), head = txt.find(l => l.startsWith('contribution_sku#1.value')).split('\t');
  const line = txt.find(l => l.split('\t')[0] === kids()[0].sku).split('\t');
  ok('the .txt: the title there, every bullet / description / keyword / highlight column empty', /Tablecloth/.test(line[head.findIndex(hh => /^item_name/.test(hh))]) && head.every((hh, j) => !TEXT.test(hh) || line[j] === ''));

  console.log('== an imported Full Update keeps Amazon\'s own text (an empty cell would wipe it) ==');
  const bcol = col(/^bullet_point.*#1\.value$/), dcol = col(/^product_description/);
  const now = { known: true, title: 'T', bullets: ['Amazon bullet 1', 'Amazon bullet 2'], desc: 'Amazon description', kw: 'amazon words', hl: '', imgs: [], va: {} };
  const imp = action => ({ imp: { sku: 'X' }, asin: 'B0TEST0001', action, over: {} });
  ok('Full Update of a listing Amazon has: Amazon\'s bullet / description written back', C.ffImpCell(imp('full'), C.ffConcept(bcol.name), bcol, '', now, '', {}) === 'Amazon bullet 1' && C.ffImpCell(imp('full'), C.ffConcept(dcol.name), dcol, '', now, '', {}) === 'Amazon description');
  ok('Partial Update: empty (Amazon keeps its own)', C.ffImpCell(imp('partial'), C.ffConcept(bcol.name), bcol, '', now, '', {}) === '');
  ok('a new listing (no ASIN): empty', C.ffImpCell({ imp: { sku: 'Y' }, asin: '', action: 'full', over: {} }, C.ffConcept(bcol.name), bcol, '', now, '', {}) === '');

  console.log('== the switch brings them back ==');
  C.FF_TEXT.off = false; C.getFF().memo.k = ''; C.getFF().cmemo.clear();
  ok('FF_TEXT.off = false → the bullets are written again, the boxes are back', at(kids()[0], /^bullet_point.*#1\.value$/) === 'One.' && /data-ff-over="bullets"/.test(C.ffEditorHtml(rows())) && C.clAiFields().length === 4, at(kids()[0], /^bullet_point.*#1\.value$/));
  chk = C.ffCheck();
  ok('…and checked again (3 bullets → "5 or more")', chk.warns.some(w => /Listing Rules: 3 bullet points — 5 or more/.test(w.msg)));

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH', e && e.stack || e); process.exit(1); });
