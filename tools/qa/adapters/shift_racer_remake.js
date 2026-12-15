/* Shift Racer remake adapter (tier 2). Plays games/new/shift_racer/src/game.html, the remake built on the remake kit
   (the kit's own adapter already proves the title, HUD, question card, pick, pause and end screen).
   This one checks Shift Racer's own rules: the car drives itself, pit answers unlock gears and never cost time, the checkpoint clock ends the run,
   a crash costs speed, the finale can be won, and the math rule holds over whole runs.
   Real input throughout: arrow keys change lanes, Space shifts, number keys answer. Hooks only set the scene (__G.jump, __G.set, __G.end). */
const { sleep } = require('../lib/harness');
const { mathRule } = require('./_mathrule');

/* make(URL): the same checks for the source page and for the live page games/shift_racer.html (adapters/shift_racer.js) */
function make(URL) {
const snap = pg => pg.evaluate(() => { const S = __G.state(), r = S.r || {};
  return { started: !!S.started, over: !!S.over, won: !!S.won, phase: S.phase, score: S.score, n: S.n, left: S.left, answered: S.answered, correct: S.correct, crashes: S.crashes, flags: S.flags,
    lane: r.lane, gear: r.gear, maxGear: r.maxGear, pd: Math.round(r.pd || 0), v: Math.round(__G.car().v), x: Math.round(__G.car().x), boost: S.boost, shield: S.shield,
    qOpen: !!(S.q && !S.qDone && __G.card.isOpen()), cardOpen: __G.card.isOpen(), pickOpen: __G.pick.isOpen() }; });
const waitFor = async (pg, ok, ms = 8000) => { const t0 = Date.now(); let s = await snap(pg); while (!ok(s) && Date.now() - t0 < ms) { await sleep(80); s = await snap(pg); } return s; };
/* answer the open question with the real number key: the right one, or a wrong one */
async function answer(pg, right) { await sleep(330);
  const q = await pg.evaluate(() => { const S = __G.state(); return { right: S.q.choices.findIndex(c => c.ok), n: S.q.choices.length }; });
  await pg.keyboard.press('Digit' + ((right ? q.right : (q.right + 1) % q.n) + 1)); await sleep(90); }
async function goOn(pg) { await pg.waitForFunction(() => !document.getElementById('sr-next').disabled, null, { timeout: 5000 }).catch(() => {}); await pg.keyboard.press('Space'); await sleep(250); }
/* play the open pit card with a pattern like 'RWR', take any tune-up, and wait for the start lights */
async function pit(pg, pattern) { await waitFor(pg, s => s.cardOpen);
  for (const ch of pattern) { if (!(await snap(pg)).cardOpen) break; await answer(pg, ch === 'R'); await goOn(pg); }
  await sleep(200); if ((await snap(pg)).pickOpen) { await sleep(450); await pg.keyboard.press('Digit1'); await sleep(200); }
  return waitFor(pg, s => s.phase === 'lights' || s.phase === 'drive'); }
const toDrive = pg => waitFor(pg, s => s.phase === 'drive', 6000);
/* one short step of driving with real keys: the game's own road reader says which key a careful player would press */
async function drive(pg) { const k = await pg.evaluate(() => __G.hint('pro')); if (k) await pg.keyboard.press(k); await sleep(60); }

const A = {
  intents: { right: 'ArrowRight', left: 'ArrowLeft' },
  resetKeys: ['score', 'n', 'answered', 'correct', 'crashes', 'flags', 'over'],

  async open(pg, set = 'mult', extra = '') {
    await pg.goto(pg.qaUrl(`${URL}?set=${set}${extra}`), { waitUntil: 'load' });
    await pg.evaluate(() => localStorage.clear()); await pg.reload({ waitUntil: 'load' });
    await pg.waitForFunction(() => window.__G && document.getElementById('sr-nameinput'), null, { timeout: 15000 });
  },
  async start(pg) { await pg.fill('#sr-nameinput', 'Test S'); await pg.click('#sr-go');
    await pg.waitForFunction(() => __G.state().started, null, { timeout: 8000 }).catch(() => {}); await sleep(300); },
  snapshot: snap,
  playable: s => s.started && !s.over,
  moved: (a, b) => a.lane !== b.lane,
  answeredRight: (before, after) => after.correct === before.correct + 1 && after.answered === before.answered + 1,
  /* the run opens on the starting grid card */
  async openQuestion(pg) { await waitFor(pg, s => s.qOpen); await sleep(400); const before = await snap(pg);   /* the card ignores keys for its first quarter second */
    const right = await pg.evaluate(() => { const S = __G.state(); return S.q ? S.q.choices.findIndex(c => c.ok) : -1; });
    return { open: before.qOpen, right, before }; },
  async continueQuestion(pg) { await goOn(pg); if ((await snap(pg)).cardOpen) await pit(pg, 'RR'); await toDrive(pg); await pg.evaluate(() => { __G.traffic().length = 0; __G.state().r.lane = 1; }); await sleep(300); },
  /* The car shifts up by itself after a second on the limiter, so "Space shifted" only counts inside a short window that starts
     mid-rev (rpm 0.5-0.85), where no auto-shift can land. The dead-key self-test in lib/tier1.js uses the same scene and window. */
  async actScene(pg) { await pg.waitForFunction(() => { const r = __G.state().r; return r.rpm > 0.5 && r.rpm < 0.85 && r.gear < r.maxGear; }, null, { timeout: 5000, polling: 16 }).catch(() => {}); },
  actWithinMs: 250,
  async act(pg) { await pg.keyboard.press('Space'); },
  actName: 'Space shifts up a gear',
  acted: (a, b) => b.gear > a.gear,
  async dirty(pg) { await pg.evaluate(() => { const S = __G.state(); S.score += 1234; S.crashes += 3; S.flags += 1; }); },
  async forceEnd(pg) { await pg.evaluate(() => __G.end()); await sleep(200); },
  async endShown(pg) { try { await pg.waitForFunction(() => !document.getElementById('sr-end').hidden, null, { timeout: 8000 }); return true; } catch (e) { return false; } },
  async restart(pg) { await sleep(1400); await pg.click('#sr-again'); await sleep(300); await A.start(pg); },

  scenarios: [
    { name: 'pit card: right answers unlock gears, wrong answers never take time or stop the car', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg);
      const want = { RR: 5, RWR: 5, WRW: 4, WW: 3 };
      for (const p of Object.keys(want)) {
        await pg.evaluate(() => { __G.card.close(); __G.state().card = null; __G.state().left = 40; __G.jump(1, 'pit'); __G.set('pitT', 0); });
        const before = await waitFor(pg, s => s.cardOpen); const after = await pit(pg, p);
        r.check(`${p}: top gear for the next stretch`, want[p], after.maxGear);
        r.check(`${p}: the clock did not lose time on the card`, true, after.left >= 39.9);
        if (p === 'WW') { const d = await toDrive(pg); await sleep(2500); const s = await snap(pg);
          r.check('WW: the car still drives by itself (it has moved up the road)', true, s.pd > d.pd + 150 && s.v > 60);
          r.check('WW: the clock is running again', true, s.left < d.left - 1.5);
          await r.shot(pg, 'zero_right_still_drives'); }
      }
      await pg.context().close();
    } },
    { name: 'driving: Space shifts, 4th and 5th stay locked without right answers, keys change lanes', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await pit(pg, 'WW'); await toDrive(pg);
      await pg.evaluate(() => { __G.cfg.own = 0; __G.cfg.plan[0].gap = 99999; __G.traffic().length = 0; });
      const t0 = Date.now(); while (Date.now() - t0 < 7000) { if (await pg.evaluate(() => { const x = __G.state().r; return x.gear < x.maxGear && x.rpm > 0.75; })) await pg.keyboard.press('Space'); await sleep(60); }
      let s = await snap(pg); r.check('with 0 right the car reaches 3rd gear and no higher', 3, s.gear);
      await pg.keyboard.press('Space'); await sleep(100); r.check('Space in a locked top gear does not shift', 3, (await snap(pg)).gear);
      const a = await snap(pg); await pg.keyboard.press('ArrowRight'); await sleep(250); const b = await snap(pg);
      r.check('Right changes one lane', a.lane + 1, b.lane);
      await pg.keyboard.press('KeyA'); await sleep(250); r.check('A changes one lane back', a.lane, (await snap(pg)).lane);
      await pg.context().close();
    } },
    { name: 'a crash costs speed and never time; a bumper shield blocks one', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await pit(pg, 'RR'); await toDrive(pg);
      await pg.evaluate(() => { __G.cfg.own = 0; __G.cfg.plan[0].gap = 99999; __G.traffic().length = 0; __G.patches().length = 0; }); await sleep(2500);
      /* a perfect pit launches on nitro (or keeps a launch for the first shift, or a full boost bar fires it), and nitro smashes
         traffic instead of crashing (v32); a ramp jump makes the car pass through. Clear all of them (flaky ~1 in 8, 2026-12-14) */
      await pg.evaluate(() => { const S = __G.state(); S.r.nitro = 0; S.launch = 0; S.boost = 0; });
      const put = (nitro) => pg.evaluate((nitro) => { const S = __G.state(); if (!nitro) { S.r.nitro = 0; S.launch = 0; S.boost = 0; } __G.patches().length = 0; __G.traffic().push({ d: S.r.pd + 150, lane: S.r.lane, x: __G.car().x, col: '#7C86A8', truck: 0, len: 74, v0: 40, v: 40, out: 0, rot: 0, pass: 0, hit: 0, th: 0 }); }, nitro);
      /* the car is put in the lane the player is in; if the player drifts a lane before reaching it (it happened ~1 in 15), put another, up to 3 */
      const a = await snap(pg), t0 = Date.now(); for (let t = 0; t < 3; t++) { await put(); if ((await waitFor(pg, s => s.crashes > a.crashes, 2500)).crashes > a.crashes) break; r.note('the test car was missed, putting another'); }
      await sleep(350); const b = await snap(pg);
      r.check('driving into a car is a crash', a.crashes + 1, b.crashes);
      r.check('the crash drops the speed', true, b.v < a.v * 0.5);
      r.check('the crash takes no time off the clock beyond the seconds that passed', true, a.left - b.left < (Date.now() - t0) / 1000 + 0.5);
      await sleep(2600); await pg.evaluate(() => { __G.state().shield = 1; }); const c = await snap(pg); await put();
      /* wait for the hit itself, not a fixed 1.5 s: after the crash the car is slow and can take longer to reach the car 150 ahead (flaky ~1 in 3) */
      const d = await waitFor(pg, s => s.shield === 0 || s.crashes > c.crashes, 6000); await sleep(150);
      r.check('with a shield the next hit is not a crash and the shield is used up', JSON.stringify([c.crashes, 0]), JSON.stringify([d.crashes, d.shield]));
      await sleep(1200); await pg.evaluate(() => { __G.state().r.nitro = 3; __G.state().r.nitT = 3; }); const e = await snap(pg);
      /* count only this hit's smash (an earlier one in the run once made it read 2 in CI, 2026-12-14) */
      const sm0 = await pg.evaluate(() => __G.state().smashes || 0), smN = () => pg.evaluate(() => __G.state().smashes || 0);
      for (let t = 0; t < 3; t++) { if (t) { r.note('the nitro test car was missed, putting another'); await pg.evaluate(() => { __G.state().r.nitro = 3; __G.state().r.nitT = 3; }); }
        await put(true); const t1 = Date.now(); while (await smN() === sm0 && Date.now() - t1 < 2000) await sleep(80); if (await smN() > sm0) break; }
      await sleep(300); const f = await snap(pg);
      const sm = await pg.evaluate(() => __G.state().smashes || 0) - sm0;
      r.check('on nitro, hitting a car smashes it out of the way: no crash, a smash, the car keeps its speed', JSON.stringify([e.crashes, 1, true]), JSON.stringify([f.crashes, sm, f.v > e.v * 0.7]));
      await pg.context().close();
    } },
    { name: 'the checkpoint clock: a flag adds time, and the run ends when the clock hits 0', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await pit(pg, 'RR'); await toDrive(pg);
      await pg.evaluate(() => { const S = __G.state(); __G.traffic().length = 0; S.left = 20; S.r.pd = S.r.L - 300; });
      const s = await waitFor(pg, x => x.n === 1, 6000);
      r.check('crossing the flag moves on to stretch 2 and adds time', true, s.n === 1 && s.left > 40);
      r.check('a pit card opens at the flag', true, (await waitFor(pg, x => x.cardOpen, 4000)).cardOpen);
      await pit(pg, 'WW'); await toDrive(pg); await pg.evaluate(() => { __G.state().left = 0.6; });
      const e = await waitFor(pg, x => x.over, 4000);
      r.check('the clock at 0 ends the run on the end screen', true, e.over && !e.won && await A.endShown(pg));
      r.check('the headline says where the run ended', true, /stretch 2 of 8/.test(await pg.evaluate(() => document.getElementById('sr-end').textContent)));
      await r.shot(pg, 'out_of_time');
      await pg.context().close();
    } },
    { name: 'the finale: crossing the state line wins the run', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await pit(pg, 'RR'); await toDrive(pg);
      await pg.evaluate(() => { const S = __G.state(); S.left = 30; __G.jump(7, 'end'); __G.traffic().length = 0; __G.cfg.plan[7].gap = 99999; __G.cfg.own = 0; });
      const a = await snap(pg); const e = await waitFor(pg, x => x.over, 12000);
      r.check('the run ends as a win', true, e.over && e.won);
      r.check('the win pays the state line bonus', true, e.score >= a.score + 5000);
      r.check('the end screen shows', true, await A.endShown(pg));
      await r.shot(pg, 'win');
      await pg.context().close();
    } },
    { name: 'a reload mid-stretch comes back at the same spot with the same clock', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await pit(pg, 'RR'); await toDrive(pg);
      await pg.evaluate(() => { __G.cfg.own = 0; __G.traffic().length = 0; }); await sleep(4500); const a = await snap(pg);
      await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction(() => window.__G && __G.state().started, null, { timeout: 8000 }); const b = await snap(pg);
      r.check('still driving the same stretch', JSON.stringify(['drive', 0, 5]), JSON.stringify([b.phase, b.n, b.maxGear]));
      r.check('no farther back than the last save (2 s) and not ahead', true, b.pd <= a.pd + 200 && b.pd > a.pd - 1200);
      r.check('the clock did not go back up', true, b.left <= a.left + 2.2);
      await pg.context().close();
    } },
    { name: 'pictures are made while the pit card is up, not while driving (v34: no stutter to repaint a car or a tree)', async run(r) {
      const pg = await r.page('chromebook');
      /* a repaint reads the picture's pixels back: count those, split by whether the car is driving */
      await pg.addInitScript(() => { const M = window.__qaPix = { drive: 0, other: 0 }; const P = CanvasRenderingContext2D.prototype, g = P.getImageData;
        P.getImageData = function () { let d = false; try { d = __G.state().phase === 'drive' && !__G.card.isOpen(); } catch (e) {} if (d) M.drive++; else M.other++; return g.apply(this, arguments); }; });
      await A.open(pg); await A.start(pg); await waitFor(pg, s => s.cardOpen);
      /* a student reads the card for a few seconds: the game uses that time */
      const t0 = Date.now(); let w = await pg.evaluate(() => __G.warm()); while (w.left > 0 && Date.now() - t0 < 25000) { await sleep(200); w = await pg.evaluate(() => __G.warm()); }
      r.note(`while the starting grid card was up: ${w.made} pictures made in ${((Date.now() - t0) / 1000).toFixed(1)} s (${w.cars} cars, ${w.props} roadside), sound effects ready: ${w.sound}`);
      r.check('every picture for this stretch is ready while the card is still up', 0, w.left);
      r.check('pictures were really made on the card (not a no-op)', true, w.made >= 20);
      await pit(pg, 'RR'); await toDrive(pg); const before = await pg.evaluate(() => __qaPix.drive), d0 = await snap(pg);
      for (let i = 0; i < 90; i++) await drive(pg);   /* about 8 s of real driving through traffic and scenery */
      const s = await snap(pg), after = await pg.evaluate(() => __qaPix.drive);
      r.check('the car really drove (it moved up the road)', true, s.pd > d0.pd + 400);
      r.check('no picture was repainted while driving', 0, after - before);
      await pg.context().close();
    } },
    ...mathRule({
      open: pg => A.open(pg, 'mult', '&short=0.4'),   /* 0.22 -> 0.4 in v32: nitro and car stats made the fastest bot cross a 0.22-length stretch in 2.2 s (0.3 still flaky); full-length stretches take 20 s+ */
      start: pg => A.start(pg),
      peek: pg => pg.evaluate(() => { const S = __G.state(), up = __G.card.isOpen(), q = S.q;
        return { over: !!S.over, score: S.score, t: Math.round((S.pt || 0) * 10) / 10, correct: S.correct,
          card: { open: up, done: !!S.qDone, right: q ? q.choices.findIndex(c => c.ok) : -1, n: q ? q.choices.length : 4, id: (S.answered - (S.qDone ? 1 : 0)) + '|' + (q ? q.prompt : '') },
          pick: __G.pick.isOpen() ? 0 : false }; }),
      drive,
      moments: { min: 8, max: 8, gap: 3 },
      cap: 360, idleSecs: 30,   /* 200 -> 260 in v32: longer stretches at short=0.4; 260 -> 360 2026-12-09: the always-wrong bot needs ~223 s and failed on a busy runner */
    }),
  ],
};
return A;
}
module.exports = make('games/new/shift_racer/src/game.html');
module.exports.make = make;
