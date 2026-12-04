/* ================= FINISHED GOODS: TWO PCs MUST NOT ISSUE THE SAME PIECES =================
 * Every save that takes pieces out of the India store (Stock entry, Issue to photoshoot, the Custom box's Issue, an order line
 * completed from stock, a Customer Orders line, a scan) used to ask "is there enough?" on a ledger it had read a moment before,
 * and then wrote its row in a separate call. With 5 pieces left, two PCs each issuing 5 both passed: the store went to -5 and the
 * Photoshoot or Custom pieces were given out twice.
 *
 * ONE RULE FOR ALL OF THEM: the save writes its issue row, then reads the ledger once more and asks the same two questions of it
 * with this row left out — is the stock for the SKU enough, and is the bucket the pieces came from (Photoshoot, an order's Custom
 * pieces, Excess) not over-taken. If another PC got there first, ONLY this row is taken away again (same id, so a retry is safe)
 * and the person is told. When both PCs write at the same instant both see each other's row and both take theirs away: nothing
 * is oversold, and each can press save again. No new data is kept anywhere.
 *
 * BEHIND THE EXISTING SWITCH lineHold ("two screens, one set of pieces", core/history.js): off, every save writes its row as it
 * always did and nothing is checked afterwards. Test link, then Ravi's PC, then everybody; the way back is the switch off.
 *
 * WHEN SOMETHING GOES WRONG:
 *   loud, to the user — the issue row could not be saved (the caller says so in its own words); another PC took the pieces first
 *   (nothing issued, SKU named); the row could not be taken away again (the sentence names the issue so an admin can remove it).
 *   quiet, with a console line — the check's own read failing: the issue stands, as it did before this guard existed.
 * The outside calls (write, read, judge) are passed in, so a test can fake them. */
const FGIG_LOST = 'Another PC issued the same pieces first.';
const FGIG_PIECES_WHY = 'Put in how many pieces, as a whole number (1 or more).';
const FGIG_WHOLE_NUMBER = /^\d+$/;

/** Pieces typed in a box: a whole number, or 0 when it is blank, has a fraction ('2.5') or other characters ('3abc'). */
function fgigPieces(typed) {
  const text = String(typed == null ? '' : typed).trim();
  return FGIG_WHOLE_NUMBER.test(text) ? parseInt(text, 10) : 0;
}

/** The saves of one plain ledger row: `write` is the caller's own save; taking the row away again goes to the recycle bin. */
const fgigRowSaves = (rec, write) => ({ write, undo: () => ptPatch({ ['pt_fgiLedger/' + rec._id]: null }) });

/** Writes the issue and checks that no other PC took the same pieces. '' = the issue stands, else the sentence to show (and
 *  the row is gone). saves: { write, undo, before? } — before(rows) gives the ledger as it stood without this issue, for an
 *  issue that adds pieces to a row already there. A failing write throws: the caller says "not saved" in its own words. */
function fgigIssue(rec, saves, outside = FGIG_LIVE) { return fgigIssueAll([rec], saves, outside); }

/** Several issue rows written in one save (a scanned batch): if any SKU's pieces were taken by another PC, none of them stands. */
async function fgigIssueAll(recs, saves, outside = FGIG_LIVE) {
  await saves.write();
  if (!outside.on()) return '';
  const taken = await fgigFirstLost(recs, saves, outside);
  return taken ? fgigGiveBack(taken, `${taken.sku}: ${FGIG_LOST}`, saves) : '';
}

async function fgigFirstLost(recs, saves, outside) {
  for (const rec of recs) if (await fgigLost(rec, saves, outside)) return rec;
  return null;
}

/** Did another PC take these pieces too? false when that cannot be told: the issue then stands, with a console line. */
async function fgigLost(rec, saves, outside) {
  try {
    const rows = await outside.readLedger(rec, saves);
    const without = saves.before ? saves.before(rows) : rows.filter(r => fgiRowId(r) !== rec._id);
    return outside.overTaken(rec, without);
  } catch (e) {
    console.warn(`[issue guard] could not check ${rec.sku} after its issue was saved, so the issue stands:`, e);
    return false;
  }
}

/** An issue row that was written goes away again, because something in the same save refused it or failed. Returns `why` and what
 *  became of the pieces: nothing issued, or (when the row could not be removed) the issue an admin has to remove. */
async function fgigGiveBack(rec, why, saves = fgigRowSaves(rec)) {
  try { await saves.undo(); }
  catch (e) {
    console.warn(`[issue guard] ${rec.sku}: could not take issue ${rec._id} away again:`, e);
    return `${why} The issue ${rec._id} could not be taken away again (${e.message || e}). Ask an admin to remove it in Finished Goods.`;
  }
  return `${why} Nothing was issued.`;
}

/** What the issue asks of the store, as fgaIssueRefusal wants it. */
const fgigWants = rec => [{ sku: rec.sku, qty: rec.qty, orders: shpHoldPartsOf(rec).map(p => ({ orderNo: p.orderNo, qty: p.qty })), shoot: rec.forShoot === true }];

/** Would this issue be refused on the ledger as it stands without it: not enough stock, or its bucket over-taken? */
function fgigOverTaken(rec, ledgerWithout) {
  const shown = FGI.rows;
  FGI.rows = ledgerWithout;
  try { return !!(fgiOutCheck(rec.sku, rec.qty, 'ISSUE', 0) || fgaIssueRefusal(fgigWants(rec))); }
  finally { FGI.rows = shown; }
}

const FGIG_ECHO_WAIT_MS = 5000, FGIG_ECHO_POLL_MS = 100;   // as long as core/live-copies.js distrusts a copy after a write

/** The ledger as the database has it once our own issue is in it. The page's live copy of the ledger gets every change by itself,
 *  so no download is needed: wait (at most FGIG_ECHO_WAIT_MS) until our row shows in the copy, then judge on the copy. The plain
 *  read of core/live-copies.js is not used, as it downloads the whole ledger for 5 seconds after every write of this page, and the
 *  ledger cannot be cut to one SKU (no index on its sku field; the rules belong to Sellora). Only when the row does not show in
 *  time, or there is no live copy, is the whole ledger downloaded once, as before, and the console says why.
 *  saves.landed(row), if given, tells that a row already there has taken in this issue's pieces. */
async function fgigLedgerAfterWrite(rec, saves, copy) {
  const deadline = copy.now() + FGIG_ECHO_WAIT_MS;
  const landed = saves.landed || (() => true);
  let why = '';
  while (!why) {
    const rows = copy.live();
    if (!rows) why = 'there is no live copy of the ledger';
    else if (rows.some(r => fgiRowId(r) === rec._id && landed(r))) return rows;
    else if (copy.now() >= deadline) why = `its row did not show in the live copy within ${FGIG_ECHO_WAIT_MS / 1000} s`;
    else await copy.pause(FGIG_ECHO_POLL_MS);
  }
  console.warn(`[issue guard] ${rec.sku}: reading the whole ledger, because ${why}.`);
  return copy.plain();
}

/** The outside world of that wait: the page's live copy of the ledger (null when it is not open or not trusted), the plain
 *  download, the clock and a pause. */
const FGIG_COPY = {
  live: () => {
    const L = typeof PT_LIVE === 'undefined' ? null : PT_LIVE.get('pt_fgiLedger');
    const usable = L && !L.dead && L.snap && PT_LIVE_UP && auth.currentUser && auth.currentUser.uid === PT_LIVE_UID;
    return usable ? ptList(L.snap.val()) : null;
  },
  plain: async () => ptList(await ptGet('pt_fgiLedger')),
  now: () => Date.now(),
  pause: ms => new Promise(done => setTimeout(done, ms)),
};

/** Only while the lineHold switch is on. */
const FGIG_LIVE = { on: () => lineHoldOn(), readLedger: (rec, saves) => fgigLedgerAfterWrite(rec, saves, FGIG_COPY), overTaken: fgigOverTaken };
