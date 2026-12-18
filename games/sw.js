/* Spitz Arcade offline cache (registered by games/kit.js, works only inside games/).
   On slow school Wi-Fi a game the Chromebook has opened before still opens from its own saved copy, even with no Wi-Fi at all.
   - fonts: kept once fetched (a changed font gets a new file name)
   - pictures and sound files (Rook & Ruin's audio/): the saved copy plays at once and a fresh copy is fetched behind it, so a
     replaced file shows up on the next visit (2026-11-19: sounds were never saved, so Rook & Ruin went silent when Wi-Fi dropped)
   - game pages, kit.js, questions.js, scorecode.js: asked from the site first, so a fix shows up on the very next visit (2026-10-24).
     If the site hasn't answered in 2.5 seconds (crawling Wi-Fi) the saved copy opens instead, and the new one is still saved for next time.
   - data/*.json (teacher settings) is read by questions.js with a request the cache never sees
   Bump VERSION to throw away every old copy at once. */
var VERSION = 'spitz-v12', CACHE = VERSION;

self.addEventListener('install', function(e){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return /^spitz-v/.test(k) && k !== CACHE; }).map(function(k){ return caches.delete(k); })); })
    .then(function(){ return self.clients.claim(); }));
});

/* 12-18 review: every cache write is handed to the event's waitUntil, so the worker is not stopped before the copy is saved */
function save(key, res){ if(!(res && res.status === 200 && res.type === 'basic')) return Promise.resolve(); var c = res.clone(); return caches.open(CACHE).then(function(ca){ return ca.put(key, c); }).catch(function(){}); }
function put(key, res, e){ var w = save(key, res); if(e) try{ e.waitUntil(w); }catch(x){} return res; }
function cacheFirst(req, e){ return caches.match(req).then(function(hit){ return hit || fetch(req).then(function(res){ return put(req, res, e); }); }); }
function staleWhileRevalidate(req, e){
  return caches.match(req).then(function(hit){
    var net = fetch(req).then(function(res){ return put(req, res, e); });
    if(hit){ e.waitUntil(net.catch(function(){})); return hit; }   // keeps the worker alive until the fresh copy is saved
    return net;
  });
}
/* the site first; the saved copy if the site fails, or is slower than WAIT ms and a saved copy exists */
var WAIT = 2500;
function networkFirst(req, key, e){
  key = key || req;
  var net = fetch(req).then(function(res){ return put(key, res, e); });
  if(e) try{ e.waitUntil(net.catch(function(){})); }catch(x){}   // keep the worker alive past respondWith when the cached copy wins at WAIT and the site answers late
  return new Promise(function(done){
    var settled = false, timer = setTimeout(function(){ caches.match(key).then(function(hit){ if(hit && !settled){ settled = true; done(hit); } }); }, WAIT);
    net.then(function(res){ if(!settled){ settled = true; clearTimeout(timer); done(res); } },
      function(){ clearTimeout(timer); caches.match(key).then(function(hit){ if(!settled){ settled = true; done(hit || Response.error()); } }); });
  });
}

/* which rule a same-site address follows: 'font', 'pic', 'page' (site first, one copy per game) or nothing */
function rule(u){ var p = u.pathname; if(u.origin !== location.origin) return '';           // Google Forms, the answer log etc. go straight to the network
  if(/\/fonts\/|\.woff2$/.test(p)) return 'font';
  if(/\.(png|webp|jpg|svg|ico|ogg|mp3|wav|m4a)$/.test(p)) return 'pic';
  if(/\/games\/[^\/]+\.(html|js)$/.test(p) && !/\/sw\.js$/.test(p)) return 'page';
  return ''; }
self.addEventListener('fetch', function(e){
  var req = e.request; if(req.method !== 'GET') return;
  var u = new URL(req.url), r = rule(u);
  if(r === 'font') return e.respondWith(cacheFirst(req, e));
  if(r === 'pic') return e.respondWith(staleWhileRevalidate(req, e));
  if(r === 'page') return e.respondWith(networkFirst(req, u.origin + u.pathname, e));   // one copy per game, whatever ?set= it opened with
});
/* 12-18: on a first visit the game loaded before this worker was running, so nothing was saved and it did not open offline until a
   second visit. kit.js now sends the files the page already loaded; each one this worker would save is fetched (usually from the
   browser's own cache, so no extra download) and saved under the same key the fetch rules use. */
self.addEventListener('message', function(e){
  var list = e.data && e.data.warm; if(!Array.isArray(list)) return;
  e.waitUntil(Promise.all(list.slice(0, 200).map(function(s){ try{ var u = new URL(s, location.href), r = rule(u); if(!r) return null;
    return fetch(u.href).then(function(res){ return save(r === 'page' ? u.origin + u.pathname : u.href, res); }).catch(function(){}); }catch(x){ return null; } })));
});
