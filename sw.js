/* Spitz Math offline cache for the launch pad, the arcade hub and the leaderboard (registered by those three pages).
   Game pages have their own cache (games/sw.js); this one only answers for pages it controls, and only for:
   - the launch pad (/), the hub (/arcade/), the leaderboard, games/catalog.js, data/topics.json, data/leaderboard.json:
     asked from the site first, so a change shows up on the very next visit. If the site hasn't answered in 2.5 s
     (crawling school Wi-Fi) or fails, the saved copy opens instead.
   - fonts (also the hub's own in arcade/fusion/fonts/): kept once fetched (a changed font gets a new file name).
   - 12-17 swap: the hub is the Fusion page; news.json and the old /arcade/fusion/ address (now a forwarder) are asked from the site first too.
   - pictures (game cards, launch pad art): the saved copy opens at once and a fresh copy is fetched behind it, so a replaced
     picture shows on the next visit without bumping VERSION (2026-11-19: a replaced card picture used to stay old forever).
   Everything else (Checkpoint, teacher pages, the answer log, Google) goes straight to the network.
   Bump VERSION to throw away every old copy at once. */
var VERSION = 'spitz-root-v3', CACHE = VERSION;

self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return /^spitz-root-/.test(k) && k !== CACHE; }).map(function(k){ return caches.delete(k); })); })
    .then(function(){ return self.clients.claim(); }));
});

/* 12-18 review: every cache write is handed to the event's waitUntil, so the worker is not stopped before the copy is saved */
function save(key, res){ if(!(res && res.status === 200 && res.type === 'basic')) return Promise.resolve(); var c = res.clone(); return caches.open(CACHE).then(function(ca){ return ca.put(key, c); }).catch(function(){}); }
function put(key, res, e){ var w = save(key, res); if(e) try{ e.waitUntil(w); }catch(x){} return res; }
function cacheFirst(req, e){ return caches.open(CACHE).then(function(ca){ return ca.match(req).then(function(hit){ return hit || fetch(req).then(function(res){ return put(req, res, e); }); }); }); }
/* saved copy now, fresh copy saved for next time (pictures) */
function staleWhileRevalidate(req, e){
  return caches.open(CACHE).then(function(ca){ return ca.match(req).then(function(hit){
    var net = fetch(req).then(function(res){ return put(req, res, e); });
    if(hit){ e.waitUntil(net.catch(function(){})); return hit; }   // keeps the worker alive until the fresh copy is saved
    return net;
  }); });
}
var WAIT = 2500;
function networkFirst(req, key, e){
  var net = fetch(req).then(function(res){ return put(key, res, e); });
  if(e) try{ e.waitUntil(net.catch(function(){})); }catch(x){}   // keep the worker alive past respondWith when the cached copy wins at WAIT and the site answers late
  var saved = function(){ return caches.open(CACHE).then(function(ca){ return ca.match(key); }); };
  return new Promise(function(done){
    var settled = false, timer = setTimeout(function(){ saved().then(function(hit){ if(hit && !settled){ settled = true; done(hit); } }); }, WAIT);
    net.then(function(res){ if(!settled){ settled = true; clearTimeout(timer); done(res); } },
      function(){ clearTimeout(timer); saved().then(function(hit){ if(!settled){ settled = true; done(hit || Response.error()); } }); });
  });
}

var PAGES = /^\/(index\.html)?$|^\/arcade\/(index\.html)?$|^\/leaderboard(\.html)?$|^\/games\/catalog\.js$|^\/data\/(topics|leaderboard|news)\.json$|^\/arcade\/fusion\/(index\.html)?$/;
/* which rule a same-site address follows: 'page' (site first, one copy per path), 'font', 'pic', or nothing */
function rule(u){ var p = u.pathname;
  if(u.origin !== location.origin || /^\/(checkpoint|teacher|topics|stats|board|warmup)/.test(p)) return '';
  if(PAGES.test(p)) return 'page';
  if(/^\/fonts\/|^\/arcade\/fusion\/fonts\//.test(p)) return 'font';
  if(/^\/games\/cards\/|^\/arcade\/fusion\/img\/|^\/[^\/]+\.(png|webp|jpg|svg|ico)$/.test(p)) return 'pic';
  return ''; }
self.addEventListener('fetch', function(e){
  var req = e.request; if(req.method !== 'GET') return;
  var u = new URL(req.url), r = rule(u);
  if(r === 'page') return e.respondWith(networkFirst(req, u.origin + u.pathname, e));      // one copy per page, whatever ?v= it was asked with
  if(r === 'font') return e.respondWith(cacheFirst(req, e));
  if(r === 'pic') return e.respondWith(staleWhileRevalidate(req, e));
});
/* 12-18: on a first visit the page loaded before this worker was running, so nothing was saved and the page did not open offline
   until a second visit. The page now sends the files it already loaded; each one this worker would save is fetched (usually from the
   browser's own cache, so no extra download) and saved under the same key the fetch rules use. */
self.addEventListener('message', function(e){
  var list = e.data && e.data.warm; if(!Array.isArray(list)) return;
  e.waitUntil(Promise.all(list.slice(0, 200).map(function(s){ try{ var u = new URL(s, location.href), r = rule(u); if(!r) return null;
    return fetch(u.href).then(function(res){ return save(r === 'page' ? u.origin + u.pathname : u.href, res); }).catch(function(){}); }catch(x){ return null; } })));
});
