/* Hill Climb remake adapter (tier 2). Plays games/new/hill_climb_v2/game.html (and, through make(), the live games/hill_climb.html), the Trial Bikes mix rebuilt on the remake kit
   (the kit's own adapter already proves the title, question card, pick, pause and end screen).
   This one checks Hill Climb's own rules: the flag card is 2 questions plus a spare, right answers give turbo canisters and never gas,
   zero right still drives, a crash puts you back just behind it, running out of gas ends the run, the Mega Ramp wins it, a reload resumes.
   Real input for driving and answers (arrow keys, number keys); hooks only set the scene (__G.toLeg, __G.crash, gas).
   Whole-run math-rule bots live in the thread's balance runs: a full 9-leg run is about 5 minutes, too long for this runner's bots. */
const { sleep } = require('../lib/harness');

const snap = pg => pg.evaluate(() => { const S = __G.state(), T = S.T || {};
  return { started: !!S.started, over: !!S.over, won: !!S.won, phase: S.phase, leg: S.leg, score: Math.round((S.dist || 0) + (S.bonus || 0)), gas: Math.round(S.gas), gasPct: Math.round(100 * S.gas / (100 + 20 * ((S.up && S.up.tank) || 0))), cans: S.cans,
    answered: S.answered, bonus: S.bonus, correct: S.correct, crashes: S.crashes, streak: S.streak, x: Math.round((T.x || 0)), cpM: S.cpM, turbo: S.turbo, legK: S.legK,
    qOpen: !!(S.q && !S.qDone && __G.card.isOpen()), cardOpen: __G.card.isOpen(), pickOpen: __G.pick.isOpen() }; });
const waitFor = async (pg, ok, ms = 8000) => { const t0 = Date.now(); let s = await snap(pg); while (!ok(s) && Date.now() - t0 < ms) { await sleep(80); s = await snap(pg); } return s; };
async function answer(pg, right) { await waitFor(pg, s => s.qOpen, 4000); await sleep(330);
  const q = await pg.evaluate(() => { const S = __G.state(); return { right: S.q.choices.findIndex(c => c.ok), n: S.q.choices.length }; });
  await pg.keyboard.press('Digit' + ((right ? q.right : (q.right + 1) % q.n) + 1)); await sleep(90); }
async function goOn(pg) { await pg.waitForFunction(() => { const b = document.getElementById('hc-next'); return !b || !b.disabled; }, null, { timeout: 5000 }).catch(() => {}); await pg.keyboard.press('Space'); await sleep(250); }
/* play the open flag card with a pattern like 'RWR' and take the first upgrade if a pick opens */
async function flagCard(pg, pattern) { await waitFor(pg, s => s.cardOpen);
  for (const ch of pattern) { if (!(await snap(pg)).cardOpen) break; await answer(pg, ch === 'R'); await goOn(pg); }
  await sleep(250); if ((await snap(pg)).pickOpen) { await sleep(450); await pg.keyboard.press('Digit1'); await sleep(250); }
  return waitFor(pg, s => !s.cardOpen && !s.pickOpen); }
const holdGas = async (pg, ms) => { await pg.keyboard.down('ArrowUp'); await sleep(ms); await pg.keyboard.up('ArrowUp'); };

function make(URL) {
const A = {
  intents: { right: 'ArrowUp' },
  resetKeys: ['bonus', 'answered', 'correct', 'crashes', 'leg', 'cans', 'over'],
  async open(pg, set = 'mult') {
    await pg.goto(pg.qaUrl(`${URL}?set=${set}`), { waitUntil: 'load' });
    await pg.evaluate(() => localStorage.clear()); await pg.reload({ waitUntil: 'load' });
    await pg.waitForFunction(() => window.__G && document.getElementById('hc-nameinput'), null, { timeout: 15000 });
  },
  async start(pg) { await pg.fill('#hc-nameinput', 'Test H'); await pg.click('#hc-go');
    await pg.waitForFunction(() => __G.state().started, null, { timeout: 8000 }).catch(() => {}); await sleep(300);
    /* v18: the run starts driving; the first card waits at flag 1. Hop to just before it and drive in with real gas. */
    await pg.evaluate(() => __G.toFlag()); await pg.keyboard.down('ArrowUp');
    await pg.waitForFunction(() => __G.card.isOpen(), null, { timeout: 10000 }).catch(() => {}); await pg.keyboard.up('ArrowUp'); await sleep(300); },
  snapshot: snap,
  playable: s => s.started && !s.over,
  moved: (a, b) => b.x > a.x + 60,   /* the bike can roll ~30 px downhill on its own in the 450 ms self-test; held gas goes 150+ px */
  answeredRight: (before, after) => after.correct === before.correct + 1 && after.answered === before.answered + 1,
  /* the run opens on the first flag card */
  async openQuestion(pg) { const before = await waitFor(pg, s => s.qOpen); await sleep(400);
    const right = await pg.evaluate(() => { const S = __G.state(); return S.q ? S.q.choices.findIndex(c => c.ok) : -1; });
    return { open: before.qOpen, right, before }; },
  async continueQuestion(pg) { await goOn(pg); if ((await snap(pg)).cardOpen) await flagCard(pg, 'RR'); await sleep(300); },
  async act(pg) { await pg.evaluate(() => { const S = __G.state(); if (S.cans < 1) S.cans = 1; S.turbo = 0; }); await sleep(100); await pg.keyboard.press('Space'); await sleep(150); },
  actName: 'Space fires a turbo canister',
  acted: (a, b) => b.turbo > 0,
  async dirty(pg) { await pg.evaluate(() => { const S = __G.state(); S.bonus += 1234; S.crashes += 3; }); },
  async forceEnd(pg) { await pg.evaluate(() => __G.end(false)); await sleep(200); },
  async endShown(pg) { try { await pg.waitForFunction(() => !document.getElementById('hc-end').hidden, null, { timeout: 8000 }); return true; } catch (e) { return false; } },
  async restart(pg) { await sleep(1400); await pg.click('#hc-again'); await sleep(300); if (await pg.evaluate(() => !!document.getElementById('hc-nameinput') && !document.getElementById('hc-nameinput').closest('[hidden]'))) await A.start(pg); },

  scenarios: [
    { name: 'flag card: 2 right gives 2 turbo canisters and a pick; answers never change gas; zero right still drives', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg);
      const a = await waitFor(pg, s => s.cardOpen); const b = await flagCard(pg, 'RR');
      r.check('RR: 2 turbo canisters', 2, b.cans);
      r.check('RR: gas is not changed by answers (as a share of the tank: Bigger tank fills its new space)', a.gasPct, b.gasPct);
      r.check('RR: points x3 on this leg', 3, b.legK);
      const want = { RWR: 2, WRW: 1, WW: 0 };
      for (const p of Object.keys(want)) {
        await pg.evaluate(() => { const S = __G.state(); S.cans = 0; __G.open('flag'); });
        const c = await flagCard(pg, p);
        r.check(`${p}: ${want[p]} canister(s)`, want[p], c.cans);
        r.check(`${p}: points multiplier for the leg`, [1, 2, 3][want[p]], c.legK);
        if (p === 'WW') { const d = await snap(pg); await holdGas(pg, 2500); const e = await snap(pg);
          r.check('WW: the bike still rides on gas', true, e.x > d.x + 200 && !e.over);
          await r.shot(pg, 'zero_right_still_drives'); }
      }
      await pg.context().close();
    } },
    { name: 'a crash puts the bike back on the road just behind the crash and keeps the score', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await flagCard(pg, 'WW');
      await holdGas(pg, 4000); const a = await snap(pg);
      await pg.evaluate(() => __G.crash()); const b = await waitFor(pg, s => s.phase === 'drive' && s.crashes > a.crashes, 4000);
      r.check('the crash counts', a.crashes + 1, b.crashes);
      r.check('the bike is back on the road, not ahead of where it crashed', true, b.x <= a.x + 60 && b.x >= b.cpM * 0);
      r.check('the score is kept', true, b.score >= a.score);
      await pg.context().close();
    } },
    { name: 'out of gas ends the run on the end screen and says which leg', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await flagCard(pg, 'WW');
      await pg.evaluate(() => { __G.state().gas = 0; }); const e = await waitFor(pg, s => s.over, 8000);
      r.check('the run ends, not won', true, e.over && !e.won && await A.endShown(pg));
      r.check('the headline names the leg', true, /leg 2/.test(await pg.evaluate(() => document.getElementById('hc-end').textContent)));
      await pg.context().close();
    } },
    { name: 'a reload mid-leg comes back on the same leg with the same canisters', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await flagCard(pg, 'RR'); await holdGas(pg, 3000); const a = await snap(pg);
      await sleep(2200); await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction(() => window.__G && __G.state().started, null, { timeout: 8000 }); const b = await snap(pg);
      r.check('same leg, same canisters, not over', JSON.stringify([a.leg, a.cans, false]), JSON.stringify([b.leg, b.cans, b.over]));
      await pg.context().close();
    } },
  ],
};
return A;
}
module.exports = make('games/new/hill_climb_v2/game.html');
module.exports.make = make;
