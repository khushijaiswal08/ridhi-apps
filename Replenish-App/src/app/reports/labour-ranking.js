/* ==== L.M.S · RANKING · every person against the ideal for their own work (Ravi, 8 Dec 2026) ====
 * Asked: "Person A makes a Yellow Citrine lampshade in 5 days, Person B an Asparagus Green tablecloth in 6 — check each
 * against the ideal for that article + colour, say A is 50 % and B is 70 %, and compare them with every other angle too."
 *
 * For each department, person, article and colour (a "group"), four parts are measured against the IDEAL for the same
 * department + article + colour, taken from everybody's work in the chosen dates:
 *   Speed    40  stitching: working hours per piece (issue → last hand-in, 9 am–6 pm India time, Sundays off);
 *                printers: days from order to delivery; cutting and QC: pieces per day.   Ideal = best 25 %.
 *   Quality  30  stitching: reject % (good pieces ÷ the ideal's good pieces).
 *   Quantity 20  stitching: pieces per working day; printers: quantity per delivery day.   Ideal = best 25 % of people.
 *   Time     10  printers: deliveries on or before the due date.                           Ideal = 100 %.
 * Each part is 0–100 % of its ideal (never above 100). A part a department does not have is left out and the rest is
 * scaled back to 100 — the screen says which parts counted. Under LRK_MIN_PEERS pieces of work for the article + colour,
 * the ideal comes from the whole article ("article ideal"); under that too, the group is "data kam" and not scored.
 * A person's % is their groups' %, weighted by pieces. Not measured yet: printer quality (QC does not note the printer),
 * cutting waste (the cut list does not carry fabric used per person), QC quality.
 * Errors: as the other tabs — a failed read shows its reason and Try again (reports/labour-time.js).
 */
const LRK_WEIGHTS = { speed: 40, quality: 30, quantity: 20, time: 10 };
const LRK_PART_NAMES = { speed: 'Speed', quality: 'Quality', quantity: 'Quantity', time: 'Time' };
const LRK_MIN_PEERS = 5;           // fewer pieces of work than this for an article + colour: use the article's ideal
const LRK_BEST_SHARE = 0.25;       // the ideal is the best 25 %
const LRK_DAY_OPENS = 9;           // working hours, India time (Ravi, 8 Dec: 9 am – 6 pm, Sunday off)
const LRK_DAY_CLOSES = 18;
const LRK_IST_MS = 5.5 * 3600000;
const LRK_DAY_MS = 86400000;
const LRK_HOUR_MS = 3600000;
const LRK = { jobs: null, busy: false, error: '', open: new Set() };

function lrkRender() {
  const failed = [LRK, LABP, LABPE].find(view => view.error);
  if (failed) return lrkShowError(failed.error);
  if (LRK.jobs === null && !LRK.busy) lrkLoad();
  if (LABP.rows === null && !LABP.busy) labpLoad();
  if (LABPE.rows === null && !LABPE.busy) labpeLoad();
  if (LRK.jobs === null || LABP.rows === null || LABPE.rows === null) return ptEmpty(LAB_BODY, 'Loading everybody\'s work…');
  $(LAB_BODY).innerHTML = lrkTable(lrkPeople(lrkItems(LRK.jobs, LABP.rows, LABPE.rows)));
}

async function lrkLoad() {
  LRK.busy = true; LRK.error = '';
  const asked = labRangeKey();
  try { const jobs = lrkCleanJobs(await labAsk('labour_stitch_jobs', labRange())); if (asked === labRangeKey()) LRK.jobs = jobs; }
  catch (e) { LRK.error = String((e && e.message) || e); console.warn('L.M.S ranking: could not load stitching jobs', e); }
  LRK.busy = false;
  lbrDraw();
}

function lrkCleanJobs(list) {
  return (Array.isArray(list) ? list : []).map(r => ({
    person: String(r.person || 'Not set'), product: String(r.product || 'Not set'), colour: String(r.colour || 'Not set'),
    started: Date.parse(r.started), finished: Date.parse(r.finished), pieces: +r.pieces || 0, rejected: +r.rejected || 0,
  })).filter(j => j.pieces > 0 && j.finished >= j.started);
}

/** Working hours between two moments: 9 am – 6 pm India time, Monday to Saturday. */
function lrkWorkHours(startMs, endMs) {
  if (!(endMs > startMs)) return 0;
  let worked = 0;
  for (let day = Math.floor((startMs + LRK_IST_MS) / LRK_DAY_MS); day <= Math.floor((endMs + LRK_IST_MS) / LRK_DAY_MS); day++) {
    if (new Date(day * LRK_DAY_MS).getUTCDay() === 0) continue;
    const opens = day * LRK_DAY_MS - LRK_IST_MS + LRK_DAY_OPENS * LRK_HOUR_MS;
    const closes = day * LRK_DAY_MS - LRK_IST_MS + LRK_DAY_CLOSES * LRK_HOUR_MS;
    worked += Math.max(0, Math.min(endMs, closes) - Math.max(startMs, opens));
  }
  return worked / LRK_HOUR_MS;
}

function lrkIndiaDay(ms) { return new Date(ms + LRK_IST_MS).toISOString().slice(0, 10); }

/* ---- One "item" = one piece of measured work: a stitching job, a printer delivery, a cutting or QC day ---- */

function lrkItems(jobs, deliveries, peopleRows) {
  const stitch = jobs.map(j => ({ dept: 'Stitching', person: j.person, product: j.product, colour: j.colour, pieces: j.pieces,
    rejected: j.rejected, day: lrkIndiaDay(j.finished), workHours: lrkWorkHours(j.started, j.finished),
    clockHours: (j.finished - j.started) / LRK_HOUR_MS }));
  const printed = deliveries.map(d => ({ dept: 'Printing', person: d.printer, product: d.product + ' · ' + d.kind, colour: d.colour,
    pieces: d.delivered, day: d.deliveredOn, days: labpDays(d.orderDate, d.deliveredOn), due: d.due }));
  const daily = peopleRows.filter(r => (r.dept === 'Cutting' || r.dept === 'QC') && r.pieces > 0)
    .map(r => ({ dept: r.dept, person: r.person, product: r.product, colour: r.colour, pieces: r.pieces, day: r.day }));
  return stitch.concat(printed, daily);
}

/** What each department's speed figure is, and whether lower or higher is better. */
const LRK_SPEED = {
  Stitching: { unit: 'working hrs/piece', lowerIsBetter: true, ofItem: i => (i.workHours > 0 ? i.workHours / i.pieces : null),
    ofGroup: list => lrkRatio(lrkSum(list.filter(i => i.workHours > 0), 'workHours'), lrkSum(list.filter(i => i.workHours > 0), 'pieces')) },
  Printing: { unit: 'days order → delivery', lowerIsBetter: true, ofItem: i => i.days, ofGroup: list => labpPct(list.map(i => i.days), 0.5) },
  Cutting: { unit: 'pieces/day', lowerIsBetter: false, ofItem: i => i.pieces, ofGroup: list => labpPct(lrkDayTotals(list), 0.5) },
  QC: { unit: 'pieces checked/day', lowerIsBetter: false, ofItem: i => i.pieces, ofGroup: list => labpPct(lrkDayTotals(list), 0.5) },
};

function lrkSum(list, field) { return list.reduce((s, i) => s + (i[field] || 0), 0); }
function lrkRatio(a, b) { return b > 0 ? a / b : null; }
function lrkDayTotals(list) {
  const days = new Map();
  list.forEach(i => days.set(i.day, (days.get(i.day) || 0) + i.pieces));
  return [...days.values()];
}

/** The parts a group has (null = this department does not have that part). */
function lrkGroupFigures(dept, list) {
  const pieces = lrkSum(list, 'pieces'), days = new Set(list.map(i => i.day)).size;
  const withDue = dept === 'Printing' ? list.filter(i => i.due && i.day) : [];
  return {
    speed: LRK_SPEED[dept].ofGroup(list),
    quality: dept === 'Stitching' ? lrkRatio(lrkSum(list, 'rejected') * 100, pieces + lrkSum(list, 'rejected')) : null,
    quantity: dept === 'Stitching' || dept === 'Printing' ? lrkRatio(pieces, days) : null,
    time: withDue.length ? withDue.filter(i => i.day <= i.due).length * 100 / withDue.length : null,
    pieces, work: list.length,
    clockPerPiece: dept === 'Stitching' ? lrkRatio(lrkSum(list, 'clockHours'), pieces) : null,
    daysPerJob: dept === 'Stitching' ? lrkRatio(lrkSum(list, 'clockHours') / 24, list.length) : null,
  };
}

/* ---- Ideals: the best 25 % for the same department + article + colour (or + article when too few) ---- */

function lrkIdeals(groups, items) {
  const ideals = new Map();
  const peerItems = (dept, product, colour) => items.filter(i => i.dept === dept && i.product === product && (colour === null || i.colour === colour));
  const peerGroups = (dept, product, colour) => groups.filter(g => g.dept === dept && g.product === product && (colour === null || g.colour === colour));
  groups.forEach(g => {
    const key = g.dept + '|' + g.product + '|' + g.colour;
    if (ideals.has(key)) return;
    let basis = 'colour', mine = peerItems(g.dept, g.product, g.colour), theirs = peerGroups(g.dept, g.product, g.colour);
    if (mine.length < LRK_MIN_PEERS) { basis = 'article'; mine = peerItems(g.dept, g.product, null); theirs = peerGroups(g.dept, g.product, null); }
    if (mine.length < LRK_MIN_PEERS) return ideals.set(key, null);
    const speed = LRK_SPEED[g.dept];
    ideals.set(key, {
      basis,
      speed: labpPct(mine.map(speed.ofItem).filter(v => v !== null), speed.lowerIsBetter ? LRK_BEST_SHARE : 1 - LRK_BEST_SHARE),
      quality: labpPct(theirs.map(t => t.figures.quality).filter(v => v !== null), LRK_BEST_SHARE),
      quantity: labpPct(theirs.map(t => t.figures.quantity).filter(v => v !== null), 1 - LRK_BEST_SHARE),
      time: 100,
    });
  });
  return ideals;
}

/** One part as a % of its ideal, 0–100. */
function lrkPartPct(part, dept, actual, ideal) {
  if (actual === null || actual === undefined || ideal === null || ideal === undefined) return null;
  const pct = part === 'quality' ? (100 - actual) * 100 / Math.max(100 - ideal, 1)
    : part === 'speed' && LRK_SPEED[dept].lowerIsBetter ? (actual > 0 ? ideal * 100 / actual : 100)
      : (ideal > 0 ? actual * 100 / ideal : 100);
  return Math.max(0, Math.min(100, Math.round(pct)));
}

/** Weighted % over the parts that exist; null when none does. */
function lrkFinal(parts) {
  const counted = Object.keys(LRK_WEIGHTS).filter(p => parts[p] !== null && parts[p] !== undefined);
  if (!counted.length) return null;
  const weight = counted.reduce((s, p) => s + LRK_WEIGHTS[p], 0);
  return Math.round(counted.reduce((s, p) => s + parts[p] * LRK_WEIGHTS[p], 0) / weight);
}

/** Department + person rows, best first, each with its article + colour groups. */
function lrkPeople(items) {
  const groupsByKey = new Map();
  items.forEach(i => {
    const key = [i.dept, i.person, i.product, i.colour].join('\u0001');
    if (!groupsByKey.has(key)) groupsByKey.set(key, { dept: i.dept, person: i.person, product: i.product, colour: i.colour, list: [] });
    groupsByKey.get(key).list.push(i);
  });
  const groups = [...groupsByKey.values()].map(g => Object.assign(g, { figures: lrkGroupFigures(g.dept, g.list) }));
  const ideals = lrkIdeals(groups, items);
  groups.forEach(g => {
    g.ideal = ideals.get(g.dept + '|' + g.product + '|' + g.colour);
    g.parts = {};
    Object.keys(LRK_WEIGHTS).forEach(p => { g.parts[p] = g.ideal ? lrkPartPct(p, g.dept, g.figures[p], g.ideal[p]) : null; });
    g.final = lrkFinal(g.parts);
  });
  const people = new Map();
  groups.forEach(g => {
    const key = g.dept + '|' + g.person;
    if (!people.has(key)) people.set(key, { key, dept: g.dept, person: g.person, groups: [] });
    people.get(key).groups.push(g);
  });
  return [...people.values()].map(lrkPersonFigures).sort((a, b) => (b.final === null ? -1 : b.final) - (a.final === null ? -1 : a.final));
}

/** A person's parts and final: their scored groups' figures weighted by pieces. */
function lrkPersonFigures(person) {
  const scored = person.groups.filter(g => g.final !== null);
  const avg = pick => {
    const has = scored.filter(g => pick(g) !== null);
    const weight = has.reduce((s, g) => s + g.figures.pieces, 0);
    return weight ? Math.round(has.reduce((s, g) => s + pick(g) * g.figures.pieces, 0) / weight) : null;
  };
  const parts = {};
  Object.keys(LRK_WEIGHTS).forEach(p => { parts[p] = avg(g => g.parts[p]); });
  person.groups.sort((a, b) => b.figures.pieces - a.figures.pieces);
  return Object.assign(person, { parts, final: avg(g => g.final), main: person.groups[0],
    work: person.groups.reduce((s, g) => s + g.figures.work, 0), pieces: person.groups.reduce((s, g) => s + g.figures.pieces, 0) });
}

/* ---- Screen ---- */

function lrkTable(people) {
  const cols = ['Department / person', 'Main work', 'Jobs / days', 'Pieces', 'Speed %', 'Quality %', 'Quantity %', 'Time %', 'Final %'];
  const head = '<thead><tr>' + cols.map((h, i) => `<th${i < 2 ? (i === 0 ? ' class="frz"' : '') : ' class="num"'}>${h}</th>`).join('') + '</tr></thead><tbody>';
  if (!people.length) return head + `<tr><td colspan="9" class="muted">No work between ${esc(LBR.from)} and ${esc(LBR.to)}.</td></tr></tbody>`;
  return head + people.map(lrkPersonRows).join('') + `<tr><td colspan="9" class="muted" style="padding-top:12px">
    Each % is against the ideal (best 25 %) for the same department, article and colour in these dates; never above 100.
    Final = Speed 40 · Quality 30 · Quantity 20 · Time 10, over the parts the department has. "—" = not measured for this department.
    Stitching speed = working hours per piece, 9 am–6 pm, Sundays off.</td></tr></tbody>`;
}

function lrkPct(v, bold) {
  if (v === null || v === undefined) return '<td class="num muted">—</td>';
  const colour = v >= 80 ? 'var(--good,#1a7f37)' : v < 50 ? 'var(--bad,#c62828)' : 'inherit';
  return `<td class="num" style="color:${colour}${bold ? ';font-weight:700' : ''}">${nf(v)}</td>`;
}

function lrkPersonRows(p) {
  const open = LRK.open.has(p.key);
  const main = p.main ? esc(p.main.product) + ' · ' + esc(p.main.colour) : '';
  const top = `<tr class="lrk-row" data-lrk="${esc(p.key)}" style="cursor:pointer">
    <td class="frz">${open ? '▾' : '▸'} <span class="muted">${esc(p.dept)}</span> · <b>${esc(p.person)}</b></td>
    <td>${main}</td><td class="num">${nf(p.work)}</td><td class="num">${nf(Math.round(p.pieces))}</td>
    ${['speed', 'quality', 'quantity', 'time'].map(part => lrkPct(p.parts[part])).join('')}${p.final === null ? '<td class="num muted">data kam</td>' : lrkPct(p.final, true)}</tr>`;
  return open ? top + p.groups.map(lrkGroupRow).join('') : top;
}

function lrkGroupRow(g) {
  const speed = LRK_SPEED[g.dept], fig = v => (v === null || v === undefined ? '—' : nf(Math.round(v * 10) / 10));
  const extra = g.dept === 'Stitching' ? ` · clock ${fig(g.figures.clockPerPiece)} hrs/piece · ${fig(g.figures.daysPerJob)} days/job` : '';
  const ideal = g.ideal ? `ideal ${fig(g.ideal.speed)}${g.ideal.basis === 'article' ? ' (article ideal)' : ''}` : 'data kam';
  return `<tr style="font-size:.92em">
    <td class="frz" style="padding-left:28px">${esc(g.product)} · ${esc(g.colour)}
      <div class="muted">${fig(g.figures.speed)} ${esc(speed.unit)} · ${ideal}${extra}</div></td>
    <td></td><td class="num">${nf(g.figures.work)}</td><td class="num">${nf(Math.round(g.figures.pieces))}</td>
    ${['speed', 'quality', 'quantity', 'time'].map(part => lrkPct(g.parts[part])).join('')}${g.final === null ? '<td class="num muted">data kam</td>' : lrkPct(g.final, true)}</tr>`;
}

function lrkShowError(reason) {
  $(LAB_BODY).innerHTML = `<tbody><tr><td class="bad">Could not load L.M.S ranking: ${esc(reason)}
    <button type="button" id="lrkRetry" style="margin-left:8px">Try again</button></td></tr></tbody>`;
}

/** Click on the table while Ranking is open (passed on by reports/labour-page.js). */
function lrkClick(e) {
  if (e.target.closest('#lrkRetry')) { [LRK, LABP, LABPE].forEach(v => { v.error = ''; }); LRK.jobs = null; LABP.rows = null; LABPE.rows = null; return lbrDraw(); }
  const row = e.target.closest('tr.lrk-row');
  if (!row) return;
  const key = row.getAttribute('data-lrk');
  if (LRK.open.has(key)) LRK.open.delete(key); else LRK.open.add(key);
  lrkRender();
}

/** Excel rows: one per person + article + colour. */
function lrkExport(people) {
  const fig = v => (v === null || v === undefined ? '' : Math.round(v * 10) / 10);
  return { name: 'lms-ranking', cols: ['Department', 'Person', 'Article', 'Colour', 'Jobs / days', 'Pieces', 'Speed', 'Speed unit', 'Ideal speed', 'Ideal from',
    'Speed %', 'Quality %', 'Quantity %', 'Time %', 'Final %', 'Person final %'],
  rows: people.flatMap(p => p.groups.map(g => [p.dept, p.person, g.product, g.colour, g.figures.work, Math.round(g.figures.pieces),
    fig(g.figures.speed), LRK_SPEED[g.dept].unit, g.ideal ? fig(g.ideal.speed) : '', g.ideal ? g.ideal.basis : 'data kam',
    g.parts.speed, g.parts.quality, g.parts.quantity, g.parts.time, g.final, p.final])) };
}
