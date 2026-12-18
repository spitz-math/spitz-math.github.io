// node crown.js <url>: host and guest tied at the top in Act 2+; both should earn crown points
const { chromium } = require('playwright');
const U = process.argv[2];
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 620 } });
 const h = await ctx.newPage(); await h.goto(U + '?net=local&mp=host&room=CRWX&auto=1&bot=right&fast=1&seed=7&name=Alpha'); await h.waitForTimeout(1500);
 const g = await ctx.newPage(); await g.goto(U + '?net=local&mp=join&room=CRWX&bot=right&fast=1&name=Beta');
 for (let i = 0; i < 200 && !(await h.evaluate(() => { const S = __G.state(); return S && S.act >= 1 && __G.phase() === 'play'; })); i++) await h.waitForTimeout(300);
 const r = await h.evaluate(async () => { const S = __G.state(), A = S.snakes[0], B = S.snakes.find((s) => s.hum != null && s !== A), R = S.pl[B.hum];
   const s0 = [S.score, R.score]; let t0 = S.ticks;
   await new Promise((res) => { const f = () => { for (const s of S.snakes) if (s !== A && s !== B) s.len = Math.min(s.len, 50); A.len = B.len = 300.5; A.alive = B.alive = true; A.safe = B.safe = 99; if (S.ticks - t0 < 240 && __G.phase() === 'play') requestAnimationFrame(f); else res(); }; f(); });
   return { ticks: S.ticks - t0, hostGain: S.score - s0[0], guestGain: R.score - s0[1] }; });
 console.log(JSON.stringify(r)); await b.close(); })();
