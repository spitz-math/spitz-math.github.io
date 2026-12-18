const { chromium } = require('playwright');
const [U, net] = process.argv.slice(2);
(async () => { const b = await chromium.launch(); const out = {}; const errs = [];
 const room = () => 'Q' + 'BCDFGHKLMNPQRSTVWXZ'[Math.floor(Math.random() * 19)] + 'BCDFGHKLMNPQRSTVWXZ'[Math.floor(Math.random() * 19)] + 'Z';
 const pair = async (extraH, extraG) => { const ctx = await b.newContext({ viewport: { width: 1366, height: 620 } }); const r = room();
   const h = await ctx.newPage(); h.on('pageerror', e => errs.push(String(e))); await h.goto(U + `?net=${net}&mp=host&room=${r}&auto=1&seed=9&name=Host${extraH}`); await h.waitForTimeout(2000);
   const g = await ctx.newPage(); g.on('pageerror', e => errs.push(String(e))); await g.goto(U + `?net=${net}&mp=join&room=${r}&name=Gus${extraG}`);
   for (let i = 0; i < 40 && (await g.evaluate(() => __G.phase())) !== 'play'; i++) await g.waitForTimeout(500);
   return { ctx, h, g }; };
 // 1) backward jumps of your own head over a fast match with bots
 { const { ctx, h, g } = await pair('&bot=right&fast=1', '&bot=right');
   out.backJumps = await g.evaluate(() => new Promise((res) => { let last = null, back = 0, worst = 0, n = 0; const t0 = performance.now();
     const f = () => { const p = __G.me(); if (__G.phase() === 'play' && p.alive) { if (last) { const dx = p.x - last[0], dy = p.y - last[1], along = dx * Math.cos(last[2]) + dy * Math.sin(last[2]); n++; if (along < -2) { back++; worst = Math.min(worst, along); } } last = [p.x, p.y, p.a]; } else last = null;
       if (performance.now() - t0 < 60000) requestAnimationFrame(f); else res({ frames: n, back, worst: Math.round(worst) }); }; f(); }));
   await ctx.close(); }
 // 2) heading swinging away from a held key
 { const { ctx, h, g } = await pair('', '');
   out.reversals = await g.evaluate(async () => { let rev = 0, n = 0; const keys = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
     const W = { ArrowUp: -Math.PI / 2, ArrowLeft: Math.PI, ArrowDown: Math.PI / 2, ArrowRight: 0 }, dl = (a) => Math.atan2(Math.sin(a), Math.cos(a));
     for (const k of keys) { window.dispatchEvent(new KeyboardEvent('keydown', { code: k, key: k })); let prev = null; const t0 = performance.now();
       await new Promise((res) => { const f = () => { const p = __G.me(); if (p.alive && __G.phase() === 'play') { const d = Math.abs(dl(W[k] - p.a)); if (prev != null && d > prev + 0.02) rev++; prev = d; n++; } if (performance.now() - t0 < 900) requestAnimationFrame(f); else res(); }; f(); });
       window.dispatchEvent(new KeyboardEvent('keyup', { code: k, key: k })); await new Promise(r => setTimeout(r, 250)); }
     return { frames: n, reversals: rev }; });
   await ctx.close(); }
 // 3) same quick tap again right after a wall bounce
 { const { ctx, h, g } = await pair('', '');
   const id = await g.evaluate(() => __G.me().id);
   await h.evaluate((id) => { const S = __G.state(); for (const s of S.snakes) if (s.id !== id) { s.x = -600; s.y = (s.id - 3) * 60; s.body.forEach((p, i) => { p.x = -600 - i * 7; p.y = s.y; }); s.a = s.want = Math.PI; }
     const s = S.snakes[id]; s.x = 860; s.y = 0; s.a = s.want = 0; s.safe = 0; s.body.forEach((p, i) => { p.x = 860 - i * 7; p.y = 0; }); }, id);
   await g.keyboard.press('ArrowRight'); await g.waitForTimeout(1200);
   const afterBounce = await h.evaluate((id) => __G.state().snakes[id].want, id);
   await g.keyboard.press('ArrowRight'); await g.waitForTimeout(500);
   const afterTap = await h.evaluate((id) => __G.state().snakes[id].want, id);
   out.repeatTap = { afterBounce: +afterBounce.toFixed(2), afterSecondTap: +afterTap.toFixed(2), ok: Math.abs(afterTap) < 0.01 };
   await ctx.close(); }
 // 4) Ctrl cancels restart (solo)
 { const ctx = await b.newContext({ viewport: { width: 1366, height: 620 } }); const p = await ctx.newPage(); await p.goto(U + '?set=mult&seed=5'); await p.waitForTimeout(600); await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
   await p.keyboard.press('Shift+KeyR'); await p.waitForTimeout(400); await p.keyboard.press('Control'); await p.waitForTimeout(300); await p.keyboard.press('Shift+KeyR'); await p.waitForTimeout(300);
   out.ctrlCancels = (await p.evaluate(() => __G.state().ticks)) > 60; await ctx.close(); }
 console.log(net, JSON.stringify(out), errs.slice(0, 3)); await b.close(); })();
