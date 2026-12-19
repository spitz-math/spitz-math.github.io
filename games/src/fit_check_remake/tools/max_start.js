// Regression (ChatGPT review seq 9): a look must never start at a perfect 85 style score, so a restyle can always earn stars.
// For every theme: climb the outfit to 85 for that theme, make it the next look's theme, start the look; the look must
// start below 85 and an improving swap must exist. [SEED=n] node max_start.js  (serve the site repo on :8765)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 620 } }); const errs = [];
  if (process.env.SEED) await p.addInitScript(seed => { let s = seed; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }, +process.env.SEED);   // SEED=15 or 17: the rare First Bell -> Front Row start (pre-existing, see README)
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/games/fit_check_private.html?set=mult'); await p.waitForTimeout(2500);
  for (let i = 0; i < 40 && await p.evaluate(() => mode !== 'style'); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(250); }
  const rows = await p.evaluate(() => {
    account.stars = 2000;   // whole wardrobe, so 85 is reachable for every theme
    const out = [];
    for (const T of themes) {
      schedule[round] = T;
      const W = [13,13,13,9,3,3,3,3,3,10,10,8,3,3,3,10,10,10,4,10,7,3,3,10,6,10];
      const sc = v => { try { return tally(v, 0, 0).points; } catch (e) { return -1; } };
      for (let pass = 0; pass < 6; pass++) { let moved = false;
        for (let i = 0; i < 26; i++) { if (i === 11 || i === 9 || i === 10) continue;
          for (let j = 0; j < W[i]; j++) { const v = fit.slice(); v[i] = j; if (sc(v) > sc(fit)) { fit = v; moved = true; } } }
        for (let i = 0; i < 26 && sc(fit) < 85; i++) for (let k = i + 1; k < 26; k++) { if ([9,10,11].includes(i) || [9,10,11].includes(k)) continue;
          for (let a = 0; a < W[i]; a++) for (let c = 0; c < W[k]; c++) { const v = fit.slice(); v[i] = a; v[k] = c; if (sc(v) > sc(fit)) { fit = v; moved = true; } } }
        if (!moved || sc(fit) >= 85) break; }
      // brute force the 3 garments + 3 dyes if single swaps stall below 85
      const climbed = tally(fit, 0, 0).points;
      if (climbed < 85) { out.push({ theme: T[0], climbed, skipped: true }); continue; }
      const nextT = T;   // the next look's theme is one this outfit already maxes (e.g. Late Show look carried into Jet Set)
      if (!nextT) { out.push({ theme: T[0], climbed, noOtherMax: true }); continue; }
      schedule = [schedule[0], schedule[1], schedule[2]]; schedule[round] = nextT;
      const before = nextT[0]; prep();
      out.push({ maxed: before, started: schedule[round][0], start: tally(fit, 0, 0).points, canImprove: !!fitNote38() || W.some((w, i) => ![9, 10, 11].includes(i) && Array.from({ length: w }, (_, j) => { const v = fit.slice(); v[i] = j; return sc(v); }).some(x => x > tally(fit, 0, 0).points)), untouchedGain: styledGain(), line: starsLine() });
    }
    return out;
  });
  let bad = 0;
  for (const r of rows) {
    if (r.skipped || r.noOtherMax) { console.log('SKIP', JSON.stringify(r)); continue; }
    const ok = r.start < 85 && r.started !== r.maxed && r.canImprove && r.untouchedGain === 0 && /Beat/.test(r.line);
    console.log((ok ? 'PASS ' : 'FAIL ') + JSON.stringify(r)); if (!ok) bad++;
  }
  console.log(errs.length ? 'page errors ' + JSON.stringify(errs) : 'no page errors'); if (errs.length) bad++;
  console.log(bad ? bad + ' failed' : 'all passed'); await b.close(); process.exit(bad ? 1 : 0);
})();
