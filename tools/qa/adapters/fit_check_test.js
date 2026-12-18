/* Fit Check rebuild adapter (tier 1). Plays the UNLISTED Chromebook test page games/fit_check_test.html (not in the catalog,
   not on the hub; the classic games/fit_check.html keeps its own adapter). Student accounts stay OFF here (they only turn on
   at spitzmath.com), the page makes no score codes and writes no answer log.
   Shape: menu (Play) -> invite (Start styling) -> style the look (arrow keys page the rack tabs, number keys pick pieces, Enter
   walks) -> two fitting questions -> final fitting -> two camera-prep questions -> photoshoot -> runway; three looks -> podium
   -> lookbook -> New show. Real input throughout; hooks only read state (__G.state()) and set the show total for the reset check. */
const { sleep } = require('../lib/harness');

const URL = 'games/fit_check_test.html';
const S0 = pg => pg.evaluate(() => { const s = __G.state(); return { ...s, over: s.mode === 'podium' || s.mode === 'book' }; });
async function until(pg, fn, ms = 20000) { const t = Date.now(); while (Date.now() - t < ms) { const s = await S0(pg); if (fn(s)) return s; await sleep(150); } return S0(pg); }
/* drive with real keys until fn(state): right answers by number key, sharp shots with Space, Enter everywhere else */
async function drive(pg, fn, ms = 90000) {
  const t = Date.now();
  while (Date.now() - t < ms) {
    const s = await S0(pg);
    if (fn(s)) return s;
    if (s.mode === 'card') { await pg.keyboard.press('Digit' + (s.right + 1)); await sleep(1100); continue; }
    if (s.mode === 'run') { if (await pg.evaluate(() => !used && Math.abs(position - target[beat]) < 0.05)) await pg.keyboard.press(' '); await sleep(25); continue; }
    if (s.mode === 'perk') { await pg.keyboard.press('Digit1'); await sleep(300); continue; }
    if (s.mode === 'review') { await pg.keyboard.press('Enter'); await sleep(300); continue; }
    await pg.keyboard.press('Enter'); await sleep(300);
  }
  return S0(pg);
}

const A = {
  intents: { left: 'ArrowLeft', right: 'ArrowRight' },
  actName: 'a number key picks a piece from the rack',
  resetKeys: ['round', 'total', 'looks', 'over'],

  async open(pg, set = 'mult') {
    await pg.route(/script\.google\.com/, r => r.abort());
    await pg.goto(pg.qaUrl(URL + '?set=' + set), { waitUntil: 'load' });
    await pg.waitForSelector('#fc-go', { state: 'visible', timeout: 60000 });
    await sleep(500);
  },
  async start(pg) {
    await pg.click('#fc-go'); await sleep(500);
    await until(pg, s => s.mode === 'invite', 8000);
  },
  snapshot: S0,
  playable: s => s.started && !s.over,
  /* the arrow keys page the rack tabs while styling (there is no character to move) */
  moved: (a, b) => a.mode === 'style' && b.mode === 'style' && a.tab !== b.tab,
  acted: (a, b) => b.mode === 'style' && a.fit !== b.fit,
  answeredRight: (before, after) => after.correct === before.correct + 1,

  /* Start styling, then Walk (Enter) until the first fitting question */
  async openQuestion(pg) {
    await drive(pg, s => s.mode === 'card', 20000);
    const before = await S0(pg);
    return { open: before.mode === 'card', right: before.right, before };
  },
  /* answer the second fitting question too, then go back to styling from the final fitting (B) */
  async continueQuestion(pg) {
    await drive(pg, s => s.mode === 'fitting', 20000);
    await pg.keyboard.press('b'); await sleep(500);
    await until(pg, s => s.mode === 'style', 5000);
  },
  async actScene(pg) { await until(pg, s => s.mode === 'style', 5000); await sleep(200); },
  async act(pg) {
    const a = await S0(pg);
    for (const k of ['Digit2', 'Digit3', 'Digit4']) { await pg.keyboard.press(k); await sleep(350); if ((await S0(pg)).fit !== a.fit) return; }
  },

  async dirty(pg) { await pg.evaluate(() => { totalsShow[0] += 50; }); },
  async forceEnd(pg) { await drive(pg, s => s.mode === 'podium', 150000); },
  async endShown(pg) { return (await until(pg, s => s.mode === 'podium', 15000)).mode === 'podium'; },
  /* Play again the way a student does: Your lookbook (Enter), then New show (Enter), back at the invite */
  async restart(pg) {
    await sleep(1200);
    await drive(pg, s => s.mode === 'invite', 20000);
    await sleep(400);
  },
};

module.exports = A;
