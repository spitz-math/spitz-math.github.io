const { chromium } = require('playwright'); const mock = require('./mock.js') /* serve the repo root on :8765 first: python3 -m http.server 8765 */;
(async () => {
  let bad = 0; const check = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
  const b = await chromium.launch(); const errs = []; let matches = 0, name = '', fails = 0;
  const pidOf = { A: 'pAAAA', B: 'pBBBB' }; let who = 'A', counted = new Set();
  const state = {
    hello: n => who === 'guest' ? { type: 'spitz-profile-hello', nonce: n, ok: false, reason: 'NOSIGNIN' } : { type: 'spitz-profile-hello', nonce: n, ok: true, pid: pidOf[who] },
    api: async q => {
      const pid = state.forcePid || pidOf[who];
      if (!state.forcePid && q.expect !== pid) return { ok: false, reason: 'WRONGSTUDENT' };
      if (q.op === 'read') return { ok: true, pid, profile: { games: { poc: { matches: who === 'A' ? counted.size : 0 } } }, name: who === 'A' ? (name || 'your school account') : 'your school account', needName: who === 'A' && !name };
      if (q.op === 'setName') { if (!/^\S+ \S\.?$/.test(q.name.trim())) return { ok: false, reason: 'NAMEFORMAT', pid }; name = 'Bobby T.'; return { ok: true, name, pid }; }
      if (q.op === 'startMatch') return { ok: true, ticket: 'T' + Date.now() + who, pid };
      if (q.op === 'finishMatch') {
        if (fails > 0) { fails--; return 'ABORT'; }
        if (counted.has(q.ticket)) return { ok: true, counted: false, reason: 'ALREADY', pid, profile: { games: { poc: { matches: counted.size } } } };
        counted.add(q.ticket); return { ok: true, counted: true, pid, profile: { games: { poc: { matches: counted.size } } } };
      }
    }
  };
  const ctx = await b.newContext(); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await mock(p, state);
  await p.goto('http://localhost:8765/arcade/profile-test/'); await p.waitForTimeout(1500);
  check('signed in, asks for a name', (await p.textContent('#who')).includes('your school account') && !(await p.$eval('#namebox', e => e.hidden)));
  await p.fill('#name', 'Bobby'); await p.click('#savename'); await p.waitForTimeout(500);
  await p.fill('#name', 'bobby t'); await p.click('#savename'); await p.waitForTimeout(500);
  check('name saved', (await p.textContent('#who')) === 'Signed in as Bobby T.');
  // live finish via helper with first send failing -> PENDING, kept, then retried on reload
  fails = 1;
  const ticket = await p.evaluate(() => SpitzProfile.startMatch());
  const r1 = await p.evaluate(t => SpitzProfile.finishMatch(t), ticket);
  check('finish while offline -> PENDING, kept on device', r1.reason === 'PENDING' && r1.saved && (await p.evaluate(() => localStorage.getItem('spitz_profile_queue_v1') || '')).includes(ticket));
  who = 'B'; await p.reload(); await p.waitForTimeout(1500);
  check('student B on same browser: own profile, A ticket not sent, still kept', (await p.textContent('#who')).includes('your school account') && counted.size === 0 && !!(await p.evaluate(() => localStorage.getItem('spitz_profile_queue_v1'))) && (await p.$$eval('.p.on', e => e.length)) === 4);
  who = 'A'; await p.reload(); await p.waitForTimeout(2000);
  check('A back: ticket sent once, queue empty, 6 open', counted.size === 1 && !(await p.evaluate(() => localStorage.getItem('spitz_profile_queue_v1'))) && (await p.$$eval('.p.on', e => e.length)) === 6);
  const r2 = await p.evaluate(t => SpitzProfile.finishMatch(t), ticket);
  check('resend of the same ticket -> ALREADY, still 1', r2.reason === 'ALREADY' && counted.size === 1 && r2.matches === 1);
  // wrong pid answer -> signs out
  state.forcePid = 'pEVIL'; const r3 = await p.evaluate(async () => { const x = await SpitzProfile.startMatch(); return [x, SpitzProfile.status]; }); state.forcePid = null;
  check('answer for another student -> no ticket, signed out', r3[0] === null && r3[1] === 'guest');
  who = 'guest'; await p.reload(); await p.waitForTimeout(1500);
  check('guest: 4 starters', (await p.textContent('#who')) === 'Playing as a guest' && (await p.$$eval('.p.on', e => e.length)) === 4);
  check('device keeps only the test label', JSON.stringify(await p.evaluate(() => Object.keys(localStorage))) === '["spitz_signin_test_device"]');
  check('no page errors', errs.length === 0);
  // stale read: the frame's read never answers, page settles guest at 9 s, student signs in by popup,
  // then the first read times out at 20 s; the newer sign-in must survive (same student and another).
  for (const [frameWho, popWho] of [['A', 'A'], ['B', 'A']]) {
    let drop = 1;
    const st = { hello: (n, mode) => ({ type: 'spitz-profile-hello', nonce: n, ok: true, pid: pidOf[mode === 'popup' ? popWho : frameWho] }),
      api: async q => { if (q.op === 'read' && drop > 0) { drop--; return { __drop: true }; }
        if (q.op === 'read') return { ok: true, pid: q.expect, profile: { games: { poc: { matches: 2 } } }, name: 'Bobby T.', needName: false };
        if (q.op === 'startMatch') return { ok: true, ticket: 'TS' + Date.now(), pid: q.expect }; } };
    const c2 = await b.newContext(); const p2 = await c2.newPage(); p2.on('pageerror', e => errs.push(e.message)); await mock(c2, st);   // context-wide, so the popup is mocked too
    await p2.goto('http://localhost:8765/arcade/profile-test/'); await p2.waitForTimeout(9600);
    const s1 = await p2.evaluate(() => SpitzProfile.status);
    await p2.evaluate(() => SpitzProfile.signIn()); await p2.waitForTimeout(1500);
    const s2 = await p2.evaluate(() => [SpitzProfile.status, SpitzProfile.matches()]);
    await p2.waitForTimeout(10500);   // past the first read's 20 s timeout
    const s3 = await p2.evaluate(async () => [SpitzProfile.status, SpitzProfile.matches(), SpitzProfile.pid, !!(await SpitzProfile.startMatch())]);
    check(`stale read (${frameWho} frame, ${popWho} popup): guest -> signed 2 -> still signed 2 with tickets`, s1 === 'guest' && s2[0] === 'signed' && s2[1] === 2 && s3[0] === 'signed' && s3[1] === 2 && s3[2] === pidOf[popWho] && s3[3] && (await p2.$$eval('.p.on', e => e.length)) === 8);
    await c2.close();
  }
  await b.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
