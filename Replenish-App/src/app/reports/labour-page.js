/* ==== LABOUR PAGE · Reports & analysis → Labour (Ravi, 7 Dec 2026: "mujhe ek complete page alag chahiye") ====
 * One admin-only page: summary cards on top, five tabs (Ranking, Articles, Printers, People, Printer score), one Se–Tak
 * date range for all of them, an Excel (CSV) download per tab. The tabs themselves live in labour-time.js (Articles),
 * labour-printers.js, labour-people.js; this file is the page around them, the printer score and the downloads.
 * The figures come from three database doors that only an admin may open (supabase/labour_making_time.sql);
 * hiding the tab is only the front door. Rules behind every figure: docs/labour/PLAN.md.
 *
 * PRINTER SCORE (out of 100), cut and running printers ranked separately:
 *   Speed   40 = 40 × (fastest printer's usual days to deliver ÷ this printer's usual days), same kind.
 *   On time 30 = 30 × (100 − late %) ÷ 100.
 *   Quality 30 = not counted yet: QC does not yet note which printer a reject belongs to. Until it does, the score is
 *               worked out on the 70 points that exist and shown out of 100, with the quality part marked pending.
 *   Fewer than LBR_MIN_DELIVERIES deliveries: "data kam", listed without a rank.
 * Errors: a failed read shows its reason and Try again in the table (see the tabs); the page never shows an empty
 * table that looks like "no work done".
 */
const LBR_MIN_DELIVERIES = 5;     // fewer deliveries than this: the printer's score is "data kam"
const LBR_SPEED_POINTS = 40;
const LBR_ON_TIME_POINTS = 30;
const LBR_DEFAULT_DAYS = 30;
const LBR_TABS = [['rank', 'Ranking'], ['art', 'Articles'], ['prn', 'Printers'], ['ppl', 'People'], ['score', 'Printer score']];
const LBR_QUICK = [['week', 'Is hafte'], ['d30', 'Pichle 30 din'], ['month', 'Is mahine'], ['lastmonth', 'Pichle mahine'], ['d90', 'Pichle 90 din']];
const LBR = { tab: 'rank', from: '', to: '', built: false, scoreKind: 'total', scorePick: '' };
/* Printer score filter (Ravi, 9 Dec: "pehle cutting aur running ka total, phir filter"): Total first. */
const LBR_SCORE_KINDS = [['total', 'Total'], ['cut', 'Cutting'], ['running', 'Running']];

/** The Labour tab was opened: first time builds the page and asks for the last 30 days; later opens just show it. */
function lbrOpen() {
  if (!LBR.built) {
    const range = lbrQuickRange('d30', lbrToday());
    LBR.from = range.from; LBR.to = range.to;
    $('paneLbr').innerHTML = lbrShell();
    LBR.built = true;
  }
  lbrDraw();
}

/** Today's business date, India time (YYYY-MM-DD). */
function lbrToday() { return new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10); }

function lbrDayMs(day) { return Date.parse(day + 'T00:00:00Z'); }
function lbrDayText(ms) { return new Date(ms).toISOString().slice(0, 10); }

/** The Se–Tak dates a quick button stands for, worked from today's date. */
function lbrQuickRange(kind, today) {
  const t = lbrDayMs(today), dayMs = 86400000, d = new Date(t);
  const monthStart = lbrDayText(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  if (kind === 'week') return { from: lbrDayText(t - ((d.getUTCDay() + 6) % 7) * dayMs), to: today };
  if (kind === 'month') return { from: monthStart, to: today };
  if (kind === 'lastmonth') return { from: lbrDayText(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)), to: lbrDayText(lbrDayMs(monthStart) - dayMs) };
  const days = kind === 'd90' ? 90 : LBR_DEFAULT_DAYS;
  return { from: lbrDayText(t - (days - 1) * dayMs), to: today };
}

function lbrShell() {
  const tabs = LBR_TABS.map(([key, name]) => `<button type="button" class="ghost lbr-tab" data-lbr-tab="${key}">${name}</button>`).join(' ');
  const quick = LBR_QUICK.map(([key, name]) => `<button type="button" class="ghost" data-lbr-quick="${key}">${name}</button>`).join(' ');
  return `<div class="card" style="padding:12px 14px">
    <div class="toolbar" style="flex-wrap:wrap;gap:8px;align-items:flex-end">
      <label>Se <input type="date" id="lbrFrom" value="${esc(LBR.from)}"></label>
      <label>Tak <input type="date" id="lbrTo" value="${esc(LBR.to)}"></label>
      ${quick}
      <span style="flex:1"></span>
      <button type="button" id="lbrExport" title="Download this tab as an Excel (CSV) file">Excel download</button>
    </div>
    <div class="muted" style="margin-top:6px">Usual = median · ideal = best 25 % · figures from work entered in these dates · only admins can open this page</div>
  </div>
  <div id="lbrCards" class="kpis" style="margin-top:10px"></div>
  <div class="toolbar" style="margin-top:10px;gap:6px">${tabs}</div>
  <div class="card xlwrap" style="margin-top:12px"><table class="xl" id="${LAB_BODY}"></table></div>`;
}

/** Draws the cards, the tab buttons, the dates and the open tab. Called when the page opens and whenever a read finishes. */
function lbrDraw() {
  if (!LBR.built || !$('lbrCards')) return;
  $('lbrCards').innerHTML = lbrCards();
  if ($('lbrFrom')) { $('lbrFrom').value = LBR.from; $('lbrTo').value = LBR.to; }
  document.querySelectorAll('#paneLbr .lbr-tab').forEach(b => {
    const on = b.getAttribute('data-lbr-tab') === LBR.tab;
    b.classList.toggle('on', on); b.style.fontWeight = on ? '700' : '400';
  });
  if (LBR.tab === 'rank') lrkRender();
  else if (LBR.tab === 'art') labRender();
  else if (LBR.tab === 'prn') labpRender();
  else if (LBR.tab === 'ppl') labpeRender();
  else lbrScoreRender();
}

/** New dates (only a full, in-order range is asked for): every tab reads again for them. */
function lbrSetRange(from, to) {
  if (!from || !to || to < from) return;
  LBR.from = from; LBR.to = to;
  [LAB, LABP, LABPE].forEach(view => { view.rows = null; view.error = ''; });
  LRK.jobs = null; LRK.error = '';
  lbrDraw();
}

function lbrCards() {
  const deliveries = LABP.rows ? labpFigures(LABP.rows) : null;
  const people = LABPE.rows ? lbrPeopleTotals(LABPE.rows) : null;
  const fig = v => (v === null || v === undefined ? '…' : nf(v));
  const card = (value, label, bad) => `<div class="metric"><div class="v"${bad ? ' style="color:var(--bad)"' : ''}>${value}</div><div class="l">${label}</div></div>`;
  return `<div class="kpi" style="flex-basis:100%"><div class="metrics">
    ${card(LABP.rows ? nf(new Set(LABP.rows.map(r => r.printer)).size) : '…', 'Printers')}
    ${card(fig(deliveries && deliveries.deliveries), 'Printer deliveries')}
    ${card(fig(deliveries && deliveries.usual), 'Days to deliver (usual)')}
    ${card(fig(deliveries && deliveries.latePct), 'Late %', deliveries && deliveries.latePct > 50)}
    ${card(fig(people && people.people), 'People')}
    ${card(fig(people && people.pieces), 'Pieces handled')}
    ${card(fig(people && people.rejectPct), 'Stitching + QC reject %')}
  </div></div>`;
}

function lbrPeopleTotals(rows) {
  const work = rows.filter(r => r.dept === 'Stitching' || r.dept === 'QC');
  const pieces = work.reduce((s, r) => s + r.pieces, 0), rejected = work.reduce((s, r) => s + r.rejected, 0);
  const base = pieces + work.filter(r => r.dept === 'Stitching').reduce((s, r) => s + r.rejected, 0);
  return { people: new Set(rows.map(r => r.dept + '|' + r.person)).size, pieces: Math.round(rows.reduce((s, r) => s + r.pieces, 0)),
    rejectPct: base ? Math.round(rejected * 1000 / base) / 10 : null };
}

/* ---- Printer score ---- */

/** One score row per printer and kind (cut / running), from the printer delivery rows. Ranked inside each kind. */
function lbrScores(rows) {
  const entries = [];
  labpGroup(rows, 'printer').forEach(([printer, list]) => labpGroup(list, 'kind').forEach(([kind, own]) => {
    const f = labpFigures(own);
    entries.push({ printer, kind, deliveries: f.deliveries, usual: f.usual, latePct: f.latePct, few: f.deliveries < LBR_MIN_DELIVERIES });
  }));
  const fastest = {};
  entries.filter(e => !e.few && e.usual !== null).forEach(e => {
    fastest[e.kind] = Math.min(fastest[e.kind] === undefined ? Infinity : fastest[e.kind], Math.max(e.usual, 0.5));
  });
  const scored = entries.map(e => lbrScoreOne(e, fastest[e.kind]));
  const kinds = [...new Set(scored.map(e => e.kind))];
  return kinds.flatMap(kind => {
    const ranked = scored.filter(e => e.kind === kind && e.score !== null).sort((a, b) => b.score - a.score);
    ranked.forEach((e, i) => { e.rank = i + 1; });
    return ranked.concat(scored.filter(e => e.kind === kind && e.score === null));
  });
}

/** Points for one printer. The score is out of 100 on the points that can be measured (quality is pending). */
function lbrScoreOne(entry, fastestUsual) {
  const out = Object.assign({ speedPts: null, onTimePts: null, available: 0, score: null, rank: null, fastest: fastestUsual || null }, entry);
  if (entry.few) return out;
  if (entry.usual !== null && fastestUsual) { out.speedPts = Math.round(LBR_SPEED_POINTS * fastestUsual / Math.max(entry.usual, 0.5) * 10) / 10; out.available += LBR_SPEED_POINTS; }
  if (entry.latePct !== null) { out.onTimePts = Math.round(LBR_ON_TIME_POINTS * (100 - entry.latePct)) / 100; out.available += LBR_ON_TIME_POINTS; }
  if (!out.available) return out;
  out.score = Math.round(((out.speedPts || 0) + (out.onTimePts || 0)) * 100 / out.available);
  return out;
}

function lbrScoreRender() {
  if (LABP.busy) return ptEmpty(LAB_BODY, 'Loading printer deliveries…');
  if (LABP.error) return labpShowError();
  if (LABP.rows === null) { labpLoad(); return ptEmpty(LAB_BODY, 'Loading printer deliveries…'); }
  $(LAB_BODY).innerHTML = '<tbody><tr><td style="padding:12px 14px">' + lbrScoreBars(lbrScoreList(lbrScores(LABP.rows), LBR.scoreKind)) + '</td></tr></tbody>';
}

/** One printer per row for the chosen filter: 'total' joins cut and running, otherwise that kind only. Best first. */
function lbrScoreList(scores, kind) {
  if (kind !== 'total') return scores.filter(s => s.kind === kind);
  const totals = labpGroup(scores, 'printer').map(([printer, parts]) => lbrScoreTotal(printer, parts));
  const ranked = totals.filter(t => t.score !== null).sort((a, b) => b.score - a.score);
  ranked.forEach((t, i) => { t.rank = i + 1; });
  return ranked.concat(totals.filter(t => t.score === null));
}

/** Cut and running together, weighted by deliveries (Ravi, 9 Dec): the kind a printer does more of counts more. */
function lbrScoreTotal(printer, parts) {
  const scored = parts.filter(p => p.score !== null);
  const weight = scored.reduce((s, p) => s + p.deliveries, 0);
  const mix = field => (weight ? Math.round(scored.reduce((s, p) => s + (p[field] || 0) * p.deliveries, 0) * 10 / weight) / 10 : null);
  return { printer, kind: 'total', parts, deliveries: parts.reduce((s, p) => s + p.deliveries, 0), few: !scored.length,
    score: weight ? Math.round(mix('score')) : null, speedPts: mix('speedPts'), onTimePts: mix('onTimePts'),
    latePct: mix('latePct'), usual: null, rank: null };
}

function lbrScoreBars(list) {
  const filter = LBR_SCORE_KINDS.map(([key, name]) => `<button type="button" class="ghost" data-lbr-skind="${key}"
    style="${key === LBR.scoreKind ? 'font-weight:700;border-color:currentColor' : ''}">${name}</button>`).join(' ');
  const rows = list.length ? list.map(lbrScoreBar).join('')
    : `<div class="muted" style="padding:10px 0">No printer deliveries between ${esc(LBR.from)} and ${esc(LBR.to)}.</div>`;
  const picked = list.find(s => s.printer + '|' + s.kind === LBR.scorePick);
  return `<style>@keyframes lbrCardIn{from{transform:translateX(40px);opacity:0}to{transform:none;opacity:1}}</style>
    <div style="display:flex;gap:6px;margin-bottom:12px">${filter}</div>
    <div style="display:flex;gap:16px;align-items:flex-start"><div style="flex:1;min-width:0;transition:all .3s">${rows}</div>${picked ? lbrScoreCard(picked) : ''}</div>
    <div class="muted" style="margin-top:12px">Score out of 100 = Speed (40) + On time (30) on the 70 points measured today; Quality (30) joins when QC
    notes which printer a reject belongs to. Total = cutting and running together, weighted by deliveries. Click a printer's name: its score opens as a card on the right.</div>`;
}

function lbrScoreBar(s) {
  const key = s.printer + '|' + s.kind, open = LBR.scorePick === key;
  const colour = s.score === null ? '#bbb' : s.score >= 70 ? 'var(--good,#1a7f37)' : s.score < 40 ? 'var(--bad,#c62828)' : '#d98e04';
  const note = [nf(s.deliveries) + ' deliveries', s.usual !== null && s.usual !== undefined ? nf(s.usual) + ' usual days' : '',
    s.latePct !== null && s.latePct !== undefined ? nf(s.latePct) + ' % late' : ''].filter(Boolean).join(' · ');
  return `<div style="border-bottom:1px solid var(--line,#eee);padding:8px 0${s.few ? ';opacity:.6' : ''}">
    <div style="display:flex;align-items:center;gap:12px">
      <span class="muted" style="width:22px;text-align:right">${s.rank === null ? '' : s.rank}</span>
      <button type="button" class="ghost" data-lbr-printer="${esc(key)}" style="flex:0 0 190px;text-align:left;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap${open ? ';border-color:currentColor' : ''}">${esc(s.printer)} ›</button>
      <div style="flex:1;min-width:70px;height:14px;background:var(--soft,#f1f1f1);border-radius:7px;overflow:hidden">
        <div style="width:${s.score === null ? 0 : s.score}%;height:100%;background:${colour};transition:width .4s ease-out"></div></div>
      <b style="width:64px;text-align:right">${s.score === null ? 'data kam' : nf(s.score)}</b>
    </div>
    <div class="muted" style="margin-left:34px;font-size:.9em">${note}</div></div>`;
}

/** The card that slides in on the right when a printer's name is clicked (Ravi, 9 Dec: side card, list makes room). */
function lbrScoreCard(s) {
  return `<aside style="flex:0 0 380px;max-width:38%;position:sticky;top:12px;background:var(--card,#fff);border:1px solid var(--line,#e5e5e5);
    border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.12);padding:14px 16px;animation:lbrCardIn .3s ease-out">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
      <b style="font-size:1.1em">${esc(s.printer)}</b>
      <button type="button" class="ghost" data-lbr-close aria-label="Close">✕</button></div>
    <div style="font-size:2em;font-weight:700">${s.score === null ? 'data kam' : nf(s.score) + ' <span class="muted" style="font-size:.5em">/ 100</span>'}</div>
    ${lbrScoreDetail(s)}</aside>`;
}

/** How the score was worked out, step by step, for one printer (one kind, or the total of both). */
function lbrScoreDetail(s) {
  const parts = s.kind === 'total' ? s.parts : [s];
  const lines = parts.map(lbrScoreKindLines).join('');
  const scored = parts.filter(p => p.score !== null);
  const total = s.kind === 'total' && scored.length > 1
    ? `<div style="margin-top:6px"><b>Total</b> = (${scored.map(p => nf(p.score) + ' × ' + nf(p.deliveries)).join(' + ')}) ÷ ${nf(scored.reduce((t, p) => t + p.deliveries, 0))} deliveries = <b>${nf(s.score)}</b></div>` : '';
  return `<div style="line-height:1.55">${lines}${total}</div>`;
}

function lbrScoreKindLines(p) {
  const head = `<div style="font-weight:700;margin-top:4px">${esc(p.kind === 'cut' ? 'Cutting' : p.kind === 'running' ? 'Running' : p.kind)} · ${nf(p.deliveries)} deliveries</div>`;
  if (p.few) return head + `<div class="muted">Data kam: under ${LBR_MIN_DELIVERIES} deliveries, not scored.</div>`;
  const speed = p.speedPts === null ? '<div>Speed: not measured (no order or delivery dates).</div>'
    : `<div>Speed: usually ${nf(p.usual)} days from order to delivery; the fastest ${esc(p.kind)} printer usually takes ${nf(p.fastest)} →
       40 × ${nf(p.fastest)} ÷ ${nf(Math.max(p.usual, 0.5))} = <b>${nf(p.speedPts)} / 40</b></div>`;
  const time = p.onTimePts === null ? '<div>On time: not measured (no due dates).</div>'
    : `<div>On time: ${nf(p.latePct)} % of deliveries came after the due date → 30 × (100 − ${nf(p.latePct)}) ÷ 100 = <b>${nf(p.onTimePts)} / 30</b></div>`;
  return head + speed + time + '<div class="muted">Quality (30): pending — QC does not yet note which printer a reject belongs to.</div>'
    + `<div>Score = (${nf(p.speedPts || 0)} + ${nf(p.onTimePts || 0)}) ÷ ${nf(p.available)} × 100 = <b>${nf(p.score)}</b></div>`;
}

/* ---- Excel (CSV) downloads: one list of columns and rows per tab ---- */

function lbrExportArticles(rows) {
  return { name: 'labour-articles', cols: ['Product', 'Colour', 'Stage', 'Pieces', 'Days', 'Usual', 'Ideal', 'Unit', 'Reject / waste %'],
    rows: rows.map(r => [r.product, r.colour, r.stage, r.pieces, r.days, r.median, r.ideal, r.unit, r.rejectPct]) };
}

function lbrExportPrinters(rows) {
  const groups = new Map();
  rows.forEach(r => { const k = [r.printer, r.kind, r.fabric, r.colour].join('\u0001'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
  return { name: 'labour-printers', cols: ['Printer', 'Running / cut', 'Fabric', 'Colour', 'Deliveries', 'Qty (pcs or m)', 'Days to deliver (usual)', 'Ideal', 'Late %', 'Taken in %', 'Days to take in'],
    rows: [...groups].map(([k, list]) => { const f = labpFigures(list); return k.split('\u0001').concat([f.deliveries, Math.round(f.qty), f.usual, f.ideal, f.latePct, f.takenPct, f.daysToTake]); }) };
}

function lbrExportPeople(rows) {
  const groups = new Map();
  rows.forEach(r => { const k = [r.dept, r.person, r.product, r.colour].join('\u0001'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
  return { name: 'labour-people', cols: ['Department', 'Person', 'Product', 'Colour', 'Days', 'Pieces', 'Pieces/day', 'Best/day', 'Min/piece', 'Ideal min', 'Reject %', 'Waste'],
    rows: [...groups].map(([k, list]) => { const f = labpeFigures(list); return k.split('\u0001').concat([f.days, Math.round(f.pieces), f.usualPerDay, f.bestPerDay, f.minUsual, f.minIdeal, f.rejectPct, f.waste]); }) };
}

function lbrExportScores(scores) {
  return { name: 'labour-printer-score-' + LBR.scoreKind, cols: ['Rank', 'Printer', 'Kind', 'Deliveries', 'Usual days', 'Late %', 'Speed /40', 'On time /30', 'Score /100', 'Note'],
    rows: scores.map(s => [s.rank, s.printer, s.kind, s.deliveries, s.usual, s.latePct, s.speedPts, s.onTimePts, s.score, s.few ? 'data kam' : 'quality pending']) };
}

/** Ranking needs all three reads (stitching jobs, printer deliveries, people). */
function lbrExportRanking() {
  if (!LRK.jobs || !LABP.rows || !LABPE.rows) return toast('L.M.S: the ranking is still loading — try again in a moment.');
  const file = lrkExport(lrkPeople(lrkItems(LRK.jobs, LABP.rows, LABPE.rows)));
  csvDownload(file.name + '-' + LBR.from + '-to-' + LBR.to, file.cols, file.rows);
}

/** The open tab as a download; says so when there is nothing loaded yet. */
function lbrExport() {
  if (LBR.tab === 'rank') return lbrExportRanking();
  const source = { art: [LAB, lbrExportArticles], prn: [LABP, lbrExportPrinters], ppl: [LABPE, lbrExportPeople], score: [LABP, rows => lbrExportScores(lbrScoreList(lbrScores(rows), LBR.scoreKind))] }[LBR.tab];
  if (!source[0].rows) return toast('Labour: this tab is still loading — try again in a moment.');
  const file = source[1](source[0].rows);
  csvDownload(file.name + '-' + LBR.from + '-to-' + LBR.to, file.cols, file.rows);
}

/** Printer score: the Total / Cutting / Running filter, or a name opening how it was scored. */
function lbrScoreClick(e) {
  const kind = e.target.closest('[data-lbr-skind]'), name = e.target.closest('[data-lbr-printer]');
  if (kind) { LBR.scoreKind = kind.getAttribute('data-lbr-skind'); LBR.scorePick = ''; return lbrScoreRender(); }
  if (e.target.closest('[data-lbr-close]')) { LBR.scorePick = ''; return lbrScoreRender(); }
  if (!name) return;
  const key = name.getAttribute('data-lbr-printer');
  LBR.scorePick = LBR.scorePick === key ? '' : key;
  lbrScoreRender();
}

/* ---- Clicks on the page: one listener, the page's own buttons first, then the open tab's rows ---- */
$('paneLbr').addEventListener('click', e => {
  const tab = e.target.closest('[data-lbr-tab]'), quick = e.target.closest('[data-lbr-quick]');
  if (tab) { LBR.tab = tab.getAttribute('data-lbr-tab'); return lbrDraw(); }
  if (quick) { const r = lbrQuickRange(quick.getAttribute('data-lbr-quick'), lbrToday()); return lbrSetRange(r.from, r.to); }
  if (e.target.closest('#lbrExport')) return lbrExport();
  if (LBR.tab === 'score') return lbrScoreClick(e);
  if (LBR.tab === 'rank') lrkClick(e);
  else if (LBR.tab === 'art') labClick(e);
  else if (LBR.tab === 'prn') labpClick(e);
  else if (LBR.tab === 'ppl') labpeClick(e);
});
$('paneLbr').addEventListener('change', e => {
  if (e.target && (e.target.id === 'lbrFrom' || e.target.id === 'lbrTo')) lbrSetRange($('lbrFrom').value, $('lbrTo').value);
});
