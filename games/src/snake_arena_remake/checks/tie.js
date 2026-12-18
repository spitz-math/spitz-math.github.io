// node tie.js <url> <lenHost> <lenGuest> : stage a final-tick length tie between host and guest (local), print both results
const { chromium } = require('playwright');
const [U, LH, LG] = process.argv.slice(2);
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 620 } });
 const errs = []; const h = await ctx.newPage(); h.on('pageerror', (e) => errs.push(String(e)));
 await h.goto(U + '?net=local&mp=host&room=TIEX&auto=1&bot=right&fast=1&seed=7&name=Alpha'); await h.waitForTimeout(1500);
 const g = await ctx.newPage(); g.on('pageerror', (e) => errs.push(String(e))); await g.goto(U + '?net=local&mp=join&room=TIEX&bot=right&fast=1&name=Beta');
 await h.evaluate(([LH, LG]) => { const f = () => { const S = __G.state(); if (S && S.snakes && !S.over && S.ticks > S.duration * T.hz - 90) {
     for (const s of S.snakes) { if (s.hum === 0 || s === __G.me()) { s.len = +LH; } else if (s.hum != null) { s.len = +LG; } else s.len = Math.min(s.len, 60); s.alive = true; }
     S.score = 5000; S.streak = 0; S.powers = S.powers.map(() => 0); for (const k in S.pl) if (S.pl[k]) { S.pl[k].score = 5000; S.pl[k].streak = 0; S.pl[k].powers = S.pl[k].powers.map(() => 0); } }
   if (!S || !S.over) requestAnimationFrame(f); }; f(); }, [LH, LG]);
 for (let i = 0; i < 300 && ((await h.evaluate(() => __G.phase())) !== 'end' || (await g.evaluate(() => __G.phase())) !== 'end'); i++) await h.waitForTimeout(1000);
 await g.waitForTimeout(800);
 const rd = (p) => p.evaluate(() => { const S = __G.state(); return { score: S.score, place: S.place, bonus: S.bonus, head: document.getElementById('place').textContent, wins: [...document.querySelectorAll('.rwin')].map((x) => x.innerText.replace(/\n/g, ' ')), rows: document.querySelector('.roomboard').innerText }; });
 console.log(JSON.stringify({ case: LH + ' vs ' + LG, host: await rd(h), guest: await rd(g), errs }));
 await b.close(); })();
