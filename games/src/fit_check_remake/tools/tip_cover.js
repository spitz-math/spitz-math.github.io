// Tip coverage (ChatGPT review 12-19 seq 5): for random careers, themes and outfits, the fitting tip must not come back
// empty while any single unlocked change (clothing, dye, extra) would raise the style score, and every tip must be a
// legal outfit (trim32 leaves it unchanged) that scores what it says. node tip_cover.js [n=600]  (serve the site repo on :8765)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 620 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/games/' + (process.env.PG || 'fit_check_private.html') + '?set=mult'); await p.waitForTimeout(2500);
  for (let i = 0; i < 40 && await p.evaluate(() => mode !== 'style'); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(250); }
  const r = await p.evaluate(n => {
    const W = [13,13,13,9,3,3,3,3,3,10,10,8,3,3,3,10,10,10,4,10,7,3,3,10,6,10];
    let s = 99; const rnd = k => { s = (s * 16807) % 2147483647; return s % k; };
    const out = { cases: 0, tips: 0, pair: 0, extra: 0, missed: [], illegal: [], wrongPts: 0 };
    for (let c = 0; c < n; c++) {
      account.stars = [0, 30, 100, 169, 360, 600, 900, 1080][rnd(8)];
      schedule[round] = themes[rnd(themes.length)];
      const v = fit.slice(); v[11] = rnd(2) ? 6 : 0;
      for (const i of [0,1,2,3,4,5,6,7,8,15,16,17,18,19,20,21,22,23,24,25]) v[i] = rnd(W[i]);
      fit = trim32(v);
      const base = tally(fit, 0, 0).points; out.cases++;
      const e = fitNote38(rnd(2) === 1);
      // any single legal change that helps?
      let helps = null;
      for (const i of [0,1,2,4,5,6,7,8,15,16,17,24]) for (let j = 0; j < W[i]; j++) {
        if (j === fit[i] || !(need32(i, j) <= account.stars)) continue;
        const u = fit.slice(); u[i] = j; if (JSON.stringify(trim32(u.slice())) !== JSON.stringify(u)) continue;
        if (tally(u, 0, 0).points > base) { helps = [i, j]; break; }
      }
      if (e) { out.tips++; if (/ and /.test(e.text)) out.pair++; if (/^Add /.test(e.text)) out.extra++;
        if (JSON.stringify(trim32(e.v.slice())) !== JSON.stringify(e.v)) out.illegal.push(e.text);
        if (tally(e.v, 0, 0).points !== e.pts || e.pts <= base) out.wrongPts++; }
      else if (helps) out.missed.push({ stars: account.stars, theme: schedule[round][0], helps });
    }
    return out;
  }, +process.argv[2] || 600);
  const ok = !r.missed.length && !r.illegal.length && !r.wrongPts && !errs.length;
  console.log(JSON.stringify({ ...r, missed: r.missed.slice(0, 5), missedN: r.missed.length, errs }));
  console.log(ok ? 'all passed' : 'FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})();
