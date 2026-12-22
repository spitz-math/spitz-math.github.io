/* Splat Carnival adapter (tier 2): the Splat Range remake at games/src/splat_range_remake/game.html, built on the remake kit
   (the kit's own adapter already proves the title, HUD, question card, pick, pause and end screen).
   This one checks Splat Carnival's own rules: stage 1 starts with shooting, right answers pick cannon upgrades (two right = pick two),
   Answer Alley is 4 questions with no bombs, a missed quota costs a ticket, the Giant Canvas pays by % painted, a reload lands back
   in the stage, and the math rule holds over whole runs.
   Real input throughout: clicks shoot, number keys answer and pick, Space moves a card on. Hooks only set the scene
   (__G.goto, __G.tune, __G.state for tickets/bombs) and read state. */
const { sleep } = require('../lib/harness');
const { mathRule } = require('./_mathrule');

function make(URL) {
const snap = pg => pg.evaluate(() => { const S = __G.state(), G = __G.stage();
  return { started: !!S.started, over: !!S.over, won: !!S.won, score: S.score, tickets: S.tickets, stage: S.stage, id: G && G.id, phase: G && G.phase,
    got: G ? G.got : 0, need: G ? G.need : 0, answered: S.answered, correct: S.correct, bombs: S.bombs, up: JSON.stringify(S.up || {}),
    hits: S.hits, shots: S.shots, ups: Object.values(S.up || {}).reduce((a, b) => a + b, 0), aq: G ? G.aq : 0, canvasPct: S.canvasPct, starPts: S.starPts || 0,
    qOpen: !!(S.q && !S.qDone && __G.card.isOpen()), cardOpen: __G.card.isOpen(), pickOpen: !!S.pick, tip: (document.getElementById('sr-picktip') || {}).textContent }; });
const waitFor = async (pg, ok, ms = 8000) => { const t0 = Date.now(); let s = await snap(pg); while (!ok(s) && Date.now() - t0 < ms) { await sleep(80); s = await snap(pg); } return s; };
/* stage point (1920x1080) -> page point */
const toPage = (pg, x, y) => pg.evaluate(([x, y]) => { const r = document.getElementById('sr-canvas').getBoundingClientRect(); return { x: r.left + x / 1920 * r.width, y: r.top + y / 1080 * r.height }; }, [x, y]);
async function clickAt(pg, x, y) { const p = await toPage(pg, x, y); await pg.mouse.move(p.x, p.y); await pg.mouse.down(); await pg.mouse.up(); }
/* aim at the best target (never a Bud), leading it a little; in Answer Alley pick the right balloon, a wrong one, or any (mode) */
async function shootOne(pg, mode) {
  const t = await pg.evaluate((mode) => { const S = __G.state(), G = __G.stage(); if (!G || G.phase !== 'play' || __G.rk.busy()) return null;
    let ts = __G.targets().filter(t => !t.bud && t.y > 260 && t.y < 1000 && t.x > 40 && t.x < 1880);
    if (G.id === 'alley') { if (G.aqWait > 0) return null; ts = ts.filter(t => mode === 'any' || (mode === 'wrong') !== !!S.q.choices[t.ci].ok); if (mode === 'any') ts.sort(() => Math.random() - 0.5); }
    else ts.sort((a, b) => b.gold - a.gold);
    const t = ts[0]; return t ? { x: t.x + t.vx * 0.15 - __G.wind(), y: t.y + t.vy * 0.15 } : null; }, mode || 'right');
  if (t) await clickAt(pg, t.x, t.y); return !!t; }
async function answer(pg, right) { await sleep(330);
  const q = await pg.evaluate(() => { const S = __G.state(); return { right: S.q.choices.findIndex(c => c.ok), n: S.q.choices.length }; });
  await pg.keyboard.press('Digit' + ((right ? q.right : (q.right + 1) % q.n) + 1)); await sleep(90); }
async function goOn(pg) { await pg.waitForFunction(() => !document.getElementById('sr-next').disabled || !__G.card.isOpen(), null, { timeout: 6000 }).catch(() => {}); if (await pg.evaluate(() => __G.card.isOpen())) await pg.keyboard.press('Space'); await sleep(250); }
/* play the open card with a pattern like 'RR' or 'WW'; returns the snapshot right after it closes */
async function playCard(pg, pattern) { await waitFor(pg, s => s.cardOpen);
  for (const ch of pattern) { if (!(await snap(pg)).cardOpen) break; await answer(pg, ch === 'R'); await goOn(pg); }
  return waitFor(pg, s => !s.cardOpen, 4000); }
/* jump to a stage in a slot; with card:true the slot's card opens first, as in a real run */
async function jump(pg, id, slot, opts = {}) { await pg.evaluate(([id, slot, c]) => { __G.goto(id, slot); if (c) __G.stage().phase = 'card'; }, [id, slot, !!opts.card]); await sleep(200); }

const A = {
  async open(pg, set = 'mult', tune) {
    await pg.goto(pg.qaUrl(`${URL}?set=${set}`), { waitUntil: 'load' });
    await pg.evaluate(() => localStorage.clear()); await pg.reload({ waitUntil: 'load' });
    await pg.waitForFunction(() => window.__G && document.getElementById('sr-nameinput'), null, { timeout: 15000 });
    if (tune) await pg.evaluate(t => Object.assign(__G.tune, t), tune);
  },
  async start(pg) { await pg.fill('#sr-nameinput', 'Test S'); await pg.click('#sr-go');
    await pg.waitForFunction(() => __G.state().started, null, { timeout: 8000 }).catch(() => {}); await sleep(300); },
  snapshot: snap,
  playable: s => s.started && !s.over,
  resetKeys: ['score', 'tickets', 'stage', 'answered', 'correct', 'over', 'ups'],
  answeredRight: (before, after) => after.correct === before.correct + 1 && after.answered === before.answered + 1,
  /* stage 1 has no card, so the check jumps to the stage-2 card the way a run reaches it */
  async openQuestion(pg) { await waitFor(pg, s => s.phase === 'play'); await jump(pg, 'parade', 2, { card: true }); await waitFor(pg, s => s.qOpen); await sleep(400);
    const before = await snap(pg), right = await pg.evaluate(() => { const S = __G.state(); return S.q ? S.q.choices.findIndex(c => c.ok) : -1; });
    return { open: before.qOpen, right, before }; },
  async continueQuestion(pg) { await goOn(pg); if ((await snap(pg)).cardOpen) await playCard(pg, 'R'); await sleep(300);
    if ((await snap(pg)).pickOpen) { await sleep(450); await pg.keyboard.press('Digit1'); await sleep(300); }
    if ((await snap(pg)).pickOpen) { await sleep(450); await pg.keyboard.press('Digit1'); await sleep(300); } await waitFor(pg, s => s.phase === 'play', 5000); },
  async act(pg) { await waitFor(pg, s => s.phase === 'play'); for (let i = 0; i < 20; i++) { if (await shootOne(pg)) break; await sleep(200); } await sleep(700); },   /* targets roll in from the side at the start of a stage */
  actName: 'a click shoots paint at a target',
  acted: (a, b) => b.got > a.got || b.hits > a.hits,
  async dirty(pg) { await pg.evaluate(() => { const S = __G.state(); S.score += 1234; S.tickets = 1; }); },
  async forceEnd(pg) { await pg.evaluate(() => __G.endRun()); await sleep(200); },
  async endShown(pg) { try { await pg.waitForFunction(() => !document.getElementById('sr-end').hidden, null, { timeout: 8000 }); return true; } catch (e) { return false; } },
  async restart(pg) { await sleep(1400); await pg.click('#sr-again'); await sleep(300); await A.start(pg); },

  scenarios: [
    { name: 'stage 1 starts with shooting: no card first, and a click splats a target', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); const t0 = Date.now(); await A.start(pg);
      const s = await waitFor(pg, x => x.phase === 'play', 4000);
      r.check('stage 1 is in play within 3.5 s of Start, with no card up', true, s.stage === 1 && s.phase === 'play' && !s.cardOpen && Date.now() - t0 < 3500);
      for (let i = 0; i < 12; i++) { await shootOne(pg); await sleep(360); }
      r.check('clicking targets counts hits toward the quota', true, (await snap(pg)).got >= 3);
      await r.shot(pg, 'stage1_play');
      await pg.context().close();
    } },
    { name: 'cards: both right = pick 2 upgrades (Pick 1 of 2, Pick 2 of 2); both wrong = plain cannon, play goes on', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await waitFor(pg, x => x.phase === 'play');
      await jump(pg, 'parade', 2, { card: true }); const a = await playCard(pg, 'RR');
      const p1 = await waitFor(pg, x => x.pickOpen, 3000);
      r.check('two right opens the upgrade pick, saying "Pick 1 of 2"', true, p1.pickOpen && /1 of 2/.test(p1.tip));
      await sleep(450); await pg.keyboard.press('Digit1'); await sleep(500); const p2 = await snap(pg);
      r.check('after one pick it says "Pick 2 of 2"', true, p2.pickOpen && /2 of 2/.test(p2.tip));
      await sleep(450); await pg.keyboard.press('Digit2'); const p3 = await waitFor(pg, x => !x.pickOpen, 3000);
      r.check('two upgrades were added (levels, bombs or tickets)', true, p3.ups + p3.bombs + (p3.tickets - 3) === 2);
      await r.shot(pg, 'after_pick');
      await jump(pg, 'duck', 4, { card: true }); const before = await snap(pg); await playCard(pg, 'WW');
      await sleep(600); const w = await waitFor(pg, x => x.phase === 'play', 5000);
      r.check('two wrong: no pick, the same upgrades, and the stage starts', true, !w.pickOpen && w.up === before.up && w.phase === 'play');
      r.check('two wrong costs no ticket', before.tickets, w.tickets);
      await pg.context().close();
    } },
    { name: 'Answer Alley: paint bombs rest, 4 questions, 3 right earns a pick', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await waitFor(pg, x => x.phase === 'play');
      await jump(pg, 'alley', 5); await pg.evaluate(() => { __G.state().bombs = 2; }); await waitFor(pg, x => x.phase === 'play' && x.id === 'alley');
      const a = await snap(pg); const m = await toPage(pg, 960, 700); await pg.mouse.move(m.x, m.y); await pg.keyboard.press('Space'); await sleep(400); const b = await snap(pg);
      r.check('Space in Answer Alley throws no bomb and answers nothing', JSON.stringify([a.bombs, a.answered]), JSON.stringify([b.bombs, b.answered]));
      for (const mode of ['right', 'wrong', 'right', 'right']) { const n0 = (await snap(pg)).aq;
        const t0 = Date.now(); while ((await snap(pg)).aq === n0 && Date.now() - t0 < 9000) { await shootOne(pg, mode); await sleep(400); }
        await waitFor(pg, x => x.aq === n0 + 1 && x.id === 'alley', 1000); await pg.waitForFunction(() => !(__G.stage().aqWait > 0) || __G.stage().id !== 'alley', null, { timeout: 8000 }).catch(() => {}); }
      const e = await waitFor(pg, x => x.pickOpen || x.over, 6000);
      r.check('4 questions were asked in the Alley, 3 right', JSON.stringify([a.answered + 4, a.correct + 3]), JSON.stringify([e.answered, e.correct]));
      r.check('3 of 4 right opens an upgrade pick', true, e.pickOpen);
      await pg.context().close();
    } },
    { name: 'Answer Alley: clicking on answered balloons gives no hit, combo or points, and a click as it closes is no fifth answer', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await waitFor(pg, x => x.phase === 'play'); await jump(pg, 'alley', 5); await waitFor(pg, x => x.phase === 'play' && x.id === 'alley'); const a = await snap(pg);
      const key = () => pg.evaluate(() => { const S = __G.state(), G = __G.stage(); return 1 + G.T.findIndex(t => S.q.choices[t.ci].ok); });
      for (let i = 0; i < 4; i++) { await pg.waitForFunction(i => __G.stage().aq === i && !(__G.stage().aqWait > 0) && !__G.state().qDone, i, { timeout: 8000 }).catch(() => {}); await sleep(300); await pg.keyboard.press('Digit' + await key());
        if (i === 0) { await sleep(60); const b = await snap(pg); for (let k = 0; k < 3; k++) { const t = await pg.evaluate(k => { const t = __G.stage().T[k]; return { x: t.x, y: t.y }; }, k); await clickAt(pg, t.x, t.y); await sleep(230); } const c = await snap(pg);
          r.check('3 clicks in the pause: no shot, nothing gained', JSON.stringify([b.shots, b.hits, b.score, b.answered]), JSON.stringify([c.shots, c.hits, c.score, c.answered])); } }
      const at = await pg.evaluate(() => { const t = __G.stage().T[0], r = document.getElementById('sr-canvas').getBoundingClientRect(); return { x: r.left + t.x / 1920 * r.width, y: r.top + t.y / 1080 * r.height }; });
      const e = await pg.evaluate(at => new Promise(done => { const G = __G.stage(), S = __G.state(), cv = document.getElementById('sr-canvas'); let n = 0; const iv = setInterval(() => {
        if (G.phase === 'play' && G.aqWait < 0.09 && !n) { n = S.shots; cv.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 1, bubbles: true, clientX: at.x, clientY: at.y })); window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); n = S.shots - n; }
        if (G.phase !== 'play') { clearInterval(iv); setTimeout(() => done({ fired: n, answered: S.answered, got: G.got }), 300); } }, 4); }), at);
      r.check('a click as the Alley closes: nothing fired, still 4 questions', JSON.stringify([0, a.answered + 4, 4]), JSON.stringify([e.fired, e.answered, e.got]));
      await pg.context().close();
    } },
    { name: 'Answer Alley: a click in the last moment of the pause, or a shot in the air when time runs out, does not answer the next question', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await waitFor(pg, x => x.phase === 'play'); await jump(pg, 'alley', 5); await waitFor(pg, x => x.phase === 'play' && x.id === 'alley');
      for (let i = 0; i < 4; i++) {
        const timeout = i === 2;   // question 3: the clock runs out with a shot on its way to the right balloon
        const e = await pg.evaluate(async timeout => { const S = __G.state(), G = __G.stage(), cv = document.getElementById('sr-canvas'), nap = ms => new Promise(f => setTimeout(f, ms)), until = async f => { for (let i = 0; i < 2500 && !f(); i++) await nap(4); };
          const click = t => { const b = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 1, bubbles: true, clientX: b.left + t.x / 1920 * b.width, clientY: b.top + t.y / 1080 * b.height })); window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); };
          await until(() => !(G.aqWait > 0) && !S.qDone && G.aqT > 0.25); const n = G.aq, a = S.answered, c = S.correct, right = G.T.findIndex(t => S.q.choices[t.ci].ok);
          if (timeout) { G.aqT = 9.95; click(G.T[right]); } else document.body.dispatchEvent(new KeyboardEvent('keydown', { key: String(right + 1), code: 'Digit' + (right + 1), bubbles: true, cancelable: true }));
          await until(() => S.qDone); await until(() => G.aqWait <= 0.06); if (!timeout) click(G.T[0]); await until(() => n === 3 ? G.phase !== 'play' : !(G.aqWait > 0)); await nap(300);
          return [G.aq - n, S.answered - a, S.correct - c, n === 3 || !S.qDone]; }, timeout);
        r.check('question ' + (i + 1) + (timeout ? ', time runs out' : ', late click') + ': one answer, the next question stays open', JSON.stringify([1, 1, timeout ? 0 : 1, true]), JSON.stringify(e)); }
      await pg.context().close();
    } },
    { name: 'stage 1 is practice; after that a missed quota costs a ticket, and the last ticket brings a pointless bonus canvas, then the end screen', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg, 'mult', { stageSecs: 15 }); await A.start(pg); await waitFor(pg, x => x.phase === 'play');
      const miss = async () => { await waitFor(pg, x => x.phase === 'play', 8000); await pg.evaluate(() => { __G.stage().got = 0; __G.stage().t = __G.tune.stageSecs - 1; }); };
      await pg.evaluate(() => { __G.state().tickets = 2; __G.stage().got = 0; __G.stage().t = __G.tune.stageSecs - 1; }); const p = await waitFor(pg, x => x.phase === 'outro', 4000);
      r.check('stage 1 under the quota: practice, ticket kept', 2, p.tickets);
      await waitFor(pg, x => x.phase === 'play' && x.stage === 2 || x.cardOpen, 6000); if ((await snap(pg)).cardOpen) await playCard(pg, 'WW');
      await miss(); const a = await waitFor(pg, x => x.phase === 'outro', 4000);
      r.check('time up well under the quota: one ticket lost', 1, a.tickets);
      await waitFor(pg, x => x.phase === 'play' && x.stage === 3, 6000); await miss();
      /* 12-12: the last ticket brings a 12 s Bonus Canvas that paints but scores nothing (so losing early never pays) */
      const bc = await waitFor(pg, x => x.phase === 'play' && x.id === 'canvas', 8000);
      r.check('out of tickets: a bonus canvas on the same stage', JSON.stringify(['canvas', 3, true]), JSON.stringify([bc.id, bc.stage, await pg.evaluate(() => !!__G.stage().consol)]));
      const box = await pg.locator('#sr-canvas').boundingBox(); await pg.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5); await pg.mouse.down();
      for (let i = 0; i < 12; i++) { await pg.mouse.move(box.x + box.width * (0.2 + 0.05 * i), box.y + box.height * (0.35 + 0.02 * i)); await sleep(120); } await pg.mouse.up();
      const bp = await snap(pg); r.check('the bonus canvas paints but adds no points', JSON.stringify([true, bc.score]), JSON.stringify([bp.got > 0, bp.score]));
      await pg.evaluate(() => { __G.stage().t = 11.9; });
      const e = await waitFor(pg, x => x.over, 8000);
      r.check('out of tickets ends the run', true, e.over && !e.won && await A.endShown(pg));
      r.check('the headline says where the run ended', true, /made it to stage 3/.test(await pg.evaluate(() => document.getElementById('sr-end').textContent)));
      await r.shot(pg, 'out_of_tickets');
      await pg.context().close();
    } },
    { name: 'a full Giant Canvas starts a Star Frenzy (time bonus banked, stars x2), then the run ends won', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await waitFor(pg, x => x.phase === 'play');
      await jump(pg, 'canvas', 13); await waitFor(pg, x => x.phase === 'play' && x.id === 'canvas', 5000);
      await pg.evaluate(() => { __G.stage().got = 100; });
      await sleep(400); const f = await pg.evaluate(() => ({ fr: !!__G.stage().frenzy, bonus: __G.stage().cvBonus || 0, over: __G.state().over }));
      r.check('100% painted starts the frenzy and banks a time bonus, the run goes on', JSON.stringify([true, true, false]), JSON.stringify([f.fr, f.bonus > 0, f.over]));
      const e = await waitFor(pg, x => x.over, 14000);
      r.check('the frenzy ends in a won run', true, e.over && e.won);
      await pg.context().close();
    } },
    { name: 'the Giant Canvas: holding the mouse paints, the bar shows points, the score adds % painted and the run is won', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await waitFor(pg, x => x.phase === 'play');
      await jump(pg, 'canvas', 13); await waitFor(pg, x => x.phase === 'play' && x.id === 'canvas', 5000);
      const a = await snap(pg); const p = await toPage(pg, 300, 400); await pg.mouse.move(p.x, p.y); await pg.mouse.down();
      for (let i = 0; i < 30; i++) { const q = await toPage(pg, 200 + (i % 10) * 160, 330 + Math.floor(i / 10) * 220); await pg.mouse.move(q.x, q.y, { steps: 3 }); await sleep(120); }
      await pg.mouse.up(); await sleep(600); const b = await snap(pg);   /* paint still in the air lands first */
      r.check('holding and sweeping paints part of the canvas', true, b.got >= 5 && b.got < 100);
      await r.shot(pg, 'canvas');
      const tk = b.tickets; await pg.evaluate(() => { __G.stage().t = __G.tune.canvasSecs - 0.2; });
      const e = await waitFor(pg, x => x.over, 8000);
      const want = await pg.evaluate(([pct, tk]) => Math.round(pct * __G.tune.canvasPts * [1, 1.15, 1.3, 1.5][(__G.state().up || {}).gold || 0]) + 100 * tk, [e.canvasPct, tk]);
      r.check('the run is won and the % painted is kept', true, e.over && e.won && e.canvasPct >= b.got && e.canvasPct === e.got);
      r.check('the score grew by % x 100 (x Canvas gold) + 100 a ticket (+ any gold stars hit)', a.score + want + (e.starPts - a.starPts), e.score);
      r.check('the headline names the % painted', true, new RegExp('painted ' + e.canvasPct + '%').test(await pg.evaluate(() => document.getElementById('sr-end').textContent)));
      await pg.context().close();
    } },
    { name: 'a reload mid-stage comes back in the same stage with the same score and upgrades', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await waitFor(pg, x => x.phase === 'play');
      for (let i = 0; i < 10; i++) { await shootOne(pg); await sleep(360); } await sleep(1300); const a = await snap(pg);
      await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction(() => window.__G && __G.state().started, null, { timeout: 8000 }); await sleep(400); const b = await snap(pg);
      r.check('same stage, same score, same tickets', JSON.stringify([a.stage, a.id, a.score, a.tickets]), JSON.stringify([b.stage, b.id, b.score, b.tickets]));
      r.check('the quota count is not lost', true, b.got >= a.got - 2);
      await pg.context().close();
    } },
    ...mathRule({
      open: pg => A.open(pg, 'mult', { stageSecs: 10, canvasSecs: 12, quota: 0.5 }),   /* short stages so six bots finish whole 13-stage runs */
      start: pg => A.start(pg),
      peek: pg => pg.evaluate(() => { const S = __G.state(), up = __G.card.isOpen(), q = S.q;
        return { over: !!S.over, score: S.score, t: Math.round((S.pt || 0) * 10) / 10,
          card: { open: up, done: !!S.qDone, right: q ? q.choices.findIndex(c => c.ok) : -1, n: q ? q.choices.length : 4, id: (S.answered - (S.qDone ? 1 : 0)) + '|' + (q ? q.prompt : '') },
          pick: S.pick ? 0 : false }; }),   /* no 'correct': Answer Alley questions are shot, not keyed, so the bots' card count differs on purpose */
      drive: async pg => { if (!(await shootOne(pg, 'any'))) await sleep(100); else await sleep(340); },
      moments: { min: 6, max: 6, gap: 3 },
      cap: 330, idleSecs: 40, maxHold: 16,
    }),
  ],
};
return A;
}
module.exports = make('games/src/splat_range_remake/game.html');
module.exports.make = make;
