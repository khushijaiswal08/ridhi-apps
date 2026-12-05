/* TEETH for tests/complete-from-stock-test.js: break the Order Console's "complete from stock" on purpose and the suite must fail every time.
 *   node tests/teeth/teeth-complete-from-stock.js */
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const APP = path.join(__dirname, '..', '..', 'src', 'app');
const CS = 'orders/complete-from-stock.js';
const breaks = {
  'the switch is ignored: always the guarded two-step save': [CS, 'return lineHoldOn() ? ordStockGuardedSave(l, key, pcs, issue) : ordStockOneSave(l, row, key, pcs, issue);', 'return ordStockGuardedSave(l, key, pcs, issue);'],
  'the switch is ignored: never the guarded save': [CS, 'return lineHoldOn() ? ordStockGuardedSave(l, key, pcs, issue) : ordStockOneSave(l, row, key, pcs, issue);', 'return ordStockOneSave(l, row, key, pcs, issue);'],
  'the one write forgets the credit': [CS, "Object.keys(lineNow).forEach(f => { upd['pt_orderBook/' + key + '/' + f] = lineNow[f]; });", ''],
  'the one write credits more than the line owed': [CS, 'const credit = Math.min(pcs, ordStockOwed(l)), upd', 'const credit = pcs, upd'],
  'the one write forgets the trail of pieces from stock': [CS, "lineNow.stockLog = (Array.isArray(row.stockLog) ? row.stockLog.slice(-19) : []).concat([{ qty: credit, at: issue.createdAt, by: ME.email, fgi: issue._id, note: issue.remarks }]);", ''],
  'the one write is split in two': [CS, "  try { await ptPatch(upd); }\n  catch (x) { return 'Not saved: ' + (x.message || x); }\n  return ordStockShown(key, issue, lineNow);", "  try { const o = {}; Object.keys(upd).forEach(p => { o[p] = upd[p]; }); await ptPatch({ ['pt_fgiLedger/' + issue._id]: issue }); delete o['pt_fgiLedger/' + issue._id]; await ptPatch(o); }\n  catch (x) { return 'Not saved: ' + (x.message || x); }\n  return ordStockShown(key, issue, lineNow);"],
  'a failed write is shown as saved': [CS, "  catch (x) { return 'Not saved: ' + (x.message || x); }\n  return ordStockShown(key, issue, lineNow);", "  catch (x) { }\n  return ordStockShown(key, issue, lineNow);"],
  'the guarded save does not add the credit in the database': [CS, 'const credited = await ordStockCredit(key, Math.min(pcs, ordStockOwed(l)), issue);', "const credited = { lineNow: {} };"],
  'the guarded save leaves the issue standing when the credit fails': [CS, 'if (credited.err) return credited.err;', ''],
};
let caught = 0, missed = [];
for (const [name, [file, from, to]] of Object.entries(breaks)) {
  const src = fs.readFileSync(path.join(APP, file), 'utf8').replace(/\r\n/g, '\n');
  if (!src.includes(from)) { console.log('  BAD    ' + name + ' - the text to break is not in ' + file); missed.push(name); continue; }
  const tmp = path.join(os.tmpdir(), 'teeth-complete-from-stock-' + process.pid + '.js');
  fs.writeFileSync(tmp, src.replace(from, () => to));
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'complete-from-stock-test.js')], { env: Object.assign({}, process.env, { FGA_MUT_FILE: file, FGA_MUT_SRC: tmp }), encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) { caught++; console.log('  CAUGHT ' + name); } else { missed.push(name); console.log('  MISSED ' + name); }
  fs.unlinkSync(tmp);
}
console.log('\n' + caught + ' broken copies caught, ' + missed.length + ' not' + (missed.length ? ': ' + missed.join('; ') : ''));
process.exit(missed.length ? 1 : 0);
