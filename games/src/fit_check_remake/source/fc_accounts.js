// Fit Check account host (window.fitCheckAccounts) on the shared Arcade profile helper.
// The career lives on the student's school account only: nothing is written to this device.
// open(onIdentityChange) -> null (guest: session only) or { load(), save(snapshot) }.
// Another device may save first. The server then answers STALE with its newer career, and the
// changes made here since the last good save are merged on top of it (stars and covers add up,
// favourites and saved pieces keep this device's edits), so neither device loses a show.
(function () {
  'use strict';
  var GAME = 'fit_check';
  // PRIVATE BUILD: no real student accounts. Accounts run only on a local test server
  // (http://localhost or 127.0.0.1 with ?accounts=1, where tests answer for Google).
  var LIVE = false;
  var host = location.hostname, local = host === 'localhost' || host === '127.0.0.1';
  var useAccounts = LIVE || (local && /[?&]accounts=1\b/.test(location.search));

  var COVERS = 120, FAVS = 60, CREDITS = 300;
  function nat(n) { return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0; }
  // Shape check before anything from the server is merged or loaded (the game checks the rest on load).
  function valid(d) {
    return !!d && typeof d === 'object' && !Array.isArray(d) && nat(d.stars) && nat(d.shows) && nat(d.count) && nat(d.best) &&
      Array.isArray(d.issues) && d.issues.length <= d.count && d.issues.every(function (x) { return x && typeof x.uid === 'string' && typeof x.fav === 'boolean' && (x.s === undefined || nat(x.s)); }) &&
      (d.pieces === undefined || (Array.isArray(d.pieces) && d.pieces.every(nat))) &&
      (d.credited === undefined || (Array.isArray(d.credited) && d.credited.every(function (u) { return typeof u === 'string'; })));
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  // Shelf rules, applied after every merge and to every loaded career (two devices can each fill
  // their own shelf): at most 60 favourites (the OLDEST favourites lose their heart; no cover is
  // lost for it), then at most 120 covers (shelve).
  // Past 120 covers the oldest one goes, but never a favourite, one of the newest nine (rivals follow
  // them) or one of the three best (the career finale shows them; ties keep the newer cover).
  // topKept says the three best on the shelf are the best of the whole career. It is false for a career
  // that lost covers under the older rule, so the finale can word itself honestly.
  function shelve(d) {
    d.topKept = d.topKept === true || d.issues.length === d.count;
    while (d.issues.length > COVERS) {
      var top = d.issues.slice().sort(function (a, b) { return b.points - a.points; }).slice(0, 3), k = -1;
      for (var i = d.issues.length - 1; i >= 9; i--) if (!d.issues[i].fav && top.indexOf(d.issues[i]) < 0) { k = i; break; }
      if (k < 0) break; d.issues.splice(k, 1);
    }
    return d;
  }
  function normalize(d) {
    var favs = 0;
    d.issues.forEach(function (x) { if (x.fav && ++favs > FAVS) x.fav = false; });
    shelve(d);
    if (d.credited && d.credited.length > CREDITS) d.credited = d.credited.slice(-CREDITS);
    return d;
  }
  // career = { careerVersion, stars, shows, count, best, issues:[{uid,num,t,i,points,v,fav,s}], pieces:[...], credited:[uid...], topKept }
  // A look is counted once, by its cover uid: every look adds one cover carrying the stars it earned (s)
  // and, on the third look (i === 2), one show. If the server already holds a look this device added
  // (its reply was lost and the save id has left the server's history), that look's stars and show are
  // NOT added again. credited remembers the last 300 counted uids, so this holds after a cover is removed.
  function merge(server, base, local) {
    if (!server) return normalize(clone(local));
    var out = clone(server), b = base || { stars: 0, shows: 0, count: 0, best: 0, issues: [], pieces: [] };
    var seen = {}, baseFav = {}, counted = {};
    out.issues.forEach(function (x) { seen[x.uid] = x; counted[x.uid] = 1; });
    (out.credited || []).forEach(function (u) { counted[u] = 1; });
    b.issues.forEach(function (x) { baseFav[x.uid] = x.fav; });
    var mine = local.issues.filter(function (x) { return !(x.uid in baseFav); });
    var already = mine.filter(function (x) { return counted[x.uid]; });
    var added = mine.filter(function (x) { return !counted[x.uid]; });
    var skipStars = already.reduce(function (n, x) { return n + (x.s | 0); }, 0);
    var skipShows = already.filter(function (x) { return x.i === 2; }).length;
    out.stars += Math.max(0, local.stars - b.stars - skipStars);
    out.shows += Math.max(0, local.shows - b.shows - skipShows);
    out.best = Math.max(out.best | 0, local.best | 0);
    local.issues.forEach(function (x) { if (seen[x.uid] && x.uid in baseFav && x.fav !== baseFav[x.uid]) seen[x.uid].fav = x.fav; });
    var count = out.count | 0;
    added.slice().reverse().forEach(function (x) { var y = clone(x); y.num = ++count; out.issues.unshift(y); });
    out.count = count;
    var cr = out.credited || out.issues.map(function (x) { return x.uid; }).reverse();
    added.slice().reverse().forEach(function (x) { if (cr.indexOf(x.uid) < 0) cr.push(x.uid); });
    out.credited = cr;
    var bp = b.pieces || [], lp = local.pieces || [], sp = out.pieces || [];
    var gone = bp.filter(function (n) { return lp.indexOf(n) < 0; }), fresh = lp.filter(function (n) { return bp.indexOf(n) < 0; });
    out.pieces = fresh.concat(sp.filter(function (n) { return gone.indexOf(n) < 0 && fresh.indexOf(n) < 0; }));
    out.careerVersion = Math.max(out.careerVersion | 0, local.careerVersion | 0);
    return normalize(out);
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  window.fitCheckAccounts = {
    merge: merge,
    normalize: normalize,
    shelve: shelve,
    // onIdentityChange(): the signed-in student changed or signed out; the game must clear and reload.
    // onStatus(state): 'saved' | 'retrying' | 'failed' for the newest snapshot, including background retries.
    open: function (onIdentityChange, onStatus) {
      if (!useAccounts || !window.SpitzProfile) return Promise.resolve(null);
      if (navigator.onLine === false) return Promise.resolve(null);   // no Wi-Fi at all: play as a guest now instead of waiting for sign-in to time out
      var P = window.SpitzProfile, status = typeof onStatus === 'function' ? onStatus : function () {};
      return P.init({ game: GAME }).then(function (st) {
        if (st !== 'signed') {
          // Signed in later (pop-up): start over as that student.
          P.onChange(function (p) { if (p.status === 'signed') onIdentityChange(); });
          return null;
        }
        // stored = the career as the server holds it at rev; acked = this page's career at its last good save.
        // inflight = a save whose answer never came (it may or may not have been applied). It is resent
        // with the SAME id before anything newer is sent: the server answers dup if it already applied it,
        // so a lost reply can never count a look twice (and merge() checks cover uids as a second guard).
        // Two separate stops: ended = this student is gone (always clear + reload, whatever else happened);
        // halted = writing stopped after a bad answer (the student is still here, nothing more is sent).
        var pid = P.pid, rev = 0, stored = null, acked = null, inflight = null, ended = false, halted = false;
        var latest = null, timer = 0, retries = 0, queue = Promise.resolve();
        function watch() {
          if (ended || (P.status === 'signed' && P.pid === pid)) return;
          ended = true; clearTimeout(timer); timer = 0; inflight = null; latest = null;
          onIdentityChange();
        }
        P.onChange(watch);
        function mine() { watch(); return !ended; }
        function writable() { return mine() && !halted; }
        function halt() { halted = true; inflight = null; clearTimeout(timer); timer = 0; status('failed'); }
        function newId() { return 'fc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
        function send(job) { return P.saveProgress(GAME, job.rev, job.data, job.id); }
        // Applies a final answer for job. Returns 'done', 'stale' (not applied, server moved on), 'retry' or 'bad'.
        function settle(job, r) {
          if (r.ok) {
            if (r.dup) { if (!valid(r.data)) return 'bad'; stored = clone(r.data); } else stored = job.data;
            rev = r.rev; acked = job.local; return 'done';
          }
          if (r.reason === 'STALE') { if (r.data != null && !valid(r.data)) return 'bad'; rev = r.rev; stored = r.data == null ? null : clone(r.data); return 'stale'; }
          if (r.reason === 'OFFLINE' || r.reason === 'BUSY' || r.reason === 'SERVER' || r.reason === 'EMPTY') return 'retry';
          return 'bad';
        }
        // Resolves to null (nothing in flight), 'done' (applied, now acked), 'stale' (not applied) or false.
        function settleInflight() {
          if (!inflight) return Promise.resolve(null);
          var job = inflight;
          return send(job).then(function (r) {
            if (!mine()) return false;
            var s = settle(job, r);
            if (s === 'done' || s === 'stale') { inflight = null; return s; }
            if (s === 'bad') halt();
            return false;
          });
        }
        var api = {
          load: function () {
            return P.loadProgress(GAME).then(function (r) {
              if (!mine()) throw new Error('identity');
              if (!r.ok) throw new Error(r.reason || 'load');
              if (r.data != null && !valid(r.data)) throw new Error('invalid');
              var d = r.data == null ? null : normalize(clone(r.data));
              rev = r.rev; stored = r.data == null ? null : clone(r.data); acked = d ? clone(d) : null;
              return d;
            });
          },
          // Saves run one at a time, in order.
          save: function save(snapshot) {
            var local = clone(snapshot); latest = local;
            var job = queue.then(function () { return run(local); });
            queue = job.then(function () {}, function () {});
            return job;
          }
        };
        function run(local) {
          if (!writable()) { if (!ended && local === latest) status('failed'); return Promise.resolve(false); }
          // A save that couldn't finish is tried again in the background (the last look of a visit too).
          function later(ok) {
            clearTimeout(timer); timer = 0;
            if (ended) return ok;
            if (ok) { retries = 0; status('saved'); return ok; }
            if (halted) return ok;
            if (retries < 6) { status('retrying'); timer = setTimeout(function () { retries++; if (latest && writable()) api.save(latest); }, 15000 * (retries + 1)); }
            else status('failed');
            return ok;
          }
          function attempt(tries) {
            var job = { id: newId(), rev: rev, data: merge(stored, acked, local), local: local };
            return send(job).then(function (r) {
              if (!mine()) return false;
              var s = settle(job, r);
              if (s === 'done') return true;
              if (s === 'stale' && tries > 0) return attempt(tries - 1);
              if (s === 'retry') inflight = job;
              if (s === 'bad') halt();
              return false;
            });
          }
          var held = inflight;
          return settleInflight().then(function (s) {
            if (s === false || !writable()) return false;
            // The resent save was this same snapshot and it is now on the account: nothing more to send.
            if (s === 'done' && held && same(held.local, local)) return true;
            return attempt(3);
          }).then(function (ok) { return local === latest ? later(ok) : ok; });
        }
        return api;
      });
    }
  };
})();
