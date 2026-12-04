/* Create Listing — THE WRITING (3 Dec 2026). Item Highlights, bullet points, description and search terms written the way a top Amazon
 * copywriter writes them — from FACTS ONLY, never invented — in OUR format, with our proven words woven in. The house style, the title, the
 * wizard, Follow the family and every existing rule stay as they are: only the quality of the writing changes.
 *   Sources, in this order:
 *   1 our product facts — typed basics, the copied SKU's attributes, the template's values (material, size, shape, colour, pattern, print,
 *     care when known, pack); a tablecloth's seating from the team's seating table (family-format.js fySeatsFor)
 *   2 our PPC winning words (kw-win.js — search terms with 2+ orders: the family's; a new family: every family of the same product type)
 *   3 the bestseller scout's words (kw-win.js — ≥ 30 % of the top listings, no brands)
 *   4 the competitors (create-new.js, up to 5): the THEMES their bullets stress — never their wording (cnCopied flags a run of 8+ words)
 *   Item Highlights: 3–5 short true phrases, never the title again, ≤ 125. Bullets: the family's headings, order and style (else ours,
 *   "SIZE & FIT - …"), only the sentence after the heading written — BENEFIT → FACT → USE, 180–250 characters, each a different purpose.
 *   Description: 2–4 paragraphs, 800–1,500 characters — story, craft (only when hand block printed), material & care, size & fit,
 *   occasions & gifting, a closing line with the brand. Search keywords: PPC words first, then scout words, synonyms and buyer phrases,
 *   occasion / style words — never a title word, a repeat, another brand, filler or a care word; within the byte limit.
 *   The AI (ListingAI.gs new_listing / follow_family) is judged by cpyCheck field by field; a failing answer is replaced by these rules.
 *   Every field gets a score ("Bullets 92/100 — benefits ✓ facts ✓ PPC words 4 ✓ length ✓") and a line on why it is better.
 * Nothing here sends anything. Every name starts with cpy / CPY. */

const CPY_HL_MAX = 125;
const CPY_B_MIN = 300, CPY_B_MAX = 450, CPY_B_HARD = 500;          // (3 Dec 2026, 2nd) longer, richer bullets
const CPY_D_MIN = 800, CPY_D_MAX = 1500;
const CPY_SEP_DEF = ' | ';
// Claims we never make (Amazon's prohibited / unsupported claims), sale and shipping words, emojis
const CPY_BANNED = [/\bbest(?:[- ]selling|[- ]seller)?\b/i, /#\s?1\b/, /\bnumber one\b/i, /\beco[- ]?friendly\b/i, /\borganic\b/i, /\banti[- ]?bacterial\b/i, /\bnon[- ]?toxic\b/i,
  /\b100\s?% satisf/i, /\bsatisfaction guarantee/i, /\bguarantee[ds]?\b/i, /\bmoney[- ]back\b/i, /\b(?:free|fast|quick|express) (?:shipping|delivery)\b/i, /\bships? (?:free|fast)\b/i,
  /\bcheap(?:est)?\b/i, /\blowest price\b/i, /\bon sale\b/i, /\bdiscount\b/i, /\$\s?\d/, /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u];
const CPY_FILLER = /\b(?:this product is|it is very good|very good quality|high quality product|top quality|good quality)\b/i;
// Search keywords: never these (filler, subjective claims) — "decor" / "design" only inside a phrase
const CPY_KW_NO = /^(?:enhances?|enhancing|charms?|charming|best|#1|cheap|cheapest|perfect|premium|quality|amazing|beautiful|great|nice|elegant|stylish|luxury|luxurious|top|new|sale|gift-ready)$/i;
const CPY_KW_ALONE = /^(?:designs?|decor|décor|decorative|home|style|styles|look)$/i;
// claims a search word must not make about our cloth (a bestseller's feature, not ours): wrinkle free, waterproof, stain resistant …
const CPY_KW_CLAIM = /^(?:wrinkle|wrinkles|waterproof|water|stain|stains|spill|spillproof|resistant|proof|fade|durable|heavy|thick|vinyl|plastic|wipeable|non-iron)$/i;
// Word kinds our writing can weave in naturally (a PPC / scout word of another kind goes to the search keywords only)
const CPY_STYLE = ['farmhouse', 'boho', 'bohemian', 'rustic', 'vintage', 'modern', 'cottage', 'country', 'coastal', 'traditional', 'classic', 'minimalist', 'shabby', 'chic', 'french', 'mediterranean', 'indian', 'ethnic'];
const CPY_OCC = { party: 'parties', parties: 'parties', wedding: 'weddings', weddings: 'weddings', birthday: 'birthdays', birthdays: 'birthdays', picnic: 'picnics', picnics: 'picnics',
  buffet: 'buffets', banquet: 'banquets', brunch: 'brunches', housewarming: 'housewarmings', shower: 'bridal showers', showers: 'bridal showers', reception: 'receptions', receptions: 'receptions' };
// a PPC / scout word as written (singular) → a phrase that keeps it whole, so the word itself is in the text
const CPY_OCC_ONE = { party: 'party tables', wedding: 'wedding celebrations', birthday: 'birthday parties', picnic: 'picnic lunches', buffet: 'buffet spreads', banquet: 'banquet tables',
  brunch: 'brunch with friends', housewarming: 'housewarming parties', shower: 'shower brunches', reception: 'reception tables' };
const CPY_ROOM = { kitchen: 'the kitchen', dining: 'the dining room', patio: 'the patio', outdoor: 'outdoor tables', garden: 'the garden', restaurant: 'restaurants', cafe: 'cafés' };
// The competitors' themes we can speak to — only when the fact behind it is ours (learnt as themes, never as wording)
const CPY_THEMES = [
  { k: 'hand', re: /hand[\s-]*(?:block|print|made|crafted)|artisan|block[\s-]*print/i },
  { k: 'soft', re: /\bsoft|breathable|natural fib|cotton\b/i },
  { k: 'wash', re: /machine[\s-]*wash|washable|easy (?:to )?(?:clean|care)/i },
  { k: 'fit', re: /\bfits?\b|seats?\b|seating|people|guests|dimension|measure/i },
  { k: 'occasion', re: /party|wedding|holiday|dinner|everyday|occasion|gathering|picnic/i },
  { k: 'style', re: /farmhouse|boho|rustic|vintage|cottage|decor/i },
  { k: 'gift', re: /\bgift/i },
];
const CPY_HOUSE_HEADS = { fit: 'SIZE & FIT', design: 'UNIQUE DESIGN', material: 'SOFT FABRIC', care: 'EASY CARE', occasion: 'FOR EVERY OCCASION', gift: 'THOUGHTFUL GIFT', brand: 'MADE WITH CARE',
  decor: 'STYLE IT YOUR WAY', everyday: 'EVERYDAY TABLE' };
// (3 Dec 2026) the category maximum always (7 for TABLECLOTH): a purpose whose fact we do not have (care, the brand's India craft) gives its
// place to the next true one — styling the table, everyday use
const CPY_ORDER = ['fit', 'design', 'material', 'care', 'occasion', 'gift', 'brand', 'decor', 'everyday'];
// A heading's purpose by its words (the family's headings keep their words; only the sentence after them is written)
const CPY_HEAD_PURPOSE = [[/gift/i, 'gift'], [/care|wash|clean|maintain/i, 'care'], [/packag|includ|\bsize|\bfit|dimension|measure|what you get|in the box|seat/i, 'fit'],
  [/design|print|pattern|unique|handcraft|hand[\s-]?made|artisan|block|craft|\bart\b/i, 'design'], [/material|fabric|cotton|linen|soft|quality|premium|feel|texture/i, 'material'],
  [/occasion|versatil|perfect for|\buse|decor|style|home|party|dining|everyday|ideal|table/i, 'occasion'], [/brand|promise|about|why|\bour\b|from|made in|made with/i, 'brand']];

const cpyLine = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const cpyCap = s => { const t = cpyLine(s); return t.charAt(0).toUpperCase() + t.slice(1); };
const cpyEsc = s => String(s == null ? '' : s).replace(/[<>&"]/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[ch]));
const cpyRx = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const cpyHas = (text, w) => new RegExp(`(^|[^\\p{L}\\p{N}])${cpyRx(w)}(?=$|[^\\p{L}\\p{N}])`, 'iu').test(String(text || ''));
const cpyKey = w => String(w || '').toLowerCase().replace(/[^\p{L}\p{N}%-]+/gu, '');
const cpyToks = s => String(s || '').toLowerCase().split(/[^\p{L}\p{N}%-]+/u).filter(Boolean);
const cpyList = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
const cpyBytes = t => (typeof lrKwBytes === 'function' ? lrKwBytes(t) : (typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(String(t || '')).length : String(t || '').length));
const cpyKwMax = cfg => (typeof lrKwMax === 'function' ? lrKwMax(cfg || (typeof LR !== 'undefined' && LR) || {}) : 249);

/* ----- 1. THE FACTS ----- */
/** b: { pt, product, colour, size, shape, material, design, print, pack, care, brand, country, textile } → the facts the writing may state. */
function cpyFacts(b) {
  b = b || {};
  const f = { pt: String(b.pt || '').toUpperCase(), prod: cpyLine(b.product) || (typeof cnProductOf === 'function' ? cnProductOf(b.pt) : '') || 'Product', colour: cpyLine(b.colour),
    size: cpyLine(b.size), shape: cpyLine(b.shape), mat: cpyLine(b.material), design: typeof cnName === 'function' ? cnName(b.design || '') : cpyLine(b.design), print: cpyLine(b.print),
    pack: cpyLine(b.pack), care: cpyLine(b.care).replace(/\.$/, ''), brand: cpyLine(b.brand), country: cpyLine(b.country), textile: b.textile !== false };
  f.low = f.prod.toLowerCase();
  f.matLow = f.mat.replace(/\b(\d+)\s?%/, '$1%').toLowerCase();
  f.natural = /cotton|linen|jute|hemp|bamboo/i.test(f.mat);
  f.block = f.textile && /block/i.test(f.print);
  f.hand = f.textile && /hand|block/i.test(f.print);
  // our hand block printed textiles are made in India (the template's Country of Origin, our default India) — only then the artisans line
  f.india = f.block && (!f.country || /india/i.test(f.country));
  f.wash = /machine[\s-]*wash/i.test(f.care);
  f.brandFull = typeof cnBrandFull === 'function' ? cnBrandFull(f.brand) : f.brand;
  const nums = typeof aiNums === 'function' ? aiNums(f.size) : (f.size.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  f.round = /round/i.test(f.size) || /round/i.test(f.shape) || (f.textile && nums.length === 1);
  const core = f.size.replace(/\s*(?:inch(?:es)?|"|in\.?)\b/gi, ' ').replace(/\bround\b/i, '').replace(/\s+/g, ' ').trim();
  f.core = f.textile ? core : f.size;
  f.sizeText = !f.size ? '' : !f.textile ? f.size : `${core} inches`;      // "it measures …"
  f.sizeAdj = !f.size ? '' : !f.textile ? f.size : f.round ? `${core} inch round` : `${core} inch`;            // "a 90x60 inch tablecloth"
  f.shapeLow = f.round ? '' : f.shape.toLowerCase();
  f.table = /TABLECLOTH|TABLE_?RUNNER|RUNNER|NAPKIN|PLACE_?MAT|TABLE_COVER/.test(f.pt) || /table|napkin|placemat|place mat/i.test(f.prod);
  f.seats = f.table && /TABLECLOTH|TABLE_COVER/.test(f.pt) && typeof fySeatsFor === 'function' ? fySeatsFor(f.size) : '';
  f.seatsMax = (f.seats.match(/\d+/g) || []).map(Number).pop() || 0;
  f.kind = '';
  if (f.design && typeof FF_PATTERN_KIND !== 'undefined') { const t = ' ' + f.design.toLowerCase() + ' '; const k = FF_PATTERN_KIND.find(([re]) => re.test(t)); f.kind = k ? k[1][0].toLowerCase() : ''; }
  const packN = Number((f.pack.match(/\d+/) || [])[0]) || 0;
  f.one = packN > 1 ? `a ${f.pack.replace(/^\d+$/, 'pack of ' + packN).replace(/^(pack|set)/i, m => m.toLowerCase())} ${f.low}${/s$/.test(f.low) ? '' : 's'}` : `1 ${f.low}`;
  return f;
}

/* ----- 2 + 3. OUR WORDS: PPC winning words, the bestseller scout ----- */
/** The PPC terms with orders of every family of this product type (a new family has no ads of its own yet): [{ t, o }] by orders. */
function cpyPpcOfType(brand, pt) {
  if (typeof kwPpcModel !== 'function' || !pt) return [];
  const md = kwPpcModel(brand);
  if (!md) return [];
  const rows = (typeof HEALTH !== 'undefined' && HEALTH[brand] && HEALTH[brand].rows) || [];
  const fams = new Set();
  rows.forEach(r => { const m = typeof lmGet === 'function' ? lmGet(r.sku, brand) : null; if (m && String(m.pt || '').toUpperCase() === pt) fams.add(String(r.parent || r.asin)); });
  const sum = new Map();
  md.by.forEach((terms, fam) => { if (!fams.has(fam)) return; terms.forEach(b => { const x = sum.get(b.t) || { t: b.t, o: 0, c: 0 }; x.o += b.o; x.c += b.c; sum.set(b.t, x); }); });
  const min = typeof KW_PPC_MIN_ORDERS !== 'undefined' ? KW_PPC_MIN_ORDERS : 2;
  return [...sum.values()].filter(x => x.o >= min).sort((a, z) => z.o - a.o || z.c - a.c);
}
/** → { ppc: [{ w, term, orders }], scout: [{ w }] } — the words this listing may take (kw-win.js filters: its shape, colour, size, no brand). */
function cpyWords(c, f) {
  const out = { ppc: [], scout: [] };
  if (!c) return out;
  let win = [];
  try { win = typeof aiWinWords === 'function' ? aiWinWords(c, '') : []; } catch (e) { win = []; }
  win.forEach(e => { const w = String(e.w || '').toLowerCase(); if (!w) return; (e.src === 'ppc' ? out.ppc : out.scout).push({ w, term: e.term || w, orders: e.orders || 0 }); });
  // a new family: the PPC terms of our other families of the same product type
  if (!out.ppc.length && typeof kwWordFilter === 'function' && typeof kwWords === 'function') {
    try {
      const item = { brand: c.brand, sku: c.sku, title: c.now && c.now.title, kw: '', facts: c.facts, pt: f.pt, cfg: c.cfg };
      const flt = kwWordFilter(item, c.cfg), seen = new Set();
      cpyPpcOfType(c.brand, f.pt).forEach(t => {
        const ww = kwWords(t.t);
        if (flt.term(ww.keys, t.t, ww.words)) return;
        ww.keys.forEach((k, j) => { const w = String(ww.words[j]).toLowerCase(); if (seen.has(w) || !flt.word(k, ww.words[j])) return; seen.add(w); out.ppc.push({ w, term: t.t, orders: t.o }); });
      });
      out.scout = out.scout.filter(x => !out.ppc.some(p => p.w === x.w));
    } catch (e) { /* without them */ }
  }
  return out;
}
/** The competitors' themes, most stressed first (only the theme keys — their wording is never used). */
function cpyThemes(comps) {
  const n = new Map();
  (comps || []).forEach(cp => {
    const text = [cp.title].concat(cp.bullets || [], [cp.hl || '', cp.desc || '']).join(' ');
    CPY_THEMES.forEach(t => { if (t.re.test(text)) n.set(t.k, (n.get(t.k) || 0) + 1); });
  });
  return [...n.entries()].sort((a, z) => z[1] - a[1]).map(([k]) => k);
}
// The style / occasion / room words among our words (PPC first), each as the writing uses it
function cpyKinds(W) {
  const all = (W.ppc || []).concat(W.scout || []).map(x => x.w);
  const styles = [...new Set(all.filter(w => CPY_STYLE.includes(w)))].slice(0, 3);
  const occ = [...new Set(all.map(w => CPY_OCC_ONE[w] || CPY_OCC[w]).filter(Boolean))];
  const rooms = [...new Set(all.map(w => CPY_ROOM[w]).filter(Boolean))].slice(0, 3);
  return { styles, occ, rooms };
}

/* ----- ITEM HIGHLIGHTS (3 Dec 2026, 2nd): ONE natural keyword phrase, generic — no colour, size, seats, brand or gift fluff; no "|".
 * [Decorative + style / pattern / print / material words] + [product phrase] + "for" + [uses / rooms], [occasions] + "Decor", Title Case,
 * ≤ 125 characters and most of the space used (110–125), e.g. our team's "Decorative Boho Floral Farmhouse Reusable Card Table Cloth for
 * Dining, Kitchen, Wedding Thanksgiving Christmas Mahjong Decor". Words: PPC + scout words, the competitors' themes, our facts — only true. */
const CPY_HL_OCC = { weddings: 'Wedding', parties: 'Party', birthdays: 'Birthday', picnics: 'Picnic', buffets: 'Buffet', banquets: 'Banquet', brunches: 'Brunch', housewarmings: 'Housewarming', 'bridal showers': 'Shower', receptions: 'Reception' };
const CPY_HL_ROOM = { 'the kitchen': 'Kitchen', 'the dining room': 'Dining', 'the patio': 'Patio', 'outdoor tables': 'Outdoor', 'the garden': 'Garden', restaurants: 'Restaurant', 'cafés': 'Cafe' };
// (4 Dec 2026) The product said in OTHER words than the title's — the first that repeats no title word ("Tablecloth" in the title →
// "Table Cover"; "table cloth" = "tablecloth"); no shape (the title says it, and every row has its own)
const CPY_HL_PROD = [[/tablecloth|table cover/i, ['Table Cover', 'Table Linen', 'Dining Linen']], [/napkin/i, ['Cloth Napkins', 'Dinner Napkins', 'Table Linens', 'Serviettes']], [/runner/i, ['Table Runner', 'Dresser Scarf', 'Table Linen']],
  [/placemat|place mat/i, ['Placemats', 'Table Mats', 'Table Linens']], [/pillow|cushion/i, ['Throw Pillow Cover', 'Cushion Cover', 'Pillowcase']]];
// more true words when the title has taken many of ours (style / decor words, occasions, uses — never a season)
const CPY_HL_MORE_OCC = ['Wedding', 'Brunch', 'Housewarming', 'Gathering'];
const CPY_HL_MORE_USE = ['Patio', 'Outdoor'];

/* ----- ITEM HIGHLIGHTS NEVER REPEAT A WORD OF THE TITLE (4 Dec 2026) -----
 * Case-insensitive; singular = plural (cloth / cloths, party / parties); joined = split ("tablecloth" = "table cloth", "blockprint" =
 * "block print"); a word's -ed / -ing form is the word (printed = print). Only the small connector words may repeat. */
const CPY_SMALL = new Set(['for', 'and', 'with', 'the', 'of', 'a', 'an', 'in', 'on', 'to']);
/** A word's comparable form: lower case, letters and digits only, singular, without -ed / -ing. */
function cpyStem(w) {
  let s = String(w || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  if (s.length > 4 && /ies$/.test(s)) s = s.slice(0, -3) + 'y';
  else if (s.length > 4 && /(?:ches|shes|sses|xes|zes)$/.test(s)) s = s.slice(0, -2);
  else if (s.length > 3 && /s$/.test(s) && !/(?:ss|us|is)$/.test(s)) s = s.slice(0, -1);
  if (s.length > 5 && /ed$/.test(s)) s = s.slice(0, -2);
  else if (s.length > 6 && /ing$/.test(s)) s = s.slice(0, -3);
  return s;
}
const cpyWordList = t => String(t || '').split(/[^\p{L}\p{N}%]+/u).filter(Boolean);
const cpyCountsAsWord = w => !CPY_SMALL.has(String(w).toLowerCase()) && !/\d/.test(w);
/** The title's words as comparable forms: each word, and each two neighbours joined ("table" + "cloth" → "tablecloth"). */
function cpyTitleWords(title) {
  const ws = cpyWordList(title).filter(cpyCountsAsWord), set = new Set();
  ws.forEach((w, i) => { set.add(cpyStem(w)); if (ws[i + 1]) set.add(cpyStem(w + ws[i + 1])); });
  set.delete('');
  return set;
}
/** Every title a New listing may end with — the options and each made longer by cpyTitleLong (the material, the design, the pattern's
 *  kind put in) — as one text: Item Highlights repeat none of its words, whichever title is picked. */
function cpyHlTitleOf(titles, f, lim) {
  lim = lim || {};
  const all = (titles || []).map(cpyLine).filter(Boolean);
  const longer = f ? all.map(t => { try { return cpyTitleLong(t, f, { min: lim.min || 60, max: lim.max || 75 }); } catch (e) { return ''; } }) : [];
  return [...new Set(all.concat(longer).filter(Boolean))].join(' ');
}
/** The title's words a text repeats: ['hand', 'block', 'table cloth'] ([] = none). */
function cpyHlRepeats(text, title) {
  const T = cpyTitleWords(title);
  if (!T.size) return [];
  const ws = cpyWordList(text), out = [];
  for (let i = 0; i < ws.length; i++) {
    const w = ws[i];
    if (!cpyCountsAsWord(w)) continue;
    const nx = ws[i + 1];
    if (nx && cpyCountsAsWord(nx) && !T.has(cpyStem(w)) && T.has(cpyStem(w + nx))) { out.push(`${w} ${nx}`.toLowerCase()); i++; continue; }
    if (T.has(cpyStem(w))) out.push(w.toLowerCase());
  }
  return [...new Set(out)];
}
// Style / occasion / room words the competitors' own text uses (a theme — the word, never their sentence)
function cpyCompWords(comps) {
  const text = ' ' + (comps || []).map(cp => [cp.title].concat(cp.bullets || [], [cp.hl || '']).join(' ')).join(' ').toLowerCase().replace(/[^a-z ]+/g, ' ') + ' ';
  const has = w => text.includes(' ' + w + ' ');
  return { styles: CPY_STYLE.filter(has), occ: Object.keys(CPY_OCC).filter(has).map(w => CPY_OCC[w]), rooms: Object.keys(CPY_ROOM).filter(has).map(w => CPY_ROOM[w]) };
}
/** Is a text the title again (or nearly)? Most of its words are the title's. */
function cpyNearTitle(text, title) {
  const a = cpyToks(text).filter(w => w.length > 2), t = new Set(cpyToks(title).map(w => w.replace(/(ed|s)$/, '')));
  if (!a.length || !t.size) return false;
  const same = a.filter(w => t.has(w.replace(/(ed|s)$/, ''))).length;
  return same / a.length >= 0.6 || cpyLine(text).toLowerCase() === cpyLine(title).toLowerCase();
}
function cpyHl(f, W, themes, o) {
  o = o || {};
  const max = o.max || CPY_HL_MAX, K = cpyKinds(W), C = cpyCompWords(o.comps), title = o.title || '';
  // (4 Dec 2026) never a word of the title: every word / phrase that repeats one is left out (the print words, the material, the shape,
  // the product word, the colour, the brand, the size), and the product is said in other words ("Table Cover")
  const fresh = p => !p || !cpyHlRepeats(p, title).length;
  const uniq = l => [...new Set(l.filter(Boolean))].filter(fresh);
  const styles = uniq(K.styles.concat(C.styles).map(cpyCap));
  const matWord = f.mat ? cpyCap(f.mat.replace(/\d+\s?%/g, '').replace(/\s+/g, ' ').trim()) : '';
  const print = f.block ? 'Hand Block Printed' : f.hand ? 'Hand Printed' : '';
  const prodHit = CPY_HL_PROD.find(([re]) => re.test(f.prod) || re.test(f.pt.replace(/_/g, ' ')));
  const prod = (prodHit ? prodHit[1] : [f.prod]).find(fresh) || '';
  const uses = f.table ? uniq(['Dining', 'Kitchen'].concat(K.rooms.concat(C.rooms).map(r => CPY_HL_ROOM[r]))) : [];
  const occWord = x => CPY_HL_OCC[x] || cpyCap((Object.keys(CPY_OCC_ONE).find(k => CPY_OCC_ONE[k] === x) || ''));
  const occ = f.textile ? uniq(K.occ.concat(C.occ).map(occWord).concat(['Party', 'Holiday', 'Birthday', 'Picnic', 'Buffet', 'Everyday'])) : [];
  const keep = w => (fresh(w) ? w : '');
  // what is in: [kind, words…] per part; the first of each part always, the rest added while the phrase fits
  const sel = { pre1: [keep('Decorative'), styles[0]], pre2: [], kind: f.kind ? keep(cpyCap(f.kind)) : '', print: keep(print), mat: keep(matWord), reuse: f.table ? keep('Reusable') : '',
    wash: f.wash ? keep('Washable') : '', uses: uses.slice(0, 2), occ: occ.slice(0, 1) };
  const decor = f.table && fresh('Decor') ? ' Decor' : '';
  const make = s => {
    const pre = [...new Set(s.pre1.concat([s.kind], s.pre2, [s.print, s.mat, s.wash, s.reuse]).filter(Boolean))];
    const tail = s.uses.length ? ` for ${s.uses.concat(s.occ.length ? [s.occ.join(' ')] : []).join(', ')}` : s.occ.length ? ` for ${s.occ.join(' ')}` : '';
    return `${pre.join(' ')} ${prod}${tail}${decor}`.replace(/\s+/g, ' ').trim();
  };
  const fill = list => list.forEach(([k, w]) => { if (!w || sel[k].includes(w)) return; const t = Object.assign({}, sel, { [k]: sel[k].concat([w]) }); if (make(t).length <= max) Object.assign(sel, t); });
  // more words while they fit: the next occasion, the next style, the next use, in turn
  const more = [];
  for (let i = 1; i < 8; i++) { if (occ[i]) more.push(['occ', occ[i]]); if (styles[i]) more.push(['pre2', styles[i]]); if (uses[i + 1]) more.push(['uses', uses[i + 1]]); }
  fill(more);
  // (4 Dec 2026) still short of 110 (the title took many of our words): the decor styles our bullets pair it with first, then more
  // occasions and uses
  if (make(sel).length < 110 && f.textile) {
    const extra = [];
    const st = uniq(CPY_STYLE_DEF.map(cpyCap)).filter(w => !sel.pre1.includes(w) && !sel.pre2.includes(w)), oc = uniq(CPY_HL_MORE_OCC), us = f.table ? uniq(CPY_HL_MORE_USE) : [];
    if (!sel.pre1[1] && st.length) sel.pre1 = [sel.pre1[0], st.shift()];
    for (let i = 0; i < 6; i++) { if (st[i]) extra.push(['pre2', st[i]]); if (oc[i]) extra.push(['occ', oc[i]]); if (us[i]) extra.push(['uses', us[i]]); }
    fill(extra);
  }
  let hl = make(sel);
  // over the limit even so: the optional words go, the last first
  for (const k of ['wash', 'reuse', 'mat', 'kind']) { if (hl.length <= max) break; sel[k] = ''; hl = make(sel); }
  // last guard: two neighbouring words that together make a title word ("Table" + "Cloth") — the second goes
  const rep = cpyHlRepeats(hl, title);
  if (rep.length) rep.forEach(r => { hl = hl.replace(new RegExp(`(^|\\s)${r.split(' ').map(cpyRx).join('\\s+')}(?=\\s|,|$)`, 'gi'), (m, p) => p + (r.includes(' ') ? m.trim().split(/\s+/)[0] : '')); });
  return hl.replace(/\s+,/g, ',').replace(/,\s*,/g, ',').replace(/\s{2,}/g, ' ').replace(/\bfor\s*,\s*/i, 'for ').trim();
}
// (kept for older drafts' family highlights) the separator a text uses
const cpySepOf = texts => { const t = (texts || []).filter(Boolean).join(' '); return /\s\|\s/.test(t) || !t ? CPY_SEP_DEF : /,\s/.test(t) ? ', ' : CPY_SEP_DEF; };

/* ----- BULLET POINTS (3 Dec 2026, 2nd): 300–450 characters — BENEFIT → 2–3 concrete facts / details → who / where / when → a small
 * reassurance (fit, care when known). What the buyer sees and feels, how it looks on the table, the tables / rooms / occasions, the decor
 * styles it pairs with, what is in the pack. PPC / scout words woven in once (each in one bullet only). ----- */
const CPY_STYLE_DEF = ['boho', 'farmhouse', 'cottage', 'rustic', 'modern'];
/** The sentences of one purpose, best first (falsy = a fact we do not have: left out). */
function cpyPieces(purpose, f, K, used) {
  const L = f.low, col = f.colour, mat = f.matLow || 'fabric', occ = K.occ, rooms = K.rooms;
  const styles = [...new Set(K.styles.concat(K.compStyles || [], CPY_STYLE_DEF))].slice(0, 5);
  const matBase = f.mat ? f.mat.replace(/\d+\s?%/g, '').trim().toLowerCase() : '';
  switch (purpose) {
    case 'fit': return [
      f.sizeAdj ? `A generous ${f.sizeAdj}${f.shapeLow ? ' ' + f.shapeLow : ''} ${L} that drapes neatly over the edges and frames every place setting.` : `A ${L} that dresses up the table and frames every place setting.`,
      f.seats && `It seats ${f.seats} people comfortably, with room for plates, glasses and a centerpiece.`,
      `You get ${f.one.charAt(0).toLowerCase() + f.one.slice(1)}${col ? ` in ${col}` : ''}, ready to set the table.`,
      f.table && 'Measure your table first and allow a 6 to 12 inch drop on each side for a tailored look.',
      f.table && 'Between two sizes? The larger one gives a fuller, more graceful fall at the corners.',
    ];
    case 'design': return [
      f.design ? `The ${f.design}${f.kind && !cpyHas(f.design, f.kind) ? ' ' + f.kind : ''} pattern in ${col || 'its colors'} brings real character to your table.`
        : col ? `This ${col} ${L} brings ${f.hand ? 'the warmth of real handcraft' : 'fresh character'} to your table.` : f.hand ? 'Bring the warmth of real handcraft to your table.' : 'Bring fresh character to your table.',
      f.block && `Every ${L} is hand block printed${f.india ? ' by artisans in India' : ''} with carved wooden blocks, so each piece carries small variations that make it one of a kind.`,
      'The print looks crisp across the whole table and adds color without overpowering your plates.',
      'It sits happily beside plain white dishes, wood and rattan, or bold patterned tableware.',
      f.hand && 'No two pieces are exactly alike, a sign of real handwork rather than a flaw.',
    ];
    case 'material': return f.mat ? [
      f.natural ? `Soft, breathable ${mat} that drapes beautifully and feels natural to the touch.` : `Smooth ${mat} that lays neatly and is pleasant to the touch.`,
      'It lays smooth under plates and glasses and gives the table a relaxed, natural texture you can see and feel.',
      'Light enough to fold into a drawer, yet it hangs nicely at the edges once it is on the table.',
      'Comfortable for family breakfasts, yet polished enough for guests and special dinners.',
      f.natural && matBase && `${cpyCap(matBase)} is a timeless choice for table linens.`,
    ] : [];
    case 'care': return f.care ? [
      f.wash ? 'Easy care for busy homes.' : 'Simple to look after.',
      `${cpyCap(f.care)}.`,
      `After a long dinner, ${f.wash ? 'put it in the washing machine' : 'follow the care label'} and it is ready for the next gathering.`,
      'Fold it away after the meal, or leave it on the table for weekday use.',
      f.wash ? 'A practical, reusable choice that saves on disposable table covers.' : 'Following the label keeps the colors looking fresh for longer.',
    ] : [];
    case 'occasion': {
      const base = p => p.split(' ')[0].replace(/s$/, '');
      const list = ['everyday dining', 'family dinners', 'holiday gatherings'].concat(occ, ['birthday parties', 'weddings', 'housewarmings'].filter(d => !occ.some(o => base(o) === base(d))));
      return [
        'Set a welcoming table for every occasion.',
        `Lovely for ${cpyList([...new Set(list)].slice(0, 6))}${rooms.length ? `, in ${cpyList(rooms)}` : ''}.`,
        `It pairs beautifully with ${cpyList(styles)} decor, from relaxed weekend brunches to dressed-up evenings.`,
        'Dress it up with candles and flowers, or keep it simple for weeknight meals.',
        f.table && 'It works on dining tables, kitchen islands, buffets and outdoor tables alike.',
      ];
    }
    case 'gift': return [
      'A thoughtful gift for hosts, newlyweds and anyone who loves to entertain.',
      `The ${col ? col + ' ' : ''}${f.design ? f.design + ' ' : ''}${L} makes a memorable housewarming, anniversary or hostess gift that gets used again and again.`,
      f.hand && 'Handmade pieces like this are always a welcome surprise.',
      'Choose the size that suits their table, and it becomes a piece they reach for at every get-together.',
      'Beautiful and useful, long after the celebration is over.',
    ];
    case 'brand': return f.india ? [
      `From ${f.brandFull || 'our studio'}: hand block printed home textiles made in India.`,
      'Each design is printed by hand with carved wooden blocks, a craft passed down through generations, and finished for daily use at home.',
      'Our patterns and colors are chosen to feel fresh and current while keeping the character of traditional block printing.',
      'A table that feels personal and made with care.',
    ] : [];
    case 'decor': return f.table ? [
      'Make the table the centerpiece of the room.',
      'Layer it with chargers, candles and a low arrangement of greenery or flowers for a finished, put-together look.',
      `The ${col ? col + ' ' : ''}${f.kind ? f.kind + ' print' : 'color'} works with wood, brass and white ceramics, and changes the feel of the room without new furniture.`,
      'Swap it in with the seasons, or keep it out all year as part of your everyday decor.',
      'A simple way to refresh the room before guests arrive.',
    ] : [];
    case 'everyday': return f.table ? [
      'Made for real, everyday meals, not just special occasions.',
      `It covers the table during breakfast, lunch, dinner and homework time, adding ${col ? 'a touch of ' + col : 'color'} to ordinary days.`,
      'Keep one on the table and another folded in the drawer, so the table always looks cared for.',
      'A small change that makes weeknight meals feel a little more special for the whole family.',
    ] : [];
    default: return [];
  }
}
/** One bullet within 300–450 characters (never over 500): the heading, then the sentences in order while they fit. */
function cpyFit(head, pieces, min, max) {
  min = min || CPY_B_MIN; max = max || CPY_B_MAX;
  const ps = (pieces || []).filter(Boolean);
  if (!ps.length) return '';
  let body = '';
  const len = b => (head ? head + ' ' : '').length + b.length;
  ps.forEach(p => { const nb = body ? body + ' ' + p : p; if (len(nb) <= max || !body) body = nb; });
  return (head ? head + ' ' : '') + body;
}
// "SIZE & FIT -" (our house style: CAPS + dash) — the family's own heading wins
const cpyHouseHead = p => `${CPY_HOUSE_HEADS[p]} -`;
/** The purposes the facts allow, in our order (max of them). */
function cpyPurposes(f, max) {
  const ok = { fit: true, design: true, material: !!f.mat, care: !!f.care, occasion: f.textile, gift: f.textile, brand: f.india, decor: f.table, everyday: f.table };
  return CPY_ORDER.filter(p => ok[p]).slice(0, max || 7);
}
/** The bullets. o: { heads: [raw heading] (the family's / the copied SKU's; '' = none), bodies: [the model's bullet] (kept where a heading's
 *  purpose is not one we write), max, house (true: our headings) } → { bullets, purposes, used: Set of PPC / scout words woven in } */
function cpyBullets(f, W, themes, o) {
  o = o || {};
  const K = Object.assign(cpyKinds(W), { compStyles: cpyCompWords(o.comps).styles }), used = new Set(), out = [], purposes = [];
  const heads = o.heads && o.heads.length ? o.heads : null;
  if (heads) {
    const taken = new Set();
    heads.forEach((h, i) => {
      const word = String(h || '').replace(/[-–—:|]+\s*$/, '');
      const hit = CPY_HEAD_PURPOSE.find(([re]) => re.test(word));
      let p = hit && !taken.has(hit[1]) ? hit[1] : '';
      // (4 Dec 2026) the brand's heading style asks for care and the care is not known: a care sentence that claims nothing
      const anyCare = p === 'care' && o.fill && !f.care;
      if (p && !anyCare && !cpyPieces(p, f, K, new Set()).filter(Boolean).length) p = '';
      const model = (o.bodies || [])[i] || '';
      // a heading-less bullet — or (the brand's style, o.fill) a heading we have no sentence of its own for: the next true purpose
      if ((!h || (o.fill && !model)) && !p) p = CPY_ORDER.find(x => !taken.has(x) && cpyPieces(x, f, K, new Set()).filter(Boolean).length) || '';
      if (!p) { out.push(model); purposes.push(''); return; }        // a heading we do not write for: the family's own sentence stays
      taken.add(p);
      out.push(cpyFit(h, anyCare ? CPY_CARE_ANY : cpyPieces(p, f, K, used)));
      purposes.push(p);
    });
  } else {
    cpyPurposes(f, o.max).forEach(p => { const b = cpyFit(o.noHeads ? '' : cpyHouseHead(p), cpyPieces(p, f, K, used)); if (b) { out.push(b); purposes.push(p); } });
  }
  // the PPC / scout words the bullets name (woven into the sentences above)
  const named = new Set((W.ppc || []).concat(W.scout || []).map(x => x.w).filter(w => out.some(b => cpyHas(b, w))));
  return { bullets: out.filter(Boolean), purposes, used: named };
}

/* ----- DESCRIPTION: story → craft → material & care → size & fit → occasions & gifting → brand ----- */
function cpyDesc(f, W, o) {
  o = o || {};
  const K = cpyKinds(W), L = f.low, col = f.colour;
  const paras = [
    [`Gather around a table that feels special every day.`,
      `This ${col ? col + ' ' : ''}${L}${f.design ? ` in the ${f.design}${f.kind && !cpyHas(f.design, f.kind) ? ' ' + f.kind : ''} pattern` : ''} brings color and warmth to weekday meals, weekend brunches and the celebrations in between.`,
      K.styles.length ? `Its look sits easily in ${cpyList(K.styles)} homes.` : 'It is the kind of piece that makes guests ask where it came from.'],
    f.block ? [`The print is made the traditional way.`,
      `${f.india ? 'Artisans in India carve' : 'Our printers carve'} the pattern into wooden blocks, dip each block in color and press it onto the fabric by hand, one impression at a time.`,
      'Small variations in line and shade are the signature of real handwork, not flaws, so no two pieces are exactly alike.'] : null,
    [f.mat && `Made from ${f.matLow}${f.natural ? ', it is soft and breathable and falls in easy, graceful folds' : ', it lays smooth and neat'}.`,
      f.care && `Care is simple: ${f.care.charAt(0).toLowerCase() + f.care.slice(1)}.`,
      f.sizeText && `It measures ${f.sizeText}${f.round ? ' (round)' : f.shapeLow ? ' (' + f.shapeLow + ')' : ''}${f.seats ? ` and seats ${f.seats} people` : ''}.`,
      f.table && 'For a balanced look, measure your table and leave a 6 to 12 inch drop on every side.'],
    [`Use it for ${cpyList(['family dinners', 'holiday feasts'].concat(K.occ.length ? K.occ.slice(0, 2) : ['birthday parties', 'bridal showers']))}, or wrap it up as a housewarming or hostess gift.`,
      f.brandFull ? `From ${f.brandFull}${f.block ? ', hand block printed with care' : ''}.` : ''],
  ].filter(Boolean).map(p => p.filter(Boolean));
  const join = ps => ps.map(p => p.join(' ')).filter(Boolean).join(o.br ? '<br><br>' : '\n\n');
  let d = join(paras);
  // within 800–1,500: drop the softest sentences when long; add true ones when short
  const soft = ['It is the kind of piece that makes guests ask where it came from.', 'For a balanced look, measure your table and leave a 6 to 12 inch drop on every side.'];
  for (const s of soft) { if (d.length <= CPY_D_MAX) break; paras.forEach(p => { const i = p.indexOf(s); if (i >= 0) p.splice(i, 1); }); d = join(paras); }
  const more = [[0, `Lay it out for a quiet breakfast or dress it up with candles and flowers for a dinner party.`], [paras.length - 1, `It is a simple way to give any room a fresh, finished look.`],
    [paras.length - 1, `Pick the size and color that suit your table, and make every meal feel a little more special.`]];
  for (const [i, s] of more) { if (d.length >= CPY_D_MIN) break; if (d.length + s.length + 1 <= CPY_D_MAX) { paras[i].splice(Math.max(0, paras[i].length - (i === paras.length - 1 && f.brandFull ? 1 : 0)), 0, s); d = join(paras); } }
  return d;
}

/* ----- SEARCH KEYWORDS: PPC words → scout words → synonyms & buyer phrases → occasion / style words ----- */
const CPY_SYN = [
  [/tablecloth|table cover/i, f => ['table cover', 'table cloth', 'dining table cover', 'kitchen table cloth', f.shapeLow === 'rectangle' && 'rectangular oblong', f.shapeLow === 'square' && 'square table cover', f.round && 'circle table cover', 'tablecloths', 'table linens']],
  [/napkin/i, () => ['cloth napkins', 'dinner napkins', 'table napkins', 'reusable napkins']],
  [/runner/i, () => ['table runner', 'dining table runner', 'dresser runner', 'sideboard']],
  [/placemat|place mat/i, () => ['place mats', 'table mats', 'dining mats']],
  [/pillow|cushion/i, () => ['throw pillow cover', 'cushion cover', 'sofa pillow', 'couch']],
];
const CPY_KW_OCC = ['dining', 'kitchen', 'dinner', 'party', 'wedding', 'holiday', 'buffet', 'picnic', 'outdoor', 'patio', 'housewarming gift', 'hostess gift', 'everyday', 'farmhouse', 'boho', 'rustic', 'brunch', 'birthday', 'anniversary', 'bridal shower', 'reception', 'restaurant', 'cafe', 'gathering', 'entertaining', 'family'];
function cpyKw(f, W, o) {
  o = o || {};
  const max = o.max || cpyKwMax(o.cfg);
  const inTitle = new Set(cpyToks(o.title).map(cpyKey));
  let others = [];
  try { others = typeof kwOthers === 'function' ? kwOthers(o.cfg).map(b => String(b).toLowerCase()) : []; } catch (e) { others = []; }
  const care = typeof CN_KW_DROP !== 'undefined' ? CN_KW_DROP : /^(wash|machine|dry|iron|bleach|care)$/i;
  const seen = new Set(), out = [];
  let text = '';
  const add = phrase => {
    const words = cpyToks(phrase).filter(w => !inTitle.has(cpyKey(w)) && !seen.has(cpyKey(w)) && !care.test(w) && !CPY_KW_NO.test(w) && !CPY_KW_CLAIM.test(w) && !CPY_KW_ALONE.test(w) && !/^b0[a-z0-9]{8}$/.test(w) && !others.some(b => b === w || (b.includes(' ') && cpyHas(phrase, b))));
    if (!words.length) return;
    const next = text ? text + ' ' + words.join(' ') : words.join(' ');
    if (cpyBytes(next) > max) return;
    words.forEach(w => seen.add(cpyKey(w)));
    text = next;
    out.push(...words);
  };
  (W.ppc || []).forEach(x => add(x.w));
  (W.scout || []).forEach(x => add(x.w));
  const syn = CPY_SYN.find(([re]) => re.test(f.prod) || re.test(f.pt.replace(/_/g, ' ')));
  if (syn) syn[1](f).filter(Boolean).forEach(add);
  (typeof cnUseOf === 'function' ? cnUseOf(f.prod).words : []).forEach(add);
  // the facts the title does not carry: the material, the pattern's kind and name, handmade (hand block printed only)
  if (f.mat) add(f.matLow);
  if (f.kind) add(f.kind);
  if (f.design) add(f.design);
  if (f.hand) ['handmade', 'block printed', 'artisan', 'indian'].forEach(add);
  CPY_KW_OCC.forEach(add);
  return text;
}

/** (3 Dec 2026) A row's search keywords for ITS OWN shape: another shape's words out ("round" on a Rectangle row; "oblong" /
 *  "rectangular" on a Round row), its own shape's words the title does not say in (Round: circle circular; Rectangle: rectangular
 *  oblong — Square: "square" is in its title already), each once, within the byte limit (the last words go first). */
const CPY_KW_SHAPE = { rectangle: ['rectangular', 'oblong'], round: ['circle', 'circular'], square: [], oval: [] };
function cpyKwShape(kw, shape, title, max) {
  const keyOf = w => (typeof aiShapeKey === 'function' ? aiShapeKey(w) : '');
  const key = keyOf(shape);
  if (!key) return String(kw || '');
  max = max || cpyKwMax();
  const inTitle = new Set(cpyToks(title).map(cpyKey)), seen = new Set();
  let at = -1;
  const words = [];
  String(kw || '').split(/\s+/).filter(Boolean).forEach(w => {
    const k = keyOf(w), lk = w.toLowerCase();
    if (k && at < 0) at = words.length;                                 // where the shape words stood
    if (k && (k !== key || inTitle.has(cpyKey(w)))) return;            // another shape — or its own shape that the title says
    if (k && seen.has(lk)) return;                                       // only shape words are touched here (a repeat of others is Check rows')
    seen.add(lk); words.push(w);
  });
  // its own shape's words only while they fit (the person's own words are never cut here — Check rows says when they are too long)
  const add = [];
  (CPY_KW_SHAPE[key] || []).filter(w => !inTitle.has(w) && !seen.has(w)).forEach(w => { if (cpyBytes(words.concat(add, [w]).join(' ')) <= max) add.push(w); });
  words.splice(at < 0 ? words.length : Math.min(at, words.length), 0, ...add);
  return words.join(' ');
}

/** (3 Dec 2026) A title under the minimum (60) made longer IN OUR FORMAT with true words only — the design name and the pattern's kind
 *  before the print words ("Marigold Floral Hand Block Print"), the material before the product ("100% Cotton Tablecloth") — never the
 *  order changed, never the colour or size twice, never over the maximum. → the title (as it was when nothing fits). */
function cpyTitleLong(t, f, o) {
  o = o || {};
  const min = o.min || 60, max = o.max || 75;
  let title = cpyLine(t);
  if (title.length >= min || !f) return title;
  const has = w => cpyHas(title, w);
  const before = (anchor, word) => { if (!anchor || !word || has(word)) return ''; const re = new RegExp(`(^|\\s)(${cpyRx(anchor)})(?=\\s|$)`, 'i'); return re.test(title) ? title.replace(re, (m, p, a) => `${p}${word} ${a}`) : ''; };
  const printAt = (title.match(/\b(hand\s+block\s+print(?:ed)?|block\s+print(?:ed)?|hand\s+print(?:ed)?)\b/i) || [])[1] || f.shape || f.prod;
  const matFull = f.mat ? cpyCap(f.mat.replace(/\s+/g, ' ')) : '', matBase = f.mat ? cpyCap(f.mat.replace(/\d+\s?%/g, '').trim()) : '';
  const tries = [
    () => before(f.prod, matFull), () => before(f.prod, matBase),
    () => before(printAt, f.kind ? cpyCap(f.kind) : ''),
    () => before(f.kind && has(f.kind) ? cpyCap(f.kind) : printAt, f.design),
  ];
  for (const t1 of tries) {
    if (title.length >= min) break;
    const x = t1();
    if (x && x.length <= max) title = x;
  }
  return title;
}

/* ----- THE CHECKS (an AI answer passes them or is replaced by the rules) and THE SCORE ----- */
const cpyBannedIn = t => { for (const re of CPY_BANNED) { const m = String(t || '').match(re); if (m) return m[0]; } const fm = String(t || '').match(CPY_FILLER); return fm ? fm[0] : ''; };
/** The facts a phrase / sentence states that are not ours (hand printing, machine wash, a material, seating). */
function cpyUntrue(text, f) {
  const t = String(text || ''), out = [];
  if (!f.hand && /hand[\s-]*(?:block|print)|block[\s-]*print/i.test(t)) out.push('says hand block printed');
  if (!f.wash && /machine[\s-]*wash/i.test(t)) out.push('says machine washable (care not known)');
  const mats = ['cotton', 'linen', 'polyester', 'silk', 'wool', 'jute', 'velvet', 'satin', 'vinyl'];
  mats.forEach(m => { if (cpyHas(t, m) && !cpyHas(f.mat, m)) out.push(`says ${m}`); });
  if (f.seats) { const m = t.match(/seats?\s+(\d+)\s*(?:–|-|to)\s*(\d+)/i); if (m && `${m[1]}–${m[2]}` !== f.seats.replace(/-/g, '–')) out.push(`seats ${m[1]}–${m[2]} (the seating table says ${f.seats})`); }
  return out;
}
/** What is wrong with a field's text: [reason] ([] = passes). ctx: { f, W, title, heads, comps, kwMax }. */
function cpyCheck(field, value, ctx) {
  const f = ctx.f, fails = [];
  const add = s => { if (s && !fails.includes(s)) fails.push(s); };
  const copied = t => (typeof cnCopied === 'function' && ctx.comps && ctx.comps.length ? cnCopied(t, ctx.comps) : []);
  if (field === 'hl') {
    const t = cpyLine(value);
    if (!t) return ['empty'];
    if (t.length > CPY_HL_MAX) add(`${t.length} characters, over ${CPY_HL_MAX}`);
    if (cpyNearTitle(t, ctx.title)) add('repeats the title');
    // (4 Dec 2026) not one word of the title (case, plural, joined / split ignored; only the small connector words may repeat)
    const rep = cpyHlRepeats(t, ctx.hlTitle || ctx.title);
    if (rep.length) add(`repeats title words: ${rep.join(', ')}`);
    cpyUntrue(t, f).forEach(add);
    // (3 Dec 2026, 2nd) ONE generic keyword phrase: no separators or bullets, no colour, size, seats, brand or gift line
    if (/[|•·]/.test(t)) add('one phrase — no "|" separators');
    if (/\d/.test(t)) add('names a size or a number');
    if (/\bseats?\b|\bseater|\bpeople\b/i.test(t)) add('names the seating');
    if (/\bgifts?\b/i.test(t)) add('a gift line — keep it generic');
    cpyToks(f.colour).filter(w => w.length > 2).forEach(w => { if (cpyHas(t, w)) add(`names the colour (${f.colour})`); });
    [f.brand, f.brandFull].filter(Boolean).forEach(b => { if (cpyHas(t, b)) add(`names the brand (${b})`); });
  } else if (field === 'bullets') {
    const bl = (Array.isArray(value) ? value : [value]).map(cpyLine).filter(Boolean);
    if (!bl.length) return ['empty'];
    bl.forEach((b, i) => {
      if (b.length > CPY_B_HARD) add(`bullet ${i + 1}: ${b.length} characters, over ${CPY_B_HARD}`);
      cpyUntrue(b, f).forEach(x => add(`bullet ${i + 1} ${x}`));
    });
    if (ctx.heads && ctx.heads.length && typeof fyHeadsDiffer === 'function') { const d = fyHeadsDiffer(bl, ctx.heads); if (d) add(d); }
  } else if (field === 'desc') {
    const t = String(value || '').trim();
    if (!t) return ['empty'];
    if (t.length > 2000) add(`${t.length} characters, over Amazon's 2,000`);
    cpyUntrue(t, f).forEach(add);
    if (ctx.bullets && typeof cnCopied === 'function') { const cp = cnCopied(t, [{ asin: 'the bullets', title: '', bullets: ctx.bullets, desc: '' }]); if (cp.length) add(`repeats a bullet word for word (“${cp[0].phrase.slice(0, 60)}”)`); }
  } else if (field === 'kw') {
    const t = cpyLine(value);
    if (!t) return ['empty'];
    const max = ctx.kwMax || cpyKwMax();
    if (cpyBytes(t) > max) add(`${cpyBytes(t)} bytes, over ${max}`);
    const ws = cpyToks(t), keys = ws.map(cpyKey), inTitle = new Set(cpyToks(ctx.title).map(cpyKey));
    const rep = [...new Set(keys.filter((k, i) => keys.indexOf(k) !== i && !/^\d/.test(k)))];
    if (rep.length) add(`said twice: ${rep.slice(0, 5).join(', ')}`);
    const tw = [...new Set(keys.filter(k => inTitle.has(k)))];
    if (tw.length) add(`already in the title: ${tw.slice(0, 5).join(', ')}`);
    const filler = ws.filter(w => CPY_KW_NO.test(w));
    if (filler.length) add(`filler: ${filler.slice(0, 4).join(', ')}`);
  }
  const all = Array.isArray(value) ? value.join(' ') : String(value || '');
  const bad = cpyBannedIn(all);
  if (bad) add(`claim or word we never use: “${bad}”`);
  copied(all).forEach(x => add(`copies ${x.n} words from ${x.asin}`));
  return fails;
}
/** The score of a field: { n, parts: [[label, ok]], why } — shown under each field. */
function cpyScore(field, value, ctx) {
  const f = ctx.f, fails = cpyCheck(field, value, ctx), parts = [];
  const ppcWords = (ctx.W && ctx.W.ppc || []).map(x => x.w);
  let n = 100 - fails.length * 12;
  let why = '';
  if (field === 'hl') {
    const t = cpyLine(value), generic = !fails.some(x => /colour|size|seating|brand|gift|separators/.test(x));
    n -= t.length < 100 ? 10 : 0;
    parts.push(['one phrase', !/[|•·]/.test(t)], ['generic', generic], ['no title word', !cpyNearTitle(t, ctx.title) && !cpyHlRepeats(t, ctx.hlTitle || ctx.title).length], [`${t.length} / ${CPY_HL_MAX}`, t.length >= 100 && t.length <= CPY_HL_MAX], ['true', !cpyUntrue(t, f).length]);
    why = 'Why this is better: one natural search phrase — other true words (styles, uses, occasions buyers type) — never a word of the title again.';
  } else if (field === 'bullets') {
    const bl = (Array.isArray(value) ? value : [value]).filter(Boolean), inLen = bl.filter(b => b.length >= CPY_B_MIN && b.length <= CPY_B_MAX).length;
    const pw = ppcWords.filter(w => bl.some(b => cpyHas(b, w)));
    const facts = [f.sizeText && 'size', f.mat && f.matLow, f.block && 'hand block print', f.seats && 'seating'].filter(Boolean);
    n -= (bl.length - inLen) * 3;
    parts.push(['benefits', true], ['facts', facts.every(x => bl.some(b => cpyHas(b, x === 'size' ? f.core : x === 'seating' ? f.seats : x === 'hand block print' ? 'hand block printed' : x)))],
      [ppcWords.length ? `PPC words ${pw.length}` : 'PPC words (no ad data yet)', pw.length >= 2 || !ppcWords.length], [`length ${inLen}/${bl.length}`, inLen === bl.length], ...(ctx.heads && ctx.heads.length ? [['family headings', !fails.some(x => /heading|bullets — the family/.test(x))]] : []));
    why = `Why this is better: each bullet leads with a benefit, backs it with a fact (${facts.join(', ') || 'the facts we have'}) and says who it is for${pw.length ? `; ${pw.length} proven search word${pw.length === 1 ? '' : 's'} woven in` : ''}.`;
  } else if (field === 'desc') {
    const t = String(value || ''), paras = t.split(/\n\s*\n|<br\s*\/?>\s*<br\s*\/?>/i).filter(x => x.trim()).length;
    n -= t.length < CPY_D_MIN || t.length > CPY_D_MAX ? 10 : 0;
    parts.push([`${t.length} characters`, t.length >= CPY_D_MIN && t.length <= CPY_D_MAX], [`${paras} paragraphs`, paras >= 2 && paras <= 4], ['brand line', !f.brandFull || cpyHas(t, f.brandFull)], ['no bullet copied', !fails.some(x => /bullet word for word/.test(x))]);
    why = `Why this is better: a short story${f.block ? ', the hand block printing craft' : ''}, material, size and occasions in ${paras} easy paragraphs — no bullet repeated.`;
  } else if (field === 'kw') {
    const t = cpyLine(value), max = ctx.kwMax || cpyKwMax(), ws = cpyToks(t);
    const first = ppcWords.filter(w => ws.includes(w));
    const lead = first.length && ws.slice(0, first.length).every(w => first.includes(w));
    parts.push([`${cpyBytes(t)} / ${max} bytes`, cpyBytes(t) <= max], ['no title words', !fails.some(x => /in the title/.test(x))], ['no repeats', !fails.some(x => /said twice/.test(x))], ...(ppcWords.length ? [['PPC words first', !!lead]] : []));
    why = `Why this is better: ${first.length ? `${first.length} proven PPC word${first.length === 1 ? '' : 's'} first, then ` : ''}buyer phrases and synonyms — no title words, no repeats, no filler.`;
  }
  n = Math.max(0, Math.min(100, n - parts.filter(p => !p[1]).length * 5));
  return { n, parts, why, fails };
}
const CPY_LABEL = { hl: 'Item Highlights', bullets: 'Bullets', desc: 'Description', kw: 'Keywords' };
function cpyScoreHtml(field, value, ctx) {
  if (!ctx) return '';
  let s;
  try { s = cpyScore(field, value, ctx); } catch (e) { return ''; }
  return `<div class="cpy-score" data-cpy-score="${field}"><b>${CPY_LABEL[field]} ${s.n}/100</b> — ${s.parts.map(([l, ok]) => `${cpyEsc(l)} ${ok ? '✓' : '<span class="err">✕</span>'}`).join(' ')}<div class="muted">${cpyEsc(s.why)}</div></div>`;
}

/* ----- THE TWO PLACES THAT WRITE ----- */
/** "New listing" (create-new.js): the context from the typed basics, the competitors and our words. fx = cnFacts(). */
function cpyCtxNew(fx) {
  const s = typeof cnS === 'function' ? cnS() : { basics: {}, comps: [] }, b = s.basics, F = fx.F;
  const f = cpyFacts({ pt: b.pt || CL.pt, product: F.product, colour: typeof cnCaps === 'function' ? cnCaps(b.colour) : b.colour, size: F.fmt || b.size, shape: F.shape, material: b.material,
    design: b.design, print: F.print || b.print, pack: b.pack, care: typeof cnCareOf === 'function' ? cnCareOf() : '', brand: F.brand, country: cpyCountry(), textile: F.textile });
  const W = cpyWords(fx.c, f);
  // (4 Dec 2026) the bullets' headings: the brand + category heading style (learned from our listings, or the team's), always the category
  // maximum; our default headings only when the brand has no listing of this category yet
  const hs = cpyHsFor(cpyHsBrand(F.brand), b.pt || CL.pt);
  const heads = hs.from === 'default' ? null : cpyHsFull(hs.heads, f, s.bmax || 7);
  return { f, W, themes: cpyThemes(s.comps), comps: s.comps || [], title: F.order, heads, fill: !!heads, hs, kwMax: cpyKwMax(fx.c && fx.c.cfg), cfg: fx.c && fx.c.cfg };
}
// The template's / the copied SKU's country of origin ('' = not known)
function cpyCountry() { try { const a = typeof ffAttrPlain === 'function' ? ffAttrPlain() : {}; return cpyLine(a.country_of_origin || ''); } catch (e) { return ''; } }
/** "Existing listing" (create-listing.js / family-format.js): the facts of the new child, the format of the copied SKU (or the family). */
function cpyCtxClone(c, F) {
  let a = {};
  try { a = typeof ffAttrPlain === 'function' ? ffAttrPlain() : {}; } catch (e) { a = {}; }
  const wb = CL.wb && typeof cwWb === 'function' ? cwWb() : (CL.wb || {});
  const textile = typeof cnTextile === 'function' ? cnTextile(CL.pt) : true;
  const fam0 = typeof fyActive === 'function' && fyActive() && typeof fyFamily === 'function' ? fyFamily() : null;
  let va = (fam0 && fam0.model && fam0.model.m.va) || null;
  if (!va && CL.src && typeof lmGet === 'function') { try { va = (lmGet(CL.src, CL.brand) || {}).va || null; } catch (e) { va = null; } }
  const vaOf = k => { const v = (va || {})[k]; const x = Array.isArray(v) ? v[0] : v; return cpyLine(x && typeof x === 'object' ? x.value : x); };
  const src0 = (CL.bullets || []).map(x => String(x || '').trim()).filter(Boolean);
  const careB = src0.map(b => (typeof fyHead === 'function' ? fyHead(b) : null)).find(h => h && /care|wash/i.test(h.word) && /wash|clean|dry/i.test(h.body));
  const f = cpyFacts({ pt: CL.pt, product: wb.product || (typeof cnProductOf === 'function' ? cnProductOf(CL.pt) : ''), colour: CL.colour, size: (F && F.fmt) || CL.size, shape: F && F.shape,
    material: wb.material || a.fabric_type || a.material || vaOf('fabric_type') || vaOf('material') || '', design: wb.design || '', print: textile ? (wb.print || (/block/i.test(CL.title || '') ? 'Hand Block Print' : '')) : wb.print || '',
    pack: wb.pack || '', care: (CL.fields || {}).care_instructions || a.care_instructions || vaOf('care_instructions') || (careB ? careB.body.replace(/\.\s*$/, '') : ''), brand: (F && F.brand) || CL.brandName || '', country: a.country_of_origin || '', textile });
  // the format (4 Dec 2026): the family's headings (Follow the family) first; else the brand + category heading style; else (the brand has
  // no listing of this category yet) the copied SKU's own bullets, as before
  const fam = fam0, src = src0;
  const hs = fam ? null : cpyHsFor(cpyHsBrand(F && F.brand), CL.pt);
  const style = hs && hs.from !== 'default' ? cpyHsFull(hs.heads, f, 7) : null;
  const heads = fam ? (typeof fyFamHeads === 'function' ? fyFamHeads(fam) : fam.heads) : style || src.map(b => (typeof fyHead === 'function' ? (fyHead(b) || { raw: '' }).raw : ''));
  const W = cpyWords(c, f);
  let title = CL.title || '';
  try { if (F && typeof aiTitleAutoFix === 'function' && title) title = aiTitleAutoFix(title, F, c).text || title; } catch (e) { /* the title as it is */ }
  try { if (textile && F) title = cpyTitleShape(title, F.fmt || CL.size).text; } catch (e) { /* as it is */ }
  const hlSrc = fam ? [typeof fyHlOf === 'function' ? fyHlOf(fam.model.m) : ''] : [String((CL.fields || {}).title_differentiation || '')];
  return { f, W, themes: [], comps: [], title, heads: heads.some(Boolean) ? heads : null, noHeads: !style && !!src.length && !heads.some(Boolean), bodies: style ? [] : src, fill: !!style, hs: style ? hs : null,
    sep: cpySepOf(hlSrc), br: /<br/i.test(fam ? fam.model.m.d || '' : CL.desc || ''), kwMax: cpyKwMax(c && c.cfg), cfg: c && c.cfg };
}
/** The four texts by our rules for a context → { hl, bullets, desc, kw, used }. */
function cpyWrite(ctx, o) {
  o = o || {};
  const B = cpyBullets(ctx.f, ctx.W, ctx.themes, { heads: ctx.heads, bodies: ctx.bodies, max: o.max, noHeads: ctx.noHeads, comps: ctx.comps, fill: ctx.fill });
  const desc = cpyDesc(ctx.f, ctx.W, { br: ctx.br });
  return { hl: cpyHl(ctx.f, ctx.W, ctx.themes, { title: ctx.hlTitle || ctx.title, comps: ctx.comps }), bullets: B.bullets, purposes: B.purposes, used: B.used, desc,
    kw: cpyKw(ctx.f, ctx.W, { title: ctx.title, cfg: ctx.cfg, max: ctx.kwMax }) };
}
/** The best option of an AI answer for a field (the first that passes cpyCheck), else the rules' text: { text, by }. */
function cpyPick(field, options, rules, ctx) {
  const list = (Array.isArray(options) ? options : [options]).filter(x => (Array.isArray(x) ? x.length : cpyLine(x)));
  for (const v of list) if (!cpyCheck(field, v, ctx).length) return { text: v, by: 'ai' };
  return { text: rules, by: 'rules', why: list.length ? `✨ the AI's ${CPY_LABEL[field]} did not pass our checks (${cpyCheck(field, list[0], ctx)[0]}) — written by our rules` : '' };
}
/** The AI's bullets, option by option: each bullet the first of its options that passes, else the rules' bullet of the same place. */
function cpyPickBullets(options, rules, ctx) {
  const opts = (options || []).map(x => (Array.isArray(x) ? x : [x]).map(cpyLine).filter(Boolean));
  let ai = 0;
  const one = (b, i) => { const one1 = Object.assign({}, ctx, { heads: ctx.heads ? [ctx.heads[i]] : null }); return !cpyCheck('bullets', [b], one1).length; };
  const n = ctx.heads && ctx.heads.length ? ctx.heads.length : Math.max(opts.length, rules.length);
  const out = [];
  for (let i = 0; i < n; i++) {
    const pick = (opts[i] || []).find(b => one(b, i));
    if (pick) { out.push(pick); ai++; } else if (rules[i]) out.push(rules[i]);
  }
  return { text: out, by: ai ? 'ai' : 'rules', ai, n: out.length };
}

/* ============================================================================================
 * BULLET HEADINGS PER BRAND + CATEGORY (4 Dec 2026) — the house heading style
 *   LEARNED from all our listings of that brand + product type in the listing cache: the most used set of headings, in their order and
 *   style ("used by 290 of 321 CPC tablecloths"); a listing whose text describes another product (pillow / zipper in a tablecloth —
 *   family-format.js fyWrongOf) does not count. Ridhi and CPC each keep their own (Ridhi's account also holds Whimsical Corner: a listing
 *   counts for the brand its title names). The team can change it (history/cpyheads, shared) and go "Back to learned".
 *   USED for that brand + category everywhere — New listing, Existing listing, one SKU, every flat-file row: the same family's headings
 *   first (Follow the family), then this style, then our default headings (only when the brand has no listing of the category yet; after
 *   the first one is created, its headings are learned as the style). Always the category maximum (7): a style with fewer headings gets
 *   our default ones at the end, written the brand's way (capitals, dash or colon).
 * ============================================================================================ */
const CPY_HS_DOC = 'cpyheads';
const CPY_HS = { saved: {}, read: false, memo: new Map(), edit: null };
// a care heading the brand always writes, when the care is not known: a care sentence that claims nothing
const CPY_CARE_ANY = ['Simple to look after.', 'Follow the care label and it stays fresh and ready for the next gathering.', 'Fold it away after the meal, or leave it on the table for weekday use.',
  'Following the label keeps the colors looking fresh for longer.'];
const cpyHsKey = (brand, pt) => `${cpyLine(brand)}|${String(pt || '').toUpperCase()}`;
/** The brand the text is for, always one of the account's own: CPC's account → CPC; Ridhi's account → the wizard's brand (Ridhi or
 *  Whimsical Corner), else the title's brand word when it is one of them, else Ridhi. */
function cpyHsBrand(hint) {
  const cl = typeof CL !== 'undefined' && CL ? CL : {}, wb = cl.wb || {};
  const pick = v => (/^whimsical corner$/i.test(cpyLine(v)) ? 'Whimsical Corner' : /^ridhi$/i.test(cpyLine(v)) ? 'Ridhi' : /^(?:cpc|cotton print club)$/i.test(cpyLine(v)) ? 'CPC' : '');
  const acct = cl.brand === 'CPC' || (!cl.brand && pick(wb.brandName) === 'CPC') ? 'CPC' : 'SP';
  if (acct === 'CPC') return 'CPC';
  return [wb.brandName, cl.brandName, hint].map(pick).find(b => b && b !== 'CPC') || 'Ridhi';
}
const cpyHsAcct = brand => (/^(?:cpc|cotton print club)$/i.test(cpyLine(brand)) ? 'CPC' : 'SP');
const cpyHsCat = pt => (typeof cnProductOf === 'function' ? cnProductOf(pt) : cpyCap(String(pt || '').toLowerCase().replace(/_/g, ' ')));
// a listing counts for the brand: CPC's account holds only CPC; in Ridhi's account the brand's own name is in the title
function cpyHsOfBrand(m, brand, acct) {
  if (acct === 'CPC') return true;
  return new RegExp(`(^|[^\\p{L}])${cpyRx(cpyLine(brand))}(?=$|[^\\p{L}])`, 'iu').test(String(m.t || ''));
}
/** LEARN: → { heads (the most used set, as written), n (listings that use it), total (listings of the brand + category with bullets),
 *  skipped (another product's text) }. Memo per listing-cache version. */
function cpyHsLearn(brand, pt) {
  const acct = cpyHsAcct(brand), P = String(pt || '').toUpperCase();
  const k = [brand, P, typeof lmVersion === 'function' ? lmVersion() : 0].join('|');
  if (CPY_HS.memo.has(k)) return CPY_HS.memo.get(k);
  const res = { heads: [], n: 0, total: 0, skipped: 0 };
  try {
    const list = typeof LM !== 'undefined' && LM.list && LM.list[acct];
    if (P && list && typeof lmGet === 'function' && (typeof lmOk !== 'function' || lmOk(acct))) {
      const groups = new Map();
      list.forEach((raw, sku) => {
        const m = lmGet(sku, acct);
        if (!m || m.lvl === 'parent' || String(m.pt || '').toUpperCase() !== P || !cpyHsOfBrand(m, brand, acct)) return;
        const bl = (Array.isArray(m.bl) ? m.bl : []).map(cpyLine).filter(Boolean);
        if (!bl.length) return;
        if (typeof fyWrongOf === 'function' && fyWrongOf({ title: m.t, bullets: bl, desc: m.d, kw: m.kw }, P).length) { res.skipped++; return; }
        res.total++;
        const heads = bl.map(b => (typeof fyHead === 'function' ? (fyHead(b) || { raw: '' }).raw : '')).filter(Boolean);
        if (!heads.length) return;
        const sig = heads.join('\u0001'), g = groups.get(sig) || { heads, n: 0 };
        g.n++;
        groups.set(sig, g);
      });
      const best = [...groups.values()].sort((a, z) => z.n - a.n || z.heads.length - a.heads.length)[0];
      if (best) Object.assign(res, { heads: best.heads.slice(), n: best.n });
    }
  } catch (e) { /* nothing learned */ }
  CPY_HS.memo.set(k, res);
  if (CPY_HS.memo.size > 60) CPY_HS.memo.delete(CPY_HS.memo.keys().next().value);
  return res;
}
/** The style that applies: { heads, from: saved | learned | default, n, total, learned, by, at, brand, pt, label }. */
function cpyHsFor(brand, pt) {
  brand = cpyLine(brand) || cpyHsBrand();
  pt = String(pt || (typeof CL !== 'undefined' && CL && CL.pt) || '').toUpperCase();
  if (!CPY_HS.read) cpyHsLoad();
  const L = cpyHsLearn(brand, pt), saved = CPY_HS.saved[cpyHsKey(brand, pt)];
  const base = { n: L.n, total: L.total, skipped: L.skipped, learned: L.heads, brand, pt, label: `${brand} · ${cpyHsCat(pt)}` };
  if (saved && Array.isArray(saved.heads) && saved.heads.some(Boolean)) return Object.assign(base, { heads: saved.heads.map(cpyLine).filter(Boolean), from: 'saved', by: saved.by || '', at: saved.at || 0 });
  if (L.heads.length) return Object.assign(base, { heads: L.heads.slice(), from: 'learned' });
  return Object.assign(base, { heads: [], from: 'default' });
}
/** How a brand writes its headings: { caps: CAPS | Title | text, sep: " -" / ":" / " |" … } (the most used). */
function cpyHsForm(heads) {
  const n = { CAPS: 0, Title: 0, text: 0 }, seps = new Map();
  (heads || []).forEach(h => {
    const m = String(h || '').match(/^([^\p{L}\p{N}]*)(.*?\p{L}[^:|–—-]*?)(\s*(?:[:|]|[-–—])\s*)?$/u);
    if (!m) return;
    const word = m[2].trim(), sep = (m[3] || '').replace(/\s+$/, '');
    const caps = word === word.toUpperCase() && /\p{Lu}/u.test(word) ? 'CAPS' : word.split(/\s+/).filter(w => /^\p{L}/u.test(w)).every(w => /^\p{Lu}/u.test(w) || /^(?:and|of|for|the|to|with|in|on)$/.test(w)) ? 'Title' : 'text';
    n[caps]++;
    seps.set(sep, (seps.get(sep) || 0) + 1);
  });
  const caps = Object.keys(n).sort((a, z) => n[z] - n[a])[0] || 'CAPS';
  const sep = [...seps.entries()].sort((a, z) => z[1] - a[1])[0];
  return { caps: n[caps] ? caps : 'CAPS', sep: sep ? sep[0] : ' -' };
}
const cpyHsWord = (w, caps) => (caps === 'CAPS' ? w.toUpperCase() : caps === 'Title' ? w.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, p, ch) => p + ch.toUpperCase()) : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
/** The style's headings made up to the category maximum: ours added at the end for the purposes it does not have (and the facts allow),
 *  written the brand's way. A longer style is cut to the maximum. */
function cpyHsFull(heads, f, max) {
  max = max || 7;
  const out = (heads || []).filter(Boolean).slice(0, max);
  if (!out.length) return out;
  const form = cpyHsForm(out);
  const taken = new Set(out.map(h => (CPY_HEAD_PURPOSE.find(([re]) => re.test(String(h).replace(/[-–—:|]+\s*$/, ''))) || [])[1]).filter(Boolean));
  for (const p of cpyPurposes(f || cpyFacts({}), 99)) {
    if (out.length >= max) break;
    if (taken.has(p)) continue;
    taken.add(p);
    out.push(cpyHsWord(CPY_HOUSE_HEADS[p], form.caps) + form.sep);
  }
  return out;
}
/* ----- the team's style (shared): history/cpyheads { styles: { "CPC|TABLECLOTH": { heads, by, at } } } ----- */
async function cpyHsLoad() {
  if (CPY_HS.read || typeof getDoc !== 'function' || typeof doc !== 'function' || typeof db === 'undefined') return null;
  CPY_HS.read = true;
  try {
    const d = await getDoc(doc(db, 'history', CPY_HS_DOC));
    const v = d && d.exists && d.exists() ? d.data() : null;
    if (v && v.styles && typeof v.styles === 'object') { CPY_HS.saved = v.styles; cpyHsChanged(true); }
    return v;
  } catch (e) { return null; }
}
function cpyHsChanged(draw) {
  CPY_HS.memo.clear();
  if (typeof FF !== 'undefined' && FF) { if (FF.cmemo) FF.cmemo.clear(); if (FF.memo) FF.memo.k = ''; FF.checked = null; }
  if (draw && typeof clDraw === 'function') { try { clDraw(); } catch (e) { /* drawn next time */ } }
}
/** Save (heads) or go back to the learned one (null) — for the whole team; the test site saves nothing shared. → true when saved. */
async function cpyHsSave(brand, pt, heads) {
  const key = cpyHsKey(brand, pt), by = String((typeof ME !== 'undefined' && ME && ME.email) || '').toLowerCase();
  const styles = Object.assign({}, CPY_HS.saved);
  if (heads && heads.map(cpyLine).some(Boolean)) styles[key] = { heads: heads.map(cpyLine).filter(Boolean), by, at: Date.now() };
  else delete styles[key];
  CPY_HS.saved = styles;
  CPY_HS.edit = null;
  cpyHsChanged(false);
  if (typeof sqIsTest === 'function' && sqIsTest()) return false;
  if (typeof setDoc !== 'function' || typeof doc !== 'function' || typeof db === 'undefined') return false;
  try { await setDoc(doc(db, 'history', CPY_HS_DOC), { kind: 'cpyheads', styles, by, at: Date.now() }); return true; } catch (e) { return false; }
}
/** The context the text of the open draft is written with (its headings): New listing or Existing listing. */
function cpyHsCtx() {
  try {
    if (CL.mode === 'new') return typeof cnFacts === 'function' ? cpyCtxNew(cnFacts()) : null;
    return typeof clCpyCtx === 'function' ? clCpyCtx() : null;
  } catch (e) { return null; }
}
/** Step 2's card: "Headings: CPC · Tablecloth (from 290 listings)", the headings, and the team's editor. */
function cpyHsCardHtml() {
  if (typeof CL === 'undefined' || !CL || !CL.pt || (CL.mode !== 'new' && !CL.cloned)) return '';
  const fam = CL.mode !== 'new' && typeof fyActive === 'function' && fyActive();
  const hs = cpyHsFor(cpyHsBrand(), CL.pt);
  const cat = cpyHsCat(hs.pt).toLowerCase();
  const from = hs.from === 'saved' ? `the team's${hs.n ? ` — learned from ${hs.n} listing${hs.n === 1 ? '' : 's'}` : ''}` : hs.from === 'learned' ? `from ${hs.n} listing${hs.n === 1 ? '' : 's'}` : 'our default';
  const used = hs.from === 'learned' ? `used by ${hs.n} of ${hs.total} ${hs.brand} ${cat}${hs.total === 1 ? '' : 's'}${hs.skipped ? ` · ${hs.skipped} left out (another product's text)` : ''}`
    : hs.from === 'saved' ? `saved for the team${hs.by ? ` by ${hs.by}` : ''}${hs.at ? ` on ${new Date(hs.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : ''}`
    : `${hs.brand} has no ${cat} listing yet — the first one created becomes the style`;
  const cx = cpyHsCtx();
  const full = hs.from === 'default' ? Object.values(CPY_HOUSE_HEADS).slice(0, 7).map(w => `${w} -`) : cpyHsFull(hs.heads, cx && cx.f, (typeof cnS === 'function' && CL.mode === 'new' && cnS().bmax) || 7);
  const own = hs.from === 'default' ? 0 : Math.min(hs.heads.length, full.length);
  const list = `<ol class="cpy-hs-list" data-cpy-hs-list>${full.map((h, i) => `<li><b>${cpyEsc(h)}</b>${i >= own && hs.from !== 'default' ? ' <small class="muted">added — ours, in the same style</small>' : ''}</li>`).join('')}</ol>`;
  const edit = CPY_HS.edit || hs.heads.concat(['', '', '', '', '', '', '']).slice(0, Math.max(7, hs.heads.length));
  const editor = `<details class="fy-cmpbox" data-cpy-hs-edit${CPY_HS.edit ? ' open' : ''}><summary>Change the team's heading style</summary>`
    + `<div class="cpy-hs-in">${edit.map((h, i) => `<input data-cpy-hs-in="${i}" value="${cpyEsc(h)}" aria-label="heading ${i + 1}" placeholder="heading ${i + 1}">`).join('')}</div>`
    + `<small class="muted">Each heading exactly as it should be written (e.g. "PACKAGE INCLUDES -"). Empty boxes are left out; fewer than 7 → ours are added in the same style.</small><div class="cn-row">`
    + `<button type="button" class="sp-main" data-cpy="hssave" style="width:auto;padding:3px 12px">Save for the team</button>`
    + `<button type="button" class="ghost im-b" data-cpy="hsback"${hs.from === 'saved' ? '' : ' disabled'}>Back to learned</button></div></details>`;
  return `<div class="cw-card cpy-hs" data-cpy-hs><div class="cw-h">Heading style · ${cpyEsc(hs.label)} <small class="muted">${cpyEsc(used)}</small></div>`
    + `<div class="cpy-hs-line" data-cpy-hs-line>Headings: <b>${cpyEsc(hs.label)}</b> (${cpyEsc(from)})</div>`
    + (fam ? '<div class="muted" style="font-size:12px" data-cpy-hs-fam>This child follows its family\'s headings (Follow the family is on) — the family comes first; this style is for the rest.</div>' : '')
    + list + editor + '</div>';
}
/** Check rows: a row's headings against its brand + category style (not when it follows its family). → [message] */
function cpyHsRowMsgs(bullets) {
  if (typeof CL === 'undefined' || !CL || !CL.pt) return [];
  if (CL.mode !== 'new' && typeof fyActive === 'function' && fyActive()) return [];
  const hs = cpyHsFor(cpyHsBrand(), CL.pt);
  if (hs.from === 'default' || !hs.heads.length) return [];
  const got = (bullets || []).map(cpyLine).filter(Boolean).map(b => (typeof fyHead === 'function' ? (fyHead(b) || { raw: '' }).raw : ''));
  const bad = [];
  hs.heads.forEach((h, i) => { if (got[i] !== h) bad.push(`bullet ${i + 1} ${got[i] ? `"${got[i]}"` : i < got.length ? '(no heading)' : '(missing)'} — style "${h}"`); });
  return bad.length ? [`Headings differ from the ${hs.label} style: ${bad.slice(0, 2).join(' · ')}${bad.length > 2 ? ` (+${bad.length - 2} more)` : ''}`] : [];
}

/* ============================================================================================
 * THE SHAPE WORD IN A TITLE FOLLOWS THE ROW'S OWN SIZE (4 Dec 2026)
 *   60x60 / 54x54 → Square · 120x80 / 90x60 → Rectangle (oblong / rectangular are fine in the other text) · "90 Round" / a plain "90" →
 *   Round · Oval only when typed. Every title option and every row's title — also one copied from a family / model SKU of another shape.
 *   Never two shape words; never another row's size (Check rows says so, as an error).
 * ============================================================================================ */
const CPY_SHAPE_RE = /\b(?:square|rectangle|rectangular|oblong|round|circle|circular|oval)\b/gi;
const CPY_SHAPE_PROD = /\b(?:table\s?cloths?|table\s?covers?)\b/i;
/** The shape a size says: Square / Rectangle / Round / Oval (typed only) / '' (no size, three numbers). */
function cpyShapeWant(size, typed) {
  const s = String(size || '');
  if (/\boval\b/i.test(s) || /^oval$/i.test(cpyLine(typed))) return 'Oval';
  const n = (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  if (!n.length) return '';
  if (/\b(?:round|dia(?:meter)?)\b|Ø/i.test(s) || n.length === 1) return 'Round';
  if (n.length === 2) return n[0] === n[1] ? 'Square' : 'Rectangle';
  return '';
}
/** A title with the shape word its size says: the first shape word becomes it, a second one goes; none in a tablecloth title → put in
 *  before the product. o: { shape (typed, e.g. Oval), add: false (never add) } → { text, fixed }. */
function cpyTitleShape(title, size, o) {
  o = o || {};
  let t = String(title || '');
  const fixed = [], want = cpyShapeWant(size, o.shape);
  if (!want || !t) return { text: t, fixed };
  let first = true;
  t = t.replace(CPY_SHAPE_RE, w => {
    if (!first) { fixed.push(`Removed second shape "${w}"`); return ''; }
    first = false;
    if (w.toLowerCase() === want.toLowerCase()) return w === want ? w : want;
    fixed.push(`${cpyCap(w.toLowerCase())} → ${want} (${cpyLine(size)})`);
    return want;
  });
  if (first && o.add !== false) { const m = t.match(CPY_SHAPE_PROD); if (m) { t = t.slice(0, m.index) + want + ' ' + t.slice(m.index); fixed.push(`Added shape: ${want}`); } }
  return { text: t.replace(/\s{2,}/g, ' ').replace(/\s+([,.;:])/g, '$1').trim(), fixed };
}
/** Check rows: what is wrong with a row title's shape and size: [message] (errors). */
function cpyTitleShapeProblems(title, size, o) {
  o = o || {};
  const t = String(title || ''), out = [], want = cpyShapeWant(size, o.shape);
  const ws = t.match(CPY_SHAPE_RE) || [];
  if (ws.length > 1) out.push(`the title has two shape words: ${ws.join(', ')}`);
  if (want && ws.length && ws[0].toLowerCase() !== want.toLowerCase()) out.push(`the title says "${ws[0]}" — ${cpyLine(size)} is ${want}`);
  // another size than the row's own (never another row's size in a title)
  const n = (String(size || '').match(/\d+(?:\.\d+)?/g) || []).map(Number), round = want === 'Round';
  if (n.length && typeof hTitleSizes === 'function') {
    const same = z => { const m = z.one ? [z.a] : z.c == null ? [z.a, z.b] : [z.a, z.b, z.c]; return m.slice().sort((a, b) => a - b).join() === n.slice().sort((a, b) => a - b).join() || (round && m.length === 2 && m[0] === n[0] && m[1] === n[0]); };
    const zs = hTitleSizes(t, false).concat(round ? hTitleSizes(t, true).filter(z => z.one) : []);
    const other = zs.find(z => !same(z));
    if (other) out.push(`the title names another size: ${other.text} (this row is ${cpyLine(size)})`);
  }
  return out;
}

/* ----- clicks and typing (the heading style card) ----- */
function cpyClick(el) {
  const act = el.dataset.cpy, hs = cpyHsFor(cpyHsBrand(), CL.pt);
  const done = (ok, what) => { CL.msg = `${what}${ok ? ' for the whole team' : ' (this page only — not saved on the test site)'} — Prepare the text again to use it.`; if (typeof clDraw === 'function') clDraw(); return ok; };
  if (act === 'hssave') return cpyHsSave(hs.brand, hs.pt, CPY_HS.edit || hs.heads).then(ok => done(ok, `Heading style · ${hs.label} saved`));
  if (act === 'hsback') return cpyHsSave(hs.brand, hs.pt, null).then(ok => done(ok, `Heading style · ${hs.label} is the learned one again`));
  return null;
}
function cpyHsInput(el) {
  const hs = cpyHsFor(cpyHsBrand(), CL.pt);
  CPY_HS.edit = CPY_HS.edit || hs.heads.concat(['', '', '', '', '', '', '']).slice(0, Math.max(7, hs.heads.length));
  CPY_HS.edit[Number(el.dataset.cpyHsIn)] = el.value;
  return CPY_HS.edit;
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('click', e => { const el = e.target && e.target.closest ? e.target.closest('[data-cpy]') : null; if (el && !el.disabled) cpyClick(el); });
  document.addEventListener('input', e => { const t = e.target; if (t && t.dataset && t.dataset.cpyHsIn !== undefined) cpyHsInput(t); });
}
