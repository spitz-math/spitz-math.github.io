// node flood.js <url> : counts guest 'in' messages while holding each arrow for 2 s (local channel)
const { chromium } = require('playwright');
const U = process.argv[2];
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 620 } });
 await ctx.addInitScript(() => { const P = BroadcastChannel.prototype.postMessage; window.__inN = 0; BroadcastChannel.prototype.postMessage = function (m) { try { if (JSON.stringify(m).includes('"in"')) window.__inN++; } catch (e) {} return P.call(this, m); }; });
 const h = await ctx.newPage(); await h.goto(U + '?net=local&mp=host&room=FLDX&auto=1&seed=9&name=Host'); await h.waitForTimeout(1200);
 const g = await ctx.newPage(); await g.goto(U + '?net=local&mp=join&room=FLDX&name=Gus'); await g.waitForTimeout(5500);
 const out = {};
 for (const k of ['ArrowDown', 'ArrowLeft', 'ArrowUp']) { const n0 = await g.evaluate(() => window.__inN); await g.keyboard.down(k); await g.waitForTimeout(2000); await g.keyboard.up(k); out[k] = (await g.evaluate(() => window.__inN)) - n0; await g.waitForTimeout(300); }
 // key auto-repeat: a held key on a Chromebook fires repeat keydowns ~30/s; must not add sends
 { const n0 = await g.evaluate(() => window.__inN); await g.evaluate(async () => { const k = 'ArrowRight'; window.dispatchEvent(new KeyboardEvent('keydown', { code: k, key: k })); for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 33)); window.dispatchEvent(new KeyboardEvent('keydown', { code: k, key: k, repeat: true })); } window.dispatchEvent(new KeyboardEvent('keyup', { code: k, key: k })); }); out.autoRepeatRight = (await g.evaluate(() => window.__inN)) - n0; }
 console.log(JSON.stringify({ sendsPer2sHold: out, phase: await g.evaluate(() => __G.phase()) }));
 await b.close(); })();
