// node prodplay.js <base> <mode solo|friends>: real-key play on the public candidate; checks save, answer log, score code
const { chromium } = require('playwright');
const [B, mode] = [process.argv[2] || 'http://localhost:8766/games/snake_arena.html', process.argv[3] || 'solo'];
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 620 } });
 const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
 let g = null;
 if (mode === 'solo') { await p.goto(B + '?set=mult&fast=1'); await p.waitForTimeout(600); await p.fill('#name', 'Tess T'); await p.click('#sn-go'); }
 else { await p.goto(B + '?set=mult&fast=1&net=local&mp=host&room=PRDX&auto=1&name=Tess'); await p.waitForTimeout(1200);
   g = await ctx.newPage(); g.on('pageerror', (e) => errs.push(String(e))); await g.goto(B + '?set=mult&fast=1&net=local&mp=join&room=PRDX&name=Gus'); }
 const pages = g ? [p, g] : [p]; let n = 0, logMid = null; const dirs = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
 for (let i = 0; i < 900; i++) { let done = true;
  for (const q of pages) { const ph = await q.evaluate(() => __G.phase()); if (ph !== 'end') done = false;
   if (ph === 'card') { const st = await q.evaluate(() => { const S = __G.state(); return { qd: S.qDone, k: S.q.choices.findIndex((c) => c.ok), w: S.wait }; });
     if (!st.qd) await q.keyboard.press(String((n++ % 4 === 3 ? (st.k + 1) % S_len(4) : st.k) + 1)); else await q.keyboard.press('Space'); }
   else if (ph === 'mutate') await q.keyboard.press('1');
   else if (ph === 'play' && i % 6 === 0) await q.keyboard.press(dirs[(i / 6) % 4 | 0]); }
  if (i === 60 && mode === 'solo') logMid = await p.evaluate(() => { const k = Object.keys(localStorage); return { keys: k.filter((x) => /snake|spitz_log/.test(x)), log: JSON.parse(localStorage.getItem('spitz_log_q') || '[]').slice(0, 3) }; });
  if (done) break; await p.waitForTimeout(150); }
 await p.waitForTimeout(1600);
 const rd = (q) => q.evaluate(() => { const box = document.getElementById('sn-codebox'), log = JSON.parse(localStorage.getItem('spitz_log_q') || '[]');
   return { phase: __G.phase(), code: box.hidden ? null : document.getElementById('sn-endcode').textContent, board: (box.querySelector('.spz-board') || {}).textContent || '', save: Object.keys(localStorage).filter((k) => /^snake_arena/.test(k)), logRows: log.length, logOk: log.filter((r) => r.ok !== '').length, logSample: log.slice(-1) }; });
 const r = { mode, host: await rd(p), errs }; if (g) r.guest = await rd(g); r.logMid = logMid;
 await p.screenshot({ path: require('os').tmpdir() + '/snake_prod_' + mode + '.png' });
 console.log(JSON.stringify(r, null, 1)); await b.close(); })();
function S_len(x) { return x; }
