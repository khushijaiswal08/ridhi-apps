/* ==== LABOUR & MAKING TIME · product type → colour → stage (Ravi, 7 Dec 2026) ====
 * Reports & analysis → "Labour & making time". For each product type, each colour, each stage
 * (printing, cutting, stitching, QC): pieces, the usual figure (median), the best-25 % figure ("ideal")
 * and reject / waste %. The figures are worked out in the database (core.labour_making_time,
 * supabase/labour_making_time.sql; rules in docs/labour/PLAN.md); this screen only shows them.
 *
 * Errors: a read that fails shows "Could not load" with the reason and a Try again button — never an
 * empty table that looks like "no work done". A figure standing on fewer than LAB_MIN_DAYS days is
 * greyed and marked "few days", never offered as a standard.
 */
const LAB_DB = {
  url: 'https://xkpktnsdmpkwaingvdbd.supabase.co',          // ERP database (Mumbai)
  key: 'sb_publishable_niq2DDjeCaqJl3_ccv0vtQ_BS8bqQ2Q',     // its publishable key: made for browsers, opens only the doors
};
const LAB_DAYS = 90;            // how far back the report looks
const LAB_MIN_DAYS = 5;         // fewer days than this → "few days", not a standard
const LAB_TIMEOUT_MS = 30000;
const LAB_STAGES = { '1 Printing': 'Printing', '2 Cutting': 'Cutting', '3 Stitching': 'Stitching', '4 QC': 'QC' };
const LAB = { rows: null, busy: false, error: '', open: new Set() };

function labRender() {
  if (LAB.busy) return ptEmpty('repTable', 'Loading making times…');
  if (LAB.error) return labShowError();
  if (LAB.rows === null) { labLoad(); return ptEmpty('repTable', 'Loading making times…'); }
  $('repKpis').innerHTML = labKpis(LAB.rows);
  $('repTable').innerHTML = labTable(labByProduct(LAB.rows));
}

async function labLoad() {
  LAB.busy = true; LAB.error = '';
  try { LAB.rows = labClean(await labAsk('labour_making_time')); }
  catch (e) { LAB.error = String((e && e.message) || e); console.warn('Labour & making time: could not load', e); }
  LAB.busy = false;
  if ($('repView').value === 'lab') labRender();
}

/** Asks one of the database's labour report doors (read only). One retry after 3 s.
 * Signed-in person only: the database checks the ERP sign-in itself. Answers the raw list. */
async function labAsk(door, ask = { p_days: LAB_DAYS }) {
  const user = typeof auth !== 'undefined' && auth && auth.currentUser;
  if (!user) throw new Error('Please sign in again.');
  const token = await user.getIdToken();
  for (let attempt = 1; ; attempt++) {
    try { return await labAskOnce(door, ask, token); }
    catch (e) { if (attempt >= 2) throw e; await new Promise(r => setTimeout(r, 3000)); }
  }
}

async function labAskOnce(door, ask, token) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), LAB_TIMEOUT_MS);
  try {
    const r = await fetch(LAB_DB.url + '/rest/v1/rpc/' + door, {
      method: 'POST', signal: stop.signal,
      headers: { apikey: LAB_DB.key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json',
        'Content-Profile': 'core', 'Accept-Profile': 'core' },
      body: JSON.stringify(ask),
    });
    if (!r.ok) throw new Error('database said ' + r.status + ': ' + (await r.text()).slice(0, 120));
    const list = await r.json();
    return Array.isArray(list) ? list : [];
  } finally { clearTimeout(timer); }
}

/** Database rows → plain report rows (numbers as numbers, nothing missing passed on as null). */
function labClean(list) {
  return (Array.isArray(list) ? list : []).map(r => ({
    product: String(r.product || 'Not set'), colour: String(r.colour || 'Not set'),
    stage: LAB_STAGES[r.stage] || String(r.stage || ''), order: String(r.stage || ''),
    pieces: +r.pieces || 0, days: +r.days || 0, unit: String(r.unit || ''),
    median: r.median === null ? null : +r.median, ideal: r.ideal === null ? null : +r.ideal,
    rejectPct: r.reject_pct === null ? null : +r.reject_pct,
  }));
}

/** Product → colours → stage rows; products and colours biggest first (by pieces at the busiest stage). */
function labByProduct(rows) {
  const products = new Map();
  rows.forEach(r => {
    if (!products.has(r.product)) products.set(r.product, new Map());
    const colours = products.get(r.product);
    if (!colours.has(r.colour)) colours.set(r.colour, []);
    colours.get(r.colour).push(r);
  });
  const size = list => Math.max(0, ...list.map(r => r.pieces));
  return [...products].map(([product, colours]) => {
    const list = [...colours].map(([colour, stages]) => ({ colour, stages: stages.sort((a, b) => a.order.localeCompare(b.order)), pieces: size(stages) }))
      .sort((a, b) => b.pieces - a.pieces);
    return { product, colours: list, pieces: list.reduce((s, c) => s + c.pieces, 0) };
  }).sort((a, b) => b.pieces - a.pieces);
}

function labKpis(rows) {
  const stitch = rows.filter(r => r.stage === 'Stitching' && r.days >= LAB_MIN_DAYS);
  const products = new Set(rows.map(r => r.product)).size;
  const colours = new Set(rows.map(r => r.product + '|' + r.colour)).size;
  return `<div class="kpi" style="flex-basis:100%">
    <div class="kpihead"><span class="kpiname">Labour &amp; making time</span>
      <span class="kpiwhen">last ${LAB_DAYS} days · usual = median · ideal = best 25 % · click a product to open its colours</span></div>
    <div class="metrics">
      <div class="metric"><div class="v">${nf(products)}</div><div class="l">Product types</div></div>
      <div class="metric"><div class="v">${nf(colours)}</div><div class="l">Product + colour</div></div>
      <div class="metric"><div class="v">${nf(stitch.length)}</div><div class="l">With a stitching time (≥ ${LAB_MIN_DAYS} days)</div></div>
    </div></div>`;
}

function labTable(products) {
  const head = '<thead><tr>' + ['Product / colour / stage', 'Pieces', 'Days', 'Usual', 'Ideal', 'Unit', 'Reject / waste %']
    .map((h, i) => `<th${i === 0 ? ' class="frz"' : (i < 5 || i === 6 ? ' class="num"' : '')}>${h}</th>`).join('') + '</tr></thead><tbody>';
  if (!products.length) return head + `<tr><td colspan="7" class="muted">No production in the last ${LAB_DAYS} days.</td></tr></tbody>`;
  return head + products.map(labProductRows).join('') + '</tbody>';
}

function labProductRows(p) {
  const open = LAB.open.has(p.product);
  const top = `<tr class="lab-product" data-lab="${esc(p.product)}" style="cursor:pointer;font-weight:700;background:var(--soft,#f6f6f6)">
    <td class="frz">${open ? '▾' : '▸'} ${esc(p.product)}</td><td class="num">${nf(p.pieces)}</td>
    <td colspan="5" class="muted">${nf(p.colours.length)} colours</td></tr>`;
  if (!open) return top;
  return top + p.colours.map(c => `<tr><td class="frz" style="padding-left:22px;font-weight:600">${esc(c.colour)}</td><td colspan="6"></td></tr>`
    + c.stages.map(labStageRow).join('')).join('');
}

function labStageRow(r) {
  const few = r.days < LAB_MIN_DAYS;
  const fig = v => v === null ? '—' : nf(v);
  return `<tr${few ? ' style="opacity:.55"' : ''}>
    <td class="frz" style="padding-left:44px">${esc(r.stage)}${few ? ' <span class="pill pill-out">few days</span>' : ''}</td>
    <td class="num">${nf(r.pieces)}</td><td class="num">${nf(r.days)}</td>
    <td class="num" style="font-weight:700">${fig(r.median)}</td><td class="num">${fig(r.ideal)}</td>
    <td>${esc(r.unit)}</td><td class="num">${fig(r.rejectPct)}</td></tr>`;
}

function labShowError() {
  $('repKpis').innerHTML = '';
  $('repTable').innerHTML = `<tbody><tr><td class="bad">Could not load Labour &amp; making time: ${esc(LAB.error)}
    <button type="button" id="labRetry" style="margin-left:8px">Try again</button></td></tr></tbody>`;
}

/* One listener on the table (it is redrawn often): open/close a product, or try the read again. */
$('repTable').addEventListener('click', e => {
  if ($('repView').value === 'labp') return labpClick(e);
  if ($('repView').value === 'labpe') return labpeClick(e);
  if ($('repView').value !== 'lab') return;
  if (e.target.closest('#labRetry')) { LAB.error = ''; LAB.rows = null; return labRender(); }
  const row = e.target.closest('tr.lab-product');
  if (!row) return;
  const name = row.getAttribute('data-lab');
  if (LAB.open.has(name)) LAB.open.delete(name); else LAB.open.add(name);
  labRender();
});
