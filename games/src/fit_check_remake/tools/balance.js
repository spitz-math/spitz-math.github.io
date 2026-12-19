// Balance trials: one full show (3 looks) per run, same styling input (the starter outfit each look,
// no restyling), varying only the answer strategy and the photo strategy.
// node balance.js <strategy> <photo> <runs>
//   strategy: right | p70 (70% right) | wrong | random | one | mash | spam | idle      photo: skilled | random | none | mash
//   START=n env: career starts at n stars (encore trial checks).
//   STYLE=n env: in style mode make n deliberate edits first (each = the best single swap the score guide shows, like a
//   student watching the live score); STYLE=1 is a struggling but deliberate styler. Default: no restyling.
//   spam = literal random keys everywhere (letters, digits, arrows, Enter, Space).
const { chromium } = require('playwright');
const [strategy, photo, runs] = [process.argv[2], process.argv[3], +process.argv[4] || 3];
const URL = 'http://localhost:8765/games/fit_check_private.html?set=' + (process.argv[5] || 'mult');
(async () => {
  const b = await chromium.launch(); const out = [];
  for (let r = 0; r < runs; r++) {
    const p = await b.newPage({ viewport: { width: 1366, height: 620 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { let f; Object.defineProperty(window, 'SpitzQ', { configurable: true, set(v) { f = v; const g = v.forGame; v.forGame = (...a) => { const q = g(...a); if (!q) return q; const n = q.next; q.next = () => (window.__last = n()); return q; }; }, get() { return f; } }); });
    await p.goto(URL); await p.waitForTimeout(2500); if (+process.env.START) await p.evaluate(n => { account.stars = n; window.__aw = []; new MutationObserver(() => { const a = document.querySelector('.earned15'); if (a && !window.__aw.includes(a.firstChild.textContent)) { window.__aw.push(a.firstChild.textContent); const t = a.firstChild.textContent; a.firstChild.textContent = '+14 ★   ·   9 for styling   +   4 for math (x2)   +   1 for 80+'; const r = document.createRange(); r.selectNodeContents(a.firstChild); const w = r.getBoundingClientRect().width, box = a.getBoundingClientRect(); window.__aw.push('longest fits: ' + (w <= box.width + 0.5) + ' (' + Math.round(w) + ' of ' + Math.round(box.width) + ' px, lines ' + r.getClientRects().length + ')'); a.firstChild.textContent = t; } }).observe(document.body, { childList: true, subtree: true }); }, +process.env.START);
    const t0 = Date.now(); let answered = 0, rightN = 0, stalls = 0, last = '', idleWait = 0;
    for (let i = 0; i < 3000; i++) {
      const s = await p.evaluate(() => ({ mode, round })); if (process.env.TRACE && i % 50 === 0) console.error(i, s.mode, s.round, await p.evaluate(() => document.activeElement && document.activeElement.tagName + '.' + document.activeElement.className));
      if (['podium', 'book'].includes(s.mode) || (s.mode === 'invite' && i > 300)) break;
      if (s.mode === 'card') {
        if (strategy === 'idle') { idleWait += 300; if (idleWait > 20000) break; await p.waitForTimeout(300); continue; }
        const k = await p.evaluate(() => window.__last.choices.findIndex(c => c.ok));
        let pick = strategy === 'right' ? k : strategy === 'p70' ? (Math.random() < 0.7 ? k : (k + 1) % 4) : strategy === 'wrong' ? (k + 1) % 4 : strategy === 'one' ? 0 : Math.floor(Math.random() * 4);
        if (strategy === 'mash') { for (const kk of ['1', '2', '3', '4', 'Enter', ' ']) await p.keyboard.press(kk); }
        else await p.keyboard.press(String(pick + 1));
        answered++; if (pick === k && strategy !== 'mash') rightN++;
        await p.waitForTimeout(250); continue;
      }
      if (s.mode === 'run') {
        if (photo === 'skilled') { if (await p.evaluate(() => !used && Math.abs(position - target[beat]) < 0.05)) await p.keyboard.press(' '); await p.waitForTimeout(25); }
        else if (photo === 'random') { if (Math.random() < 0.03) await p.keyboard.press(' '); await p.waitForTimeout(25); }
        else if (photo === 'mash') { await p.keyboard.press(' '); await p.waitForTimeout(25); }
        else await p.waitForTimeout(200);
        continue;
      }
      if (strategy === 'spam' && s.mode !== 'run' && s.mode !== 'invite') { const K = 'abcdefghijklmnopqrstuvwxyz0123456789'.split('').concat(['Enter', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Escape', 'Tab']); for (let j = 0; j < 6; j++) { const kk = K[Math.floor(Math.random() * K.length)]; if (/^[a-z]$/.test(kk) && 'fmn'.includes(kk)) continue; await p.keyboard.press(kk); } await p.waitForTimeout(120); continue; }
      if (s.mode === 'style' && +process.env.STYLE) { const k = await p.evaluate(n => { window.__edits = window.__edits || {}; const key = round + ':' + (typeof showID !== 'undefined' ? showID : ''); if ((window.__edits[key] || 0) >= n) return -1; const e = fitNote38(); window.__edits[key] = (window.__edits[key] || 0) + 1; if (!e) return 0; replaceLook(e.v.slice()); page(0); return 1; }, +process.env.STYLE); if (k >= 0) { await p.waitForTimeout(150); continue; } }
      if (strategy === 'mash' && ['style', 'fitting', 'review', 'perk', 'practice39'].includes(s.mode)) { for (const kk of ['1', 'x', 'Enter']) await p.keyboard.press(kk); await p.waitForTimeout(150); continue; }
      if (s.mode === 'perk') await p.keyboard.press('1');
      if (s.mode === 'fitting' && process.env.TIP) { const t = await p.evaluate(() => !!panel.querySelector('.apply38')); if (t) { await p.keyboard.press('t'); await p.waitForTimeout(300); continue; } }
      await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    }
    const res = await p.evaluate(() => ({ mode, totals: typeof totalsShow !== 'undefined' ? totalsShow : null, stars: account.stars, looks: looks.map(x => x.points + '/' + (x.earned | 0) + ' g' + x.styled + ' st' + (x.points - x.parts[3]) + ' c' + x.correct + '/' + x.askedThisLook), awards: window.__aw || null, place: typeof totalsShow !== 'undefined' && totalsShow ? 1 + totalsShow.slice(1).filter(v => v > totalsShow[0]).length : null }));
    res.secs = Math.round((Date.now() - t0) / 1000); res.answered = answered; res.right = rightN; res.errs = errs.length;
    out.push(res); console.log(JSON.stringify(res)); await p.close();
  }
  await b.close();
})();
