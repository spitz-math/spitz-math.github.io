// ===== mp1: PLAY WITH FRIENDS (shared arena, 2-4 players; Kody 2026-12-17) =====
// The host's browser runs the whole match (snakes, snacks, Rivals, points). Friends send their steering and their
// molt results; the host sends each friend ~10 snapshots a second (heads, lengths, snack changes, their own record
// and events). Bodies on a friend's screen are rebuilt from the head path. Molts pause the arena for everyone;
// each kid answers their own questions; the arena waits at most 25 s. No leaderboard, score code or Class Stats.
// Messages ride Firebase (the Arcade's project; rooms/sn-CODE/all + in/<id> inboxes, read then deleted) or
// BroadcastChannel for two tabs on one computer (?net=local, tests).
const MPX = (() => {
  const FB_SDK = 'https://www.gstatic.com/firebasejs/10.12.2/',
    SLOTS = [0, 6, 5, 4], // snake id per player slot (host = slot 0 = id 0)
    CAP = 25, // most seconds a molt can hold the room
    LOST = 9000, // ms of silence before a player counts as gone
    qp = new URLSearchParams(location.search);
  let net = null, host = false, room = '', myName = '', guests = [], hostId = '', mySlot = 0, joined = false,
    helloT = 0, heard = 0, started = false, molt = null, moltAt = 0, gin = { want: null, boost: false, t: 0 },
    buf = [], foods = new Map(), sent = new Set(), snapN = 0, hbT = 0, roster = [], gTick = 0, waitW = [];
  const esc = (t) => String(t).replace(/[&<>"']/g, (ch) => '&#' + ch.charCodeAt(0) + ';'),
    clean = (t) => String(t || 'Player').replace(/\s+/g, ' ').trim().slice(0, 20) || 'Player',
    status = (t, bad) => { $('lobStatus').textContent = t; $('lobStatus').className = bad ? 'bad' : ''; },
    slotName = (k) => (roster.find((r) => r[0] === k) || [0, '?'])[1];
  function loadScript(src) {
    return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  // ---- transport: send(to, t, d) to one inbox; board(t, d) on the room's notice board (hellos) ----
  function connect(ch, onMsg, onBoard, onState) {
    const id = Math.random().toString(36).slice(2, 9);
    if (qp.get('net') === 'local') {
      const bc = new BroadcastChannel(ch);
      bc.onmessage = (e) => { const m = e.data; if (!m || m.f === id) return; if (m.to === id) onMsg(m); else if (!m.to) onBoard(m); };
      setTimeout(() => onState('up'), 30);
      return { id, send: (to, t, d) => bc.postMessage({ t, d: d || {}, f: id, to }), board: (t, d) => bc.postMessage({ t, d: d || {}, f: id }), clearBoard() {}, close: () => bc.close() };
    }
    let ref = null, mine = [], dead = false;
    const t0 = Date.now();
    (window.firebase && window.firebase.database ? Promise.resolve() : loadScript(FB_SDK + 'firebase-app-compat.js').then(() => loadScript(FB_SDK + 'firebase-database-compat.js')))
      .then(() => {
        if (dead) return;
        const fb = window.firebase, app = fb.apps.length ? fb.app() : fb.initializeApp(SpitzMP.FIREBASE), db = app.database();
        ref = db.ref('rooms/' + ch);
        const inbox = ref.child('in/' + id);
        inbox.onDisconnect().remove();
        inbox.on('child_added', (s) => { const m = s.val(); s.ref.remove(); if (m && !dead) onMsg(m); });
        ref.child('all').on('child_added', (s) => { const m = s.val(); if (m && !dead && m.f !== id && m.at > t0 - 20000) onBoard(m); });
        db.ref('.info/connected').on('value', (s) => { if (!dead) onState(s.val() ? 'up' : 'down'); });
      })
      .catch(() => onState('err'));
    return {
      id,
      send(to, t, d) { if (ref && to && !dead) ref.child('in/' + to).push({ t, d: d || {}, f: id }); },
      board(t, d) { if (!ref || dead) return; const r = ref.child('all').push({ t, d: d || {}, f: id, at: Date.now() }); r.onDisconnect().remove(); mine.push(r); },
      clearBoard() { mine.forEach((r) => r.remove()); mine = []; },
      close() { dead = true; try { if (ref) ref.child('in/' + id).remove(); mine.forEach((r) => r.remove()); } catch {} }
    };
  }
  // ---- lobby ----
  function list() {
    const rows = host ? [[0, myName]].concat(guests.map((g) => [g.slot, g.name])) : roster;
    $('lobList').innerHTML = rows
      .map(([k, n]) => '<li style="color:' + colors[SLOTS[k]] + '">' + (k === 0 ? '👑 ' : '🐍 ') + esc(n) + (k === (host ? 0 : mySlot) ? ' (you)' : '') + '</li>')
      .join('') + '<li style="opacity:.5">' + (rows.length < 4 ? '… bots fill ' + (7 - rows.length) + ' spots' : 'Room full: bots fill 3 spots') + '</li>';
    $('mpStart').hidden = !host;
    $('mpStart').disabled = host && !guests.length;
    $('mpStart').style.opacity = host && !guests.length ? 0.5 : 1;
  }
  function openLobby() {
    show('lobby');
    $('mpName').value = $('name').value;
    $('lobMain').hidden = false;
    $('lobRoom').hidden = true;
    status('');
    $('mpName').focus();
  }
  function roomView() {
    $('lobMain').hidden = true;
    $('lobRoom').hidden = false;
    $('lobCode').textContent = room;
    list();
  }
  function make(code) {
    leave();
    host = true;
    myName = clean($('mpName').value);
    $('name').value = myName;
    room = code || Array.from({ length: 4 }, () => 'BCDFGHJKLMNPQRSTVWXZ'[floor(Math.random() * 20)]).join('');
    guests = [];
    roster = [[0, myName]];
    roomView();
    status('Connecting…');
    net = connect('sn-' + room, hostMsg, hostBoard, (st) => {
      if (st === 'up') status('Tell your friends the code. Up to 3 can join.');
      else if (st === 'err') status("Can't reach the game server. The school network may be blocking it.", true);
    });
  }
  function join(code) {
    code = String(code || $('mpCode').value).toUpperCase().replace(/[^A-Z]/g, '');
    if (code.length !== 4) return status('Type the 4-letter room code.', true);
    leave();
    host = false;
    myName = clean($('mpName').value);
    $('name').value = myName;
    room = code;
    joined = false;
    status('Connecting…');
    net = connect('sn-' + room, guestMsg, () => {}, (st) => {
      if (st === 'up' && !joined) hello();
      else if (st === 'err') status("Can't reach the game server. The school network may be blocking it.", true);
    });
  }
  function hello() {
    let n = 0;
    clearInterval(helloT);
    status('Looking for room ' + room + '…');
    net.board('hello', { name: myName });
    helloT = setInterval(() => {
      if (joined || !net) return clearInterval(helloT);
      // mp6: stay neutral while retries continue; only call it missing after 30 s
      ++n;
      if (n === 8) status('Still looking for room ' + room + '… Keep this open.');
      else if (n === 30) status('No room ' + room + ' found yet. Check the code with your friend. Still trying…', true);
      net.clearBoard();
      net.board('hello', { name: myName });
    }, 1000);
  }
  function sendRoster() {
    roster = [[0, myName]].concat(guests.map((g) => [g.slot, g.name]));
    for (const g of guests) net.send(g.id, 'roster', { r: roster });
  }
  // ---- host side ----
  function hostBoard(m) {
    if (m.t !== 'hello') return;
    let g = guests.find((x) => x.id === m.f);
    if (!g) {
      if (started) return net.send(m.f, 'busy', {});
      if (guests.length >= 3) return net.send(m.f, 'full', {});
      const used = guests.map((x) => x.slot);
      g = { id: m.f, name: clean((m.d || {}).name), slot: [1, 2, 3].find((k) => !used.includes(k)), heard: performance.now() };
      guests.push(g);
      sound('pick');
    }
    net.send(g.id, 'welcome', { slot: g.slot });
    sendRoster();
    if (phase === 'lobby') list();
    const auto = +(devFlags && qp.get('auto'));
    if (auto && guests.length >= auto && phase === 'lobby') setTimeout(hostStart, 600);
  }
  function hostMsg(m) {
    const g = guests.find((x) => x.id === m.f);
    if (!g) return;
    g.heard = performance.now();
    const d = m.d || {};
    if (m.t === 'bye') return drop(g);
    if (!S || S.mp !== 'host' || S.over) return;
    const s = S.snakes[SLOTS[g.slot]];
    if (s.hum !== g.slot) return;
    if (m.t === 'in') {
      if (typeof d.w === 'number' && isFinite(d.w)) s.want = d.w;
      s.boost = !!d.b;
    } else if (m.t === 'res') applyRes(g.slot, d);
  }
  function hostStart() {
    if (!host || started) return;
    if (!guests.length) return status('Wait for at least 1 friend to join.', true);
    started = true;
    api.live = true;
    $('name').value = myName;
    start(); // a normal match: own seed, Rivals, snacks
    S.mp = 'host';
    S.pl = {};
    S.fid = 0;
    for (const b of S.food) b.n = ++S.fid;
    sent = new Set();
    snapN = 0;
    molt = null;
    player.hum = 0;
    player.name = myName;
    player.safe = 4 * T.hz; // everyone gets 4 s to find their snake
    for (const g of guests) {
      const s = S.snakes[SLOTS[g.slot]];
      s.hum = g.slot;
      s.name = g.name;
      s.hunting = false;
      s.safe = 4 * T.hz;
      S.pl[g.slot] = { score: 0, answered: 0, correct: 0, streak: 0, best: 0, powers: powers.map(() => 0), shield: 0, cuts: 0, crashes: 0, crownTicks: 0, place: 0, bonus: 0, ev: [] };
    }
    sendRoster();
    const set = qp.get('set') || new URLSearchParams(location.search).get('set') || '',
      topics = new URLSearchParams(location.search).get('topics') || '';
    for (const g of guests) net.send(g.id, 'start', { seed: S.seed, dur: S.duration, set, topics, r: roster });
    $('pauseKey').hidden = true;
    message('Friends match! Eat snacks • Cut off Rivals AND friends');
    snap();
  }
  function snap(full) {
    if (!net || !guests.length || S.mp !== 'host') return;
    snapN++;
    const sn = S.snakes.map((s) => [round(s.x), round(s.y), round(s.a * 100), round(s.len * 10), (s.alive ? 1 : 0) | (s.safe ? 2 : 0) | (s.boost ? 4 : 0) | (s.hunting ? 8 : 0), s.hunting ? s.tgt ?? 0 : -1, s.death | 0]),
      cur = new Set(),
      add = [],
      rem = [];
    for (const b of S.food) { cur.add(b.n); if (!sent.has(b.n)) add.push([b.n, round(b.x), round(b.y), b.v]); }
    for (const n of sent) if (!cur.has(n)) rem.push(n);
    sent = cur;
    const base = { k: S.ticks, r: round(S.radius), w: S.warning, a: S.act, f: S.final ? 1 : 0, sn };
    if (full || snapN % 100 === 1) base.fz = S.food.map((b) => [b.n, round(b.x), round(b.y), b.v]);
    else { if (add.length) base.fa = add; if (rem.length) base.fr = rem; }
    for (const g of guests) {
      const R = S.pl[g.slot];
      if (!R || S.snakes[SLOTS[g.slot]].hum !== g.slot) continue;
      const d = Object.assign({}, base, { me: [R.score, R.streak, R.best, R.shield, R.cuts, R.crashes, R.answered, R.correct, R.powers.join('')] });
      if (R.ev && R.ev.length) { d.ev = R.ev.slice(-30); R.ev = []; }
      net.send(g.id, 's', d);
    }
  }
  function moltStart() {
    snap(true); // mp8: one full, final arena snapshot (all snacks) right before the freeze, so every frozen screen matches the host
    molt = { t0: performance.now(), done: { 0: false } };
    for (const g of guests) if (S.snakes[SLOTS[g.slot]].hum === g.slot) { molt.done[g.slot] = false; net.send(g.id, 'molt', { n: S.molts }); }
    waitW = [];
  }
  function applyRes(slot, d) {
    const R = S.pl[slot], s = S.snakes[SLOTS[slot]];
    if (!R) return;
    const m = Array.isArray(d.m) ? d.m.slice(0, 3) : [];
    let hits = 0;
    for (const ok of m) {
      R.answered++;
      if (ok) { hits++; R.correct++; R.best = max(R.best, ++R.streak); } else R.streak = 0;
    }
    const k = +d.p;
    if (hits >= 2) {
      if (s.alive) s.len += T.spurt;
      else s.keep = (s.keep || T.start) + T.spurt; // mp2: a respawning snake keeps its spurt
      if (k >= 0 && k < powers.length && R.powers[k] < ([4, 5].includes(k) ? 1 : T.stack)) {
        R.powers[k]++;
        if (k === 4) R.shield += T.shield;
      }
    } else if (!d.cut && m.length >= 2) {
      if (s.alive) s.len = max(T.floor, s.len - T.penalty);
      else s.keep = max(T.start, (s.keep || T.start) - T.penalty);
    }
    if (molt && molt.done[slot] === false) { molt.done[slot] = true; sendWait(); }
  }
  function sendWait() {
    if (!molt) return;
    waitW = Object.keys(molt.done).map((k) => [+k, molt.done[k] ? 1 : 0]);
    for (const g of guests) net.send(g.id, 'wait', { w: waitW });
    waitDraw();
  }
  function waitDraw() {
    $('waitList').innerHTML = waitW.map(([k, v]) => '<li style="color:' + colors[SLOTS[k]] + '">' + (v ? '✅ ' : '⏳ ') + esc(slotName(k)) + '</li>').join('');
  }
  function resume() {
    molt = null;
    for (const g of guests) net.send(g.id, 'go', {});
    force();
    show('play');
    resetInput();
  }
  // a molt that runs out of time: a mutation pick takes the first card; an open question card just closes (no length lost)
  function force() {
    // mp2: a finished card still counts at the deadline (2 right = spurt + mutation, 2 misses = the length loss)
    if (phase === 'card' && S.qDone) {
      const n = S.marks.length, hits = S.marks.filter(Boolean).length;
      if (!(n < 2 || (n === 2 && hits === 1))) advance();
    }
    if (phase === 'mutate') { uiTime = 99; choose(0); }
    else if (phase === 'card') {
      if (S.mp === 'guest') net.send(hostId, 'res', { m: S.marks.map((x) => (x ? 1 : 0)), p: -1, cut: 1 });
      message('Time! The arena is moving again');
    }
  }
  function drop(g) {
    guests = guests.filter((x) => x !== g);
    if (S && S.mp === 'host' && !S.over && started) {
      const s = S.snakes[SLOTS[g.slot]];
      if (s.hum === g.slot) {
        delete s.hum;
        s.name = g.name + ' (bot)';
        s.hunting = false;
        s.hunt = 0;
        s.cool = 2 * T.hz;
        for (const o of guests) net.send(o.id, 'left', { id: s.id, name: s.name });
        message(g.name + ' left. A bot took over.');
      }
      if (molt) { delete molt.done[g.slot]; sendWait(); }
    }
    sendRoster();
    if (phase === 'lobby') list();
  }
  function over() {
    if (S.mp !== 'host') return;
    started = false;
    molt = null;
    const st = standings();
    for (const g of guests) {
      const s = S.snakes[SLOTS[g.slot]], R = S.pl[g.slot];
      if (!R) continue;
      net.send(g.id, 'end', { st, score: R.score, place: R.place, bonus: R.bonus || 0, len: floor(s.len), cuts: R.cuts, ans: R.answered, cor: R.correct, best: R.best, pw: R.powers.join('') });
    }
  }
  // mp5: humans carry their score too, so the results can show Top Score beside Longest Snake
  const standings = () => S.snakes.slice().sort(rank).map((s) => [s.id, s.name, floor(s.len), s.hum != null ? 1 : 0, s.hum == null ? 0 : s === player ? S.score | 0 : (S.pl[s.hum] && S.pl[s.hum].score) | 0]);
  // ---- guest side ----
  function guestMsg(m) {
    if (hostId && m.f !== hostId) return;
    if (!hostId && m.t !== 'welcome' && m.t !== 'full' && m.t !== 'busy') return;
    heard = performance.now();
    const d = m.d || {};
    if (m.t === 'welcome') {
      hostId = m.f;
      joined = true;
      mySlot = d.slot;
      clearInterval(helloT);
      net.clearBoard();
      roomView();
      status("You're in! Waiting for the host to start…");
    } else if (m.t === 'full' || m.t === 'busy') {
      clearInterval(helloT);
      status(m.t === 'full' ? 'That room is full (4 players). Make a new room.' : 'That room is playing right now. Try again when the match ends.', true);
    } else if (m.t === 'roster') {
      roster = d.r || [];
      if (phase === 'lobby') list();
    } else if (m.t === 'start') gstart(d);
    else if (m.t === 's') { if (S && S.mp === 'guest' && !S.over) snapIn(d); }
    else if (m.t === 'molt') {
      if (!S || S.mp !== 'guest' || S.over) return;
      S.molts++;
      S.marks = [];
      S.lastPick = -1;
      moltAt = performance.now();
      waitW = [];
      sound('molt');
      resetInput();
      nextQuestion();
    } else if (m.t === 'wait') { waitW = d.w || []; waitDraw(); }
    else if (m.t === 'go') {
      if (!S || S.mp !== 'guest') return;
      gin.goAt = performance.now();
      gin.base = null;
      force();
      if (['card', 'mutate', 'mpwait'].includes(phase)) show('play');
      resetInput();
    } else if (m.t === 'end') endIn(d);
    else if (m.t === 'left') {
      if (S && S.snakes && S.snakes[d.id]) { delete S.snakes[d.id].hum; S.snakes[d.id].name = d.name; message(d.name + ' left. A bot took over.'); }
    } else if (m.t === 'close') closed('The host closed the room.');
  }
  function gstart(d) {
    started = true;
    api.live = true;
    buf = [];
    foods = new Map();
    gin = { want: null, boost: false, t: 0 };
    roster = d.r || roster;
    try { // the host's question set for everyone
      const u = new URL(location.href);
      d.set ? u.searchParams.set('set', d.set) : u.searchParams.delete('set');
      d.topics ? u.searchParams.set('topics', d.topics) : u.searchParams.delete('topics');
      history.replaceState(null, '', u.href);
    } catch {}
    const seed = d.seed >>> 0;
    S = {
      ver: 4, started: true, mp: 'guest', seed, rng: seed, lootSeed: (seed ^ 59273 ^ (mySlot * 7919)) >>> 0, quizSeed: (seed ^ 398124 ^ (mySlot * 104729)) >>> 0,
      botSeed: (seed ^ 1987 ^ (mySlot * 31)) >>> 0, name: myName, score: 0, answered: 0, correct: 0, streak: 0, best: 0, q: null, qDone: false, over: false,
      topics: {}, ticks: 0, duration: d.dur, scale: d.dur / T.duration, act: 0, radius: T.radii[0], warning: -1, final: 0, snakes: [], food: [],
      cuts: 0, crashes: 0, crownTicks: 0, molts: 0, marks: [], powers: powers.map(() => 0), shield: 0, camX: 0, camY: 0,
      notice: 'Friends match! Eat snacks • Cut off Rivals AND friends', until: 4 * T.hz, fx: [], rain: 0, lastPick: -1
    };
    for (let i = 0; i <= T.rivals; i++) S.snakes.push({ id: i, name: names[i], len: T.start, alive: false, hunting: false, body: [], x: 0, y: 0, a: 0, safe: 0, boost: false, death: 0 });
    for (const [k, nm] of roster) { const s = S.snakes[SLOTS[k]]; s.hum = k; s.name = nm; }
    player = S.snakes[SLOTS[mySlot]];
    bank = (window.SpitzQ && SpitzQ.forGame('sn')) || makeStubBank();
    resetInput();
    confirmUntil = 0;
    acc = 0;
    J.king = null;
    $('pauseKey').hidden = true;
    show('play');
  }
  function snapIn(d) {
    buf.push({ at: performance.now(), d });
    // mp4: steady clock = earliest arrival seen; it drops at once to an earlier arrival and creeps up slowly, so it never jumps
    const off = performance.now() - (d.k * 1000) / T.hz;
    gin.base = gin.base == null || off < gin.base ? off : gin.base + (off - gin.base) * 0.02;
    if (buf.length > 14) buf.shift();
    if (d.fz) { foods = new Map(); for (const f of d.fz) foods.set(f[0], { x: f[1], y: f[2], v: f[3], owner: -1, k: 0 }); }
    for (const f of d.fa || []) foods.set(f[0], { x: f[1], y: f[2], v: f[3], owner: -1, k: 0 });
    for (const n of d.fr || []) foods.delete(n);
    S.food = [...foods.values()];
    const me = d.me || [];
    if (me.length >= 9) {
      [S.score, S.streak, S.best, S.shield, S.cuts, S.crashes, S.answered, S.correct] = me;
      S.powers = String(me[8]).split('').map(Number);
    }
    if (d.a !== S.act) {
      S.act = d.a;
      sound('act');
      message(S.act === 1 ? 'Crown live! Lead in length to earn points' : 'Every point counts DOUBLE!');
    }
    if (d.w !== S.warning) { if (d.w > S.warning) sound('warn'); S.warning = d.w; }
    S.radius = d.r;
    S.final = d.f ? 1 : 0;
    for (const e of d.ev || []) evIn(e);
  }
  function evIn(e) {
    const at = (x, y) => ({ x, y: y + 27 });
    if (e[0] === 'eat') {
      sound('eat');
      J.gulp = 0.16;
      if (e[1]) { juice('small', e[2], e[3], '#fff4ab', { tr: 0, n: 5, speed: 0.6 }); popup(at(player.x, player.y), '+' + e[1], '#fff4ab'); }
    } else if (e[0] === 'cut') {
      sound('cut');
      popup(at(e[2], e[3]), (e[5] ? 'BOUNTY +' : 'CUT-OFF +') + e[1], '#ffe15d');
      juice(e[5] || S.act === 2 ? 'large' : 'medium', e[2], e[3], [colors[e[4]] || '#fff', '#ffe15d', '#ffffff'], { ring: 46, n: e[5] ? 24 : 16 });
    } else if (e[0] === 'crash') {
      sound('crash');
      juice('medium', player.x, player.y, ['#a6ff3c', '#e9ffd0', '#061715'], { sharp: true, stop: 0, tr: 0.3 });
      message('Back in 2 seconds • You keep ' + round(T.keep * 100) + '% of your length');
    } else if (e[0] === 'shield') {
      sound('shield');
      juice('medium', player.x, player.y, ['#cfe9ff', '#ffffff'], { ring: 40, stop: 0 });
      message('Thick Skin saved you!');
    } else if (e[0] === 'bonk') {
      sound('bonk');
      juice('small', player.x, player.y, ['#3f9a4f', '#7fd36b'], { n: 5 });
      message(e[1] || 'Bonk!');
    }
  }
  // draw time: ~120 ms behind the newest snapshot, between two snapshots
  function frame() {
    if (!buf.length) return;
    const t = performance.now() - 120;
    while (buf.length > 2 && buf[1].at <= t) buf.shift();
    let me = null;
    const A = buf[0], B = buf[1] || A,
      u = B === A ? 1 : t <= A.at ? 0 : min(1, (t - A.at) / max(1, B.at - A.at));
    S.ticks = round(A.d.k + (B.d.k - A.d.k) * u);
    for (let i = 0; i < S.snakes.length; i++) {
      const s = S.snakes[i], p = A.d.sn[i], q = B.d.sn[i];
      if (!p || !q) continue;
      const N = u < 0.5 ? p : q, alive = !!(N[4] & 1), was = s.alive;
      if (alive && p[4] & 1 && q[4] & 1) {
        s.x = p[0] + (q[0] - p[0]) * u;
        s.y = p[1] + (q[1] - p[1]) * u;
        s.a = p[2] / 100 + delta(q[2] / 100 - p[2] / 100) * u;
      } else { s.x = N[0]; s.y = N[1]; s.a = N[2] / 100; }
      s.len = (p[3] + (q[3] - p[3]) * u) / 10;
      s.safe = N[4] & 2 ? 1 : 0;
      s.boost = !!(N[4] & 4);
      s.hunting = !!(N[4] & 8);
      s.tgt = N[5];
      s.death = N[6];
      s.alive = alive;
      if (s === player) { me = { was, alive }; continue; }
      if (alive) trail(s, !was);
      if (s.hunting && s.tgt === player.id && !S.toldHunt) {
        S.toldHunt = 1;
        message('Red ! = that Rival is coming for you. Cross in front so it hits YOUR body!');
      }
    }
    if (me) predict(me);
  }
  // mp3: your own snake is drawn from the NEWEST snapshot, run forward to now on this screen, turning toward the key you
  // pressed straight away (the host catches up a moment later). Other snakes stay smooth, ~120 ms behind.
  function predict(st) {
    const L = buf[buf.length - 1], q = L.d.sn[player.id];
    if (st.alive && q && q[4] & 1) {
      let x = q[0], y = q[1], a = q[2] / 100;
      const now = performance.now(),
        // mp4: time since that snapshot, on a steady clock (the earliest arrival of recent ticks), so bunched or late updates don't pull you backward
        base = gin.base != null ? gin.base : L.at - (L.d.k * 1000) / T.hz,
        el = phase !== 'play' ? 0 : max(0, min(0.3, (now - max(base + (L.d.k * 1000) / T.hz, gin.goAt || 0)) / 1000)),
        steer = player.want != null && now - (gin.keyAt || 0) < 700,
        turn = (T.turn * (1 - T.longDrag * min(1, player.len / 190))) / T.hz,
        sp = (T.speed * (player.boost ? T.boost + T.turbo * (S.powers[1] || 0) : 1)) / T.hz;
      for (let i = round(el * T.hz); i > 0; i--) {
        if (steer) a += max(-turn, min(turn, delta(player.want - a)));
        x += cos(a) * sp;
        y += sin(a) * sp;
      }
      // mp4: the host turns a moment after you press; while a key is held, the drawn heading never swings back away from it
      const fr = min(0.1, (now - (gin.pt || now)) / 1000);
      if (steer && gin.pa != null && phase === 'play' && abs(delta(player.want - a)) > abs(delta(player.want - gin.pa))) {
        const k = turn * fr * T.hz, d = delta(player.want - gin.pa);
        a = gin.pa + max(-k, min(k, d));
      }
      gin.pa = a;
      gin.pt = now;
      const r = hypot(x, y), lim = S.radius - rad(player) - 1;
      if (r > lim) { x *= lim / r; y *= lim / r; }
      // mp4: a correction from the host is eased out over ~0.1 s instead of in one jump (big gaps still snap)
      if (gin.px != null && st.was && hypot(x - gin.px, y - gin.py) < 70) {
        const k = Math.exp(-fr / 0.1), ex = (gin.px + (gin.vx || 0) * fr - x) * k, ey = (gin.py + (gin.vy || 0) * fr - y) * k;
        x += ex; y += ey;
      }
      const mv = phase === 'play' ? sp * T.hz : 0;
      gin.vx = cos(a) * mv; gin.vy = sin(a) * mv;
      player.x = x; player.y = y; player.a = a;
      gin.px = x; gin.py = y;
    } else gin.px = gin.pa = null;
    if (player.alive) trail(player, !st.was);
  }
  function trail(s, reset) {
    const b = s.body, n = min(T.cap, max(4, floor(s.len / 2)));
    if (reset || !b.length || hypot(s.x - b[0].x, s.y - b[0].y) > 90) {
      b.length = 0;
      for (let i = 0; i < min(n, T.start / 2); i++) b.push({ x: s.x - i * T.segment * cos(s.a), y: s.y - i * T.segment * sin(s.a) });
      return;
    }
    let h = b[0], d = hypot(s.x - h.x, s.y - h.y);
    while (d >= T.segment) {
      const k = T.segment / d, p = { x: h.x + (s.x - h.x) * k, y: h.y + (s.y - h.y) * k };
      b.unshift(p);
      h = p;
      d -= T.segment;
    }
    if (b.length > n) b.length = n;
  }
  function gstep() {
    if (bot && bot !== 'idle' && ++gTick % T.rethink === 1 && player.alive) {
      const a = round((guide(player, true) * 4) / pi);
      held = { ArrowRight: cos((a * pi) / 4) > 0.4, ArrowLeft: cos((a * pi) / 4) < -0.4, ArrowDown: sin((a * pi) / 4) > 0.4, ArrowUp: sin((a * pi) / 4) < -0.4 };
    }
    steer();
    // mp2: send a heading only while a steering key is held (like solo), so a wall bounce isn't undone by an old key;
    // boost is sent on its own, even before the first turn
    const tap = window.snTurns !== gin.turns; // mp4: any steering key press since the last tick counts, even the same direction again
    gin.turns = window.snTurns;
    const dir = held.ArrowRight || held.KeyD || held.ArrowLeft || held.KeyA || held.ArrowDown || held.KeyS || held.ArrowUp || held.KeyW;
    if (dir || tap) gin.keyAt = performance.now();
    const w = (dir || tap) && player.want != null ? round(player.want * 1000) / 1000 : null,
      b = !!(held.Space || held.ShiftLeft || held.ShiftRight);
    player.boost = b;
    gin.t++;
    if (w !== gin.want || b !== gin.boost || gin.t >= 12 || tap) {
      gin.want = w;
      gin.boost = b;
      gin.t = 0;
      net.send(hostId, 'in', w == null ? { b: b ? 1 : 0 } : { w, b: b ? 1 : 0 });
    }
    if (player.alive && S.ticks - lastMove > T.nudge * T.hz && S.ticks > (S.nextNudge || 0)) {
      S.nextNudge = S.ticks + 8 * T.hz;
      message('Steer with the arrows or WASD • Eat snacks • Make Rivals hit YOUR body');
    }
    S.camX += (player.x - S.camX) * 0.14;
    S.camY += (player.y - S.camY) * 0.14;
    while (S.fx.length && S.ticks - S.fx[0].t > T.hz) S.fx.shift();
  }
  function endIn(d) {
    if (!S || S.mp !== 'guest') return;
    started = false;
    Object.assign(S, { score: d.score | 0, place: d.place | 0, bonus: d.bonus | 0, cuts: d.cuts | 0, answered: d.ans | 0, correct: d.cor | 0, best: d.best | 0, standings: d.st || [], over: true });
    if (d.pw) S.powers = String(d.pw).split('').map(Number);
    player.len = d.len | 0;
    sound('end');
    show('end');
    endScreen();
    if (bot) report();
  }
  // ---- both ----
  function done() {
    if (S.mp === 'guest') net.send(hostId, 'res', { m: S.marks.map((x) => (x ? 1 : 0)), p: S.lastPick });
    else if (molt) { molt.done[0] = true; sendWait(); }
    show('mpwait');
    waitDraw();
  }
  function tick(dt) {
    if (!net) return;
    const now = performance.now();
    hbT += dt;
    if (hbT >= 1) {
      hbT = 0;
      if (host) for (const g of guests) net.send(g.id, 'hb', {});
      else if (hostId) net.send(hostId, 'hb', {});
    }
    if (host) {
      for (const g of guests.slice()) if (now - g.heard > LOST) drop(g);
      if (molt && S && S.mp === 'host') {
        const el = (now - molt.t0) / 1000;
        if (phase === 'mpwait') ui('waitTime', 'Moving again in ' + max(0, Math.ceil(CAP - el)) + ' s at most');
        if (Object.values(molt.done).every(Boolean) || el >= CAP) resume();
      }
    } else if (hostId) {
      if (now - heard > LOST) closed('Lost the host. The room closed.');
      else if (phase === 'mpwait') ui('waitTime', 'Moving again in ' + max(0, Math.ceil(CAP - (now - moltAt) / 1000)) + ' s at most');
    }
  }
  function closed(msg) {
    leave(true);
    S = null;
    show('title');
    toast(msg);
  }
  function leave(quiet) {
    clearInterval(helloT);
    if (net) {
      if (!quiet) {
        if (host) for (const g of guests) net.send(g.id, 'close', {});
        else if (hostId) net.send(hostId, 'bye', {});
      }
      const n = net;
      setTimeout(() => n.close(), 300);
    }
    net = null;
    host = false;
    hostId = '';
    joined = false;
    guests = [];
    started = false;
    molt = null;
    api.live = false;
    $('again').textContent = 'Play again';
    $('pauseKey').hidden = false;
  }
  function again() {
    if (!net) { S = null; show('title'); return; }
    show('lobby');
    roomView();
    status(host ? (guests.length ? 'Press START MATCH to play again.' : 'Your friends left. Wait for someone to join.') : 'Waiting for the host to start the next match…');
  }
  function back() {
    const inRoom = !!net;
    leave();
    S = null;
    show('title');
    if (inRoom) toast('You left the room');
  }
  function endBoard() {
    const st = S.mp === 'host' ? standings() : S.standings || [];
    // mp5: two equal winners among the friends: Longest Snake and Top Score
    // mp7: rows show the shared whole-length place (ties share a #)
    const hum = st.map((r) => ({ id: r[0], name: r[1], len: r[2], sc: r[4] | 0, rank: 1 + st.filter((o) => o[2] > r[2]).length, h: r[3] })).filter((r) => r.h);
    const tag = (r) => '<span style="color:' + colors[r.id] + '">' + esc(r.name) + '</span>';
    if (hum.length) {
      // mp6: exact ties share the award (names joined with &)
      const maxL = max(...hum.map((r) => r.len)), maxS = max(...hum.map((r) => r.sc));
      const longest = hum.filter((r) => r.len === maxL), top = hum.filter((r) => r.sc === maxS);
      const box = (lbl, rs, val) => '<div class="rwin"><small>' + lbl + '</small><b>' + (rs.length > 2 ? rs.length + '-way tie' : rs.map(tag).join(' &amp; ')) + '</b><em>' + val + '</em></div>';
      const rows = hum.map((r) => '<span>' + tag(r) + ' · #' + r.rank + ' · ' + r.len + ' long · ' + r.sc.toLocaleString() + ' pts</span>').join('');
      $('bonus').insertAdjacentHTML('beforeend', '<div class="roomwin">' + box('FRIENDS · LONGEST SNAKE', longest, maxL + ' long') + box('FRIENDS · TOP SCORE', top, maxS.toLocaleString() + ' pts') + '</div><div class="roomboard">' + rows + '</div>');
    }
    // mp6: the big rank is a length rank; say so, so a Top Score winner isn't confused by "#4"
    if (S.place !== 1) $('place').textContent = '#' + S.place + ' BY LENGTH';
    $('again').textContent = 'Back to room';
    fitEnd(true);
    requestAnimationFrame(() => fitEnd(true)); // mp7: refit once the tip and button text are in
  }
  // mp6: friends results get a compact layout; mp8: every results panel (solo too, with its score code) is scaled to fit the 960x540 stage
  function fitEnd(on) {
    const a = $('end').querySelector('article');
    a.classList.toggle('mpend', on);
    a.style.transform = '';
    const H = $('end').clientHeight - 30, h = a.offsetHeight;
    if (H > 0 && h > H) a.style.transform = 'scale(' + (H / h).toFixed(3) + ')';
  }
  // ---- buttons ----
  $('sn-mp').onclick = openLobby;
  $('mpMake').onclick = () => make();
  $('mpJoin').onclick = () => join();
  $('mpCode').onkeydown = (e) => { if (e.key === 'Enter') join(); };
  $('mpStart').onclick = hostStart;
  $('mpBack').onclick = back;
  window.addEventListener('pagehide', () => { if (net) leave(); });
  // tests: ?mp=host&room=TEST&auto=2 or ?mp=join&room=TEST&name=Bot (not on the live site)
  if (devFlags && qp.get('mp')) setTimeout(() => {
    openLobby();
    $('mpName').value = qp.get('name') || (qp.get('mp') === 'host' ? 'Host' : 'Guest');
    qp.get('mp') === 'host' ? make(qp.get('room')) : join(qp.get('room'));
  }, 300);
  const api = { live: false, molt: moltStart, snap, done, tick, gstep, frame, over, again, back, endBoard, fitEnd, info: () => ({ host, room, guests: guests.map((g) => g.name), hostId, joined, started, molt: !!molt, buf: buf.length, net: !!net }) };
  return api;
})();
