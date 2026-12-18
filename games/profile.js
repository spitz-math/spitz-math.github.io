/* Spitz Arcade student profiles (shared helper, opt-in).
 *
 * A game that wants profiles loads this file and calls SpitzProfile.init({ game }).
 * Games that don't load it are untouched. Nothing here touches score codes, the
 * leaderboard, Class Stats or run saves.
 *
 * Sign-in: a hidden frame (or, if that is blocked, a small pop-up the student opens with
 * a button) loads the Spitz Arcade Profiles Apps Script, which runs inside the district's
 * Google account and recognises the signed-in school account. Every call goes through that
 * frame with google.script.run, so identity always comes from Google, never from the page.
 * Every call names the student the page signed in as; the server refuses to act if Google
 * says someone else is calling, and the page signs out.
 * The page only sees a profile id (a keyed hash) and "First L." for the student's own
 * screen. No email, password or token is held here.
 *
 * Kept on the device: ONLY finished-match tickets not yet confirmed by the server, filed
 * under the profile id that earned them, sent only while that same student is signed in,
 * and removed only when the server gives a final answer. No profile, roster, name or
 * progress is stored locally, so a second student on the same device never inherits
 * anything. Guests are never saved or queued.
 *
 * API
 *   SpitzProfile.init({ game, dev })  -> Promise of the first answer ('signed' or 'guest').
 *                                        dev: true = testing build, never signs in or counts.
 *   SpitzProfile.status               'checking' | 'signed' | 'guest' | 'dev'
 *   SpitzProfile.hint                 "Jane D." (Kody's Names tab, else typed once) or
 *                                     "your school account" (signed only)
 *   SpitzProfile.needName             true when the student should type First L. once
 *   SpitzProfile.setName(text)        save it -> Promise of { ok, name | reason }
 *   SpitzProfile.pid                  profile id (signed only)
 *   SpitzProfile.connected            false after the pop-up was closed (finishes then wait)
 *   SpitzProfile.matches(game?)       finished matches the server has counted (0 for guests)
 *   SpitzProfile.profile              last profile record from the server (read only)
 *   SpitzProfile.onChange(fn)         fn(SpitzProfile) after every change
 *   SpitzProfile.signIn()             open the pop-up (call from a click). Retries sign-in.
 *   SpitzProfile.startMatch()         at tipoff -> Promise of a ticket string, or null.
 *                                        Keep the ticket in the run save so a reload keeps it.
 *   SpitzProfile.finishMatch(ticket)  at the final whistle -> Promise of
 *                                        { counted, reason, matches, saved }. Never throws.
 *                                        reason 'PENDING' = kept on this device and retried
 *                                        (saved false = the device couldn't store it).
 *   SpitzProfile.loadProgress(game)   signed only -> Promise of { ok, rev, data } (data null = new career)
 *   SpitzProfile.saveProgress(game, rev, data, id)  -> Promise of { ok, rev } or { ok:false, reason }.
 *                                        id = a new id per save (resend the SAME id + data after
 *                                        OFFLINE: the server answers dup if it was already applied).
 *                                        rev = the revision the data was built on. STALE = another
 *                                        device saved first; the answer carries the newer rev + data.
 *                                        Careers live on the account only, never on this device.
 */
(function () {
  'use strict';
  if (window.SpitzProfile) return;

  var API = 'https://script.google.com/a/macros/misdtx.net/s/AKfycbzH0gT5aNu9YkesvNHL-pL6nm-gPOh3p1u-DfvI5HYbw4xC1kg_KcI3-dNLkSwHwmqu/exec';
  var HELLO_WAIT_MS = 9000, CALL_WAIT_MS = 20000, RETRY_MS = 30000;
  var QUEUE_KEY = 'spitz_profile_queue_v1', QUEUE_MAX_AGE = 3 * 3600e3;
  // Apps Script serves the frame from n-<id>-script.googleusercontent.com.
  var FRAME_ORIGIN = /^https:\/\/n-[a-z0-9-]+-script\.googleusercontent\.com$/;
  // Answers the server gives once and for all: stop retrying these.
  var FINAL = { ALREADY: 1, OVERLAP: 1, BADTICKET: 1, OLDTICKET: 1, TOOSHORT: 1, BADGAME: 1 };

  var P = {
    status: 'checking', hint: '', pid: '', connected: false, profile: null, game: '', needName: false,
    matches: matches, onChange: onChange, init: init, signIn: signIn, setName: setName,
    startMatch: startMatch, finishMatch: finishMatch, loadProgress: loadProgress, saveProgress: saveProgress
  };
  var listeners = [], nonce = '', bridge = null, bridgeOrigin = '', popup = null, viaPopup = false;
  var waiting = {}, nextId = 1, firstAnswer = null, firstResolve = null, sending = Promise.resolve(), retryTimer = 0;
  // session = which accepted hello is current; answers that started under an older one are ignored.
  var session = 0;

  function newNonce() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
  function emit() { listeners.forEach(function (fn) { try { fn(P); } catch (e) {} }); }
  function onChange(fn) { if (typeof fn === 'function') listeners.push(fn); }
  function settle(st) {
    P.status = st;
    if (firstResolve) { var r = firstResolve; firstResolve = null; r(st); }
    emit();
  }
  function signOut() {
    session++; bridge = null; P.pid = ''; P.hint = ''; P.profile = null; P.needName = false; P.connected = false;
    settle('guest');
  }

  function matches(game) {
    if (P.status !== 'signed' || !P.profile || !P.profile.games) return 0;
    var g = P.profile.games[game || P.game];
    return g ? (g.matches | 0) : 0;
  }

  function init(opts) {
    opts = opts || {};
    if (firstAnswer) return firstAnswer;
    P.game = String(opts.game || '');
    firstAnswer = new Promise(function (res) { firstResolve = res; });
    if (opts.dev) { settle('dev'); return firstAnswer; }
    window.addEventListener('message', onMessage);
    hello('frame');
    setTimeout(function () { if (P.status === 'checking') settle('guest'); }, HELLO_WAIT_MS);
    return firstAnswer;
  }

  function hello(mode) {
    nonce = newNonce();
    var src = API + '?op=hello&mode=' + mode + '&origin=' + encodeURIComponent(location.origin) + '&nonce=' + nonce;
    if (mode === 'popup') { popup = window.open(src, 'spitz_signin', 'width=420,height=260'); return; }
    var f = document.createElement('iframe');
    f.src = src;
    f.title = 'School sign-in check';
    f.setAttribute('aria-hidden', 'true');
    f.tabIndex = -1;
    f.style.cssText = 'position:absolute;width:1px;height:1px;border:0;left:-9999px;top:0';
    (document.body || document.documentElement).appendChild(f);
  }

  function signIn() {
    if (P.status === 'dev' || (P.status === 'signed' && P.connected)) return;
    hello('popup');
  }

  function fromPopup(src) {
    try { return !!popup && !popup.closed && src.top === popup; } catch (e) { return false; }
  }

  function onMessage(ev) {
    if (!FRAME_ORIGIN.test(ev.origin)) return;
    var m = ev.data;
    if (!m || m.nonce !== nonce) return;
    if (m.type === 'spitz-profile-reply') {
      if (ev.source !== bridge || ev.origin !== bridgeOrigin) return;   // only the current bridge answers
      var done = waiting[m.id];
      if (done) { delete waiting[m.id]; done(m.res || { ok: false, reason: 'EMPTY' }); }
      return;
    }
    if (m.type !== 'spitz-profile-hello') return;
    if (!m.ok || !m.pid) { if (P.status === 'checking') settle('guest'); return; }
    // A new hello replaces everything from before; nothing carries over between students.
    if (P.pid && P.pid !== m.pid) signOut();
    var mine = ++session;
    bridge = ev.source; bridgeOrigin = ev.origin; viaPopup = fromPopup(ev.source);
    P.pid = m.pid; P.connected = true;
    call({ op: 'read' }).then(function (r) {
      if (mine !== session) return;   // a newer sign-in took over while this read was out
      if (!r.ok) { signOut(); return; }   // signed in only after a good read
      P.profile = r.profile; P.hint = r.name || 'your school account'; P.needName = !!r.needName;
      settle('signed');
      flushQueue();
    });
  }

  function bridgeOpen() {
    if (!bridge) return false;
    if (viaPopup && popup && popup.closed) { if (P.connected) { P.connected = false; emit(); } return false; }
    return true;
  }

  // Every answer must be for the student this page signed in as; anything else signs out.
  function call(req) {
    var forPid = P.pid, gen = session;
    return new Promise(function (resolve) {
      if (!bridgeOpen()) return resolve({ ok: false, reason: 'OFFLINE' });
      var id = nextId++;
      waiting[id] = resolve;
      setTimeout(function () { if (waiting[id]) { delete waiting[id]; resolve({ ok: false, reason: 'OFFLINE' }); } }, CALL_WAIT_MS);
      // expect = the student this page signed in as; the server refuses to act for anyone else.
      var body = {}; for (var k in req) body[k] = req[k]; body.expect = forPid;
      try { bridge.postMessage({ type: 'spitz-profile-call', nonce: nonce, id: id, req: body }, bridgeOrigin); }
      catch (e) { delete waiting[id]; resolve({ ok: false, reason: 'OFFLINE' }); }
    }).then(function (r) {
      r = r || { ok: false, reason: 'EMPTY' };
      if (gen !== session) return r.ok ? { ok: false, reason: 'OFFLINE' } : r;   // started under an older sign-in: never signs out the new one
      if ((r.pid && r.pid !== forPid) || r.reason === 'WRONGSTUDENT') { signOut(); return { ok: false, reason: 'WRONGSTUDENT' }; }
      if (r.reason === 'NOSIGNIN') signOut();
      return r;
    });
  }

  function startMatch() {
    if (P.status !== 'signed' || !P.game) return Promise.resolve(null);
    return call({ op: 'startMatch', game: P.game }).then(function (r) { return r.ok ? r.ticket : null; });
  }

  // The ticket is written to this device FIRST, then sent; it is removed only on a final
  // answer. Sends go one at a time, so a retry never races a live finish.
  function finishMatch(ticket) {
    if (P.status !== 'signed' || !ticket) return Promise.resolve({ counted: false, reason: 'GUEST', matches: matches(), saved: false });
    var saved = queueAdd(P.pid, ticket);
    return send(P.pid, ticket).then(function (r) { r.saved = saved; return r; });
  }

  function send(pid, ticket) {
    var job = sending.then(function () {
      if (P.status !== 'signed' || P.pid !== pid) return { counted: false, reason: 'PENDING', matches: matches() };
      return call({ op: 'finishMatch', ticket: ticket }).then(function (r) {
        if (r.ok && (r.counted || FINAL[r.reason])) {
          queueRemove(ticket);
          if (r.profile) { P.profile = r.profile; emit(); }
          return { counted: !!r.counted, reason: r.reason || '', matches: matches() };
        }
        if (!r.ok && FINAL[r.reason]) { queueRemove(ticket); return { counted: false, reason: r.reason, matches: matches() }; }
        scheduleRetry();
        return { counted: false, reason: 'PENDING', matches: matches() };
      });
    });
    sending = job.then(function () {}, function () {});
    return job;
  }

  // ---- device queue: unconfirmed tickets only, filed by profile id ----
  function readQueue() {
    try { var q = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); return Array.isArray(q) ? q : []; }
    catch (e) { return []; }
  }
  function writeQueue(q) {
    try {
      if (q.length) localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); else localStorage.removeItem(QUEUE_KEY);
      return true;
    } catch (e) { return false; }
  }
  function fresh(q) { var now = Date.now(); return q.filter(function (x) { return x && x.ticket && now - x.at < QUEUE_MAX_AGE; }); }
  function queueAdd(pid, ticket) {
    var q = fresh(readQueue());
    if (!q.some(function (x) { return x.ticket === ticket; })) q.push({ pid: pid, ticket: ticket, at: Date.now() });
    if (!writeQueue(q.slice(-20))) return false;
    return readQueue().some(function (x) { return x.ticket === ticket; });
  }
  function queueRemove(ticket) { writeQueue(fresh(readQueue()).filter(function (x) { return x.ticket !== ticket; })); }

  function flushQueue() {
    var q = fresh(readQueue());
    writeQueue(q);
    q.filter(function (x) { return x.pid === P.pid; }).forEach(function (x) { send(x.pid, x.ticket); });
  }
  function scheduleRetry() {
    if (retryTimer) return;
    retryTimer = setTimeout(function () { retryTimer = 0; if (P.status === 'signed') flushQueue(); }, RETRY_MS);
  }

  // Saved careers: one record per student per game, on the account only (nothing kept here).
  function loadProgress(game) {
    if (P.status !== 'signed') return Promise.resolve({ ok: false, reason: 'GUEST' });
    return call({ op: 'loadProgress', game: String(game || P.game) });
  }
  function saveProgress(game, rev, data, id) {
    if (P.status !== 'signed') return Promise.resolve({ ok: false, reason: 'GUEST' });
    return call({ op: 'saveProgress', game: String(game || P.game), rev: rev, data: data, id: String(id || '') });
  }

  // A student not on Kody's Names tab types "First L." once. Kody's tab always wins.
  function setName(name) {
    if (P.status !== 'signed' || !P.needName) return Promise.resolve({ ok: false, reason: 'NOTNEEDED' });
    return call({ op: 'setName', name: String(name || '').slice(0, 40) }).then(function (r) {
      if (r.ok) { P.hint = r.name; P.needName = false; if (r.profile) P.profile = r.profile; emit(); }
      else if (r.reason === 'NAMESET' && r.name) { P.hint = r.name; P.needName = false; emit(); }
      return r;
    });
  }

  window.SpitzProfile = P;
})();
