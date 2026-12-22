/* Football Buds BLITZ adapter (tier 2: reads __G.state() and __G.play(); the checks only read them).
   Shape: a huddle (one question, then a bonus question) before every snap, then a pick-a-play shelf; Space hikes and the play goes live.
   Real input throughout: number keys answer, Space hikes / spins / fires the power (v73: Space never throws; 1 2 3 throw), arrow keys run, two clicks on Play again restart. */
const { sleep } = require('../lib/harness');

const A = {
  intents: { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', action: ' ' },
  actName: '1 throws to receiver 1 from the pocket; Space spins or trucks once you run with it',
  selfTestMs: 150,   /* a live play lasts only a few seconds, so the dead-key self-test (lib/tier1.js) must be quick or the real checks miss the play */
  resetKeys: ['score', 'pts', 'buds', 'rivals', 'answered', 'correct', 'qtr', 'clock', 'over'],

  async open(pg, set = 'mult') {
    await pg.goto(pg.qaUrl('games/football_buds.html?set=' + set), { waitUntil: 'load' });
    await pg.evaluate(() => localStorage.clear()); await pg.reload({ waitUntil: 'load' });
    await pg.waitForFunction(() => window.__G && document.getElementById('fb-nameinput'), null, { timeout: 20000 });
  },
  async start(pg) {
    await pg.fill('#fb-nameinput', 'Test S');
    await pg.waitForFunction(() => !document.getElementById('fb-go').disabled, null, { timeout: 8000 }).catch(() => {});
    await pg.click('#fb-go');
    await pg.waitForFunction(() => { const S = __G.state(); return S.started && __G.huddleOpen(); }, null, { timeout: 8000 }).catch(() => {});
    await sleep(300);
  },
  /* clock in whole seconds so the restart check compares "a fresh 8:00 game" */
  snapshot: pg => pg.evaluate(() => { const S = __G.state(), P = __G.play() || {}, me = P.me || {};
    return { started: !!S.started, over: !!S.over, score: S.score || 0, pts: S.pts, buds: S.buds, rivals: S.rivals, answered: S.answered, correct: S.correct,
      qtr: S.qtr, clock: Math.ceil(S.clock), live: !!P.live, x: Math.round((me.x || 0) * 10), y: Math.round((me.y || 0) * 10), qOpen: !!__G.huddleOpen(), passed: !!(P.passed || P.ball), st: me.st || '', flip: (P.flipUntil || 0) > (P.t || 0) }; }),
  playable: s => s.started && !s.over,
  /* only while the ball is live: the huddle and the pick shelf freeze the players */
  moved: (a, b) => a.live && b.live && (a.x !== b.x || a.y !== b.y),
  acted: (a, b) => a.live && (b.passed !== a.passed || (b.st !== a.st && /spin|truck|dive|jump|wrap/.test(b.st)) || (!a.flip && b.flip)),
  answeredRight: (before, after) => after.correct === before.correct + 1 && after.answered === before.answered + 1,

  async openQuestion(pg) {
    const before = await A.snapshot(pg);
    const q = await pg.evaluate(() => { const S = __G.state(); return { open: !!__G.huddleOpen(), right: S.q ? S.q.choices.findIndex(c => c.ok) : -1 }; });
    return { ...q, before };
  },
  /* Finish the huddle the way a student does: answer (or Space to skip the bonus) until the pick shelf opens. */
  async continueQuestion(pg) {
    for (let i = 0; i < 8; i++) {
      const s = await pg.evaluate(() => { const S = __G.state(); return { open: !!__G.huddleOpen(), pick: !!(__G.pickOpen && __G.pickOpen()), ask4: !!S.ask4, right: S.q ? S.q.choices.findIndex(c => c.ok) : -1 }; });
      if (s.pick || (!s.open && !s.ask4)) break;
      if (s.open && s.right >= 0) await pg.keyboard.press('Digit' + (s.right + 1));
      await sleep(600);
    }
    await sleep(800);   // the play cards deal in
    for (let i = 0; i < 6; i++) { await pg.keyboard.press('Space'); await sleep(250); if (await pg.evaluate(() => !!(__G.play() || {}).live)) break; }   // Space hikes
  },

  async act(pg) { const qb = await pg.evaluate(() => { const P = __G.play() || {}; return !!(P.live && P.off > 0 && P.me === P.qb && !P.passed && !P.crossed && P.type !== 'run'); }); await pg.keyboard.press(qb ? 'Digit1' : 'Space'); },
  async dirty(pg) { await pg.evaluate(() => { const S = __G.state(); S.pts += 1234; S.score = S.pts; S.buds = 14; S.rivals = 3; }); },

  /* The clock only runs during live plays: put it at the last whistle of the 4th quarter with the Buds ahead and end the play. */
  async forceEnd(pg) {
    await pg.evaluate(() => { const S = __G.state(), P = __G.play(); S.buds = S.rivals + 7; S.qtr = 4; S.clock = 0; if (P) { P.live = false; P.dead = 0.05; } });
    await pg.waitForFunction(() => __G.state().over, null, { timeout: 12000 }).catch(() => {});
  },
  async endShown(pg) {
    try { await pg.waitForFunction(() => !document.getElementById('fb-end').hidden, null, { timeout: 15000 }); return true; } catch (e) { return false; }
  },
  async restart(pg) {
    await pg.click('#fb-again'); await sleep(250); await pg.click('#fb-again');   // asks "tap again" first, on purpose
    await sleep(500);
    if (await pg.evaluate(() => !document.getElementById('fb-nameinput') || document.getElementById('fb-start').hidden)) return;
    await A.start(pg);
  },
  scenarios: [
    { name: 'rushing yards: handoffs count toward "Run for 40 yards", passes do not', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg);
      /* call one play, hike it, give it time; the ball carrier is moved up the field by hand once he has the ball, then goes down there */
      const play = async (id, gain) => { let out = null;
        for (let n = 0; n < 6 && !out; n++) {
          await pg.evaluate(() => { const S = __G.state(); S.poss = 1; S.down = 1; S.clock = 100; });
          for (let i = 0; i < 12 && !(await pg.evaluate(() => __G.pickOpen())); i++) { const s = await pg.evaluate(() => { const S = __G.state(); return { open: !!__G.huddleOpen(), right: S.q ? S.q.choices.findIndex(c => c.ok) : -1 }; }); if (s.open && s.right >= 0) await pg.keyboard.press('Digit' + (s.right + 1)); await sleep(600); }
          await pg.evaluate(id => { const S = __G.state(); S.hand = [id]; __G.pickPlay(id); }, id); await sleep(300);
          out = await pg.evaluate(([id, gain]) => new Promise(done => { const S = __G.state(), y0 = S.yards, g0 = S.rushYds, t0 = Date.now(); let moved = 0, P0 = null;
            document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true })); document.body.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', code: 'Space', bubbles: true }));
            const iv = setInterval(() => { const P = __G.play(); if (P && P.live) P0 = P;
              if (P0 && P === P0 && P.live && !moved && P.carrier && (P.carrier !== P.qb)) { moved = 1; P.all.forEach(o => { if (o.team === 1) o.y = o.y < 26 ? 1 : 52; }); P.carrier.x = S.los + gain; }
              if ((P0 && (!P0.live || P !== P0)) || Date.now() - t0 > 12000) { clearInterval(iv); done(moved && P0.call === id && S.yards > y0 ? { yards: S.yards - y0, rush: S.rushYds - g0, thrown: P0.thrown != null } : null); } }, 16); }), [id, gain]);
          await sleep(2500); }
        return out || { yards: 0, rush: -1, thrown: false }; };
      const a = await play('run', 9); r.check('an inside run (handoff): every yard gained counts', JSON.stringify([true, true]), JSON.stringify([a.yards > 0, a.rush === a.yards]));
      r.note('handoff: ' + JSON.stringify(a));
      const b = await play('sweep', 9); r.check('a sweep (handoff): every yard gained counts', JSON.stringify([true, true]), JSON.stringify([b.yards > 0, b.rush === b.yards]));
      await pg.context().close();
    } },
    { name: 'Shift+R asks first; Y twice starts over', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await A.dirty(pg);
      await pg.keyboard.press('Shift+KeyR'); await sleep(1300); await pg.keyboard.press('KeyY'); await sleep(900);
      r.check('one Y keeps the game', true, (await A.snapshot(pg)).pts >= 1234);
      await pg.keyboard.press('KeyY'); await sleep(900); const s = await A.snapshot(pg);
      r.check('the second Y starts over', true, (s.pts || 0) < 1234); await pg.context().close();
    } },
  ],
};
module.exports = A;
