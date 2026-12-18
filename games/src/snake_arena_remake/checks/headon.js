// node headon.js <url> <lenHost> <lenGuest> : stage a head-on between host (id 0) and guest, report who survives
const { chromium } = require('playwright');
const [U, LH, LG] = process.argv.slice(2);
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 620 } });
 const errs = []; const h = await ctx.newPage(); h.on('pageerror', (e) => errs.push(String(e)));
 await h.goto(U + '?net=local&mp=host&room=HEDX&auto=1&bot=right&fast=1&seed=7&name=Alpha'); await h.waitForTimeout(1500);
 const g = await ctx.newPage(); g.on('pageerror', (e) => errs.push(String(e))); await g.goto(U + '?net=local&mp=join&room=HEDX&bot=right&fast=1&name=Beta');
 for (let i = 0; i < 60 && (await h.evaluate(() => __G.phase())) !== 'play'; i++) await h.waitForTimeout(300);
 await h.waitForTimeout(5000);
 for (let i = 0; i < 60 && (await h.evaluate(() => __G.phase())) !== 'play'; i++) await h.waitForTimeout(300);
 const r = await h.evaluate(async ([LH, LG]) => { const S = __G.state(); const A = S.snakes[0], B = S.snakes.find((s) => s.hum != null && s !== A);
   const tc0 = A.crashes, before = { aC: S.crashes, bC: S.pl[B.hum].crashes };
   for (const s of S.snakes) if (s !== A && s !== B) { s.x = 700; s.y = 0; s.safe = 999; }
   A.x = -6; A.y = 0; A.a = A.want = 0; A.len = +LH; A.safe = 0; A.alive = true; B.x = 6; B.y = 0; B.a = B.want = Math.PI; B.len = +LG; B.safe = 0; B.alive = true;
   for (const s of [A, B]) { s.body.length = 0; for (let i = 0; i < 40; i++) s.body.push({ x: s.x - i * 8 * Math.cos(s.a), y: s.y - i * 8 * Math.sin(s.a) }); }
   await new Promise((res) => setTimeout(res, 250));
   return { hostAlive: A.alive, guestAlive: B.alive, hostCrashes: S.crashes - before.aC, guestCrashes: S.pl[B.hum].crashes - before.bC, hostSafe: A.safe, guestSafe: B.safe, gap: Math.round(Math.hypot(A.x - B.x, A.y - B.y)) }; }, [LH, LG]);
 console.log(JSON.stringify({ case: LH + ' vs ' + LG, ...r, errs })); await b.close(); })();
