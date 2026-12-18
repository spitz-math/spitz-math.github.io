// node layout.js <url> : 4-player local match, then restage the host's friends results in crowded variants and check nothing leaves the window
const { chromium } = require('playwright');
const U = process.argv[2];
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 620 } });
 const errs = []; const h = await ctx.newPage(); h.on('pageerror', (e) => errs.push(String(e)));
 await h.goto(U + '?net=local&mp=host&room=LAYX&auto=3&bot=right&fast=1&seed=7&name=Hosty'); await h.waitForTimeout(1500);
 for (let i = 1; i <= 3; i++) { const g = await ctx.newPage(); g.on('pageerror', (e) => errs.push(String(e))); await g.goto(U + '?net=local&mp=join&room=LAYX&bot=right&fast=1&name=G' + i); }
 for (let i = 0; i < 300 && (await h.evaluate(() => __G.phase())) !== 'end'; i++) await h.waitForTimeout(1000);
 const res = []; let worst = null;
 for (const vp of [[1366, 620], [1093, 496]]) { await h.setViewportSize({ width: vp[0], height: vp[1] }); await h.waitForTimeout(300);
  for (const nm of [5, 12, 20]) for (const pw of [0, 4, 10]) for (const place of [1, 4, 6]) for (const tie of [0, 1]) {
   const r = await h.evaluate(async ([nm, pw, place, tie]) => { const S = __G.state(); let k = 0;
     for (const s of S.snakes) if (s.hum != null) { s.name = ('Wwwwwwwwwwwwwwwwwwwwww' + k++).slice(0, nm - 1) + k; if (tie) s.len = 100; }
     S.powers = S.powers.map((_, i) => (i < pw ? 1 + (i % 2) : 0)); S.place = place; S.bonus = 12345; S.score = tie ? 12950 : S.score; if (tie) for (const k in S.pl) if (S.pl[k]) S.pl[k].score = 12950;
     endScreen(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const a = document.querySelector('#end article').getBoundingClientRect(), p = document.getElementById('place').getBoundingClientRect(), g = document.getElementById('again').getBoundingClientRect();
     return { top: Math.round(Math.min(p.top, a.top)), bot: Math.round(Math.min(innerHeight - g.bottom, innerHeight - a.bottom)), left: Math.round(a.left), right: Math.round(innerWidth - a.right), place: document.getElementById('place').textContent, wins: [...document.querySelectorAll('.rwin b')].map((x) => x.textContent), tf: document.querySelector('#end article').style.transform }; }, [nm, pw, place, tie]);
   r.case = vp.join('x') + ` name${nm} pw${pw} #${place} tie${tie}`; res.push(r);
   if (r.top < 0 || r.bot < 0 || r.left < 0 || r.right < 0) worst = r;
   if (nm === 20 && pw === 10 && place === 4 && tie === 1) await h.screenshot({ path: require('os').tmpdir() + '/snake_lay_' + vp[0] + '.png' });
  } }
 const bad = res.filter((r) => r.top < 0 || r.bot < 0 || r.left < 0 || r.right < 0);
 console.log(JSON.stringify({ cases: res.length, crossingEdge: bad.length, minTop: Math.min(...res.map((r) => r.top)), minBottom: Math.min(...res.map((r) => r.bot)), scaled: res.filter((r) => r.tf).length, sampleTie: res.find((r) => r.case.includes('tie1')), worst, errs }));
 await b.close(); })();
