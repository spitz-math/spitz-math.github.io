/* Hoop Buds remake adapter (tier 2). Plays games/src/hoop_buds_remake/game.html (v2: 3D 2v2 court ported from Slam Jam), the 4-Rival ladder on the remake kit
   (the kit's own adapter already proves the title, question card, pick, pause and end screen).
   This one checks Hoop Buds' own rules: the huddle is 2 questions plus a spare, both right = pick 1 of 3 moves, 2 right with the spare = 1 of 2, 1 right = nothing,
   0 right = Cold Hands (2 shots) and no pick, a pick is kept all run, zero right still plays (a real Space shot flies), doing nothing on offense
   loses the ball to the shot clock, and a reload mid-game comes back in the same game with the same score.
   Real input for play and answers (arrow keys, Space, number keys); hooks only set the scene. Whole-run math-rule bots live in the
   thread's balance runs: a full 4-game run is about 6 minutes, too long for this runner. */
const { sleep } = require('../lib/harness');

const snap = pg => pg.evaluate(() => { const S = __G.state(), P = __G.pl(), h = P && P.ball ? __G.holder() : -1;
  return { started: !!S.started, over: !!S.over, phase: S.phase, game: S.game, score: S.score, buds: S.buds, rivals: S.rivals, clock: S.clock, cold: S.cold,
    moves: Object.keys(S.mv || {}).length, offer: (S.offer || []).length, answered: S.answered, correct: S.correct,
    live: __G.live(), owner: h === 0 ? 'me' : h === 1 ? 'bud' : h >= 2 ? 'rv' : null, ball: !!(P && P.ball && P.ball.st === 'flight'), x: P ? Math.round(P.B[0].x * 100) : 0, pcold: S.cold,
    qOpen: !!(S.q && !S.qDone && __G.card.isOpen()), cardOpen: __G.card.isOpen(), pickOpen: __G.pick.isOpen() }; });
const waitFor = async (pg, ok, ms = 8000) => { const t0 = Date.now(); let s = await snap(pg); while (!ok(s) && Date.now() - t0 < ms) { await sleep(80); s = await snap(pg); } return s; };
async function answer(pg, right) { await waitFor(pg, s => s.qOpen, 4000); await sleep(330);
  const q = await pg.evaluate(() => { const S = __G.state(); return { right: S.q.choices.findIndex(c => c.ok), n: S.q.choices.length }; });
  const n0 = (await snap(pg)).answered, key = 'Digit' + ((right ? q.right : (q.right + 1) % q.n) + 1); await pg.keyboard.press(key); await sleep(1100);
  /* a slow software-rendered frame can land on the card's 250 ms key guard: press once more only if the answer did not count */
  if ((await snap(pg)).answered === n0) { await pg.keyboard.press(key); await sleep(1100); } }
async function goOn(pg) { const s = await snap(pg); if (!(s.cardOpen && !s.qOpen)) return;
  /* a miss holds the Next button 2-4.5 s so the reason gets read: wait until it is really there, then press Enter */
  await pg.waitForFunction(() => { const b = document.getElementById('hb-next'); return b && !b.disabled; }, null, { timeout: 8000 }).catch(() => {});
  await sleep(150); await pg.keyboard.press('Enter'); await sleep(300); }
/* play the open huddle with a pattern like 'RWR'; returns the snapshot with the pick still open (if one opened) */
async function huddle(pg, pattern) { await waitFor(pg, s => s.cardOpen);
  for (const ch of pattern) { if (!(await snap(pg)).cardOpen) break; await answer(pg, ch === 'R'); if (ch === 'W') await goOn(pg); }
  await sleep(300); return snap(pg); }
async function takePick(pg) { if ((await snap(pg)).pickOpen) { await sleep(450); await pg.keyboard.press('Digit1'); await sleep(300); } return waitFor(pg, s => !s.cardOpen && !s.pickOpen); }

function make(URL) {
const A = {
  intents: { right: 'ArrowRight' },
  resetKeys: ['score', 'answered', 'correct', 'game', 'over'],
  async open(pg, set = 'mult') {
    await pg.goto(pg.qaUrl(`${URL}?set=${set}`), { waitUntil: 'load' });
    await pg.evaluate(() => localStorage.clear()); await pg.reload({ waitUntil: 'load' });
    await pg.waitForFunction(() => window.__G && document.getElementById('hb-nameinput'), null, { timeout: 15000 });
  },
  async start(pg) { await pg.fill('#hb-nameinput', 'Test H'); await pg.click('#hb-go');
    await pg.waitForFunction(() => __G.state().started && __G.card.isOpen(), null, { timeout: 8000 }).catch(() => {}); await sleep(300); },
  snapshot: snap,
  playable: s => s.started && !s.over,
  moved: (a, b) => b.x !== a.x,
  answeredRight: (before, after) => after.correct === before.correct + 1 && after.answered === before.answered + 1,
  async openQuestion(pg) { const before = await waitFor(pg, s => s.qOpen); await sleep(400);
    const right = await pg.evaluate(() => { const S = __G.state(); return S.q ? S.q.choices.findIndex(c => c.ok) : -1; });
    return { open: before.qOpen, right, before }; },
  async continueQuestion(pg) { await goOn(pg); if ((await snap(pg)).cardOpen) await huddle(pg, 'RR'); await takePick(pg); await waitFor(pg, s => s.live, 6000); },
  async dirty(pg) { await pg.evaluate(() => { const S = __G.state(); S.score += 1234; S.buds += 3; }); },
  async forceEnd(pg) { await pg.evaluate(() => __G.end()); await sleep(200); },
  async endShown(pg) { try { await pg.waitForFunction(() => !document.getElementById('hb-end').hidden, null, { timeout: 8000 }); return true; } catch (e) { return false; } },
  async restart(pg) { await sleep(2800); await pg.click('#hb-again'); await sleep(300); if (await pg.evaluate(() => !!document.getElementById('hb-nameinput') && !document.getElementById('hb-nameinput').closest('[hidden]'))) await A.start(pg); },

  scenarios: [
    { name: 'huddle: both right = pick 1 of 3 moves (kept), right with the spare = 1 of 2, 0 right = Cold Hands (2 shots) and no pick', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg);
      const a = await huddle(pg, 'RR'); r.check('RR: a pick with 3 moves', JSON.stringify([true, 3]), JSON.stringify([a.pickOpen, a.offer]));
      const b = await takePick(pg); r.check('the picked move is kept', 1, b.moves);
      await pg.evaluate(() => { __G.state().phase = 'half'; __G.open('half'); });
      const c = await huddle(pg, 'RWR'); r.check('RWR: a pick with 2 moves', JSON.stringify([true, 2]), JSON.stringify([c.pickOpen, c.offer])); await takePick(pg);
      await pg.evaluate(() => { __G.state().phase = 'half'; __G.open('half'); });
      const d = await huddle(pg, 'WW'); r.check('WW: no pick, Cold Hands on the next shots', JSON.stringify([false, true]), JSON.stringify([d.pickOpen, (d.cold || 0) > 0]));
      r.check('moves are still kept after a miss', 2, (await snap(pg)).moves);
      await pg.context().close();
    } },
    { name: 'zero right still plays: a real Space shot flies and the clock runs', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await huddle(pg, 'WW');
      const a = await waitFor(pg, s => s.live && s.owner === 'me', 6000);
      r.check('the game goes live with your ball', true, a.live && a.owner === 'me');
      await pg.keyboard.down(' '); await sleep(560); await pg.keyboard.up(' '); await sleep(120);
      const b = await snap(pg); r.check('the shot is in the air', true, b.ball);
      await sleep(1500); const c = await snap(pg); r.check('the game clock runs', true, c.clock < a.clock);
      await r.shot(pg, 'zero_right_shot');
      await pg.context().close();
    } },
    { name: 'doing nothing on offense loses the ball to the shot clock', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await huddle(pg, 'RR'); await takePick(pg);
      await waitFor(pg, s => s.live && s.owner === 'me', 6000);
      const e = await waitFor(pg, s => !s.live || s.owner !== 'me', 12000);
      r.check('the ball is lost within 12 s', true, !e.live || e.owner !== 'me');
      r.check('no points for doing nothing', 0, e.score);
      await pg.context().close();
    } },
    { name: 'a reload mid-game comes back in the same game with the same score', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await huddle(pg, 'RR'); await takePick(pg);
      await waitFor(pg, s => s.live, 6000); await pg.evaluate(() => { const S = __G.state(); S.score = 777; S.buds = 4; }); await sleep(1600);
      await pg.evaluate(() => { localStorage.setItem(Object.keys(localStorage).find(k => /^hoop_buds_v2/.test(k) && !/_t$/.test(k)), JSON.stringify(__G.state())); });
      await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction(() => window.__G && __G.state().started, null, { timeout: 8000 }); const b = await snap(pg);
      r.check('same game, same score, not over', JSON.stringify([0, 777, 4, false]), JSON.stringify([b.game, b.score, b.buds, b.over]));
      await pg.context().close();
    } },
  ],
};
A.scenarios.push(...require('./_common').scenarios(A));
return A;
}
module.exports = make('games/src/hoop_buds_remake/game.html');
module.exports.make = make;
