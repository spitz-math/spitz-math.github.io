// Fit Check account tests: real Code.gs (in Node) behind the real profile.js, synthetic school accounts.
// node acct_test.js <site repo>   (serve the site repo on :8765 first)
const { chromium } = require('playwright');
const site = process.argv[2];
const mock = require(site + '/tools/profiles/test/mock.js');
const gas = require('./gasvm.js')(site + '/tools/profiles/apps_script/Code.gs');
const URL = 'http://localhost:8765/games/fit_check_private.html?set=mult&accounts=1';
let bad = 0; const check = (n, c, extra) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); if (!c) bad++; };
const A = 'avery.test@school.org', B = 'blake.test@school.org';

async function device(b, name) {
  const d = { who: A, drop: null }; const ctx = await b.newContext({ viewport: { width: 1366, height: 620 } });
  const p = await ctx.newPage(); d.errs = []; p.on('pageerror', e => d.errs.push(e.stack.split('\n').slice(0, 2).join(' | ')));
  const st = gas.device(() => d.who); st.drop = q => d.drop && d.drop(q);
  await mock(p, st); d.p = p; d.ctx = ctx; d.name = name; return d;
}
const S = p => p.evaluate(() => ({ mode, round, stars: account && account.stars, issues: account && account.issues.length, notice: statusText(), status: window.SpitzProfile && SpitzProfile.status }));
async function waitFor(p, fn, ms = 20000) { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await p.waitForTimeout(200); } return false; }
async function open(d) { await d.p.goto(URL); await waitFor(d.p, () => typeof mode !== 'undefined' && mode === 'invite' && !/Session only · Reload/.test(statusText()) || (window.SpitzProfile && SpitzProfile.status === 'guest'), 15000); await d.p.waitForTimeout(500); }
// Play one look (from wherever) until the look is credited: answers per strategy, skilled shots.
async function playLook(p, answer = '1') {
  if (['podium', 'book'].includes(await p.evaluate(() => mode))) { await p.goto(URL); await waitFor(p, () => typeof mode !== 'undefined' && mode === 'invite' && (!window.SpitzProfile || SpitzProfile.status !== 'checking'), 15000); await p.waitForTimeout(800); }
  const r0 = await p.evaluate(() => round);
  for (let i = 0; i < 400; i++) {
    const s = await p.evaluate(() => ({ mode, round }));
    if (s.round !== r0 && s.mode === 'style') return true;
    // A student restyles each look (stars need it): one swap the live score guide shows.
    if (s.mode === 'style' && await p.evaluate(() => { if (window.__styled === showID + ':' + round) return false; window.__styled = showID + ':' + round; const e = fitNote38(); if (e) { replaceLook(e.v.slice()); page(0); } return true; })) { await p.waitForTimeout(200); continue; }
    if (s.mode === 'scores' && i > 5) { await p.keyboard.press('Enter'); await p.waitForTimeout(400); const s2 = await p.evaluate(() => ({ mode, round })); if (s2.round !== r0 || s2.mode !== 'scores') continue; }
    if (s.mode === 'run') { const ok = await p.evaluate(() => !used && Math.abs(position - target[beat]) < 0.05); if (ok) await p.keyboard.press(' '); await p.waitForTimeout(25); continue; }
    if (s.mode === 'card') { await p.keyboard.press(answer === 'right' ? String(1 + await p.evaluate(() => [...document.querySelectorAll('#answers button')].findIndex(b => 0) )) : answer); await p.waitForTimeout(300); continue; }
    if (['podium', 'book'].includes(s.mode)) return true;
    if (s.mode === 'perk') await p.keyboard.press('1');
    await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  }
  return false;
}
const server = as => gas.progress(as);

(async () => {
  const b = await chromium.launch();
  // 1. guest: nothing saved anywhere
  const g = await device(b, 'G'); g.who = '';
  await g.p.goto(URL); await g.p.waitForTimeout(11000);
  let s = await S(g.p); check('guest: session only', s.status === 'guest' && /Session only/.test(s.notice), s);
  await playLook(g.p);
  s = await S(g.p); check('guest: look credited in session', s.stars > 0, s);
  const keys = await g.p.evaluate(() => Object.keys(localStorage)); check('guest: no career on the device', !keys.some(k => /fit|career|profile_queue/i.test(k)), keys);
  await g.ctx.close();

  // 2. A on device X: play a look, saved to account, reload restores
  const X = await device(b, 'X'); await open(X);
  s = await S(X.p); check('A signs in: account connected, new career', s.status === 'signed' && /connected/.test(s.notice) && s.stars === 0, s);
  await playLook(X.p); await X.p.waitForTimeout(1500);
  s = await S(X.p); let sv = server(A);
  check('A look 1 saved to account', sv.rev >= 1 && sv.data && sv.data.stars === s.stars && sv.data.issues.length === 1 && /Saved/.test(s.notice), { s, rev: sv.rev, st: sv.data && sv.data.stars });
  const xKeys = await X.p.evaluate(() => Object.keys(localStorage)); check('signed in: still no career on the device', !xKeys.some(k => /fit|career/i.test(k)), xKeys);
  const starsA1 = s.stars;
  await open(X); s = await S(X.p); check('reload restores A career', s.stars === starsA1 && s.issues === 1, s);

  // 3. interrupted save: drop the save call, notice says unsaved, the next save carries it
  X.drop = q => q.op === 'saveProgress';
  await playLook(X.p); await X.p.waitForTimeout(23000);   // profile.js waits 20 s for a dropped call
  s = await S(X.p); sv = server(A);
  check('dropped save: student told (retrying), server unchanged', /Retrying/.test(s.notice) && sv.data.stars === starsA1, { notice: s.notice, server: sv.data.stars });
  X.drop = null;
  await playLook(X.p); await X.p.waitForTimeout(1500);
  s = await S(X.p); sv = server(A);
  check('next save carries the missed look too', sv.data.stars === s.stars && sv.data.issues.length === 3 && sv.data.count === 3, { local: s.stars, server: sv.data.stars, issues: sv.data.issues.length });

  // 3b. lost reply AFTER the server applied the save: never counted twice
  { const once = () => { let n = 0; return q => q.op === 'saveProgress' && n++ === 0 ? 'after' : null; };
    X.drop = once();
    await playLook(X.p); await X.p.waitForTimeout(22000);
    let a1 = server(A).data, l1 = await S(X.p);
    check('lost reply: applied once on the server', a1.stars === l1.stars && a1.issues.length === l1.issues, { server: a1.stars, local: l1.stars, cov: a1.issues.length });
    await playLook(X.p); await X.p.waitForTimeout(2000);
    let a2 = server(A).data, l2 = await S(X.p);
    check('lost reply then next look: server = page, no doubled stars or covers', a2.stars === l2.stars && a2.issues.length === l2.issues && a2.count === a2.issues.length, { server: a2.stars, local: l2.stars, cov: a2.issues.length, count: a2.count });
    // final look of a visit with a lost reply: background retry resolves it, nothing doubles
    const rev0 = server(A).rev;
    X.drop = once(); await playLook(X.p); await X.p.waitForTimeout(21000);
    const mid = await S(X.p);
    check('lost reply: student sees "retrying", not "failed"', /Retrying/.test(mid.notice), mid.notice);
    await X.p.waitForTimeout(18000);
    let a3 = server(A).data, l3 = await S(X.p), rev3 = server(A).rev;
    check('lost reply on the last save: background resend is a dup, totals match', a3.stars === l3.stars && a3.issues.length === l3.issues, { server: a3.stars, local: l3.stars });
    check('...one save for one look (rev +1) and the notice says Saved', rev3 === rev0 + 1 && /Saved/.test(l3.notice), { rev0, rev3, notice: l3.notice });
    // second device saves in between
    X.drop = once(); await playLook(X.p); await X.p.waitForTimeout(22000);
    const Z = await device(b, 'Z'); await open(Z); const zStart = (await S(Z.p)).stars; await playLook(Z.p); await Z.p.waitForTimeout(2000); const zGain = (await S(Z.p)).stars - zStart;
    const afterZ = server(A).data;
    await playLook(X.p); await X.p.waitForTimeout(2500);
    let a4 = server(A).data, l4 = await S(X.p), g4 = a4.stars - afterZ.stars;
    const xLook = (await X.p.evaluate(() => account.issues[0].s)) | 0;
    check('lost reply + second device in between: Z look kept, X look added once', g4 === xLook && xLook > 0 && a4.issues.length === afterZ.issues.length + 1 && a4.count === a4.issues.length && afterZ.issues.some(x => a4.issues.some(y => y.uid === x.uid)) && zGain > 0, { xLook, afterZ: afterZ.stars, server: a4.stars, local: l4.stars, zGain, cov: [afterZ.issues.length, a4.issues.length] });
    check('...and this page agrees after reload', (await (async () => { await open(X); return (await S(X.p)).stars; })()) === a4.stars);
    await Z.ctx.close();
    // favourite-only update with a lost reply
    await open(X); const f0 = server(A).data;
    X.drop = once(); await X.p.evaluate(() => { account.issues[1].fav = true; saveCareer(); }); await X.p.waitForTimeout(22000);
    await X.p.evaluate(() => { account.issues[2].fav = true; saveCareer(); }); await X.p.waitForTimeout(2500);
    let f1 = server(A).data;
    check('favourite-only saves with a lost reply: both favourites kept, stars unchanged', f1.stars === f0.stars && f1.issues[1].fav && f1.issues[2].fav && f1.issues.length === f0.issues.length, { stars: [f0.stars, f1.stars] });
    X.drop = null; }
  sv = server(A); const starsA3 = sv.data.stars;

  // 4. identity switch on the same device mid-session: B takes over; nothing crosses
  X.who = B;
  await playLook(X.p).catch(() => {}); await X.p.waitForTimeout(3000);
  await waitFor(X.p, () => typeof mode !== 'undefined' && window.SpitzProfile && SpitzProfile.status === 'signed', 20000);
  await X.p.waitForTimeout(1500);
  s = await S(X.p); const svA = server(A), svB = server(B);
  check('switch to B: A not overwritten, B not given A career', svA.data.stars === starsA3 && (!svB.data || svB.data.stars < starsA3) && (s.stars || 0) < starsA3, { A: svA.data.stars, B: svB.data && svB.data.stars, page: s.stars, status: s.status });
  await open(X); s = await S(X.p); check('reload as B: B own career', s.status === 'signed' && (s.stars || 0) === ((server(B).data || {}).stars || 0), s);

  // 5. two devices, same student A: both play a look from the same start; both looks kept
  X.who = A; await open(X); const Y = await device(b, 'Y'); await open(Y);
  const before = server(A).data;
  await Promise.all([playLook(X.p), playLook(Y.p)]); await X.p.waitForTimeout(2500);
  const after = server(A).data, sx = await S(X.p), sy = await S(Y.p);
  check('two devices: both looks counted (stars add up, covers kept)', after.stars === before.stars + (sx.stars - before.stars) + (sy.stars - before.stars) && after.issues.length === before.issues.length + 2 && after.count === before.count + 2,
    { before: before.stars, X: sx.stars, Y: sy.stars, server: after.stars, issues: after.issues.length });
  await open(Y); s = await S(Y.p); check('device Y reload shows merged career', s.stars === after.stars && s.issues === after.issues.length, s);

  // 5b. writing stopped (server answers STALE with an invalid career), then another student signs in: page clears
  { X.who = A; await open(X);
    const ix = gas.rows.progress.findIndex(r => String(r[0]).startsWith(gas.pidFor(A) + '|'));
    const keep = gas.rows.progress[ix][1]; const rec = JSON.parse(keep); rec.rev++; rec.data.stars = -1; gas.rows.progress[ix][1] = JSON.stringify(rec);
    await playLook(X.p); await X.p.waitForTimeout(2500);
    s = await S(X.p); check('invalid STALE: writing stops, student told', /failed/.test(s.notice), s.notice);
    const aStars = s.stars;
    X.who = B; await X.p.evaluate(() => SpitzProfile.loadProgress('fit_check')).catch(() => {});
    await X.p.waitForTimeout(1500);
    await waitFor(X.p, () => typeof mode !== 'undefined' && mode === 'invite' && window.SpitzProfile && SpitzProfile.status !== 'checking', 20000);
    s = await S(X.p);
    check('...then B signs in: A career cleared from the page, B own career', s.status === 'signed' && s.stars !== aStars && (s.stars || 0) === ((server(B).data || {}).stars || 0) && !/failed/.test(s.notice), s);
    gas.rows.progress[ix][1] = keep; }

  // 6. bad stored career: fail closed (session only), server record not overwritten
  const ix = gas.rows.progress.findIndex(r => String(r[0]).startsWith(gas.pidFor(A) + '|'));
  if (ix > 0) { const keep = gas.rows.progress[ix][1]; const rec = JSON.parse(keep); rec.data.stars = -5; gas.rows.progress[ix][1] = JSON.stringify(rec);
    X.who = A; await open(X); s = await S(X.p);
    check('invalid saved career: not loaded, play continues session only', /unavailable/.test(s.notice), s);
    await playLook(X.p); await X.p.waitForTimeout(1500);
    check('...and the bad record is left for repair, not overwritten', JSON.parse(gas.rows.progress[ix][1]).data.stars === -5);
    gas.rows.progress[ix][1] = keep; } else check('A record exists for corrupt test', false);

  for (const d of [X, Y]) check('no page errors on ' + d.name, d.errs.length === 0, d.errs);
  await b.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
