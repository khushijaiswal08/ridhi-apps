/* ================= LISTING · CREATE LISTING — FOLLOW THE FAMILY (2 Dec 2026) =================
 * Every new child of a family is written in ONE family format — its siblings' title shape, bullet headings (their exact text, style, order),
 * description structure, Item Highlights and search terms; only its own facts change (colour, size, shape, pattern, pack).
 *   1 LEARN (Existing listing tab): the children of the copied SKU's parent — the listing cache (by parent SKU and Listing Health's parent
 *     ASIN), else read from Amazon (?lfix=get, read-only). Per field the MAJORITY form ("6 of 7 children use this"); siblings that disagree
 *     are shown side by side, any of them can be picked as the model ("Use RTC305-12080 as the model"). The skeleton in plain words, the
 *     parts that change marked: Bullet 1  SIZE: {size} {shape} — …
 *   2 WRITE: Prepare writes from the model sibling — its text, with only the model's colour / size / shape swapped for the new child's (the
 *     same swap as every Create Listing row: listing-ai.js aiTitleAutoFix / aiTextSwap); every heading kept exactly (never added, removed,
 *     renamed or reordered unless "change family format" is ticked); another child's colour or size left in the text is flagged.
 *   3 AI: when the backend has the task (its status lists follow_family — ListingAI.gs, deployed by Umesh), ✨ asks follow_family with the
 *     skeleton, the model's text and this child's facts; an answer with other headings / order is REJECTED and our rules write it. Until
 *     then the usual AI tasks answer and any bullets with other headings are replaced by our rules' (the family's).
 *   4 NEW LISTING tab: the first child's chosen text is the family's format — every colour × size row is written from it ("All 4 rows follow
 *     the same format ✓"); a row's bullet heading changed → "Apply this heading to all rows?" (Yes = every row / No = only this row, flagged).
 *   5 STEP 3: per row "Family format ✓" or "⚠ differs: bullet 3 heading 'Includes' vs family 'INCLUDES:'", "Compare with siblings" (the row
 *     next to 1–2 siblings, headings aligned, the facts marked); Check rows warns (never blocks): another heading / order, a missing heading,
 *     another child's fact in the row.
 * Every name starts with fy / FY. */

const FY_READ_MAX = 8;                 // siblings read from Amazon when the listing cache has none of them (read-only)
const FY_FACT_KEYS = ['colour', 'size', 'shape', 'pattern'];
let FY = { memo: { k: '', v: null } };

const fyEsc = s => String(s == null ? '' : s).replace(/[<>&"']/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[ch]));
const fyBl = bl => (Array.isArray(bl) ? bl : []).map(x => String(x == null ? '' : x).trim()).filter(Boolean);
const fyHlOf = m => (Array.isArray(m && m.hl) ? m.hl.join(' ') : String((m && m.hl) || '')).trim();

/* ----- 1. A BULLET'S HEADING: "SIZE:", "Size –", "📏 SIZE |", "Hand block printed:" — its exact text, style and the sentence after it ----- */
// [symbols / emoji] WORDS [: | – — -] body — at most 5 words, a dash only as " – " / "—"
const FY_HEAD_RE = /^([^\p{L}\p{N}]*?)(\p{L}[\p{L}\p{N}&'’/+.]*(?: [\p{L}\p{N}&'’/+.]+){0,4}?)(\s*[:|]\s*|\s+[-–—]\s+|\s*[–—]\s*)(?=\S)/u;
/** → { raw (the heading as written: "SIZE:"), word ("SIZE"), key ("size"), style: CAPS | Title | text, body } or null (no heading). */
function fyHead(b) {
  const s = String(b == null ? '' : b).replace(/^\s+/, '');
  const m = s.match(FY_HEAD_RE);
  if (!m) return null;
  const word = m[2], body = s.slice(m[0].length);
  if (body.length < 3) return null;
  const caps = word === word.toUpperCase() && /\p{Lu}/u.test(word);
  return { raw: (m[1] + word + m[3]).replace(/\s+$/, ''), word, key: word.toLowerCase().replace(/\s+/g, ' '), style: caps ? 'CAPS' : /^\p{Lu}/u.test(word) ? 'Title' : 'text', body };
}
const fyHeadsOf = bl => fyBl(bl).map(b => (fyHead(b) || { raw: '' }).raw);
// the same heading put on another sentence ("Includes: …" → "INCLUDES: …")
function fyReHead(b, head) { const h = fyHead(b); return `${head} ${(h ? h.body : String(b || '')).replace(/^\s+/, '')}`; }

/* ----- the facts of a child, and its text with them marked as {colour} {size} {shape} {pattern} ----- */
function fyFactsOf(m) {
  const va = (m && m.va) || {};
  const size = String(va.size || '');
  let shape = String(va.item_shape || '');
  if (!shape && typeof aiNums === 'function') { const n = aiNums(size); shape = /round/i.test(size) || n.length === 1 ? 'Round' : n.length === 2 && n[0] === n[1] ? 'Square' : n.length === 2 ? 'Rectangle' : ''; }
  return { sku: (m && m.sku) || '', colour: String(va.color || ''), size, shape, pattern: String(va.pattern || va.pattern_name || '') };
}
const fyNumsOf = z => (z.one ? [z.a] : z.c == null ? [z.a, z.b] : [z.a, z.b, z.c]);
// a text's sizes, round ones too ("90 Inch", 90")
const fySizesIn = s => (typeof hTitleSizes === 'function' ? hTitleSizes(String(s || ''), false).concat(hTitleSizes(String(s || ''), true).filter(x => x.one)) : []);
function fySameSize(zn, n) {
  if (!n.length || typeof aiSameNums !== 'function') return false;
  return aiSameNums(zn, n) || (n.length === 1 && zn.every(x => x === n[0]));
}
/** A text with this child's facts marked: "SIZE: {size} {shape} — fits …". */
function fyGeneral(text, f) {
  let s = String(text == null ? '' : text);
  if (!s || !f) return s;
  if (f.colour && typeof aiWordRe === 'function') s = s.replace(aiWordRe(f.colour, 'gi'), (m, p) => p + '{colour}');
  if (f.pattern && typeof aiWordRe === 'function') s = s.replace(aiWordRe(f.pattern, 'gi'), (m, p) => p + '{pattern}');
  const n = typeof aiNums === 'function' ? aiNums(f.size) : [];
  if (n.length) fySizesIn(s).forEach(z => { if (fySameSize(fyNumsOf(z), n)) s = s.split(z.text).join('{size}'); });
  if (typeof AI_SHAPE_RE !== 'undefined') s = s.replace(new RegExp(AI_SHAPE_RE.source, 'gi'), '{shape}');
  return s;
}
const fyParas = d => String(d || '').split(/\n\s*\n|\n|<br\s*\/?>/i).map(x => x.trim()).filter(Boolean);

/* ----- the family: the copied SKU's siblings (the listing cache; Listing Health's parent ASIN; read from Amazon) ----- */
function fyKids() {
  const b = CL.brand, ps = CL.parentSku, pa = CL.parentAsin;
  if (!ps && !pa) return [];
  const out = new Map();
  const add = m => { if (m && m.sku && m.lvl !== 'parent' && (m.t || fyBl(m.bl).length)) out.set(m.sku, m); };
  try {
    if (ps && typeof LM !== 'undefined' && LM.list && LM.list[b] && typeof lmGet === 'function' && lmOk(b)) LM.list[b].forEach((raw, sku) => { if (raw && raw.psku === ps) add(lmGet(sku, b)); });
  } catch (e) { /* Listing Health's family next */ }
  if (typeof clFamily === 'function') { try { clFamily().forEach(add); } catch (e) { /* the cache's */ } }
  (CL.fyRead || []).forEach(add);
  return [...out.values()].sort((x, y) => String(x.sku).localeCompare(String(y.sku)));
}
/** Siblings Listing Health knows (same parent ASIN) that the listing cache does not hold: read from Amazon (read-only), at most 8. */
async function fyLoad() {
  const b = CL.brand, pa = CL.parentAsin;
  if (!pa || typeof baCall !== 'function') return 0;
  const have = new Set(fyKids().map(m => m.sku));
  const miss = ((typeof HEALTH !== 'undefined' && HEALTH[b] && HEALTH[b].rows) || []).filter(r => r.parent === pa && r.sku && !have.has(r.sku)).slice(0, FY_READ_MAX);
  if (!miss.length) return 0;
  CL.fyBusy = true;
  let n = 0;
  for (const r of miss) {
    try {
      const x = await baCall({ lfix: 'get', brand: b, sku: r.sku });
      if (x && x.ok && x.attributes && typeof clFromAmazon === 'function') {
        const m = clFromAmazon(r.sku, b, x);
        CL.fyRead = (CL.fyRead || []).concat([{ sku: m.sku, t: m.t, bl: fyBl(m.bl), d: String(m.d || '').slice(0, 2400), kw: m.kw, hl: [], va: m.va, psku: m.psku || CL.parentSku, lvl: 'child', amz: true }]);
        n++;
      }
    } catch (e) { /* that sibling stays unknown */ }
  }
  CL.fyBusy = false;
  FY.memo.k = '';
  if (typeof clDraw === 'function') clDraw();
  return n;
}
/** After a copy: a new family — no model picked, nothing read yet; the siblings the cache does not hold are read from Amazon. */
function fyAfterClone() {
  Object.assign(CL, { fyModel: '', fyRead: [], fy: null, fyHeads: null, fyHl: '', fyBusy: false });
  FY.memo.k = '';
  if (CL.parentAsin && typeof baCall === 'function') fyLoad();
}

/* ----- 2. THE FAMILY SKELETON: the majority form, the model sibling ----- */
/** → { n, rows, groups: [{ heads, rows }] (most children first), model (a row: { m, f, bl, heads }), heads, title, desc, bullets, hl, kw,
 *  picked, flags } or null (no sibling with text). */
function fySkeleton(kids, pick) {
  const rows = kids.map(m => { const f = fyFactsOf(m), bl = fyBl(m.bl); return { m, f, bl, heads: bl.map(b => (fyHead(b) || { raw: '' }).raw), title: fyGeneral(m.t, f), desc: fyGeneral(m.d, f) }; }).filter(r => r.bl.length || r.m.t);
  if (!rows.length) return null;
  const groups = new Map();
  rows.forEach(r => { const k = r.heads.join('\u0001') + '#' + r.bl.length; const g = groups.get(k) || { heads: r.heads, n: r.bl.length, rows: [] }; g.rows.push(r); groups.set(k, g); });
  const gl = [...groups.values()].sort((a, b) => b.rows.length - a.rows.length || b.heads.filter(Boolean).length - a.heads.filter(Boolean).length || b.n - a.n);
  let model = pick ? rows.find(r => r.m.sku === pick) : null;
  const picked = !!model;
  if (!model) {
    const g0 = gl[0];
    model = g0.rows.find(r => r.m.sku === CL.src) || g0.rows.slice().sort((a, b) => (b.m.amz ? 0 : 1) - (a.m.amz ? 0 : 1) || String(b.m.d || '').length - String(a.m.d || '').length)[0];
  }
  const group = gl.find(g => g.rows.includes(model));
  const same = k => rows.filter(r => r[k] === model[k]).length;
  return { n: rows.length, rows, groups: gl, model, group, picked, heads: model.heads.slice(), title: { tpl: model.title, same: same('title') },
    desc: { tpl: model.desc, same: same('desc'), paras: fyParas(model.m.d).map(p => fyGeneral(p, model.f)) },
    bullets: model.bl.map(b => { const h = fyHead(b); return { head: h ? h.raw : '', body: fyGeneral(h ? h.body : b, model.f) }; }),
    hl: fyGeneral(fyHlOf(model.m), model.f), kw: fyGeneral(model.m.kw, model.f), flags: fyStyleFlags(model) };
}
/** House style the family breaks (kept — the family's format wins — but said): a size written smaller-first. */
function fyStyleFlags(model) {
  const out = [];
  if (typeof lrSizeBigFirst !== 'function') return out;
  const texts = [model.m.t].concat(model.bl, [model.m.d]);
  const seen = new Set();
  texts.forEach(t => { try { (lrSizeBigFirst(String(t || '')).fixed || []).forEach(x => { if (!seen.has(x.from)) { seen.add(x.from); out.push(`The family writes "${x.from}" — house style says ${x.to} (bigger first). Kept as the family writes it; fix the whole family?`); } }); } catch (e) { /* not judged */ } });
  return out;
}
/** The family of the SKU being copied, worked out once per copy / model / cache version. */
function fyFamily() {
  if (CL.mode === 'new') return null;
  const k = [CL.brand, CL.parentSku, CL.parentAsin, CL.src, CL.fyModel, (CL.fyRead || []).length, typeof lmVersion === 'function' ? lmVersion() : 0].join('|');
  if (FY.memo.k === k) return FY.memo.v;
  let v = null;
  try { v = fySkeleton(fyKids(), CL.fyModel); } catch (e) { v = null; }
  FY.memo = { k, v };
  return v;
}
// the family's format is followed (Existing listing, a sibling with bullets, not "change family format")
const fyActive = () => { if (CL.mode === 'new' || CL.fyFree) return false; const sk = fyFamily(); return !!(sk && sk.model && sk.model.bl.length); };

/* ----- 3. WRITE THE NEW CHILD: the model sibling's text, only the facts swapped; the headings exactly; another child's fact flagged ----- */
/** The family's headings back on a list of bullets (a fix or the AI may change one): → { value, fixed: [] }. */
function fyKeepHeads(bl, heads) {
  const fixed = [];
  const value = fyBl(bl).map((b, i) => {
    const want = heads[i];
    if (!want) return b;
    const h = fyHead(b);
    if (h && h.raw === want) return b;
    fixed.push(`bullet ${i + 1}: heading "${h ? h.raw : '(none)'}" → "${want}" (the family's)`);
    return fyReHead(b, want);
  });
  return { value, fixed };
}
/** What is wrong with a written text against the skeleton's headings: '' (fine) or the first difference in words. */
function fyHeadsDiffer(bl, heads) {
  const got = fyHeadsOf(bl);
  if (got.length !== heads.length) return `${got.length} bullets — the family has ${heads.length}`;
  for (let i = 0; i < heads.length; i++) if (heads[i] && got[i] !== heads[i]) return `bullet ${i + 1} heading "${got[i] || '(none)'}" vs family "${heads[i]}"`;
  return '';
}
/** Another child's colour or size in a text: [ 'bullet 2 names Sage Garden (another child\'s colour)', … ]. me: { colour, size }; others: { colours, sizes }. */
function fyLeaks(c, me, others) {
  const out = [];
  if (!c || typeof aiWordRe !== 'function') return out;
  const texts = [['the title', c.title]].concat(fyBl(c.bullets).map((b, i) => [`bullet ${i + 1}`, b]), [['the description', c.desc], ['the search terms', c.kw], ['Item Highlights', c.hl]]);
  const myN = typeof aiNums === 'function' ? aiNums(me.size) : [];
  texts.forEach(([where, t]) => {
    const s = String(t || '');
    if (!s) return;
    others.colours.forEach(col => {
      // one word ("Natural"): only as a name (capitalised); two or more: any case
      const re = /\s/.test(col.trim()) ? aiWordRe(col, 'i') : aiWordRe(col, '');
      if (re.test(s)) out.push(`${where} names ${col} (another child's colour)`);
    });
    fySizesIn(s).forEach(z => {
      const zn = fyNumsOf(z);
      if (fySameSize(zn, myN)) return;
      if (others.sizes.some(n => fySameSize(zn, n))) out.push(`${where} names ${z.text} (another child's size)`);
    });
  });
  return [...new Set(out)];
}
// the other children's colours and sizes (the family's live children and the other rows), never this child's own
function fyOthers(me, more) {
  const myC = String(me.colour || '').trim(), myN = typeof aiNums === 'function' ? aiNums(me.size) : [];
  const cols = new Map(), sizes = [];
  const all = (CL.mode === 'new' ? [] : (fyFamily() || { rows: [] }).rows.map(r => r.f)).concat(more || []);
  all.forEach(f => {
    const col = String(f.colour || '').trim();
    if (col && myC && !(typeof aiHasPhrase === 'function' && (aiHasPhrase(myC, col) || aiHasPhrase(col, myC)))) cols.set(col.toLowerCase(), col);
    const n = typeof aiNums === 'function' ? aiNums(f.size) : [];
    if (n.length && !fySameSize(n, myN) && !(myN.length && fySameSize(myN, n)) && !sizes.some(x => x.join() === n.join())) sizes.push(n);
  });
  return { colours: [...cols.values()], sizes };
}
// the bullets padded to Create Listing's 5 boxes
const fyPad = bl => fyBl(bl).concat(['', '', '', '', '']).slice(0, Math.max(5, fyBl(bl).length));
/** ✨ PREPARE with a family: the model sibling's text is the source (its colour / size / shape swapped for the new child's); ✨ follow_family
 *  when the backend has it (else the usual AI questions, their bullets kept to the family's headings); our rules otherwise. */
async function fyPrepare() {
  const sk = fyFamily();
  if (!sk) return typeof clAiWrite === 'function' ? clAiWrite({ prep: true }) : null;
  const md = sk.model.m, mf = sk.model.f;
  // the model sibling is what the new child is written from: its text, its colour / size (what the swap replaces)
  Object.assign(CL, { srcTitle: md.t || '', srcColour: mf.colour, srcSize: mf.size, title: md.t || '', bullets: fyPad(md.bl), desc: md.d || '', kw: md.kw || '' });
  if (typeof clF === 'function') clF.k = '';
  const heads = fyFamHeads(sk);
  const info = { model: md.sku, by: 'rules', note: '', fixedHeads: [] };
  const aiFam = typeof aiOn === 'function' && aiOn() && typeof aiHas === 'function' && aiHas('follow_family');
  // the rules' text (always: the fallback, and what a rejected AI answer is replaced by)
  await clAiWrite({ prep: true, rules: true });
  const rules = JSON.parse(JSON.stringify(CL.ai || {}));
  if (aiFam) {
    CL.busy = 'prep';
    const r = await fyAiAsk(sk, heads);
    if (r.ok) { info.by = 'ai'; }
    else { CL.ai = rules; info.note = r.why; }
  } else if (typeof aiOn === 'function' && aiOn()) {
    // the backend without follow_family yet: the usual AI questions; bullets with other headings → our rules' (the family's)
    await clAiWrite({ prep: true });
    const b = CL.ai.bullets;
    if (b && !b.err && b.by === 'ai') {
      const diff = fyHeadsDiffer(b.text, heads);
      if (diff) { CL.ai.bullets = rules.bullets; info.note = `✨ The AI's bullets were not used: ${diff} — the family's format is kept (written by our rules).`; }
    }
    info.by = 'ai';
  }
  // the headings exactly as the family writes them (a fix may have touched one)
  const bl = CL.ai.bullets;
  if (bl && !bl.err && Array.isArray(bl.text)) { const kh = fyKeepHeads(bl.text, heads); bl.text = kh.value; info.fixedHeads = kh.fixed; }
  // another child's colour or size left in the text: flagged on its field (said with its checks)
  const me = { colour: CL.colour, size: CL.size };
  const others = fyOthers(me, []);
  [['title', 'title'], ['bullets', 'bullets'], ['desc', 'desc'], ['kw', 'kw']].forEach(([f, k]) => {
    const s = CL.ai[f];
    if (!s || s.err) return;
    const leaks = fyLeaks({ [k]: s.text }, me, others);
    if (leaks.length) s.left = [...new Set((s.left || []).concat(leaks))];
  });
  // Item Highlights: the model's, the facts swapped
  const hl0 = fyHlOf(md);
  CL.fyHl = '';
  if (hl0) { try { const F = typeof clF === 'function' ? clF() : null; CL.fyHl = F && typeof aiTextSwap === 'function' ? aiTextSwap(hl0, F, 'Item Highlights').value : hl0; } catch (e) { CL.fyHl = hl0; } }
  CL.fy = Object.assign(info, { at: Date.now(), heads });
  CL.busy = '';
  return CL.ai;
}
// the family's headings, with any the person chose for every new row (Yes to "Apply this heading to all rows?")
const fyFamHeads = sk => sk.heads.map((h, i) => (CL.fyHeads && CL.fyHeads[i] != null ? CL.fyHeads[i] : h));
/** ✨ follow_family: the skeleton, the model's text, this child's facts — the answer kept only with the family's headings in their order. */
async function fyAiAsk(sk, heads) {
  const md = sk.model.m, F = typeof clF === 'function' ? clF() : null;
  const cut = (s, n) => String(s || '').slice(0, n);
  const d = { heads, model: { sku: md.sku, title: cut(md.t, 220), bullets: sk.model.bl.slice(0, 10).map(b => cut(b, 450)), description: cut(md.d, 1800), kw: cut(md.kw, 300), highlights: cut(fyHlOf(md), 300) },
    ours: { colour: CL.colour, size: F && F.fmt ? F.fmt : CL.size, shape: F ? F.shape : '', product: (CL.wb && CL.wb.product) || '', pattern: (CL.wb && CL.wb.design) || '', pack: (CL.wb && CL.wb.pack) || '' },
    was: { colour: sk.model.f.colour, size: sk.model.f.size, shape: F && F.old ? F.old.shape : '' }, max: 200, kwMax: typeof lrKwMax === 'function' ? lrKwMax((typeof LR !== 'undefined' && LR) || {}) : 249 };
  const r = await aiAsk('follow_family', CL.brand, '', { d });
  if (!r || !r.ok) return { ok: false, why: `✨ follow_family did not answer (${(r && r.reason) || 'no answer'}) — written by our rules from ${md.sku}.` };
  const v = r.result || {};
  const bl = fyBl(v.bullets);
  const diff = !String(v.title || '').trim() || !bl.length ? 'no title or no bullets' : fyHeadsDiffer(bl, heads);
  // the model's own colour / size never stays
  const was = fyLeaks({ title: v.title, bullets: bl, desc: v.description }, { colour: CL.colour, size: CL.size }, { colours: d.was.colour ? [d.was.colour] : [], sizes: d.was.size && typeof aiNums === 'function' && aiNums(d.was.size).length ? [aiNums(d.was.size)] : [] });
  if (diff || was.length) return { ok: false, why: `✨ The AI's answer was rejected: ${diff || was[0]} — the family's format is kept (written by our rules).` };
  let c = null;
  try { c = typeof clWithCat === 'function' ? clWithCat(() => clCtx()) : clCtx(); } catch (e) { c = null; }
  const fix = (f, t) => Object.assign(typeof clFix === 'function' ? clFix(f, t, c, F) : { text: t, fixed: [], left: [] }, { by: 'ai', cost: r.costUsd, style: null });
  CL.ai = { title: fix('title', String(v.title)), bullets: fix('bullets', bl), desc: fix('desc', String(v.description || '')), kw: fix('kw', String(v.kw || '')) };
  if (v.highlights) CL.fyHlAi = String(v.highlights);
  return { ok: true };
}
/** Use all with a family: its Item Highlights too (when the box is empty). */
function fyUseHl() {
  const v = CL.fyHlAi || CL.fyHl;
  if (!v || !CL.fy) return false;
  CL.fields = CL.fields || {};
  if (String(CL.fields.title_differentiation || '').trim()) return false;
  CL.fields.title_differentiation = v;
  return true;
}

/* ----- 4 + 5. EVERY ROW (step 3): the format it should follow, its check, the heading question ----- */
/** The format every row follows: the family's (Existing listing) or the first child's chosen text (New listing, after Use). */
function fyBase() {
  if (CL.mode !== 'new' && fyActive()) { const sk = fyFamily(); return { heads: fyFamHeads(sk), n: sk.model.bl.length, from: 'family', sk }; }
  const bl = fyBl(CL.bullets);
  if (!bl.length || !String(CL.title || '').trim()) return null;
  return { heads: bl.map(b => (fyHead(b) || { raw: '' }).raw), n: bl.length, from: 'first' };
}
// the other rows' facts (New listing: they are the family)
const fyRowFacts = rows => (rows || []).filter(r => !r.parent).map(r => ({ colour: r.colour, size: r.size }));
/** One row against the family's format: { ok, msgs: [heading / order / count], leaks: [another child's fact] } or null (no format yet). */
function fyRowCheck(r, rows) {
  if (!r || r.parent || (r.imp && typeof sfPartial === 'function' && sfPartial(r))) return null;
  const base = fyBase();
  if (!base) return null;
  let c;
  try { c = ffContent(r); } catch (e) { return null; }
  const bl = fyBl(c.bullets), heads = bl.map(b => (fyHead(b) || { raw: '' }).raw);
  const own = (ffS().fyOwn) || {};
  const msgs = [];
  const key = h => String(h || '').replace(/[^\p{L}\p{N} ]/gu, '').trim().toLowerCase();
  const bk = base.heads.map(key), rk = heads.map(key);
  const reordered = bk.filter(Boolean).length > 1 && bk.length === rk.length && bk.slice().sort().join('|') === rk.slice().sort().join('|') && bk.join('|') !== rk.join('|');
  if (reordered) msgs.push(`headings in another order: ${heads.filter(Boolean).join(' · ')} — family ${base.heads.filter(Boolean).join(' · ')}`);
  else {
    if (bl.length !== base.n) msgs.push(`${bl.length} bullet${bl.length === 1 ? '' : 's'} — the family has ${base.n}`);
    base.heads.forEach((h, i) => {
      if (!h || i >= bl.length) { if (h && i >= bl.length) msgs.push(`bullet ${i + 1} missing — family "${h}"`); return; }
      const got = heads[i];
      if (!got) msgs.push(`bullet ${i + 1} has no heading — family "${h}"`);
      else if (got !== h) msgs.push(`bullet ${i + 1} heading "${got}" vs family "${h}"${own[r.key + '|' + i] === got ? ' (kept for this row)' : ''}`);
    });
  }
  const leaks = fyLeaks(c, { colour: r.colour, size: r.size }, fyOthers({ colour: r.colour, size: r.size }, fyRowFacts(rows)));
  return { ok: !msgs.length && !leaks.length, msgs, leaks };
}
/** Step 3's line: "All 4 rows follow the same format ✓" / "⚠ 1 of 4 rows differs from the family's format". */
function fyRowsLine(rows) {
  const base = fyBase();
  if (!base) return '';
  const kids = rows.filter(r => !r.parent && !(r.imp && typeof sfPartial === 'function' && sfPartial(r)));
  if (!kids.length) return '';
  const bad = kids.filter(r => { const x = fyRowCheck(r, rows); return x && !x.ok; }).length;
  const what = base.from === 'family' ? `the family's format (${base.sk.model.m.sku}, ${base.heads.filter(Boolean).length} headings)` : 'the same format';
  return `<div class="fy-rows ${bad ? 'ff-warn' : 'ff-ok'}" data-fy-rows>${bad ? `⚠ ${bad} of ${kids.length} row${kids.length === 1 ? '' : 's'} differ${bad === 1 ? 's' : ''} from ${what} — open a row to see what` : `All ${kids.length} row${kids.length === 1 ? '' : 's'} follow ${what} ✓`}</div>`;
}
// the small mark in a row's Check cell
function fyTagHtml(r, rows) {
  const x = fyRowCheck(r, rows);
  if (!x) return '';
  return x.ok ? '<span class="fy-tag is-ok" title="Family format ✓">⧉✓</span>' : `<span class="fy-tag is-bad" title="${fyEsc('⚠ differs: ' + x.msgs.concat(x.leaks).join(' · '))}">⧉⚠</span>`;
}
/** The open row: "Family format ✓" / "⚠ differs: …", the heading question, "Compare with siblings". */
function fyRowHtml(r, rows) {
  const x = fyRowCheck(r, rows);
  if (!x) return '';
  const a = FF.fyAsk && FF.fyAsk.key === r.key ? FF.fyAsk : null;
  const ask = a ? `<div class="fy-ask" data-fy-ask>Bullet ${a.i + 1}: you wrote the heading <b>${fyEsc(a.to)}</b> — the family's is <b>${fyEsc(a.from)}</b>. Apply this heading to all rows? `
    + `<button type="button" class="sp-main" data-fy="all" style="width:auto;padding:3px 12px">Yes — every row</button> <button type="button" class="ghost im-b" data-fy="one">No — only this row</button></div>` : '';
  const line = x.ok ? '<div class="fy-line ff-ok" data-fy-line>Family format ✓</div>' : `<div class="fy-line ff-warn" data-fy-line>⚠ differs: ${fyEsc(x.msgs.concat(x.leaks).join(' · '))}</div>`;
  return line + ask + fyCompareHtml(r, rows);
}
/** A row's bullet heading changed (typed in the open row): ask "Apply this heading to all rows?" — once per heading. */
function fyHeadEdit(key, after) {
  const base = fyBase();
  if (!base) return null;
  const own = ffS().fyOwn || {};
  let ask = null;
  fyBl(after).forEach((b, i) => { if (ask) return; const h = fyHead(b), want = base.heads[i]; if (h && want && h.raw !== want && own[key + '|' + i] !== h.raw) ask = { key, i, from: want, to: h.raw }; });
  const was = JSON.stringify(FF.fyAsk || null);
  FF.fyAsk = ask;
  if (JSON.stringify(ask) !== was && typeof ffChanged === 'function') ffChanged();
  return ask;
}
/** Yes: the heading for every row (the chosen text and each row's own bullets); No: only this row (kept, flagged as different). */
function fyAnswer(yes) {
  const a = FF.fyAsk;
  if (!a) return null;
  const s = ffS();
  if (yes) {
    // the chosen text every row is written from
    let k = -1;
    CL.bullets = (CL.bullets || []).map(b => { if (!String(b || '').trim()) return b; k++; return k === a.i ? fyReHead(b, a.to) : b; });
    Object.values(s.over || {}).forEach(o => { if (o && Array.isArray(o.bullets) && o.bullets[a.i]) { const h = fyHead(o.bullets[a.i]); if (h && h.raw === a.from) o.bullets[a.i] = fyReHead(o.bullets[a.i], a.to); } });
    // an Existing listing's family: the new rows take it (the live children keep theirs — said in the family card)
    if (CL.mode !== 'new' && fyActive()) { CL.fyHeads = Object.assign([], CL.fyHeads || []); CL.fyHeads[a.i] = a.to; }
    FF.msg = `Bullet ${a.i + 1}'s heading is now "${a.to}" on every row.`;
  } else {
    s.fyOwn = Object.assign({}, s.fyOwn, { [a.key + '|' + a.i]: a.to });
    FF.msg = `"${a.to}" kept for this row only — it is flagged as different from the family.`;
  }
  FF.fyAsk = null;
  FF.memo.k = '';
  FF.cmemo.clear();
  if (typeof ffDraftSoon === 'function') ffDraftSoon();
  return typeof ffRedraw === 'function' ? ffRedraw() : null;
}

/* ----- COMPARE WITH SIBLINGS: the new child next to 1–2 siblings, headings aligned, each one's facts marked ----- */
// a text with its facts marked (escaped)
function fyMarkFacts(t, f) {
  let s = fyEsc(t);
  const marks = [];
  if (f.colour) marks.push(f.colour);
  fySizesIn(t).forEach(z => { if (typeof aiNums === 'function' && fySameSize(fyNumsOf(z), aiNums(f.size))) marks.push(z.text); });
  if (f.shape) marks.push(f.shape);
  [...new Set(marks)].sort((a, b) => b.length - a.length).forEach(m => { const e = fyEsc(m); s = s.split(e).join(`\u0000${e}\u0001`); });
  return s.replace(/\u0000/g, '<mark class="fy-f">').replace(/\u0001/g, '</mark>');
}
const fyBulletCell = (b, f) => { const h = fyHead(b); return h ? `<b class="fy-hd">${fyEsc(h.raw)}</b> ${fyMarkFacts(h.body, f)}` : fyMarkFacts(b, f); };
/** cols: [{ label, title, bullets, f }] → a table, one row per bullet. */
function fyCompareTable(cols) {
  const n = Math.max(...cols.map(c => fyBl(c.bullets).length), 0);
  return `<table class="fy-cmp"><thead><tr><th></th>${cols.map(c => `<th>${fyEsc(c.label)}</th>`).join('')}</tr></thead><tbody>`
    + `<tr><th>Title</th>${cols.map(c => `<td>${fyMarkFacts(c.title, c.f)}</td>`).join('')}</tr>`
    + Array.from({ length: n }, (x, i) => `<tr><th>Bullet ${i + 1}</th>${cols.map(c => `<td>${fyBl(c.bullets)[i] ? fyBulletCell(fyBl(c.bullets)[i], c.f) : '<span class="muted">—</span>'}</td>`).join('')}</tr>`).join('')
    + '</tbody></table>';
}
// the siblings to compare with: the model and one more of the family (Existing), the first other rows (New)
function fyCompareHtml(r, rows) {
  let c;
  try { c = ffContent(r); } catch (e) { return ''; }
  const me = { label: `${r.sku || 'this row'} (new)`, title: c.title, bullets: c.bullets, f: { colour: r.colour, size: r.size, shape: r.shape } };
  let sibs = [];
  const sk = CL.mode !== 'new' ? fyFamily() : null;
  if (sk) sibs = [sk.model].concat(sk.rows.filter(x => x !== sk.model)).slice(0, 2).map(x => ({ label: `${x.m.sku}${x === sk.model ? ' (model)' : ''}`, title: x.m.t, bullets: x.bl, f: x.f }));
  else sibs = rows.filter(x => !x.parent && x.key !== r.key).slice(0, 2).map(x => { const cc = ffContent(x); return { label: x.sku, title: cc.title, bullets: cc.bullets, f: { colour: x.colour, size: x.size, shape: x.shape } }; });
  if (!sibs.length) return '';
  return `<details class="fy-cmpbox" data-fy-cmp><summary>Compare with siblings</summary>${fyCompareTable([me].concat(sibs))}</details>`;
}

/* ----- STEP 2 (Existing listing): the family card ----- */
const fyMarkTpl = t => fyEsc(t).replace(/\{(colour|size|shape|pattern)\}/g, '<mark class="fy-f">{$1}</mark>');
function fyCardHtml() {
  if (CL.mode === 'new' || !CL.cloned) return '';
  const sk = fyFamily();
  const busy = CL.fyBusy ? '<div class="muted"><span class="spin"></span> Reading the other children from Amazon (read-only)…</div>' : '';
  if (!sk) return CL.parentSku || CL.parentAsin ? `<div class="cw-card fy-card" data-fy-card><div class="cw-h">Follow the family <small class="muted">no other child of ${fyEsc(CL.parentSku || CL.parentAsin)} in our data — the text follows ${fyEsc(CL.src)}</small></div>${busy}</div>` : '';
  const md = sk.model, nH = sk.heads.filter(Boolean).length;
  const gOf = g => `${g.rows.length} of ${sk.n} children`;
  const sum = `<div class="fy-sum">Model: <b>${fyEsc(md.m.sku)}</b> <span class="muted">(${fyEsc([md.f.colour, md.f.size].filter(Boolean).join(' · '))}${sk.picked ? ', picked by you' : ''})</span> · Bullets: <b data-fy-major>${gOf(sk.group)} use these ${nH ? 'headings' : 'bullets'}</b> · Title: ${sk.title.same} of ${sk.n} · Description: ${sk.desc.same} of ${sk.n}</div>`;
  const opts = sk.groups.length > 1 ? `<div class="fy-opts" data-fy-opts><div class="muted" style="font-size:12px">The children do not all agree — pick the model the new child follows:</div><div class="fy-opt-row">${sk.groups.map(g => {
    const on = g.rows.includes(md);
    const ex = on ? md : g.rows[0];
    return `<div class="fy-opt${on ? ' is-on' : ''}"><b>${gOf(g)}</b> <small class="muted">${fyEsc(g.rows.map(x => x.m.sku).slice(0, 4).join(', '))}${g.rows.length > 4 ? ' …' : ''}</small><ol>${ex.bl.map(b => { const h = fyHead(b); return `<li>${h ? `<b>${fyEsc(h.raw)}</b>` : `<span class="muted">${fyEsc(b.slice(0, 40))}…</span>`}</li>`; }).join('')}</ol>`
      + (on ? '<span class="ff-ok">✓ the model</span>' : `<button type="button" class="ghost im-b" data-fy="model" data-fy-v="${fyEsc(ex.m.sku)}">Use ${fyEsc(ex.m.sku)} as the model</button>`) + '</div>';
  }).join('')}</div></div>` : '';
  const srcOdd = CL.src && md.m.sku !== CL.src && !sk.group.rows.some(x => x.m.sku === CL.src) ? `<div class="ff-warn" data-fy-src>The SKU you copied (${fyEsc(CL.src)}) writes its bullets differently — Prepare writes the new child from the family's model ${fyEsc(md.m.sku)}.</div>` : '';
  const skel = `<ol class="fy-skel" data-fy-skel><li><span class="fy-k">Title</span> ${fyMarkTpl(sk.title.tpl)}</li>`
    + sk.bullets.map((b, i) => `<li><span class="fy-k">Bullet ${i + 1}</span> ${b.head ? `<b>${fyEsc((CL.fyHeads && CL.fyHeads[i]) || b.head)}</b> ` : ''}${fyMarkTpl(b.body.length > 140 ? b.body.slice(0, 140) + '…' : b.body)}</li>`).join('')
    + (sk.desc.paras.length ? `<li><span class="fy-k">Description</span> ${sk.desc.paras.length} paragraph${sk.desc.paras.length === 1 ? '' : 's'}: ${sk.desc.paras.map(p => fyMarkTpl(p.length > 70 ? p.slice(0, 70) + '…' : p)).join(' ¶ ')}</li>` : '')
    + (sk.hl ? `<li><span class="fy-k">Item Highlights</span> ${fyMarkTpl(sk.hl)}</li>` : '') + (sk.kw ? `<li><span class="fy-k">Search terms</span> ${fyMarkTpl(sk.kw)}</li>` : '') + '</ol>';
  const heads = CL.fyHeads && CL.fyHeads.some(x => x != null) ? `<div class="ff-warn">Your new rows use ${CL.fyHeads.map((h, i) => (h != null ? `"${fyEsc(h)}" for bullet ${i + 1}` : '')).filter(Boolean).join(', ')} — the live children keep theirs.</div>` : '';
  const flags = sk.flags.map(f => `<div class="ff-warn" data-fy-flag>⚠ ${fyEsc(f)}</div>`).join('');
  const note = CL.fy && CL.fy.note ? `<div class="ff-warn" data-fy-note>${fyEsc(CL.fy.note)}</div>` : '';
  const free = `<label class="fy-free"><input type="checkbox" data-fy-free${CL.fyFree ? ' checked' : ''}> Change family format <small class="muted">— write freely; headings may be added, renamed or moved</small></label>`;
  const cmp = sk.rows.length ? `<details class="fy-cmpbox" data-fy-cmp><summary>Compare with siblings</summary>${fyCompareTable(fyStep2Cols(sk))}</details>` : '';
  return `<div class="cw-card fy-card" data-fy-card><div class="cw-h">Follow the family <small class="muted">${sk.n} children of ${fyEsc(CL.parentSku || CL.parentAsin)} — the new child is written in their format: the same headings, order and sentences; only its own colour, size and shape change</small></div>`
    + busy + sum + srcOdd + opts + skel + heads + flags + note + free + cmp + '</div>';
}
// step 2's compare: the new child's prepared (or chosen) text next to the model and one more sibling
function fyStep2Cols(sk) {
  const b = CL.ai && CL.ai.bullets && !CL.ai.bullets.err ? CL.ai.bullets.text : CL.bullets;
  const t = CL.ai && CL.ai.title && !CL.ai.title.err ? CL.ai.title.text : CL.title;
  const F = typeof clF === 'function' ? clF() : null;
  const mine = { label: `${CL.sku || 'new'} (new)`, title: t, bullets: b, f: { colour: CL.colour, size: F && F.fmt ? F.fmt : CL.size, shape: F ? F.shape : '' } };
  return [mine].concat([sk.model].concat(sk.rows.filter(x => x !== sk.model)).slice(0, 2).map(x => ({ label: `${x.m.sku}${x === sk.model ? ' (model)' : ''}`, title: x.m.t, bullets: x.bl, f: x.f })));
}

/* ----- clicks ----- */
function fyClick(el) {
  const act = el.dataset.fy;
  if (act === 'model') { CL.fyModel = el.dataset.fyV || ''; CL.fy = null; FY.memo.k = ''; CL.msg = `The new child now follows ${CL.fyModel} — Prepare again to write it in that format.`; if (typeof clDraftSoon === 'function') clDraftSoon(); return typeof clDraw === 'function' ? clDraw() : null; }
  if (act === 'all') return fyAnswer(true);
  if (act === 'one') return fyAnswer(false);
  return null;
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('click', e => { const el = e.target && e.target.closest ? e.target.closest('[data-fy]') : null; if (el && !el.disabled) fyClick(el); });
  document.addEventListener('change', e => { const t = e.target; if (t && t.dataset && t.dataset.fyFree !== undefined) { CL.fyFree = !!t.checked; FY.memo.k = ''; if (typeof FF !== 'undefined') FF.memo.k = ''; if (typeof clDraftSoon === 'function') clDraftSoon(); if (typeof clDraw === 'function') clDraw(); } });
}
