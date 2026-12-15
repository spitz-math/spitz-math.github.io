/* Tier 1 baseline: the same play-through for every game, driven by its adapter.
   start -> answer a question with a number key -> real keys move -> real input action ->
   game over -> end screen -> restart puts back what the first start had (adapter.resetKeys). Every step checks state through adapter.snapshot(),
   so a failure says exactly which promise broke ("hearts after restart: expected 5, got 1").
   Every capability ends up in the coverage table as pass, fail, unsupported (the adapter says the game has no such thing, and why)
   or unimplemented (nothing tests it yet). A missing adapter part is never a silent pass. */
const { sleep } = require('./harness');

const CAPS = ['start', 'question', 'movement', 'action', 'game over', 'end screen', 'restart resets'];

/* Poll a snapshot until ok(snapshot) is true or ms pass; returns the last snapshot. Avoids fixed waits that flake on slow runners. */
async function settle(A, pg, ok, ms = 3000) {
  const t0 = Date.now(); let s = await A.snapshot(pg);
  while (!ok(s) && Date.now() - t0 < ms) { await sleep(100); s = await A.snapshot(pg); }
  return s;
}

/* Is this capability tested? 'unsupported' needs a reason in adapter.unsupported; anything else missing is 'unimplemented'. */
function skip(r, A, cap, missing) {
  const why = (A.unsupported || {})[cap];
  if (why) r.cover(cap, 'unsupported', why); else r.cover(cap, 'unimplemented', 'adapter has no ' + missing);
}
const press = (pg, A, intent) => A.press ? A.press(pg, intent) : pg.keyboard.press(A.intents[intent] === ' ' ? 'Space' : A.intents[intent]);
/* A key no Spitz game listens to. Self-test (Mixel's "known-broken control" rule, 2026-12-06): before trusting
   "real keys moved the player" or "the action worked", do the same thing with this dead key, or with no input, from the same moment.
   If the check passes then too, it can't tell input from drift (coasting, auto-scroll, timers), so it proves nothing and is a fail. */
const DEAD_KEY = 'F9';   // no game uses F9 (checked 2026-12-06)
const holdDead = async (pg, ms) => { await pg.keyboard.down(DEAD_KEY); await sleep(ms); await pg.keyboard.up(DEAD_KEY); await sleep(60); };
const hold = async (pg, A, intent, ms) => { if (A.hold) return A.hold(pg, intent, ms);
  const k = A.intents[intent]; await pg.keyboard.down(k); await sleep(ms); await pg.keyboard.up(k); await sleep(60); };

async function tier1(run, A, viewport = 'chromebook') {
  await run.test(`baseline play-through (${viewport})`, async (r) => {
    const pg = await r.page(viewport);
    r.cap('start');
    await A.open(pg);
    if (PT()) { await sleep(800); await r.shot(pg, `${viewport}_0_title`); }   // playtests: the title screen before the run starts (some games open a card at once)
    await A.start(pg);
    const s0 = await A.snapshot(pg);
    r.check('run started and is playable', true, s0.started && A.playable(s0));
    await r.shot(pg, `${viewport}_1_start`);

    // a question, answered with the real number key. The answer is checked as soon as it counts (some games move on by themselves),
    // and again after the adapter's "continue" step for games that only count it then.
    if (A.openQuestion && A.answeredRight) {
      r.cap('question');
      const q = await A.openQuestion(pg);
      r.check('a question opens', true, !!q && q.open);
      if (q && q.open) {
        await r.shot(pg, `${viewport}_2_question`);
        if (A.answer) await A.answer(pg, q); else await pg.keyboard.press('Digit' + (q.right + 1));
        let after = await settle(A, pg, s => A.answeredRight(q.before, s), 1500);
        const early = !!A.answeredRight(q.before, after);
        if (A.continueQuestion) await A.continueQuestion(pg);
        if (!early) after = await settle(A, pg, s => A.answeredRight(q.before, s));
        r.check('right answer is accepted', true, !!A.answeredRight(q.before, after));
      }
    } else skip(r, A, 'question', 'openQuestion/answeredRight');

    // movement with real keys (games where the player moves)
    if (A.intents && A.intents.right && A.moved) {
      r.cap('movement');
      const c0 = await A.snapshot(pg);
      await holdDead(pg, A.selfTestMs || 450);   // adapters with short timed plays (BLITZ) shorten it
      r.check('self-test: holding a key that does nothing does not count as moving', false, !!A.moved(c0, await A.snapshot(pg)));
      const before = await A.snapshot(pg);
      await hold(pg, A, 'right', 450); if (A.intents.down) await hold(pg, A, 'down', 300);
      r.check('holding real arrow keys moves the player', true, !!A.moved(before, await A.snapshot(pg)));
    } else skip(r, A, 'movement', 'intents.right/moved');

    // the main action with real input: a key by default, or the adapter's own (a mouse drag, a click)
    if ((A.act || (A.intents && A.intents.action)) && A.acted) {
      r.cap('action');
      const within = A.actWithinMs || 3000;   // games where the action can also happen by itself (Shift Racer auto-shifts) give a short window
      if (A.actScene) await A.actScene(pg);
      const n0 = await A.snapshot(pg);
      await pg.keyboard.press(DEAD_KEY);
      const n1 = await settle(A, pg, s => A.acted(n0, s), Math.min(within, A.selfTestMs ? 2 * A.selfTestMs : 800));   // kept short so a timed play doesn't run out before the real check
      r.check('self-test: pressing a key that does nothing does not count as the main action', false, !!A.acted(n0, n1));
      if (A.actScene) await A.actScene(pg);
      const a0 = await A.snapshot(pg);
      if (A.act) await A.act(pg); else await press(pg, A, 'action');
      const a1 = await settle(A, pg, s => A.acted(a0, s), within);
      r.check('the main action works (' + (A.actName || (A.intents.action === ' ' ? 'Space' : A.intents.action)) + ')', true, !!A.acted(a0, a1));
      if (PT() && viewport === 'chromebook') {   // playtests only: a motion strip of the action playing out (CI stays fast)
        if (A.act) await A.act(pg); else await press(pg, A, 'action');
        await r.strip(pg, `${viewport}_5_motion`);
      }
    } else skip(r, A, 'action', 'act/intents.action/acted');

    // make the run "dirty" (coins, score, upgrades) so the restart check proves something
    if (A.dirty) { await A.dirty(pg); const d = await A.snapshot(pg); r.note('state before game over: ' + JSON.stringify(d)); }

    // game over and the end screen
    r.cap('game over');
    await A.forceEnd(pg);
    const end = await A.snapshot(pg);
    r.check('run ends (game over)', true, !!end.over);
    r.cap('end screen');
    r.check('end screen shows', true, await A.endShown(pg)); await sleep(1500);
    await r.shot(pg, `${viewport}_3_end`);

    // restart resets: with no dirty() step or no resetKeys the check would prove nothing, so it fails instead of passing
    r.cap('restart resets');
    await A.restart(pg);
    const fresh = await A.snapshot(pg);
    r.check('adapter lists values that Play again must reset', true, Array.isArray(A.resetKeys) && A.resetKeys.length > 0);
    r.check('adapter changes the run before game over (dirty), so the reset proves something', true, typeof A.dirty === 'function');
    for (const k of A.resetKeys || []) r.check(`after restart, ${k} is reset`, s0[k], fresh[k]);
    r.check('after restart the run is playable again', true, !fresh.over && A.playable(fresh));
    await r.shot(pg, `${viewport}_4_restart`);
    await pg.context().close();
  });
  if (PT() && viewport === 'chromebook') await fps6x(run, A);
}

/* u:fps-6x-cpu (playtests only): frame rate of real play at 6x CPU slowdown. It counts frames the page itself draws
   (requestAnimationFrame) for 4 s after the run starts, after a 1.5 s warm-up. FPS_MIN is the playable floor. */
const FPS_CPU = 6, FPS_MIN = 20;
const PT = () => process.env.QA_PLAYTEST === '1';   // read when played: run.js sets it after this file loads
async function fps6x(run, A) {
  await run.test(`frame rate at ${FPS_CPU}x CPU slowdown`, async (r) => {
    const pg = await r.page('chromebook', FPS_CPU);
    r.cap('fps');
    await A.open(pg); await A.start(pg); await sleep(1500);
    const s0 = await A.snapshot(pg);
    const fps = await pg.evaluate(ms => new Promise(done => { let n = 0; const t0 = performance.now();
      const tick = t => { n++; if (t - t0 < ms) requestAnimationFrame(tick); else done(Math.round(n * 10000 / (t - t0)) / 10); };
      requestAnimationFrame(tick); }), 4000);
    const s1 = await A.snapshot(pg);
    // the frames only count if the game was really running the whole time (not a title screen, pause or game over)
    r.check('the run was playable while frames were counted', true, !!(A.playable(s0) && A.playable(s1)));
    r.note(`${fps} fps at ${FPS_CPU}x CPU (floor ${FPS_MIN}): browser frames while the game ran; a heavy game loop lowers it`);
    r.check(`frame rate at ${FPS_CPU}x CPU is playable: ${fps} fps`, Object.assign(v => v >= FPS_MIN, { label: `at least ${FPS_MIN} fps` }), fps);
    await pg.context().close();
  }, { retry: 0, id: 'u:fps-6x-cpu' });
}

module.exports = { tier1, CAPS };
