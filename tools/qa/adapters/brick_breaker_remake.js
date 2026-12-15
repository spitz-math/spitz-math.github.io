/* Brick Breaker remake adapter (tier 2): the Rising Wall at games/src/brick_breaker_remake/game.html, built on the remake kit
   (the kit's own adapter already proves the title, HUD, question card, pick, pause and end screen).
   This one checks Brick Breaker's own rules: Space launches, arrows move the paddle, a timed Space at the paddle is a Smash,
   mashing Space locks Smash, the wall pushes down on a clock, reaching the red line is a crush (combo + points lost, play goes on),
   cards (level-ups when the bar fills): 2 right = pick 1 of 3 balls, saved by the spare = pick 1 of 2, 0 right = wall +2 and a short paddle,
   a reload lands back in the run, and the math rule holds over whole runs.
   Real input throughout: keys move, launch, Smash, answer and pick. Hooks only set the scene (ball position, wall rows, tune) and read state. */
const { sleep } = require('../lib/harness');
const { mathRule } = require('./_mathrule');

function make(URL) {
const snap = pg => pg.evaluate(() => { const S = __G.state(), g = S.g || {};
  return { started: !!S.started, over: !!S.over, score: S.score, t: g.t || 0, rows: (g.rows || []).length, px: g.px, held: !!(g.balls || []).some(b => b.held),
    balls: (g.balls || []).length, smashes: S.smashes, whiffs: S.whiffs, lock: g.lock || 0, crushes: S.crushes, combo: g.combo, chain: g.chain, shortT: g.shortT || 0,
    answered: S.answered, correct: S.correct, cards: S.cards, up: JSON.stringify(g.up || {}), ups: Object.values(g.up || {}).reduce((a, b) => a + b, 0),
    qOpen: !!(S.q && !S.qDone && __G.card.isOpen()), cardOpen: __G.card.isOpen(), pickOpen: !!S.pick, nOpts: document.querySelectorAll('#bb-cards .rk-card').length,
    tip: (document.getElementById('bb-picktip') || {}).textContent }; });
const waitFor = async (pg, ok, ms = 8000) => { const t0 = Date.now(); let s = await snap(pg); while (!ok(s) && Date.now() - t0 < ms) { await sleep(60); s = await snap(pg); } return s; };
async function answer(pg, right) { await sleep(330);
  const q = await pg.evaluate(() => { const S = __G.state(); return { right: S.q.choices.findIndex(c => c.ok), n: S.q.choices.length }; });
  await pg.keyboard.press('Digit' + ((right ? q.right : (q.right + 1) % q.n) + 1)); await sleep(90); }
async function goOn(pg) { await sleep(150); await pg.waitForFunction(() => !__G.card.isOpen() || (__G.state().qDone && !document.getElementById('bb-next').disabled) || !__G.state().qDone, null, { timeout: 6000 }).catch(() => {});
  if (await pg.evaluate(() => __G.card.isOpen() && __G.state().qDone)) await pg.keyboard.press('Space'); await sleep(300); }
async function playCard(pg, pattern) { await waitFor(pg, s => s.cardOpen);
  for (const ch of pattern) { if (!(await snap(pg)).cardOpen) break; await waitFor(pg, s => s.qOpen || !s.cardOpen, 4000); if (!(await snap(pg)).cardOpen) break; await answer(pg, ch === 'R'); await goOn(pg); }
  return waitFor(pg, s => !s.cardOpen, 5000); }
/* one short step of normal play with real keys: launch a held ball, else move toward where the ball will land */
async function drive(pg, ms = 100) {
  const d = await pg.evaluate(() => { const g = __G.state().g, G = __G.geo; if (!g) return null; const b = g.balls.filter(x => !x.held).sort((a, c) => c.y - a.y)[0];
    if (!b) return { held: true }; let tx = b.x; if (b.vy > 0) { let t = (G.PADY - G.BR - b.y) / b.vy, x = b.x + b.vx * t, L = G.BX + G.BR, R = G.BX + G.BW - G.BR; for (let i = 0; i < 8 && (x < L || x > R); i++) { if (x < L) x = 2 * L - x; if (x > R) x = 2 * R - x; } tx = x; }
    return { dir: tx < g.px - 20 ? 'ArrowLeft' : tx > g.px + 20 ? 'ArrowRight' : '' }; });
  if (!d) { await sleep(ms); return; }
  if (d.held) { await pg.keyboard.press('Space'); await sleep(ms); return; }
  if (d.dir) { await pg.keyboard.down(d.dir); await sleep(ms); await pg.keyboard.up(d.dir); } else await sleep(ms); }

const A = {
  async open(pg, set = 'mult', tune) {
    await pg.goto(pg.qaUrl(`${URL}?set=${set}`), { waitUntil: 'load' });
    await pg.evaluate(() => localStorage.clear()); await pg.reload({ waitUntil: 'load' });
    await pg.waitForFunction(() => window.__G && document.getElementById('bb-nameinput'), null, { timeout: 15000 });
    if (tune) await pg.evaluate(t => Object.assign(__G.T, t), tune);
  },
  async start(pg) { await pg.fill('#bb-nameinput', 'Test S'); await pg.click('#bb-go');
    await pg.waitForFunction(() => __G.state().started, null, { timeout: 8000 }).catch(() => {}); await sleep(300); },
  snapshot: snap,
  playable: s => s.started && !s.over,
  resetKeys: ['score', 'rows', 'answered', 'correct', 'over', 'ups', 'crushes'],
  answeredRight: (before, after) => after.correct === before.correct + 1 && after.answered === before.answered + 1,
  async openQuestion(pg) { await pg.evaluate(() => { __G.state().g.nextCard = 0.05; __G.state().g.lastCard = -99; }); await waitFor(pg, s => s.qOpen); await sleep(400);
    const before = await snap(pg), right = await pg.evaluate(() => { const S = __G.state(); return S.q ? S.q.choices.findIndex(c => c.ok) : -1; });
    return { open: before.qOpen, right, before }; },
  async continueQuestion(pg) { await goOn(pg); if ((await snap(pg)).cardOpen) await playCard(pg, 'R'); await sleep(300);
    if ((await snap(pg)).pickOpen) { await sleep(450); await pg.keyboard.press('Digit1'); await sleep(300); } },
  async act(pg) { await pg.keyboard.press('Space'); await sleep(250); await pg.keyboard.down('ArrowLeft'); await sleep(300); await pg.keyboard.up('ArrowLeft'); },
  actName: 'Space launches the ball and the left arrow moves the paddle',
  acted: (a, b) => (a.held && !b.held) || b.px !== a.px,
  async dirty(pg) { await pg.evaluate(() => { const S = __G.state(); S.score += 1234; S.crushes = 2; }); },
  async forceEnd(pg) { await pg.evaluate(() => __G.end()); await sleep(200); },
  async endShown(pg) { try { await pg.waitForFunction(() => !document.getElementById('bb-end').hidden, null, { timeout: 8000 }); return true; } catch (e) { return false; } },
  async restart(pg) { await sleep(1400); await pg.click('#bb-again'); await sleep(300); await A.start(pg); },

  scenarios: [
    { name: 'the ball waits on the paddle, Space launches it, arrows and A/D move the paddle', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg);
      const a = await snap(pg); r.check('the run starts with the ball held on the paddle', true, a.held && a.balls === 1);
      await pg.keyboard.press('Space'); await sleep(200); const b = await snap(pg); r.check('Space launches it', false, b.held);
      await pg.keyboard.down('ArrowLeft'); await sleep(300); await pg.keyboard.up('ArrowLeft'); const c = await snap(pg);
      await pg.keyboard.down('d'); await sleep(300); await pg.keyboard.up('d'); const d = await snap(pg);
      r.check('left arrow moves left, D moves right', true, c.px < b.px && d.px > c.px);
      await r.shot(pg, 'play');
      await pg.context().close();
    } },
    { name: 'a held ball launches by itself after a few seconds (idle never freezes the run)', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await sleep(2300);
      r.check('the ball is in play 2.3 s after Start with no keys (it serves itself at 1.5 s)', false, (await snap(pg)).held);
      await pg.context().close();
    } },
    { name: 'Smash: Space just before the ball meets the paddle; mashing locks it', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await pg.keyboard.press('Space'); await sleep(200);
      /* scene: the ball falling onto the paddle's middle, about 0.08 s away */
      await pg.evaluate(() => { const g = __G.state().g, G = __G.geo, b = g.balls[0]; b.x = g.px; b.vx = 0; b.vy = 700; b.y = G.PADY - G.BR - 700 * 0.3; });
      const a = await snap(pg); await sleep(170); await pg.keyboard.press('Space'); await sleep(400); const b = await snap(pg);
      r.check('a timed Space Smashes (count +1, combo chain grows)', true, b.smashes === a.smashes + 1 && b.chain > a.chain);
      for (let i = 0; i < 4; i++) { await pg.keyboard.press('Space'); await sleep(260); }
      const c = await snap(pg); r.check('mashing Space with no ball near misses and locks Smash', true, c.whiffs > b.whiffs && c.lock > 0);
      await pg.context().close();
    } },
    { name: 'the wall pushes down on its clock; at the red line it crushes: combo lost and stuck at x1, rows cleared, play goes on', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg, 'mult', { push0: 1.5, push1: 1.5 }); await A.start(pg); await pg.keyboard.press('Space');
      const a = await snap(pg); await sleep(1800); const b = await snap(pg); r.check('a new row arrived', true, b.rows > a.rows);
      await pg.evaluate(() => { const S = __G.state(); S.score = 5000; S.g.chain = 45; S.g.combo = 3; for (let i = 0; i < 30; i++) S.g.rows.push(JSON.parse(JSON.stringify(S.g.rows[0]))); });
      const c = await waitFor(pg, s => s.crushes > 0, 3000);
      r.check('reaching the red line counts a crush (the test stacks 30 rows, so it may crush more than once)', true, c.crushes >= 1);
      r.check('the crush costs the combo: x1 and stuck there for a while', true, c.combo === 1 && (await pg.evaluate(() => __G.state().g.dazeT)) > 0);
      await r.shot(pg, 'crush');
      await sleep(600); r.check('play goes on after a crush', true, A.playable(await snap(pg)));
      await pg.context().close();
    } },
    { name: 'level-up cards: 2 right = pick 1 of 3; saved by the spare = 1 of 2; 0 right = wall +2 and a short paddle', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await pg.keyboard.press('Space');
      await pg.evaluate(() => { __G.state().g.nextCard = 0.05; __G.state().g.lastCard = -99; }); const a = await snap(pg); await playCard(pg, 'RR');
      const p1 = await waitFor(pg, s => s.pickOpen, 3000);
      r.check('two right opens a pick with 3 upgrades', JSON.stringify([true, 3]), JSON.stringify([p1.pickOpen, p1.nOpts]));
      r.check('two right: the wall waited during the card', true, p1.rows <= a.rows + 1);
      await sleep(450); await pg.keyboard.press('Digit1'); const p2 = await waitFor(pg, s => !s.pickOpen, 3000);
      r.check('the pick added a squad ball', true, p2.ups === 1 || p2.rows < p1.rows);
      await pg.evaluate(() => { __G.state().g.nextCard = 0.05; __G.state().g.lastCard = -99; }); await playCard(pg, 'WRR');
      const s1 = await waitFor(pg, s => s.pickOpen, 3000);
      r.check('saved by the spare opens a pick with 2 upgrades', JSON.stringify([true, 2]), JSON.stringify([s1.pickOpen, s1.nOpts]));
      await sleep(450); await pg.keyboard.press('Digit1'); await waitFor(pg, s => !s.pickOpen, 3000);
      await pg.evaluate(() => { __G.state().g.nextCard = 0.05; __G.state().g.lastCard = -99; }); const w0 = await snap(pg); await playCard(pg, 'WW'); await sleep(500); const w = await snap(pg);
      r.check('two wrong: no pick, wall +2 rows, short paddle, the ball waits on the paddle', JSON.stringify([false, true, true, true]), JSON.stringify([w.pickOpen, w.rows >= w0.rows + 2, w.shortT > 0, w.held]));
      await r.shot(pg, 'after_ww');
      await pg.context().close();
    } },
    { name: 'a reload mid-run comes back in the run with the same score and upgrades', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await pg.keyboard.press('Space');
      for (let i = 0; i < 40; i++) await drive(pg); await pg.evaluate(() => { __G.state().g.up.fire = 1; }); await sleep(3300); const a = await snap(pg);
      await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction(() => window.__G && __G.state().started, null, { timeout: 8000 }); await sleep(300); const b = await snap(pg);
      r.check('same run: score kept (within the last 3 s), upgrades kept', true, b.started && !b.over && b.score <= a.score && b.score >= a.score - 3000 && b.up === a.up);
      await pg.context().close();
    } },
    ...mathRule({
      open: pg => A.open(pg, 'mult', { secs: 45, cardEvery: 9, minGap: 8 }),
      start: pg => A.start(pg),
      peek: pg => pg.evaluate(() => { const S = __G.state(), up = __G.card.isOpen(), q = S.q;
        return { over: !!S.over, score: S.score, t: Math.round(((S.g && S.g.t) || 0) * 10) / 10, correct: S.correct,
          card: { open: up, done: !!S.qDone, right: q ? q.choices.findIndex(c => c.ok) : -1, n: q ? q.choices.length : 4, id: (S.answered - (S.qDone ? 1 : 0)) + '|' + (q ? q.prompt : '') },
          pick: S.pick ? 0 : false }; }),
      drive: pg => drive(pg),
      release: async pg => { for (const k of ['ArrowLeft', 'ArrowRight', 'Space']) await pg.keyboard.up(k); },
      moments: { min: 3, max: 5, gap: 7 },
      cap: 120, idleSecs: 45,
      runs: 3,   /* overnight check 12-14: with 2 runs a lucky 'always 1' or an unlucky all-right run failed promise 2 now and then (CI 12-13, 12-14) */
    }),
  ],
};
A.scenarios.push(...require('./_common').scenarios(A));
return A;
}
module.exports = make('games/src/brick_breaker_remake/game.html');
module.exports.make = make;
