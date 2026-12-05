/* RECEIVE / ISSUE FROM EXCEL (src/app/inventory/fg-receive-excel.js):
 *   - a date must be a real calendar day and not after today (India); the refusal names the row and the SKU;
 *   - each sheet row has an id of its own, made from the key of that file load: a save pressed again in the same dialog writes the
 *     same rows, but a file chosen again (a reused template, same name, same row, blank date) never overwrites an earlier receipt;
 *   - a big sheet goes in patches: when a later patch fails, the dialog says which rows are saved, and pressing Save again
 *     finishes the rest without receiving or issuing the first ones twice.
 *   node tests/fg-receive-excel-test.js      (teeth: node tests/teeth/teeth-fgfix.js) */
const vm = require('vm');
const { whole, line, between, suite, copy, DATE_RULES } = require('./fgfix-load');
const { ok, done } = suite();

const REC = 'inventory/fg-receive-excel.js';
const CODE = () => DATE_RULES() + line('inventory/fg-change-remove.js', 'const fgiRowId') + line('inventory/finished-goods.js', 'const fgiNum')
  + between('inventory/finished-goods.js', 'let FGI_SEQ = 0;', 'let FGI = {') + line('core/gates.js', 'const obUC') + line('inventory/amazon-listing-status.js', 'const lstKey')
  + ['fgsDate', 'fgsRealDay', 'fgiXlDateWhy', 'fgiXlRowId', 'fgiRecvXlPlan', 'fgiIssXlPlan', 'fgiRecvXlSave', 'fgiXlUnsaved', 'fgiXlMerge', 'fgiXlWrite', 'fgiXlPartWhy']
    .map(n => whole(REC, n)).join('') + line(REC, 'const FGI_XL_CHUNK')
  + '({ fgsDate, fgiRecvXlPlan, fgiIssXlPlan, fgiRecvXlSave, setPlan: p => { FGI_XL = p; }, plan: () => FGI_XL });';

/* The India Store as the screen sees it, and a ledger that can drop the connection on the Nth patch. */
function screen(o) {
  o = o || {};
  const ledger = new Map(), boxes = {}, box = id => boxes[id] || (boxes[id] = { value: '', textContent: '', className: '' });
  const net = { patches: 0, failAt: 0 };
  const ctx = {
    console, $: box, nf: String, ME: { email: 'store@test', admin: false }, PTG: { mdb: [{ sku: 'A' }] }, FGI: { rows: [] }, FGI_NO_ENTRY: 'no right', FGI_KINDS: {},
    fgiCanEntry: () => true, fgiRecvOrderCheck: (v) => ({ orderNo: v.orderNo || 'AUTO', orderSource: 'console' }), renderFgi() {}, fbaBadge() {}, fgiOverBadge() {},
    lstAlertFor: async () => '', fgiStockReread: async () => '', fgaIssueRefusal: () => '',
    fgiOutCheck: (sku, q) => (q > 20 - ctx.FGI.rows.filter(r => r.txnType === 'ISSUE').reduce((t, r) => t + r.qty, 0) ? 'The store has no more of ' + sku + '.' : ''),
    fgiOutOrderCheck: () => ({ fields: {} }),
    ptPatch: async patch => {
      net.patches++;
      if (net.failAt && net.patches === net.failAt) throw new Error('the connection dropped');
      Object.entries(patch).forEach(([k, v]) => { ledger.set(k.split('/')[1], copy(v)); });
    },
  };
  vm.createContext(ctx);
  return Object.assign(vm.runInContext(CODE(), ctx), { ctx, ledger, net, say: () => box('fgMsg').textContent });
}
const sheetRow = (line, over) => Object.assign({ line, date: '', sku: 'A', orderNo: 'OC-1', qty: '1', who: 'Printer', reason: '', remarks: '', extFrom: '', extQty: '', over: '', pick: '', order: '', noOrderWhy: '', inv: '', trans: '', lr: '' }, over);
const dmy = iso => iso.split('-').reverse().join('/');
const indiaToday = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const indiaDay = n => new Date(Date.parse(indiaToday() + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

(async () => {
  console.log('== reading a date out of a cell ==');
  {
    const S = screen();
    const serial = Math.floor(Date.parse('2026-11-30T00:00:00Z') / 864e5) + 25569;
    ok('Excel\'s own day number becomes the day', S.fgsDate(String(serial)) === '30/11/2026');
    ok('DD-MM-YYYY, DD/MM/YYYY and YYYY-MM-DD all read', S.fgsDate('05-09-2026') === '05/09/2026' && S.fgsDate('5/9/2026') === '05/09/2026' && S.fgsDate('2026-09-05') === '05/09/2026');
    ok('a month 25 is no date (12/25/2026 written the American way)', S.fgsDate('12/25/2026') === '');
    ok('31 February is no date, in any spelling', S.fgsDate('31/02/2026') === '' && S.fgsDate('2026-02-31') === '' && S.fgsDate('31-04-2026') === '');
    ok('29 February: only in a leap year', S.fgsDate('29/02/2028') === '29/02/2028' && S.fgsDate('29/02/2027') === '');
    ok('nothing or words are no date', S.fgsDate('') === '' && S.fgsDate('soon') === '' && S.fgsDate(null) === '');
  }

  console.log('== a receipt row with a date that cannot be saved ==');
  {
    const S = screen();
    const tomorrow = dmy(indiaDay(1)), yesterday = dmy(indiaDay(-1));
    const plan = S.fgiRecvXlPlan([sheetRow(2, { date: tomorrow }), sheetRow(3, { date: '31/02/2026' }), sheetRow(4, { date: '12/25/2026' }), sheetRow(5, { date: yesterday }), sheetRow(6, {}), sheetRow(7, { date: dmy(indiaToday()) })], 'in.xlsx');
    const why = i => plan.items[i].err;
    ok('tomorrow is refused, naming the row and the SKU', /Row 2 \(A\) date .* is in the future/.test(why(0)), why(0));
    ok('31 February is refused as no date', /"31\/02\/2026" is not a date/.test(why(1)), why(1));
    ok('the American 12/25/2026 is refused as no date', /is not a date/.test(why(2)), why(2));
    ok('yesterday, a blank date (= today) and today are fine', !why(3) && !why(4) && !why(5), JSON.stringify([why(3), why(4), why(5)]));
    ok('one bad row keeps the whole sheet from being saved', plan.bad.length === 3 && plan.good.length === 3);
    const iss = S.fgiIssXlPlan([sheetRow(2, { date: tomorrow, who: 'Shop' })], 'out.xlsx');
    ok('an issue sheet judges its dates the same way', /Row 2 \(A\) date .* is in the future/.test(iss.items[0].err), iss.items[0].err);
  }

  console.log('== each sheet row has an id of its own ==');
  {
    const S = screen();
    const rows = [sheetRow(2, { date: '05/09/2026', qty: '3' }), sheetRow(3, { date: '05/09/2026', qty: '3' })];
    const ids = f => S.fgiRecvXlPlan(rows, f).items.map(x => x.rec._id);
    const plan = S.fgiRecvXlPlan(rows, 'in.xlsx');
    ok('two identical rows of one sheet are still two rows', new Set(plan.items.map(x => x.rec._id)).size === 2);
    ok('the plan carries the key of this file load, which the dialog keeps for Save', !!plan.loadKey && plan.items.every(x => x.rec._id.length > plan.loadKey.length));
    ok('the ids are safe database keys', ids('My file (1).xlsx').every(id => !/[.#$\[\]/]/.test(id)), ids('My file (1).xlsx').join());
  }

  console.log('== a template used again: same file name, same row, same SKU, same pieces, date left blank ==');
  {
    const S = screen();
    const template = () => [sheetRow(2, { qty: '10' })];
    const morning = S.fgiRecvXlPlan(template(), 'receive.xlsx'), afternoon = S.fgiRecvXlPlan(template(), 'receive.xlsx');
    ok('each time the file is chosen its receipts get ids of their own', morning.items[0].rec._id !== afternoon.items[0].rec._id);
    S.setPlan(morning); await S.fgiRecvXlSave();
    S.setPlan(afternoon); await S.fgiRecvXlSave();
    ok('the afternoon delivery is a second receipt, the morning 10 pieces are still there', S.ledger.size === 2 && [...S.ledger.values()].every(r => r.qty === 10), String(S.ledger.size));
    const iss = [sheetRow(2, { qty: '15', who: 'Shop' })];
    const first = S.fgiIssXlPlan(iss, 'issue.xlsx'), second = S.fgiIssXlPlan(iss, 'issue.xlsx');
    ok('an issue sheet chosen again gets ids of its own too', first.items[0].rec._id !== second.items[0].rec._id);
  }

  console.log('== a big sheet whose second patch fails ==');
  {
    const S = screen();
    const rows = Array.from({ length: 900 }, (_, i) => sheetRow(i + 2, { date: '05/09/2026', qty: '2' }));
    S.setPlan(S.fgiRecvXlPlan(rows, 'big.xlsx'));
    S.net.failAt = 2;
    const said = await S.fgiRecvXlSave();
    ok('400 rows are in the store', S.ledger.size === 400 && S.ctx.FGI.rows.length === 400);
    ok('the dialog says so: how many, which sheet rows, and that the rest are NOT saved', /400 of 900/.test(said) && /rows 2 to 401/.test(said) && /other 500 are NOT/.test(said) && !/Nothing was saved/.test(said), said);
    ok('the sheet stays, so Save can be pressed again', !!S.plan());
    S.net.failAt = 0;
    const retry = await S.fgiRecvXlSave();
    ok('pressing Save again finishes it: 900 receipts, not 1,300', retry === '' && S.ledger.size === 900 && S.ctx.FGI.rows.length === 900, retry + ' ' + S.ledger.size);
    ok('…and the screen holds each receipt once', new Set(S.ctx.FGI.rows.map(r => r._id)).size === 900);
    const ids = [...S.ledger.keys()].sort().join();
    ok('the retry wrote the same ids as the plan made, none of them new', S.plan() === null && ids === S.ctx.FGI.rows.map(r => r._id).sort().join());
    const dup = screen(); dup.net.failAt = 1;
    dup.setPlan(dup.fgiRecvXlPlan(rows.slice(0, 5), 'small.xlsx'));
    const planned = dup.plan().good.map(x => x.rec._id).join();
    await dup.fgiRecvXlSave(); dup.net.failAt = 0; await dup.fgiRecvXlSave();
    ok('Save pressed again in the same dialog gives the same 5 receipts, not 10', dup.ledger.size === 5 && [...dup.ledger.keys()].join() === planned);
    const first = screen(); first.net.failAt = 1;
    first.setPlan(first.fgiRecvXlPlan(rows.slice(0, 3), 'tiny.xlsx'));
    const none = await first.fgiRecvXlSave();
    ok('nothing saved at all is said as nothing saved', /Nothing was saved: the connection dropped/.test(none) && first.ledger.size === 0, none);
  }

  console.log('== an issue sheet whose second patch fails: the retry must not count the first part twice ==');
  {
    const S = screen();
    const rows = Array.from({ length: 450 }, (_, i) => sheetRow(i + 2, { date: '05/09/2026', qty: '1', who: 'Shop' }));
    S.ctx.fgiOutCheck = (sku, q) => (q > 450 - S.ctx.FGI.rows.filter(r => r.txnType === 'ISSUE').reduce((t, r) => t + r.qty, 0) ? 'The store has no more of ' + sku + '.' : '');
    S.ctx.fgiStockReread = async () => { S.ctx.FGI.rows = [...S.ledger.values()]; return ''; };   // the ledger as the database now holds it
    S.setPlan(S.fgiIssXlPlan(rows, 'out.xlsx'));
    S.net.failAt = 2;
    const said = await S.fgiRecvXlSave();
    ok('400 are out of the store and the rest are said not to be', /400 of 450/.test(said) && S.ledger.size === 400, said);
    S.net.failAt = 0;
    const retry = await S.fgiRecvXlSave();
    ok('Save again issues the last 50, and is not refused for stock the first 400 already took', retry === '' && S.ledger.size === 450, retry);
  }

  console.log('== the same issue sheet chosen again must still be checked against the shelf ==');
  {
    const S = screen();
    const sheet = () => [sheetRow(2, { qty: '15', who: 'Shop' })];
    const one = S.fgiIssXlPlan(sheet(), 'issue.xlsx'), two = S.fgiIssXlPlan(sheet(), 'issue.xlsx');   // both look fine against the 20 on the shelf
    S.setPlan(one);
    ok('the first sheet issues its 15', (await S.fgiRecvXlSave()) === '' && S.ledger.size === 1);
    S.setPlan(two);
    const said = await S.fgiRecvXlSave();
    ok('the second one is refused: 5 are left, and it is not taken for the first one saved again', /no more of A/.test(said) && S.ledger.size === 1 && S.ctx.FGI.rows.length === 1, said);
  }

  done();
})().catch(e => { console.error(e); process.exit(1); });
