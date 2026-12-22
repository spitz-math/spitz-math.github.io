// Node-only simulation of fc_accounts.js against the real Code.gs (no browser): lost replies, second device.
const gas = require('./gasvm.js')(process.argv[2]);
const A = 'avery.sim@school.org';
function host() {
  const st = gas.device(() => A); let dropNext = false;
  const ls = []; const P = { status: 'signed', pid: gas.pidFor(A), onChange(f) { ls.push(f); }, init: async () => 'signed',
    loadProgress: g => st.api({ expect: P.pid, op: 'loadProgress', game: g }),
    saveProgress: async (g, rev, data, id) => { const q = { expect: P.pid, op: 'saveProgress', game: g, rev, data, id }; if (dropNext) { dropNext = false; await st.api(q); return { ok: false, reason: 'OFFLINE' }; } return st.api(q); } };
  const win = { SpitzProfile: P }; global.window = win; global.location = { hostname: 'localhost', search: '?accounts=1' };
  delete require.cache[require.resolve('../source/fc_accounts.js')]; require('../source/fc_accounts.js');
  return { acc: win.fitCheckAccounts, P, drop() { dropNext = true; }, signOut() { P.status = 'guest'; P.pid = ''; ls.forEach(f => f(P)); } };
}
const look = (c, uid) => { c.stars += 9; c.count++; c.issues.unshift({ uid, num: c.count, t: 0, i: 0, points: 50, v: [], fav: false, s: 9 }); };
const fresh = () => ({ careerVersion: 2, stars: 0, shows: 0, count: 0, best: 0, issues: [], pieces: [] });
let bad = 0; const t = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' ' + JSON.stringify(x) : '')); if (!c) bad++; };
const srv = () => gas.progress(A).data;
(async () => {
  global.setTimeout = (f) => 0;   // no background timer in the sim; resends happen on the next save
  const X = host(); const bx = await X.acc.open(() => {}); let cx = (await bx.load()) || fresh();
  look(cx, 'x1'); t('x1 saved', await bx.save(cx) && srv().stars === 9);
  look(cx, 'x2'); X.drop(); t('x2 lost reply', !(await bx.save(cx)) && srv().stars === 18);
  const Y = host(); const by = await Y.acc.open(() => {}); let cy = await by.load(); t('Y loads 18', cy.stars === 18);
  look(cy, 'y1'); t('y1 saved', await by.save(cy) && srv().stars === 27);
  look(cx, 'x3'); const ok = await bx.save(cx); const s = srv();
  t('x3 after lost x2 and y1: 36, 4 covers', ok && s.stars === 36 && s.issues.length === 4 && s.count === 4, { ok, stars: s.stars, cov: s.issues.map(i => i.uid) });
  // background-style resend first, then the other device saves, then the next look
  look(cx, 'x4'); X.drop(); await bx.save(cx);                 // 45 on server, reply lost
  await bx.save(cx);                                            // resend: dup
  const Z = host(); const bz = await Z.acc.open(() => {}); let cz = await bz.load(); look(cz, 'z1'); await bz.save(cz);   // 54
  look(cx, 'x5'); const ok2 = await bx.save(cx); const s2 = srv();
  t("resend before other device, then next look: 63, 7 covers", ok2 && s2.stars === 63 && s2.issues.length === 7 && s2.count === 7, { stars: s2.stars, cov: s2.issues.map(i => i.uid) });

  // ---- v4: save-id history rollover (40 ops) must not count a look twice ----
  { const fresh2 = () => { const k = 'roll.' + Math.random().toString(36).slice(2) + '@school.org'; return k; };
    const who = fresh2(); const mk = () => { const st = gas.device(() => who); let drop = false; const ls = [];
      const P = { status: 'signed', pid: gas.pidFor(who), onChange(f) { ls.push(f); }, init: async () => 'signed',
        loadProgress: g => st.api({ expect: P.pid, op: 'loadProgress', game: g }),
        saveProgress: async (g, rev, data, id) => { const q = { expect: P.pid, op: 'saveProgress', game: g, rev, data, id }; if (drop) { drop = false; await st.api(q); return { ok: false, reason: 'OFFLINE' }; } return st.api(q); } };
      global.window = { SpitzProfile: P }; delete require.cache[require.resolve('../source/fc_accounts.js')]; require('../source/fc_accounts.js');
      return { acc: global.window.fitCheckAccounts, P, ls, drop() { drop = true; } }; };
    const rs = () => gas.progress(who).data;
    for (const n of [0, 1, 39, 40, 41, 80]) {
      const X = mk(); const bx = await X.acc.open(() => {}); let cx = (await bx.load()) || fresh();
      const start = cx.stars, cov0 = cx.issues.length;
      look(cx, 'r' + n + 'a'); X.drop(); await bx.save(cx);                       // applied, reply lost
      const Y = mk(); const by = await Y.acc.open(() => {}); let cy = await by.load();
      for (let i = 0; i < n; i++) { cy.issues[i % cy.issues.length].fav = !cy.issues[i % cy.issues.length].fav; await by.save(cy); }
      look(cx, 'r' + n + 'b'); await bx.save(cx);
      const sv = rs();
      t('rollover ' + n + ' other saves: 2 looks = +18 stars, +2 covers', sv.stars === start + 18 && sv.issues.length === cov0 + 2, { stars: sv.stars - start, cov: sv.issues.length - cov0 });
    }
    // shows count once too (third look carries the show)
    { const X = mk(); const bx = await X.acc.open(() => {}); let cx = await bx.load(); const sh = cx.shows, st0 = cx.stars;
      cx.stars += 9; cx.shows++; cx.count++; cx.issues.unshift({ uid: 'show1', num: cx.count, t: 0, i: 2, points: 50, v: [], fav: false, s: 9 });
      X.drop(); await bx.save(cx);
      const Y = mk(); const by = await Y.acc.open(() => {}); let cy = await by.load(); for (let i = 0; i < 45; i++) { cy.issues[0].fav = !cy.issues[0].fav; await by.save(cy); }
      look(cx, 'show1b'); await bx.save(cx); const sv = rs();
      t('rollover: show counted once', sv.shows === sh + 1 && sv.stars === st0 + 18, { shows: sv.shows - sh, stars: sv.stars - st0 }); }
  }
  // ---- v4: two devices each fill 60 favourites; merged shelf keeps the caps ----
  { const m = window.fitCheckAccounts.merge;
    const base = fresh(); for (let i = 0; i < 120; i++) { base.count++; base.issues.push({ uid: 'c' + i, num: 120 - i, t: 0, i: 0, points: 1, v: [], fav: false, s: 1 }); }
    const sx = JSON.parse(JSON.stringify(base)), lx = JSON.parse(JSON.stringify(base));
    for (let i = 0; i < 60; i++) sx.issues[i].fav = true;          // device 1 (already on the server)
    for (let i = 60; i < 120; i++) lx.issues[i].fav = true;        // device 2 (this page)
    look(lx, 'new1');
    const out = m(sx, base, lx), favs = out.issues.filter(x => x.fav).length;
    t('merge of 60 + 60 favourites: 60 kept, 120 covers, new cover kept first', favs === 60 && out.issues.length === 120 && out.issues[0].uid === 'new1', { favs, cov: out.issues.length, first: out.issues[0].uid });
    const over = JSON.parse(JSON.stringify(base)); over.issues.forEach(x => x.fav = true);   // pre-existing record: 120 favourites
    const n2 = window.fitCheckAccounts.normalize(JSON.parse(JSON.stringify(over)));
    t('normalize a 120-favourite record: 60 favourites (newest kept)', n2.issues.filter(x => x.fav).length === 60 && n2.issues[0].fav && !n2.issues[119].fav);
    const l2 = JSON.parse(JSON.stringify(n2)); look(l2, 'new2'); const o2 = m(over, n2, l2);
    t('next cover after a full record: saved, 120 covers', o2.issues.length === 120 && o2.issues[0].uid === 'new2' && o2.issues.filter(x => x.fav).length <= 60, { cov: o2.issues.length });
  }
  // ---- 12-22: past 120 covers the three best, the newest nine and favourites stay ----
  { const A = window.fitCheckAccounts, copy = o => JSON.parse(JSON.stringify(o));
    const add = (c, points, fav) => { c.count++; c.stars += 9; c.issues.unshift({ uid: 'k' + c.count, num: c.count, t: 0, i: 0, points, v: [], fav: !!fav, s: 9 }); };
    const top = c => c.issues.map(x => x.points).sort((a, b) => b - a).slice(0, 3).join();
    { const c = fresh(); add(c, 100); for (let i = 0; i < 119; i++) add(c, 73); add(c, 81); A.shelve(c);   // ChatGPT seq 10
      t('best cover is the oldest, cover 121: kept', c.issues.length === 120 && top(c) === '100,81,73' && c.topKept === true, { top: top(c) }); }
    let wrong = 0;
    for (let run = 0; run < 200; run++) {
      let c = fresh(); const all = [], rnd = () => 40 + Math.floor(Math.random() * (run % 2 ? 6 : 61));   // odd runs: many ties
      for (let i = 0; i < 260; i++) { const n = rnd(); add(c, n, Math.random() < .3 && c.issues.filter(x => x.fav).length < 60); all.push(n); const newest = c.issues.slice(0, 9).map(x => x.uid).join(), favs = c.issues.filter(x => x.fav).length;
        A.shelve(c); if (i % 40 === 0) c = A.normalize(copy(c));   // saved and loaded again
        if (c.issues.length > 120 || c.issues.slice(0, 9).map(x => x.uid).join() !== newest || c.issues.filter(x => x.fav).length !== favs || top(c) !== all.slice().sort((a, b) => b - a).slice(0, 3).join() || !c.topKept) wrong++; } }
    t('200 random careers of 260 covers: top three, newest nine and favourites always kept', wrong === 0, { wrong });
    { const base = fresh(); add(base, 99); for (let i = 0; i < 119; i++) add(base, 60); const sv = copy(base), lo = copy(base);
      for (let i = 0; i < 5; i++) { sv.count++; sv.issues.unshift({ uid: 's' + i, num: sv.count, t: 0, i: 0, points: 70 + i, v: [], fav: false, s: 9 }); lo.count++; lo.issues.unshift({ uid: 'l' + i, num: lo.count, t: 0, i: 0, points: 80 + i, v: [], fav: false, s: 9 }); }
      const out = A.merge(A.normalize(sv), base, A.shelve(lo)); t('two devices past 120: best of both kept', out.issues.length === 120 && out.count === 130 && top(out) === '99,84,83' && out.topKept === true, { top: top(out), count: out.count }); }
    { const c = fresh(); for (let i = 0; i < 130; i++) add(c, 60); c.issues.length = 120; const n = A.normalize(copy(c)); add(n, 90); A.shelve(n);
      t('career that lost covers under the old rule: marked, and stays marked', n.topKept === false && A.normalize(copy(n)).topKept === false); }
  }
  // ---- v4: identity loss always reaches the game, even after writing stopped ----
  for (const kind of ['invalidStale', 'dup', 'plain']) {
    const who = 'id.' + kind + '@school.org'; const st = gas.device(() => who); const ls = []; let mode = null;
    const P = { status: 'signed', pid: gas.pidFor(who), onChange(f) { ls.push(f); }, init: async () => 'signed',
      loadProgress: g => st.api({ expect: P.pid, op: 'loadProgress', game: g }),
      saveProgress: async (g, rev, data, id) => { const q = { expect: P.pid, op: 'saveProgress', game: g, rev, data, id };
        if (mode === 'invalidStale') return { ok: false, reason: 'STALE', rev: rev + 1, data: Object.assign({}, data, { stars: -1 }) };
        if (mode === 'lost') { mode = null; await st.api(q); return { ok: false, reason: 'OFFLINE' }; }
        return st.api(q); } };
    global.window = { SpitzProfile: P }; delete require.cache[require.resolve('../source/fc_accounts.js')]; require('../source/fc_accounts.js');
    let ended = 0; const states = []; const b = await window.fitCheckAccounts.open(() => ended++, s => states.push(s)); let c = (await b.load()) || fresh();
    look(c, 'i1'); await b.save(c);
    if (kind === 'invalidStale') { mode = 'invalidStale'; look(c, 'i2'); const ok = await b.save(c); t('invalid STALE: write stops, student told', !ok && states.at(-1) === 'failed', states); }
    if (kind === 'dup') { mode = 'lost'; look(c, 'i2'); await b.save(c); await b.save(c); t('dup resend: saved, no extra save sent', states.at(-1) === 'saved'); }
    P.status = 'guest'; P.pid = ''; ls.forEach(f => f(P));
    t(kind + ' then sign-out: game told to clear', ended === 1, { ended });
    look(c, 'i3'); const after = await b.save(c); t(kind + ' then sign-out: nothing more written', after === false && ended === 1);
  }
  // ---- v4: lost reply in the normal case: background retry confirms, one save for one look ----
  { const who = 'bg.sim@school.org'; const st = gas.device(() => who); let lost = 1, calls = 0; const timers = [];
    const P = { status: 'signed', pid: gas.pidFor(who), onChange() {}, init: async () => 'signed',
      loadProgress: g => st.api({ expect: P.pid, op: 'loadProgress', game: g }),
      saveProgress: async (g, rev, data, id) => { calls++; const q = { expect: P.pid, op: 'saveProgress', game: g, rev, data, id }; if (lost) { lost = 0; await st.api(q); return { ok: false, reason: 'OFFLINE' }; } return st.api(q); } };
    global.window = { SpitzProfile: P }; delete require.cache[require.resolve('../source/fc_accounts.js')]; require('../source/fc_accounts.js');
    global.setTimeout = f => { timers.push(f); return timers.length; };
    const states = []; const b = await window.fitCheckAccounts.open(() => {}, s => states.push(s)); let c = (await b.load()) || fresh();
    look(c, 'b1'); const ok = await b.save(c);
    t('lost reply: student sees "retrying", not "failed"', !ok && states.at(-1) === 'retrying', states);
    timers.shift()(); await new Promise(r => setImmediate(r)); for (let i = 0; i < 20; i++) await null; await new Promise(r => setImmediate(r));
    const r = gas.progress(who);
    t('background retry: dup confirms, status saved, 2 calls, rev 1', states.at(-1) === 'saved' && calls === 2 && r.rev === 1 && r.data.stars === 9, { states, calls, rev: r.rev });
    global.setTimeout = f => 0;
  }
  console.log(bad ? bad + ' failed' : 'all passed');
})();
