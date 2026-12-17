/* Go Fish: Midnight Trench adapter (tier 2): the remake at games/src/go_fish_remake/game.html, built on the remake kit
   (the kit's own adapter already proves the title, HUD, question card, pick, pause and end screen).
   This one checks the trench's own rules: Space drops the line, arrows steer, a fish touched on the way down bites and turns the line home,
   fish touched on the way up are hooked, the haul lands at the dock, a Tackle card comes before dives 1, 3, 5 ...
   (2 right = pick 2 tackle, 1 right = pick 1, 0 right = tangled line), the Reel card at 600 m starts the Old Midnight fight,
   a reload lands back at the dock, and the math rule holds over whole runs.
   Real input throughout: keys drop, steer, answer and pick. Hooks only set the scene (depth, line, fish) and read state. */
const { sleep } = require('../lib/harness');
const { mathRule } = require('./_mathrule');

function make(URL) {
const snap = pg => pg.evaluate(() => { const S = __G.state(), G = __G.g() || {};
  return { started: !!S.started, over: !!S.over, score: S.score, left: S.left, phase: G.phase || '', d: G.d || 0, x: G.x, dive: G.dive || 0, dives: S.dives,
    fish: S.fish, limit: S.limit, tangle: S.tangle, landed: S.landed, answered: S.answered, correct: S.correct, tk: JSON.stringify(S.tk || {}),
    tkN: Object.values(S.tk || {}).filter(v => v > 0).length, cat: (G.cat || []).length,
    qOpen: !!(S.q && !S.qDone && __G.card.isOpen()), cardOpen: __G.card.isOpen(), kind: __G.card.kind && __G.card.kind(),
    pickOpen: !!document.getElementById('fh-pick') && !document.getElementById('fh-pick').hidden, nOpts: document.querySelectorAll('#fh-cards .rk-card').length }; });
const waitFor = async (pg, ok, ms = 8000) => { const t0 = Date.now(); let s = await snap(pg); while (!ok(s) && Date.now() - t0 < ms) { await sleep(60); s = await snap(pg); } return s; };
async function answer(pg, right) { await sleep(330);
  const q = await pg.evaluate(() => { const S = __G.state(); return { right: S.q.choices.findIndex(c => c.ok), n: S.q.choices.length }; });
  await pg.keyboard.press('Digit' + ((right ? q.right : (q.right + 1) % q.n) + 1)); await sleep(90); }
async function goOn(pg) { await sleep(150); await pg.waitForFunction(() => !__G.card.isOpen() || !__G.state().qDone || !document.getElementById('fh-next').disabled, null, { timeout: 6000 }).catch(() => {});
  if (await pg.evaluate(() => __G.card.isOpen() && __G.state().qDone)) await pg.keyboard.press('Space'); await sleep(300); }
async function playCard(pg, pattern) { await waitFor(pg, s => s.cardOpen);
  for (const ch of pattern) { if (!(await snap(pg)).cardOpen) break; await waitFor(pg, s => s.qOpen || !s.cardOpen, 4000); if (!(await snap(pg)).cardOpen) break; await answer(pg, ch === 'R'); await goOn(pg); }
  return waitFor(pg, s => !s.cardOpen, 5000); }
async function pickAll(pg) { for (let i = 0; i < 3; i++) { const s = await snap(pg); if (!s.pickOpen) return; await sleep(500);
  const n = await pg.evaluate(() => [...document.querySelectorAll('#fh-cards .rk-card')].findIndex(c => !c.disabled && !c.classList.contains('off') && !c.classList.contains('taken')));
  await pg.keyboard.press('Digit' + (Math.max(0, n) + 1)); await sleep(350); } }
/* one short step of normal play with real keys: Space at the dock, dodge the nearest fish below on the way down, chase the nearest fish above on the way up */
async function drive(pg, ms = 100) {
  const d = await pg.evaluate(() => { const G = __G.g(); if (!G) return null; if (G.phase === 'dock') return { k: 'Space' };
    let best = null, bd = 1e9; for (const o of G.swarm) { if (o.gone) continue; const dz = o.z - G.d; if (G.phase === 'down' ? (dz < 0 || dz > 60) : (dz > 0 || dz < -90)) continue;
      const dist = Math.abs(dz) + Math.abs(o.x - G.x) * 200; if (dist < bd) { bd = dist; best = o; } }
    if (!best || G.phase === 'fight') return { k: '' };
    if (G.phase === 'down') return { k: Math.abs(best.x - G.x) < .08 ? (best.x > G.x ? 'ArrowLeft' : 'ArrowRight') : '' };
    return { k: best.x < G.x - .02 ? 'ArrowLeft' : best.x > G.x + .02 ? 'ArrowRight' : '' }; });
  if (!d) { await sleep(ms); return; }
  if (d.k === 'Space') { await pg.keyboard.press('Space'); await sleep(ms); return; }
  if (d.k) { await pg.keyboard.down(d.k); await sleep(ms); await pg.keyboard.up(d.k); } else await sleep(ms); }

const A = {
  async open(pg, set = 'mult', extra = '') {
    await pg.goto(pg.qaUrl(`${URL}?set=${set}${extra}`), { waitUntil: 'load' });
    await pg.evaluate(() => localStorage.clear()); await pg.reload({ waitUntil: 'load' });
    await pg.waitForFunction(() => window.__G && document.getElementById('fh-nameinput'), null, { timeout: 15000 });
  },
  async rawStart(pg) { await pg.fill('#fh-nameinput', 'Test S'); await pg.click('#fh-go');
    await pg.waitForFunction(() => __G.state().started, null, { timeout: 8000 }).catch(() => {}); await sleep(300); },
  /* v16: the first dive is free (no card). start() plays it with Space and brings the line home at once, so every test begins at the first Tackle card */
  async start(pg) { await A.rawStart(pg); await A.freeDive(pg); },
  async freeDive(pg) { if ((await snap(pg)).cardOpen) return;
    await pg.keyboard.press('Space'); await sleep(250);
    await pg.evaluate(() => { const G = __G.g(); if (G && G.phase === 'down') { G.swarm = []; G.phase = 'up'; G.d = 1; } });
    await waitFor(pg, s => s.cardOpen, 6000); },
  snapshot: snap,
  playable: s => s.started && !s.over,
  resetKeys: ['score', 'fish', 'dives', 'answered', 'correct', 'over', 'landed', 'limit'],
  answeredRight: (before, after) => after.correct === before.correct + 1 && after.answered === before.answered + 1,
  async openQuestion(pg) { await waitFor(pg, s => s.qOpen); await sleep(400);
    const before = await snap(pg), right = await pg.evaluate(() => { const S = __G.state(); return S.q ? S.q.choices.findIndex(c => c.ok) : -1; });
    return { open: before.qOpen, right, before }; },
  async continueQuestion(pg) { await goOn(pg); if ((await snap(pg)).cardOpen) await playCard(pg, 'R'); await sleep(300); await pickAll(pg); },
  async act(pg) { await waitFor(pg, s => !s.cardOpen && !s.pickOpen, 8000); await pg.keyboard.press('Space'); await sleep(400);
    await pg.keyboard.down('ArrowLeft'); await sleep(300); await pg.keyboard.up('ArrowLeft'); },
  actName: 'Space drops the line and the left arrow steers the hook',
  unsupported: { movement: 'every run opens on a Tackle card at the dock, so steering is checked in the first scenario after the card closes' },
  acted: (a, b) => (a.phase === 'dock' && b.phase !== 'dock') || b.x !== a.x,
  async dirty(pg) { await pg.evaluate(() => { const S = __G.state(); S.score += 1234; S.fish += 7; S.limit = 400; }); },
  async forceEnd(pg) { await pg.evaluate(() => __G.end()); await sleep(200); },
  async endShown(pg) { try { await pg.waitForFunction(() => !document.getElementById('fh-end').hidden, null, { timeout: 8000 }); return true; } catch (e) { return false; } },
  async restart(pg) { await sleep(1400); await pg.click('#fh-again'); await sleep(300); await A.start(pg); },

  scenarios: [
    { name: 'the first dive is free; a Tackle card comes before dive 2: 2 right = pick 2 tackle, then Space drops the line and arrows/A-D steer', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.rawStart(pg);
      const f = await snap(pg); r.check('no card before the first dive', JSON.stringify([false, 'dock']), JSON.stringify([f.cardOpen, f.phase]));
      await A.freeDive(pg);
      const a = await waitFor(pg, s => s.cardOpen, 4000); r.check('the Tackle card is up at the dock before dive 2', JSON.stringify([true, 'tackle', 'dock']), JSON.stringify([a.cardOpen, a.kind, a.phase]));
      await playCard(pg, 'RR'); const p = await waitFor(pg, s => s.pickOpen, 3000);
      r.check('two right opens a pick of 3 tackle', JSON.stringify([true, 3]), JSON.stringify([p.pickOpen, p.nOpts]));
      await pickAll(pg); const b = await waitFor(pg, s => !s.pickOpen, 3000); r.check('two pieces of tackle are loaded', 2, b.tkN);
      await pg.keyboard.press('Space'); await sleep(250); const c = await snap(pg); r.check('Space drops the line', true, c.phase === 'down' && c.dive === 2);
      await pg.keyboard.down('ArrowLeft'); await sleep(300); await pg.keyboard.up('ArrowLeft'); const d = await snap(pg);
      await pg.keyboard.down('d'); await sleep(300); await pg.keyboard.up('d'); const e = await snap(pg);
      r.check('left arrow steers left, D steers right', true, d.x < c.x && e.x > d.x);
      await r.shot(pg, 'dive');
      await pg.context().close();
    } },
    { name: 'two wrong on the Tackle card: no pick, the line is tangled (shorter next dive), play goes on', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg);
      await playCard(pg, 'WW'); await sleep(500); const a = await snap(pg);
      r.check('no pick, no tackle, tangled line', JSON.stringify([false, 0, true]), JSON.stringify([a.pickOpen, a.tkN, a.tangle > 0]));
      await pg.keyboard.press('Space'); await sleep(300); const b = await snap(pg);
      r.check('the dive still starts', true, b.phase === 'down');
      r.check('the tangle shortens this dive', true, await pg.evaluate(() => __G.g().lim < __G.state().limit));
      await pg.context().close();
    } },
    { name: 'a fish touched on the way down bites and turns the line home; fish touched on the way up are hooked; the haul lands', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await playCard(pg, 'WW'); await sleep(400);
      await pg.keyboard.press('Space'); await sleep(200);
      /* scene: past the safe start, one fish right under the hook */
      await pg.evaluate(() => { const G = __G.g(); G.d = 70; G.swarm = [{ i: 1, z: 72, x: G.x, v: 0, p: 1 }]; });
      const b = await waitFor(pg, s => s.phase === 'up', 2000); r.check('the bite turns the line back up', 'up', b.phase);
      r.check('the biting fish is on the hook', true, b.cat >= 1);
      await pg.evaluate(() => { const G = __G.g(); G.swarm.push({ i: 0, z: G.d - 6, x: G.x, v: 0, p: 2 }, { i: 2, z: G.d - 14, x: G.x, v: 0, p: 3 }); });
      const c = await waitFor(pg, s => s.cat >= 3, 2500); r.check('two more fish hooked on the way up', true, c.cat >= 3);
      const d = await waitFor(pg, s => s.phase === 'dock', 8000);
      r.check('the haul lands at the dock: fish counted, score up, the line grows', true, d.phase === 'dock' && d.fish >= 3 && d.score > 0 && d.limit > 130);
      await r.shot(pg, 'landed');
      await pg.context().close();
    } },
    { name: 'Old Midnight at 600 m: the Reel card opens, a right answer starts the fight with a head start, the fight ends either way', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await playCard(pg, 'WW'); await sleep(400);
      await pg.evaluate(() => { const S = __G.state(); S.limit = 600; S.tangle = 0; });
      await pg.keyboard.press('Space'); await sleep(200);
      await pg.evaluate(() => { const G = __G.g(); G.swarm = []; G.d = 596; });
      const a = await waitFor(pg, s => s.cardOpen, 3000); r.check('the Reel card opens at 600 m', JSON.stringify([true, 'reel']), JSON.stringify([a.cardOpen, a.kind]));
      await playCard(pg, 'R'); const b = await waitFor(pg, s => s.phase === 'fight', 3000);
      r.check('a right answer starts the fight with a head start', true, b.phase === 'fight' && await pg.evaluate(() => __G.g().grip > 0.2));
      await r.shot(pg, 'fight');
      const c = await waitFor(pg, s => s.phase !== 'fight', 16000);
      r.check('the fight ends (landed or got away) and the line comes home', true, c.phase === 'up' || c.phase === 'dock');
      await pg.context().close();
    } },
    { name: 'a reload on the Reel card comes back on the card, and the fight happens at 600 m (v15 ran it invisibly at the surface)', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await playCard(pg, 'WW'); await sleep(400);
      await pg.evaluate(() => { const S = __G.state(); S.limit = 600; S.tangle = 0; });
      await pg.keyboard.press('Space'); await sleep(200);
      await pg.evaluate(() => { const G = __G.g(); G.swarm = []; G.d = 596; });
      await waitFor(pg, s => s.cardOpen, 3000); await sleep(400);
      await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction(() => window.__G && __G.state().started, null, { timeout: 8000 }); await sleep(500);
      const a = await snap(pg); r.check('the Reel card is back', JSON.stringify([true, 'reel']), JSON.stringify([a.cardOpen, a.kind]));
      await playCard(pg, 'R'); const b = await waitFor(pg, s => s.phase === 'fight', 3000);
      r.check('the fight is at 600 m with a 600 m line', JSON.stringify(['fight', 600, 600]), JSON.stringify([b.phase, await pg.evaluate(() => Math.round(__G.g().d)), await pg.evaluate(() => __G.g().lim)]));
      await pg.context().close();
    } },
    { name: 'a reload mid-run comes back at the dock with the same score and line', async run(r) {
      const pg = await r.page('chromebook'); await A.open(pg); await A.start(pg); await playCard(pg, 'RR'); await pickAll(pg);
      for (let i = 0; i < 60; i++) await drive(pg); await waitFor(pg, s => s.phase === 'dock' && s.dives >= 1, 15000); await sleep(300); const a = await snap(pg);   /* the run saves at the dock; a dive in progress starts over */
      await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction(() => window.__G && __G.state().started, null, { timeout: 8000 }); await sleep(300); const b = await snap(pg);
      r.check('same run: score, fish and line kept', true, b.started && !b.over && b.score === a.score && b.fish === a.fish && b.limit === a.limit);
      await pg.context().close();
    } },
    ...mathRule({
      open: pg => A.open(pg, 'mult', '&secs=150'),   /* 100 s rounds were too few dives: on CI always-wrong once came within 9% of all-right on fish luck */
      start: pg => A.rawStart(pg),
      peek: pg => pg.evaluate(() => { const S = __G.state(), G = __G.g(), up = __G.card.isOpen(), q = S.q, pk = document.getElementById('fh-pick');
        let pick = false; if (pk && !pk.hidden) { const i = [...document.querySelectorAll('#fh-cards .rk-card')].findIndex(c => !c.disabled && !c.classList.contains('off')); pick = Math.max(0, i); }
        return { over: !!S.over, score: S.score, t: Math.round(((G && G.t) || 0) * 10) / 10, correct: S.correct,
          card: { open: up, done: !!S.qDone, right: q ? q.choices.findIndex(c => c.ok) : -1, n: q ? q.choices.length : 4, id: (S.answered - (S.qDone ? 1 : 0)) + '|' + (q ? q.prompt : '') },
          pick }; }),
      drive: pg => drive(pg),
      release: async pg => { for (const k of ['ArrowLeft', 'ArrowRight', 'Space']) await pg.keyboard.up(k); },
      moments: { min: 2, max: 10, gap: 5 },
      cap: 260, idleSecs: 150, runs: 3,
    }),
  ],
};
A.scenarios.push(...require('./_common').scenarios(A));
return A;
}
module.exports = make('games/src/go_fish_remake/game.html');
module.exports.make = make;
