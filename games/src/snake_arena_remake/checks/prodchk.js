// node prodchk.js <base>: public-page candidate checks (solo score code + save + answer log; friends: none of those)
const { chromium } = require('playwright');
const B = process.argv[2] || 'http://localhost:8766/games/snake_arena.html';
(async () => { const b = await chromium.launch(); const out = {};
 for (const vp of [[1366, 620], [1093, 496]]) {
  const ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  const res = new Promise((r) => p.on('console', (m) => { const t = m.text(); if (t.startsWith('SNAKE_RESULT ')) r(JSON.parse(t.slice(13))); }));
  await p.goto(B + '?set=mult&seed=7&fast=1&bot=wrong'); await p.waitForTimeout(500);
  const R = await res; await p.waitForTimeout(1800);
  out[vp.join('x')] = await p.evaluate(() => { const a = document.querySelector('#end article').getBoundingClientRect(), box = document.getElementById('sn-codebox');
    const keys = Object.keys(localStorage); let log = []; try { log = JSON.parse(localStorage.getItem('spitz_log_q') || '[]'); } catch (e) {}
    return { code: document.getElementById('sn-endcode').textContent, boxShown: !box.hidden, board: (box.querySelector('.spz-board') || {}).textContent || '', panelTop: Math.round(a.top), panelBottomGap: Math.round(innerHeight - a.bottom), scale: document.querySelector('#end article').style.transform,
      hubLinks: document.querySelectorAll('.spz-hub').length, keys: keys.filter((k) => /snake|spitz/.test(k)), logRows: log.length }; });
  out[vp.join('x')].result = [R.score, R.answered, R.correct, R.place]; out[vp.join('x')].errs = errs;
  if (vp[0] === 1366) await p.screenshot({ path: require('os').tmpdir() + '/snake_prod_end.png' });
  // decode the code with the teacher reader
  out[vp.join('x')].decoded = await p.evaluate(() => { const c = document.getElementById('sn-endcode').textContent, S = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => /^snake_arena_v1/.test(k) && !/_t$/.test(k))) || '{}'); const f = SpitzCode.read(c, S.name || 'You'); return f ? { game: f.id, score: f.score, correct: f.correct, answered: f.answered } : null; });
  await ctx.close(); }
 console.log(JSON.stringify(out, null, 1)); await b.close(); })();
