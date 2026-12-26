/* The repeat-bug checks (2026-11-30, thread "Fix repeated issues across all games").
   The same bugs came back game after game in the Nov 29 launch passes (Star Swarm HD, Super Jump Man, Burger Blaster, BLITZ,
   Shift Racer Turbo). Each check below plays the game the way the bug was found, so a game proves it once and stays fixed:

     ask        Shift+R box: one Y, or a fast mash of clicks on Yes, never wipes the run; a deliberate second press still does
     reload     a reload right after a miss keeps the miss (answered and correct never go back down)
     tab        a second tab of the same game takes over: the first tab says so and its old copy can't overwrite the run
     cover      while the first tab is covered it takes no answer keys, and nothing shows through (a student could miss a question there,
                read the right answer and then get it right in the new tab; 20 of 21 games let that happen, 2026-12-24)
     settings   a setting saved next to the run (KEY_vol, KEY_mute ...) survives the 20-minute saved-run cleanup
     card       nothing (confetti, a banner, a pop, the HUD) sits on top of the answer buttons while a question is open
     loop       one game loop: Play again three times doesn't add loops, and the screen keeps being redrawn
     blits      big pictures are drawn at whole pixels (a fractional drawImage of a big picture is the #1 slow-Chromebook cost)

   Use it in an adapter:   scenarios: [ ...require('./_common').scenarios(A) ]           (all of them)
                       or  scenarios: [ ...require('./_common').scenarios(A, ['ask', 'reload', 'tab']) ]
   Or sweep every game without touching its adapter:  node tools/qa/repeat_check.js --all
   It needs only what every tier 1 adapter already has (open, start, snapshot, playable, openQuestion, dirty, restart).
   Kept in adapters/ (not lib/) like _mathrule.js. Hooks set the scene; real keys and clicks do the action. */
const { sleep } = require('../lib/harness');

/* the run's save key: the localStorage key that has a matching _t stamp (scorecode.js stamps every run save) */
const runKey = pg => pg.evaluate(() => Object.keys(localStorage).find(k => !/_t$/.test(k) && localStorage.getItem(k + '_t') !== null) || '');
const askVisible = pg => pg.evaluate(() => [].some.call(document.querySelectorAll('[id$="-askyes"]'), b => !!(b.offsetParent || b.getClientRects().length)));
const yesBox = pg => pg.evaluate(() => { const b = [].find.call(document.querySelectorAll('[id$="-askyes"]'), x => !!(x.offsetParent || x.getClientRects().length));
  if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
async function play(A, r, set = 'mult') { const pg = await r.page('chromebook'); await A.open(pg, set); await A.start(pg); return pg; }
/* leave any open question (answer it right with the real key), so the run is in plain play */
async function clearQ(A, pg) {
  for (let i = 0; i < 6; i++) {
    const s = await A.snapshot(pg); if (!s.qOpen) return;
    const right = await pg.evaluate(() => { const S = __G.state(); return S.q ? S.q.choices.findIndex(c => c.ok) : -1; });
    if (right < 0) return; await sleep(450); await pg.keyboard.press('Digit' + (right + 1)); await sleep(1100);
    if (A.continueQuestion) await A.continueQuestion(pg).catch(() => {}); else { await pg.keyboard.press('Enter'); await sleep(300); }
  }
}
async function openAsk(pg) { await pg.keyboard.down('Shift'); await pg.keyboard.press('KeyR'); await pg.keyboard.up('Shift'); await sleep(250); return askVisible(pg); }

const CHECKS = {
  ask: { name: 'repeat bugs: the Shift+R box never wipes a run on one Y or a mash of clicks', async run(r, A) {
    const pg = await play(A, r); await clearQ(A, pg); await A.dirty(pg); const before = await A.snapshot(pg);
    const kept = s => s.started && !s.over && (s.score || 0) >= (before.score || 0);
    if (!(await openAsk(pg))) { r.check('Shift+R opens the "Start a new game?" box', true, false); await pg.context().close(); return; }
    await sleep(1200); await pg.keyboard.press('KeyY'); await sleep(350);
    r.check('one Y press does not wipe the run', true, kept(await A.snapshot(pg)));
    if (!(await askVisible(pg))) await openAsk(pg); else { await pg.keyboard.press('Escape'); await sleep(250); await openAsk(pg); }
    const p = await yesBox(pg);
    if (p) { for (let i = 0; i < 10; i++) { await pg.mouse.click(p.x, p.y); await sleep(300); } }
    r.check('ten clicks on Yes, 0.3 s apart, do not wipe the run', true, kept(await A.snapshot(pg)));
    await r.shot(pg, 'ask_after_mash');
    /* a deliberate choice still works: Yes, a pause, then Yes again */
    if (!(await askVisible(pg))) await openAsk(pg);
    await sleep(1200); await pg.keyboard.press('KeyY'); await sleep(800); await pg.keyboard.press('KeyY'); await sleep(900);
    let after = await A.snapshot(pg);
    /* a game whose box ignores the Y key on purpose (Super Jump Man: taps only) gets two deliberate taps on Yes instead */
    if (await askVisible(pg)) { const b = await yesBox(pg); if (b) { await pg.mouse.click(b.x, b.y); await sleep(800); const b2 = await yesBox(pg); if (b2) await pg.mouse.click(b2.x, b2.y); await sleep(900); after = await A.snapshot(pg); r.note('Y did nothing here, so Yes was tapped twice'); } }
    r.check('a deliberate second press (Y, a pause, Y; or two taps) still starts a new game', true, !(await askVisible(pg)) && !kept(after));
    await pg.context().close();
  } },

  reload: { name: 'repeat bugs: a reload right after a miss keeps the miss', async run(r, A) {
    const pg = await play(A, r); const q = await A.openQuestion(pg);
    if (!q.open) { r.check('a question opens', true, false); await pg.context().close(); return; }
    const n = await pg.evaluate(() => __G.state().q.choices.length); await sleep(450);
    await pg.keyboard.press('Digit' + ((q.right + 1) % n + 1)); await sleep(500);
    const a = await A.snapshot(pg);
    r.check('the wrong answer counted', true, a.answered === (q.before.answered || 0) + 1 && a.correct === (q.before.correct || 0));
    await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction(() => window.__G && __G.state, null, { timeout: 15000 }).catch(() => {}); await sleep(1500);
    const b = await A.snapshot(pg);
    r.check('after the reload the run is still going', true, !!b.started);
    r.check('answered did not go back down', true, (b.answered || 0) >= a.answered);
    r.check('correct did not go up (the miss was not given back)', a.correct, b.correct);
    await pg.context().close();
  } },

  tab: { name: 'repeat bugs: a second tab takes over, the old tab can not overwrite the run', async run(r, A) {
    const pg = await play(A, r); await clearQ(A, pg); await sleep(1200);
    const key = await runKey(pg);
    if (!key) { r.check('the game saves its run (a key with a _t stamp)', true, false); await pg.context().close(); return; }
    const url = pg.url(), pg2 = await pg.context().newPage(); pg2.qaUrl = pg.qaUrl;
    await pg2.goto(url, { waitUntil: 'load' }); await sleep(2500);
    const note = await pg.evaluate(() => { const n = document.getElementById('sz-tabnote'); return !!(n && !n.hidden); });
    r.check('the first tab shows "This game is open in another tab"', true, note);
    const live = await pg2.evaluate(k => localStorage.getItem(k), key);
    await pg.evaluate(k => { try { localStorage.setItem(k, JSON.stringify({ stale: 1, answered: 0 })); } catch (e) { } }, key); await sleep(200);
    const now = await pg2.evaluate(k => localStorage.getItem(k), key);
    r.check('a save from the old tab does not land on the run', true, now === live || !/"stale":1/.test(now || ''));
    await r.shot(pg, 'tab_old_tab');
    await pg.context().close();
  } },

  cover: { name: 'repeat bugs: the covered old tab takes no answers and shows nothing', async run(r, A) {
    const pg = await play(A, r), q = await A.openQuestion(pg);
    if (!q.open) { r.check('a question opens', true, false); await pg.context().close(); return; }
    await sleep(1600);   /* the run is saved about once a second */
    if (!(await runKey(pg))) { r.note('this page keeps no run, so a second tab starts its own game'); await pg.context().close(); return; }
    /* Burger Blaster keeps its question in tray.q */
    const look = p => p.evaluate(() => { const S = __G.state(), h = S.q ? S : S.tray || {}, c = h.q ? h.q.choices : []; return { answered: S.answered || 0, correct: S.correct || 0, n: c.length, right: c.findIndex(x => x.ok) }; });
    const url = pg.url(), pg2 = await pg.context().newPage(), a = await look(pg);
    await pg2.goto(url, { waitUntil: 'load' }); await sleep(2500); await pg.bringToFront();
    /* the old tab may have paused itself: P or Escape wakes it, then the wrong answer again */
    for (const wake of ['', 'KeyP', 'Escape']) { if (wake) { await pg.keyboard.press(wake); await sleep(600); } await pg.keyboard.press('Digit' + ((a.right + 1) % a.n + 1)); await sleep(500); }
    r.check('answer keys do nothing in the covered tab', a.answered, (await look(pg)).answered);
    const bg = await pg.evaluate(() => { const n = document.getElementById('sz-tabnote'); return n && !n.hidden ? getComputedStyle(n).backgroundColor : 'no cover'; });
    r.check('the cover is solid (no see-through color)', true, /^rgb\(/.test(bg) || bg);
    await r.shot(pg, 'cover_old_tab');
    await pg2.bringToFront(); const b = await look(pg2);
    for (const wake of ['', 'Space', 'KeyP', 'Enter']) { if (wake) { await pg2.keyboard.press(wake); await sleep(600); } await pg2.keyboard.press('Digit' + (b.right + 1)); await sleep(600); if ((await look(pg2)).answered > b.answered) break; }
    r.check('the new tab still takes answers', b.correct + 1, (await look(pg2)).correct);
    await pg.context().close();
  } },

  settings: { name: 'repeat bugs: settings saved next to the run survive the 20-minute cleanup', async run(r, A) {
    const pg = await play(A, r); await clearQ(A, pg); await sleep(1200);
    const key = await runKey(pg);
    if (!key) { r.check('the game saves its run (a key with a _t stamp)', true, false); await pg.context().close(); return; }
    await pg.evaluate(k => { localStorage.setItem(k + '_vol', JSON.stringify([0.4, 0.7])); localStorage.setItem(k + '_settings', JSON.stringify({ shake: 0 }));
      localStorage.setItem(k + '_t', String(Date.now() - 25 * 60e3)); }, key);
    await pg.reload({ waitUntil: 'load' }); await sleep(800);
    const got = await pg.evaluate(k => [localStorage.getItem(k + '_vol'), localStorage.getItem(k + '_settings')], key);
    r.check(key + '_vol is still there', '[0.4,0.7]', got[0]);
    r.check(key + '_settings is still there', '{"shake":0}', got[1]);
    await pg.context().close();
  } },

  card: { name: 'repeat bugs: nothing sits on top of the answer buttons', async run(r, A) {
    const pg = await play(A, r); const q = await A.openQuestion(pg);
    if (!q.open) { r.check('a question opens', true, false); await pg.context().close(); return; }
    await sleep(700);
    const res = await pg.evaluate(() => {
      const st = document.createElement('style'); st.textContent = '*{pointer-events:auto !important}'; document.head.appendChild(st);
      const S = __G.state(), plain = h => String(h || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
      const want = S.q.choices.map(c => plain(c.html)), out = [];
      /* a see-through canvas layer (empty confetti, sparks) only counts where it has something drawn */
      const clearAt = (el, x, y) => { if (el.tagName !== 'CANVAS') return false; try { const rc = el.getBoundingClientRect(), px = Math.floor((x - rc.left) * el.width / rc.width), py = Math.floor((y - rc.top) * el.height / rc.height);
        const c = el.getContext('2d'); return !!c && c.getImageData(px, py, 1, 1).data[3] === 0; } catch (e) { return false; } };
      const btns = [].filter.call(document.querySelectorAll('button,[role="button"],.rk-ch'), b => b.offsetParent && want.some(w => w && plain(b.textContent).indexOf(w) >= 0));
      btns.forEach(b => { const rc = b.getBoundingClientRect(); [[0.5, 0.5], [0.15, 0.5], [0.85, 0.5]].forEach(([fx, fy]) => {
        const x = rc.left + rc.width * fx, y = rc.top + rc.height * fy, top = document.elementFromPoint(x, y);
        if (top && top !== b && !b.contains(top) && !clearAt(top, x, y)) out.push((top.id ? '#' + top.id : top.tagName.toLowerCase() + (top.className && typeof top.className === 'string' ? '.' + top.className.split(' ')[0] : '')) + ' over "' + plain(b.textContent).slice(0, 12) + '"'); }); });
      st.remove(); return { buttons: btns.length, covered: [...new Set(out)] };
    });
    if (!res.buttons) { r.note('the answers are drawn on the canvas, so there are no buttons to check'); r.check('answer buttons found (or the card is drawn on the canvas)', true, true); }
    else r.check('no element covers the answer buttons', '[]', JSON.stringify(res.covered));
    await r.shot(pg, 'card_clear');
    await pg.context().close();
  } },

  loop: { name: 'repeat bugs: one game loop, still redrawn, also after Play again', async run(r, A) {
    const pg = await r.page('chromebook');
    await pg.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window), M = window.__qaLoop = { frames: 0, cbs: 0, drawn: 0, mark: false };
      let pending = 0;
      window.requestAnimationFrame = function (cb) { pending++; return raf(function (t) { pending--; M.cbs++; return cb(t); }); };
      (function tick() { raf(function () { M.frames++; if (M.mark) M.drawn++; M.mark = false; tick(); }); })();
      const P = CanvasRenderingContext2D.prototype; ['drawImage', 'fillRect', 'clearRect', 'fill', 'stroke', 'putImageData', 'fillText'].forEach(n => { const f = P[n]; P[n] = function () { M.mark = true; return f.apply(this, arguments); }; }); });
    const measure = async () => { const a = await pg.evaluate(() => Object.assign({}, __qaLoop)); await sleep(2000); const b = await pg.evaluate(() => Object.assign({}, __qaLoop));
      const fr = b.frames - a.frames || 1; return { fps: Math.round(fr / 2), perFrame: Math.round((b.cbs - a.cbs) / fr * 100) / 100, drawn: Math.round((b.drawn - a.drawn) / fr * 100) }; };
    await A.open(pg); await A.start(pg); await clearQ(A, pg); await sleep(500);
    const m1 = await measure(); r.note(`first run: ${m1.fps} fps, ${m1.perFrame} frame callbacks a frame, canvas drawn on ${m1.drawn}% of frames`);
    /* a game may redraw only when something changed (Burger Blaster does, about 1 frame in 8 while the world sits still): that is fine.
       A screen that is never redrawn in play is not. */
    r.check('the canvas keeps being redrawn in play (not frozen)', v => v >= 5, m1.drawn);
    let m = m1;
    for (let i = 0; i < 3; i++) { await A.dirty(pg); await A.forceEnd(pg); if (!(await A.endShown(pg))) break; await A.restart(pg); await clearQ(A, pg); await sleep(500); }
    m = await measure(); r.note(`after Play again x3: ${m.fps} fps, ${m.perFrame} frame callbacks a frame`);
    r.check('Play again does not add game loops (frame callbacks a frame)', v => v <= m1.perFrame + 0.6, m.perFrame);
    await pg.context().close();
  } },

  blits: { name: 'repeat bugs: big pictures are drawn at whole pixels', async run(r, A) {
    const pg = await r.page('chromebook');
    await pg.addInitScript(() => { const M = window.__qaBlit = { big: 0, frac: 0, frames: 0 }; const raf = window.requestAnimationFrame.bind(window);
      (function tick() { raf(function () { M.frames++; tick(); }); })();
      const P = CanvasRenderingContext2D.prototype, d = P.drawImage;
      P.drawImage = function (img) { try { const w = img.naturalWidth || img.videoWidth || img.width || 0, h = img.naturalHeight || img.videoHeight || img.height || 0;
        if (w * h >= 400 * 300) { M.big++; const a = arguments, n = a.length, t = this.getTransform(), dx = n >= 9 ? a[5] : a[1], dy = n >= 9 ? a[6] : a[2];
          const dw = n === 5 ? a[3] : n >= 9 ? a[7] : w, sw = n >= 9 ? a[3] : w;
          const px = dx * t.a + t.e, py = dy * t.d + t.f, scaled = Math.abs(dw * t.a - sw) > 0.5 || t.b || t.c;
          if (this.imageSmoothingEnabled && (Math.abs(px - Math.round(px)) > 0.01 || Math.abs(py - Math.round(py)) > 0.01) && !scaled) M.frac++; } } catch (e) { }
        return d.apply(this, arguments); }; });
    await A.open(pg); await A.start(pg); await clearQ(A, pg); await sleep(500);
    const a = await pg.evaluate(() => Object.assign({}, __qaBlit)); await sleep(3000); const b = await pg.evaluate(() => Object.assign({}, __qaBlit));
    const fr = b.frames - a.frames || 1, big = (b.big - a.big) / fr, frac = (b.frac - a.frac) / fr;
    r.note(`big pictures a frame: ${big.toFixed(1)}, of those at fractional pixels: ${frac.toFixed(1)}`);
    r.check('big pictures drawn at fractional pixels, per frame (round x and y to whole pixels)', v => v < 1, Math.round(frac * 10) / 10);
    await pg.context().close();
  } },
};

function scenarios(A, which) {
  return (which || Object.keys(CHECKS)).map(k => ({ name: CHECKS[k].name, run: r => CHECKS[k].run(r, A) }));
}
module.exports = { scenarios, CHECKS };
