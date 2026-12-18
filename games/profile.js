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
 * The page only ever sees a profile id (a keyed hash) and "First L." for the student's own
 * screen. No email, password or token is held here.
 *
 * Kept on the device: ONLY finished-match tickets that could not be sent (offline), filed
 * under the profile id that earned them, and sent only when that same student is signed in
 * again. No profile, roster or progress is stored locally, so a second student on the same
 * device never inherits anything. Guests are never saved or queued.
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
 *   SpitzProfile.connected            false after the pop-up was closed (calls then queue)
 *   SpitzProfile.matches(game?)       finished matches the server has counted (0 for guests)
 *   SpitzProfile.profile              last profile record from the server (read only)
 *   SpitzProfile.onChange(fn)         fn(SpitzProfile) after every change
 *   SpitzProfile.signIn()             open the pop-up (call from a click). Retries sign-in.
 *   SpitzProfile.startMatch()         at tipoff -> Promise of a ticket string, or null.
 *                                        Keep the ticket in the run save so a reload keeps it.
 *   SpitzProfile.finishMatch(ticket)  at the final whistle -> Promise of
 *                                        { counted, reason, matches }. Never throws.
 */
(function () {
  'use strict';
  if (window.SpitzProfile) return;

  var API = 'https://script.google.com/a/macros/misdtx.net/s/AKfycbzH0gT5aNu9YkesvNHL-pL6nm-gPOh3p1u-DfvI5HYbw4xC1kg_KcI3-dNLkSwHwmqu/exec';
  var HELLO_WAIT_MS = 9000, CALL_WAIT_MS = 20000;
  var QUEUE_KEY = 'spitz_profile_queue_v1', QUEUE_MAX_AGE = 3 * 3600e3;
  var FRAME_ORIGIN = /^https:\/\/[a-z0-9-]+-script\.googleusercontent\.com$|^https:\/\/[a-z0-9-]+\.script\.googleusercontent\.com$|^https:\/\/script\.google\.com$/;

  var P = {
    status: 'checking', hint: '', pid: '', connected: false, profile: null, game: '', needName: false,
    matches: matches, onChange: onChange, init: init, signIn: signIn, setName: setName,
    startMatch: startMatch, finishMatch: finishMatch
  };
  var listeners = [], nonce = '', bridge = null, bridgeOrigin = '', popup = null;
  var waiting = {}, nextId = 1, firstAnswer = null, firstResolve = null, viaPopup = false, popupNonce = '';

  function newNonce() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
  function emit() { listeners.forEach(function (fn) { try { fn(P); } catch (e) {} }); }
  function onChange(fn) { if (typeof fn === 'function') listeners.push(fn); }
  function settle(st) {
    P.status = st;
    if (firstResolve) { var r = firstResolve; firstResolve = null; r(st); }
    emit();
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
    if (location.protocol !== 'https:' && !opts.allowHttp) { settle('guest'); return firstAnswer; }
    window.addEventListener('message', onMessage);
    hello('frame');
    setTimeout(function () { if (P.status === 'checking') settle('guest'); }, HELLO_WAIT_MS);
    return firstAnswer;
  }

  function hello(mode) {
    nonce = newNonce();
    var src = API + '?op=hello&mode=' + mode + '&origin=' + encodeURIComponent(location.origin) + '&nonce=' + nonce;
    if (mode === 'popup') { popupNonce = nonce; popup = window.open(src, 'spitz_signin', 'width=420,height=260'); return; }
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

  function onMessage(ev) {
    if (!FRAME_ORIGIN.test(ev.origin)) return;
    var m = ev.data;
    if (!m || m.nonce !== nonce) return;
    if (m.type === 'spitz-profile-reply') {
      var done = waiting[m.id];
      if (done) { delete waiting[m.id]; done(m.res || { ok: false, reason: 'EMPTY' }); }
      return;
    }
    if (m.type !== 'spitz-profile-hello') return;
    if (!m.ok) { if (P.status === 'checking') settle('guest'); return; }
    // A different student than before on this page (should not happen without a reload):
    // drop everything from the old one.
    if (P.pid && P.pid !== m.pid) P.profile = null;
    bridge = ev.source; bridgeOrigin = ev.origin; viaPopup = m.nonce === popupNonce;
    P.pid = m.pid; P.hint = m.hint; P.needName = !!m.needName; P.connected = true;
    call({ op: 'read' }).then(function (r) {
      if (r.ok) { P.profile = r.profile; if (r.name) P.hint = r.name; P.needName = !!r.needName; }
      settle('signed');
      flushQueue();
    });
  }

  function bridgeOpen() {
    if (!bridge) return false;
    if (viaPopup && popup && popup.closed) { if (P.connected) { P.connected = false; emit(); } return false; }
    return true;
  }

  function call(req) {
    return new Promise(function (resolve) {
      if (!bridgeOpen()) return resolve({ ok: false, reason: 'OFFLINE' });
      var id = nextId++;
      waiting[id] = resolve;
      setTimeout(function () { if (waiting[id]) { delete waiting[id]; resolve({ ok: false, reason: 'OFFLINE' }); } }, CALL_WAIT_MS);
      try { bridge.postMessage({ type: 'spitz-profile-call', nonce: nonce, id: id, req: req }, bridgeOrigin); }
      catch (e) { delete waiting[id]; resolve({ ok: false, reason: 'OFFLINE' }); }
    });
  }

  function startMatch() {
    if (P.status !== 'signed' || !P.game) return Promise.resolve(null);
    return call({ op: 'startMatch', game: P.game }).then(function (r) { return r.ok ? r.ticket : null; });
  }

  function finishMatch(ticket) {
    if (P.status !== 'signed' || !ticket) return Promise.resolve({ counted: false, reason: 'GUEST', matches: matches() });
    var pid = P.pid;
    return call({ op: 'finishMatch', ticket: ticket }).then(function (r) {
      if (r.ok) {
        P.profile = r.profile; emit();
        return { counted: !!r.counted, reason: r.reason || '', matches: matches() };
      }
      if (r.reason === 'OFFLINE') { queue(pid, ticket); return { counted: false, reason: 'QUEUED', matches: matches() }; }
      return { counted: false, reason: r.reason || 'ERROR', matches: matches() };
    });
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

  // ---- offline queue: tickets only, filed by profile id ----
  function readQueue() {
    try { var q = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); return Array.isArray(q) ? q : []; }
    catch (e) { return []; }
  }
  function writeQueue(q) {
    try { if (q.length) localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); else localStorage.removeItem(QUEUE_KEY); } catch (e) {}
  }
  function queue(pid, ticket) {
    var now = Date.now(), q = readQueue().filter(function (x) { return now - x.at < QUEUE_MAX_AGE; });
    if (!q.some(function (x) { return x.ticket === ticket; })) q.push({ pid: pid, ticket: ticket, at: now });
    writeQueue(q.slice(-20));
  }
  function flushQueue() {
    var now = Date.now(), q = readQueue().filter(function (x) { return now - x.at < QUEUE_MAX_AGE; });
    var mine = q.filter(function (x) { return x.pid === P.pid; });
    writeQueue(q.filter(function (x) { return x.pid !== P.pid; }));
    mine.forEach(function (x) {
      call({ op: 'finishMatch', ticket: x.ticket }).then(function (r) {
        if (r.ok) { P.profile = r.profile; emit(); }
        else if (r.reason === 'OFFLINE') queue(x.pid, x.ticket);
      });
    });
  }

  window.SpitzProfile = P;
})();
