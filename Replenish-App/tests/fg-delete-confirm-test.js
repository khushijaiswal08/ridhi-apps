/* FINISHED GOODS: A DELETE IS CONFIRMED BY TYPING (Ravi, 2 Dec: 23 receive rows were deleted by mistake; there is no undo).
 * The confirmation of "Delete this SKU from the store" and of "Delete the ticked movements" opens with a box. One SKU going:
 * its own name. Several SKUs: DELETE. Without it nothing is written.
 *   node tests/fg-delete-confirm-test.js
 *   FGA_MUT_FILE=<path under src/app> FGA_MUT_SRC=<file> runs it against a broken copy (the part at the end does this). */
const { fs, os = require('os'), path, appFile, line, whole, row, store, counts, check: ok, same } = require('./india-store-harness');
const { spawnSync } = require('child_process');

const REMOVE = 'inventory/fg-change-remove.js';

/** A delete of `ids` from the made-up store, as its plan: each SKU 10 in stock now and 0 after. */
function deleting(skus, ids) {
  const rows = ids.map(([id, sku, qty]) => row(id, 'RECEIVE', qty, { sku }));
  const S = store({ rows, ls: '0', hold: '0' });   // the plain delete: no shared-out store, no website hold
  const dialogs = [];
  S.ctx.ptOpenDialog = cfg => dialogs.push(cfg);
  S.run('var FGI_PICK = { stock: new Set(), ledger: new Set() };'
    + line(REMOVE, 'const FGI_DELETE_WORD') + line(REMOVE, 'const fgiDeleteWord') + line(REMOVE, 'const fgiDeleteTyped')
    + whole(REMOVE, 'fgiDeleteRun') + whole(REMOVE, 'fgiDeleteConfirm'));
  const plan = {
    updates: Object.fromEntries(ids.map(([id]) => ['pt_fgiLedger/' + id, null])), gone: ids.map(([id]) => id), rows, refused: [], notes: [],
    skus: skus.map(sku => ({ sku, before: 10, after: 0 })), pressBack: new Map(), fbaBack: new Map(),
  };
  S.ctx.fgiDeletePlanForTest = plan;
  S.run('fgiDeleteConfirm(fgiDeletePlanForTest, "Delete it", () => {})');
  const dlg = dialogs[0];
  return { S, dlg, type: text => { S.box('fgiDelWord').value = text; }, save: () => dlg.onSave(), left: () => S.ctx.FGI.rows.length };
}

(async () => {
  console.log('== one SKU: its own name is typed ==');
  {
    const D = deleting(['CPC004-04'], [['r1', 'CPC004-04', 4], ['r2', 'CPC004-04', 2]]);
    ok('the dialog asks for the SKU name', /type <b>CPC004-04<\/b> here/.test(D.dlg.html) && /id="fgiDelWord"/.test(D.dlg.html));
    const said = await D.save();
    ok('an empty box deletes nothing', /^Nothing was deleted — type CPC004-04/.test(said) && D.S.patches.length === 0 && D.left() === 2, said);
    D.type('DELETE');
    ok('the word for many SKUs does not do for one', /Nothing was deleted/.test(await D.save()) && D.S.patches.length === 0 && D.left() === 2);
    D.type('CPC004-05');
    ok('another SKU name does not do', /Nothing was deleted/.test(await D.save()) && D.S.patches.length === 0 && D.left() === 2);
    D.type('  cpc004-04 ');
    const done = await D.save();
    ok('the SKU name, in any case and with spaces, deletes', done === '' && D.S.patches.length === 1 && D.left() === 0, done);
    ok('the delete is one save of both rows', same(Object.keys(D.S.patches[0]).sort(), ['pt_fgiLedger/r1', 'pt_fgiLedger/r2']));
  }

  console.log('== several SKUs: DELETE is typed ==');
  {
    const D = deleting(['A', 'B'], [['r1', 'A', 4], ['r2', 'B', 2]]);
    ok('the dialog asks for DELETE', /type <b>DELETE<\/b> here/.test(D.dlg.html));
    D.type('A');
    ok('a SKU name does not do for several', /Nothing was deleted — type DELETE/.test(await D.save()) && D.S.patches.length === 0 && D.left() === 2);
    D.type('delete');
    ok('DELETE deletes them all', (await D.save()) === '' && D.S.patches.length === 1 && D.left() === 0);
  }

  console.log('== the box is read afresh, so a box left empty after a refusal still refuses ==');
  {
    const D = deleting(['A'], [['r1', 'A', 4]]);
    D.type('A');
    D.type('');
    ok('emptied again, nothing is deleted', /Nothing was deleted/.test(await D.save()) && D.left() === 1 && D.S.patches.length === 0);
  }

  const { pass, fail } = counts();
  console.log(`\n${pass} passed, ${fail} failed`);
  if (!fail && !process.env.FGA_MUT_FILE) teeth();
  process.exit(process.exitCode || (fail ? 1 : 0));
})().catch(e => { console.log('suite stopped: ' + (e.stack || e)); process.exit(1); });

/** Break the rule on purpose, five ways: the suite must fail each time. */
function teeth() {
  const broken = [
    ['if (!fgiDeleteTyped(plan, ($(\'fgiDelWord\') || {}).value)) return', 'if (false) return'],
    ['(plan.skus.length === 1 ? plan.skus[0].sku : FGI_DELETE_WORD)', 'FGI_DELETE_WORD'],
    ['.trim().toUpperCase() === fgiDeleteWord(plan).toUpperCase()', '.trim().toUpperCase() !== "" '],
    ['.trim().toUpperCase() === fgiDeleteWord(plan).toUpperCase()', '=== fgiDeleteWord(plan)'],
    ['<input id="fgiDelWord" type="text" autocomplete="off"', '<input id="other" type="text" autocomplete="off"'],
  ];
  const tmp = path.join(os.tmpdir(), `fgdel-broken-${process.pid}.js`);
  let missed = 0;
  for (const [from, to] of broken) {
    const src = appFile(REMOVE);
    if (!src.includes(from)) { console.log('  FAIL teeth: not found: ' + from); missed++; continue; }
    fs.writeFileSync(tmp, src.replace(from, () => to));
    const run = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { FGA_MUT_FILE: REMOVE, FGA_MUT_SRC: tmp }) });
    if (run.status === 0) { console.log('  FAIL teeth: survived: ' + from); missed++; }
  }
  fs.rmSync(tmp, { force: true });
  console.log(`teeth: ${broken.length - missed} of ${broken.length} broken copies caught`);
  if (missed) process.exitCode = 1;
}
