const { chromium } = require('playwright'); const mock = require('./mock.js') /* serve the repo root on :8765 first: python3 -m http.server 8765 */;
(async () => {
  const b = await chromium.launch(); const errs = []; let matches = 0, name = '', fails = 0;
  const pidOf = { A: 'pAAAA', B: 'pBBBB' }; let who = 'A', counted = new Set();
  const state = {
    hello: n => who === 'guest' ? { type: 'spitz-profile-hello', nonce: n, ok: false, reason: 'NOSIGNIN' } : { type: 'spitz-profile-hello', nonce: n, ok: true, pid: pidOf[who] },
    api: async q => {
      const pid = state.forcePid || pidOf[who];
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
  console.log('signed:', await p.textContent('#who'), '| namebox:', !(await p.$eval('#namebox', e => e.hidden)));
  await p.fill('#name', 'Bobby'); await p.click('#savename'); await p.waitForTimeout(500);
  await p.fill('#name', 'bobby t'); await p.click('#savename'); await p.waitForTimeout(500);
  console.log('named:', await p.textContent('#who'));
  // live finish via helper with first send failing -> PENDING, kept, then retried on reload
  fails = 1;
  const r1 = await p.evaluate(async () => { const t = await SpitzProfile.startMatch(); window._t = t; return SpitzProfile.finishMatch(t); });
  console.log('finish while offline:', r1.reason, 'saved', r1.saved, '| queue has it:', (await p.evaluate(() => localStorage.getItem('spitz_profile_queue_v1') || '')).includes('TA') || (await p.evaluate(() => localStorage.getItem('spitz_profile_queue_v1') || '')).length > 5);
  who = 'B'; await p.reload(); await p.waitForTimeout(1500);
  console.log('student B on same browser:', await p.textContent('#who'), '| counted so far', counted.size, '| queue kept for A:', !!(await p.evaluate(() => localStorage.getItem('spitz_profile_queue_v1'))));
  who = 'A'; await p.reload(); await p.waitForTimeout(2000);
  console.log('A back: counted', counted.size, '| queue empty:', !(await p.evaluate(() => localStorage.getItem('spitz_profile_queue_v1'))), '| roster on:', await p.$$eval('.p.on', e => e.length));
  // resend -> ALREADY, removed
  const r2 = await p.evaluate(async () => SpitzProfile.finishMatch(window._t || 'x'));
  console.log('resend:', r2.reason);
  // wrong pid answer -> signs out
  state.forcePid = 'pEVIL'; const r3 = await p.evaluate(async () => { const x = await SpitzProfile.startMatch(); return [x, SpitzProfile.status]; }); state.forcePid = null;
  console.log('answer for another student -> ticket', r3[0], 'status', r3[1]);
  who = 'guest'; await p.reload(); await p.waitForTimeout(1500);
  console.log('guest:', await p.textContent('#who'), '| on', await p.$$eval('.p.on', e => e.length));
  console.log('ls keys:', await p.evaluate(() => Object.keys(localStorage)));
  console.log('errors', errs); await b.close();
})();
