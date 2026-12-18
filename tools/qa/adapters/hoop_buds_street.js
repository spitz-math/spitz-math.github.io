/* Hoop Buds STREET adapter (tier 1). Plays the UNLISTED test page games/hoop_buds_street.html (not in the catalog, not on the hub).
   Shape: kit title (name, Start) -> player picker (you + your Bud) -> a huddle card of 2 questions (a spare third after a miss)
   -> a play pick after a right answer -> a timed 2v2 game of four quarters -> kit end screen.
   Real input throughout: clicks on the picker tiles and Play, number keys answer and pick, Space goes on and shoots (or jumps on defense),
   arrow keys run. Hooks only set the scene: __G.win() ends the game, the dirty step changes the score.
   The page's answer log is blocked here (route abort), so a check never reaches the class answer log. */
const { sleep } = require('../lib/harness');

const URL = 'games/hoop_buds_street.html';
const S0 = pg => pg.evaluate(() => { const S = __G.state(), g = __G.game(), t = __G.team(), me = t && t[0], o = __G.owner(), sc = !selecting && g && g.score ? g.score : [0, 0];   /* the picker keeps the old court behind it */
  return { started: !!S.started, over: !!S.over, score: sc[0], you: sc[0], them: sc[1], answered: S.answered, correct: S.correct,
    heat: S.heat, play: S.play || null, card: !!S.card, pick: !!S.pick, qOpen: !!(S.q && S.card && !S.qDone), qn: g ? g.qn | 0 : 0,
    live: !!(g && g.qn && !S.card && !S.pick && !__G.rk.busy() && !selecting), x: me ? Math.round(me.x) : null, y: me ? Math.round(me.y) : null,
    jump: !!(me && me.jump), shoot: !!(me && me.shoot), mine: !!(o && me && o === me), end: !!__G.end.open() }; });

/* the picker: a click on the cursor tile picks it, a click on another tile moves the cursor; Play (in the picker's shadow root) confirms */
async function pickDuo(pg, p = 0, m = 3) {
  await pg.locator('#v5 .tile').nth(15).waitFor({ state: 'visible', timeout: 15000 });
  const T = i => pg.locator('#v5 .tile').nth(i).click({ force: true });
  for (const i of [p, m]) { if (await pg.evaluate(() => cursor) !== i) { await T(i); await sleep(250); } await T(i); await sleep(300); }
  await pg.evaluate(() => document.getElementById('v5').shadowRoot.getElementById('play').click()); await sleep(900);
}
/* answer every open card right with the real number key, go on with Space, take the first play with Digit1, until the ball is live */
async function toLive(pg, ms = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await S0(pg);
    if (s.live || s.over) return s;
    if (s.card) {
      const st = await pg.evaluate(() => { const S = __G.state(); return { qDone: !!S.qDone, right: S.q ? S.q.choices.findIndex(c => c.ok) : -1 }; });
      await sleep(300); await pg.keyboard.press(st.qDone ? 'Space' : 'Digit' + (st.right + 1)); await sleep(700); continue;
    }
    if (s.pick) { await sleep(300); await pg.keyboard.press('Digit1'); await sleep(500); continue; }
    await sleep(150);
  }
  return S0(pg);
}

const A = {
  intents: { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', action: ' ' },
  actName: 'Space shoots with the ball, jumps on defense',
  resetKeys: ['you', 'them', 'answered', 'correct', 'heat', 'over', 'qn'],

  async open(pg, set = 'mult') {
    await pg.route(/script\.google\.com/, r => r.abort());
    await pg.goto(pg.qaUrl(URL + '?set=' + set), { waitUntil: 'load' });
    await pg.evaluate(() => localStorage.clear()); await pg.reload({ waitUntil: 'load' });
    await pg.waitForFunction(() => window.__G && document.getElementById('hb-nameinput') && window.onkeydown, null, { timeout: 30000 });
    await sleep(600);
  },
  async start(pg) {
    await pg.fill('#hb-nameinput', 'Test S'); await pg.click('#hb-go');
    await pickDuo(pg);
    await pg.waitForFunction(() => { const S = __G.state(); return S.started && S.card && S.q && !S.qDone; }, null, { timeout: 15000 }).catch(() => {});
    await sleep(300);
  },
  snapshot: S0,
  playable: s => s.started && !s.over,
  /* only while the ball is live: the huddle and the play pick freeze the court */
  moved: (a, b) => a.live && b.live && (a.x !== b.x || a.y !== b.y),
  acted: (a, b) => b.live && ((b.jump && !a.jump) || (b.shoot && !a.shoot) || b.you > a.you),
  answeredRight: (before, after) => after.correct === before.correct + 1 && after.answered === before.answered + 1,

  async openQuestion(pg) {
    const before = await S0(pg);
    const q = await pg.evaluate(() => { const S = __G.state(); return { open: !!(S.card && S.q && !S.qDone), right: S.q ? S.q.choices.findIndex(c => c.ok) : -1 }; });
    return { ...q, before };
  },
  /* the huddle asks a second question; then the play pick; then the ball goes live */
  async continueQuestion(pg) { await toLive(pg); await sleep(300); },
  /* the moment before the self-test and the real action: live ball, and the court is not mid-shot */
  async actScene(pg) { await toLive(pg); await sleep(200); },

  async dirty(pg) { await pg.evaluate(() => { const S = __G.state(), g = __G.game(); g.score = [5, 3]; S.heat = 3; }); },
  async forceEnd(pg) { await pg.evaluate(() => __G.win(0)); await sleep(400); },
  async endShown(pg) { try { await pg.waitForFunction(() => __G.end.open(), null, { timeout: 15000 }); return true; } catch (e) { return false; } },
  /* Play again the way a student does: the end screen's button, then the picker again */
  async restart(pg) {
    await sleep(1600);
    const btn = pg.locator('.rk-again:visible').first();
    await btn.click(); await sleep(800);
    const picker = await pg.locator('#v5 .tile').first().isVisible().catch(() => false);
    if (picker) await pickDuo(pg);
    await pg.waitForFunction(() => { const S = __G.state(); return S.started && S.card && S.q; }, null, { timeout: 15000 }).catch(() => {});
    await sleep(300);
  },
};

/* the seven repeat-bug checks every remake gets (Shift+R box, reload after a miss, second tab, settings, card, one loop, whole-pixel blits) */
A.scenarios = [...require('./_common').scenarios(A)];

module.exports = A;
