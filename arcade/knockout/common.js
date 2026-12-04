/* ================= SPITZ KNOCKOUT: shared by the student page (index.html) and Mr. Spitz's board (board.html) =================
   Firebase layout (Arcade project spitz-arcade-live, rules allow rooms/<room>/...):
     rooms/sk-<CODE>/board        {on, t}              the board is open (students can only join an open code)
     rooms/sk-<CODE>/kids/<kid>   {n, hb}              each student's name and heartbeat (written by that student)
     rooms/sk-<CODE>/shows/<s>    the show state, written only by the board: {run, round, phase, endsAt, skill, players, alive, out, crown, ...}
     rooms/sk-<CODE>/rep/<kid>    {key, card, score, over, out, note}   what each student reports for the current round
     rooms/sk-<CODE>/fx/<push>    {from, fn, to, tn, kind, at, show}     crowd throws (boost / splat)
     rooms/sk-<CODE>/crowd/<kid>  {right, asked, throws}                 crowd math
     rooms/sk-<CODE>/pts/<kid>    {n, pts}                               points across the whole session (the board writes)
   Nothing here is kept after the session: the board's "End session" deletes rooms/sk-<CODE>. */
var SK=(function(){
var CFG={ apiKey:"AIzaSyCqRoCp-ilnJUdJ4tz82ITmKAI7j5YthU8", authDomain:"spitz-arcade-live.firebaseapp.com", databaseURL:"https://spitz-arcade-live-default-rtdb.firebaseio.com", projectId:"spitz-arcade-live", storageBucket:"spitz-arcade-live.firebasestorage.app", messagingSenderId:"580350837817", appId:"1:580350837817:web:ca0b7634c5d8c537b9f9e8" };
var db=null, offset=0;
function init(){ if(db) return db; var FB=window.firebase, app=FB.apps.length?FB.app():FB.initializeApp(CFG); db=app.database();
  db.ref('.info/serverTimeOffset').on('value',function(s){ offset=s.val()||0; }); return db; }
function now(){ return Date.now()+offset; }
function ref(code,path){ return init().ref('rooms/sk-'+code+(path?'/'+path:'')); }
function makeCode(){ var L='BCDFGHJKLMNPQRSTVWXZ', r=''; for(var i=0;i<4;i++) r+=L.charAt(Math.floor(Math.random()*L.length)); return r; }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

/* ---- the show's rounds ---- */
var FINAL={ id:'final', name:'The Final: Tile Drop', file:'knockout_show.html', arena:'tiles', cap:110, keep:{ top:1 }, how:'Tiles fall after you step on them. Keep moving! Arrows/WASD, Space to jump.', kind:'final', boost:'faster legs and a higher jump' };
/* "everyone plays every round" games: kids stay in the room, points by place add up, and the board can switch the game (or the questions) between rounds */
var GAMES={
  blob:{ name:'Blob Feast', file:'blob_feast.html', how:'Arrows/WASD to move. Eat dots and smaller blobs. Space splits you to lunge.', boost:'a bigger start, faster wobble and a shield (get eaten and come back half your size)' },
  outbreak:{ name:'Outbreak', file:'outbreak.html', cap:100, how:'Arrows/WASD to run. Survivors: stay away from zombies (Space shoves, E uses an item). Bitten? Now you hunt!', boost:'faster legs (human or zombie)' },
  taxi:{ name:'Taxi Town', file:'taxi_town.html', cap:140, how:'Arrows/WASD to drive, Space brakes. Stop by a waving rider, then drive them to the gold light. Most cash wins.', boost:'a faster top speed' },
  food:{ name:'Food Chain', file:'food_chain.html', how:'Arrows/WASD to move. Eat berries and smaller animals to evolve: mouse → rabbit → fox → wolf → bear → dragon. Space to dash.', boost:'a Rabbit start, a faster run and a shield (get eaten and keep your animal)' },
  claim:{ name:'Paint Claim', file:'paint_claim.html', how:'Arrows/WASD to turn. Leave your land, loop back, and the inside is yours. Don’t let anyone cross your trail!', boost:'a faster brush and a shield (a crash or a cut sends you home instead of out)' } };
/* TESTING row (Kody 2026-12-03: the room is the testing ground for new multiplayer games). Proven games stay in the main row. */
GAMES.snake={ name:'Snake Arena', file:'snake_arena.html', test:true, how:'← → or A/D to turn. Hold Space or ↑ to speed up (it costs length). Eat dots to grow; make others crash into you.', boost:'a longer start, a faster slither and a shield (crash and come back half as long)' };
GAMES.circle={ name:'Last Circle', file:'last_circle.html', test:true, cap:140, how:'Paint battle! Arrows/WASD to move. Space fires paint (it aims at the closest player). Grab blasters, stay inside the circle, be the last one standing.', boost:'faster legs, a splash guard and a shield (one splat that would knock you out leaves you standing)' };
var GAME_ORDER=['blob','outbreak','taxi','food','claim'], TEST_ORDER=['snake','circle'];
function seriesOf(id){ var g=GAMES[id], a=[]; for(var i=0;i<5;i++) a.push({ id:id, name:g.name, file:g.file, cap:g.cap||150, keep:{ all:1 }, kind:'series', how:g.how, boost:g.boost }); return a; }
var SETS={
  '3d':[
  { id:'red',   name:'Red Light',        file:'red_light.html',      cap:85, keep:{ f:0.8 }, how:'Run while the robot sings. FREEZE when it turns! Arrows/WASD.', kind:'race', boost:'a shield (one zap won’t send you back) and faster legs' },
  { id:'obby',  name:'Obby Tower',       file:'obby_tower.html',    cap:110, keep:{ f:0.8 }, how:'Climb the tower! Arrows/WASD to run, Space to jump. Fall and you go back to your last flag.', kind:'race', boost:'faster legs, a higher jump and a shield (a fall puts you back on that ledge)' },
  { id:'sweep', name:'Spinning Sweeper', file:'knockout_show.html', arena:'sweeper', cap:70, keep:{ f:0.75, min:3 }, how:'Jump the low red bar (Space). Stay down when the yellow bar comes!', kind:'elim', boost:'faster legs and a higher jump' },
  { id:'rings', name:'Shrinking Rings',  file:'knockout_show.html', arena:'rings', cap:70, keep:{ f:0.75, min:3 }, how:'The rings drop from the outside in. Dodge the cannonball shadows! Arrows/WASD, Space to jump.', kind:'elim', boost:'faster legs and a higher jump' },
  { id:'sumo',  name:'Sumo Bumpers',     file:'sumo_bumpers.html',  cap:110, keep:{ top:3 }, how:'Bump everyone off the ring! Arrows/WASD to roll, Space to dash.', kind:'elim', boost:'a faster roll and a harder dash' },
  FINAL ],
  '2d':[
  { id:'flap',  name:'Flap Race',      file:'flap_race.html',      cap:70, keep:{ f:0.7 }, how:'Flap through the pipes. Space, click or tap to flap.', kind:'race',  boost:'a shield (a crash won’t send you back)' },
  { id:'chairs',name:'Musical Chairs', file:'musical_chairs.html', cap:210, keep:{ f:0.5, min:3 }, how:'Walk round. When the music stops, grab a chair! Arrows/WASD or click a chair.', kind:'elim', boost:'a faster dash to the chairs' },
  { id:'draw',  name:'Quick Draw',     file:'quick_draw.html',     cap:120, keep:{ top:3 }, how:'Wait for DRAW!, then tap Space first. Too soon is a foul.', kind:'points', boost:'a free false start' },
  FINAL ] };
GAME_ORDER.concat(TEST_ORDER).forEach(function(id){ SETS[id]=seriesOf(id); });
var MODES={}; GAME_ORDER.forEach(function(id){ MODES[id]=GAMES[id].name; }); MODES['3d']='Knockout 3D (Fall Guys style)'; MODES['2d']='Knockout 2D (lighter)'; TEST_ORDER.forEach(function(id){ MODES[id]=GAMES[id].name; });
function rounds(mode){ return SETS[mode]||SETS['2d']; }   /* shows started before the switch have no mode: the 2D rounds */
var ROUNDS=SETS['2d'];
/* how many go on from a round, given how many played it */
function keepCount(rd,n){ var k=(rd&&rd.keep)||{ top:1 };   /* rd.keep: {f: share that goes on, min} or {top: how many} */
  if(k.all) return n;
  if(k.top) return Math.min(n,k.top);
  if(n<=2) return n;
  return n<=3? n : Math.min(n-1, Math.max(k.min||1, Math.ceil(n*k.f))); }

/* ---- questions: Mr. Spitz picks the skill on the board ---- */
var SKILLS={
  dr:{ name:'Domain & range', pool:[['dr','drEnds',3],['dr','drStop',3],['dr','drSeg',1],['dr','drDots',1],['dr','drStory',1]] },
  sys:{ name:'Systems', pool:[['sys','sysPoint',2],['sys','sysGraph',1],['sys','sysEq',1],['sys','sysStd',2],['sys','sysWrite',2]] },
  fb:{ name:'Find b', pool:[['fb','fbPoint',2],['fb','fbTable',1],['fb','fbPar',1],['fb','fbPerp',2]] },
  mix:{ name:'Everything mixed', pool:[['dr','drEnds',2],['dr','drStop',2],['sys','sysPoint',1],['sys','sysStd',1],['sys','sysWrite',1],['fb','fbPoint',1],['fb','fbPar',1],['fb','fbPerp',1],['evalf','efLin',1]] } };
/* every Arcade question set (2026-12-03, Kody): the board's "More sets" menu. Key 'x_<set>' plays all of that set's topics. */
var MORE=[['mult','Multiplication facts'],['int','Integers'],['sq','Squares & roots'],['solve','Solving equations'],['evalf','Evaluating functions'],['func','Functions'],
  ['fslope','Finding slope'],['slope','Slope-intercept form'],['point','Point-slope form'],['hoy','HOY & VUX'],['stdform','Standard form'],['plot0','Graphing y = mx'],
  ['plot','Graphing y = mx + b'],['slide','Slide and Slice'],['shift','Linear transformations'],['fam','Function families'],['perp','Parallel & perpendicular'],
  ['rate','Rate of change'],['icpt','Intercepts'],['dr','Domain & range (all topics)'],['sys','Systems (all topics)']];
MORE.forEach(function(m){ SKILLS['x_'+m[0]]={ name:m[1], set:m[0], more:true }; });
function poolOf(k){ var S=SKILLS[k]||SKILLS.mix; if(S.pool) return S.pool;
  var set=window.SpitzQ&&window.SpitzQ.sets[S.set]; if(!set) return SKILLS.mix.pool;
  /* each topic weighs the same (its own weight if it has one), split over its question types */
  S.pool=[]; set.topics.forEach(function(t){ var w=(t[3]||1)*6/t[2].length; t[2].forEach(function(ty){ S.pool.push([S.set,ty,w]); }); }); return S.pool; }
var makers={}, recent=[];
function question(skill){ var pool=poolOf(skill), bag=[]; pool.forEach(function(p){ for(var i=0;i<Math.max(1,Math.round(p[2]));i++) bag.push(p); });
  for(var n=0;n<12;n++){ var p=bag[Math.floor(Math.random()*bag.length)];
    var M=makers[p[0]]||(makers[p[0]]=window.SpitzQ.sets[p[0]].make('sp'));
    var q=window.SpitzQ.party.dedupe(M.build(p[1])); var sig=q.prompt+'|'+q.choices.map(function(c){ return c.html; }).join('/');
    if(recent.indexOf(sig)>=0||(recent.length&&recent[recent.length-1].split('|')[0]===q.type)) continue;
    recent.push(sig); if(recent.length>10) recent.shift(); return q; }
  return q; }

/* ---- the question card (Burger Blaster style: paper card, coin answers, one footer line) ----
   card(el, q, {title, sub, slots:[...], onDone(ok)}): a right answer moves on by itself; after a miss the reason shows and Space/Enter goes on. */
function card(el,q,o){ var answered=false, wait=false; el.__q=q;   /* el.__q: lets the bot test answer like a student */
  el.innerHTML='<div class="sk-card"><div class="sk-head"><b>'+esc(o.title||'')+'</b><span class="sk-slots">'+(o.slots||'')+'</span></div>'+
    '<div class="sk-sub">'+esc(o.sub||'')+'</div><div class="sk-body">'+(q.visual?'<div class="sk-vis">'+q.visual+'</div>':'')+
    '<div class="sk-main"><div class="sk-prompt">'+q.prompt+'</div><div class="sk-choices">'+q.choices.map(function(c,i){ return '<button class="sk-ch" data-i="'+i+'"><i>'+(i+1)+'</i><span>'+c.html+'</span></button>'; }).join('')+'</div></div></div>'+
    '<div class="sk-foot">'+esc(o.foot||'Pick 1 to 4. A wrong answer never knocks you out.')+'</div></div>';
  var btns=[].slice.call(el.querySelectorAll('.sk-ch')), foot=el.querySelector('.sk-foot');
  function done(ok){ if(!el.isConnected) return; document.removeEventListener('keydown',key); o.onDone(ok); }
  function pickI(i){ if(answered) return; answered=true; var c=q.choices[i], ok=!!c.ok;
    btns.forEach(function(b,j){ b.disabled=true; if(q.choices[j].ok) b.classList.add('ok'); else if(j===i) b.classList.add('no'); else b.classList.add('dim'); });
    if(ok){ foot.innerHTML='<b class="good">Yes!</b> '+(o.rightLine||''); setTimeout(function(){ done(true); },900); }
    else { wait=true; foot.innerHTML='<b class="bad">Not quite.</b> '+(c.why||'')+' <em>Space or Enter to go on</em>'; foot.classList.add('miss'); } }
  function key(e){ if(!el.contains(btns[0])){ document.removeEventListener('keydown',key); return; } if(e.target&&e.target.tagName==='INPUT') return; var k=e.key;
    if(!answered&&k>='1'&&k<='4'){ e.preventDefault(); pickI(+k-1); }
    else if(wait&&(k==='Enter'||k===' ')){ e.preventDefault(); wait=false; done(false); } }
  btns.forEach(function(b){ b.onclick=function(){ pickI(+b.dataset.i); }; });
  foot.onclick=function(){ if(wait){ wait=false; done(false); } };
  document.addEventListener('keydown',key); }
var PLACE_PTS=[10,7,5,4,3,2];   /* series rounds: points by place, then 1 for everyone else who played */
function placePts(i){ return i<PLACE_PTS.length? PLACE_PTS[i] : 1; }
function series(mode){ var r=rounds(mode); return !!(r[0]&&r[0].kind==='series'); }
function groupSize(mode){ return series(mode)? 20 : 10; }
return { TEST_ORDER:TEST_ORDER, GAMES:GAMES, placePts:placePts, series:series, groupSize:groupSize, init:init, now:now, ref:ref, makeCode:makeCode, esc:esc, ROUNDS:ROUNDS, rounds:rounds, MODES:MODES, keepCount:keepCount, SKILLS:SKILLS, question:question, card:card };
})();
