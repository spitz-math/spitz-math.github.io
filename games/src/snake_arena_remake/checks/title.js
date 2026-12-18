// node title.js <url>: title layout + keyboard/mouse paths at Chromebook sizes
const { chromium } = require('playwright');
const U = process.argv[2];
(async () => { const b = await chromium.launch(); const out = [];
 for (const vp of [[1366, 620], [1093, 496]]) { const r = { vp: vp.join('x'), errs: [] };
  const fresh = async () => { const ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] } }); const p = await ctx.newPage(); p.on('pageerror', (x) => r.errs.push(String(x))); await p.goto(U + '?set=mult'); await p.waitForTimeout(700); return [ctx, p]; };
  let [c, p] = await fresh();
  Object.assign(r, await p.evaluate(() => { const R = (id) => { const g = document.getElementById(id).getBoundingClientRect(); return [g.x, g.y, g.width, g.height].map(Math.round); }; const g = R('sn-go'), m = R('sn-mp'); return { go: g, mp: m, name: R('name'), sameRow: Math.abs(g[1] + g[3] / 2 - m[1] - m[3] / 2) < 6, inView: m[0] + m[2] <= innerWidth && m[1] + m[3] <= innerHeight }; }));
  await p.screenshot({ path: require('os').tmpdir() + '/snake_title_' + vp[0] + '.png' });
  await p.fill('#name', 'Tess T'); await p.focus('#name'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); const foc = await p.evaluate(() => document.activeElement.id); await p.keyboard.press('Enter'); await p.waitForTimeout(400); r.tab2Enter = foc + ' -> ' + await p.evaluate(() => __G.phase()); await c.close();
  [c, p] = await fresh(); await p.fill('#name', 'Tess T'); await p.focus('#name'); await p.keyboard.press('Enter'); await p.waitForTimeout(400); r.enterInName = await p.evaluate(() => __G.phase()); await c.close();
  [c, p] = await fresh(); await p.click('#sn-mp'); await p.waitForTimeout(300); r.clickFriends = await p.evaluate(() => __G.phase()); await p.click('#lobby .back').catch(() => {}); await c.close();
  [c, p] = await fresh(); await p.click('#sn-go'); await p.waitForTimeout(400); r.clickStart = await p.evaluate(() => __G.phase()); await c.close();
  out.push(r); }
 console.log(JSON.stringify(out)); await b.close(); })();
