// node mptest.js <baseURL> <net> <guests> <hostBot> <guestBots,comma> [limitSec] [extra]
const { chromium } = require('playwright');
const [base, net, nG, hb, gbs, limit = '240', extra = ''] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 620 } });
  const room = net === 'local' ? 'TEST' : 'T' + 'BCDFGHJKLMNPQRSTVWXZ'[Math.floor(Math.random() * 20)] + 'BCDFGHJKLMNPQRSTVWXZ'[Math.floor(Math.random() * 20)] + 'Z';
  const pages = [], logs = [];
  const mk = async (q, tag) => {
    const p = await ctx.newPage();
    const L = { tag, errs: [], res: null, phases: [] };
    p.on('pageerror', (e) => L.errs.push(String(e)));
    p.on('console', (m) => { const t = m.text(); if (t.startsWith('SNAKE_RESULT ')) L.res = JSON.parse(t.slice(13)); else if (m.type() === 'error') L.errs.push('console: ' + t.slice(0, 200)); });
    await p.goto(base + q);
    pages.push(p); logs.push(L);
    return p;
  };
  const bots = gbs.split(',');
  await mk(`?net=${net}&mp=host&room=${room}&auto=${nG}&bot=${hb}&fast=1&seed=7&name=Hosty${extra}`, 'host');
  await new Promise((r) => setTimeout(r, 1500));
  for (let i = 0; i < +nG; i++) await mk(`?net=${net}&mp=join&room=${room}&bot=${bots[i % bots.length]}&name=Guest${i + 1}${extra}`, 'g' + (i + 1));
  const t0 = Date.now(), gaps = [];
  let lastPh = [];
  while (Date.now() - t0 < +limit * 1000) {
    const st = await Promise.all(pages.map((p) => p.evaluate(() => { const S = __G.state(); return { ph: __G.phase(), mp: __G.mp().info(), t: S && S.ticks, over: S && S.over, sn: S && S.snakes ? S.snakes.map((s) => [Math.round(s.x), Math.round(s.y), s.alive ? 1 : 0, Math.round(s.len)]) : null, me: S && S.snakes ? __G.me().id : -1 }; }).catch((e) => ({ err: String(e) }))));
    st.forEach((s, i) => { if (lastPh[i] !== s.ph) { logs[i].phases.push(((Date.now() - t0) / 1000).toFixed(1) + ':' + s.ph); lastPh[i] = s.ph; } });
    // view gap: guest's drawn head of each snake vs the host's sim right now (expected ~ speed x (lag + 120 ms))
    if (st[0].sn && st[0].ph === 'play') for (let i = 1; i < st.length; i++) if (st[i].sn && st[i].ph === 'play') {
      let d = [];
      st[0].sn.forEach((h, j) => { const g = st[i].sn[j]; if (h[2] && g[2]) d.push(Math.hypot(h[0] - g[0], h[1] - g[1])); });
      if (d.length) gaps.push(d.reduce((a, c) => a + c, 0) / d.length);
    }
    if (process.env.MID && !global.shot && Date.now() - t0 > +process.env.MID * 1000) { global.shot = 1; for (let i = 0; i < pages.length; i++) await pages[i].screenshot({ path: require('os').tmpdir() + '/snake_mid_' + i + '.png' }); }
    if (process.env.WAITSHOT && !global.ws && st[3] && st[3].ph === 'mpwait') { global.ws = 1; await pages[3].screenshot({ path: require('os').tmpdir() + '/snake_wait.png' }); }
    if (process.env.CLOSEAT && !global.cl && Date.now() - t0 > +process.env.CLOSEAT * 1000) { global.cl = 1; const ci = +(process.env.CLOSEIDX || 2); await pages[ci].close({ runBeforeUnload: true }); pages.splice(ci, 1); logs.push(logs.splice(ci, 1)[0]); }
    if (st.every((s) => s.ph === 'end')) break;
    await new Promise((r) => setTimeout(r, 700));
  }
  const notes = process.env.CLOSEIDX === '0' ? [] : await pages[0].evaluate(() => [__G.state().snakes.map((s) => s.name + (s.hum != null ? '*' : '')).join(','), document.getElementById('notice').textContent]);
  console.log('host snakes', JSON.stringify(notes));
  const fin = await Promise.all(pages.map((p) => p.evaluate(() => { const S = __G.state(); return S ? { score: S.score, place: S.place, ans: S.answered, cor: S.correct, pw: S.powers.join(''), len: Math.floor(__G.me().len), cuts: S.cuts, room: document.querySelector('.roomboard') && document.querySelector('.roomboard').textContent, again: document.getElementById('again').textContent } : null; })));
  gaps.sort((a, c) => a - c);
  console.log(JSON.stringify({ room, secs: Math.round((Date.now() - t0) / 1000), gapMedian: Math.round(gaps[gaps.length >> 1] || -1), gapP90: Math.round(gaps[Math.floor(gaps.length * 0.9)] || -1) }));
  logs.forEach((L, i) => console.log(L.tag, JSON.stringify({ fin: fin[i], res: L.res, errs: L.errs.slice(0, 4), phases: L.phases.slice(0, 40).join(' ') })));
  if (process.env.SHOT) for (let i = 0; i < pages.length; i++) await pages[i].screenshot({ path: process.env.SHOT + '_' + i + '.png' });
  await b.close();
})();
