/* Completing an order line from ready stock (src/app/orders/complete-from-stock.js) with the lineHold switch off and on.
 * Switch OFF the store gives up the pieces and the line is credited in ONE write, exactly as before the issue guard: a tab closed
 * halfway can never leave an issue with no credit. Switch ON the issue is written and checked first, the credit is added after.
 * Cases are made up.   node tests/complete-from-stock-test.js
 *   FGA_MUT_FILE=<path under src/app> FGA_MUT_SRC=<file> loads a broken copy of one app file (tests/teeth/teeth-complete-from-stock.js). */
const { vm, appFile, same, counts, check: ok } = require('./india-store-harness');

const SKU = 'MADE-UP-1';
/** The Order Console at one PC: the line's row in the order book, the switch, and every write that was asked. */
function screen({ hold, owed = 2, casAnswers = [] }) {
  const row = { id: 'k1', orderNo: 'B2B-1', sku: SKU, stockDone: 1, stockLog: [] }, writes = [], cas = [], fresh = [], w = { failWrites: false };
  const ctx = { console: { warn() {} }, nf: String, obUC: s => String(s).toUpperCase(), ME: { email: 'store@test', admin: true }, spIsVendor: () => false,
    ordIsMto: () => false, fgiStockReread: async () => '', fgiOutCheck: () => '', fgaIssueRefusal: () => '', fgiNewId: p => p + '-new', fgiRowId: r => r._id,
    shpHoldPartsOf: () => [], PTG: { ob: [row] }, FGI: { rows: [] }, renderOrd: () => {}, lineHoldOn: () => hold,
    ptGet: async () => ({}), ptList: o => Object.values(o || {}),
    ptPatch: async u => { if (w.failWrites) throw new Error('offline'); writes.push(u); },
    ptGetFresh: async p => { fresh.push(p); return /stockDone$/.test(p) ? row.stockDone : null; },
    ptCas: async (p, expect, next) => { cas.push([p, expect, next]); return casAnswers.shift() || ''; } };
  vm.createContext(ctx);
  vm.runInContext(appFile('inventory/fg-issue-guard.js') + appFile('orders/complete-from-stock.js'), ctx);
  const line = { orderNo: 'B2B-1', sku: SKU, qty: owed + 1, made: 1, pressed: 0 };   // owes qty - made = owed
  return { ctx, writes, cas, fresh, w, line, shown: () => ctx.PTG.ob[0], save: pcs => ctx.ordStockWrite(line, { pcs, note: 'for the buyer' }) };
}

(async () => {
  console.log('== switch OFF: one write, as it always was ==');
  {
    const S = screen({ hold: false });
    const said = await S.save(5);
    const at = (S.writes[0] || {})['pt_fgiLedger/ISS-new'] || {};
    ok('the pieces are given up and the line credited with what it owed, in a single write',
      said === '' && S.writes.length === 1 && same(S.writes[0], {
        'pt_fgiLedger/ISS-new': at,
        'pt_orderBook/k1/stockDone': 3,
        'pt_orderBook/k1/stockLog': [{ qty: 2, at: at.createdAt, by: 'store@test', fgi: 'ISS-new', note: 'for the buyer' }] }), JSON.stringify(S.writes));
    ok('…the issue row carries all five pieces', at.qty === 5 && at.stockForOrder === 'B2B-1');
    ok('…and nothing else is read or compared on the database', S.cas.length === 0 && S.fresh.length === 0);
    ok('…the screen shows the line credited', S.shown().stockDone === 3 && S.ctx.FGI.rows.length === 1);
  }
  {
    const S = screen({ hold: false, owed: 0 });
    const said = await S.save(3);
    ok('a line that owes nothing: only the issue row is written', said === '' && S.writes.length === 1 && same(Object.keys(S.writes[0]), ['pt_fgiLedger/ISS-new']), JSON.stringify(S.writes));
  }
  {
    const S = screen({ hold: false });
    S.w.failWrites = true;
    const said = await S.save(2);
    ok('a write that fails: says not saved and the screen keeps the old line', /Not saved: offline/.test(said) && S.shown().stockDone === 1 && S.ctx.FGI.rows.length === 0, said);
  }

  console.log('== switch ON: the issue is checked first, the credit is added after ==');
  {
    const S = screen({ hold: true });
    const said = await S.save(5);
    ok('the issue row is written first, on its own', said === '' && same(Object.keys(S.writes[0]), ['pt_fgiLedger/ISS-new']), JSON.stringify(S.writes));
    ok('…and the line\'s trail of pieces from stock is a later write of its own', S.writes.length === 2 && same(Object.keys(S.writes[1]), ['pt_orderBook/k1/stockLog']), JSON.stringify(S.writes));
    ok('the credit is added where the line keeps its count (1 + the 2 it owed)', same(S.cas, [['pt_orderBook/k1/stockDone', 1, 3]]), JSON.stringify(S.cas));
    ok('the screen shows the line credited', S.shown().stockDone === 3);
  }
  {
    const S = screen({ hold: true, casAnswers: ['changed', 'changed', 'changed', 'changed'] });
    const said = await S.save(2);
    ok('a line that keeps changing: the issue row is taken away again and the person told',
      /try again/.test(said) && /Nothing was issued/.test(said) && S.writes.some(p => p['pt_fgiLedger/ISS-new'] === null), said);
  }

  const { pass, fail } = counts();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('  FAIL the suite stopped - ' + e.stack); process.exit(1); });
