"""Builds party/games/*.html from the untouched Multiplayer Agent starters in party/src/starters (MIT, see LICENSE_multiplayeragent.txt).
   Each game: Firebase room shim instead of the MP SDK, room from the link, Party hooks (boost, crowd effects, report for the show),
   fixed bot seats, a longer join window. Run from the repo root: python3 arcade/knockout/src/patch_games.py"""
import pathlib, re
root = pathlib.Path(__file__).resolve().parents[3]; src = root/'arcade/knockout/src/starters'; out = root/'arcade/knockout/games'
FB = ('<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>'
      '<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"></script>'
      '<script src="../mpfb.js"></script><script src="party_pre.js"></script>')
def rep(s, old, new, n=1):
    assert s.count(old) >= 1, ('missing', old[:80]); return s.replace(old, new, n)
def common(s, slug):
    s = rep(s, '<script src="https://cdn.multiplayeragent.com/sdk/mp.global.js"></script>', FB)
    s = re.sub(r"room: '([a-z\-]+)'", "room: (new URLSearchParams(location.search).get('room')||'\\1')", s, count=1)
    s = rep(s, '<head>', '<head>\n<!-- Spitz Party minigame, remixed from the Multiplayer Agent starter "%s" (MIT License, Copyright (c) 2026 Multiplayer Agent). -->' % slug)
    return s
def post(s, code):  # a classic script after the game's own (top-level names of classic scripts are shared)
    i = s.rindex('</body>'); return s[:i] + '<script>\n' + code + '\n</script>\n' + s[i:]

# ---- Flap Race: qualifier. Score = finished first (by time), else how far you got. Shield = a crash that doesn't send you back.
s = common((src/'flap-race.html').read_text(), 'flap-race')
s = post(s, r'''
(function(){ var P=window.Party;
  CONFIG.countMs=7000; CONFIG.raceMs=45000; CONFIG.heatEvery=600000; if(P.seats) CONFIG.seats=P.seats;
  var _step=stepBird, _hit=hitsSomething, ghostUntil=0;
  stepBird=function(b,dt,now,t,racing){
    if(b!==me) return _step.apply(this,arguments);
    var keep={x:b.x,y:b.y,vy:b.vy,cp:b.cp}, ghost=now<ghostUntil;
    if(ghost) hitsSomething=function(){ return false; };
    var ev; try{ ev=_step.apply(this,arguments); } finally { hitsSomething=_hit; }
    if(ev==='crash'&&P.shields>0){ P.shields--; ghostUntil=now+1300; Object.assign(b,{st:'fly',x:Math.max(keep.x,b.x),y:keep.y,vy:-CONFIG.flap*0.6,cp:keep.cp,crashes:b.crashes-1}); P.saved=(P.saved||0)+1; return null; }
    return ev; };
  P.state=function(){ var m=heat(); if(!m) return {ready:false};
    var over=m.phase==='results'&&me.h===m.id, done=me.st==='done'&&me.h===m.id;
    if(me.h===m.id&&m.phase==='race') P.bestX=Math.max(P.bestX||0,me.x);
    var bx=P.bestX||0;
    return { ready:true, over:over, done:done, out:false, score: done? 1e6-me.ft : Math.max(0,Math.round(bx)),
      note: done? 'Finished!' : 'Made it '+Math.max(0,Math.min(99,Math.round(100*bx/course.finish)))+'%', shields:P.shields }; };
})();''')
(out/'flap_race.html').write_text(s)

# ---- Musical Chairs: elimination. Score = rounds lasted; still in = top. Boost = faster dash to a chair.
s = common((src/'musical-chairs.html').read_text(), 'musical-chairs')
s = rep(s, 'want = inp.go ? { go: inp.go, speed: CONFIG.run } : { vx: inp.mx * CONFIG.run, vy: inp.my * CONFIG.run }; }',
           'want = inp.go ? { go: inp.go, speed: CONFIG.run * Party.mul() } : { vx: inp.mx * CONFIG.run * Party.mul(), vy: inp.my * CONFIG.run * Party.mul() }; }')
s = rep(s, 'ctx.save(); ctx.scale(1 / 32, 1 / 32); ctx.fillStyle = floorPat; ctx.fillRect(-vw * 32, -vh * 32, vw * 64, vh * 64); ctx.restore();',
           'ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(floorImg(), 0, 0); ctx.restore();')
s = rep(s, 'function draw(g, all, t, now, dt) {', '''let floorC = null;
function floorImg() { // Spitz Party: the planks drawn once per screen size, then copied (a scaled pattern fill every frame halved the frame rate on Chromebooks)
  if (floorC && floorC.width === cv.width && floorC.height === cv.height) return floorC;
  floorC = document.createElement("canvas"); floorC.width = cv.width; floorC.height = cv.height;
  const c = floorC.getContext("2d"); c.scale(DPR * 2, DPR * 2); c.fillStyle = floorPat; c.fillRect(0, 0, W / 2, H / 2); return floorC; }
function draw(g, all, t, now, dt) {''')
s = post(s, r'''
(function(){ var P=window.Party;
  CONFIG.briefMs=8000; CONFIG.overMs=600000; if(P.seats) CONFIG.seats=P.seats;
  P.state=function(){ var g=game(); if(!g) return {ready:false}; var id=net.sessionId, inNow=isIn(g,id), o=(g.outs||[]).find(function(x){ return x[0]===id; });
    return { ready:true, over:g.phase==='over', out:!!o&&!inNow, done:g.phase==='over',
      score: g.phase==='over'&&g.win===id? 1e6 : inNow? 1e5+g.r : o? o[2]*10 : 0, note: inNow? 'Still in! Round '+g.r : o? 'Out in round '+o[2] : 'Joining…' }; };
})();''')
(out/'musical_chairs.html').write_text(s)

# ---- Quick Draw: first to 3. Score = round wins. Boost = a false start that doesn't count.
s = common((src/'quick-draw.html').read_text(), 'quick-draw')
s = rep(s, 'if (d.phase === "wait" || !me.seenAt) { // too soon',
           'if ((d.phase === "wait" || !me.seenAt) && Party.forgives > 0) { Party.forgives--; Party.saved = (Party.saved || 0) + 1; me.fouled = false; return; }\n  if (d.phase === "wait" || !me.seenAt) { // too soon')
s = rep(s, 'const newMatch = (id) => ({ id, n: 1, phase: "ready", endsAt: Date.now() + CONFIG.readyMs,', 'const newMatch = (id) => ({ id, n: 1, phase: "ready", endsAt: Date.now() + 6000,')
s = post(s, r'''
(function(){ var P=window.Party;
  CONFIG.target=3; CONFIG.matchMs=600000; if(P.seats) CONFIG.seats=P.seats;
  P.state=function(){ var d=duel(); if(!d) return {ready:false}; var pts=(d.scores||{})[net.sessionId]||0;
    return { ready:true, over:d.phase==='match', out:false, done:d.phase==='match', score: pts*1000+(d.phase==='match'&&d.champ===net.sessionId?500:0)-Math.min(999,(me.best||999)),
      note: pts+' point'+(pts===1?'':'s') }; };
})();''')
(out/'quick_draw.html').write_text(s)

# ---- Knockout Show: the final, the falling-tiles round only. Score = how long you lasted; the crown on top. Boost = faster and springier.
s = common((src/'knockout-show.html').read_text(), 'knockout-show')
s = rep(s, '  seats: 10,  ', '  seats: (window.Party && Party.seats) || 10,  ')
s = rep(s, 'show: ["sweeper", "rings", "tiles"],', 'show: [["sweeper", "rings", "tiles"].find((a) => a === new URLSearchParams(location.search).get("arena")) || "tiles"], // Spitz Knockout plays one arena per page')
s = rep(s, '    stepBody(me, inp.mx, inp.mz, inp.jump, dt, t, A, s.phase === "round");',
           '    { const sp = CONFIG.speed, jp = CONFIG.jump, k = Party.mul(); CONFIG.speed = sp * k; CONFIG.jump = jp * (1 + (k - 1) * 0.4); try { stepBody(me, inp.mx, inp.mz, inp.jump, dt, t, A, s.phase === "round"); } finally { CONFIG.speed = sp; CONFIG.jump = jp; } }')
s = rep(s, 'const me = { ...newBody(), outKey: "", lastSend: 0, view: null };', '''const me = { ...newBody(), outKey: "", lastSend: 0, view: null };
Party.state = () => { const s = show(); if (!s) return { ready: false }; const id = net.sessionId, inR = s.inRound.includes(id);
  const out = s.phase !== "lobby" && inR && (s.out.includes(id) || me.outKey === keyOf(s)), over = s.phase === "results" || s.phase === "end";
  return { ready: true, over, done: over, out, score: s.win === id ? 1e6 : out ? 10 * (s.out.indexOf(id) + 1) : s.phase === "lobby" ? 0 : 1e5,
    note: s.phase === "lobby" ? "Get ready…" : out ? "Fell out!" : s.win === id ? "CROWNED!" : "Still standing!" }; };''')
(out/'knockout_show.html').write_text(s)

# ---- Red Light (3D qualifier). Score = finished first (by time), else how far up the field. Shield = a zap that doesn't send you back. Boost = faster legs.
s = common((src/'red-light.html').read_text(), 'red-light')
s = rep(s, '  seats: 8,  ', '  seats: (window.Party && Party.seats) || 8,  ')
s = rep(s, '  briefMs: 3500,', '  briefMs: 7000,')
s = rep(s, '  overMs: 9000,', '  overMs: 600000,')
s = rep(s, '</style>', '  #again, #next, #board, #board + * { display: none !important; } .card h3:nth-of-type(2) { display: none; } /* Spitz Knockout: one round per page, no leaderboard */\n</style>')
s = rep(s, '  if (goHome(me, id, g, t)) bigText(', '  { const z = zapOf(g, id); if (z && z[0] > me.homeFor && !stunned(g, id, t) && !isDone(g, id) && Party.shields > 0) { Party.shields--; me.homeFor = z[0]; bigText("SHIELD!<small>The zap bounced off. Keep going!</small>", 1500, true); } }\n  if (goHome(me, id, g, t)) bigText(')
s = rep(s, '  if (G.phase === "brief" && t >= G.startAt) { G.phase = "play";', '  if (G.phase === "brief" && t >= G.startAt) { const want = Math.max(0, CONFIG.seats - livePlayers().length); for (const id of [...host.bots.keys()].reverse()) if (host.bots.size > want) { host.bots.delete(id); G.ln = G.ln.filter((x) => x !== id); } G.phase = "play";') # bots that filled seats for late joiners step aside at GO
s = rep(s, 'syncBots(Math.max(0, CONFIG.seats - seated.length - (ATTRACT ? 1 : 0)));', 'syncBots(Math.max(0, CONFIG.seats - Math.max(seated.length, (window.Party && Party.humans) || 0) - (ATTRACT ? 1 : 0))); // bots only for the empty seats, not for classmates still loading')
s = rep(s, '  stepBody(me, inp, dt, CONFIG.speed);', '  stepBody(me, inp, dt, CONFIG.speed * Party.mul());')
s = rep(s, 'const me = { ...newBody(), id: "", gameId: -1, lastSend: 0, view: null, playAt: 0, mv: 0, pace: 0.95 };', 'const me = { ...newBody(), id: "", gameId: -1, lastSend: 0, view: null, playAt: 0, mv: 0, pace: 0.95 };\n' + '''Party.state = () => { const g = game(); if (!g || me.gameId !== g.id) return { ready: false }; const id = net.sessionId, f = g.fin.find((x) => x[0] === id), over = g.phase === "over";
  const prog = Math.round(clamp((START - me.z) / (START - FINISH), 0, 1) * 100);
  return { ready: true, over, done: over || !!f, out: false, score: f ? 1e6 - f[1] : g.phase === "brief" ? 0 : prog * 100,
    note: f ? "Safe in " + (f[1] / 1000).toFixed(1) + "s" : g.phase === "brief" ? "Get ready…" : prog + "% of the way" }; };''')
# Red Light restyled to match Knockout Show: the same candy sky and pink slime, floating donuts, light-blue lanes, and bean contestants.
s = rep(s, 'g.addColorStop(0, "#56b4ff"); g.addColorStop(0.6, "#bfe6ff"); g.addColorStop(1, "#f2fbff");', 'g.addColorStop(0, "#5fc0ff"); g.addColorStop(0.55, "#c8e8ff"); g.addColorStop(1, "#ffc2e6");')
s = rep(s, 'scene.fog = new THREE.Fog("#e2f4ff", 55, 150);', 'scene.fog = new THREE.Fog("#ffcdea", 55, 150);')
s = rep(s, 'new THREE.HemisphereLight("#eef8ff", "#6da04a", 1.5)', 'new THREE.HemisphereLight("#ffffff", "#d08ad0", 1.5)')
s = rep(s, 'c.fillStyle = "#79c055"; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = Math.random() < 0.5 ? "#6fb54f" : "#86cc5f"; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }',
           'c.fillStyle = "#ff6fb8"; c.fillRect(0, 0, w, h); c.fillStyle = "#ff85c4"; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc((i * 23) % 64, (i * 37) % 64, 3 + (i % 3) * 2, 0, 7); c.fill(); }')
s = rep(s, 'mat("#ffffff", { map: grass, roughness: 1 }), 0, -0.01, 0, false);', 'mat("#ffffff", { map: grass, roughness: 1, emissive: "#ff3d9a", emissiveIntensity: 0.35 }), 0, -1.2, 0, false);\n  add(new THREE.BoxGeometry(CONFIG.fieldW + 3, 1.2, START - FINISH + 16), mat("#4dabff"), 0, -0.61, (START + FINISH) / 2 - 1.5, false); // the runway floats over the slime')
s = rep(s, 'c.fillStyle = i % 2 ? "#93d769" : "#86cc5f";', 'c.fillStyle = i % 2 ? "#c9ecff" : "#7fd0ff";')
s = rep(s, '  scene.add(bushes, blooms);\n}', '''  scene.add(bushes, blooms);
  trunk.visible = crown.visible = bushes.visible = blooms.visible = false; // no park here: floating donuts, like the Knockout arenas
  const donuts = new THREE.InstancedMesh(new THREE.TorusGeometry(2.6, 1, 10, 20), mat("#ffffff", { roughness: 0.4 }), 18);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = 45 + (i % 3) * 12; donuts.setMatrixAt(i, M4.compose(V3.set(Math.cos(a) * r, 2 + (i % 4) * 5, Math.sin(a) * r), Q.setFromEuler(E3.set(i * 0.7, i, 0)), SC.set(1, 1, 1))); donuts.setColorAt(i, new THREE.Color(COLORS[i % COLORS.length])); }
  scene.add(donuts);
}''')
s = rep(s, '''  part(bodyGeo, bodyMat, 0, 0.78, 0);
  const head = new THREE.Group(); head.position.y = 1.6; rig.add(head);
  part(headGeo, skin, 0, 0, 0, head);
  part(hairGeo, hairs[hash(color) % hairs.length], 0, 0.02, -0.03, head);
  for (const s of [-1, 1]) part(eyeGeo, black, s * 0.15, 0.05, 0.4, head);
  const arms = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.5, 1.1, 0); rig.add(p); part(armGeo, bodyMat, 0, -0.24, 0, p); return p; });''',
'''  part(beanGeo, bodyMat, 0, 0, 0); // a Knockout bean: one capsule, big googly eyes
  const head = new THREE.Group(); head.position.y = 1.28; rig.add(head);
  for (const s of [-1, 1]) { part(beanEyeGeo, beanWhite, s * 0.19, 0, 0.38, head); part(beanPupilGeo, beanDark, s * 0.19, 0, 0.51, head); }
  const arms = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.52, 1.0, 0); rig.add(p); part(armGeo, bodyMat, 0, -0.24, 0, p); return p; });''')
s = rep(s, 'function makeKid(color, name) {', '''const beanGeo = new THREE.CapsuleGeometry(0.5, 0.7, 4, 14).translate(0, 0.85, 0), beanEyeGeo = new THREE.SphereGeometry(0.15, 10, 8), beanPupilGeo = new THREE.SphereGeometry(0.08, 8, 6);
const beanWhite = mat("#ffffff", { roughness: 0.3 }), beanDark = new THREE.MeshBasicMaterial({ color: "#1b1030" });
function makeKid(color, name) {''')
s = rep(s, 'bodyMat = mat(color, { roughness: 0.55 });', 'bodyMat = mat(color, { roughness: 0.4 });')
s = rep(s, 'shoe = mat("#3a3f4f")', 'shoe = mat("#ffffff", { roughness: 0.4 })')
(out/'red_light.html').write_text(s)

# ---- Obby Tower (3D race). Everyone starts together at GO. Score = reached the top first (by time), else how far up.
# Boost = faster legs and a higher jump; a shield puts you back on the ledge you fell from instead of the last checkpoint. No saves.
s = common((src/'obby-tower.html').read_text(), 'obby-tower')
s = rep(s, '  seats: 6,  ', '  seats: (window.Party && Party.seats) || 6,  ')
s = rep(s, '</style>', '  #again, #board { display: none !important; } .card h3 { display: none; } /* Spitz Knockout: one climb per page, no leaderboard */\n</style>')
s = rep(s, 'function loadSave() {', 'function loadSave() { return Promise.resolve({}); // Spitz Knockout: every climb starts at the bottom')
s = rep(s, 'function writeSave() {', 'function writeSave() { return; // no saves in Spitz Knockout')
s = rep(s, 'const clock = () => Date.now() + clockSync.offset;', '''const clock = () => Date.now() + clockSync.offset;
const goAt = () => Number(S.shared.go) || 0, goNow = () => !!goAt() && clock() >= goAt(); // Spitz Knockout: one shared GO for everyone''')
s = rep(s, '  syncClock(now);\n', '  syncClock(now);\n  if (isHost() && !S.shared.go && !host.goSet) { host.goSet = true; net.setShared("go", clock() + 10000); } // give classmates time to load\n')
s = rep(s, '    const ev = stepBody(b, botInput(b, t, now), dt, t);', '    const ev = stepBody(b, botInput(b, t, now), goNow() ? dt : 0, t);')
s = rep(s, '  if (me.done) move = { mx: 0, mz: 0, jump: false };\n  const ev = stepBody(me, move, dt, t);',
           '  if (me.done || !goNow()) move = { mx: 0, mz: 0, jump: false };\n  let ev; { const sp = CONFIG.speed, jp = CONFIG.jump, k = Party.mul(); CONFIG.speed = sp * k; CONFIG.jump = jp * (1 + (k - 1) * 0.4); try { ev = stepBody(me, move, dt, t); } finally { CONFIG.speed = sp; CONFIG.jump = jp; } }')
s = rep(s, '  if (me.y < spawnOf(me.cp).y - CONFIG.fallBelow || (me.cp > 0 && g && g.ground)) {',
           '''  if ((me.y < spawnOf(me.cp).y - CONFIG.fallBelow || (me.cp > 0 && g && g.ground)) && Party.shields > 0 && me.pi > spawnOf(me.cp).i) { // shield: back on the ledge you fell from
    Party.shields--; const p = course.path[me.pi], at = platPos(p, t); Object.assign(me, makeBody(at.x, at.y + p.h / 2, at.z), { ry: -p.th }); toast("SHIELD! Back on the ledge", 1500);
  }
  if (me.y < spawnOf(me.cp).y - CONFIG.fallBelow || (me.cp > 0 && g && g.ground)) {''')
s = rep(s, 'function hud(now) {\n', '''function hud(now) {
  if (!ATTRACT && !goNow()) { const m = $("msg"); m.textContent = goAt() ? "Get ready… " + Math.max(1, Math.ceil((goAt() - clock()) / 1000)) : "Get ready…"; m.classList.add("on"); }
  else if (!ATTRACT && !host.goShown) { host.goShown = true; toast("GO!", 1200); }
''')
s = rep(s, 'let myAvatar = null;', '''let myAvatar = null;
Party.state = () => { if (!net) return { ready: false }; const go = goNow(), ms = me.done && me.startAt && me.doneAt ? me.doneAt - me.startAt : 0, cps = course.checkpoints.length - 1;
  return { ready: true, over: me.done, done: me.done, out: false, score: me.done ? 1e6 - Math.min(999999, ms) : go ? me.pi * 100 + me.cp : 0,
    note: me.done ? "Top in " + (ms / 1000).toFixed(1) + "s" : !go ? "Get ready…" : me.cp ? "Checkpoint " + me.cp + "/" + cps : "Climbing" }; };''')
# the candy look (Knockout Show's sky, slime and donuts; bean climbers)
s = rep(s, 'scene.background = new THREE.Color("#8fd3ff");\nscene.fog = new THREE.Fog("#8fd3ff", 45, 130);', 'scene.fog = new THREE.Fog("#ffcdea", 60, 160);')
s = rep(s, 'new THREE.HemisphereLight("#ffffff", "#5a7a9a", 1.35)', 'new THREE.HemisphereLight("#ffffff", "#d08ad0", 1.5)')
s = rep(s, '// The island, the tower, clouds (the same for everyone: seeded)', '''scene.background = canvasTex(4, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#5fc0ff"); g.addColorStop(0.55, "#c8e8ff"); g.addColorStop(1, "#ffc2e6"); c.fillStyle = g; c.fillRect(0, 0, w, h); });
{ const slimeTex = canvasTex(64, 64, (c) => { c.fillStyle = "#ff6fb8"; c.fillRect(0, 0, 64, 64); c.fillStyle = "#ff85c4"; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc((i * 23) % 64, (i * 37) % 64, 3 + (i % 3) * 2, 0, 7); c.fill(); } }, true);
  slimeTex.repeat.set(30, 30); const slime = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ map: slimeTex, emissive: "#ff3d9a", emissiveIntensity: 0.35 })); slime.rotation.x = -Math.PI / 2; slime.position.y = -9; scene.add(slime); }
// The island, the tower, clouds (the same for everyone: seeded)''')
s = rep(s, 'c.fillStyle = "#5fbf4a"; c.fillRect(0, 0, 64, 64); c.fillStyle = "#58b445";', 'c.fillStyle = "#c9ecff"; c.fillRect(0, 0, 64, 64); c.fillStyle = "#7fd0ff";')
s = rep(s, 'new THREE.MeshStandardMaterial({ color: "#8a6a45" }), new THREE.MeshStandardMaterial({ map: grass }), new THREE.MeshStandardMaterial({ color: "#8a6a45" })', 'new THREE.MeshStandardMaterial({ color: "#4dabff" }), new THREE.MeshStandardMaterial({ map: grass }), new THREE.MeshStandardMaterial({ color: "#4dabff" })')
s = rep(s, 'c.fillStyle = "#e9e4f5"; c.fillRect(0, 0, 64, 64); c.fillStyle = "#d4cbea";', 'c.fillStyle = "#ffffff"; c.fillRect(0, 0, 64, 64); c.fillStyle = "#ffc2e6";')
s = rep(s, 'scene.add(clouds);', '''clouds.visible = false; scene.add(clouds);
{ const donuts = new THREE.InstancedMesh(new THREE.TorusGeometry(2.6, 1, 10, 20), new THREE.MeshStandardMaterial({ roughness: 0.4 }), 22);
  for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, r = 45 + (i % 3) * 12; mtx.compose(new THREE.Vector3(Math.cos(a) * r, (i % 6) * (course.topY / 5), Math.sin(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(i * 0.7, i, 0)), new THREE.Vector3(1, 1, 1)); donuts.setMatrixAt(i, mtx); donuts.setColorAt(i, new THREE.Color(COLORS[i % COLORS.length])); }
  scene.add(donuts); }''')
s = rep(s, 'scene.add(trees);', 'trees.visible = false; scene.add(trees);')
s = rep(s, '''  part(0.8, 0.85, 0.45, body, 0, 1.18, 0);
  const head = part(0.6, 0.6, 0.6, skin, 0, 1.92, 0);
  part(0.1, 0.12, 0.05, dark, -0.13, 0.04, 0.31, head); part(0.1, 0.12, 0.05, dark, 0.13, 0.04, 0.31, head);''',
'''  { const bean = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 0.7, 4, 14), body); bean.position.y = 1.05; g.add(bean); } // a Knockout bean with googly eyes
  const head = new THREE.Group(); head.position.y = 1.48; g.add(head);
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.3 })); e.position.set(sx * 0.19, 0, 0.38); head.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: "#1b1030" })); p.position.set(sx * 0.19, 0, 0.51); head.add(p); }''')
s = rep(s, 'g.userData = { legs: [limb(-0.2, 0.75, 0.34, 0.75, dark), limb(0.2, 0.75, 0.34, 0.75, dark)], arms: [limb(-0.56, 1.55, 0.26, 0.75, body), limb(0.56, 1.55, 0.26, 0.75, body)] };',
           'g.userData = { legs: [limb(-0.2, 0.32, 0.26, 0.3, skin), limb(0.2, 0.32, 0.26, 0.3, skin)], arms: [limb(-0.55, 1.3, 0.2, 0.55, body), limb(0.55, 1.3, 0.2, 0.55, body)] };')
s = rep(s, 'skin = new THREE.MeshStandardMaterial({ color: "#ffe0bd" })', 'skin = new THREE.MeshStandardMaterial({ color: "#ffffff" })')
(out/'obby_tower.html').write_text(s)

# ---- Sumo Bumpers (3D knockout). One round: last on the ring wins. Score = how long you stayed on. Boost = a faster roll and a harder dash.
s = common((src/'sumo-bumpers.html').read_text(), 'sumo-bumpers')
s = rep(s, '  seats: 6,  ', '  seats: (window.Party && Party.seats) || 6,  ')
s = rep(s, '  winsToWin: 3,', '  winsToWin: 1,')
s = rep(s, '  introMs: 3500,', '  introMs: 9000,')
s = rep(s, '  resultsMs: 12000,', '  resultsMs: 600000,')
s = rep(s, '</style>', '  #again, #board { display: none !important; } .card h3:last-of-type { display: none; } /* Spitz Knockout: one round per page, no leaderboard */\n</style>')
s = rep(s, '  stepBody(me, inp.mx, inp.mz, inp.dash, dt, t);\n', '  { const ac = CONFIG.accel, ds = CONFIG.dashSpeed, k = Party.mul(); CONFIG.accel = ac * k; CONFIG.dashSpeed = ds * (1 + (k - 1) * 0.6); try { stepBody(me, inp.mx, inp.mz, inp.dash, dt, t); } finally { CONFIG.accel = ac; CONFIG.dashSpeed = ds; } }\n')
s = rep(s, 'let botsSeen = { raw: "", at: 0 };', '''let botsSeen = { raw: "", at: 0 };
Party.state = () => { const g = net && game(); if (!g) return { ready: false }; const id = net.sessionId, inR = g.inRound.includes(id), key = keyOf(g);
  const out = inR && (g.out.includes(id) || me.outKey === key), over = g.phase !== "fight", won = g.win === id || g.rw === id;
  return { ready: true, over, done: over, out, score: won ? 1e6 : out ? 10 * (Math.max(0, g.out.indexOf(id)) + 1) : arenaTime(g) < 0 ? 0 : 1e5,
    note: won ? "Last one on the ring!" : out ? "Splashed!" : arenaTime(g) < 0 ? "Get ready…" : "Still on the ring!" }; };''')
# the candy look
s = rep(s, 'g.addColorStop(0, "#2c2366"); g.addColorStop(0.45, "#a2477a"); g.addColorStop(0.75, "#ff8a5c"); g.addColorStop(1, "#ffc98a");', 'g.addColorStop(0, "#5fc0ff"); g.addColorStop(0.55, "#c8e8ff"); g.addColorStop(1, "#ffc2e6");')
s = rep(s, 'scene.fog = new THREE.Fog("#f39a78", 70, 190);', 'scene.fog = new THREE.Fog("#ffcdea", 70, 190);')
s = rep(s, 'new THREE.HemisphereLight("#ffe9d6", "#b98a8a", 1.6)', 'new THREE.HemisphereLight("#ffffff", "#d08ad0", 1.5)')
s = rep(s, 'new THREE.DirectionalLight("#ffd0a0", 1.9)', 'new THREE.DirectionalLight("#fff4e0", 1.6)')
s = rep(s, 'c.fillStyle = "#26507e"; c.fillRect(0, 0, w, h); c.lineWidth = 2;', 'c.fillStyle = "#ff6fb8"; c.fillRect(0, 0, w, h); c.lineWidth = 2;')
s = rep(s, 'c.strokeStyle = i % 2 ? "#3a6c9c" : "#335f8f";', 'c.strokeStyle = i % 2 ? "#ff85c4" : "#ff7cbe";')
s = rep(s, 'c.fillStyle = "#b9837f"; for (let i = 0; i < 3; i++)', 'c.fillStyle = "#ff9ad0"; for (let i = 0; i < 3; i++)')
s = rep(s, 'emissive: "#1a1840", emissiveIntensity: 0.5 }));', 'emissive: "#ff3d9a", emissiveIntensity: 0.35 }));')
s = rep(s, 'c.fillStyle = "#7c4f45"; c.fillRect(0, 0, 64, 64); c.fillStyle = "#6a4039";', 'c.fillStyle = "#ffffff"; c.fillRect(0, 0, 64, 64); c.fillStyle = "#ff6fb5";')
s = rep(s, 'scene.add(rocks);', 'rocks.visible = false; scene.add(rocks);')
s = rep(s, 'const LANTERNS = 22, lanterns = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.26, 0.6, 8), new THREE.MeshBasicMaterial({ color: "#ffc061" }), LANTERNS);',
           'const LANTERNS = 22, lanterns = new THREE.InstancedMesh(new THREE.TorusGeometry(2.6, 1, 10, 20), new THREE.MeshStandardMaterial({ roughness: 0.4 }), LANTERNS); // floating donuts, like the Knockout arenas')
s = rep(s, 'lanterns.frustumCulled = false; scene.add(lanterns);', 'lanterns.frustumCulled = false; scene.add(lanterns);\nfor (let i = 0; i < LANTERNS; i++) lanterns.setColorAt(i, new THREE.Color(["#ff5d73", "#ff9f43", "#ffd23f", "#3fc78a", "#4da3ff", "#b77dff", "#ff6fb5"][i % 7]));')
s = rep(s, 'const tops = ["#f7dfb4", "#eda06c"];', 'const tops = ["#c9ecff", "#7fd0ff"];')
s = rep(s, '[mat("#ffffff"), mat("#a49088")], r.n);', '[mat("#ffffff"), mat("#4dabff")], r.n);')
s = rep(s, 'c.fillStyle = "#f7dfb4"; c.fillRect(0, 0, 256, 256);', 'c.fillStyle = "#c9ecff"; c.fillRect(0, 0, 256, 256);')
s = s.replace('c.fillStyle = "#d8463c";', 'c.fillStyle = "#ff6fb5";')
s = rep(s, '[mat("#c9a77e"), mat("#ffffff", { map: emblem }), mat("#c9a77e")]', '[mat("#4dabff"), mat("#ffffff", { map: emblem }), mat("#4dabff")]')
s = rep(s, '`<small>Round ${g.round} · first to ${CONFIG.winsToWin}</small>READY`', '`<small>Last one on the ring wins</small>READY`')
s = rep(s, '`Round ${g.round} · first to ${CONFIG.winsToWin} wins<small>', '`Last one on the ring wins<small>')
(out/'sumo_bumpers.html').write_text(s)
print('ok')

# ---- Blob Feast (series: everyone plays every round). Score = the biggest you got this round. Eaten = back in 2.5 s.
#      Boost = a bigger start and faster wobble; a shield = get eaten and come back with half your size. Arrows/WASD steer too.
s = common((src/'blob-feast.html').read_text(), 'blob-feast')
s = rep(s, '  world: 2000, ', '  world: ((window.Party && Party.seats) || 10) > 14 ? 2500 : 2000, ')
s = rep(s, '  seats: 10, ', '  seats: (window.Party && Party.seats) || 10, ')
s = rep(s, '  botMass: [18, 110], ', '  botMass: [15, 60],   ') # Spitz: bots are snacks and pests, not bosses
s = rep(s, '  botChase: [0.25, 0.6],', '  botChase: [0.15, 0.4],')
s = rep(s, 'm: ATTRACT ? 170 : CONFIG.startMass,', 'm: ATTRACT ? 170 : Math.max(CONFIG.startMass + 15 * Party.boost, me.keep || 0),')
s = rep(s, '  me.alive = true; me.best = totalMass(me.cells);', '  me.keep = 0; me.alive = true; me.best = totalMass(me.cells);')
s = rep(s, '''function myTick(dt, now) {
  if (!me.alive) return;''', '''const K = { l: 0, r: 0, u: 0, d: 0, used: true, lx: 1, ly: 0 }; // Spitz: arrows/WASD only, no mouse steering (Kody 2026-12-03)
const KMAP = { ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r", ArrowUp: "u", w: "u", W: "u", ArrowDown: "d", s: "d", S: "d" };
addEventListener("keydown", (e) => { const k = KMAP[e.key]; if (k) { K[k] = 1; K.used = true; e.preventDefault(); } });
addEventListener("keyup", (e) => { const k = KMAP[e.key]; if (k) K[k] = 0; });
addEventListener("blur", () => { K.l = K.r = K.u = K.d = 0; });
function myTick(dt, now) {
  if (!me.alive) { if (me.respawnAt && now > me.respawnAt) { me.respawnAt = 0; spawnMe(); } return; }''')
s = rep(s, '} else { aim.x = cam.x + aim.sx / cam.z; aim.y = cam.y + aim.sy / cam.z; }',
           '''} else if (K.used) { const kx = K.r - K.l, ky = K.d - K.u, L = Math.hypot(kx, ky) || 1; // keys: head that way; let go and you stop
    if (kx || ky) { K.lx = kx / L; K.ly = ky / L; } // the last way you went: Space splits that way
    aim.x = c0.x + (kx / L) * (kx || ky ? 420 : 0); aim.y = c0.y + (ky / L) * (kx || ky ? 420 : 0); aim.sx = (aim.x - cam.x) * cam.z; aim.sy = (aim.y - cam.y) * cam.z;
  } else { aim.x = cam.x + aim.sx / cam.z; aim.y = cam.y + aim.sy / cam.z; }''')
s = rep(s, 'if (splitCells(me.cells, aim.x, aim.y,', '{ const c = centerOf(me.cells); aim.x = c.x + K.lx * 420; aim.y = c.y + K.ly * 420; }\n  if (splitCells(me.cells, aim.x, aim.y,')
s = rep(s, '''  moveCells(me.cells, aim.x, aim.y, dt, now);
  // pellets''', '''  { const sp = CONFIG.speed; CONFIG.speed = sp * Party.mul(); try { moveCells(me.cells, aim.x, aim.y, dt, now); } finally { CONFIG.speed = sp; } }
  me.lastMass = totalMass(me.cells);
  // pellets''')
s = rep(s, '  if (mass > me.best) me.best = mass;', '  if (mass > me.best) me.best = mass;\n  if (mass > (me.peak || 0)) me.peak = mass;')
s = rep(s, '''  if (ATTRACT) { setTimeout(spawnMe, 900); return; }
  showOver();''', '''  if (ATTRACT) { setTimeout(spawnMe, 900); return; }
  // Spitz Knockout: no game-over card. You're back in a moment; a shield brings back half your size.
  if (Party.shields > 0 && me.lastMass > CONFIG.startMass * 2) { Party.shields--; me.keep = Math.floor(me.lastMass / 2); me.respawnAt = performance.now() + 1200; toast(`SHIELD! You keep ${me.keep}`); }
  else { me.respawnAt = performance.now() + 2500; toast(me.killer ? `Eaten by ${me.killer}! Back in 3…` : "Eaten! Back in 3…"); }
  me.eatenTimes = (me.eatenTimes || 0) + 1;''')
s = rep(s, 'toast(`You ate ${msg.n || "a blob"}!`);', 'toast(`You ate ${msg.n || "a blob"}!`); me.eats = (me.eats || 0) + 1;')
s = rep(s, '"Move with the mouse · Space splits you toward it"', '"Arrows/WASD to move · Space splits you to lunge"')
s = rep(s, 'const me = { cells: [], alive: false,', '''Party.state = () => { if (!me.cells.length && !me.peak) return { ready: false }; const p = Math.floor(me.peak || 0), e = me.eats || 0;
  return { ready: true, over: false, done: false, out: false, score: p, note: "Biggest " + p + (e ? " · ate " + e : "") + (me.alive ? "" : " · back soon") }; };
const me = { cells: [], alive: false,''')
s = rep(s, '</style>', '  #over, #again { display: none !important; } /* Spitz Knockout: no game-over card or public leaderboard */\n</style>')
s = rep(s, 'now - startedAt < 8000 ? 1 : 0;', 'now - startedAt < 30000 ? 1 : 0;')  # Spitz: the game's own hint stays up 30 s
(out/'blob_feast.html').write_text(s)

# ---- Paint Claim (series: everyone plays every round). Score = the most land you held this round. Out = back in 2.5 s with a new patch.
#      Boost = a faster brush; a shield = a crash or a cut sends you home instead of out.
s = common((src/'paint-claim.html').read_text(), 'paint-claim')
s = rep(s, '  grid: 60, ', '  grid: ((window.Party && Party.seats) || 8) > 12 ? 76 : 60, ')
s = rep(s, '  seats: 8, ', '  seats: (window.Party && Party.seats) || 8, ')
s = rep(s, '  botAggr: [0.2, 0.5], ', '  botAggr: [0.1, 0.3], ') # Spitz: gentler bots
s = rep(s, '  graceMs: 8000, ', '  graceMs: 12000,')
s = rep(s, '  if (me.ready) stepRunner(me, dt, ATTRACT ? botThink : null);',
           '  if (me.ready) { const sp = CONFIG.speed; CONFIG.speed = sp * (1 + (Party.mul() - 1) * 0.6); try { stepRunner(me, dt, ATTRACT ? botThink : null); } finally { CONFIG.speed = sp; } }')
s = rep(s, '''  if (!me.alive) return;
  me.alive = false; me.why = why;''', '''  if (!me.alive) return;
  if (!ATTRACT && why !== "land" && Party.shields > 0 && ML) { // Spitz Knockout shield: back to your own land instead of out
    let home = me.home0 && isMine(idx(me.home0.x, me.home0.y)) ? me.home0 : null;
    if (!home) for (let i = 0; i < N * N; i++) if (G[i] === ML) { home = { x: i % N, y: (i / N) | 0 }; break; }
    if (home) { Party.shields--; placeRunner(me, home.x, home.y, facingCenter(home)); toast("SHIELD! Back to your land"); publish(true); return; }
  }
  me.alive = false; me.why = why;''')
s = rep(s, '''  if (ATTRACT) { setTimeout(spawnMe, 900); return; }
  showOver();''', '''  if (ATTRACT) { setTimeout(spawnMe, 900); return; }
  // Spitz Knockout: no game-over card. A new patch in 2.5 s; your best land this round still counts.
  me.respawnAt = performance.now() + 2500;
  toast(({ cut: `Cut by ${nameOf(me.by)}!`, self: "You crossed your own trail!", wall: "You hit the edge!", land: "Your land was taken!", long: "Trail too long!" }[why] || "Out!") + " Back in 3…");''')
s = rep(s, '''  if (me.wantSpawn) { me.wantSpawn = false; spawnMe(); }
  if (!me.alive) return;''', '''  if (me.wantSpawn) { me.wantSpawn = false; spawnMe(); }
  if (!me.alive) { if (me.respawnAt && now > me.respawnAt) { me.respawnAt = 0; spawnMe(); } return; }''')
s = rep(s, '  me.best = Math.max(me.best, pct(me.gridCells));', '  me.best = Math.max(me.best, pct(me.gridCells)); me.peak = Math.max(me.peak || 0, me.best);')
s = rep(s, 'function spawnMe() {', '''Party.state = () => { if (!me.id) return { ready: false }; const p = me.peak || 0;
  return { ready: true, over: false, done: false, out: false, score: Math.round(p * 10), note: "Most land " + p.toFixed(1) + "%" + (me.kills ? " · " + me.kills + " cut" + (me.kills === 1 ? "" : "s") : "") + (me.alive ? "" : " · back soon") }; };
function spawnMe() {''')
s = rep(s, '</style>', '  #over, #again { display: none !important; } /* Spitz Knockout: no game-over card or public leaderboard */\n</style>')
s = rep(s, 'now - me.readyAt < 9000) ? 1 : 0;', 'now - me.readyAt < 30000) ? 1 : 0;')  # Spitz: the game's own hint stays up 30 s
s = rep(s, '"Arrow keys, WASD or the mouse to turn"', '"Arrow keys or WASD to turn"')
s = rep(s, 'if (e.pointerType === "mouse") { mouse.on = true; mouse.x = e.clientX; mouse.y = e.clientY; return; }', 'if (e.pointerType === "mouse") return; // Spitz: keys only, no mouse (Kody 2026-12-03)')
s = rep(s, 'if (e.pointerType === "mouse") { if (Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y) > 4) { mouse.on = true; if ($("over").hidden) go(); } mouse.x = e.clientX; mouse.y = e.clientY; return; }', 'if (e.pointerType === "mouse") return;')
(out/'paint_claim.html').write_text(s)

# ---- Food Chain (series: everyone plays every round). Score = points (berries + animals eaten). Eaten = one tier down, never out (a mouse comes back as a mouse).
#      Boost = start as a Rabbit and a faster run; a shield = get eaten and keep your animal. Arrows/WASD steer too.
s = common((src/'food-chain.html').read_text(), 'food-chain')
s = rep(s, '  world: 2400, ', '  world: ((window.Party && Party.seats) || 14) > 16 ? 2800 : 2400, ')
s = rep(s, '  seats: 14, ', '  seats: (window.Party && Party.seats) || 14, ')
s = rep(s, '  Object.assign(me, { t: ATTRACT ? 3 : 0,', '  Object.assign(me, { t: ATTRACT ? 3 : Math.min(1, Party.boost),')
s = rep(s, '''function myTick(dt, now) {
  if (!me.alive) return;''', '''const K = { l: 0, r: 0, u: 0, d: 0, used: false }; // arrows/WASD steer too (Chromebook trackpads)
const KMAP = { ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r", ArrowUp: "u", w: "u", W: "u", ArrowDown: "d", s: "d", S: "d" };
addEventListener("keydown", (e) => { const k = KMAP[e.key]; if (k) { K[k] = 1; K.used = true; e.preventDefault(); } });
addEventListener("keyup", (e) => { const k = KMAP[e.key]; if (k) K[k] = 0; });
addEventListener("blur", () => { K.l = K.r = K.u = K.d = 0; });
function myTick(dt, now) {
  if (!me.alive) return;''')
s = rep(s, '''  } else if (aim.stop) { aim.x = me.x; aim.y = me.y; }''', '''  } else if (K.used) { const kx = K.r - K.l, ky = K.d - K.u, L = Math.hypot(kx, ky) || 1; aim.x = me.x + (kx / L) * (kx || ky ? 300 : 0); aim.y = me.y + (ky / L) * (kx || ky ? 300 : 0); }
  else if (aim.stop) { aim.x = me.x; aim.y = me.y; }''')
s = rep(s, 'const setAim = (e) => { aim.sx', 'const setAim = (e) => { if (e.movementX || e.movementY || e.type === "pointerdown") K.used = false; aim.sx')
s = rep(s, '  moveAnimal(me, aim.x, aim.y, dt, now);\n  if (starved(me))', '  { const T = TIERS[me.t], sp = T.speed; T.speed = sp * Party.mul(); try { moveAnimal(me, aim.x, aim.y, dt, now); } finally { T.speed = sp; } }\n  if (starved(me))')
s = rep(s, '''  me.life++; me.killer = msg.en || "something"; shake = 16; sfx("ouch");
  if (me.t > 0) {''', '''  me.life++; me.killer = msg.en || "something"; shake = 16; sfx("ouch");
  if (!ATTRACT && Party.shields > 0 && me.t > 0) { Party.shields--; respawn(me); toast(`SHIELD! You're still a ${TIERS[me.t].name}`); publish(true); return; }
  if (!ATTRACT && me.t === 0) { respawn(me); toast(`Eaten by ${me.killer}! Back as a mouse. Your points stay.`); publish(true); return; } // Spitz Knockout: never out
  if (me.t > 0) {''')
s = rep(s, 'const me = Object.assign(newAnimal(', '''Party.state = () => { if (!me.id || !me.alive && !me.pts) return { ready: !!me.id, over: false, done: false, out: false, score: 0, note: "Get ready…" };
  return { ready: true, over: false, done: false, out: false, score: me.pts, note: me.pts + (me.pts === 1 ? " pt · " : " pts · ") + TIERS[me.t].name }; };
const me = Object.assign(newAnimal(''')
s = rep(s, '</style>', '  #over, #again { display: none !important; } /* Spitz Knockout: no game-over card or public leaderboard */\n</style>')
s = rep(s, '"Move with the mouse · Space to dash"', '"Arrows/WASD to move · Space to dash"')
s = rep(s, 'now - startedAt < 9000 && me.alive ? 1 : 0;', 'now - startedAt < 30000 && me.alive ? 1 : 0;')  # Spitz: the game's own hint stays up 30 s
s = rep(s, 'const setAim = (e) => { if (e.movementX', 'const setAim = (e) => { if (e.pointerType === "mouse") return; /* Spitz: keys only, no mouse (Kody 2026-12-03) */ if (e.movementX')
(out/'food_chain.html').write_text(s)

# ---- Outbreak (series: everyone plays every round; one zombie round per page). Score = the game's own round points
#      (seconds survived, bites, surviving to the end). Boost = faster legs. Bitten = you keep playing as a zombie.
s = common((src/'outbreak-io.html').read_text(), 'outbreak-io')
s = rep(s, '  seats: 10, ', '  seats: (window.Party && Party.seats) || 10, ')
s = rep(s, '  maxFirst: 2, ', '  maxFirst: 3, ')
s = rep(s, '  briefMs: 3500, ', '  briefMs: 9000, ')   # time for the whole class's pages to load before the zombies rise
s = rep(s, '  overMs: 9000, ', '  overMs: 600000,')   # Spitz Knockout: one round per page
s = rep(s, '  syncBots(Math.max(0, CONFIG.seats - humans.length - (ATTRACT ? 1 : 0)));', '  syncBots(Math.max(0, CONFIG.seats - Math.max(humans.length, Party.humans || 0) - (ATTRACT ? 1 : 0))); // classmates still loading get their seats')
s = rep(s, '  stepBody(me, inp, dt, speed, z, stun);', '  stepBody(me, inp, dt, speed * Party.mul(), z, stun);')
s = rep(s, 'function myTick(dt, now, G, w) {', '''Party.state = () => { const G = game(); if (!G || me.g !== G.id || !G.pp[net.sessionId]) return { ready: false };
  const sc = scoreOf(G, net.sessionId), over = G.phase === "over";
  return { ready: true, over, done: over, out: false, score: G.phase === "brief" ? 0 : sc.pts,
    note: G.phase === "brief" ? "Get ready…" : (sc.human ? "Human · " + Math.floor(sc.ms / 1000) + "s" : "Zombie · " + sc.bites + " bite" + (sc.bites === 1 ? "" : "s")) + " · " + sc.pts + " pts" }; };
function myTick(dt, now, G, w) {''')
s = rep(s, '</style>', '  #again, #next, #board, #over h3:nth-of-type(2) { display: none !important; } /* Spitz Knockout: one round per page, no public leaderboard */\n</style>')
s = s.replace('"WASD or hold the mouse to run', '"Arrows/WASD to run')
s = rep(s, 'if (e.pointerType === "mouse") { if (e.button === 2) tryShove(); else mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; return; }', 'if (e.pointerType === "mouse") return; // Spitz: keys only, no mouse (Kody 2026-12-03)')
s = rep(s, '  inWorld();\n  ctx.drawImage(mapCanvas, 0, 0, WW, WH);\n', '  inWorld();\n  { const x0 = Math.max(0, Math.floor(-ox / z) - 2), y0 = Math.max(0, Math.floor(-oy / z) - 2), x1 = Math.min(WW, Math.ceil((VW - ox) / z) + 2), y1 = Math.min(WH, Math.ceil((VH - oy) / z) + 2); // Spitz: copy only the part of town on screen (the whole map every frame was slow on Chromebooks)\n    if (x1 > x0 && y1 > y0) ctx.drawImage(mapCanvas, x0 * MS, y0 * MS, (x1 - x0) * MS, (y1 - y0) * MS, x0, y0, x1 - x0, y1 - y0); }\n')
(out/'outbreak.html').write_text(s)

# ---- Taxi Town (series: everyone plays every round; one shift per page). Score = cash this shift. Boost = a faster top speed.
s = common((src/'taxi-town.html').read_text(), 'taxi-town')
s = rep(s, '  grid: 5, ', '  grid: ((window.Party && Party.seats) || 6) > 12 ? 6 : 5, ')
s = rep(s, '  shiftMs: 150000, ', '  shiftMs: 125000, ')
s = rep(s, '  waiting: [4, 9], ', '  waiting: [4, ((window.Party && Party.seats) || 6) > 12 ? 15 : 9], ')  # Spitz: a full class (20 taxis) gets more riders waiting
s = rep(s, '  resultsMs: 10000, ', '  resultsMs: 600000,')   # Spitz Knockout: one shift per page
s = rep(s, '  seats: 6, ', '  seats: (window.Party && Party.seats) || 6, ')
s = rep(s, 'want = Math.max(0, CONFIG.seats - humans - (ATTRACT ? 1 : 0));', 'want = Math.max(0, CONFIG.seats - Math.max(humans, Party.humans || 0) - (ATTRACT ? 1 : 0)); // classmates still loading get their seats')
s = rep(s, '  const hit = drive(me, { gas: input.gas, brake: input.brake, steer }, dt, CONFIG.maxSpeed);', '  const hit = drive(me, { gas: input.gas, brake: input.brake, steer }, dt, CONFIG.maxSpeed * Party.mul());')
s = rep(s, 'function spawnMe() {', '''Party.state = () => { const r = shift(); if (!r || !me.shiftId) return { ready: false }; const sc = r.sc[net.sessionId] || [0, 0], over = r.ph === "end";
  return { ready: true, over, done: over, out: false, score: sc[0], note: "$" + sc[0] + " · " + (sc[1] || 0) + " ride" + (sc[1] === 1 ? "" : "s") }; };
function spawnMe() {''')
s = rep(s, '</style>', '  #again, #overNext, #board, #over h3:nth-of-type(2) { display: none !important; } /* Spitz Knockout: one shift per page, no public leaderboard */\n</style>')
s = rep(s, 'now - startedAt < 14000 ? 1 : 0;', 'now - startedAt < 30000 ? 1 : 0;')  # Spitz: the game's own hint stays up 30 s
(out/'taxi_town.html').write_text(s)

# ---- Snake Arena (series, TESTING row, 2026-12-03). Score = longest you got this round. Crash = back in 2.5 s.
#      Boost = a longer start and a faster slither; a shield = crash and come back with half your length. Keys only (Kody: no mouse).
s = common((src/'snake-arena.html').read_text(), 'snake-arena')
s = rep(s, '  arena: 1100, ', '  arena: ((window.Party && Party.seats) || 6) > 14 ? 1450 : 1100, ')
s = rep(s, '  seats: 6, ', '  seats: (window.Party && Party.seats) || 6, ')
s = rep(s, '  food: 90, ', '  food: ((window.Party && Party.seats) || 6) > 14 ? 160 : 90, ')
s = rep(s, '  me.len = CONFIG.startLen; me.best = me.len; me.alive = true; me.eaten.clear();',
           '  me.len = Math.max(CONFIG.startLen + 6 * Party.boost, me.keep || 0); me.keep = 0; me.best = Math.floor(me.len); me.peak = Math.max(me.peak || 0, me.best); me.alive = true; me.eaten.clear();')
s = rep(s, """  if (ATTRACT) { setTimeout(spawnMe, 600); return; }
  showOver();""", """  if (ATTRACT) { setTimeout(spawnMe, 600); return; }
  // Spitz Knockout: no game-over card. Back in a moment; a shield brings back half your length.
  me.crashes = (me.crashes || 0) + 1;
  if (Party.shields > 0 && me.len > CONFIG.startLen * 2) { Party.shields--; me.keep = Math.floor(me.len / 2); setTimeout(spawnMe, 1200); toastMsg(`SHIELD! You keep ${me.keep}`); }
  else { setTimeout(spawnMe, 2500); toastMsg("Crashed! Back in 3…"); }""")
s = rep(s, """  moveSnake(me, dt);
  const head = me.path[0], w = width(me.len);""", """  { const sp = CONFIG.speed, bs = CONFIG.boostSpeed, m = Party.mul(); CONFIG.speed = sp * m; CONFIG.boostSpeed = bs * m; try { moveSnake(me, dt); } finally { CONFIG.speed = sp; CONFIG.boostSpeed = bs; } }
  const head = me.path[0], w = width(me.len);""")
s = rep(s, '  me.best = Math.max(me.best, Math.floor(me.len));', '  me.best = Math.max(me.best, Math.floor(me.len)); me.peak = Math.max(me.peak || 0, me.best);')
s = rep(s, 'cv.addEventListener("pointermove", (e) => { if (e.pointerType === "touch" && !e.isPrimary) return;', 'cv.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") return; /* Spitz: keys only (Kody 2026-12-03) */ if (e.pointerType === "touch" && !e.isPrimary) return;')
s = rep(s, 'cv.addEventListener("pointerdown", (e) => { e.preventDefault();', 'cv.addEventListener("pointerdown", (e) => { e.preventDefault(); if (e.pointerType === "mouse") return;')
s = rep(s, 'const me = { path: [], len: CONFIG.startLen,', """Party.state = () => { if (!me.path.length && !me.peak) return { ready: false }; const p = Math.floor(me.peak || 0), c = me.crashes || 0;
  return { ready: true, over: false, done: false, out: false, score: p, note: "Longest " + p + (c ? " · crashed " + c : "") + (me.alive ? "" : " · back soon") }; };
let toastT2 = 0; function toastMsg(t) { const el = document.getElementById("sk-toast"); if (!el) return; el.textContent = t; el.hidden = false; clearTimeout(toastT2); toastT2 = setTimeout(() => { el.hidden = true; }, 2200); }
const me = { path: [], len: CONFIG.startLen,""")
s = rep(s, '</style>', """  #over, #again { display: none !important; } /* Spitz Knockout: no game-over card or public leaderboard */
  #sk-toast { position: fixed; left: 50%; top: 38%; transform: translateX(-50%); padding: 10px 18px; border-radius: 12px; background: #0b1020d0; color: #fff; font: 800 22px system-ui, sans-serif; pointer-events: none; z-index: 9; }
  #sk-toast[hidden] { display: none; }
  #sk-hint { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); padding: 8px 14px; border-radius: 10px; background: #0b1020c0; color: #fff; font: 600 15px system-ui, sans-serif; pointer-events: none; transition: opacity .6s; }
</style>""")
s = rep(s, '<div id="over" hidden>', '<div id="sk-toast" hidden></div>\n<div id="over" hidden>')  # the room's top bar already shows how to play
(out/'snake_arena.html').write_text(s)

# ---- Last Circle (series, TESTING row, 2026-12-03, Kody's pick for a Paint Royale-style round). One match per round, shorter circle.
#      Score: winner > still alive at the bell > out (time survived + kills). Boost = faster legs, an armor vest and a shield (one lethal hit leaves you at 40).
#      Keys only (Kody: no mouse): Space shoots and aims at the closest enemy; otherwise you face the way you walk.
s = common((src/'last-circle.html').read_text(), 'last-circle')
s = rep(s, '  seats: 16, ', '  seats: Math.min(20, (window.Party && Party.seats) || 16), ')
s = rep(s, '  lateJoinMs: 30000,', '  lateJoinMs: 45000,')
s = rep(s, '  resultsMs: 10000,', '  resultsMs: 600000,')  # the show moves on, not the game
s = rep(s, '  zone: [[30, 20, 0.36, 2], [18, 15, 0.21, 4], [14, 12, 0.11, 7], [10, 10, 0.05, 12], [8, 12, 0, 20]],',
           '  zone: [[22, 15, 0.36, 3], [12, 12, 0.21, 5], [10, 10, 0.11, 8], [8, 8, 0.05, 12], [6, 10, 0, 20]],')  # Spitz: about 2 minutes
s = rep(s, '  botCalmMs: 20000,', '  botCalmMs: 12000,')
s = rep(s, '  resetFighter(me); Object.assign(me, { by: "", watch: null, cardOpen: false });',
           '  resetFighter(me); Object.assign(me, { by: "", watch: null, cardOpen: false, deadAt: 0 }); me.ar = Math.min(100, 50 * Party.boost);')
s = rep(s, '  if (me.hp <= 0) die(by, wpn);', '  if (me.hp <= 0 && Party.shields > 0) { Party.shields--; me.hp = 40; toast("SHIELD! Still in"); }\n  else if (me.hp <= 0) die(by, wpn);')
s = rep(s, 'function die(by, wpn) {', 'function die(by, wpn) {\n  me.deadAt = performance.now();')
s = rep(s, 'sp = CONFIG.speed * (me.healUntil', 'sp = CONFIG.speed * Party.mul() * (me.healUntil')
s = rep(s, '  else if (mouse.seen && !sticks.move) me.a = Math.atan2(cam.y + (mouse.y - H / 2) / cam.z - me.y, cam.x + (mouse.x - W / 2) / cam.z - me.x);\n  else if (input.mx || input.my) me.a = Math.atan2(input.my, input.mx);',
           '''  else { // Spitz: no mouse. Space aims at the closest enemy in range; otherwise face the way you walk
    let tg = null, td = 560; for (const f of fighters()) { if (f === me || f.dead) continue; const d = dist(f, me); if (d < td) { td = d; tg = f; } }
    if (tg && (keys.has(" ") || !(input.mx || input.my))) me.a = Math.atan2(tg.y - me.y, tg.x - me.x);
    else if (input.mx || input.my) me.a = Math.atan2(input.my, input.mx); }''')
s = rep(s, '  if (e.pointerType === "mouse") { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; if (e.button === 0) mouse.down = true; return; }', '  if (e.pointerType === "mouse") return; // Spitz: keys only (Kody 2026-12-03)')
s = rep(s, '  if (e.pointerType === "mouse") { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; return; }', '  if (e.pointerType === "mouse") return;')
s = rep(s, 'if (ATTRACT || !e.deltaY || performance.now() - wheelAt < 150) return;', 'return; // Spitz: no wheel weapon swaps (trackpad scrolls)\n  if (ATTRACT || !e.deltaY || performance.now() - wheelAt < 150) return;')
s = rep(s, '"WASD move · mouse aim · click shoot · 1–4 weapons · R reload · H medkit"', '"Arrows/WASD move · Space shoots the closest enemy · 1–4 weapons · R reload · H medkit"')
s = rep(s, 'playing && now - me.landedAt < 10000 ? 1 : 0;', 'playing && now - me.landedAt < 30000 ? 1 : 0;')
s = rep(s, '</style>', '  #again, #again2 { display: none !important; } /* Spitz Knockout: the show starts the next round */\n</style>')
s = rep(s, 'const fighters = () => FIGHTERS;', '''const fighters = () => FIGHTERS;
Party.state = () => { const m = match(); if (!m || me.matchId !== m.id) return { ready: false };
  const k = kills(me.id), t = Math.round(((me.deadAt || performance.now()) - (me.landedAt || performance.now())) / 1000), over = m.phase === "over";
  if (!me.inMatch) return { ready: true, over, done: over, out: false, score: 0, note: "Landing next match" };
  const won = over && m.winner === me.id;
  return { ready: true, over, done: over, out: false, score: won ? 1e6 + k : !me.dead ? 5e5 + k * 1000 + t : t * 10 + k * 300,
    note: won ? "WON! " + k + " KO" : (me.dead ? "Out after " + t + " s" : "Still in") + " · " + k + " KO" + (k === 1 ? "" : "s") }; };''')
s = rep(s, 'function grant(f, k) {\n  if (GUNS[k]) {', 'function grant(f, k) {\n  f.mag ||= { p: 0, s: 0, r: 0 }; // Spitz: a fighter seen from another screen has no magazines yet (rare host-handoff crash)\n  if (GUNS[k]) {')
# Spitz: paint blasters, not guns (Kody 2026-12-03). Words and colors only; the game plays the same.
s = rep(s, 'f: { name: "Fists",', 'f: { name: "Bonk",')
s = rep(s, 'p: { name: "Pistol", dmg', 'p: { name: "Splat Pistol", dmg')
s = rep(s, 's: { name: "Shotgun", dmg', 's: { name: "Paint Shotgun", dmg')
s = rep(s, 'r: { name: "Rifle", dmg', 'r: { name: "Paint Rifle", dmg')
s = rep(s, 'color: "#ffd166" },\n  s: { name: "Paint Shotgun"', 'color: "#ff4fa3" },\n  s: { name: "Paint Shotgun"')  # pistol paint: hot pink
s = rep(s, 'color: "#ff8a5b" },\n  r: { name: "Paint Rifle"', 'color: "#ffb21e" },\n  r: { name: "Paint Rifle"')  # shotgun paint: orange
s = rep(s, '''const LOOT = { p: { name: "Pistol", color: "#ffd166" }, s: { name: "Shotgun", color: "#ff8a5b" }, r: { name: "Rifle", color: "#7bdcff" },
  a: { name: "Ammo", color: "#f2c94c" }, v: { name: "Armor", color: "#5ab8ff" }, m: { name: "Medkit", color: "#ff6b6b" } };''',
 '''const LOOT = { p: { name: "Splat Pistol", color: "#ff4fa3" }, s: { name: "Paint Shotgun", color: "#ffb21e" }, r: { name: "Paint Rifle", color: "#7bdcff" },
  a: { name: "Paint", color: "#f2c94c" }, v: { name: "Splash Guard", color: "#5ab8ff" }, m: { name: "Towel", color: "#7be0a0" } };''')
s = rep(s, 'toast(`You took out ${nameOf(msg.v)}`)', 'toast(`You splatted ${nameOf(msg.v)}!`)')
s = rep(s, '`<kbd>H</kbd><b>Medkit</b><span></span>`', '`<kbd>H</kbd><b>Towel</b><span></span>`')
s = rep(s, '${me.inMatch ? ` · ${mine} kill${mine === 1 ? "" : "s"}` : ""}', '${me.inMatch ? ` · ${mine} splat${mine === 1 ? "" : "s"}` : ""}')
s = rep(s, '"Using a medkit…"', '"Toweling off…"')
s = rep(s, '`${g.name} ${me.mag[me.w]} / ${me.ammo}` : `Fists · ammo ${me.ammo}`', '`${g.name} ${me.mag[me.w]} / ${me.ammo} paint` : `Bonk · paint ${me.ammo}`')
s = rep(s, '"Reloading…"', '"Refilling…"')
s = rep(s, '`#${place} of ${total} · ${mine} kill${mine === 1 ? "" : "s"}`', '`#${place} of ${total} · ${mine} splat${mine === 1 ? "" : "s"}`')
s = rep(s, '` · taken out by ${nameOf(me.by)}`', '` · splatted by ${nameOf(me.by)}`')
s = rep(s, '<span>${r.k} kill${r.k === 1 ? "" : "s"}</span>', '<span>${r.k} splat${r.k === 1 ? "" : "s"}</span>')
s = rep(s, '"Arrows/WASD move · Space shoots the closest enemy · 1–4 weapons · R reload · H medkit"', '"Arrows/WASD move · Space fires paint at the closest player · 1–4 blasters · R refill · H towel"')
s = rep(s, '" · " + k + " KO" + (k === 1 ? "" : "s")', '" · " + k + " splat" + (k === 1 ? "" : "s")')
s = rep(s, '"WON! " + k + " KO"', '"WON! " + k + " splat" + (k === 1 ? "" : "s")')
s = rep(s, '<h3>Most kills in one match</h3><ol id="board"><li class="note">Loading…</li></ol>', '<ol id="board" hidden></ol>')  # no public leaderboard in the room
(out/'last_circle.html').write_text(s)
