/* Snake Arena adapter (tier 2), the rebuild that replaced the classic game (2026-12, thread "Rebuild Snake Arena with GPT Astra").
   Source: games/src/snake_arena_remake/ (build_site.py writes games/snake_arena.html). One ~5 minute match: eat, grow, make Rivals hit
   your body; a MOLT card every ~28 s (2 right = growth spurt + pick 1 of 3 mutations, a miss = plain molt and a little length lost).
   Play with friends (2-4 players) sits beside START; friends matches make no score code, save or Class Stats rows.
   Real input throughout: arrows steer, Space boosts, number keys answer and pick, Shift+R twice restarts.
   Hooks only set the scene (the match clock, to bring a molt or the buzzer sooner) and read state. */
const { sleep } = require('../lib/harness');
const { mathRule } = require('./_mathrule');

const URL = 'games/snake_arena.html';
const snap = pg => pg.evaluate(() => { const S = __G.state(), m = __G.me() || {}, ph = __G.phase();
  if (!S) return { started: false, over: false, phase: ph };
  return { started: !!S.started, over: ph === 'end' || !!S.over, phase: ph, score: S.score, answered: S.answered, correct: S.correct, molts: S.molts,
    len: Math.floor(m.len || 0), alive: !!m.alive, want: m.want, boost: !!m.boost, powers: (S.powers || []).reduce((a, b) => a + b, 0),
    qOpen: ph === 'card' && !!S.q && !S.qDone, mp: !!S.mp, sawBoost: !!window.__qaSawBoost }; });
const waitFor = async (pg, ok, ms = 8000) => { const t0 = Date.now(); let s = await snap(pg); while (!ok(s) && Date.now() - t0 < ms) { await sleep(60); s = await snap(pg); } return s; };
/* bring the next molt: put the match clock one tick before it (what waiting ~28 s of play would do) */
const molt = pg => pg.evaluate(() => { const S = __G.state(), T = __G.tune; S.ticks = Math.max(S.ticks, Math.round((T.first + T.interval * S.molts) * S.scale * T.hz) - 2); });
async function answer(pg, right) { await sleep(350);
  const q = await pg.evaluate(() => { const S = __G.state(); return { right: S.q.choices.findIndex(c => c.ok), n: S.q.choices.length }; });
  await pg.keyboard.press('Digit' + ((right ? q.right : (q.right + 1) % q.n) + 1)); await sleep(150); }
/* play the card the way a student does: answer by pattern (R right, W wrong), Space to move on after a miss, 1 to pick a mutation */
async function playCard(pg, pattern) {
  for (const ch of pattern) { const s = await waitFor(pg, x => x.qOpen || x.phase !== 'card', 5000); if (s.phase !== 'card') break;
    await answer(pg, ch === 'R'); await sleep(400);
    for (let i = 0; i < 30; i++) { const t = await snap(pg); if (t.qOpen || t.phase !== 'card') break; await pg.keyboard.press('Space'); await sleep(250); } }
  return waitFor(pg, x => x.phase !== 'card', 5000); }
async function pick(pg) { const s = await waitFor(pg, x => x.phase === 'mutate', 2000); if (s.phase !== 'mutate') return false;
  await sleep(700); await pg.keyboard.press('Digit1'); await waitFor(pg, x => x.phase !== 'mutate', 3000); return true; }
/* one short step of normal play with real keys: head for the nearest snack, or back to the middle near the ring */
async function drive(pg, ms = 100) {
  const keys = await pg.evaluate(() => { const S = __G.state(), m = __G.me(); if (!S || !m || __G.phase() !== 'play' || !m.alive) return [];
    let tx = 0, ty = 0; if (Math.hypot(m.x, m.y) < S.radius * 0.7) { let bd = 1e12; for (const f of S.food) { const d = (f.x - m.x) ** 2 + (f.y - m.y) ** 2; if (d < bd) { bd = d; tx = f.x; ty = f.y; } } }
    const dx = tx - m.x, dy = ty - m.y, k = [];
    if (Math.abs(dx) > Math.abs(dy) * 0.4) k.push(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
    if (Math.abs(dy) > Math.abs(dx) * 0.4) k.push(dy > 0 ? 'ArrowDown' : 'ArrowUp');
    return k; });
  for (const k of keys) await pg.keyboard.down(k); await sleep(ms); for (const k of keys) await pg.keyboard.up(k); }

const A = {
  intents: { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' },
  actName: 'holding Space boosts the snake',
  /* score is left out: the snake eats from the first tick, so two fresh runs differ by a few points (the Shift+R scenario checks the score drops) */
  resetKeys: ['answered', 'correct', 'molts', 'over', 'powers'],
  async open(pg, set = 'mult', extra = '') {
    await pg.goto(pg.qaUrl(`${URL}?set=${set}${extra}`), { waitUntil: 'load' });
    await pg.evaluate(() => localStorage.clear()); await pg.reload({ waitUntil: 'load' });
    await pg.waitForFunction(() => window.__G && document.getElementById('sn-go') && __G.phase() === 'title', null, { timeout: 15000 });
  },
  async start(pg) { await pg.fill('#name', 'Test S'); await pg.click('#sn-go');
    await pg.waitForFunction(() => __G.state() && __G.state().started && __G.phase() === 'play', null, { timeout: 8000 }).catch(() => {}); await sleep(300); },
  snapshot: snap,
  playable: s => s.started && !s.over,
  moved: (a, b) => a.phase === 'play' && b.phase === 'play' && a.want !== b.want,
  acted: (a, b) => !a.sawBoost && b.sawBoost,
  answeredRight: (before, after) => after.correct === before.correct + 1 && after.answered === before.answered + 1,
  async openQuestion(pg) { await molt(pg); await waitFor(pg, s => s.qOpen, 4000); await sleep(400);
    const before = await snap(pg), right = await pg.evaluate(() => { const S = __G.state(); return S.q ? S.q.choices.findIndex(c => c.ok) : -1; });
    return { open: before.qOpen, right, before }; },
  async continueQuestion(pg) { await sleep(300);
    for (let i = 0; i < 40; i++) { const s = await snap(pg);
      if (s.phase === 'play' || s.over) break;
      if (s.qOpen) await answer(pg, true); else if (s.phase === 'mutate') { await sleep(600); await pg.keyboard.press('Digit1'); } else await pg.keyboard.press('Space');
      await sleep(300); } },
  /* hold the real Space key; while it is held the game switches the boost on (it switches off on release) */
  async act(pg) { await pg.keyboard.down('Space'); await sleep(250); await pg.evaluate(() => { window.__qaSawBoost = !!(__G.me() && __G.me().boost); });
    await pg.keyboard.up('Space'); await sleep(100); },
  async dirty(pg) { await pg.evaluate(() => { const S = __G.state(); S.score += 1234; S.answered += 3; S.correct += 2; S.molts += 2; S.powers[0] = 2; }); },
  /* the match is timed: put the clock just before the buzzer and let the game's own loop end it */
  async forceEnd(pg) { await pg.evaluate(() => { const S = __G.state(), T = __G.tune; S.molts = 99; S.ticks = Math.max(S.ticks, S.duration * T.hz - 2); });   /* molts: no molt is due on the way */
    await pg.waitForFunction(() => __G.phase() === 'end', null, { timeout: 12000 }).catch(() => {}); },
  async endShown(pg) { try { await pg.waitForFunction(() => __G.phase() === 'end' && !document.getElementById('end').hidden, null, { timeout: 12000 }); return true; } catch (e) { return false; } },
  async restart(pg) { await sleep(1300); await pg.click('#again'); await sleep(400);
    await pg.evaluate(() => { window.__qaSawBoost = false; });
    if (await pg.evaluate(() => __G.phase() === 'title')) await A.start(pg); else await sleep(300); },
  unsupported: { ask: 'Shift+R has no Yes box here: a first press arms a toast, a second press within 3 s restarts (checked in its own scenario below)' },

  scenarios: [
    { name: 'title: START and Play with friends sit side by side; Enter in the name box starts solo, the friends button opens the lobby', async run(r) {
      for (const vp of [[1366, 620], [1093, 496]]) {
        const pg = await r.page('chromebook'); await pg.setViewportSize({ width: vp[0], height: vp[1] }); await A.open(pg);
        const b = await pg.evaluate(() => { const g = document.getElementById('sn-go').getBoundingClientRect(), m = document.getElementById('sn-mp').getBoundingClientRect();
          return { row: Math.abs(g.top - m.top) < 6 && m.left > g.right, inView: g.bottom <= innerHeight && m.right <= innerWidth && m.bottom <= innerHeight }; });
        r.check(`at ${vp[0]}x${vp[1]} the two buttons share one row, in view`, JSON.stringify({ row: true, inView: true }), JSON.stringify(b));
        await pg.click('#sn-mp'); await sleep(300); r.check('the friends button opens the lobby', 'lobby', await pg.evaluate(() => __G.phase()));
        await A.open(pg); await pg.fill('#name', 'Test S'); await pg.press('#name', 'Enter'); await sleep(500);
        r.check('Enter in the name box starts a solo match', 'play', await pg.evaluate(() => __G.phase()));
        if (vp[0] === 1366) await r.shot(pg, 'solo_start');
        await pg.context().close();
      }
    } },
    { name: 'a molt: two right = growth spurt and a pick of 3 mutations; the pick adds one', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); const a = await snap(pg);
      await molt(pg); const c = await waitFor(pg, s => s.qOpen, 4000); r.check('the molt card opens', true, c.qOpen);
      await r.shot(pg, 'molt_card');
      await playCard(pg, 'RR'); const m = await snap(pg);
      r.check('two right opens the mutation pick with 3 offers', JSON.stringify(['mutate', 3]), JSON.stringify([m.phase, await pg.evaluate(() => (__G.state().options || []).length)]));
      r.check('the growth spurt adds length', true, m.len >= a.len + 10);
      await pick(pg); const p = await snap(pg);
      r.check('picking adds one mutation and play goes on', JSON.stringify([1, 'play']), JSON.stringify([p.powers, p.phase]));
      await pg.context().close();
    } },
    { name: 'a molt with two wrong: no pick, a little length lost, play goes on', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg);
      await molt(pg); await waitFor(pg, s => s.qOpen, 4000); const a = await snap(pg);
      await playCard(pg, 'WW'); const b = await waitFor(pg, s => s.phase === 'play', 4000);
      r.check('no pick, back to play, two answered none right', JSON.stringify(['play', 0, 2, 0]), JSON.stringify([b.phase, b.powers, b.answered, b.correct]));
      r.check('the snake did not grow from the molt', true, b.len <= a.len);
      await pg.context().close();
    } },
    { name: 'Shift+R: one press only arms a warning; a second press within 3 s starts over', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await A.dirty(pg); await sleep(300);
      await pg.keyboard.press('Shift+KeyR'); await sleep(600); const a = await snap(pg);
      r.check('one Shift+R keeps the run', true, a.score >= 1234 && a.phase === 'play');
      await sleep(2900); await pg.keyboard.press('Shift+KeyR'); await sleep(400); const b = await snap(pg);
      r.check('a second press after the 3 s window only arms again', true, b.score >= 1234);
      await sleep(600); await pg.keyboard.press('Shift+KeyR'); await sleep(600); const c = await snap(pg);
      r.check('a deliberate second press within 3 s starts a new match', true, c.score < 1234 && c.started);
      await pg.context().close();
    } },
    { name: 'the solo end screen shows a score code that reads back as Snake Arena with the run\'s numbers', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg);
      await A.openQuestion(pg); await playCard(pg, 'RW'); await sleep(300);
      if ((await snap(pg)).phase === 'card') await playCard(pg, 'R'); await pick(pg);
      await A.forceEnd(pg); await A.endShown(pg); await sleep(1600);
      const e = await pg.evaluate(() => { const S = __G.state(), box = document.getElementById('sn-codebox'), code = document.getElementById('sn-endcode').textContent;
        const d = window.SpitzCode && SpitzCode.read(code, S.name); return { shown: !box.hidden && !!code, game: d && d.game, score: d && d.score, answered: d && d.answered, correct: d && d.correct, S: [S.score, S.answered, S.correct] }; });
      r.check('the code box shows a code', true, e.shown);
      r.check('the code reads back as snake_arena with the same score, answered and right', JSON.stringify(['snake_arena', ...e.S]), JSON.stringify([e.game, e.score, e.answered, e.correct]));
      const fit = await pg.evaluate(() => { const p = document.querySelector('#end article') || document.getElementById('end'), b = p.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight + 1; });
      r.check('the end panel fits on screen', true, fit);
      await r.shot(pg, 'end_code');
      await pg.context().close();
    } },
    { name: 'a reload mid-match comes back paused on the same run (score and answers kept)', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await A.openQuestion(pg); await playCard(pg, 'RW');
      if ((await snap(pg)).phase === 'card') await playCard(pg, 'R'); await pick(pg); for (let i = 0; i < 12; i++) await drive(pg);
      await sleep(2200); const a = await snap(pg);
      await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction(() => window.__G && __G.state() && __G.state().started, null, { timeout: 8000 }); await sleep(500); const b = await snap(pg);
      r.check('same run after reload: answered and right kept, score not lower', true, b.answered === a.answered && b.correct === a.correct && b.score >= a.score - 1 && !b.over);
      r.check('it comes back paused', 'paused', b.phase);
      await pg.context().close();
    } },
    { name: 'friends: a local two-player match plays to the end with no score code, no solo save and no Class Stats rows', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg);
      await pg.evaluate(() => localStorage.setItem('snake_arena_v1_probe', '1'));
      await pg.goto(pg.qaUrl(`${URL}?set=mult&fast=1&net=local&mp=host&room=QAQA&auto=1&name=Hosty`), { waitUntil: 'load' }); await sleep(1200);
      const g = await pg.context().newPage(); await g.goto(pg.qaUrl(`${URL}?set=mult&fast=1&net=local&mp=join&room=QAQA&name=Gus`), { waitUntil: 'load' });
      let done = false;
      for (let i = 0; i < 1400 && !done; i++) { done = true;
        for (const q of [pg, g]) { const s = await snap(q); if (s.phase !== 'end') done = false;
          if (s.qOpen) await q.keyboard.press('Digit' + ((await q.evaluate(() => __G.state().q.choices.findIndex(c => c.ok))) + 1));
          else if (s.phase === 'card') await q.keyboard.press('Space'); else if (s.phase === 'mutate') await q.keyboard.press('Digit1'); }
        await sleep(150); }
      r.check('both players reach the end screen', true, done);
      const e = await pg.evaluate(() => ({ mp: !!__G.state().mp, code: !document.getElementById('sn-codebox').hidden, save: !!localStorage.getItem('snake_arena_v1'),
        log: JSON.parse(localStorage.getItem('spitz_log_q') || '[]').length }));
      r.check('friends end: no score code, no solo save, no answer log rows', JSON.stringify({ mp: true, code: false, save: false, log: 0 }), JSON.stringify(e));
      await r.shot(pg, 'friends_end');
      await pg.context().close();
    } },
    ...mathRule({
      open: pg => A.open(pg, 'mult', '&fast=1'),
      start: pg => A.start(pg),
      peek: pg => pg.evaluate(() => { const S = __G.state(), ph = __G.phase(), q = S && S.q, T = __G.tune;
        return { over: ph === 'end', score: S ? S.score : 0, t: S ? Math.round(S.ticks / T.hz * 10) / 10 : 0, correct: S ? S.correct : 0,
          card: { open: ph === 'card', done: !!(S && S.qDone), right: q ? q.choices.findIndex(c => c.ok) : -1, n: q ? q.choices.length : 4, id: S ? (S.answered - (S.qDone ? 1 : 0)) + '|' + (q ? q.prompt : '') : '' },
          pick: ph === 'mutate' ? 0 : false }; }),
      drive: pg => drive(pg),
      release: async pg => { for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']) await pg.keyboard.up(k); },
      moments: { min: 4, max: 14, gap: 4 },
      cap: 260, runs: 2,
    }),
  ],
};
A.scenarios.push(...require('./_common').scenarios(A, ['reload', 'tab', 'settings', 'card', 'loop', 'blits']));
module.exports = A;
