/* Hoop Buds STREET adapter (tier 2: its own three loading checks + the seven repeat-bug checks). Plays the UNLISTED test page games/hoop_buds_street.html (not in the catalog, not on the hub).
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

/* RELIABILITY (12-18, Sprite Drop 28d950ec). Both checks open a brand-new browser (empty cache, nothing saved) and do NOT reload first,
   so they see what a student sees on the very first visit. rAF calls are counted from the first script on, to catch a second game loop. */
const painted = () => { const sr = document.getElementById('v5').shadowRoot, c = [...sr.querySelectorAll('.tile canvas')];
  return c.length >= 4 && c.slice(0, 4).every(x => { const d = x.getContext('2d').getImageData(0, 0, x.width, x.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; }); };
async function fresh(r, sheetBlocked) {
  const pg = await r.page('chromebook'), errs = [], art = []; let block = sheetBlocked;
  pg.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  pg.on('requestfinished', q => { const u = q.url(); if (/hoop_buds_street_art\//.test(u)) art.push(u.split('/').pop()); });
  await pg.route(/script\.google\.com/, x => x.abort());
  await pg.route(/hoop_buds_street_art\/sheet_a_/, x => (block ? x.abort() : x.continue()));
  await pg.addInitScript(() => { const raf = window.requestAnimationFrame; window.__rafN = 0; window.requestAnimationFrame = function (f) { window.__rafN++; return raf.call(window, f); }; });
  await pg.goto(pg.qaUrl(URL + '?set=mult'), { waitUntil: 'domcontentloaded' });
  return { pg, errs, art, unblock: () => { block = false; } };
}
const rafRate = async pg => { const a = await pg.evaluate(() => window.__rafN); await sleep(2000); return ((await pg.evaluate(() => window.__rafN)) - a) / 2; };
const firstCard = pg => pg.waitForFunction(() => { const S = __G.state(); return S.started && S.card && S.q && !S.qDone; }, null, { timeout: 40000 }).then(() => true, () => false);
A.scenarios = [
  { name: 'first visit on an empty browser: title, picker with the starter portraits, the court, the first question (no reload first)', async run(r) {
    const { pg, errs, art } = await fresh(r, false);
    await pg.locator('#hb-nameinput').waitFor({ state: 'visible', timeout: 30000 });
    r.check('nothing is saved before the first visit', 0, await pg.evaluate(() => Object.keys(localStorage).filter(k => /^(hoop_buds|hbs_)/.test(k)).length));
    await pg.fill('#hb-nameinput', 'Test S'); await pg.click('#hb-go');
    await pg.locator('#v5 .tile').nth(15).waitFor({ state: 'visible', timeout: 30000 });
    r.check('the four starter portraits are drawn on the picker', true, await pg.waitForFunction(painted, null, { timeout: 20000 }).then(() => true, () => false));
    await pickDuo(pg);
    r.check('after Play the court comes up and the first question opens', true, await firstCard(pg));
    r.check('the court sheet was fetched once', 1, art.filter(n => /^sheet_a_/.test(n)).length);
    const rate = await rafRate(pg); r.note(`${rate} frame callbacks a second`); r.check('one game loop (under 90 frame callbacks a second)', true, rate > 0 && rate < 90);
    r.check('no page errors', '[]', JSON.stringify(errs));
    await r.shot(pg, 'first_visit_card'); await pg.context().close();
  } },
  { name: 'a court sheet that does not arrive: a Try again panel, R brings the game back once the Wi-Fi is back, one game loop', async run(r) {
    const { pg, errs, unblock } = await fresh(r, true);
    await pg.locator('#hb-nameinput').waitFor({ state: 'visible', timeout: 30000 });
    await pg.fill('#hb-nameinput', 'Test S'); await pg.click('#hb-go');
    const panel = await pg.waitForFunction(() => { const e = document.getElementById('hb-loadfail'); return !!(e && e.open); }, null, { timeout: 25000 }).then(() => true, () => false);
    r.check('the "did not load" panel opens', true, panel);
    r.check('Try again has the keyboard focus', 'hb-lf-r', await pg.evaluate(() => document.activeElement && document.activeElement.id));
    await r.shot(pg, 'court_did_not_load');
    unblock(); await pg.keyboard.press('KeyR');
    r.check('R tries again and the court comes up', true, await pg.waitForFunction(() => typeof XUP !== 'undefined' && !!XUP, null, { timeout: 30000 }).then(() => true, () => false));
    await pickDuo(pg);
    r.check('the first question opens', true, await firstCard(pg));
    const rate = await rafRate(pg); r.note(`${rate} frame callbacks a second`); r.check('one game loop (under 90 frame callbacks a second)', true, rate > 0 && rate < 90);
    r.check('no page errors', '[]', JSON.stringify(errs));
    await pg.context().close();
  } },
  /* REL2 (ChatGPT review of 28d950ec): a reload into a saved match while the court sheet request hangs (no error, no answer) used to leave a
     blank court with no way out. Now the same "still loading" panel opens by 20 s; R asks again while the first request still hangs. */
  { name: 'reload into a saved match while the court sheet hangs: the panel opens, R brings the same match back, one game loop', async run(r) {
    const pg = await r.page('chromebook'), errs = [], held = []; let hold = false;
    pg.on('pageerror', e => errs.push(e.message.slice(0, 160)));
    await pg.route(/script\.google\.com/, x => x.abort());
    await pg.route(/hoop_buds_street_art\/sheet_a_/, x => (hold && !/[?&]r=/.test(x.request().url()) ? held.push(x) : x.continue()));
    await pg.addInitScript(() => { const raf = window.requestAnimationFrame; window.__rafN = 0; window.requestAnimationFrame = function (f) { window.__rafN++; return raf.call(window, f); }; });
    await pg.goto(pg.qaUrl(URL + '?set=mult'), { waitUntil: 'load' });
    await pg.locator('#hb-nameinput').waitFor({ state: 'visible', timeout: 30000 });
    await pg.fill('#hb-nameinput', 'Test S'); await pg.click('#hb-go'); await pickDuo(pg);
    r.check('the first question opens', true, await firstCard(pg)); await sleep(800);
    const M = () => pg.evaluate(() => { const S = __G.state(); return JSON.stringify([S.seed, S.player, S.mate, S.answered, S.heat, S.q && S.q.text, !!S.card]); });
    const before = await M();
    hold = true; const t0 = Date.now(); await pg.reload({ waitUntil: 'domcontentloaded' });
    const panel = await pg.waitForFunction(() => { const e = document.getElementById('hb-loadfail'); return !!(e && e.open); }, null, { timeout: 30000 }).then(() => true, () => false);
    r.note(`panel after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    r.check('the "still loading" panel opens', true, panel);
    r.check('Try again has the keyboard focus', 'hb-lf-r', await pg.evaluate(() => document.activeElement && document.activeElement.id));
    await r.shot(pg, 'saved_reload_court_hangs');
    await pg.keyboard.press('KeyR');
    r.check('R asks again and the court comes up', true, await pg.waitForFunction(() => typeof XUP !== 'undefined' && !!XUP, null, { timeout: 30000 }).then(() => true, () => false));
    await sleep(1500);
    r.check('the same match comes back (players, question, answers, heat)', before, await M());
    hold = false; for (const x of held.splice(0)) await x.continue().catch(() => {});
    const rate = await rafRate(pg); r.note(`${rate} frame callbacks a second`); r.check('one game loop (under 90 frame callbacks a second)', true, rate > 0 && rate < 90);
    r.check('no page errors', '[]', JSON.stringify(errs));
    await pg.context().close();
  } },
  /* the seven repeat-bug checks every remake gets (Shift+R box, reload after a miss, second tab, settings, card, one loop, whole-pixel blits) */
  ...require('./_common').scenarios(A),
];

module.exports = A;
