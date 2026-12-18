// Same question-set behaviour in the site build and the standalone build (mocked data/topics.json).
// node sets_parity.js <site-build URL> <standalone URL (http)> <standalone file path>
const { chromium } = require('playwright');
const [siteURL, saURL, saFile] = process.argv.slice(2);
const T = o => JSON.stringify(Object.assign({ hidden: [], off: {}, assign: [], suggest: { sets: [], note: '' }, bonus: 25 }, o));
const cases = [
  ['assigned slope beats ?set=mult', T({ assign: [{ id: 'slope', topics: [] }] }), '?set=mult', q => q.set === 'slope'],
  ['hidden mult -> fallback', T({ hidden: ['mult'] }), '?set=mult', q => q.set === 'slope'],
  ['invalid set -> fallback', T({}), '?set=nope', q => q.set === 'slope'],
  ['no set -> fallback', T({}), '', q => q.set === 'slope'],
  ['disabled topic left out', T({ off: { slope: ['write'] } }), '?set=slope', q => q.set === 'slope' && !/write/.test(q.suffix)],
  ['link topics kept', T({}), '?set=sys&topics=graph', q => q.set === 'sys' && q.suffix === '_sys_graph'],
];
let bad = 0;
(async () => {
  const b = await chromium.launch();
  for (const [build, base] of [['site', siteURL], ['standalone', saURL]]) for (const [name, topics, qs, ok] of cases) {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 620 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(/data\/topics\.json/, r => r.fulfill({ contentType: 'application/json', body: topics }));
    await p.goto(base + qs); await p.waitForTimeout(2500);
    for (let i = 0; i < 25; i++) { if (await p.evaluate(() => mode) === 'card') break; await p.keyboard.press('Enter'); await p.waitForTimeout(300); }
    const q = await p.evaluate(() => ({ set: questions.set, suffix: questions.suffix, n: document.querySelectorAll('#answers button').length, url: location.search }));
    const pass = ok(q) && q.n === 4 && !errs.length; if (!pass) bad++;
    console.log((pass ? 'PASS ' : 'FAIL ') + build + ': ' + name + '  ' + JSON.stringify(q) + (errs.length ? ' ' + errs[0] : ''));
    await ctx.close();
  }
  for (const [name, qs, want] of [['file: ?set=sys', '?set=sys', 'sys'], ['file: no set (no topics file) -> fallback', '', 'slope']]) {
    const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + saFile + qs); await p.waitForTimeout(2500);
    for (let i = 0; i < 25; i++) { if (await p.evaluate(() => mode) === 'card') break; await p.keyboard.press('Enter'); await p.waitForTimeout(300); }
    const q = await p.evaluate(() => ({ set: questions.set, n: document.querySelectorAll('#answers button').length }));
    const pass = q.set === want && q.n === 4 && !errs.length; if (!pass) bad++;
    console.log((pass ? 'PASS ' : 'FAIL ') + 'standalone ' + name + ' ' + JSON.stringify(q) + (errs.length ? ' ' + errs[0] : ''));
    await p.close();
  }
  await b.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
