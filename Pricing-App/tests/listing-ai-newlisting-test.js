/* Pricing-API/ListingAI.gs — the new_listing task (Create Listing "New listing", 1 Dec 2026): our textiles keep the house style exactly;
 * any other product (a moisture absorber) gets Brand · key facts · Product · Size in its own unit · Pack, and never Hand Block Print,
 * Inch, a shape, a pattern or cotton unless the page gives it. The prompt text and the facts Claude is sent, for both cases; and NOTHING
 * else in the prompt (every other task) changed since 1aeb341e.
 *   node tests/listing-ai-newlisting-test.js */
const fs = require('fs'), path = require('path'), cp = require('child_process');
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; console.log('  PASS ' + name); } else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? ' — ' + String(extra).slice(0, 900) : '')); } };
const FILE = path.join(__dirname, '..', '..', 'Pricing-API', 'ListingAI.gs');
const gs = fs.readFileSync(FILE, 'utf8');
const G = new Function(gs + '\n;return { AI_SYSTEM, AI_TASKS, aiPageFacts_ };')();
const NL = G.AI_SYSTEM.slice(G.AI_SYSTEM.indexOf('NEW LISTING FROM COMPETITORS'), G.AI_SYSTEM.indexOf('READ-ONLY ANSWERS'));
const one = s => s.replace(/'\s*\n\s*'\s*/g, ' ').replace(/\s+/g, ' ');           // the prompt as one line (its rows joined)
const nl = one(NL);

console.log('== the new_listing prompt: our textiles ==');
ok('textile: "OUR TEXTILES (FACTS.ours.textile true — tablecloth, runner, napkin, placemat, cushion / pillow cover, quilt, bedding, bag…)"', /OUR TEXTILES \(FACTS\.ours\.textile true — tablecloth, runner, napkin, placemat, cushion \/ pillow cover, quilt, bedding, bag…\)/.test(nl), nl.slice(0, 300));
ok('…the house style exactly: Brand · Colour · Hand Block Print · Shape · Product · Size Inch, bigger first (120x80 Inch), shape from the size, pattern when given',
  /house style exactly — Brand · Colour · Hand Block Print · Shape · Product · Size Inch/.test(nl) && /bigger number first \(120x80 Inch\)/.test(nl) && /the shape the size says/.test(nl) && /pattern \/ design name when FACTS\.ours\.design gives it/.test(nl));

console.log('== the new_listing prompt: any other product ==');
ok('non-textile: "ANY OTHER PRODUCT (FACTS.ours.textile false …): Brand · key facts · Product · Size in its own unit · Pack"', /ANY OTHER PRODUCT \(FACTS\.ours\.textile false, e\.g\. a moisture absorber\): Brand · key facts \(material, colour\) · Product · Size in its own unit · Pack/.test(nl));
ok('…the example "Ridhi Activated Charcoal Moisture Absorber 10.5 oz, Pack of 10"', nl.includes('"Ridhi Activated Charcoal Moisture Absorber 10.5 oz, Pack of 10"'));
ok('…the size in its own unit, never converted, never "Inch", never length x breadth; the pack as given', /never converted, never "Inch", never turned into length x breadth\); the pack as FACTS\.ours\.pack/.test(nl));
ok('…NEVER Hand Block Print, a shape, a pattern name, cotton or another material unless FACTS.ours gives it — in every field', /NEVER write Hand Block Print \(or block print\), a shape, a pattern name, cotton or any other material unless FACTS\.ours gives it \(print, shape, design, material\) — in the titles, bullets, description, highlights and search terms alike/.test(nl));
ok('…no fact invented: unknown = left out', /a fact FACTS\.ours does not give is left out — never guessed/.test(nl));
ok('both: our brands and never another brand (the absolute rules)', /Both: our brand names and never another brand's name, exactly as in the absolute rules/.test(nl) && /2\. Never name another brand/.test(G.AI_SYSTEM));
ok('the titles follow FACTS.titleOrder (the order above for this product) — no textile order forced on every product', /each in the order FACTS\.titleOrder \(the order above for this product\)/.test(nl) && !/each in our format FACTS\.titleOrder \(Brand · Colour · Hand Block Print/.test(nl));
ok('search terms: the important (print) words only for our textiles', /important words \(for our textiles only\)/.test(nl));

console.log('== the facts Claude is sent (aiPageFacts_) ==');
const facts = ours => G.aiPageFacts_('new_listing', 'SP', { d: JSON.stringify({ ours, order: 'x', competitors: [{ t: 'DampRid Moisture Absorber 10.5 oz', b: ['b'], a: 'material: Activated Charcoal' }] }) });
const nt = facts({ productType: 'DEHUMIDIFIER', product: 'Moisture Absorber', material: 'Activated Charcoal', size: '10.5 oz', pack: 'Pack of 10', textile: false });
ok('non-textile: no colour needed; textile false, pack and size as typed go with the question', nt.ok && nt.facts.ours.textile === false && nt.facts.ours.pack === 'Pack of 10' && nt.facts.ours.size === '10.5 oz' && nt.facts.ours.colour === '' && nt.facts.ours.print === '', JSON.stringify(nt));
const nt0 = facts({ productType: 'DEHUMIDIFIER', textile: false });
ok('…without a product name: refused in plain words (no Claude call)', !nt0.ok && /product type and the product name first/.test(nt0.reason), JSON.stringify(nt0));
const tx = facts({ productType: 'TABLECLOTH', product: 'Tablecloth', colour: 'Natural Spring', size: '120x80 Inch', shape: 'Rectangle', textile: true, print: 'Hand Block Print' });
ok('textile: as before — colour, size, shape, print with textile true', tx.ok && tx.facts.ours.textile === true && tx.facts.ours.shape === 'Rectangle' && tx.facts.ours.print === 'Hand Block Print');
const tx0 = facts({ productType: 'TABLECLOTH', product: 'Tablecloth', textile: true });
ok('…a textile without colour / size: refused as before', !tx0.ok && /product type, colour and size first/.test(tx0.reason));
const old = facts({ productType: 'TABLECLOTH', product: 'Tablecloth', colour: 'Indigo', size: '54x54 Inch' });
ok('a page from before (no textile flag): treated as a textile, as before', old.ok && old.facts.ours.textile === true);

console.log('== nothing else changed ==');
let base = '';
try { base = cp.execSync('git show 1aeb341e:Pricing-API/ListingAI.gs', { cwd: path.join(__dirname, '..', '..'), maxBuffer: 1e8 }).toString('utf8'); } catch (e) { base = ''; }
if (base) {
  const B = new Function(base + '\n;return { AI_SYSTEM, AI_TASKS, aiPageFacts_ };')();
  // (2 Dec 2026: the follow_family task — Create Listing "Follow the family" — is added in its own blocks, set aside here; tested in
  //  family-format-test.js. The status answer lists the tasks.)
  const outside = t => t.slice(0, t.indexOf('NEW LISTING FROM COMPETITORS')) + t.slice(t.indexOf('READ-ONLY ANSWERS'));
  ok('every other part of the prompt (titles fix, search terms &win= / &now=, every other task) is word for word as in 1aeb341e', outside(B.AI_SYSTEM) === outside(G.AI_SYSTEM));
  const others = T => JSON.stringify(Object.fromEntries(Object.entries(T).filter(([k]) => k !== 'follow_family')));
  ok('the task list and every answer shape unchanged (follow_family added)', others(B.AI_TASKS) === others(G.AI_TASKS) && !!G.AI_TASKS.follow_family);
  // the file outside the new_listing prompt and its facts branch: the same lines
  const strip = t => t.replace(/'NEW LISTING FROM COMPETITORS[\s\S]*?'READ-ONLY ANSWERS/, '').replace(/  if \(task === 'new_listing'\) \{\r?\n    var o = d\.ours[\s\S]*?competitors: comps \} \};\r?\n  \}/, '')
    .replace(/ \*   follow_family {2,}[^\n]*\n \* {30,}[^\n]*\n/, '').replace(/\/\/ Create Listing "Follow the family"[^\n]*\nAI_TASKS\.follow_family = [^\n]*\n/, '')
    .replace(/  if \(task === 'follow_family'\) \{\r?\n[\s\S]*?\r?\n  \}\r?\n/g, '').replace(', tasks: Object.keys(AI_TASKS) }', ' }');
  ok('the rest of the file is line for line the same (only the new_listing prompt and its facts changed)', strip(base) === strip(gs));
  for (const t of ['fix_first', 'title_template', 'bsr_why', 'category_suggest']) {
    const d = { items: [{ sku: 'A', level: 'imp', problems: ['p'] }], pt: 'TABLECLOTH', weekA: {}, weekB: {}, options: [{ id: '123', path: 'x' }] };
    let a, b;
    try { a = JSON.stringify(G.aiPageFacts_(t, 'SP', { d: JSON.stringify(d) })); } catch (e) { a = 'throws'; }
    try { b = JSON.stringify(B.aiPageFacts_(t, 'SP', { d: JSON.stringify(d) })); } catch (e) { b = 'throws'; }
    ok(`…the facts of ${t} the same as before`, a === b);
  }
} else ok('1aeb341e is in this repository (the baseline)', false);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
