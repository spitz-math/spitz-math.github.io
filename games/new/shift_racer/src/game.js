(function(){
'use strict';
/* Shift Racer remake (Nov 2026), built on the remake kit. Spec: https://claude.ai/artifact/1H17ZCr5LWHkNi8yWUb9s8
   Math is not fuel. The car drives itself. A pit card (2 questions plus a spare) at each flag unlocks 4th and 5th gear for the next stretch,
   fills nitro and feeds the streak multiplier. The checkpoint clock is your life. Stretch 8 is The Getaway. */
function $(id){ return document.getElementById(id); }
var prm={}; location.search.replace(/^\?/,'').split('&').forEach(function(kv){ var a=kv.split('='); if(a[0]) prm[a[0]]=decodeURIComponent(a[1]||''); });
/* balance check v29: camera and test knobs (view, lens, hc, cb, curv, hill, short, stretches) only work on test copies and localhost, never on the site */
if(!(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)||(location.protocol==='file:'&&/_(mult|test|candidate)/.test(location.pathname)))) ['view','lens','hc','cb','curv','hill','short','stretches'].forEach(function(k){ delete prm[k]; });
var NAME='Shift Racer <b>Turbo</b>', LOGO=window.SREXTRA&&SREXTRA.logo?'<img src="'+SREXTRA.logo+'" alt="Shift Racer Turbo">':null, TAGLINE='Dodge traffic and beat the clock to each flag. Answer well at the pit for top gears.';
var VIEW=prm.view==='top'?'top':'chase';   /* chase = behind the car, road to a horizon (v2). ?view=top is the v1 top-down road. */
var REDUCE=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);

var QS=window.SpitzQ?SpitzQ.forGame('sr'):null, KEY='shift_racer_v3'+(QS?QS.suffix:'');
function nextQuestion(){ if(QS) return QS.next();
  var a=2+Math.floor(Math.random()*8), b=2+Math.floor(Math.random()*8), v=[a*b,a*b+a,a*b-b,(a+1)*(b+1)].sort(function(){ return Math.random()-0.5; });
  return { topic:'Multiplication', type:'mult', prompt:a+' × '+b+' = ?', explain:a+' × '+b+' = '+(a*b), choices:v.map(function(n){ return { html:String(n), ok:n===a*b, why:'' }; }) }; }

/* ---------------- every number that tunes the game ---------------- */
var CFG={ start:45, cap:55, V:400, GR:[0.36,0.54,0.70,0.86,1], GT:[0.9,1.1,1.4,1.7,2.0], LO:0.62, PZ:[0.70,0.61,0.52], PZEND:0.98, TV:95,
  nitM:2.9, nitT:[4.2], fillAll:1.25, smash:150, smashCost:1.2, smashHeat:12, pace:232, own:0.42, crashKeep:0.3, crashBog:0.9, stall:0.8, inv:0.9,
  flag:1000, ramp:150, air:0.95, pad:35, close:100, closeN:12, fast:[1,1,1,1,1.25,1.5], fastN:2, oncK:2, rb:[0.3,0.55,0.8], perfect:50, qpts:100, clean:500, star:50, gold:150, goal:500, win:5000, perSec:100, dist:12,
  pitNitro:[0,40,100], draft:{near:50, far:430, fill:48, pay:100}, jamAt:[0.3,0.56,0.82], swerve:0.14, copV:0.68, copWait:4, copMax:260, copStart:160, bust:5, copK:0.5,
  /* heat: flashy driving fills it from stretch 2; full = a police chase. Their speed is a share of YOUR top unlocked gear, so clean driving always escapes. */
  heat:{close:9, nitro:14, air:8, crash:22, V:[0.74,0.80,0.86], K:0.3, start:215, away:3.5, bust:2, pay:500, time:2},
  /* the 8 stretches: length, traffic gap, pace (the flag before it adds length/pace seconds), and what is new. Only 1, 7 and 8 are fixed; the rest roll scenery, hazard and goal. */
  plan:[ {len:12000, gap:430, pace:0,   scen:'forest', goal:'perfect3'},
         {len:13900,gap:390, pace:402, pick:1, trucks:1},
         {len:15200,gap:360, pace:433, haz:1},
         {len:15800,gap:330, pace:469, trucks:1, jam:1},
         {len:16400,gap:320, pace:510, works:1},
         {len:15200,gap:290, pace:561, haz:1, trucks:1},   /* 13500 -> 12000 (balance check v29); v32: all lengths x1.15 and paces x1.3 because nitro, smash and the car stats made every run much faster */
         {len:14500,gap:800, pace:551, scen:'sunrise', breather:1},
         {len:24000,gap:280, pace:654, scen:'getaway', trucks:1, cop:1} ] };
var SPD=1; CFG.V*=SPD; CFG.TV*=SPD; CFG.pace*=SPD; CFG.dist/=SPD; CFG.copK/=SPD; CFG.heat.K/=SPD; CFG.plan.forEach(function(p){ p.len=Math.round(p.len*SPD); p.gap=Math.round(p.gap*SPD); if(p.pace) p.pace*=SPD; });   /* test knob only (?spd=1.3): it made the bots crash a third more, so speed feel comes from denser road texture instead */
var NL=4, LW=76, RX=(960-NL*LW)/2, W=960, H=540, PY=420, CARL=74;
var TESTBOX=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)||(location.protocol==='file:'&&/_(mult|test|candidate)/.test(location.pathname));
if(TESTBOX&&+prm.short>0) CFG.plan.forEach(function(p){ p.len=Math.round(p.len*(+prm.short)); });   /* bots: ?short=0.25 makes every stretch a quarter as long */
if(TESTBOX&&+prm.stretches>=1) CFG.plan=CFG.plan.slice(0,+prm.stretches-1).concat([CFG.plan[7]]);

var SCN={
  forest:{nm:'Forest',g:'#0F2B25',g2:'#0A201C',edge:'#3DFFB0',deco:'tree',a:'#17513A',b:'#22754F',c:'#3DBB7C'},
  desert:{nm:'Desert',g:'#5B3A48',g2:'#4A2E3D',edge:'#FFB23D',deco:'cactus',a:'#2E7A5B',b:'#7D4F58',c:'#F0A868'},
  city:{nm:'Night City',g:'#17132C',g2:'#0E0B1E',edge:'#FF3DB4',deco:'block',a:'#2A2450',b:'#FFE14D',c:'#3DE0FF'},
  snow:{nm:'Snow Pass',g:'#6F86B5',g2:'#5F76A6',edge:'#3DE0FF',deco:'pine',a:'#17403F',b:'#E8F1FF',c:'#A9BEE3'},
  coast:{nm:'Coast',g:'#7B6470',g2:'#6B5563',edge:'#3DE0FF',deco:'palm',a:'#1F6B52',b:'#154B86',c:'#2A70B8'},
  canyon:{nm:'Canyon',g:'#6E2F2E',g2:'#571F26',edge:'#FF7A3D',deco:'rock',a:'#8C4034',b:'#A85840',c:'#C9764E'},
  sunrise:{nm:'Sunrise Highway',g:'#B4625C',g2:'#9C5252',edge:'#FFE14D',deco:'grass',a:'#D98A5C',b:'#F0B36B',c:'#FFD98A'},
  getaway:{nm:'The Getaway',g:'#141026',g2:'#0C0919',edge:'#FF4B4B',deco:'block',a:'#2A2450',b:'#FFE14D',c:'#5C8BFF'} };
var ROLL=['desert','city','snow','coast','canyon','forest'];
var HAZ={ ice:'Ice patches', sand:'Sand drifts', oil:'Oil slicks', night:'Headlights only', onc:'Oncoming traffic' };
var GOALS={ perfect3:{ get n(){ return S&&S.r&&S.r.pfN||3; }, get t(){ if(!(S&&S.r&&S.r.pfN)) return 'Perfect shifts'; var n=this.n; return n+' perfect shift'+(n>1?'s':''); }, k:'perfect'},   /* v38 (retest #4): a flying start skips 1st gear, so with 3 or 4 gears unlocked 3 perfect shifts was impossible; go() sets pfN */ close3:{t:'a near miss',n:1,k:'close'}, stars5:{ get n(){ return S&&S.r&&S.r.n>=4?9:7; }, get t(){ return this.n+' stars'; }, k:'stars'}, combo3:{t:'a ×2 near-miss combo',n:2,k:'combo'},   /* v37 (retest #3): honest near misses made 3 / ×3 near-impossible (6% / 2%); keys kept so saved runs still load */
  gear5:{ get t(){ var m=S&&S.r?S.r.maxGear:5; return m>=5?'Drive in 5th gear':'Reach '+m+(m===3?'rd':'th')+' gear (your top gear)'; }, n:1,k:'top'},   /* v37: was impossible when the pit left 5th locked (48% of the time at 50% right) */ air2:{t:'2 big jumps',n:2,k:'air'}, nitro1:{t:'Fire your nitro',n:1,k:'nitro'}, clean:{t:'No crashes to the flag',n:1,k:'clean',end:true} };
var GOALROLL=['air2','close3','stars5','combo3','clean','nitro1','perfect3','gear5'];
/* v32 (Kody: "the upgrades don't feel noticeable"): every tune-up is something you FEEL: more speed or more nitro */
var TUNE={ hot:{name:'Hotter nitro',desc:'Nitro goes 25% faster.',icon:'🔥',max:2}, tank:{name:'Longer nitro',desc:'Nitro lasts 1.5 seconds longer.',icon:'⛽',max:2},
  fill:{name:'Quick fill',desc:'Your nitro bar fills 40% faster.',icon:'⚡',max:2}, top:{name:'Top speed',desc:'Every gear goes 8% faster.',icon:'🏁',max:2},
  shield:{name:'Bumper shield',desc:'Blocks your next crash.',icon:'🛡️',max:1}, time:{name:'+5 seconds',desc:'Five more seconds on the clock.',icon:'⏱️',max:99} };

/* v32: every car drives differently. top = top speed, nit = extra nitro speed, nl = extra nitro seconds, fill = nitro bar fill rate, smash = rams traffic out of the way */
var CARS=[ {id:'sun',nm:'Sunburst',c:'#FFD21F',need:0,top:1.03,fill:1.1,say:'All-rounder'}, {id:'red',nm:'Redline',c:'#FF4B4B',need:0,top:1.07,say:'Top speed +7%'}, {id:'blue',nm:'Blue Streak',c:'#3D8BFF',need:0,nl:1.2,say:'Nitro lasts longer'},
  {id:'mint',nm:'Mint Flash',c:'#3DFFB0',need:0,fill:1.3,say:'Nitro fills faster'},
  {id:'tuner',nm:'Night Tuner',c:'#2A5BFF',need:15000,sp:'tuner',top:1.07,fill:1.25,say:'Faster, quick nitro'}, {id:'charger',nm:'Black Muscle',c:'#3A3A44',need:30000,sp:'charger',top:1.1,nit:0.3,say:'Huge nitro kick'}, {id:'lowrider',nm:'Lowrider',c:'#8A2BD0',need:45000,sp:'lowrider',nl:1.8,fill:1.25,say:'Nitro for days'},
  {id:'hotrod',nm:'Hot Rod',c:'#E0202A',need:60000,sp:'hotrod',top:1.14,nit:0.3,say:'Top speed +14%'}, {id:'monster',nm:'Monster Truck',c:'#FF7A1F',need:85000,sp:'monster',top:1.05,smash:1,say:'Smashes through traffic'}, {id:'super',nm:'Supercar',c:'#7CFF2A',need:120000,sp:'super',top:1.18,nit:0.4,nl:1,fill:1.2,say:'Fastest thing on the road'} ], CARKEY='shift_racer_car', myCar=CARS[0];
try{ var cid=localStorage.getItem(CARKEY); CARS.forEach(function(k){ if(k.id===cid) myCar=k; }); }catch(e){}
var RES=[], SIM=false;
/* feel: presentation only. Nothing in J is read by the rules. */
var brakeOn=0, brakeK=1, jams=[];
function jamNear(d,a,b){ for(var i=0;i<jams.length;i++) if(d>jams[i].d-a&&d<jams[i].d+b) return jams[i]; return null; }
var J={ squat:0, punch:0, whoosh:0, whooshX:0, ram:0, ramDir:1, tick:0, rbSaid:0 };
var S=null, car={x:480,v:0,vx:0}, traffic=[], stars=[], patches=[], works=[], parts=[], marks=[], gt=0, last=0, inv=0, wantM=1, multV=1, limT=0, nextTD=0, nextSD=0, lastLane=-1, nextOD=0, zoom=1, slow=0, sandK=1, lockT=0, saveT=0, bestAtStart=0, popT=0, popN=0;
function fresh(name){ return { ver:3, name:name||'', started:false, over:false, won:false, score:0, left:CFG.start, n:0, phase:'pit', pitT:0.4, lt:0, lg:0, seed:(Math.random()*1e9)|0,
  pt:0, flags:0, crashes:0, closes:0, bestCombo:0, perfects:0, nitros:0, starsGot:0, goals:0, busts:0, heat:0, heatLv:0, chases:0, escapes:0, lv:{hot:0,tank:0,fill:0,top:0}, shield:0, boost:0, offer:null, cop:null, lastScen:'', r:null,
  answered:0, correct:0, streak:0, best:0, topics:QS?QS.topicTable():{}, q:null, qDone:false, picked:-1, card:null, pick:null }; }
function save(){ if(SIM) return; S.at=Date.now(); try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }
function load(){ try{ var v=JSON.parse(localStorage.getItem(KEY)||'null'); if(v&&v.ver===3&&v.started&&!v.over&&!(v.at&&Date.now()-v.at>20*60*1000)) return v;   /* a run left for 20+ minutes (the next student on a shared Chromebook) starts fresh */ }catch(e){} return null; }

/* ---------------- sound: small code tones through the kit's audio (a full spitz-sound kit comes with the art pass) ---------------- */
function tone(f1,f2,t0,dur,type,vol){ if(SIM||RK.muted()||RK.vol('fx')<=0) return; var a=RK.ac(); if(!a) return; var o=a.createOscillator(), g=a.createGain(), t=a.currentTime+t0;
  o.type=type||'sine'; o.frequency.setValueAtTime(f1,t); if(f2&&f2!==f1) o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime((vol||0.2)*RK.vol('fx'),t+0.015); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t+dur+0.03); }
function noise(t0,vol,ms,hp,lp){ if(SIM||RK.muted()||RK.vol('fx')<=0) return; var a=RK.ac(); if(!a) return; var n=Math.floor(a.sampleRate*(ms||35)/1000), buf=a.createBuffer(1,n,a.sampleRate), d=buf.getChannelData(0);
  for(var i=0;i<n;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
  var s=a.createBufferSource(), f=a.createBiquadFilter(), g=a.createGain(); s.buffer=buf; f.type=lp?'lowpass':'highpass'; f.frequency.value=lp||hp||1800; g.gain.value=(vol||0.5)*RK.vol('fx'); s.connect(f); f.connect(g); g.connect(a.destination); s.start(a.currentTime+t0); }
var C6=1046.5, E5=659.25;
/* Sound (2026-11-29, Kody's picks): a real engine (E6 at low revs blending into E13 as the revs and gears climb), arcade effects for the rest.
   Gear shifts make no click: the engine dropping in pitch is the shift. Samples come from sound.js (SRS_PACK). */
var SRS_B=null, SRS_N=0;
function srsBuf(){ if(SRS_B) return SRS_B; var a=RK.ac(); if(!a||typeof SRS_PACK==='undefined') return null; var R=SRS_PACK.rate, B={}, k, i, u, d, s;
  function bytes(b64){ var t=atob(b64), n=t.length, o=new Uint8Array(n); for(var q=0;q<n;q++) o[q]=t.charCodeAt(q); return o; }
  for(k in SRS_PACK.fx){ u=bytes(SRS_PACK.fx[k]); B[k]=a.createBuffer(1,u.length,R); d=B[k].getChannelData(0); for(i=0;i<u.length;i++){ s=u[i]/127.5-1; d[i]=(s<0?-1:1)*(Math.pow(256,Math.abs(s))-1)/255; } }
  for(k in SRS_PACK.eng){ u=new Int16Array(bytes(SRS_PACK.eng[k]).buffer); B[k]=a.createBuffer(1,u.length,R); d=B[k].getChannelData(0); for(i=0;i<u.length;i++) d[i]=u[i]/32768; }
  return SRS_B=B; }
function sfx(name,vol){ if(SIM||RK.muted()||RK.vol('fx')<=0) return; var B=srsBuf(); if(!B||!B[name]) return; var a=RK.ac(), s=a.createBufferSource(), g=a.createGain();
  s.buffer=B[name]; s.playbackRate.value=0.98+Math.random()*0.04; g.gain.value=(vol==null?1:vol)*RK.vol('fx'); s.connect(g); g.connect(a.destination); s.start(); }
var SND={ star:function(){ sfx('star'); }, gold:function(){ sfx('gold'); },
  crash:function(){ sfx('crash'); sfx('screech',0.8); },
  shift:function(){},
  perfect:function(){ sfx('perfect'); },
  nitro:function(){ sfx('nitro'); },
  bog:function(){ sfx('bog'); }, land:function(){ sfx('land'); }, pad:function(){ sfx('pad'); }, ramp:function(){ sfx('ramp'); }, draft:function(){ sfx('draft'); },
  close:function(n){ sfx('close',0.85+0.06*Math.min(n||1,5)); },
  light:function(go){ if(go){ sfx('go'); sfx('launch'); } else sfx('red'); },
  siren:function(){ SRS_N=(SRS_N%3)+1; sfx('siren'+SRS_N); },
  flag:function(){ sfx('flag'); }, escape:function(){ sfx('escape'); }, tick:function(){ sfx('tick'); }, win:function(){ sfx('win'); },
  lock:function(){ sfx('lock'); } };
var ENG=null;
function engine(on){ if(SIM) return; var a=ENG||on?RK.ac():null; if(!a) return;
  if(!ENG){ var B=srsBuf(); if(!B) return; var out=a.createGain(); out.gain.value=0; out.connect(a.destination);
    var mk=function(b){ var s=a.createBufferSource(), g=a.createGain(); s.buffer=b; s.loop=true; g.gain.value=0; s.connect(g); g.connect(out); s.start(0,Math.random()*b.duration); return {s:s,g:g}; };
    ENG={out:out,lo:mk(B.E6),hi:mk(B.E13)}; }
  var r=S&&S.r, t=a.currentTime, rpm=r?Math.max(0,Math.min(1,r.rpm)):0, gear=r?r.gear:1, nit=r&&r.nitro>0?1:0, off=r&&(r.bog>0||r.stall>0)?1:0,
    lvl=Math.min(1,((gear-1)+rpm)/4.2), w=Math.max(0,Math.min(1,(lvl-0.22)/0.35));
  ENG.lo.s.playbackRate.setTargetAtTime(0.75+1.3*rpm+(nit?0.2:0),t,0.04); ENG.hi.s.playbackRate.setTargetAtTime(0.6+0.75*rpm+gear*0.03+(nit?0.12:0),t,0.04);
  ENG.lo.g.gain.setTargetAtTime(Math.sqrt(1-w),t,0.08); ENG.hi.g.gain.setTargetAtTime(Math.sqrt(w),t,0.08);
  ENG.out.gain.setTargetAtTime(on&&!RK.muted()?(0.34+0.12*rpm-(off?0.12:0))*RK.vol('fx'):0,t,0.07); }
/* the race song "Turbo Nights" (music.js SRM, made by sound/music/make_shift_song.py) and its police chase cue (make_chase_final.py,
   E minor, same 124 BPM, exactly the same length). Both start together and loop on the same sample, so they stay in step; while police
   are on you the game crossfades from the race song into the chase cue, and back when you lose them. It plays only during a run,
   backs off while a question is up, N turns it off. */
var MUS_LVL=0.15, /* = the old Redline code song (RMS 0.012) +1.6 dB; the chase cue sits about 1 dB above the race song */ MUSX={buf:null,ing:false,src:null};
/* On the site the two songs are their own files (SRM.url, games/audio/shift_racer/), fetched after the page has loaded so the page
   itself opens fast on a Chromebook; test copies still carry them inline (SRM.race / SRM.chase). No Wi-Fi: no music, the race still runs. */
var MUSF=null;
function musFetch(){ if(MUSF||typeof SRM==='undefined'||!SRM.url) return; MUSF={};
  ['race','chase'].forEach(function(k){ MUSF[k]=fetch(SRM.url[k]).then(function(r){ if(!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); }); }
if(typeof SRM!=='undefined'&&SRM.url){ if(document.readyState==='complete') setTimeout(musFetch,0); else addEventListener('load',function(){ setTimeout(musFetch,0); }); }
function musBufs(a){ if(MUSX.buf||MUSX.ing||typeof SRM==='undefined') return; MUSX.ing=true; var got={}, left=2;
  var dec=function(k,ab){ a.decodeAudioData(ab,function(b){ got[k]=b; if(--left===0) MUSX.buf=got; },function(){}); };
  if(SRM.url){ musFetch(); ['race','chase'].forEach(function(k){ MUSF[k].then(function(ab){ dec(k,ab); },function(){ setTimeout(function(){ MUSF=null; MUSX.ing=false; },15000); }); }); return; }   // a failed fetch tries again in 15 s
  ['race','chase'].forEach(function(k){ var t=atob(SRM[k]), u=new Uint8Array(t.length); for(var q=0;q<t.length;q++) u[q]=t.charCodeAt(q); dec(k,u.buffer); }); }
function musStop(a){ var m=MUSX.src; if(!m) return; MUSX.src=null; m.g.gain.setTargetAtTime(0,a.currentTime,0.2); setTimeout(function(){ try{ m.r.stop(); m.c.stop(); m.g.disconnect(); }catch(e){} },1400); }
setInterval(function(){ var a=RK&&RK.ac(); if(!a||SIM) return; var want=!!S&&S.started&&!S.over&&!RK.muted()&&!KIT.musicOff()&&RK.vol('music')>0;
  if(!want){ musStop(a); return; }
  if(a.state!=='running') return;                                                     // browsers hold sound until the first click or key press
  musBufs(a); if(!MUSX.buf) return;
  var t=a.currentTime;
  if(!MUSX.src){ var g=a.createGain(), rg=a.createGain(), cg=a.createGain(), L=SRM.len/SRM.rate, t0=t+0.05; g.gain.value=0.0001; g.connect(a.destination); rg.gain.value=1; rg.connect(g); cg.gain.value=0; cg.connect(g);
    var mk=function(b,to){ var s=a.createBufferSource(); s.buffer=b; s.loop=true; s.loopStart=0; s.loopEnd=L; s.connect(to); s.start(t0); return s; };
    MUSX.src={g:g,rg:rg,cg:cg,r:mk(MUSX.buf.race,rg),c:mk(MUSX.buf.chase,cg)}; }
  MUSX.src.g.gain.setTargetAtTime(MUS_LVL*RK.vol('music')*(S.phase==='drive'?1:0.45),t,0.35);   // reading a question: it backs off so they can think
  MUSX.src.rg.gain.setTargetAtTime(S.cop?0:1,t,S.cop?0.3:0.8); MUSX.src.cg.gain.setTargetAtTime(S.cop?1:0,t,S.cop?0.3:0.8); },150);   // crossfade: the chase cue takes over
/* test hook: is the song playing, how loud are the race and chase gains (cop:true/false fakes a chase for the check) */
window.__srMusic=function(cop){ if(cop!=null) S.cop=cop?{gap:200,x:car.x,warn:0,wait:99,heat:1,away:0}:null; var m=MUSX.src;
  return {decoded:!!MUSX.buf, playing:!!m, race:m?m.g.gain.value*m.rg.gain.value:0, chase:m?m.g.gain.value*m.cg.gain.value:0, len:MUSX.buf?[MUSX.buf.race.length,MUSX.buf.chase.length]:null}; };

var KIT=SpitzKit.game({ ac:function(){ return RK?RK.ac():null; }, muted:function(){ return RK?RK.muted():true; }, voice:function(f,t0,dur){ tone(f,f,t0,dur,'triangle',0.1); }, confetti:'sr-confetti', toast:'sr-toast', colors:['#FF3DB4','#FFE14D','#3DE0FF','#FFFFFF','#3DFFB0'] });
/* screen shake (feel check v28 #3): the kit moves this hidden probe instead of the whole canvas; draw() reads its offset and shakes
   only the world, so the gear bar, police mirror, heat meter and combo stay still */
(function(){ var d=document.createElement('div'); d.id='sr-shk'; d.hidden=true; document.body.appendChild(d); })();
function shk(){ var e=document.getElementById('sr-shk'), t=e&&e.style.translate; if(!t) return [0,0]; var m=t.split(' '); return [(parseFloat(m[0])||0)/2,(parseFloat(m[1])||0)/2]; }
var RK=SpitzRemake.make({ shake:'sr-shk', pre:'sr', S:function(){ return S; }, save:save, next:nextQuestion, hub:/\/games\/new\//.test(location.pathname)?'../../../../arcade/':'../arcade/', suffix:QS?QS.suffix:'', music:KIT, toast:KIT.toast, streak:[[2,1.5],[4,2],[6,3]] });
var CONTROLS='ARROWS/WASD=Lanes. Up shifts, Down brakes | Space=Shift gears, then nitro | 1234=Answer';

var title=RK.title({ name:NAME, logo:LOGO, tagline:TAGLINE, controls:CONTROLS, onStart:function(name){ S=fresh(name); S.started=true; begin(); newStretch(0); save(); play(true); } });
/* the garage: pick your car colour on the start card. Four colours are free; six street cars unlock with your best score. */
(function(){ if(!window.SRBACK||!SRBACK.skyline) return; var st=document.createElement('style'); st.textContent='.rk-over::before{ content:""; position:absolute; left:0; right:0; bottom:0; height:260px; background:url('+SRBACK.skyline+') repeat-x left bottom / auto 260px; opacity:.2; pointer-events:none; } .rk-over>*{ position:relative; }'; document.head.appendChild(st); })();
(function(){ if(!window.SRTITLE) return; var st=document.createElement('style'); st.textContent='#sr-start{ background:linear-gradient(90deg,rgba(10,8,22,0) 16%,rgba(10,8,22,.62) 30%,rgba(10,8,22,.62) 70%,rgba(10,8,22,0) 84%),linear-gradient(rgba(10,8,22,0) 55%,rgba(10,8,22,.45)),url('+SRTITLE+') center center / cover no-repeat; } #sr-start::before{ display:none; } #sr-end{ background:linear-gradient(rgba(10,8,22,.78),rgba(10,8,22,.88) 45%,rgba(10,8,22,.93)),url('+SRTITLE+') center center / cover no-repeat; } #sr-end::before{ display:none; } #sr-end .rk-endlogo img{ max-height:120px; margin:0 auto; } .sr-medalpic{ display:block; height:96px; margin:0 auto 4px; } #sr-end .rk-final{ font-size:118px !important; line-height:1.05 !important; } #sr-end .rk-endlogo{ max-height:96px; } #sr-end .rk-endlogo img{ max-height:96px; width:auto; } .rk-card .ic:has(img.sr-ti){ width:auto !important; height:124px !important; } .rk-card .ic img.sr-ti{ width:120px !important; height:120px !important; image-rendering:auto !important; }'; document.head.appendChild(st); })();
var garage=(function(){ var row=document.createElement('div'), cap=document.createElement('div'), go=$('sr-go'); row.className='sr-garage'; row.setAttribute('role','group'); row.setAttribute('aria-label','Your car'); cap.className='sr-garcap';
  go.parentNode.insertBefore(row,go); go.parentNode.insertBefore(cap,go);
  function top(){ var t=0, b=RK.best.get(); try{ t=+localStorage.getItem(CARKEY+'_top')||0; if(b>t){ t=b; localStorage.setItem(CARKEY+'_top',String(b)); } }catch(e){ t=b; } return Math.max(t,b); }   /* cars you unlock stay unlocked on later days */
  function open(k){ return top()>=k.need; }
  function say(k){ cap.textContent='Your car: '+k.nm+(k.say?'. '+k.say:''); }   /* one fixed line; locked cars show their score on the tile itself, so nothing moves on hover */
  function draw(){ row.innerHTML=''; if(!open(myCar)) myCar=CARS[0]; CARS.forEach(function(k){ var b=document.createElement('button'), ok=open(k); b.type='button'; b.className='sr-car'+(k===myCar?' on':'')+(ok?'':' off'); b.style.setProperty('--c',k.c); var spn=k.sp||'me_'+k.id; if(window.SRCARS&&SRCARS[spn]){ b.className+=' pic'; b.style.backgroundImage='url('+SRCARS[spn]+')'; } b.title=k.nm+(k.say?': '+k.say:''); b.setAttribute('aria-label',k.nm+(ok?'':', locked')); b.setAttribute('aria-pressed',k===myCar?'true':'false'); if(!ok){ b.innerHTML='<span class="sr-lk">🔒</span><span class="sr-need">'+(k.need/1000)+'K</span>'; b.title='Score '+k.need.toLocaleString('en-US')+' in one run to unlock '+k.nm; }
      b.addEventListener('click',function(){ if(open(k)){ myCar=k; try{ localStorage.setItem(CARKEY,k.id); }catch(e){} draw(); } }); row.appendChild(b); }); say(myCar); }
  draw(); return { draw:draw }; })();
$('sz-mus').addEventListener('click',function(){ KIT.musicToggle(); }); KIT.musBtn();

/* LEFT = you and your survival (the clock, the police). RIGHT = score and progress. */
var hud=RK.hud({ left:[ {id:'time',type:'num',label:'Time',size:'big'}, {id:'cop',type:'bar',label:'Police',text:true} ],
                 right:[ {id:'score',type:'num',label:'Score',size:'big'}, {id:'streak',type:'text',label:'Streak'}, {id:'flag',type:'bar',label:'Stretch',text:true}, {id:'goal',type:'text',label:'Goal'} ] });

/* v35 (play-test): after a miss, the card no longer promises the both-right-first-try extras (launch nitro + tune-up) */
var PIT={ safe:'The clock is stopped.', get rewards(){ var c=S&&S.card; return ['Gears 4 and 5 stay locked for this stretch.','4th gear and some nitro',c&&c.miss?'4th and 5th gear and a FULL nitro bar':'4th and 5th gear and a FULL nitro bar. Both right first try: a launch nitro and a tune-up too']; }, done:pitDone };
var PITK=function(t){ var k={ title:t, safe:PIT.safe, done:pitDone }; Object.defineProperty(k,'rewards',{ get:function(){ return PIT.rewards; } }); return k; };
/* v35 (play-test: the x2 streak multiplier was the only payoff, a cliff when it broke): every right answer also pays CFG.qpts, shown on the card */
var card=RK.card({ fast:!!(QS&&QS.set==='mult')||!QS, kinds:{ grid:PITK('Starting grid'), pit:PITK('Pit stop') },
  onAnswer:function(ok){ if(!ok) return; var p=add(CFG.qpts); setTimeout(function(){ var fb=$('sr-fb'); if(fb&&fb.classList.contains('ok')&&!fb.querySelector('.sr-qpts')) fb.insertAdjacentHTML('beforeend',' <span class="sr-qpts">+'+p.toLocaleString('en-US')+' points</span>'); },0); } });
(function(){ var st=document.createElement('style'); st.textContent='#sr-fb .sr-qpts{ color:#FFD21F; font-weight:800; white-space:nowrap; } #sr-fb.bad .h{ display:block; } #sr-fb.bad > b:last-of-type{ display:block; margin-top:8px; } #sr-fb.bad [class$="-eq"]{ display:block; margin:4px 0; } .sr-toast.low{ top:auto; bottom:22px; font-size:22px; padding:12px 22px; }'; document.head.appendChild(st); })();
function pitDone(r){ RES.push(r); var R=S.r; R.maxGear=3+Math.min(2,r.right); R.jam=r.right<2?1:0; if(R.jam) S.jams=(S.jams||0)+1; S.boost=Math.min(100,S.boost+fillK()*CFG.pitNitro[Math.min(2,r.right)]);
  S.launch=r.perfect?1:0;   /* v32: a perfect pit sends you out of the lights on a free nitro burn */
  if(r.perfect&&rollOffer()) pick.open(1,'Perfect pit! Pick a tune-up.'); else lights(); }
function rollOffer(){ var ids=Object.keys(TUNE).filter(function(k){ return k==='shield'?!S.shield:k==='time'?S.left+5<=CFG.cap:(S.lv[k]||0)<TUNE[k].max; }); ids.sort(function(){ return Math.random()-0.5; }); S.offer=ids.slice(0,2); return S.offer.length>0; }
/* tune-up icons drawn in code in the game's cel look (thin ink outline, flat base, hard shadow on the lower right, one glossy highlight), built once as small pictures */
var TICO={};
function tuneIcon(k){ if(TICO[k]) return TICO[k]; var s=document.createElement('canvas'), c, INK='#0B0718'; s.width=s.height=120; c=s.getContext('2d'); c.lineJoin='round'; c.lineCap='round';
  function cel(path,base,shade,hi){ c.save(); path(); c.fillStyle=base; c.fill(); c.clip(); c.fillStyle=shade; c.beginPath(); c.moveTo(124,30); c.lineTo(124,124); c.lineTo(34,124); c.closePath(); c.fill(); if(hi){ c.fillStyle='rgba(255,255,255,.55)'; hi(); } c.restore(); path(); c.strokeStyle=INK; c.lineWidth=5; c.stroke(); }
  if(k==='shield'){ var sh=function(){ c.beginPath(); c.moveTo(60,10); c.quadraticCurveTo(84,22,104,22); c.quadraticCurveTo(106,78,60,110); c.quadraticCurveTo(14,78,16,22); c.quadraticCurveTo(36,22,60,10); c.closePath(); };
    cel(sh,'#3DE0FF','#1E8FC8',function(){ c.beginPath(); c.moveTo(30,30); c.quadraticCurveTo(44,28,56,21); c.lineTo(56,36); c.quadraticCurveTo(44,42,32,42); c.closePath(); c.fill(); });
    c.beginPath(); c.moveTo(60,30); c.quadraticCurveTo(76,38,88,38); c.quadraticCurveTo(88,74,60,94); c.quadraticCurveTo(32,74,32,38); c.quadraticCurveTo(44,38,60,30); c.closePath(); c.strokeStyle=INK; c.lineWidth=4; c.stroke();
    c.fillStyle='#FFE14D'; star(60,62,15); }
  else if(k==='hot'){ var hf=function(){ c.beginPath(); c.moveTo(60,116); c.quadraticCurveTo(14,100,30,58); c.quadraticCurveTo(36,76,46,76); c.quadraticCurveTo(36,40,64,6); c.quadraticCurveTo(62,40,80,52); c.quadraticCurveTo(86,40,82,28); c.quadraticCurveTo(112,72,96,96); c.quadraticCurveTo(84,114,60,116); c.closePath(); };
    cel(hf,'#FF7A1F','#E0302A',null); c.beginPath(); c.moveTo(60,110); c.quadraticCurveTo(36,98,46,74); c.quadraticCurveTo(52,86,60,84); c.quadraticCurveTo(56,62,70,48); c.quadraticCurveTo(70,70,82,80); c.quadraticCurveTo(84,104,60,110); c.closePath(); c.fillStyle='#FFE14D'; c.fill(); c.strokeStyle=INK; c.lineWidth=3.5; c.stroke(); }
  else if(k==='fill'){ var bo=function(){ c.beginPath(); c.moveTo(70,6); c.lineTo(24,66); c.lineTo(56,66); c.lineTo(44,114); c.lineTo(96,48); c.lineTo(64,48); c.closePath(); };
    cel(bo,'#3DE0FF','#1E8FC8',function(){ c.beginPath(); c.moveTo(62,18); c.lineTo(34,58); c.lineTo(42,58); c.closePath(); c.fill(); }); c.fillStyle='#FFE14D'; star(98,96,13); }
  else if(k==='time'){ c.fillStyle='#C8CCD8'; c.strokeStyle=INK; c.lineWidth=5; rr(c,51,6,18,12,3); c.fill(); c.stroke(); var wt=function(){ c.beginPath(); c.arc(60,66,44,0,6.283); };
    cel(wt,'#FFE14D','#E0A21F',function(){ c.beginPath(); c.arc(46,50,10,0,6.283); c.fill(); });
    c.beginPath(); c.arc(60,66,32,0,6.283); c.fillStyle='#FFFFFF'; c.fill(); c.strokeStyle=INK; c.lineWidth=4; c.stroke();
    c.lineWidth=5; c.beginPath(); c.moveTo(60,66); c.lineTo(60,44); c.moveTo(60,66); c.lineTo(76,72); c.stroke(); c.fillStyle=INK; c.beginPath(); c.arc(60,66,4,0,6.283); c.fill(); }
  else if(k==='tank'){ var fl=function(){ c.beginPath(); c.moveTo(60,118); c.quadraticCurveTo(30,100,44,74); c.quadraticCurveTo(48,88,56,86); c.quadraticCurveTo(46,60,66,40); c.quadraticCurveTo(64,64,78,72); c.quadraticCurveTo(84,62,82,54); c.quadraticCurveTo(100,86,60,118); c.closePath(); };
    var bt=function(){ c.beginPath(); rr(c,36,18,48,76,14); };
    cel(bt,'#3DE0FF','#1E8FC8',function(){ c.fillRect(42,28,7,52); });
    c.fillStyle='#C8CCD8'; c.strokeStyle=INK; c.lineWidth=5; rr(c,50,6,20,14,3); c.fill(); c.stroke();
    c.fillStyle='#0B0718'; c.fillRect(38,46,44,16); c.fillStyle='#FFE14D'; c.font='900 13px Inter,sans-serif'; c.textAlign='center'; c.fillText('N2O',60,59);
    c.save(); c.translate(26,8); c.scale(0.72,0.72); cel(fl,'#FF9A1F','#E0402A',function(){ c.beginPath(); c.moveTo(58,104); c.quadraticCurveTo(44,94,52,80); c.quadraticCurveTo(58,92,66,90); c.closePath(); c.fill(); }); c.restore(); }
  else { var g=function(){ c.beginPath(); c.arc(60,78,48,Math.PI,0); c.lineTo(108,86); c.lineTo(12,86); c.closePath(); };   /* top speed: the gauge with the needle pinned in the red */
    cel(g,'#2A2450','#1B1838',null);
    c.lineWidth=12; c.strokeStyle='#3A3360'; c.beginPath(); c.arc(60,78,34,Math.PI,0); c.stroke();
    c.strokeStyle='#FFE14D'; c.beginPath(); c.arc(60,78,34,Math.PI*1.35,Math.PI*1.75); c.stroke(); c.strokeStyle='#FF4B4B'; c.beginPath(); c.arc(60,78,34,Math.PI*1.75,Math.PI*2); c.stroke();
    c.strokeStyle=INK; c.lineWidth=3; c.beginPath(); c.arc(60,78,41,Math.PI,0); c.stroke(); c.beginPath(); c.arc(60,78,27,Math.PI,0); c.stroke();
    c.strokeStyle='#FFE14D'; c.lineWidth=5; c.beginPath(); c.moveTo(60,78); c.lineTo(60+Math.cos(Math.PI*1.9)*40,78+Math.sin(Math.PI*1.9)*40); c.stroke(); c.fillStyle=INK; c.beginPath(); c.arc(60,78,7,0,6.283); c.fill(); c.strokeStyle=INK; c.lineWidth=5; g(); c.stroke(); }
  function star(x,y,r){ c.beginPath(); for(var i=0;i<10;i++){ var a=i*Math.PI/5-Math.PI/2, q=i%2?r*0.45:r; c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q); } c.closePath(); c.fill(); c.strokeStyle=INK; c.lineWidth=3.5; c.stroke(); }
  return (TICO[k]='<img class="sr-ti" alt="" src="'+s.toDataURL()+'">'); }
var pick=RK.pick({ title:'Tune-up', options:function(){ return (S.offer||[]).map(function(k){ return { id:k, name:TUNE[k].name, desc:TUNE[k].desc, icon:tuneIcon(k) }; }); },
  onPick:tuneUp, done:function(){ lights(); } });
function tuneUp(id){ if(id==='shield') S.shield=1; else if(id==='time') S.left=Math.min(CFG.cap,S.left+5); else S.lv[id]=(S.lv[id]||0)+1; S.offer=null; }

var end=RK.end({ name:NAME, logo:LOGO, gameId:'shift_racer', onAgain:function(){ S=fresh(S.name); save(); toTitle(); } });
/* the restart box: Y is ignored for 1 s after Shift+R, a held key never counts, and Y has to be pressed twice (the button says so), so mashing cannot erase a run */
var askAt=0, askArm=0; function askLabel(t){ var b=$('sr-askyes'); if(b) b.textContent=t; }
window.addEventListener('keydown',function(e){ var box=$('sr-confirm'); if(!box) return;
  if(e.shiftKey&&/^r$/i.test(e.key)&&box.hidden){ askAt=Date.now(); askArm=0; askLabel('Yes, new game (Y, twice)'); return; }
  if(/^y$/i.test(e.key)&&!box.hidden){ var now=Date.now();
    if(e.repeat||now-askAt<1000){ e.stopImmediatePropagation(); e.preventDefault(); return; }
    if(!askArm||now-askArm>3000||now-askArm<250){ if(!askArm||now-askArm>3000){ askArm=now; askLabel('Press again to erase this run'); } e.stopImmediatePropagation(); e.preventDefault(); } } },true);
RK.ask({ when:function(){ return S&&S.started&&!S.over; }, onYes:function(){ S=fresh(S.name); save(); toTitle(); } });
/* v35 (play-test: the two-press rule only held for the Y key): a click or tap on Yes also needs two presses, with the same wording, so every way in works the same */
document.addEventListener('click',function(e){ var y=e.target&&e.target.closest?e.target.closest('#sr-askyes'):null; if(!y) return; var now=Date.now();
  if(now-askAt<1000||!askArm||now-askArm>3000){ e.stopImmediatePropagation(); e.preventDefault(); if(now-askAt>=1000){ askArm=now; askLabel('Press again to erase this run'); } } },true);
(function(){ var y=$('sr-askyes'), n=$('sr-askno'); if(y&&n){ y.className='rk-again'; n.className='rk-go'; y.textContent='Yes, new game (Y, twice)'; y.setAttribute('data-own-confirm','1');   /* v36: kit.js steps aside, so Y is two presses, not three */ } })();
RK.pause({ when:function(){ return S&&S.started&&!S.over; }, controls:CONTROLS, stats:function(){ return [['Score',S.score],['Stretch',(S.n+1)+' of '+CFG.plan.length],['Best streak',S.best]]; }, onPause:function(){ last=0; engine(false); } });
RK.idle({ after:6, text:'Left and Right to dodge!', when:function(){ return S&&S.started&&!S.over&&S.phase==='drive'; } });

function begin(){ traffic=[]; stars=[]; parts=[]; marks=[]; car={x:laneX(1),v:0,vx:0}; inv=0; multV=1; zoom=1; slow=0; bestAtStart=RK.best.get(); RK.fx.clear(); }
function toTitle(){ hud.show(false); card.close(); pick.close(); RK.fx.clear(); engine(false); garage.draw(); title.show(); }
function play(fromStart){ title.hide(); end.hide(); hud.show(true); last=0;
  if(!fromStart){ begin(); buildRoad(); car.x=laneX(S.r.lane); if(S.phase==='drive'){ S.r.gear=1; S.r.rpm=0; S.r.nitro=0; nextTD=S.r.pd+500; nextSD=S.r.pd+400; }   /* a reload: same spot, from a stop */
    else if(S.phase==='flag'){ newStretch(S.r.n+1); buildRoad(); save(); }
    else if(S.phase==='pit'){ if(!card.resume()&&!pick.resume()) S.pitT=0.2; } } }
var MEDAL=[[3,'Bronze'],[6,'Silver'],[8,'Gold']];
function medalAt(f,won){ return won?'Gold':f>=6?'Silver':f>=3?'Bronze':''; }
function medalNext(f){ return f<3?'Bronze medal in '+(3-f)+' more flag'+(3-f===1?'':'s'):f<6?'Silver medal in '+(6-f)+' more flag'+(6-f===1?'':'s'):'Gold medal at the state line'; }
/* v35 (ChatGPT play-test 2026-12-13): a gold run's end screen (medal, 6 stats, topics, score code, skill bonus) was taller than a
   1366x620 Chromebook screen, so Play Again sat below the bottom edge. The panel now shrinks to fit, like the question card. */
/* v36 (retest): a leaderboard line that loads late made the panel taller again, so the panel refits whenever its contents change */
var srFitT=0; if(window.MutationObserver) new MutationObserver(function(){ if(end.el.hidden) return; clearTimeout(srFitT); srFitT=setTimeout(srFitEnd,30); }).observe(end.el,{childList:true,subtree:true,characterData:true});
function srFitEnd(){ var w=end.el.querySelector('.rk-box'); if(!w) return; w.style.zoom=''; var H=end.el.clientHeight||1080, h=w.offsetHeight; if(h>H-64) w.style.zoom=((H-64)/h).toFixed(3); }
function endRun(won){ if(S.over) return; var tst=document.getElementById('sr-toast'); if(tst) tst.hidden=true;   /* no leftover 'Music off' toast over the end screen */
  S.over=true; S.won=!!won; S.card=null; S.pick=null; S.phase='over'; save(); if(SIM) return; hud.show(false); card.close(); pick.close(); RK.fx.clear(); engine(false);
  var topWas=0; try{ topWas=+localStorage.getItem(CARKEY+'_top')||0; }catch(e){} topWas=Math.max(topWas,RK.best.get());
  var was=RK.best.keep(S.score), np=CFG.plan.length, got=CARS.filter(function(k){ return k.need>topWas&&k.need<=S.score; }), nxt=CARS.filter(function(k){ return k.need>Math.max(topWas,S.score); })[0];
  var medal=won?'g':medalAt(S.flags,0)==='Silver'?'s':medalAt(S.flags,0)==='Bronze'?'b':'';
  end.show({ score:S.score, headline:won?'Gold medal! You crossed the state line.':medalAt(S.flags,0)?medalAt(S.flags,0)+' medal! '+S.flags+' flags, out of time on stretch '+(S.n+1)+'.':'Out of time on stretch '+(S.n+1)+' of '+np+'. '+medalNext(S.flags)+'.', goal:RK.goal({ score:S.score, was:was, streak:S.best }),
    stats:[ ['Right answers',S.correct+' of '+S.answered], ['Flags',S.flags+' of '+np], ['Gears locked',(S.jams||0)?(S.jams+(S.jams===1?' stretch':' stretches')):'Never'], ['Crashes',String(S.crashes)] ].concat(S.cleanPts?[['Clean bonus','+'+S.cleanPts.toLocaleString('en-US')]]:[]).concat(S.chases?[['Chases escaped',(S.escapes||0)+' of '+S.chases]]:[]).concat(got.length?[['New car!',got[got.length-1].nm]]:nxt?[['Next car: '+(nxt.need/1000)+'K',nxt.nm]]:[]), topics:S.topics, code:'' });   /* at go-live: pass gameId to RK.end and drop code:'' */
  (function(){ var m=document.getElementById('sr-endmedal'); if(m&&medal&&window.SREXTRA&&SREXTRA['medal_'+medal]){ var im=document.createElement('img'); im.src=SREXTRA['medal_'+medal]; im.alt=''; im.className='sr-medalpic'; m.insertBefore(im,m.firstChild); im.onload=srFitEnd; } })();
  srFitEnd(); setTimeout(srFitEnd,60); setTimeout(srFitEnd,500);
  if(won) KIT.confetti(960,300,90,2.6); else if(S.flags>=3) KIT.confetti(960,300,S.flags>=6?60:36,2.2);
  }

/* ---------------- the car ---------------- */
function laneX(i){ return RX+LW*i+LW/2; }
function lvl(k){ return (S&&S.lv&&S.lv[k])||0; }
function topK(){ return (myCar.top||1)*(1+0.08*lvl('top')); }
function nitK(){ return CFG.nitM+(myCar.nit||0)+0.25*CFG.nitM*lvl('hot'); }
function nitLen(){ return CFG.nitT[0]+(myCar.nl||0)+1.5*lvl('tank'); }
function fillK(){ return CFG.fillAll*(myCar.fill||1)*(1+0.4*lvl('fill')); }
function hiG(g){ return CFG.V*CFG.GR[g-1]*topK(); }
function loG(g){ return g<=1?0:hiG(g-1)*CFG.LO; }
function baseV(){ var r=S.r; return loG(r.gear)+(hiG(r.gear)-loG(r.gear))*Math.max(0,r.rpm); }
function setV(v){ var r=S.r, lo=loG(r.gear), hi=hiG(r.gear); r.rpm=Math.max(0,Math.min(1,(v-lo)/(hi-lo))); }
function pz(){ return CFG.PZ[0]; }
function mult(){ return RK.mult(S.streak); }
function add(base){ var p=Math.round(base*mult()); S.score+=p; return p; }
function sx(x){ return VIEW==='chase'?480+(x-480-camX)*FOC/CB:480+(x-480)*zoom; }
function sy(d){ return VIEW==='chase'?HZ+HC*FOC/CB-150:PY-(d-S.r.pd)*zoom; }   /* chase view: score pops sit just above your car, where your eyes are */
/* star pickups (feel check v28 #1): stars picked up less than a second apart add into ONE running "+N" that re-pops as it grows,
   instead of a pile of separate numbers. Word pops (Near miss, Nitro!...) still get their own line. */
var SP={sum:0,t:-9,gold:0,el:null};
/* v37 (retest #3): quick perfect shifts add into ONE pop ('Perfect shift ×3 +450') instead of a stack */
var MP={}; function mergePop(key,label,pts,kind){ if(SIM) return; var m=MP[key]||(MP[key]={t:-9,n:0,sum:0,el:null}), fx=$('sr-fx');
  if(gt-m.t<1.2&&m.el&&m.el.parentNode){ m.n++; m.sum+=pts; if(m.el.getAnimations) m.el.getAnimations().forEach(function(a){ a.cancel(); }); m.el.parentNode.removeChild(m.el); popN=Math.max(0,popN-1); } else { m.n=1; m.sum=pts; }
  m.t=gt; var n0=fx?fx.childElementCount:0; pop(car.x,S.r.pd+70,label+(m.n>1?' ×'+m.n:'')+' +'+m.sum.toLocaleString('en-US'),kind); m.el=fx&&fx.childElementCount>n0?fx.lastChild:null; }
function starPop(x,d,pts,gold){ if(SIM) return; var fx=document.getElementById('sr-fx'), old=SP.el;
  if(gt-SP.t<0.9&&old&&old.parentNode){ SP.sum+=pts; SP.gold=SP.gold||gold; if(old.getAnimations) old.getAnimations().forEach(function(a){ a.cancel(); }); if(old.parentNode) old.parentNode.removeChild(old); }
  else { SP.sum=pts; SP.gold=gold; popN=gt-popT<1.1?popN+1:0; popT=gt; SP.y=Math.max(140,sy(d)*2-(popN%3)*64); }   /* a new total takes its own line like any pop */
  SP.t=gt; var n0=fx?fx.childElementCount:0; RK.fx.pop(VIEW==='chase'?Math.max(220,Math.min(1700,sx(car.x)*2+(sx(car.x)>480?-430:430))):sx(x)*2,VIEW==='chase'?Math.max(220,sy(d)*2+40):SP.y,'+'+SP.sum.toLocaleString('en-US'),SP.gold?'gold':'good'); SP.el=fx&&fx.childElementCount>n0?fx.lastChild:null; }
function pop(x,d,txt,kind){ if(SIM) return; popN=gt-popT<1.1?popN+1:0; popT=gt; var bn=$('sr-banner'), lo=bn&&!bn.hidden?400:140;   /* v35 priority: a banner owns the top of the screen, the Space prompt the spot over the car; pops sit between */
  /* v36 (retest: pops still landed on the Space prompt): in the chase view the spot over the car belongs to the Space prompt; pops go left and right of it, alternating */
  if(VIEW==='chase'){ var side=popN%2?1:-1, cx0=sx(car.x)*2, px=Math.max(220,Math.min(1700,cx0+side*430)); RK.fx.pop(px,Math.max(Math.max(lo,220),sy(d)*2-60-(popN>>1)%2*70),txt,kind); return; }
  RK.fx.pop(sx(x)*2,Math.max(lo,sy(d)*2-(gt-spOn<0.1?70:0)-(popN%3)*64),txt,kind); }
var spOn=-9;   /* pops that land together stack upward instead of overlapping */
function rnd(seed){ var s=seed>>>0; return function(){ s=(s+0x6D2B79F5)>>>0; var t=Math.imul(s^(s>>>15),1|s); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }

/* ---------------- a stretch: rolled fresh each run (scenery, hazard, goal), except 1, 7 and 8 ---------------- */
function newStretch(n){ var P=CFG.plan[n], R=rnd(S.seed+n*7919), scen=P.scen, haz=[], goal=P.goal;
  if(!scen){ var used=S.scens||(S.scens=['forest']), pool=ROLL.filter(function(k){ return used.indexOf(k)<0; }); if(!pool.length) pool=ROLL.filter(function(k){ return k!==S.lastScen; }); scen=pool[Math.floor(R()*pool.length)]; }
  if(P.haz){ var hz=['ice','sand','oil','night']; haz.push(scen==='city'&&R()<0.5?'night':scen==='snow'?'ice':scen==='desert'||scen==='coast'?'sand':hz[Math.floor(R()*3)]); }
  if(P.cop) haz.push('oil');
  if(n===5&&P.haz&&CFG.plan.length===8) haz=['onc'];
  if(!goal){ var gtry=0; do{ goal=GOALROLL[Math.floor(R()*GOALROLL.length)]; }while(S.r&&goal===S.r.goal&&++gtry<8); }   /* never the same goal two stretches in a row */
  S.lastScen=scen; S.n=n; if(S.scens&&S.scens.indexOf(scen)<0) S.scens.push(scen);
  S.r={ n:n, L:P.len, pd:0, lane:S.r?S.r.lane:1, gear:1, rpm:0, nitro:0, cc:0, ccT:0, scen:scen, haz:haz, goal:goal, gs:{air:0,perfect:0,close:0,stars:0,combo:0,top:0,nitro:0,crashes:0}, gdone:false, maxGear:3, jam:0, bog:0, stall:0 };
  S.cop=P.cop?{gap:CFG.copStart,x:laneX(S.r.lane),warn:0,wait:CFG.copWait}:null; S.phase='pit'; S.pitT=n?(SIM?1.0:2.1):0.4;
  buildRoad(); }
/* hazards and roadworks come from the stretch's seed, so a reload shows the same road */
function buildRoad(){ var r=S.r, P=CFG.plan[r.n], R=rnd(S.seed+r.n*104729+7), d; patches=[]; works=[]; traffic=[]; stars=[]; nextTD=r.pd+500; nextSD=r.pd+400; lastLane=-1;
  r.onc=r.haz.indexOf('onc')>=0?1:0; nextOD=r.pd+900;
  if(P.cop) CFG.rb.forEach(function(f){ var d0=Math.round(r.L*f), gap=Math.floor(R()*NL), l; for(l=0;l<NL;l++) if(l!==gap) works.push({lane:l,d0:d0,d1:d0+56,rb:1,gap:gap}); });
  if(P.works) for(d=1500;d<r.L-1200;d+=2300+R()*900){ works.push({lane:R()<0.5?0:NL-1,d0:d,d1:d+650+R()*250}); }
  r.haz.forEach(function(h){ if(h==='night') return; var step=h==='oil'?900:1500;
    for(d=1100+R()*500;d<r.L-700;d+=step+R()*700){ var l=Math.floor(R()*(h==='oil'?NL:NL-1));
      if(works.some(function(w){ return d>w.d0-500&&d<w.d1+300; })) continue;
      patches.push(h==='oil'?{type:'oil',l0:l,l1:l,d:d,len:46,hit:0}:{type:h,l0:l,l1:l+1,d:d,len:h==='ice'?250:230,hit:0}); } });
  /* v23: ramps from the very first stretch (the first one comes early, with gold stars behind it), trucks to draft from stretch 2, boost pads from stretch 2 */
  for(d=(r.n?1700:1350)+R()*(r.n?900:250);d<r.L-900;d+=2600+R()*1800){ var rl=Math.floor(R()*NL); if(r.onc&&rl===0) rl=1; if(works.some(function(w){ return w.lane===rl&&d>w.d0-420&&d<w.d1+260; })||patches.some(function(q){ return Math.abs(q.d-d)<420&&rl>=q.l0&&rl<=q.l1; })) continue; patches.push({type:'ramp',l0:rl,l1:rl,d:d,len:70,hit:0}); if(r.n===0) for(var rs=0;rs<3;rs++) stars.push({d:d+150+rs*85,x:laneX(rl),gold:1,got:0}); }
  if(r.n>=1) for(d=3100+R()*1500;d<r.L-900;d+=4200+R()*2600){ var pl=Math.floor(R()*NL); if(r.onc&&pl===0) pl=1; if(works.some(function(w){ return w.lane===pl&&d>w.d0-420&&d<w.d1+260; })||patches.some(function(q){ return Math.abs(q.d-d)<420&&pl>=q.l0&&pl<=q.l1; })) continue; patches.push({type:'pad',l0:pl,l1:pl,d:d,len:60,hit:0}); }
  if(P.breather) for(d=900;d<r.L-500;d+=95) stars.push({d:d,x:laneX(1+Math.round(Math.sin(d/700)*0.9+0.5)),gold:1,got:0});
  if(P.pick) patches.push({type:'shield',l0:2,l1:2,d:r.L*0.45,len:40,hit:0});
  jams=[]; if(P.jam) CFG.jamAt.forEach(function(f){ var jd=Math.round(r.L*f), ja=Math.floor(R()*3); patches=patches.filter(function(q){ return Math.abs(q.d-jd)>700; }); patches.push({type:'ramp',l0:ja,l1:ja,d:jd,len:70,hit:0,jam:1}); patches.push({type:'ramp',l0:ja+1,l1:ja+1,d:jd,len:70,hit:0,jam:1}); jams.push({d:jd,a:ja,sp:0,said:0}); });
  STRIPK=''; }
function escK(){ return Math.max(0.4,Math.pow(0.8,S.escapes||0)); }   /* escape pay shrinks each time (v35); the Police! banner uses the same number (v36) */
function bonusTime(n){ return Math.round(CFG.plan[n].len/(CFG.plan[n].pace||CFG.pace)); }
function goalProg(){ var r=S.r, g=GOALS[r.goal]; return g.end?0:Math.min(g.n,Math.floor(r.gs[g.k])); }
function goalHit(){ var r=S.r; if(r.gdone) return; r.gdone=true; S.goals++; var p=add(CFG.goal); if(!SIM){ RK.fx.banner('Goal! +'+p.toLocaleString('en-US'),GOALS[r.goal].t,{kind:'good',ms:1300}); SND.gold(); } }

/* green light: one press of Space. On the green = a flying start. Too early = a slow start. No press = an ordinary start. The clock waits. */
function lights(){ S.phase='lights'; S.lt=0; S.lg=1.5+Math.random()*0.8; S.lp=0; save();
  if(!SIM&&!S.r.jam) RK.fx.banner('All 5 gears!',mult()>1?'full nitro, and your answer streak pays ×'+mult()+' points':'full nitro: hit Space in 5th',{kind:'good',ms:1700});
  if(!SIM&&S.r.jam) RK.fx.banner('Gear jammed!',(S.r.maxGear===3?'next pit: 1 right = 4th, 2 right = 5th':'5th is locked: 2 right at the next pit'),{kind:'bad',ms:1900}); }
function go(kind){ var r=S.r; S.phase='drive'; J.goT=gt; r.gear=1; r.rpm=0; limT=0;
  if(kind==='perfect'){ r.gear=2; setV(hiG(1)*0.95); S.boost=Math.min(100,S.boost+fillK()*15); var p=add(CFG.perfect); pop(car.x,r.pd+70,'Flying start! +'+p,'good'); SND.perfect(); }
  else if(kind==='early'){ r.bog=1.2; if(gt-(J.teT||-9)>1.2) pop(car.x,r.pd+70,'Too early!','bad'); J.teT=gt; SND.bog(); }
  else SND.light(true);
  r.pfN=Math.max(1,Math.min(3,r.maxGear-r.gear));
  if(S.launch){ S.launch=0; r.nitro=nitLen(); r.nitT=r.nitro; r.gs.nitro++; S.nitros++; J.punch=gt; pop(car.x,r.pd+110,'Launch nitro!','gold'); if(!SIM){ SND.nitro(); RK.fx.shake(0.3); } }
  if(S.cop&&!SIM){ RK.fx.banner('The Getaway!','stay ahead of the police to the state line',{kind:'bad',ms:2200}); SND.siren(); }
  if(CFG.plan[r.n].breather){ S.boost=100; if(!SIM) RK.fx.banner('Open highway','free nitro and a line of gold stars',{kind:'good',ms:2000}); }
  else if(r.haz.length&&!S.cop&&!SIM) RK.fx.banner(HAZ[r.haz[0]]+'!',r.haz[0]==='ice'?'you slide one lane too far':r.haz[0]==='sand'?'sand slows you down':r.haz[0]==='oil'?'oil spins you sideways':r.haz[0]==='onc'?'the left lane comes at you: near-misses there pay double':'watch your headlights',{kind:'bad',ms:2400});
  else if(works.length&&!works[0].rb&&!SIM) RK.fx.banner('Roadworks!','a lane is closed ahead',{kind:'bad',ms:2000});
  else if(r.n===1&&!SIM) RK.fx.banner('The heat is on!','near misses, nitro and jumps fill Heat. Full Heat brings the police',{kind:'bad',ms:2600});
  else if(CFG.plan[r.n].trucks&&!S.cop&&!SIM) RK.fx.banner('Rush hour!','tuck in behind a truck to fill your nitro',{kind:'bad',ms:2400}); }
function pressShift(){ if(!S||!S.started||S.over) return; var r=S.r;
  if(S.phase==='lights'){ if(S.lp) return; S.lp=1; if(S.lt<S.lg) go('early'); else go(S.lt-S.lg<=0.4?'perfect':'ok'); return; }
  if(S.phase!=='drive') return;
  if(r.gear>=r.maxGear){ if(S.boost>=100&&r.nitro<=0){ fireNitro(); return; }
    if(r.maxGear<5){ pop(car.x,r.pd+70,'Gear locked','bad'); SND.lock(); } return; }
  var rpm=r.rpm, v=baseV(); r.gear++; setV(v); limT=0; if(r.gear>=r.maxGear) r.gs.top=1; J.squat=gt;
  if(rpm>=pz()&&rpm<=CFG.PZEND){ r.rpm=Math.min(1,r.rpm+0.14); r.gs.perfect++; S.perfects++; var p=add(CFG.perfect);
    if(S.boost>=100&&r.nitro<=0){ fireNitro(); } else { S.boost=Math.min(100,S.boost+fillK()*20); mergePop('ps','Perfect shift',p,'good'); SND.perfect(); } if(!SIM){ J.punch=gt; puff(car.x-16,'#FFB23D',4); puff(car.x+16,'#FFB23D',4); } }
  else if(rpm>CFG.PZEND){ pop(car.x,r.pd+70,'Late shift',''); SND.shift(); }
  else if(rpm>=0.45){ SND.shift(); }
  else { r.bog=0.6; if(gt-(J.teT||-9)>1.2) pop(car.x,r.pd+70,'Too early','bad'); J.teT=gt; SND.bog(); } }   /* v39: mashing Space shows one 'Too early', not a stack */
function autoShift(){ var r=S.r, v=baseV(); r.gear++; setV(v); limT=0; if(r.gear>=r.maxGear) r.gs.top=1; J.squat=gt; if(!SIM) SND.shift(); }
function puff(x,c,n){ for(var i=0;i<n&&parts.length<90;i++) parts.push({x:x+(Math.random()-0.5)*10,d:S.r.pd-34,vx:(Math.random()-0.5)*90,vd:-80-Math.random()*160,t:0.3+Math.random()*0.2,c:c}); }
function heatAdd(n){ var r=S.r; if(r.n<1||CFG.plan[r.n].cop||S.cop||S.phase!=='drive') return; S.heat=Math.min(100,(S.heat||0)+n); if(S.heat>=100&&r.pd>600&&r.pd<r.L-3200) startChase(); }
function startChase(){ var r=S.r, lv=Math.min(3,(S.heatLv||0)+1), H=CFG.heat, k, l, d0, gap; S.heat=0; S.chases=(S.chases||0)+1; S.cop={gap:H.start,x:car.x,warn:gt,wait:1.2,heat:lv,away:0};
  for(k=0;k<lv-1;k++){ d0=Math.round(r.pd+1900+k*1500); if(d0>r.L-700||works.some(function(w){ return Math.abs(w.d0-d0)<700||(d0>w.d0&&d0<w.d1+300); })) continue; gap=Math.floor(Math.random()*NL); for(l=0;l<NL;l++) if(l!==gap) works.push({lane:l,d0:d0,d1:d0+56,rb:1,gap:gap}); }
  if(!SIM){ RK.fx.banner(S.saidHeat?'Police!':'Heat full: police!','outrun them for +'+Math.round(Math.round(H.pay*lv*escK())*mult()).toLocaleString('en-US'),{kind:'bad',ms:1700}); SND.siren(); S.saidHeat=1; } }
function fireNitro(){ var r=S.r; J.punch=gt; S.boost=0; heatAdd(CFG.heat.nitro); r.nitro=nitLen(); r.nitT=r.nitro; r.gs.nitro++; S.nitros++; pop(car.x,r.pd+80,'Nitro!','gold'); if(!SIM){ SND.nitro(); RK.fx.shake(0.25); } }
function steer(dir){ if(!S||S.phase!=='drive'||gt<lockT) return; var r=S.r, to=r.lane+dir; if(to<0||to>=NL) return; var on=onPatch('ice');
  if(on&&to+dir>=0&&to+dir<NL){ to+=dir; pop(car.x,r.pd+70,'Ice!','bad'); }
  r.lane=to; if(!SIM&&car.v>CFG.V*0.5){ puff(car.x-20,'#C9C4E0',2); puff(car.x+20,'#C9C4E0',2); } }
function onPatch(type){ var r=S.r; for(var i=0;i<patches.length;i++){ var p=patches[i]; if(p.type===type&&r.pd>p.d-10&&r.pd<p.d+p.len&&car.x>RX+LW*p.l0+8&&car.x<RX+LW*(p.l1+1)-8) return p; } return null; }

/* ---------------- traffic: every car has its own speed and follows what is ahead; never more than 2 of the 4 lanes taken near one spot ---------------- */
function laneShut(l,d,pad){ for(var i=0;i<works.length;i++){ var w=works[i]; if(w.lane===l&&d>w.d0-pad&&d<w.d1+pad) return true; } return false; }
function usedLanes(d,w){ var u=[0,0,0,0], i; traffic.forEach(function(o){ if(!o.out&&Math.abs(o.d-d)<w+o.len/2) u[o.lane]=1; }); for(i=0;i<NL;i++) if(laneShut(i,d,w)) u[i]=1;
  patches.forEach(function(p){ if((p.type==='sand'||p.type==='oil')&&Math.abs(p.d+p.len/2-d)<w) for(i=p.l0;i<=p.l1;i++) u[i]=1; }); return u; }
function rbNear(d,a,b){ for(var i=0;i<works.length;i++){ var w=works[i]; if(w.rb&&d>w.d0-a&&d<w.d0+b) return w; } return null; }
function addCar(d,ln,truck,on,force){ var u=usedLanes(d,230); if(!force){ if(u[ln]) return false; u[ln]=1; if(!on&&(u[0]+u[1]+u[2]+u[3]>2||rbNear(d,650,200))) return false; }
  var cols=['#7C86A8','#B9C1DA','#5E6FA0','#A88FA0','#5B8C8C','#9C7FB0'];
  traffic.push({d:d,lane:ln,x:laneX(ln),col:cols[ri(0,5)],truck:truck?1:0,len:truck?128:CARL,v0:on?-CFG.TV*1.1:CFG.TV*(truck?0.62:0.8+Math.random()*0.35),v:on?-CFG.TV*1.1:CFG.TV,on:on?1:0,pk:ri(0,2519),pc:ri(0,7),out:0,rot:0,pass:0,hit:0,th:0}); return true; }
function spawnAhead(){ var r=S.r, P=CFG.plan[r.n];
  jams.forEach(function(j){ if(!j.sp&&j.d<r.pd+780&&j.d+300>r.pd){ j.sp=1; for(var jr=0;jr<2;jr++) for(var jl=0;jl<NL;jl++){ if(addCar(j.d+170+jr*105+((jl*37)%30),jl,0,0,1)){ var jc=traffic[traffic.length-1]; jc.v0=0; jc.v=0; jc.jam=1; } } for(var js=0;js<3;js++) stars.push({d:j.d+130+js*85,x:laneX(j.a+(js%2)),gold:1,got:0}); } });
  while(nextTD<r.pd+980*SPD){ if(nextTD<r.L-140&&!jamNear(nextTD,1000,520)){ var ln; if(Math.random()<CFG.own&&nextTD>r.pd+600&&!(r.onc&&r.lane===0)) ln=r.lane; else do{ ln=ri(r.onc?1:0,NL-1); }while(ln===lastLane); lastLane=ln;
      addCar(nextTD,ln,P.trucks&&Math.random()<0.2); if(r.n>=1&&Math.random()<0.3) addCar(nextTD+ri(-40,40),r.onc?(ln===1?3:1):(ln+2)%NL,0); }
    nextTD+=ri(P.gap*0.62|0,P.gap*1.2|0); }
  if(r.onc) while(nextOD<r.pd+1600){ if(nextOD<r.L-200&&nextOD>r.pd+900) addCar(nextOD,0,0,1); nextOD+=ri(420,760); }
  if(!P.breather) while(nextSD<r.pd+980*SPD){ if(nextSD<r.L-100){ var sl=ri(0,NL-1), ok=!laneShut(sl,nextSD,60); traffic.forEach(function(o){ if(o.lane===sl&&Math.abs(o.d-nextSD)<130) ok=false; });
      if(ok) stars.push({d:nextSD,x:laneX(sl),gold:Math.random()<(r.onc&&sl===0?0.5:0.12)?1:0,got:0}); }
    nextSD+=ri(230,430); } }
function blockerV(o){ var best=null, bd=1e9; traffic.forEach(function(q){ if(q!==o&&!q.out&&!q.on&&q.lane===o.lane&&q.d>o.d&&q.d-o.d<160&&q.d-o.d<bd){ bd=q.d-o.d; best=q; } }); return best; }
/* traffic takes the ramps too: a car whose nose crosses a ramp in its lane gets the same hop as the player */
function npcRamp(o,d0,dt){ if(o.air>0){ o.air-=dt; if(o.air<0) o.air=0; } if(o.jam||o.v<40) return; var i, p, m, f0=d0+(o.on?-o.len/2:o.len/2), f1=o.d+(o.on?-o.len/2:o.len/2);
  for(i=0;i<patches.length;i++){ p=patches[i]; if(p.type!=='ramp'||o.lane<p.l0||o.lane>p.l1) continue; m=p.d+p.len*0.5; if((f0-m)*(f1-m)<=0&&f0!==f1){ o.air=CFG.air; return; } } }
function crash(o,side){ var r=S.r; if(o){ o.hit=1; o.out=(o.x>=car.x?1:-1)*330; }
  if(S.shield){ S.shield=0; inv=gt+0.6; pop(car.x,r.pd+70,'Shield!','gold'); if(!SIM) SND.star(); return; }
  r.nitro=0; multV=1; car.vx=0; r.crK=gt-(r.crT||-99)<6?Math.min(4,(r.crK||0)+1):0; r.crT=gt;   /* v38 (retest #4: 68 crashes still won gold): crashes within 6 s of the last one hit harder (less speed kept, longer spin-out); one crash stays forgiving */
  var v=baseV()*CFG.crashKeep/(1+r.crK); while(r.gear>1&&v<loG(r.gear)) r.gear--; setV(v); r.srpm=r.rpm; car.v=v; r.bog=CFG.crashBog; r.stall=CFG.stall*(1+0.5*r.crK); r.cc=0; r.ccT=0; S.crashes++; r.gs.crashes++; if(r.gs.crashes===1&&!SIM) pop(car.x,r.pd+130,'Clean streak lost','bad'); if(S.boost>0&&!SIM) pop(car.x,r.pd+110,'Nitro lost','bad'); S.boost=0; heatAdd(CFG.heat.crash); inv=gt+CFG.inv+r.stall; saveT=9;   /* saves on the next frame, so a refresh cannot undo a crash */
  if(side!=null) r.lane=side;
  if(!SIM){ RK.fx.shake(0.5); RK.fx.stop(70); SND.crash(); pop(car.x,r.pd+70,'Crash!','bad'); puff(car.x-20,'#8A86A8',6); puff(car.x+20,'#8A86A8',6); for(var i=0;i<12;i++) parts.push({x:car.x,d:r.pd+30,vx:(Math.random()-0.5)*300,vd:60+Math.random()*200,t:0.5,c:i%3?'#FFB23D':'#FFF4C2'}); } }
/* v32: on nitro (or in the Monster Truck) you plough through traffic: the car goes flying and you keep going */
function smash(o){ var r=S.r; o.hit=1; o.pass=1; o.out=(o.x>=car.x?1:-1)*(520+Math.random()*260); o.rot=0; o.oy=0; o.vy=420+Math.random()*180; S.smashes=(S.smashes||0)+1; r.gs.smash=(r.gs.smash||0)+1;
  if(r.nitro<=0) setV(baseV()*0.75); else r.nitro=Math.max(0.05,r.nitro-CFG.smashCost);   /* a smash burns some nitro (the Monster Truck loses some speed instead: 0.88 -> 0.75 in v35), and the police notice */
  /* v35 (ChatGPT play-test 2026-12-13): tapping Space and driving straight through everything out-scored careful driving by about 25%, worst with the
     Monster Truck. Smashes in a row now pay less (each one within 2.5 s of the last: x0.7, floor 20%), and a truck smash with no nitro pays 15% and slows it to 75%. */
  r.smK=gt-(r.smT||-99)<2.5?(r.smK||0)+1:0; r.smT=gt;
  var p=add(Math.round(CFG.smash*Math.max(0.2,Math.pow(0.7,r.smK))*(r.nitro>0?1:0.15))); pop(car.x,r.pd+90,'Smash! +'+p,'gold'); heatAdd(CFG.smashHeat*Math.max(0.3,Math.pow(0.7,r.smK))); J.punch=gt;
  if(!SIM){ RK.fx.shake(0.32); RK.fx.stop(45); SND.land(); SND.close(); for(var i=0;i<14;i++) parts.push({x:o.x,d:o.d-o.len/2,vx:(Math.random()-0.5)*420,vd:80+Math.random()*260,t:0.6,c:i%3?'#FFB23D':o.col||'#FFF4C2'}); } }
function closeCall(o){ var r=S.r; r.cc=r.ccT>0?r.cc+1:1; r.ccT=3.4; r.gs.combo=Math.max(r.gs.combo,r.cc); S.bestCombo=Math.max(S.bestCombo,r.cc); var fk=(r.nitro>0?CFG.fastN:CFG.fast[r.gear])*(o.on?CFG.oncK:1), p=add(CFG.close*Math.min(r.cc,5)*fk); r.gs.close++; S.closes++; heatAdd(CFG.heat.close); S.boost=Math.min(100,S.boost+fillK()*CFG.closeN);
  pop((o.x+car.x)/2,r.pd+60,(o.on?'Head-on +':'Near miss +')+p,r.cc>=3||fk>1?'gold':'good');
  J.whoosh=gt; J.whooshX=o.x;
  if(!SIM){ SND.close(r.cc); for(var i=0;i<6;i++) parts.push({x:(o.x+car.x)/2,d:r.pd+10,vx:(Math.random()-0.5)*160,vd:-40-Math.random()*160,t:0.35,c:'#FFF4C2'}); if(r.cc===10&&!REDUCE){ slow=1.0; RK.fx.banner('×10 combo!','',{kind:'good',ms:1000}); } } }

function step(dt){ if(!S||!S.started||S.over) return; if(!SIM&&(RK.busy()||RK.fx.frozen())) return;
  gt+=dt; var r=S.r;
  if(S.phase==='pit'){ S.pitT-=dt; car.v*=Math.max(0,1-dt*4); r.pd+=0; if(S.pitT<=0&&!SIM){ save(); card.open(r.n===0?'grid':'pit'); } return; }
  if(S.phase==='flag'){ S.pitT-=dt; r.pd+=car.v*dt; car.v*=Math.max(0,1-dt*0.8); car.x+=(laneX(r.lane)-car.x)*Math.min(1,dt*8); if(S.pitT<=0){ newStretch(r.n+1); J.open=gt; save(); } return; }
  if(S.phase==='lights'){ var was=S.lt; S.lt+=dt; if(!SIM){ if(was<0.5&&S.lt>=0.5) SND.light(false); if(was<1.0&&S.lt>=1.0) SND.light(false); } if(S.lt>=S.lg+0.9) go('ok'); return; }
  if(S.phase==='win'){ S.pitT-=dt; r.pd+=car.v*dt*0.4; if(S.pitT<=0) endRun(true); return; }
  if(S.phase!=='drive') return;
  S.left-=dt; S.pt+=dt; if(slow>0){ slow-=dt; dt*=0.45; }
  /* the engine: rpm sweeps up through each gear and speed follows it. Left on the limiter for a second, it shifts late by itself. */
  if(r.stall>0){ r.stall-=dt; r.rpm=r.srpm||0; }   /* v35: the spin-out holds the speed you kept (was: rpm 0, about 1 mph, play-test 'too punishing') */   /* a crash spins the car out: a second with no drive */
  var rate=1/CFG.GT[r.gear-1]*(r.bog>0?0.45:1)*(r.nitro>0?1.5:1); r.rpm=Math.min(1,r.rpm+rate*dt); r.bog=Math.max(0,r.bog-dt);
  if(r.rpm>=0.999){ limT+=dt; if(limT>1.0&&r.gear<r.maxGear) autoShift(); } else limT=0;
  if(r.air>0){ r.air-=dt; if(r.air<=0){ r.air=0; J.squat=gt; if(!SIM){ RK.fx.shake(0.22); SND.land(); puff(car.x-18,'#C9C4E0',5); puff(car.x+18,'#C9C4E0',5); } } }
  r.nitro=Math.max(0,r.nitro-dt); r.ccT=Math.max(0,r.ccT-dt); if(r.ccT===0) r.cc=0;
  wantM=r.nitro>0?nitK():1; multV+=(wantM-multV)*Math.min(1,dt*(wantM>multV?6:3));
  sandK+=((onPatch('sand')?0.6:1)-sandK)*Math.min(1,dt*6);
  brakeK+=((brakeOn&&!SIM&&r.nitro<=0?0.5:1)-brakeK)*Math.min(1,dt*5); car.v=baseV()*multV*sandK*brakeK;
  /* steering: snappy; on nitro the car fishtails (swings a little past the lane and wobbles) */
  if(r.nitro>0){ car.vx=(car.vx||0)+((laneX(r.lane)-car.x)*130-car.vx*10+(Math.random()-0.5)*1500)*dt; car.x+=car.vx*dt; var lo=RX+20, hi=RX+LW*NL-20; if(car.x<lo){ car.x=lo; car.vx=Math.abs(car.vx)*0.4; } if(car.x>hi){ car.x=hi; car.vx=-Math.abs(car.vx)*0.4; } }
  else { car.vx=0; car.x+=(laneX(r.lane)-car.x)*Math.min(1,dt*14); }
  var dy=car.v*dt; r.pd+=dy; r.dacc=(r.dacc||0)+dy; if(r.dacc>=100){ var k=Math.floor(r.dacc/100); r.dacc-=k*100; S.score+=Math.round(k*CFG.dist*mult()); }
  spawnAhead();
  var i, o, dd, dx, drafting=0;
  for(i=0;i<jams.length;i++){ var jm=jams[i]; if(!jm.said&&jm.d-r.pd<1500&&jm.d>r.pd){ jm.said=1; if(!SIM){ RK.fx.banner('Traffic jam!','hit a ramp and jump it',{kind:'bad',ms:1500}); SND.siren(); } } }
  for(i=0;i<traffic.length;i++){ o=traffic[i]; if(o.out){ o.x+=o.out*dt; o.rot+=dt*(o.vy!=null?11:7); o.d+=CFG.TV*0.5*dt+(o.vy!=null?car.v*0.55*dt:0); if(o.vy!=null){ o.oy+=o.vy*dt; o.vy-=1100*dt; if(o.oy<0){ o.oy=0; o.vy=null; } } continue; }
    if(o.sw){ o.swT-=dt; if(o.swT<=0){ var nl=o.lane+o.sw, e2=o.d-r.pd; if(e2>430&&!traffic.some(function(q){ return q!==o&&q.lane===nl&&Math.abs(q.d-o.d)<150; })&&!laneShut(nl,o.d,200)) o.lane=nl; o.sw=0; } }
    else if(!o.sd&&!o.on&&!o.truck&&!o.jam&&o.d-r.pd<900){ o.sd=1; if(r.n>=2&&!S.cop&&!jamNear(o.d,900,500)&&Math.random()<CFG.swerve){ var sdir=o.lane===(r.onc?1:0)?1:o.lane===NL-1?-1:(Math.random()<0.5?-1:1); o.sw=sdir; o.swT=1.1; } }
    if(!o.out) o.x+=(laneX(o.lane)-o.x)*Math.min(1,dt*3.2);
    if(!SIM&&o.truck&&!o.on&&!o.jam&&!S.saidDraft&&!S.cop&&o.d-r.pd>200&&o.d-r.pd<620&&gt-(J.banT||-9)>3&&gt-(J.goT||0)>3.4){ S.saidDraft=1; J.banT=gt; RK.fx.banner('Truck ahead!','tuck in close behind it: your nitro bar fills',{kind:'good',ms:2600}); }
    if(!SIM&&o.sw&&!S.saidBlink&&o.d-r.pd<700&&gt-(J.banT||-9)>3&&gt-(J.goT||0)>3.4){ S.saidBlink=1; J.banT=gt; RK.fx.banner('Blinker!','a car with a flashing arrow is about to change lanes',{kind:'bad',ms:2600}); }
    if(o.truck&&!o.on&&!o.jam&&!o.out&&Math.abs(o.x-car.x)<26&&r.nitro<=0&&r.stall<=0){ var bh=o.d-o.len/2-r.pd-CARL/2; if(bh>CFG.draft.near&&bh<CFG.draft.far){ drafting=1; S.boost=Math.min(100,S.boost+fillK()*CFG.draft.fill*dt); o.dr=(o.dr||0)+dt; if(o.dr>=0.45&&!o.drp){ o.drp=1; S.drafts=(S.drafts||0)+1; var dp=add(CFG.draft.pay); pop(car.x,r.pd+90,'Draft! +'+dp,'good'); if(!SIM) SND.draft(); } } }
    if(o.on) o.v=o.v0; else { var b=blockerV(o); o.v=b?Math.min(o.v0,b.v*0.95):o.v0; var wb=rbNear(o.d+o.len/2,130,0); if(wb&&wb.gap!==o.lane) o.v=0; } var od0=o.d; o.d+=o.v*dt; npcRamp(o,od0,dt); dd=o.d-r.pd; dx=Math.abs(o.x-car.x);
    if(dd>40&&dd<o.len/2+95&&dx<25&&car.v>o.v+30) o.th=1;
    if(dx<38&&Math.abs(dd)<(CARL+o.len)/2) o.ov=1;   /* v36 (retest: 'fake near misses'): passing THROUGH a car (in the air, blinking after a crash) is not a near miss */
    if(!o.pass&&!o.out&&dx<38&&Math.abs(dd)<(CARL+o.len)/2-7&&(r.nitro>0||myCar.smash)&&r.stall<=0&&!(r.air>0)) smash(o);
    else if(!o.pass&&gt>inv&&dx<38&&Math.abs(dd)<(CARL+o.len)/2-7) crash(o);
    if(!o.pass&&dd<-(CARL+o.len)/2){ o.pass=1; if(!o.hit&&o.th&&!o.ov) closeCall(o); } }
  J.draft=drafting?gt:J.draft||0;
  traffic=traffic.filter(function(q){ var e=q.d-r.pd; return e>-330&&e<(q.on?1750:1100*SPD)&&q.x>-90&&q.x<W+90; });
  /* roadworks: the barrier is a crash that bumps you into the open lane */
  for(i=0;i<works.length;i++){ var w=works[i]; if(w.rb&&!w.said&&w.d0-r.pd<1500&&w.d0>r.pd){ works.forEach(function(q){ if(q.d0===w.d0) q.said=1; }); if(!SIM){ RK.fx.banner('Roadblock!','thread the gap',{kind:'bad',ms:1500}); SND.siren(); } }
    if(gt>inv&&Math.abs(car.x-laneX(w.lane))<38&&r.pd+CARL/2>w.d0&&r.pd-CARL/2<w.d1) { crash(null,w.rb?w.gap:w.lane===0?1:NL-2); break; } }
  for(i=0;i<patches.length;i++){ var p=patches[i]; if(p.hit||r.pd<p.d-20||r.pd>p.d+p.len||car.x<RX+LW*p.l0+6||car.x>RX+LW*(p.l1+1)-6) continue;
    if(p.type==='oil'){ p.hit=1; if(gt>inv){ var dir=r.lane===0?1:r.lane===NL-1?-1:(Math.random()<0.5?-1:1); r.lane+=dir; lockT=gt+0.45; r.cc=0; r.ccT=0; pop(car.x,r.pd+70,'Oil!','bad'); if(!SIM) SND.bog(); } }
    else if(p.type==='ramp'){ p.hit=1; if(r.stall<=0&&car.v>120){ r.air=CFG.air; inv=Math.max(inv,gt+CFG.air+0.12); r.gs.air++; S.airs=(S.airs||0)+1; heatAdd(CFG.heat.air); S.boost=Math.min(100,S.boost+fillK()*10); var ap=add(CFG.ramp); pop(car.x,r.pd+90,'Big air! +'+ap,'gold'); J.punch=gt; if(!SIM){ SND.ramp(); RK.fx.shake(0.15); } } }
    else if(p.type==='pad'){ p.hit=1; S.boost=Math.min(100,S.boost+fillK()*CFG.pad); pop(car.x,r.pd+80,'Boost pad! Nitro +'+CFG.pad,'gold'); J.punch=gt; if(!SIM){ SND.pad(); RK.fx.shake(0.12); for(var pe=0;pe<10&&parts.length<90;pe++) parts.push({x:car.x+(Math.random()-0.5)*40,d:r.pd+10,vx:(Math.random()-0.5)*120,vd:-60-Math.random()*260,t:0.45,c:pe%2?'#3DE0FF':'#FFFFFF'}); } }
    else if(p.type==='shield'){ p.hit=1; S.shield=1; pop(car.x,r.pd+70,'Bumper shield!','gold'); if(!SIM) SND.gold(); } }
  var reach=36;
  for(i=0;i<stars.length;i++){ var s=stars[i]; if(!s.got&&Math.abs(s.x-car.x)<reach&&Math.abs(s.d-r.pd)<46){ s.got=1; var pts=add(s.gold?CFG.gold:CFG.star); S.starsGot++; r.gs.stars++; S.boost=Math.min(100,S.boost+fillK()*(s.gold?12:6));
      starPop(s.x,r.pd+60,pts,s.gold); if(!SIM){ (s.gold?SND.gold:SND.star)(); for(var e=0;e<(s.gold?8:5)&&parts.length<90;e++) parts.push({x:s.x,d:r.pd+20,vx:(Math.random()-0.5)*240,vd:40+Math.random()*220,t:0.35,c:s.gold?'#FFE14D':'#FFF8D6'}); } } }
  stars=stars.filter(function(q){ return !q.got&&q.d>r.pd-200; });
  /* The Getaway: the police hold a steady speed. Drive faster than them and the gap grows; every crash lets them close. Caught = 5 seconds off the clock. */
  var c=S.cop; if(c){ var HT=CFG.heat; if(c.wait>0) c.wait-=dt; else c.gap=Math.min(CFG.copMax,c.gap+(car.v-(c.heat?HT.V[c.heat-1]*CFG.GR[r.maxGear-1]:CFG.copV)*CFG.V)*dt*(c.heat?HT.K:CFG.copK));   /* the police give you 4 seconds to get moving */
    c.x+=(car.x-c.x)*Math.min(1,dt*3);
    if(c.heat&&c.gap>=CFG.copMax-1){ c.away+=dt; if(c.away>=HT.away){ var hp=add(Math.round(HT.pay*c.heat*escK()));   /* v35: each escape in a run pays a bit less (floor 40%), so crashing on purpose to start chases does not pay */ S.heatLv=c.heat; S.escapes=(S.escapes||0)+1; S.cop=null; S.left+=HT.time; pop(car.x,r.pd+90,'Lost them! +'+hp+' and +'+HT.time+' s','gold'); if(!SIM){ SND.escape(); RK.fx.banner('Lost them!','heat level '+S.heatLv,{kind:'good',ms:1200}); } } } else if(c.heat) c.away=Math.max(0,c.away-dt);
    if(c.heat&&S.cop&&c.gap<=0){ S.busts++; S.left-=HT.bust; S.heatLv=Math.max(0,c.heat-2); S.cop=null; inv=gt+1.2; pop(car.x,r.pd+90,'Busted! −'+HT.bust+' s','bad'); saveT=9; if(!SIM){ RK.fx.shake(0.6); RK.fx.stop(60); SND.crash(); J.ram=gt; } }
    else if(!S.cop){ }
    else if(c.gap<=0){ S.busts++; S.left-=CFG.bust; c.gap=CFG.copStart*0.8; inv=gt+1.2; pop(car.x,r.pd+90,'Rammed! −'+CFG.bust+' s','bad'); saveT=9; if(!SIM){ RK.fx.shake(0.6); RK.fx.stop(60); SND.crash(); J.ram=gt; } }
    else if(!SIM&&c.gap<70&&gt-c.warn>1.6){ c.warn=gt; SND.siren(); } }
  if(!r.gdone&&!GOALS[r.goal].end&&goalProg()>=GOALS[r.goal].n) goalHit();
  for(i=parts.length-1;i>=0;i--){ var q=parts[i]; q.t-=dt; q.x+=q.vx*dt; q.d+=q.vd*dt; if(q.t<=0) parts.splice(i,1); }
  if(r.stall>0&&!SIM&&parts.length<70&&Math.random()<0.5) parts.push({x:car.x+(Math.random()-0.5)*30,d:r.pd+10,vx:(Math.random()-0.5)*60,vd:60+Math.random()*80,t:0.5,c:'#8A86A8'});
  if(r.pd>=r.L){ flagReached(); return; }
  if(!SIM&&S.left<=5&&Math.ceil(S.left)!==J.tick){ J.tick=Math.ceil(S.left); SND.tick(); }
  if(S.left<=0){ S.left=0; endRun(false); return; }
  if(!SIM&&(saveT+=dt)>2){ saveT=0; save(); } }
function flagReached(){ var r=S.r, np=CFG.plan.length, p;
  if(!r.gdone&&GOALS[r.goal].end&&r.gs.crashes===0) goalHit();
  S.flags++; p=add(CFG.flag);
  /* v36 (retest: a 73-crash run beat a clean one): a stretch with no crash pays a clean bonus that grows with clean stretches in a row (x1..x4); one crash resets it */
  S.clean=r.gs.crashes===0?(S.clean||0)+1:0; var cb=S.clean?add(CFG.clean*Math.min(4,S.clean)):0; S.cleanPts=(S.cleanPts||0)+cb;
  if(r.n>=np-1){ var tb=add(CFG.win), sb=add(Math.ceil(S.left)*CFG.perSec); S.phase='win'; S.pitT=SIM?0:1.6; slow=REDUCE?0:1.6; if(!SIM){ RK.fx.banner('State line! +'+(tb+sb+cb).toLocaleString('en-US'),Math.ceil(S.left)+' seconds left'+(cb?', clean driving +'+cb.toLocaleString('en-US'):''),{kind:'good',ms:1600}); SND.win(); } save(); return; }
  var t=bonusTime(r.n+1), l0=S.left; S.left=Math.min(CFG.cap,S.left+t); var tg=Math.round(S.left-l0);   /* v39 (retest #5): the banner says the seconds you really get (the clock stops at CFG.cap) */
  J.fw=gt; if(!SIM){ SND.flag(); RK.fx.banner((S.flags===3?'Bronze medal! ':S.flags===6?'Silver medal! ':'')+'Flag '+(r.n+1)+'! +'+p.toLocaleString('en-US'),(tg<=0?'Time maxed! ':tg<t?'+'+tg+' seconds (clock full). ':'+'+tg+' seconds. ')+(cb?'Clean driving +'+cb.toLocaleString('en-US')+'. ':'')+medalNext(S.flags),{kind:'good',ms:S.flags===3||S.flags===6?1700:1200}); var pt=KIT.stagePoint?KIT.stagePoint($('sr-canvas'),480,200):[960,400]; KIT.confetti(pt[0],pt[1],40,2.2); }
  if(SIM){ newStretch(r.n+1); return; }
  /* roll on past the flag, then a wipe hides the change of scenery (the clock is already stopped) */
  S.phase='flag'; S.pitT=1.5; save(); }

/* ================= DRAWING ================= */
var cv=$('sr-canvas'), cx=cv.getContext('2d'), DF="'Spitz Digits','Racing Sans One',Inter,sans-serif", WF='Inter,sans-serif', IF='Inter,sans-serif';
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
var SPR={};
function carSprite(kind,col){ var key=kind+col; if(SPR[key]) return SPR[key]; var L=kind==='truck'?128:CARL, s=document.createElement('canvas'); s.width=64; s.height=L+24; var c=s.getContext('2d'), h=L/2; c.translate(32,h+12);
  c.fillStyle='rgba(0,0,0,.4)'; rr(c,-18,-h+5,42,L,9); c.fill();
  c.fillStyle='#0A0A12'; [[-24,-h+10],[17,-h+10],[-24,h-26],[17,h-26]].forEach(function(p){ rr(c,p[0],p[1],7,17,3); c.fill(); });
  if(kind==='truck'){ c.fillStyle='#0B0718'; rr(c,-22,-h-1,44,L+2,6); c.fill(); c.fillStyle=col; rr(c,-20,-h+1,40,26,5); c.fill(); c.fillStyle='#8FD0FF'; rr(c,-15,-h+6,30,9,3); c.fill();
    c.fillStyle='#D8DDEA'; rr(c,-20,-h+31,40,L-33,4); c.fill(); c.fillStyle='rgba(0,0,0,.14)'; for(var y=-h+40;y<h-8;y+=14) c.fillRect(-20,y,40,3); c.fillStyle='#FF4B4B'; c.fillRect(-18,h-4,9,3); c.fillRect(9,h-4,9,3); c.fillStyle='#FFF4C2'; c.fillRect(-17,-h+1,7,3); c.fillRect(10,-h+1,7,3); }
  else { c.fillStyle='#0B0718'; rr(c,-22,-h-1,44,L+2,kind==='traffic'?8:11); c.fill();
    c.fillStyle=kind==='cop'?'#F1F4FA':col; rr(c,-20,-h+1,40,L-2,kind==='traffic'?6:9); c.fill();
    if(kind==='me'){ c.fillStyle='#FFFFFF'; c.fillRect(-7,-h+1,5,L-2); c.fillRect(2,-h+1,5,L-2); c.fillStyle='#0B0718'; c.fillRect(-23,h-7,46,6); }
    if(kind==='cop'){ c.fillStyle='#14161C'; rr(c,-20,-6,40,20,2); c.fill(); }
    c.fillStyle='rgba(11,7,24,.3)'; rr(c,-16,-h+18,32,L-34,6); c.fill();
    c.fillStyle='#8FD0FF'; rr(c,-15,-h+16,30,11,4); c.fill(); c.fillStyle='rgba(143,208,255,.55)'; rr(c,-14,h-22,28,7,3); c.fill();
    c.fillStyle='#FFF4C2'; c.fillRect(-17,-h+1,7,3); c.fillRect(10,-h+1,7,3); c.fillStyle='#FF4B4B'; c.fillRect(-17,h-4,7,3); c.fillRect(10,h-4,7,3); }
  SPR[key]=s; return s; }
var BEAM=null;
function beam(){ if(BEAM) return BEAM; var s=document.createElement('canvas'); s.width=120; s.height=150; var c=s.getContext('2d'), g=c.createLinearGradient(0,150,0,0); g.addColorStop(0,'rgba(255,244,194,.34)'); g.addColorStop(1,'rgba(255,244,194,0)');
  c.fillStyle=g; c.beginPath(); c.moveTo(42,150); c.lineTo(78,150); c.lineTo(120,0); c.lineTo(0,0); c.closePath(); c.fill(); BEAM=s; return s; }
var GLOW={};
function glow(col){ if(GLOW[col]) return GLOW[col]; var s=document.createElement('canvas'); s.width=64; s.height=64; var c=s.getContext('2d'), g=c.createRadialGradient(32,32,2,32,32,32); g.addColorStop(0,col); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(0,0,64,64); GLOW[col]=s; return s; }

/* the roadside is drawn once per stretch into a strip that tiles every 480 px, plus a sparse top layer that slides a little faster (two depths) */
var STRIP=null, TOP=null, STRIPK='', SX0=-260, SW=1480, PER=480;
function strip(){ var r=S.r, T=SCN[r.scen]; if(STRIPK===r.scen&&STRIP) return; STRIPK=r.scen;
  STRIP=STRIP||document.createElement('canvas'); STRIP.width=SW; STRIP.height=PER; TOP=TOP||document.createElement('canvas'); TOP.width=SW; TOP.height=PER;
  var c=STRIP.getContext('2d'), t=TOP.getContext('2d'), R=rnd(r.scen.length*977+r.scen.charCodeAt(0)), i, x, y, ex=RX-SX0, ew=LW*NL;
  t.clearRect(0,0,SW,PER); c.fillStyle=T.g; c.fillRect(0,0,SW,PER);
  for(i=0;i<70;i++){ c.fillStyle=T.g2; x=R()*SW; y=R()*PER; c.beginPath(); c.ellipse(x,y,20+R()*50,8+R()*14,0,0,6.28); c.fill(); if(y<40){ c.beginPath(); c.ellipse(x,y+PER,20,10,0,0,6.28); c.fill(); } }
  if(T.deco==='palm'){ c.fillStyle=T.b; c.fillRect(0,0,ex-150,PER); c.fillStyle=T.c; for(y=0;y<PER;y+=60){ c.beginPath(); c.ellipse(ex-150,y+30,26,34,0,0,6.28); c.fill(); } c.fillStyle='rgba(255,255,255,.22)'; for(i=0;i<26;i++){ x=R()*(ex-200); y=R()*PER; c.fillRect(x,y,26+R()*30,3); } }
  function deco(c2,x,y,k){ var d=T.deco;
    if(d==='tree'||d==='palm'){ c2.fillStyle='rgba(0,0,0,.28)'; c2.beginPath(); c2.arc(x+7,y+9,24,0,6.28); c2.fill(); c2.fillStyle=T.a; c2.beginPath(); c2.arc(x,y,24,0,6.28); c2.fill(); c2.fillStyle=d==='palm'?'#2C8F6B':T.b; c2.beginPath(); c2.arc(x-5,y-5,15,0,6.28); c2.fill(); c2.fillStyle=d==='palm'?'#49B88A':T.c; c2.beginPath(); c2.arc(x-9,y-9,6,0,6.28); c2.fill(); }
    else if(d==='cactus'){ c2.fillStyle='rgba(0,0,0,.25)'; c2.beginPath(); c2.ellipse(x+6,y+8,16,12,0,0,6.28); c2.fill(); c2.fillStyle=T.a; c2.beginPath(); c2.arc(x,y,11,0,6.28); c2.fill(); c2.beginPath(); c2.arc(x-14,y+3,6,0,6.28); c2.fill(); c2.beginPath(); c2.arc(x+13,y-5,6,0,6.28); c2.fill(); c2.fillStyle='#49B88A'; c2.beginPath(); c2.arc(x-3,y-3,4,0,6.28); c2.fill(); if(k%2){ c2.fillStyle=T.b; c2.beginPath(); c2.ellipse(x+60,y+40,34,16,0.3,0,6.28); c2.fill(); c2.fillStyle=T.c; c2.beginPath(); c2.ellipse(x+56,y+36,22,8,0.3,0,6.28); c2.fill(); } }
    else if(d==='block'){ var w=70+(k%3)*22, h=80+(k%4)*18; c2.fillStyle='rgba(0,0,0,.35)'; c2.fillRect(x-w/2+10,y-h/2+12,w,h); c2.fillStyle=T.a; c2.fillRect(x-w/2,y-h/2,w,h); c2.strokeStyle=k%2?T.c:T.edge; c2.lineWidth=2; c2.strokeRect(x-w/2+4,y-h/2+4,w-8,h-8);
      c2.fillStyle=T.b; for(var a=0;a<3;a++) for(var b=0;b<3;b++) if((a+b+k)%3) c2.fillRect(x-w/2+14+a*(w-34)/2,y-h/2+14+b*(h-36)/2,7,9); }
    else if(d==='pine'){ c2.fillStyle='rgba(0,0,0,.22)'; c2.beginPath(); c2.arc(x+7,y+9,20,0,6.28); c2.fill(); c2.fillStyle=T.a; for(var p=0;p<8;p++){ var an=p*0.785; c2.beginPath(); c2.moveTo(x+Math.cos(an)*22,y+Math.sin(an)*22); c2.lineTo(x+Math.cos(an+0.5)*9,y+Math.sin(an+0.5)*9); c2.lineTo(x+Math.cos(an-0.5)*9,y+Math.sin(an-0.5)*9); c2.fill(); } c2.beginPath(); c2.arc(x,y,12,0,6.28); c2.fill(); c2.fillStyle=T.b; c2.beginPath(); c2.arc(x-2,y-2,6,0,6.28); c2.fill(); }
    else if(d==='rock'){ c2.fillStyle='rgba(0,0,0,.3)'; c2.beginPath(); c2.ellipse(x+8,y+10,34,22,0,0,6.28); c2.fill(); c2.fillStyle=T.a; c2.beginPath(); c2.moveTo(x-34,y+6); c2.lineTo(x-18,y-20); c2.lineTo(x+14,y-24); c2.lineTo(x+34,y-2); c2.lineTo(x+22,y+20); c2.lineTo(x-16,y+22); c2.closePath(); c2.fill(); c2.fillStyle=T.b; c2.beginPath(); c2.moveTo(x-18,y-20); c2.lineTo(x+14,y-24); c2.lineTo(x+8,y-2); c2.lineTo(x-16,y+2); c2.closePath(); c2.fill(); c2.fillStyle=T.c; c2.beginPath(); c2.moveTo(x-12,y-16); c2.lineTo(x+6,y-19); c2.lineTo(x+2,y-8); c2.closePath(); c2.fill(); }
    else { c2.fillStyle=T.a; c2.beginPath(); c2.ellipse(x,y,26,9,0,0,6.28); c2.fill(); c2.fillStyle=T.b; c2.beginPath(); c2.ellipse(x-4,y-2,14,4,0,0,6.28); c2.fill(); } }
  for(i=0;i<6;i++){ y=i*80+40; [0,1].forEach(function(sd){ var n=sd?3:(T.deco==='palm'?1:3); for(var j=0;j<n;j++){ var px=sd?ex+ew+70+j*150+R()*70:ex-70-j*150-R()*70, py=y+R()*30-15; deco(c,px,py,i+j+sd); deco(c,px,py-PER,i+j+sd); deco(c,px,py+PER,i+j+sd); } }); }   /* drawn again one tile up and down, so nothing is cut at the seam */
  for(i=0;i<3;i++){ y=i*160+80; [0,1].forEach(function(sd){ if(T.deco==='grass'||(T.deco==='palm'&&!sd)) return; var px=sd?ex+ew+330+R()*120:ex-330-R()*120; [0,-PER,PER].forEach(function(oy){ t.save(); t.translate(px,y+oy); t.scale(1.5,1.5); deco(t,0,0,i+sd*2); t.restore(); }); }); }
  /* the road: dark asphalt, a neon line on each edge, dashes between lanes */
  c.fillStyle='#0B0718'; c.fillRect(ex-14,0,ew+28,PER); c.fillStyle='#211D3A'; c.fillRect(ex,0,ew,PER);
  c.fillStyle='rgba(255,255,255,.035)'; for(i=0;i<60;i++) c.fillRect(ex+R()*ew,R()*PER,2,10+R()*20);
  [ex-9,ex+ew+3].forEach(function(lx){ var g=c.createLinearGradient(lx-12,0,lx+18,0); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(0.5,T.edge); g.addColorStop(1,'rgba(0,0,0,0)'); c.globalAlpha=0.35; c.fillStyle=g; c.fillRect(lx-12,0,30,PER); c.globalAlpha=1; c.fillStyle=T.edge; c.fillRect(lx,0,6,PER); c.fillStyle='rgba(255,255,255,.7)'; c.fillRect(lx+2,0,2,PER); });
  c.fillStyle='rgba(236,232,255,.6)'; for(i=1;i<NL;i++) for(y=0;y<PER;y+=80) c.fillRect(ex+LW*i-2,y,4,36); }
var DARK=null;
function night(){ var s=DARK||(DARK=document.createElement('canvas')); s.width=240; s.height=135; var c=s.getContext('2d'); c.globalCompositeOperation='source-over'; c.clearRect(0,0,240,135); c.fillStyle='rgba(4,3,14,.8)'; c.fillRect(0,0,240,135);
  c.globalCompositeOperation='destination-out'; var x=sx(car.x)/4, y=PY/4, g=c.createRadialGradient(x,y-34,6,x,y-34,82); g.addColorStop(0,'rgba(0,0,0,1)'); g.addColorStop(0.55,'rgba(0,0,0,.85)'); g.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=g; c.beginPath(); c.moveTo(x-9,y+14); c.lineTo(x+9,y+14); c.lineTo(x+62,y-120); c.lineTo(x-62,y-120); c.closePath(); c.fill(); cx.drawImage(s,0,0,W,H); }
function drawStar(x,y,r,col){ cx.beginPath(); for(var i=0;i<10;i++){ var a=i*Math.PI/5-Math.PI/2+gt*1.5, q=i%2?r*0.45:r; cx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q); } cx.closePath(); cx.fillStyle=col; cx.fill(); cx.lineWidth=2.5; cx.strokeStyle='#0B0718'; cx.stroke(); }
function wy(d){ return PY-(d-S.r.pd); }   /* world y inside the zoomed space */
function lock(x,y,s){ cx.fillStyle='#0B0718'; rr(cx,x-s*0.6,y-s*0.1,s*1.2,s*0.9,2); cx.fill(); cx.strokeStyle='#0B0718'; cx.lineWidth=s*0.28; cx.beginPath(); cx.arc(x,y-s*0.1,s*0.34,Math.PI,0); cx.stroke(); cx.fillStyle='#FFE14D'; rr(cx,x-s*0.45,y+s*0.03,s*0.9,s*0.64,1.5); cx.fill(); }
function txt(s,x,y,font,fill,al){ cx.font=font; cx.textAlign=al||'center'; cx.lineJoin='round'; cx.lineWidth=3.5; cx.strokeStyle='rgba(8,8,14,.8)'; cx.strokeText(s,x,y); cx.fillStyle=fill; cx.fillText(s,x,y); }

/* police chase tint (feel check v28 #4): red and blue fade smoothly into each other once a second instead of switching */
function copTint(){ var k=0.5+0.5*Math.sin(gt*Math.PI*2); cx.globalAlpha=0.07*k; cx.fillStyle='#FF4B4B'; cx.fillRect(-20,-20,W+40,H+40); cx.globalAlpha=0.07*(1-k); cx.fillStyle='#5C8BFF'; cx.fillRect(-20,-20,W+40,H+40); cx.globalAlpha=1; }
function draw(){ var SK=shk(); ST(1,0,0,1,0,0); if(!S||!S.started||!S.r){ cx.fillStyle='#150E36'; cx.fillRect(0,0,W,H); return; }
  if(VIEW==='chase'){ ST(1,0,0,1,SK[0],SK[1]); return drawChase(); }
  var r=S.r, T=SCN[r.scen], P=CFG.plan[r.n], i, o, y, zt=REDUCE?0.86:(r.nitro>0?0.68:1-0.24*Math.min(1,car.v/CFG.V)); zoom+=(zt-zoom)*0.06; if(S.phase!=='drive'&&S.phase!=='win') zoom+=(0.92-zoom)*0.06;
  strip(); cx.fillStyle=T.g; cx.fillRect(0,0,W,H);
  ST(zoom,0,0,zoom,480-480*zoom+SK[0],PY-PY*zoom+SK[1]);
  var top=PY-PY/zoom-10, bot=PY+(H-PY)/zoom+10, off=((r.pd%PER)+PER)%PER;
  for(y=PY+off-PER*Math.ceil((PY+off-top)/PER);y<bot;y+=PER) cx.drawImage(STRIP,SX0,y);
  /* painted lane arrows before roadworks, cones and a barrier */
  for(i=0;i<works.length;i++){ var w=works[i], lx=laneX(w.lane), y0=wy(w.d0), y1=wy(w.d1), dir=w.lane===0?1:-1; if(y1>bot||wy(w.d0-480)<top) continue;
    cx.fillStyle='rgba(255,225,77,.85)'; for(var a=1;a<=3;a++){ y=wy(w.d0-a*140); cx.beginPath(); cx.moveTo(lx-dir*16,y+22); cx.lineTo(lx+dir*8,y-6); cx.lineTo(lx+dir*8,y+4); cx.lineTo(lx+dir*22,y-22); cx.lineTo(lx+dir*20,y+8); cx.lineTo(lx+dir*12,y+2); cx.lineTo(lx-dir*8,y+26); cx.closePath(); cx.fill(); }
    cx.fillStyle='rgba(11,7,24,.55)'; cx.fillRect(lx-LW/2+2,y1,LW-4,y0-y1); cx.fillStyle='#FFB23D'; cx.fillRect(lx-LW/2+4,y0-8,LW-8,10); cx.fillStyle='#0B0718'; for(a=0;a<4;a++) cx.fillRect(lx-LW/2+8+a*18,y0-8,8,10);
    for(y=y0-40;y>y1;y-=46){ cx.fillStyle='#FF7A3D'; cx.beginPath(); cx.arc(lx+dir*(LW/2-7),y,6,0,6.28); cx.fill(); cx.fillStyle='#fff'; cx.beginPath(); cx.arc(lx+dir*(LW/2-7),y,2.5,0,6.28); cx.fill(); } }
  for(i=0;i<patches.length;i++){ var p=patches[i], px=RX+LW*p.l0, pw=LW*(p.l1-p.l0+1); y=wy(p.d+p.len); if(y>bot||y+p.len<top) continue;
    if(p.type==='ice'){ cx.fillStyle='rgba(170,226,255,.55)'; rr(cx,px+5,y,pw-10,p.len,26); cx.fill(); cx.strokeStyle='rgba(255,255,255,.8)'; cx.lineWidth=3; cx.beginPath(); cx.moveTo(px+30,y+p.len-30); cx.lineTo(px+70,y+p.len-90); cx.moveTo(px+pw-70,y+60); cx.lineTo(px+pw-34,y+24); cx.stroke(); }
    else if(p.type==='sand'){ cx.fillStyle='#D9A866'; rr(cx,px+4,y,pw-8,p.len,30); cx.fill(); cx.fillStyle='#B98548'; for(var k=0;k<5;k++){ cx.beginPath(); cx.ellipse(px+30+k*(pw-60)/4,y+40+((k*53)%(p.len-80)),16,5,0,0,6.28); cx.fill(); } }
    else if(p.type==='oil'&&!p.hit){ cx.fillStyle='#07050F'; cx.beginPath(); cx.ellipse(px+LW/2,y+p.len/2,26,20,0,0,6.28); cx.fill(); cx.fillStyle='rgba(175,120,255,.7)'; cx.beginPath(); cx.ellipse(px+LW/2-6,y+p.len/2-5,10,5,-0.4,0,6.28); cx.fill(); }
    else if(p.type==='shield'&&!p.hit){ cx.drawImage(glow('rgba(61,224,255,.6)'),px+LW/2-32,y+p.len/2-32); cx.fillStyle='#3DE0FF'; cx.strokeStyle='#0B0718'; cx.lineWidth=3; cx.beginPath(); cx.moveTo(px+LW/2,y+p.len/2-17); cx.lineTo(px+LW/2+15,y+p.len/2-10); cx.lineTo(px+LW/2+12,y+p.len/2+8); cx.lineTo(px+LW/2,y+p.len/2+18); cx.lineTo(px+LW/2-12,y+p.len/2+8); cx.lineTo(px+LW/2-15,y+p.len/2-10); cx.closePath(); cx.fill(); cx.stroke(); } }
  /* the flag line (the state line on the last stretch) */
  y=wy(r.L); if(y>top-30&&y<bot){ for(i=0;i<NL*LW/19;i++) for(var j=0;j<2;j++){ cx.fillStyle=(i+j)%2?'#0B0718':'#F6F6F8'; cx.fillRect(RX+i*19,y-19+j*19,19,19); } if(P.cop) txt('STATE LINE',480,y-70,'800 34px '+WF,'#FFE14D'); }
  for(i=0;i<stars.length;i++){ var s=stars[i]; y=wy(s.d); if(y<top||y>bot) continue; if(s.gold) cx.drawImage(glow('rgba(255,225,77,.55)'),s.x-32,y-32); drawStar(s.x,y,s.gold?17:13,s.gold?'#FFE14D':'#FFF8D6'); }
  var bm=beam(), nightOn=r.haz.indexOf('night')>=0;
  for(i=0;i<traffic.length;i++){ o=traffic[i]; y=wy(o.d); if(y<top-100||y>bot+100) continue; var sp=carSprite(o.truck?'truck':'traffic',o.col);
    if(o.out){ cx.save(); cx.translate(o.x,y); cx.rotate(o.rot); cx.drawImage(sp,-32,-sp.height/2); cx.restore(); }
    else if(o.on){ cx.save(); cx.translate(o.x,y); cx.rotate(Math.PI); cx.drawImage(sp,-32,-sp.height/2); cx.restore(); }
    else { cx.globalAlpha=0.5; cx.drawImage(bm,o.x-60,y-o.len/2-146); cx.globalAlpha=1; cx.drawImage(sp,o.x-32,y-sp.height/2); cx.drawImage(glow('rgba(255,60,60,.5)'),o.x-32,y+o.len/2-30); } }
  var c=S.cop; if(c){ y=PY+62+Math.max(0,c.gap)*0.25; if(y<bot+60){ cx.drawImage(carSprite('cop',''),c.x-32,y-49); var on=Math.floor(gt*2)%2; cx.drawImage(glow(on?'rgba(255,60,60,.7)':'rgba(70,120,255,.7)'),c.x-46,y-36); cx.drawImage(glow(on?'rgba(70,120,255,.7)':'rgba(255,60,60,.7)'),c.x-18,y-36);
      cx.fillStyle=on?'#FF4B4B':'#5C8BFF'; rr(cx,c.x-15,y-9,13,6,2); cx.fill(); cx.fillStyle=on?'#5C8BFF':'#FF4B4B'; rr(cx,c.x+2,y-9,13,6,2); cx.fill(); } }
  /* my car: headlights, nitro flame, the car, a shield ring */
  var tilt=Math.max(-0.22,Math.min(0.22,(laneX(r.lane)-car.x)*0.006+(car.vx||0)*0.0006)), blink=gt<inv&&Math.floor(gt*8)%2;
  cx.drawImage(bm,car.x-60,PY-CARL/2-146);
  if(r.nitro>0){ cx.drawImage(glow('rgba(61,224,255,.8)'),car.x-32,PY+CARL/2-20,64,64+Math.random()*26); }
  cx.save(); cx.translate(car.x,PY); cx.rotate(tilt); if(blink) cx.globalAlpha=0.45; var me=carSprite('me',myCar.c); cx.drawImage(me,-32,-me.height/2); cx.restore();
  if(S.shield){ cx.strokeStyle='#3DE0FF'; cx.lineWidth=3; cx.beginPath(); cx.ellipse(car.x,PY,34,48,0,0,6.28); cx.stroke(); }
  for(i=0;i<parts.length;i++){ var q=parts[i]; cx.globalAlpha=Math.min(1,q.t*4); cx.fillStyle=q.c; cx.fillRect(q.x-2.5,wy(q.d)-2.5,5,5); } cx.globalAlpha=1;
  /* the top layer slides a little faster than the ground */
  var off2=(((r.pd*1.22)%PER)+PER)%PER; for(y=PY+off2-PER*Math.ceil((PY+off2-top)/PER);y<bot;y+=PER) cx.drawImage(TOP,SX0,y);
  ST(1,0,0,1,0,0);
  if(P.cop&&!REDUCE) copTint();
  if(nightOn) night();
  /* speed lines down the road on nitro */
  if(!REDUCE&&S.phase==='drive'&&r.nitro>0){ cx.fillStyle='rgba(255,255,255,.38)'; for(i=0;i<22;i++){ var lx2=sx(RX+12+((i*67)%(NL*LW-24))), ly=((i*89+gt*(1500+i*70))%(H+160))-160; cx.fillRect(lx2,ly,i%4?2:3,70+i%3*40); } cx.fillStyle='rgba(255,210,31,.3)'; for(i=0;i<8;i++){ var ey=((i*131+gt*(1700+i*90))%(H+200))-200, ex=i%2?W-14-(i%3)*22:14+(i%3)*22; cx.fillRect(ex,ey,3,120+i%3*40); } }
  /* near-miss combo beside the car */
  drawHeat(); drawWipe();
  if(r.cc>=2&&S.phase==='drive') txt('×'+Math.min(r.cc,5)+' combo',sx(car.x)+(r.lane>=NL-1?-86:86),PY-10,'800 24px '+WF,r.cc>=5?'#FFE14D':'#3DFFB0');
  dial(); if(S.phase==='lights') lamp(); }
/* the gear dial, bottom left: needle, green zone, gear number, padlocks on locked gears, nitro bar under it */
function dial(){ var r=S.r, x=92, y=430, R0=58, a0=Math.PI*0.75, sw=Math.PI*1.5, rpm=Math.max(0,r.rpm), z=pz(), can=r.gear<r.maxGear, i;
  cx.fillStyle='rgba(11,7,24,.82)'; cx.beginPath(); cx.arc(x,y,R0+12,0,6.28); cx.fill();
  cx.lineWidth=11; cx.lineCap='butt'; cx.strokeStyle='#3A3360'; cx.beginPath(); cx.arc(x,y,R0,a0,a0+sw); cx.stroke();
  cx.strokeStyle=can?'#3DFFB0':'#5A5480'; cx.beginPath(); cx.arc(x,y,R0,a0+sw*z,a0+sw*CFG.PZEND); cx.stroke();
  cx.strokeStyle='#FF4B4B'; cx.beginPath(); cx.arc(x,y,R0,a0+sw*CFG.PZEND,a0+sw); cx.stroke();
  var a=a0+sw*rpm; cx.strokeStyle='#FFE14D'; cx.lineWidth=5; cx.lineCap='round'; cx.beginPath(); cx.moveTo(x,y); cx.lineTo(x+Math.cos(a)*(R0+3),y+Math.sin(a)*(R0+3)); cx.stroke(); cx.lineCap='butt';
  cx.fillStyle='#0B0718'; cx.beginPath(); cx.arc(x,y,27,0,6.28); cx.fill();
  var inZone=can&&S.phase==='drive'&&rpm>=z&&rpm<=CFG.PZEND;
  cx.textAlign='center'; cx.fillStyle=inZone?'#3DFFB0':'#fff'; cx.font='400 38px '+DF; cx.fillText(String(r.gear),x,y+13);
  txt('Gear',x,y+R0-2,'800 15px '+IF,'#C6B8F0');
  /* five gear pips: filled up to the current gear, padlock on the locked ones */
  for(i=1;i<=5;i++){ var gx=x-52+(i-1)*26, gy=y+R0+30; if(i>r.maxGear){ lock(gx,gy-3,13); } else { cx.fillStyle='#0B0718'; cx.beginPath(); cx.arc(gx,gy,10,0,6.28); cx.fill(); cx.fillStyle=i<=r.gear?'#FFE14D':'#5A5480'; cx.beginPath(); cx.arc(gx,gy,7,0,6.28); cx.fill(); } }
  /* nitro bar to the right of the dial */
  var bx=x+R0+26, bw=120, by=y+34, full=S.boost>=100; cx.fillStyle='#0B0718'; rr(cx,bx-3,by-3,bw+6,20,6); cx.fill(); cx.fillStyle='#3A3360'; rr(cx,bx,by,bw,14,4); cx.fill();
  cx.fillStyle=r.nitro>0?'#FFFFFF':full?'#3DE0FF':'#2E9FC2'; rr(cx,bx,by,Math.max(6,bw*(r.nitro>0?r.nitro/(r.nitT||nitLen()):S.boost/100)),14,4); cx.fill();
  txt(r.nitro>0?'Nitro!':full?(can?'Nitro ready':'Nitro: press Space'):'Nitro',bx,by-9,'800 15px '+IF,full||r.nitro>0?'#3DE0FF':'#C6B8F0','left');
  if(inZone) txt('Shift! Space',bx,y-8,'800 26px '+WF,'#3DFFB0','left');
  else if(S.phase==='drive'&&!can&&r.maxGear<5&&rpm>0.9) txt((r.maxGear+1)+(r.maxGear===3?'th':'th')+' gear is locked',bx,y-8,'800 16px '+IF,'#FFE14D','left'); }

/* the shift bar (chase view), bottom left: a wide rev bar with a green zone, the gear number, padlocks on locked gears, nitro under it */
var BARG=null;
function bar(){ var r=S.r, x=112, y=500, w=250, h=8, rpm=Math.max(0,r.rpm), z=pz(), can=r.gear<r.maxGear, inZone=can&&S.phase==='drive'&&rpm>=z&&rpm<=CFG.PZEND, full=S.boost>=100;
  if(!BARG){ BARG=cx.createLinearGradient(0,H-120,0,H); BARG.addColorStop(0,'rgba(6,6,12,0)'); BARG.addColorStop(1,'rgba(6,6,12,.62)'); } cx.fillStyle=BARG; cx.fillRect(0,H-120,W,120);
  var gk=REDUCE?0:Math.max(0,1-(gt-Math.max(J.squat,J.punch))/0.2);
  txt('gear',58,y-36,'600 13px '+IF,'rgba(255,255,255,.7)'); txt(String(r.gear),58,y+22,'400 '+Math.round(60*(1+gk*0.25))+'px '+DF,inZone?'#3DFFB0':'#fff');
  for(var gp=1;gp<=5;gp++){ var gpx=x+w-5*17+(gp-1)*17, lk=gp>r.maxGear; cx.fillStyle=lk?'rgba(255,75,75,.85)':gp<=r.gear?'#FFD21F':'rgba(255,255,255,.3)'; rr(cx,gpx,y-22,13,7,2); cx.fill(); if(lk){ cx.strokeStyle='#14141C'; cx.lineWidth=2; cx.beginPath(); cx.moveTo(gpx+3,y-21); cx.lineTo(gpx+10,y-16); cx.moveTo(gpx+10,y-21); cx.lineTo(gpx+3,y-16); cx.stroke(); } }
  cx.fillStyle='rgba(255,255,255,.18)'; rr(cx,x,y,w,h,4); cx.fill();
  cx.fillStyle=can?'rgba(61,255,176,.5)':'rgba(255,255,255,.14)'; cx.fillRect(x+w*z,y,w*(CFG.PZEND-z),h); cx.fillStyle='rgba(255,75,75,.8)'; cx.fillRect(x+w*CFG.PZEND,y,w*(1-CFG.PZEND),h);
  cx.fillStyle=inZone?'#3DFFB0':'#fff'; rr(cx,x,y,Math.max(4,w*rpm),h,4); cx.fill();
  /* v35: the nitro bar is thicker and labelled, and glows when it is full (play-test: 'too subtle') */
  cx.fillStyle='rgba(255,255,255,.18)'; rr(cx,x,y+14,w,9,4.5); cx.fill(); if(full&&r.nitro<=0){ cx.drawImage(glow('rgba(61,224,255,.7)'),x-20,y,w+40,36); }
  cx.fillStyle=r.nitro>0?'#fff':'#3DE0FF'; rr(cx,x,y+14,Math.max(5,w*(r.nitro>0?r.nitro/(r.nitT||nitLen()):S.boost/100)),9,4.5); cx.fill();
  txt(r.nitro>0?'NITRO!':full?'NITRO READY':'nitro',x,y+35,'800 12px '+IF,full||r.nitro>0?'#9BECFF':'rgba(255,255,255,.7)','left');
  if(gt-(J.draft||-9)<0.15&&!inZone) txt('Drafting: nitro filling',x,y-12,'800 15px '+IF,'#9BECFF','left');
  else if(inZone) txt('Shift: Space',x,y-12,'800 16px '+IF,'#3DFFB0','left');
  else if(full&&r.nitro<=0&&!can) txt('Nitro ready: Space',x,y-12,'800 16px '+IF,'#3DE0FF','left');
  else if(r.maxGear<5&&S.phase==='drive'){ if(r.gear>=r.maxGear&&rpm>0.85) txt(r.maxGear===3?'4th is locked: 1 right at the next pit unlocks it':'5th is locked: get 2 right at the next pit',x,y-12,'800 15px '+IF,'#FFD21F','left'); else txt((r.maxGear===3?'4th and 5th':'5th')+' locked',x,y-12,'600 13px '+IF,'rgba(255,255,255,.62)','left'); }
  var mph=Math.round(car.v/Math.max(1,multV)*(1+(multV-1)*0.4)*0.52); txt(String(mph),x+w+22,y+22,'400 40px '+DF,r.nitro>0?'#3DE0FF':'#fff','left'); var mphW=cx.measureText(String(mph)).width; txt('mph',x+w+30+mphW,y+22,'600 13px '+IF,'rgba(255,255,255,.7)','left'); }
function lamp(){ var x=480, y=262, on=S.lt>=S.lg, n=on?3:S.lt>=1.0?2:S.lt>=0.5?1:0, i; cx.fillStyle='rgba(11,7,24,.88)'; rr(cx,x-92,y-34,184,68,18); cx.fill();
  for(i=0;i<3;i++){ cx.fillStyle=on?'#3DFFB0':i<n?'#FF4B4B':'#3A3360'; cx.beginPath(); cx.arc(x-56+i*56,y,20,0,6.28); cx.fill(); }
  txt(on?'Go!':'Press Space on the green',x,y+72,'800 28px '+WF,on?'#3DFFB0':'#FFFFFF'); }


/* ================= CHASE VIEW (v2): the camera sits behind and above the car; the road runs to a horizon =================
   Only the picture changes. Lanes, distances, traffic and every rule are the same numbers as the top-down view. */
var LENS=+prm.lens||2, HZ=205, HC=+prm.hc||84, CB=(+prm.cb||104)*LENS, F0=300*LENS, FOC=F0, ZN=CB-150, FAR=1650, camX=0, focT=F0;   /* LENS: a longer lens makes far cars bigger, so there is more time to read the road */
var SKY={ forest:['#07142B','#1B4A52','#0B2A26','trees'], desert:['#2A1650','#F08A5C','#4A2440','mesa'], city:['#090720','#3A1F6E','#120E2A','city'], snow:['#16224F','#7FA3D9','#C9D9F2','peaks'],
  coast:['#10244F','#F2A07A','#123E73','sea'], canyon:['#3A1235','#F0704A','#5A1F28','mesa'], sunrise:['#5B3A8A','#FFC27A','#8A4A5A','hills'], getaway:['#0A0618','#3B1440','#120E2A','city'] };
var SKYC=null, SKYK='';
/* painted horizons (backs.js, cut from the approved sheets): [strip, height on screen, night tint]. Until a strip has loaded, the code-drawn shapes stand in. */
var BACK={ city:['skyline',128,0.1], getaway:['cityrow',104,0.22], coast:['coastline',74,0.12], sunrise:['beachrow',86,0.12], desert:['mesas',74,0.1], canyon:['canyonwall',100,0.14], forest:['foresthills',80,0.5], snow:['snowpeaks',104,0.28] }, BKIMG={};
function backImg(scen){ var B=BACK[scen], A=window.SRBACK, im; if(!B||!A||!A[B[0]]) return null; im=BKIMG[B[0]]; if(!im){ im=BKIMG[B[0]]=new Image(); im.src=A[B[0]]; } return im.complete&&im.naturalWidth?im:null; }
function sky(){ var r=S.r, K=SKY[r.scen], bk=backImg(r.scen), key=r.scen+(bk?1:0); if(SKYK===key&&SKYC) return SKYC; SKYK=key; var s=SKYC||(SKYC=document.createElement('canvas')); s.width=1200; s.height=HZ+2; var c=s.getContext('2d'), R=rnd(r.scen.length*131+r.scen.charCodeAt(1)), i, x, h, g=c.createLinearGradient(0,0,0,HZ);
  g.addColorStop(0,K[0]); g.addColorStop(1,K[1]); c.fillStyle=g; c.fillRect(0,0,1200,HZ+2);
  if(K[3]!=='sea'&&r.scen!=='sunrise'&&r.scen!=='desert'&&r.scen!=='canyon'){ c.fillStyle='rgba(255,255,255,.8)'; for(i=0;i<70;i++) c.fillRect(R()*1200,R()*HZ*0.75,R()<0.2?3:2,R()<0.2?3:2); c.fillStyle='#F4F0D8'; c.beginPath(); c.arc(360,70,24,0,6.28); c.fill(); c.fillStyle=K[0]; c.beginPath(); c.arc(350,64,21,0,6.28); c.fill(); }
  else { var sun=r.scen==='sunrise'?'#FFF2B0':'#FFD98A'; c.fillStyle='rgba(255,220,150,.25)'; c.beginPath(); c.arc(600,HZ-6,120,0,6.28); c.fill(); c.fillStyle=sun; c.beginPath(); c.arc(600,HZ-6,62,0,6.28); c.fill(); c.fillStyle=K[1]; for(i=0;i<4;i++) c.fillRect(520,HZ-44+i*13,160,3+i); }
  c.fillStyle=K[2];
  if(bk){ var B=BACK[r.scen], bh=B[1], bw=Math.round(bk.naturalWidth*bh/bk.naturalHeight), t=document.createElement('canvas'), tc; t.width=bw; t.height=bh; tc=t.getContext('2d'); tc.drawImage(bk,0,0,bw,bh); tc.globalCompositeOperation='source-atop'; tc.globalAlpha=B[2]; tc.fillStyle=K[0]; tc.fillRect(0,0,bw,bh);
    for(x=-Math.round(bw*0.3);x<1200;x+=bw-1) c.drawImage(t,x,HZ+2-bh); }
  else if(K[3]==='city'){ for(x=0;x<1200;){ var w=28+R()*46; h=30+R()*105; c.fillStyle=K[2]; c.fillRect(x,HZ-h,w,h+2); c.fillStyle=R()<0.5?'#FFE14D':(r.scen==='getaway'?'#FF4B4B':'#3DE0FF'); for(var a=x+5;a<x+w-6;a+=9) for(var b=HZ-h+7;b<HZ-6;b+=11) if(R()<0.45) c.fillRect(a,b,4,5); x+=w+2+R()*8; } }
  else if(K[3]==='trees'){ for(x=-20;x<1220;x+=22+R()*16){ h=34+R()*40; c.beginPath(); c.moveTo(x-18,HZ+2); c.lineTo(x,HZ-h); c.lineTo(x+18,HZ+2); c.fill(); } }
  else if(K[3]==='peaks'){ for(x=-80;x<1250;x+=150+R()*60){ h=80+R()*70; c.fillStyle='#5E78B0'; c.beginPath(); c.moveTo(x-140,HZ+2); c.lineTo(x,HZ-h); c.lineTo(x+140,HZ+2); c.fill(); c.fillStyle=K[2]; c.beginPath(); c.moveTo(x-38,HZ-h+38*h/140*1.0); c.lineTo(x,HZ-h); c.lineTo(x+38,HZ-h+38*h/140); c.lineTo(x+14,HZ-h+30); c.lineTo(x-8,HZ-h+44); c.closePath(); c.fill(); } }
  else if(K[3]==='mesa'){ for(x=-40;x<1220;x+=170+R()*120){ var mw=70+R()*90; h=36+R()*52; c.beginPath(); c.moveTo(x-18,HZ+2); c.lineTo(x,HZ-h); c.lineTo(x+mw,HZ-h); c.lineTo(x+mw+18,HZ+2); c.fill(); } }
  else if(K[3]==='sea'){ c.fillRect(0,HZ-16,1200,18); c.fillStyle='rgba(255,220,170,.5)'; for(i=0;i<14;i++) c.fillRect(540+R()*120,HZ-14+R()*12,20+R()*30,2); c.fillStyle='#1F4B52'; for(x=-40;x<420;x+=120+R()*60){ c.beginPath(); c.ellipse(x,HZ+2,90,22+R()*18,0,Math.PI,0); c.fill(); } }
  else { for(x=-60;x<1260;x+=160){ c.beginPath(); c.ellipse(x,HZ+4,130,26+R()*26,0,Math.PI,0); c.fill(); } }
  return s; }
/* roadside things, seen standing up from the road: one small picture each, drawn once */
var FIXSZ={tower:1,flats:1,skyscraper:1,hotel:1,diner:1,gas:1,billboard:1,watertower:1,cabin:1,lighthouse:1,lamp:1,pole:1,neon:1,carwash:1,garage:1,burger:1,court:1,graffiti:1,ferris:1,beachhut:1,gate:1,windmill:1,signstack:1,donut:1,light:1,busstop:1,hydrant:1,toll:1,tires:1}, SIDEGAP=190, SIDE={}, PROP={}, PRIMG={}, TINT={ forest:['#07142B',0.42], snow:['#16224F',0.2], desert:['#4A2440',0.18], canyon:['#5A1F28',0.2], coast:['#3A2A50',0.18], sunrise:['#8A4A5A',0.15], city:['#120E2A',0.12], getaway:['#2A0A20',0.2] };
/* painted roadside (props.js, cut from the approved sheet), toned a little toward each scenery's light. lw and lh are its size in game units. */
var PVAR={ tree:[null,{R:[70,160,0.2,1,0.1,0.9],V:{dh:-22,l:1.05}},{R:[70,160,0.2,1,0.1,0.9],V:{dh:28,s:0.85,l:0.9}},{R:[70,160,0.2,1,0.1,0.9],V:{h:30,s:1.05}}], cactus:[null,{R:[80,160,0.2,1,0.1,0.9],V:{dh:26,s:0.8,l:0.9}},{R:[80,160,0.2,1,0.1,0.9],V:{dh:-24,s:0.85}}],
  pine:[null,{R:[120,180,0.2,1,0.1,0.6],V:{dh:22,l:0.9}}], palm:[null,{R:[70,160,0.2,1,0.1,0.9],V:{dh:24,s:0.85,l:0.9}}], rock:[null,{R:[0,40,0.2,1,0.1,0.9],V:{dh:14,s:0.75,l:1.08}},{R:[0,40,0.2,1,0.1,0.9],V:{dh:-12,s:0.9,l:0.88}},{R:[0,40,0.2,1,0.1,0.9],V:{h:222,s:0.22,l:1.0}}],
  tower:[null,{R:[205,240,0.2,0.85,0.08,0.45],V:{h:268}},{R:[205,240,0.2,0.85,0.08,0.45],V:{h:186,s:0.9}},{R:[205,240,0.2,0.85,0.08,0.45],V:{h:322,s:0.8}}], flats:[null,{R:[230,330,0.04,0.6,0.15,0.6],V:{h:215,s:1.6}},{R:[230,330,0.04,0.6,0.15,0.6],V:{h:160,s:1.4}},{R:[230,330,0.04,0.6,0.15,0.6],V:{h:12,s:1.5}}], pole:[null], bush:[null,{R:[60,160,0.2,1,0.1,0.9],V:{dh:26,s:0.8,l:0.85}},{R:[60,160,0.2,1,0.1,0.9],V:{h:38,s:0.8}}] };
/* what stands by the road in each scenery: [painted piece, how often, colour variants it may use] */
var MIX={ forest:[['tree',6,[0,1,2]],['autumn',2,[0]],['bush',2,[0,1]],['deadtree',1,[0]],['cabin',1,[0]],['boulder',1,[0]],['pole',1,[0]],['blossom',1,[0]],['windmill',1,[0]]],
  desert:[['cactus',4,[0,1,2]],['rock',2,[0,1]],['mesa',2,[0]],['bush',2,[2,1]],['boulder',1,[0]],['deadtree',1,[0]],['gas',1,[0]],['billboard',1,[0]],['watertower',1,[0]],['tires',1,[0]],['signstack',1,[0]]],
  snow:[['pine',6,[0,1]],['cabin',2,[0]],['boulder',2,[0]],['deadtree',1,[0]],['rock',1,[3]]],
  coast:[['palm',5,[0,1]],['bush',2,[0]],['rock',1,[1]],['lighthouse',1,[0]],['diner',1,[0]],['billboard',1,[0]],['boulder',1,[0]],['lightpalm',3,[0]],['beachhut',2,[0]],['ferris',1,[0]],['donut',1,[0]],['burger',1,[0]],['blossom',1,[0]]],
  canyon:[['rock',5,[0,1,2]],['mesa',3,[0]],['cactus',1,[1]],['bush',1,[2]],['boulder',1,[0]],['deadtree',1,[0]],['watertower',1,[0]],['tires',1,[0]]],
  city:[['tower',3,[0,1,2,3]],['flats',3,[0,1,2,3]],['skyscraper',3,[0]],['hotel',2,[0]],['lamp',1,[0]],['diner',1,[0]],['gas',1,[0]],['billboard',1,[0]],['neon',3,[0]],['garage',2,[0]],['graffiti',2,[0]],['light',2,[0]],['carwash',1,[0]],['burger',1,[0]],['court',1,[0]],['busstop',1,[0]],['hydrant',1,[0]],['signstack',1,[0]],['donut',1,[0]]],
  getaway:[['tower',3,[0,1,3]],['flats',3,[0,1,3]],['skyscraper',3,[0]],['hotel',2,[0]],['lamp',2,[0]],['billboard',1,[0]],['neon',3,[0]],['garage',1,[0]],['graffiti',2,[0]],['light',2,[0]],['signstack',1,[0]],['gate',1,[0]]],
  sunrise:[['pole',3,[0]],['tree',2,[0,3]],['autumn',1,[0]],['bush',2,[0,2]],['billboard',1,[0]],['gas',1,[0]],['watertower',1,[0]],['diner',1,[0]],['blossom',2,[0]],['windmill',1,[0]],['gate',1,[0]],['toll',1,[0]],['busstop',1,[0]],['donut',1,[0]]] };
/* each scenery is laid out as a place: a regular row right beside the road (lamps, palms, poles), a second row set back (buildings, landmarks), both in a fixed repeating order */
var LAY={
  city:{ no:52, fo:230, nL:['lamp','lamp','light','lamp','hydrant','lamp','busstop','lamp'], nR:['lamp','signstack','lamp','lamp','light','lamp','hydrant','lamp'],
         fL:['flats','neon','graffiti','garage','tower','burger','hotel','court','skyscraper','diner'], fR:['hotel','carwash','tower','flats','donut','neon','gas','skyscraper','garage','billboard'] },
  getaway:{ no:52, fo:230, nL:['lamp','lamp','lamp','light'], nR:['lamp','light','lamp','lamp'], fL:['tower','flats','neon','garage','skyscraper','graffiti','hotel'], fR:['skyscraper','hotel','gate','tower','neon','flats','billboard'] },
  coast:{ no:70, fo:300, nL:['palm','lightpalm'], nR:['lightpalm','palm','bush','palm'], fL:[null,null,'boulder',null,'lighthouse',null,null,'rock'], fR:['beachhut','palm','burger','beachhut','palm','ferris','diner','palm','donut','billboard'] },
  forest:{ no:80, fo:260, nL:['tree','bush','tree','autumn'], nR:['tree','pole','autumn','bush'], fL:['tree','tree','cabin','autumn','tree','deadtree','blossom','tree'], fR:['tree','autumn','tree','windmill','tree','boulder','tree','tree'] },
  desert:{ no:70, fo:280, nL:['cactus',null,'bush',null], nR:['pole','cactus','pole','bush'], fL:['rock','mesa',null,'gas','rock','watertower','mesa',null], fR:['mesa','rock','billboard','rock',null,'signstack','mesa','deadtree'] },
  canyon:{ no:70, fo:250, nL:['boulder','cactus','bush',null], nR:[null,'boulder','deadtree','bush'], fL:['rock','rock','mesa','rock'], fR:['rock','mesa','rock','rock','watertower'] },
  snow:{ no:80, fo:260, nL:['pine','pine','boulder','pine'], nR:['pine','pole','pine','pine'], fL:['pine','cabin','pine','pine','rock'], fR:['pine','pine','cabin','deadtree','pine'] },
  sunrise:{ no:64, fo:270, nL:['pole','bush','pole','bush'], nR:['blossom','bush','tree','bush'], fL:['windmill','tree','gate','autumn','watertower','tree'], fR:['diner','tree','gas','billboard','toll','donut','busstop','tree'] } };
/* the ground beside the road: [from, to, colour] measured outward from the road edge, both sides. sea = open water past the sand on the left. */
var GRD={ city:[[0,118,'#2E2B48'],[0,7,'#8A86A8']], getaway:[[0,118,'#2A2540'],[0,7,'#7A7490']], coast:[[0,170,'#B79A82'],[0,6,'#E8D9C0']], forest:[[0,74,'#1A4534']], desert:[[0,84,'#7A5560']], canyon:[[0,84,'#8A4038']], snow:[[0,96,'#C9D9F2'],[96,104,'#9FB4DA']], sunrise:[[0,78,'#C97A62']] };
function mixPick(h){ var M=MIX[S.r.scen]||MIX.forest, n=0, i, k; for(i=0;i<M.length;i++) n+=M[i][1]; k=h%n; for(i=0;i<M.length;i++){ if(k<M[i][1]) break; k-=M[i][1]; } return { name:M[i][0], vr:M[i][2][(h>>3)%M[i][2].length], sc:FIXSZ[M[i][0]]?0.9+((h>>5)%3)*0.08:M[i][0]==='bush'||M[i][0]==='boulder'?0.9+((h>>5)%4)*0.2:0.78+((h>>5)%6)*0.11, flip:(h>>9)&1 }; }
var TINTM={ forest:'#6878C4', snow:'#AEBBEE', desert:'#FFBE9C', canyon:'#FFB494', coast:'#FFC9AE', sunrise:'#FFE0CA' };
function prop(name,vr){ var A=window.SRPROPS, P=A&&A[name], scen=S.r.scen, key=scen+name+(vr||0), im, s, c, t, pv; if(!P) return null; if(PROP[key]) return PROP[key]; im=PRIMG[name]; if(!im){ im=PRIMG[name]=new Image(); im.src=P.u; } if(!im.complete||!im.naturalWidth) return null;
  s=document.createElement('canvas'); s.width=im.naturalWidth; s.height=im.naturalHeight; c=s.getContext('2d'); c.drawImage(im,0,0); pv=(PVAR[name]||[])[vr||0]; if(pv) repaint(s,pv.R,pv.V); t=TINT[scen]; var tm=TINTM[scen]; if(tm){ c.globalCompositeOperation='multiply'; c.fillStyle=tm; c.fillRect(0,0,s.width,s.height); c.globalCompositeOperation='destination-in'; c.drawImage(im,0,0); c.globalCompositeOperation='source-over'; } else if(t){ c.globalCompositeOperation='source-atop'; c.globalAlpha=t[1]; c.fillStyle=t[0]; c.fillRect(0,0,s.width,s.height); }
  if(pv){ var f=document.createElement('canvas'); f.width=s.width; f.height=s.height; f.getContext('2d').drawImage(s,0,0); s=f; }   /* a canvas that was read back draws slowly, so hand out a fresh copy */
  s.lw=P.w; s.lh=P.h; s.op=P.o; s.oc=P.oc; PROP[key]=s; return s; }
function side(kind,v){ var key=S.r.scen+kind+v; if(SIDE[key]) return SIDE[key]; var T=SCN[S.r.scen], s=document.createElement('canvas'), c, w=120, h=200; if(kind==='block'){ w=200; h=300+v*60; } s.width=w; s.height=h; c=s.getContext('2d'); var m=w/2, i, j;
  if(kind==='tree'){ c.fillStyle='#3A2418'; c.fillRect(m-7,h-70,14,70); c.fillStyle=T.a; c.beginPath(); c.arc(m,h-110,56,0,6.28); c.fill(); c.fillStyle=T.b; c.beginPath(); c.arc(m-12,h-124,38,0,6.28); c.fill(); c.fillStyle=T.c; c.beginPath(); c.arc(m-22,h-136,16,0,6.28); c.fill(); }
  else if(kind==='pine'){ c.fillStyle='#3A2418'; c.fillRect(m-6,h-34,12,34); for(i=0;i<3;i++){ c.fillStyle=T.a; c.beginPath(); c.moveTo(m-54+i*10,h-30-i*46); c.lineTo(m,h-110-i*40); c.lineTo(m+54-i*10,h-30-i*46); c.fill(); c.fillStyle=T.b; c.beginPath(); c.moveTo(m-20+i*3,h-84-i*42); c.lineTo(m,h-110-i*40); c.lineTo(m+20-i*3,h-84-i*42); c.lineTo(m+6,h-78-i*42); c.lineTo(m-8,h-88-i*42); c.fill(); } }
  else if(kind==='cactus'){ c.fillStyle=T.a; rr(c,m-13,h-150,26,150,13); c.fill(); rr(c,m-46,h-104,18,50,9); c.fill(); c.fillRect(m-46,h-70,40,16); rr(c,m+28,h-128,18,58,9); c.fill(); c.fillRect(m+6,h-88,40,16); c.fillStyle='#49B88A'; rr(c,m-8,h-144,7,120,3); c.fill(); }
  else if(kind==='palm'){ c.strokeStyle='#5A3A2A'; c.lineWidth=11; c.beginPath(); c.moveTo(m+10,h); c.quadraticCurveTo(m-14,h-90,m,h-160); c.stroke(); c.fillStyle='#1F6B52'; for(i=0;i<6;i++){ var an=-2.9+i*0.55; c.beginPath(); c.ellipse(m+Math.cos(an)*30,h-160+Math.sin(an)*18+12,34,10,an*0.6,0,6.28); c.fill(); } c.fillStyle='#2C8F6B'; for(i=1;i<5;i++){ var a2=-2.9+i*0.55; c.beginPath(); c.ellipse(m+Math.cos(a2)*24,h-164+Math.sin(a2)*14+10,22,5,a2*0.6,0,6.28); c.fill(); } }
  else if(kind==='rock'){ c.fillStyle=T.a; c.beginPath(); c.moveTo(m-56,h); c.lineTo(m-40,h-90-v*30); c.lineTo(m+24,h-104-v*30); c.lineTo(m+56,h); c.fill(); c.fillStyle=T.b; c.beginPath(); c.moveTo(m-40,h-90-v*30); c.lineTo(m+24,h-104-v*30); c.lineTo(m+12,h-50); c.lineTo(m-30,h-40); c.fill(); c.fillStyle=T.c; c.fillRect(m-34,h-84-v*30,50,6); }
  else if(kind==='block'){ c.fillStyle=T.a; c.fillRect(10,0,w-20,h); c.fillStyle='rgba(0,0,0,.25)'; c.fillRect(w-50,0,40,h); c.strokeStyle=v%2?T.c:T.edge; c.lineWidth=4; c.strokeRect(12,2,w-24,h); for(i=0;i<5;i++) for(j=0;j<Math.floor(h/36)-1;j++) if((i*7+j*3+v)%3){ c.fillStyle=(i+j+v)%5===0?T.c:T.b; c.fillRect(26+i*31,18+j*36,16,20); } }
  else { c.fillStyle='#5A3A2A'; c.fillRect(m-4,h-150,8,150); c.fillRect(m-34,h-142,68,7); c.fillStyle=T.c; c.fillRect(m-30,h-136,4,10); c.fillRect(m+26,h-136,4,10); }   /* telephone pole on the open highway */
  SIDE[key]=s; return s; }
/* cars seen from behind: body, cabin and rear window in flat tones */
var REAR={}, PIMG={}, PCAN={}, PTYPE=['sedan','hatch','pickup','suv','minivan','taxi','muscle','city','camper','haypickup','van','moto','super','lowrider','tuner','hotrod','caddy','limo','monster','buggy','sportbike','rally','charger','wsuv','icecream','taco','armored','news','pizza','sedan','hatch','suv','taxi','minivan'], PBIG=['truck','bus','tanker','tow','fire','ambulance','garbage','schoolbus','mixer','rv'], PFRONT=['sedan','hatch','pickup','suv'], DW={moto:27,sportbike:27,pizza:27,monster:58,fire:58,garbage:58,schoolbus:56,mixer:56,rv:56,ambulance:54,icecream:52,taco:56,armored:52,news:52,limo:52,city:44,bus:58,truck:54,tanker:54,tow:54,van:52};
/* painted cars (cars.js, cut from the approved sheet): each gets a soft ground shadow once. Until a picture has loaded, the code-drawn car below stands in. */
/* repaint: every pixel whose hue, saturation and lightness fall in a range gets a new hue (and saturation / lightness scale). One painted car or tree becomes many. */
function repaint(s,R,V){ var c=s.getContext('2d'), d, p, i, r, g, b, mx, mn, l, sa, h, q, t; try{ d=c.getImageData(0,0,s.width,s.height); }catch(e){ return; } p=d.data;
  function hue(t){ t=(t%1+1)%1; return t<1/6?mn+(mx-mn)*6*t:t<0.5?mx:t<2/3?mn+(mx-mn)*(2/3-t)*6:mn; }
  for(i=0;i<p.length;i+=4){ if(p[i+3]<8) continue; r=p[i]/255; g=p[i+1]/255; b=p[i+2]/255; mx=Math.max(r,g,b); mn=Math.min(r,g,b); l=(mx+mn)/2; if(mx===mn){ h=0; sa=0; } else { q=mx-mn; sa=l>0.5?q/(2-mx-mn):q/(mx+mn); h=mx===r?((g-b)/q+(g<b?6:0)):mx===g?(b-r)/q+2:(r-g)/q+4; h*=60; }
    if((R[0]<=R[1]?(h<R[0]||h>R[1]):(h<R[0]&&h>R[1]))||sa<R[2]||sa>R[3]||l<R[4]||l>R[5]) continue;
    h=(V.h==null?h+(V.dh||0):V.h)/360; sa=Math.min(1,sa*(V.s==null?1:V.s)); l=Math.min(0.97,l*(V.l==null?1:V.l)); mx=l<0.5?l*(1+sa):l+sa-l*sa; mn=2*l-mx; p[i]=hue(h+1/3)*255; p[i+1]=hue(h)*255; p[i+2]=hue(h-1/3)*255; }
  c.putImageData(d,0,0); }
var CARBODY={ sedan:[198,222,0.25,0.72,0.3,0.78], hatch:[338,12,0.45,1,0.12,0.8], pickup:[166,196,0.35,1,0.1,0.62], suv:[88,132,0.25,0.85,0.06,0.55], truck:[0,360,0,0.16,0.78,1], van:[0,360,0,0.16,0.78,1], muscle:[14,42,0.5,1,0.2,0.75], city:[186,214,0.4,1,0.3,0.8], bus:[345,12,0.45,1,0.12,0.8], haypickup:[166,196,0.35,1,0.1,0.62] },
    CARCOL=[ null, {h:2,s:1.15}, {h:26,s:1.2}, {h:46,s:1.25,l:1.08}, {h:128,s:0.9}, {h:215,s:0.1,l:1.5}, {h:232,s:0.25,l:0.5}, {h:328,s:1.1} ], BOXCOL=[ null, null, null, {h:46,s:6,l:0.9}, {h:190,s:6,l:0.9}, {h:330,s:6,l:0.92}, null, {h:130,s:5,l:0.9} ];
function painted(name,vr){ var A=window.SRCARS, im, key, b0; if(!A||!A[name]) return null;
  b0=name.replace('_f',''); if(!CARBODY[b0]||!(b0==='truck'||b0==='van'?BOXCOL:CARCOL)[vr||0]) vr=0;   /* v34: a car that is never repainted keeps ONE picture for all 8 colour numbers (it made 8 copies of the same picture, one stutter each) */
  key=name+'#'+(vr||0); if(PCAN[key]) return PCAN[key]; im=PIMG[name]; if(!im){ im=PIMG[name]=new Image(); im.src=A[name]; } if(!im.complete||!im.naturalWidth) return null;
  var s=document.createElement('canvas'), c, t=document.createElement('canvas'), base=name.replace('_f',''), V=base==='truck'||base==='van'?BOXCOL[vr||0]:CARCOL[vr||0]; t.width=im.naturalWidth; t.height=im.naturalHeight; t.getContext('2d').drawImage(im,0,0); if(V&&CARBODY[base]) repaint(t,CARBODY[base],V);
  s.width=t.width+12; s.height=t.height+8; c=s.getContext('2d'); c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(s.width/2,s.height-9,s.width/2-2,9,0,0,6.28); c.fill(); c.drawImage(t,6,0); s.dw=DW[base]||0; PCAN[key]=s; return s; }
function rear(kind,col,o){ var pn=kind==='me'?(myCar.sp||'me_'+myCar.id):kind==='truck'?PBIG[o?o.pk%PBIG.length:0]:kind==='cop'?'cop':kind==='front'?PFRONT[o?o.pk%4:0]+'_f':PTYPE[o?o.pk%PTYPE.length:0], pi=painted(pn,o&&kind!=='me'&&kind!=='cop'?o.pc:0); if(pi) return pi;
  var key=kind+col; if(REAR[key]) return REAR[key]; var s=document.createElement('canvas'), tr=kind==='truck', fr=kind==='front'; s.width=156; s.height=tr?200:126; var c=s.getContext('2d'), h=s.height, m=78;
  c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(m,h-8,72,9,0,0,6.28); c.fill();
  c.fillStyle='#0A0A12'; rr(c,8,h-40,26,34,6); c.fill(); rr(c,122,h-40,26,34,6); c.fill();
  if(tr){ c.fillStyle='#0B0718'; rr(c,10,4,136,h-22,8); c.fill(); c.fillStyle='#D8DDEA'; rr(c,15,9,126,h-56,5); c.fill(); c.fillStyle='#B4BBD0'; c.fillRect(76,9,4,h-56); c.fillRect(15,h-70,126,6); c.fillStyle=col; rr(c,15,h-48,126,24,4); c.fill(); c.fillStyle='#FF4B4B'; c.fillRect(20,h-44,22,12); c.fillRect(114,h-44,22,12); }
  else { var body=kind==='cop'?'#F1F4FA':col;
    c.fillStyle='#0B0718'; rr(c,6,h-86,144,70,14); c.fill(); c.beginPath(); c.moveTo(30,h-80); c.lineTo(44,h-122); c.lineTo(112,h-122); c.lineTo(126,h-80); c.fill();
    c.fillStyle=body; c.beginPath(); c.moveTo(35,h-82); c.lineTo(47,h-117); c.lineTo(109,h-117); c.lineTo(121,h-82); c.fill();
    c.fillStyle='#8FD0FF'; c.beginPath(); c.moveTo(43,h-84); c.lineTo(52,h-110); c.lineTo(104,h-110); c.lineTo(113,h-84); c.fill(); c.fillStyle='rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(52,h-110); c.lineTo(70,h-110); c.lineTo(58,h-84); c.lineTo(43,h-84); c.fill();
    c.fillStyle=body; rr(c,11,h-82,134,60,10); c.fill(); c.fillStyle='rgba(11,7,24,.22)'; rr(c,11,h-46,134,24,8); c.fill();
    if(kind==='me'){ c.fillStyle=col==='#F4F4FA'?'#FF3DB4':'#FFFFFF'; c.fillRect(60,h-117,12,8); c.fillRect(84,h-117,12,8); c.fillRect(60,h-82,12,36); c.fillRect(84,h-82,12,36); c.fillStyle='#0B0718'; rr(c,2,h-96,152,10,4); c.fill(); c.fillRect(22,h-90,8,12); c.fillRect(126,h-90,8,12); }
    if(kind==='cop'){ c.fillStyle='#14161C'; c.fillRect(11,h-64,134,16); c.fillStyle='#FF4B4B'; rr(c,52,h-130,24,10,3); c.fill(); c.fillStyle='#5C8BFF'; rr(c,80,h-130,24,10,3); c.fill(); }
    if(fr){ c.fillStyle='#FFF4C2'; rr(c,15,h-78,34,17,6); c.fill(); rr(c,107,h-78,34,17,6); c.fill(); c.fillStyle='#FFFFFF'; c.fillRect(20,h-74,16,6); c.fillRect(112,h-74,16,6); c.fillStyle='#0B0718'; rr(c,54,h-74,48,22,4); c.fill(); c.fillStyle='#3A3360'; for(var gi=0;gi<4;gi++) c.fillRect(58,h-70+gi*5,40,2); }
    else { c.fillStyle='#FF4B4B'; rr(c,16,h-76,30,13,4); c.fill(); rr(c,110,h-76,30,13,4); c.fill(); c.fillStyle='#FFB0B0'; c.fillRect(20,h-73,12,4); c.fillRect(114,h-73,12,4);
    c.fillStyle='#0B0718'; rr(c,56,h-44,44,14,3); c.fill(); c.fillStyle='#E8E8F0'; c.fillRect(62,h-41,32,8); } }
  REAR[key]=s; return s; }
var RBS=null, CFI=null;
function copFront(){ var A=window.SREXTRA; if(!A||!A.cop_f) return null; if(!CFI){ CFI=new Image(); CFI.src=A.cop_f; } return CFI.complete&&CFI.naturalWidth?CFI:null; }   /* sheet 15: the police car seen from the front, for the rear-view mirror */
function rbCar(){ var pi=painted('cop_side'); if(pi) return pi; if(RBS) return RBS; var s=RBS=document.createElement('canvas'), c; s.width=220; s.height=110; c=s.getContext('2d');
  c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(110,102,104,8,0,0,6.28); c.fill();
  c.fillStyle='#0B0718'; rr(c,4,44,212,50,14); c.fill(); c.beginPath(); c.moveTo(50,48); c.lineTo(72,12); c.lineTo(150,12); c.lineTo(176,48); c.fill();
  c.fillStyle='#F1F4FA'; rr(c,9,49,202,40,10); c.fill(); c.beginPath(); c.moveTo(57,50); c.lineTo(75,17); c.lineTo(147,17); c.lineTo(169,50); c.fill();
  c.fillStyle='#14161C'; c.fillRect(70,49,84,40); c.fillStyle='#8FD0FF'; c.beginPath(); c.moveTo(66,48); c.lineTo(79,22); c.lineTo(108,22); c.lineTo(108,48); c.fill(); c.beginPath(); c.moveTo(114,48); c.lineTo(114,22); c.lineTo(144,22); c.lineTo(160,48); c.fill();
  c.fillStyle='#0A0A12'; c.beginPath(); c.arc(50,90,19,0,6.28); c.arc(170,90,19,0,6.28); c.fill(); c.fillStyle='#B4BBD0'; c.beginPath(); c.arc(50,90,8,0,6.28); c.arc(170,90,8,0,6.28); c.fill();
  c.fillStyle='#FFE14D'; c.font='800 17px Inter,sans-serif'; c.textAlign='center'; c.fillText('POLICE',112,76); return s; }
function pX(x,s){ return 480+(x-480-camX)*s; }
/* the road bends and rolls: each stretch is cut into pieces that are straight, a left or right bend, or an S; hills work the same way.
   Only the picture changes. Lanes, hits and timing still run on a straight road. */
var RDN=62, RDS=30, RD0=5, rdX=new Float32Array(RDN), rdH=new Float32Array(RDN), rdC=new Float32Array(RDN), hdg=0, hdgPd=null, CURV=(prm.curv===undefined?1:+prm.curv)*0.0008, HILL=(prm.hill===undefined?1:+prm.hill)*0.085;
function rdCurv(z,n){ if(z<700) return 0; var m=Math.floor(z/2400), h=Math.imul(m*7+n*131+17,2654435761)>>>0, k=h%6, t=(z-m*2400)/2400, a=0.65+((h>>>8)%36)/100; if(m===0&&t<0.3) return 0;
  return k<2?0:k===2?-CURV*a*Math.pow(Math.sin(3.1416*t),2):k===3?CURV*a*Math.pow(Math.sin(3.1416*t),2):(k===4?1:-1)*CURV*a*Math.sin(6.2832*t)*Math.abs(Math.sin(3.1416*t)); }
function rdSlope(z,n){ if(z<500) return 0; var m=Math.floor(z/1900), h=Math.imul(m*13+n*71+5,2246822519)>>>0, k=h%5, t=(z-m*1900)/1900; return k<2?0:(k===2?-1:1)*HILL*Math.sin(6.2832*t)*(0.6+((h>>>9)%40)/100); }
function rdBuild(){ var r=S.r, i, x=0, dx=0, h=0, z, c=1e9, y, s0=rdSlope(r.pd,r.n)*0.6; rdX[RD0]=0; rdH[RD0]=0;
  for(i=RD0+1;i<RDN;i++){ z=r.pd+(i-RD0-0.5)*RDS; dx+=rdCurv(z,r.n)*RDS; x+=dx*RDS; h+=(rdSlope(z,r.n)-s0)*RDS; rdX[i]=x; rdH[i]=h; }
  x=0; dx=0; h=0; for(i=RD0-1;i>=0;i--){ z=r.pd-(RD0-i-0.5)*RDS; dx+=rdCurv(z,r.n)*RDS; x+=dx*RDS; h-=(rdSlope(z,r.n)-s0)*RDS; rdX[i]=x; rdH[i]=h; }
  for(i=0;i<RDN;i++){ y=HZ+(HC-rdH[i])*FOC/(i*RDS-150+CB); if(y<c) c=y; rdC[i]=c; }
  if(hdgPd!==null&&Math.abs(r.pd-hdgPd)<300) hdg+=rdCurv(r.pd,r.n)*(r.pd-hdgPd)*520; hdgPd=r.pd; }
function rdx(dd){ var f=(dd+150)/RDS, i; if(f<0) f=0; else if(f>RDN-1.001) f=RDN-1.001; i=f|0; f-=i; return rdX[i]+(rdX[i+1]-rdX[i])*f; }
function rdyr(dd){ var f=(dd+150)/RDS, i; if(f<0) f=0; else if(f>RDN-1.001) f=RDN-1.001; i=f|0; f-=i; return HZ+(HC-rdH[i]-(rdH[i+1]-rdH[i])*f)*FOC/(dd+CB); }
function rdc(dd){ var f=(dd+150)/RDS, i; if(f<0) f=0; else if(f>RDN-1.001) f=RDN-1.001; i=f|0; f-=i; return rdC[i]+(rdC[i+1]-rdC[i])*f; }
function rdy(dd){ var y=rdyr(dd), c=rdc(dd); return y<c?y:c; }   /* the ground's screen height at a distance, hidden behind any nearer crest */
var rqD=new Float32Array(48), rqY=new Float32Array(48), rqO=new Float32Array(48), rqS=new Float32Array(48);
/* batching (feel check v28 #2): between qBatch() and qFlush() every quad of one colour goes into one Path2D and is filled once,
   in the colour order given (then first use), instead of one fill per strip */
var QB=null;
function qBatch(cols){ QB={order:cols.slice(),P:{}}; }
function qFlush(){ var b=QB; QB=null; for(var i=0;i<b.order.length;i++){ var c=b.order[i]; if(b.P[c]){ cx.fillStyle=c; cx.fill(b.P[c]); } } }
function quad(x0,x1,dd0,dd1,col){ var s0, s1, o0, o1, i, n, d, g; if(QB){ g=QB.P[col]; if(!g){ g=QB.P[col]=new Path2D(); if(QB.order.indexOf(col)<0) QB.order.push(col); } } else { g=cx; cx.fillStyle=col; cx.beginPath(); }
  if(dd1-dd0<=70){ s0=FOC/(dd0+CB); s1=FOC/(dd1+CB); o0=rdx(dd0); o1=rdx(dd1); d=rdy(dd0); n=rdy(dd1); if(n>=d) return; g.moveTo(pX(x0+o0,s0),d); g.lineTo(pX(x1+o0,s0),d); g.lineTo(pX(x1+o1,s1),n); g.lineTo(pX(x0+o1,s1),n); }
  else { n=0; d=dd0; rqD[n++]=d; while(n<46){ d+=d<240?30:d<720?60:120; if(d>=dd1) break; rqD[n++]=d; } rqD[n++]=dd1;
    for(i=0;i<n;i++){ rqS[i]=FOC/(rqD[i]+CB); rqY[i]=rdy(rqD[i]); rqO[i]=rdx(rqD[i]); if(i) g.lineTo(pX(x0+rqO[i],rqS[i]),rqY[i]); else g.moveTo(pX(x0+rqO[i],rqS[i]),rqY[i]); }
    for(i=n-1;i>=0;i--) g.lineTo(pX(x1+rqO[i],rqS[i]),rqY[i]); }
  g.closePath(); if(!QB) cx.fill(); }
/* ================= CODE-BUILT SKIES (no image files) =================
   Everything above each scenery's painted horizon strip is drawn by code each frame: a colour fade, a sun or moon with a halo,
   layers of ink-outlined cartoon clouds that drift and slide as the car steers, twinkling stars, and one extra per sky
   (gulls, a shooting star, northern lights). Four skies: night, sunset, sunrise, cold dusk; each scenery is a colour variant of one.
   Reduce-motion freezes it. Clouds, sun and moon are built once into small canvases. */
var PSKY=1, PSKT=-9, PSC={};
var PSNIGHT={ g:[[0,'#070516'],[0.5,'#1C1050'],[1,'#6A1F78']], stars:[70,125], moon:1, shoot:1,
    L:[[3,100,128,130,210,18,24,4,0.04,'#34186A','#4A2484','#C0489A','#0B0520',0],[2,62,90,210,300,22,28,9,0.09,'#2E1560','#44207A','#D0509E','#0B0520',0]] },
  PSSET={ g:[[0,'#1B0D38'],[0.22,'#2C1352'],[0.42,'#5A1E78'],[0.58,'#A12F86'],[0.7,'#E0507E'],[0.8,'#FF8862'],[1,'#FFC069']], stars:[30,58], sun:['#FFB24E','#FFD86A','#FFF2B8','#FFC872',0.07,6], gulls:1,
    L:[[5,118,132,100,160,16,22,3,0.03,'#B0388A','#D9548E','#FFC27A','#4A1240',0],[3,90,108,160,230,24,32,7,0.07,'#6A2378','#8E3184','#FFA06E','#2A0D35',0],[2,62,80,230,310,30,40,12,0.12,'#3E1760','#5A2172','#FF7FA0','#150826',0]] };
var PSDEF={ city:PSNIGHT,
  getaway:{ g:[[0,'#0A0618'],[0.5,'#2A0E3C'],[1,'#7A1840']], stars:[60,125], moon:1, shoot:1,
    L:[[3,100,128,130,210,18,24,4,0.04,'#421648','#5E2058','#FF5A6A','#0B0514',0],[2,62,90,210,300,22,28,9,0.09,'#3A1242','#541C52','#FF6A70','#0B0514',0]] },
  forest:{ g:[[0,'#050E24'],[0.55,'#0F2E4A'],[1,'#1F5A5E']], stars:[90,130], moon:1, shoot:1,
    L:[[3,96,122,130,210,18,24,4,0.04,'#1E4266','#2E5C86','#8FC0DC','#040A16',1],[2,88,106,210,300,20,24,9,0.09,'#1C3C60','#2A5680','#A8D4EC','#040A16',1]] },
  coast:PSSET,
  desert:{ g:[[0,'#2A1650'],[0.4,'#7A2A70'],[0.68,'#E86A5A'],[1,'#FFB862']], stars:[18,50], sun:['#FF9E42','#FFC85A','#FFEAA8','#FFC06A',0.06,6],
    L:[[3,112,128,110,170,14,19,3,0.03,'#A03C78','#C8527C','#FFC27A','#4A1240',0],[2,74,96,190,270,22,28,8,0.08,'#6E2870','#94387C','#FFAA6A','#2A0D35',0]] },
  canyon:{ g:[[0,'#3A1235'],[0.45,'#8A2548'],[0.75,'#F0704A'],[1,'#FFB65A']], stars:[14,44], sun:['#FF8A3A','#FFB24E','#FFE08A','#FFA85A',0.07,6],
    L:[[3,84,100,120,180,15,20,3,0.03,'#7A2444','#A83450','#FFB06A','#3A0E24',0],[2,52,72,200,280,22,28,8,0.08,'#5A1838','#84284A','#FF9A5A','#2A0A1C',0]] },
  sunrise:{ g:[[0,'#34449A'],[0.35,'#6E74C4'],[0.62,'#E89AA8'],[0.8,'#FFC8A0'],[1,'#FFE8A8']], stars:[0,0], sun:['#FFE28A','#FFF2B0','#FFFFFF','#FFF0B0',0.08,24], gulls:1,
    L:[[4,112,124,90,150,12,16,3,0.03,'#F6DCEC','#FFC6D6','#FF9AB6','#8A62A8',0],[3,104,116,150,220,17,21,7,0.07,'#F0E4F6','#FFD2DE','#FF9EB4','#7A5A9A',0]] },
  snow:{ g:[[0,'#0A1238'],[0.5,'#1F3A78'],[1,'#8FB4E0']], stars:[60,110], moon:1, aurora:1,
    L:[[3,112,130,130,210,18,24,4,0.04,'#2A4680','#3C5E9C','#BCE0F4','#0A1230',1]] } };
function psTint(m,col){ var c=document.createElement('canvas'); c.width=m.width; c.height=m.height; var g=c.getContext('2d'); g.drawImage(m,0,0); g.globalCompositeOperation='source-in'; g.fillStyle=col; g.fillRect(0,0,c.width,c.height); return c; }
function psCloud(w,h,R,body,mid,rim,ink,up){ var P=4, m=document.createElement('canvas'), W2=Math.ceil(w+P*2), H2=Math.ceil(h*1.9+P*2), g, i, s=document.createElement('canvas'), sg, t, tg, n=6+Math.floor(R()*4), bot=H2-P, sgn=up?1:-1;
  m.width=s.width=W2; m.height=s.height=H2; g=m.getContext('2d'); g.fillStyle='#fff';
  for(i=0;i<n;i++){ var u=0.08+0.84*((i+R()*0.6)/n), bell=Math.sin(u*Math.PI), rr=h*(0.22+0.55*bell)*(0.8+R()*0.4), cxp=P+w*u, cyp=bot-rr*(0.55+R()*0.35); g.beginPath(); g.arc(cxp,cyp,rr,0,6.283); g.fill(); }
  for(i=0;i<5;i++){ var u2=0.15+0.7*(i+R())/5, r2=h*(0.18+R()*0.14)*(0.6+Math.sin(u2*Math.PI)*0.6); g.beginPath(); g.arc(P+w*u2,bot-r2*0.9,r2,0,6.283); g.fill(); }
  sg=s.getContext('2d'); var o=psTint(m,ink), d=[[-1.5,0],[1.5,0],[0,-1.5],[0,1.5]];
  for(i=0;i<d.length;i++) sg.drawImage(o,d[i][0],d[i][1]);
  sg.drawImage(psTint(m,body),0,0);
  t=psTint(m,mid); tg=t.getContext('2d'); tg.globalCompositeOperation='destination-out'; tg.drawImage(m,Math.round(h*0.08),sgn*Math.round(h*0.28)); sg.drawImage(t,0,0);
  t=psTint(m,rim); tg=t.getContext('2d'); tg.globalCompositeOperation='destination-out'; tg.drawImage(m,1,sgn*Math.max(2,Math.round(h*0.12))); sg.drawImage(t,0,0);
  return s; }
function psBuild(scen,bk){ var D=PSDEF[scen], R=rnd(7177+scen.length*31+scen.charCodeAt(0)), i, k, b=document.createElement('canvas'), g, P={D:D,L:[],st:[]};
  b.width=W; b.height=HZ+2; g=b.getContext('2d'); var gr=g.createLinearGradient(0,0,0,HZ); for(i=0;i<D.g.length;i++) gr.addColorStop(D.g[i][0],D.g[i][1]); g.fillStyle=gr; g.fillRect(0,0,W,HZ+2); P.base=b;
  for(i=0;i<D.L.length;i++){ var l=D.L[i], cl=[]; for(k=0;k<l[0];k++){ var w=l[3]+R()*(l[4]-l[3]), h=l[5]+R()*(l[6]-l[5]); cl.push({im:psCloud(w,h,R,l[9],l[10],l[11],l[12],l[13]), x:(k+R()*0.6)*(1500/l[0]), y:l[1]+R()*(l[2]-l[1])-h*1.9}); } P.L.push({v:l[7],p:l[8],cl:cl}); }
  for(i=0;i<D.stars[0];i++) P.st.push([R()*W,R()*D.stars[1],R()<0.25?3:2,R()*6.28,0.6+R()*1.6]);
  var su=document.createElement('canvas'), sc; su.width=su.height=128; sc=su.getContext('2d');
  if(D.sun){ sc.beginPath(); sc.arc(64,64,62,0,6.283); sc.clip(); sc.fillStyle=D.sun[0]; sc.fillRect(0,0,128,128); sc.fillStyle=D.sun[1]; sc.beginPath(); sc.arc(56,54,58,0,6.283); sc.fill(); sc.fillStyle=D.sun[2]; sc.beginPath(); sc.arc(46,34,22,0,6.283); sc.fill(); }
  else { sc.beginPath(); sc.arc(64,64,30,0,6.283); sc.clip(); sc.fillStyle='#D9CFA6'; sc.fillRect(0,0,128,128); sc.fillStyle='#FFF6D6'; sc.beginPath(); sc.arc(59,59,30,0,6.283); sc.fill(); sc.fillStyle='#E4D9AE'; sc.beginPath(); sc.arc(52,54,7,0,6.283); sc.fill(); sc.beginPath(); sc.arc(72,70,5,0,6.283); sc.fill(); sc.beginPath(); sc.arc(60,78,3.5,0,6.283); sc.fill(); sc.beginPath(); sc.arc(74,50,3,0,6.283); sc.fill(); }
  P.orb=su;
  if(D.aurora){ var au=document.createElement('canvas'), ag, agr; au.width=3; au.height=32; ag=au.getContext('2d'); agr=ag.createLinearGradient(0,0,0,32); agr.addColorStop(0,'rgba(120,255,210,0)'); agr.addColorStop(0.55,'rgba(90,240,180,.3)'); agr.addColorStop(0.88,'rgba(80,255,160,.7)'); agr.addColorStop(1,'rgba(200,255,225,.9)'); ag.fillStyle=agr; ag.fillRect(0,0,3,32); P.au=au; P.ab=document.createElement('canvas'); P.ab.width=240; P.ab.height=36; P.af=0; }
  var B=BACK[scen], bh=B[1], bw=Math.round(bk.naturalWidth*bh/bk.naturalHeight), tt=document.createElement('canvas'), tc; tt.width=bw; tt.height=bh; tc=tt.getContext('2d'); tc.drawImage(bk,0,0,bw,bh); tc.globalCompositeOperation='source-atop'; tc.globalAlpha=B[2]; tc.fillStyle=SKY[scen][0]; tc.fillRect(0,0,bw,bh); P.strip=tt;
  return P; }
function procSky(){ var r=S.r, scen=r.scen; if(!PSKY||!PSDEF[scen]) return false;
  var bk=backImg(scen); if(!bk) return false; var P=PSC[scen]||(PSC[scen]=psBuild(scen,bk)), D=P.D;
  var t=REDUCE?0:gt, i, k, l, c, x, q, ox=-120-camX*0.12, sx, sy, hd=REDUCE?0:hdg, hs=120*Math.tanh(hd/260);
  cx.drawImage(P.base,0,0);
  cx.fillStyle='#FFF4DA'; for(i=0;i<P.st.length;i++){ q=P.st[i]; cx.globalAlpha=0.35+0.65*Math.max(0,Math.sin(t*q[4]+q[3])); cx.fillRect(q[0],q[1],q[2],q[2]); } cx.globalAlpha=1;
  if(D.shoot&&!REDUCE){ var sp=(t%11)/0.7; if(sp<1){ var hx=760-sp*230+((Math.floor(t/11)*197)%300)-150, hy=24+sp*60; cx.strokeStyle='#FFF4DA'; cx.lineWidth=2; cx.globalAlpha=1-sp; cx.beginPath(); cx.moveTo(hx,hy); cx.lineTo(hx+46,hy-12); cx.stroke(); cx.globalAlpha=1; } }
  if(D.aurora){ if(P.af++%3===0){ var ac=P.ab.getContext('2d'); ac.clearRect(0,0,240,36); for(k=0;k<2;k++) for(x=0;x<240;x+=3){ var ax=x*4+k*40, wv=Math.sin(ax*0.011+t*0.35+k*2.1)+0.5*Math.sin(ax*0.027-t*0.5+k), ay=(58+k*26+wv*14)/4, ah=(34+18*Math.sin(ax*0.019+t*0.7+k*4)+k*8)/4; ac.globalAlpha=0.55+0.35*Math.sin(ax*0.006+t*0.4+k*3); ac.drawImage(P.au,x,ay-ah,3,ah); } } cx.drawImage(P.ab,0,0,W,144); }
  if(D.sun){ sx=480-camX*0.03-hs; sy=HZ-BACK[scen][1]+D.sun[5];
    cx.save(); cx.beginPath(); cx.rect(0,0,W,HZ); cx.clip(); cx.globalAlpha=D.sun[4]; cx.fillStyle='#FFE8B0'; cx.beginPath();
    for(i=0;i<9;i++){ var a=t*0.04+i*0.698, a2=a+0.16; cx.moveTo(sx,sy); cx.lineTo(sx+Math.cos(a)*700,sy+Math.sin(a)*700); cx.lineTo(sx+Math.cos(a2)*700,sy+Math.sin(a2)*700); cx.closePath(); } cx.fill(); cx.restore(); cx.globalAlpha=1;
    var pul=1+0.03*Math.sin(t*1.3); cx.fillStyle=D.sun[3]; cx.globalAlpha=0.12; cx.beginPath(); cx.arc(sx,sy,100*pul,0,6.283); cx.fill(); cx.globalAlpha=0.18; cx.beginPath(); cx.arc(sx,sy,80*pul,0,6.283); cx.fill(); cx.globalAlpha=1; cx.drawImage(P.orb,sx-64,sy-64); }
  else { sx=250-camX*0.03-hs; sy=84; cx.fillStyle='#FFF2C8'; cx.globalAlpha=0.07+0.015*Math.sin(t*1.1); cx.beginPath(); cx.arc(sx,sy,62,0,6.283); cx.fill(); cx.globalAlpha=0.1; cx.beginPath(); cx.arc(sx,sy,44,0,6.283); cx.fill(); cx.globalAlpha=1; cx.drawImage(P.orb,sx-64,sy-64); }
  for(k=0;k<P.L.length;k++){ l=P.L[k]; for(i=0;i<l.cl.length;i++){ c=l.cl[i]; x=((c.x-t*l.v-camX*l.p-hd*(0.3+l.p))%1500+1500)%1500-320; if(x>W) continue; cx.drawImage(c.im,Math.round(x),Math.round(c.y)); } }
  if(D.gulls&&!REDUCE){ var gp=(t%22)/22, gx=W+80-gp*(W+260); if(gp<0.95){ cx.strokeStyle='#22102E'; cx.lineWidth=2; cx.beginPath(); for(i=0;i<5;i++){ var bx=gx+[0,16,30,14,32][i], byy=78+[0,-7,-14,9,4][i]+Math.sin(t*1.7+i)*2, f=Math.sin(t*9+i*1.3)*3.5; cx.moveTo(bx-6,byy-f); cx.quadraticCurveTo(bx-3,byy-2,bx,byy); cx.quadraticCurveTo(bx+3,byy-2,bx+6,byy-f); } cx.stroke(); } }
  var sw=P.strip.width, shh=P.strip.height; ox=-((((120+camX*0.12+hd+sw*0.3)%(sw-1))+(sw-1))%(sw-1)); for(x=ox;x<W;x+=sw-1) cx.drawImage(P.strip,Math.round(x),HZ+2-shh);
  return true; }
var ASPH={ city:['#211D3A','#272248','#FF4FA3'], getaway:['#211D3A','#272248','#E8404A'], forest:['#1F2233','#262A3E','#E8404A'], coast:['#33304A','#3A3754','#E8404A'], desert:['#3A2F3E','#433647','#E8404A'], canyon:['#3B2B38','#453240','#E8404A'], sunrise:['#34303F','#3C3848','#E8404A'], snow:['#2A3246','#313A50','#3D8BFF'] };
function sidePut(list,arr,k,dd,x,sd,h,base){ var nm=arr[((k%arr.length)+arr.length)%arr.length]; if(nm) list.push({dd:dd,k:'side',x:x,sd:sd,nm:nm,m:h,kind:base,v:0}); }
var SPAN={ city:['neongate','gantry','footbridge','railbridge'], getaway:['gantry','overpass','footbridge'], coast:['bridge','gantry','footbridge'], desert:['overpass','gantry','railbridge'], canyon:['tunnel','railbridge','overpass'], forest:['covered','tunnel','overpass'], snow:['covered','tunnel','gantry'], sunrise:['gantry','overpass','bridge'] }, SPANGAP=2900, SPANW=250;   /* a gateway's opening is the road plus this much, so its legs stand clear of the kerbs */
var FLYS={ city:['blimp','newscopter','jet'], coast:['bannerplane','blimp'], desert:['balloon','jet'], canyon:['balloon','jet'], forest:['jet'], snow:['jet'], sunrise:['balloon','bannerplane'] }, FLYW={blimp:120,jet:130,balloon:44,bannerplane:150,newscopter:92,copter:128}, FLYV={jet:34,balloon:4,bannerplane:15,blimp:8,newscopter:13};
/* sky traffic: one flyer drifts over each stretch; a police helicopter hovers during any chase; fireworks go up at every flag */
function drawFly(){ var r=S.r, t=REDUCE?20:gt, hd=REDUCE?0:hdg, A=FLYS[r.scen], nm, im, w, h, x, y, k;
  if(S.cop){ im=prop('copter'); if(im){ w=FLYW.copter; h=w*im.height/im.width; x=560+Math.sin(t*0.6)*150; y=70+Math.sin(t*1.3)*6; cx.drawImage(im,x-w/2,y,w,h); } }
  else if(A){ nm=A[(r.n*5+((S.seed>>>0)%7))%A.length]; im=prop(nm); if(im){ w=FLYW[nm]; h=w*im.height/im.width; x=((t*FLYV[nm]+r.n*211+300-hd*0.5)%(W+420)+(W+420))%(W+420)-210; y=Math.max(70,118-h/2+((r.n*37)%24))+Math.sin(t*0.9)*3; cx.drawImage(im,x-w/2,y,w,h); } }
  var fwT=gt-(J.fw||-9); if((S.phase==='drive'&&r.L-r.pd<1000)||fwT<2.5||S.phase==='win'){ im=prop('fireworks'); if(im) for(k=0;k<2;k++){ var ph=REDUCE?0.8:((t*0.7+k*0.5)%1), sc=0.5+0.5*Math.min(1,ph*2.5); w=150*sc; h=w*im.height/im.width; cx.globalAlpha=REDUCE?0.9:Math.min(1,(1-ph)*2.2); cx.drawImage(im,(k?700:260)-w/2,168-h*0.7,w,h); } cx.globalAlpha=1; } }
/* between stretches: a slanted panel sweeps across after the flag, the scenery changes behind it, and the next stretch gets a name plate before the pit card */
var HAZNM={ice:'Ice patches',sand:'Sand drifts',oil:'Oil slicks',night:'Night driving',onc:'Oncoming traffic'};
function wipePanel(x0,x1){ var sl=150; cx.fillStyle='#14121C'; cx.beginPath(); cx.moveTo(x0+sl,0); cx.lineTo(x1+sl,0); cx.lineTo(x1,H); cx.lineTo(x0,H); cx.closePath(); cx.fill();
  cx.fillStyle='#FFD21F'; [x0,x1-16].forEach(function(x){ cx.beginPath(); cx.moveTo(x+sl,0); cx.lineTo(x+sl+16,0); cx.lineTo(x+16,H); cx.lineTo(x,H); cx.closePath(); cx.fill(); }); }
function drawWipe(){ var r=S.r, P=CFG.plan[r.n], k, e, np=CFG.plan.length;
  if(S.phase==='flag'&&S.pitT<0.42){ k=Math.min(1,1-S.pitT/0.42); if(REDUCE){ cx.globalAlpha=k; cx.fillStyle='#14121C'; cx.fillRect(0,0,W,H); cx.globalAlpha=1; } else { e=k*k*(3-2*k); wipePanel(-190,-190+e*(W+200)); } return; }
  if(S.phase!=='pit'||r.n<1||J.open==null) return; var t=gt-J.open; if(!(t>=0&&t<4)) return;
  if(t<0.42){ k=t/0.42; if(REDUCE){ cx.globalAlpha=1-k; cx.fillStyle='#14121C'; cx.fillRect(0,0,W,H); cx.globalAlpha=1; } else { e=k*k*(3-2*k); wipePanel(-190+e*(W+200),W+10); } }
  var a=Math.max(0,Math.min(1,(t-0.2)/0.25)), sl=REDUCE?0:(1-a)*(1-a)*-60, what=[]; if(a<=0) return;
  r.haz.forEach(function(h){ if(HAZNM[h]) what.push(HAZNM[h]); }); if(P.jam) what.push('Traffic jam'); if(P.works) what.push('Roadworks'); if(P.trucks) what.push('Trucks'); if(P.cop) what.push('Police roadblocks');
  stretchCard(a,sl,'STRETCH '+(r.n+1)+' OF '+np,P.cop?'The Getaway':SCN[r.scen].nm,what.length?'Ahead: '+what.join('  ·  '):''); }
/* the stretch card's words live in #sr-stretch (sharp page text); drawWipe shows it, draw() hides it on any frame drawWipe did not */
var SC={el:null,on:false,key:'',a:-1,sl:0,f:0};
function stretchCard(a,sl,k,n,w){ if(SIM) return; var el=SC.el||(SC.el=$('sr-stretch')); if(!el) return; SC.f=1;
  var key=k+'|'+n+'|'+w; if(key!==SC.key){ SC.key=key; el.querySelector('.k').textContent=k; el.querySelector('.n').textContent=n; el.querySelector('.w').textContent=w; }
  if(!SC.on){ SC.on=true; el.hidden=false; }
  if(Math.abs(a-SC.a)>0.01||Math.abs(sl-SC.sl)>0.5){ SC.a=a; SC.sl=sl; el.style.opacity=a.toFixed(3); el.querySelector('.tx').style.transform='translateX('+(sl*2).toFixed(1)+'px) rotate(-1.19deg)'; } }
function stretchEnd(){ if(SC.f){ SC.f=0; return; } if(SC.on){ SC.on=false; SC.a=-1; if(SC.el) SC.el.hidden=true; } }
function drawHeat(){ var r=S.r, k, mm=mult(); if(mm>1&&S.phase==='drive'&&VIEW==='chase'){ txt('×'+mm,938,92,'400 30px '+DF,'#FFD21F','right'); txt('answer streak',938,106,'700 11px '+IF,'#F2E9C0','right'); }
  /* v37 (retest #3): the clean-driving streak is on screen, so you can see what a crash would cost */
  if(S.phase==='drive'&&VIEW==='chase'){ var ck=r.gs.crashes===0?Math.min(4,(S.clean||0)+1):0; if(ck) { txt('CLEAN ×'+ck,938,mm>1?132:92,'900 18px '+IF,'#3DFFB0','right'); txt('+'+(CFG.clean*ck*mm).toLocaleString('en-US')+' at the flag',938,mm>1?147:107,'700 12px '+IF,'#C8F5E2','right'); } } if(r.n<1||CFG.plan[r.n].cop||S.phase!=='drive') return; var hc=S.cop, hk=hc?Math.min(1,hc.away/CFG.heat.away):(S.heat||0)/100, hl=hc?hc.heat:(S.heatLv||0); /* v35 (play-test: police heat hard to read): a bigger bar. In a chase it shows the whole escape: pull away (first 70%), then hold the lead (last 30%). */
  var hold=hc&&hc.gap>=CFG.copMax-1; if(hc) hk=hold?0.7+0.3*Math.min(1,hc.away/CFG.heat.away):0.7*Math.max(0,hc.gap)/(CFG.copMax-1);
  cx.fillStyle='rgba(8,8,14,.6)'; rr(cx,22,66,130,10,5); cx.fill(); if(hk>0.02){ cx.fillStyle=hc?'#3DE0FF':hk>0.75?'#FF4B4B':'#FFB23D'; rr(cx,22,66,Math.max(8,130*hk),10,5); cx.fill(); } if(hc){ cx.fillStyle='rgba(255,255,255,.7)'; cx.fillRect(22+130*0.7-1,63,2,16); }
  txt(hc?(hold?'Escape: hold it!':'Escape: pull away'):'Heat',22,94,'800 14px '+IF,hc?'#9BECFF':'#D8D4E6','left'); if(!hc) for(k=0;k<3;k++){ cx.fillStyle=k<hl?(k%2?'#5C8BFF':'#FF4B4B'):'rgba(255,255,255,.22)'; rr(cx,66+k*11,84,8,11,2); cx.fill(); } }
function drawChase(){ var r=S.r, T=SCN[r.scen], P=CFG.plan[r.n], K=SKY[r.scen], i, k, s, y, o, dd, near=ZN-CB, list=[], RW=NL*LW, nightOn=r.haz.indexOf('night')>=0;
  var pk=REDUCE?0:Math.max(0,1-(gt-J.punch)/0.3); focT=(REDUCE?300:(r.nitro>0?160:300-52*Math.min(1,car.v/CFG.V))-pk*22)*LENS; FOC+=(focT-FOC)*(pk>0?0.3:0.08); camX+=((car.x-480)*0.62-camX)*0.2;
  rdBuild(); if(!procSky()) cx.drawImage(sky(),-120-camX*0.12,0); drawFly();   /* skies.js draws the sky in code; the old flat sky stands in until the horizon strip has loaded */
  /* ground in bands that slide toward you, then the road, its neon edges and the lane dashes */
  var BL=46, k0=Math.floor((r.pd+near)/BL), k1=Math.floor((r.pd+FAR)/BL);   /* band length: long enough that dashes do not strobe at nitro speed */
  var gtop=Math.min(HZ,rdC[RDN-1]); cx.fillStyle=T.g; cx.fillRect(0,gtop,W,H-gtop);
  for(k=k1;k>=k0;k--){ if(((k>>1)&1)===0) continue; var a=Math.max(near,k*BL-r.pd), b=(k+1)*BL-r.pd, ya=rdy(a), yb=rdy(b); if(yb<ya){ cx.fillStyle=T.g2; cx.fillRect(0,yb,W,ya-yb+0.6); } }
  var GS=GRD[r.scen]||[], gi;
  if(r.scen==='coast'){ quad(-6000,RX-16-170,near,FAR,'#1F5A94'); for(k=k1;k>=k0;k--){ if(k%3) continue; var sa=Math.max(near,k*BL-r.pd), sb2=sa+14; quad(-6000,RX-16-176,sa,sb2,'rgba(190,225,245,.28)'); } quad(RX-16-178,RX-16-170,near,FAR,'#D6ECF2'); }
  for(gi=0;gi<GS.length;gi++){ quad(RX-16-GS[gi][1],RX-16-GS[gi][0],near,FAR,GS[gi][2]); quad(RX+RW+16+GS[gi][0],RX+RW+16+GS[gi][1],near,FAR,GS[gi][2]); }
  var AS=ASPH[r.scen]||ASPH.city; quad(RX-16,RX+RW+16,near,FAR,'#0B0718'); quad(RX,RX+RW,near,FAR,AS[0]);
  qBatch([AS[1],AS[2],'#F2F0F8','rgba(0,0,0,.2)','rgba(236,232,255,.7)','rgba(236,232,255,.5)']);
  for(k=k1;k>=k0;k--){ var a2=Math.max(near,k*BL-r.pd), b2=(k+1)*BL-r.pd; if(b2<=a2) continue; if(((k>>1)&1)===0) quad(RX,RX+RW,a2,b2,AS[1]); quad(RX-24,RX-13,a2,b2,(k&1)?AS[2]:'#F2F0F8'); quad(RX+RW+13,RX+RW+24,a2,b2,(k&1)?AS[2]:'#F2F0F8'); var hp=Math.imul(k+r.n*977,2654435761)>>>0; if(hp%7===0){ var plx=RX+((hp>>>4)%NL)*LW+10+((hp>>>9)%30); quad(plx,plx+34+((hp>>>12)%30),a2+8,Math.min(b2,a2+44),'rgba(0,0,0,.2)'); } if((k&1)===0) for(i=r.onc?2:1;i<NL;i++) quad(RX+LW*i-2.5,RX+LW*i+2.5,a2,b2,'rgba(236,232,255,.7)'); }
  if(r.scen==='city'||r.scen==='getaway'){ for(k=Math.floor((r.pd+near)/1440);k<=Math.floor((r.pd+FAR)/1440);k++){ var zd=k*1440+700-r.pd; if(zd>near+2&&zd<FAR) for(i=0;i<NL*4;i++) quad(RX+i*19+4,RX+i*19+14,zd,zd+36,'rgba(236,232,255,.5)'); } }   /* zebra crossings at city junctions */
  qFlush();
  for(i=0;i<NL;i++){ quad(RX+LW*i+13,RX+LW*i+23,near,FAR,'rgba(0,0,0,.13)'); quad(RX+LW*i+LW-23,RX+LW*i+LW-13,near,FAR,'rgba(0,0,0,.13)'); }   /* tyre wear down each lane */
  if(r.onc){ quad(RX+LW-6,RX+LW-2,near,FAR,'#FFD21F'); quad(RX+LW+2,RX+LW+6,near,FAR,'#FFD21F'); }
  quad(RX-11,RX-3,near,FAR,T.edge); quad(RX+RW+3,RX+RW+11,near,FAR,T.edge); quad(RX-8,RX-6,near,FAR,'rgba(255,255,255,.75)'); quad(RX+RW+6,RX+RW+8,near,FAR,'rgba(255,255,255,.75)');
  /* far haze: the road fades into the sky colour at the horizon */
  var hg=cx.createLinearGradient(0,HZ,0,HZ+46); hg.addColorStop(0,K[1]); hg.addColorStop(1,'rgba(0,0,0,0)'); cx.globalAlpha=0.75; cx.fillStyle=hg; cx.fillRect(0,HZ,W,46); cx.globalAlpha=1;
  /* flat things painted on the road: hazards, roadworks lane, the flag line */
  for(i=0;i<patches.length;i++){ var p=patches[i], d0=Math.max(near,p.d-r.pd), d1=p.d+p.len-r.pd, x0=RX+LW*p.l0, x1=RX+LW*(p.l1+1); if(d1<=near||d0>FAR||p.hit&&p.type!=='ice'&&p.type!=='sand'&&p.type!=='ramp') continue;
    if(p.type==='ice'){ quad(x0+5,x1-5,d0,d1,'rgba(170,226,255,.6)'); quad(x0+18,x0+24,d0,d1,'rgba(255,255,255,.7)'); }
    else if(p.type==='sand'){ quad(x0+4,x1-4,d0,d1,'#D9A866'); quad(x0+20,x1-40,d0+(d1-d0)*0.3,d0+(d1-d0)*0.45,'#B98548'); }
    else if(p.type==='oil'){ quad(x0+16,x1-16,d0,d1,'#07050F'); quad(x0+10,x1-10,d0+(d1-d0)*0.25,d0+(d1-d0)*0.75,'#07050F'); quad(x0+24,x0+38,d0+(d1-d0)*0.4,d0+(d1-d0)*0.6,'rgba(175,120,255,.75)'); }
    else if(p.type==='ramp'){ if(d0>near+4) list.push({dd:p.d-r.pd,k:'ramp',x:(x0+x1)/2,v:Math.floor(p.d)%2}); }
    else if(p.type==='pad'){ if(d0>near+4) list.push({dd:p.d-r.pd,k:'pad',x:(x0+x1)/2}); }
    else if(p.type==='shield') list.push({dd:p.d+p.len/2-r.pd,k:'shield',x:(x0+x1)/2}); }
  for(i=0;i<works.length;i++){ var w=works[i], lx=laneX(w.lane), wd0=w.d0-r.pd, wd1=w.d1-r.pd, dir=w.lane===0?1:-1; if(wd1<near||wd0-480>FAR) continue;
    if(w.rb){ if(wd0>near+10&&wd0<FAR){ list.push({dd:wd0,k:'rb',x:lx,ph:w.lane}); if(w.lane===(w.gap===0?1:0)){ var gx=laneX(w.gap); for(var q2=0;q2<4;q2++){ var gd=wd0-90-q2*150; if(gd>near+10) { quad(gx-6,gx+6,gd,gd+50,'rgba(61,255,176,.9)'); var sA=FOC/(gd+50+CB), sB=FOC/(gd+90+CB), oA=rdx(gd+50), oB=rdx(gd+90); cx.beginPath(); cx.moveTo(pX(gx-20+oA,sA),rdy(gd+50)); cx.lineTo(pX(gx+20+oA,sA),rdy(gd+50)); cx.lineTo(pX(gx+oB,sB),rdy(gd+90)); cx.closePath(); cx.fill(); } } } } continue; }
    for(var q=1;q<=3;q++){ var ad=wd0-q*140; if(ad>near+20&&ad<FAR){ quad(lx-6,lx+6,ad,ad+50,'rgba(255,225,77,.9)'); quad(lx+dir*2,lx+dir*26,ad+38,ad+56,'rgba(255,225,77,.9)'); } }
    if(wd1>near) quad(lx-LW/2+3,lx+LW/2-3,Math.max(near,wd0),Math.min(FAR,wd1),'rgba(11,7,24,.6)');
    if(wd0>near&&wd0<FAR) list.push({dd:wd0,k:'bar',x:lx,v:Math.floor(w.d0)%2});
    for(var cd=Math.max(wd0+60,near+30);cd<Math.min(wd1,FAR);cd+=90) list.push({dd:cd,k:'cone',x:lx+dir*(LW/2-7)}); }
  dd=r.L-r.pd; if(dd>near&&dd<FAR){ for(i=0;i<16;i++) for(k=0;k<2;k++) quad(RX+i*19,RX+i*19+19,Math.max(near,dd-19+k*19),dd+k*19,(i+k)%2?'#0B0718':'#F6F6F8'); list.push({dd:dd,k:'gate'}); }
  /* my headlights on the road */
  cx.globalAlpha=0.13; quad(car.x-34,car.x+34,20,70,'#FFF4C2'); quad(car.x-52,car.x+52,70,300,'#FFF4C2'); cx.globalAlpha=1;
  if(S.cop&&!REDUCE){ var sl0=FOC/CB; cx.fillStyle='rgba(255,246,200,.13)'; cx.beginPath(); cx.ellipse(pX(car.x+Math.sin(gt*1.1)*70,sl0),HZ+HC*sl0-6+Math.sin(gt*0.8)*10,150,30,0,0,6.283); cx.fill(); }
  if(gt-(J.draft||-9)<0.15&&!REDUCE){ for(k=0;k<5;k++){ var dq=40+((gt*520+k*74)%370); quad(car.x-30+k*3,car.x-27+k*3,dq,dq+46,'rgba(190,240,255,.5)'); quad(car.x+27-k*3,car.x+30-k*3,dq+20,dq+66,'rgba(190,240,255,.5)'); } }
  /* headlights only: the road past the beams goes dark, and far things fade in as they reach the light */
  if(nightOn){ var nb=HC*FOC/(330+CB), ng=cx.createLinearGradient(0,HZ,0,HZ+nb+40); ng.addColorStop(0,'rgba(4,3,14,.94)'); ng.addColorStop(0.7,'rgba(4,3,14,.88)'); ng.addColorStop(1,'rgba(4,3,14,0)'); cx.fillStyle=ng; cx.fillRect(0,HZ,W,nb+40); }
  /* standing things, far to near: roadside, stars, traffic */
  var j0=Math.floor((r.pd+near+40)/SIDEGAP), j1=Math.floor((r.pd+FAR)/SIDEGAP), kinds={tree:'tree',cactus:'cactus',block:'block',pine:'pine',palm:'palm',rock:'rock',grass:'pole'};
  for(k=j1;k>=j0;k--){ var hsh=(k*2654435761>>>0)%97, h2=Math.imul(k+r.n*131,2246822519)>>>0, base=T.deco==='palm'?'rock':kinds[T.deco];
    var LY=LAY[r.scen]||LAY.forest, e0=RX-16, e1=RX+RW+16;
    sidePut(list,LY.nL,k,k*SIDEGAP-r.pd,e0-LY.no,0,h2>>>3,base); sidePut(list,LY.nR,k,k*SIDEGAP-r.pd+120,e1+LY.no,1,h2>>>7,base);
    sidePut(list,LY.fL,k,k*SIDEGAP-r.pd+40,e0-LY.fo,0,h2>>>11,base); sidePut(list,LY.fR,k,k*SIDEGAP-r.pd+160,e1+LY.fo,1,h2>>>15,base); }
  for(k=Math.floor((r.pd+near+30)/110);k<=Math.floor((r.pd+900)/110);k++){ dd=k*110-r.pd; if(dd>near+12){ list.push({dd:dd,k:'post',x:RX-34}); list.push({dd:dd,k:'post',x:RX+RW+34}); } }
  var SP=SPAN[r.scen]; if(SP) for(k=Math.max(0,Math.floor((r.pd-200)/SPANGAP));k<=Math.floor((r.pd+FAR)/SPANGAP);k++){ var spd=k*SPANGAP+1500; dd=spd-r.pd; if(spd<r.L-500&&dd>-70&&dd<FAR) list.push({dd:dd,k:'span',nm:SP[(Math.imul(k+r.n*31+7,2654435761)>>>9)%SP.length]}); }
  for(i=0;i<stars.length;i++){ dd=stars[i].d-r.pd; if(dd>near+10&&dd<FAR) list.push({dd:dd,k:'star',o:stars[i]}); }
  for(i=0;i<traffic.length;i++){ o=traffic[i]; dd=o.d-o.len/2-r.pd; if(dd>near+6&&dd<FAR) list.push({dd:dd,k:'car',o:o});
      if(o.truck&&!o.on&&!o.jam&&!o.out&&dd>90&&dd<760&&r.nitro<=0) for(k=0;k<3;k++){ var sdd=dd-70-k*85; if(sdd>45) list.push({dd:sdd,k:'slip',x:o.x,v:k,far:(S.drafts||0)<3&&k===0?o:null}); } }
  /* wet-road light streaks on the night stretches: faint coloured reflections lying on the asphalt that slide toward the car */
  if(r.scen==='city'||r.scen==='getaway'||nightOn){ var WC=[ASPH[r.scen][2],'#3DE0FF','#FFD21F'], wz, wd, wx, wa; cx.globalCompositeOperation='lighter'; for(k=0;k<16;k++){ wz=(((k*0.0625+((k*7)%5)*0.013-r.pd/2600)%1)+1)%1; wd=130+wz*wz*1050; wx=RX+12+((k*97)%(RW-24)); wa=0.5*Math.min(1,wz*7)*(1-wz*0.85); if(wa<0.02) continue; cx.globalAlpha=wa; quad(wx-4,wx+4,wd,wd+45+wz*190,WC[k%3]); } cx.globalAlpha=1; cx.globalCompositeOperation='source-over'; }
  list.sort(function(u,v){ return v.dd-u.dd; });
  var camK=camX, clipOn=0; function items(behind){ for(i=0;i<=list.length;i++){ if(clipOn){ cx.restore(); clipOn=0; } camX=camK; if(i===list.length) break; var it=list[i]; if(it.k==='ramp'?(behind||it.dd<-40):(it.dd<-6)!==behind||(it.dd<-40&&(it.k==='star'||it.k==='shield'||it.k==='pad'||it.k==='cone'))||(it.dd<-110&&it.k==='post')) continue; s=FOC/(it.dd+CB); y=rdyr(it.dd); camX=camK-rdx(it.dd); var ccl=rdc(it.dd); if(y>ccl+1.5){ if(y>ccl+260*s) continue; cx.save(); cx.beginPath(); cx.rect(0,0,W,ccl+1); cx.clip(); clipOn=1; } if(it.dd>=FAR-2) continue; var X=pX(it.x||0,s), fade=Math.min(1,(FAR-it.dd)/(it.k==='side'||it.k==='span'?420:260)); fade=fade*fade*(3-2*fade);   /* never past the road's far end (a negative alpha is ignored by canvas, so those drew solid and then vanished), and a longer smooth fade so roadside things grow in instead of popping */ if(nightOn) fade=Math.max(it.k==='side'?0.12:0,Math.min(fade,(470-it.dd)/150));
    if(it.k==='side'){ var pvN=(PVAR[it.nm]||[0]).length, mp={ name:it.nm, vr:it.m%pvN, sc:FIXSZ[it.nm]?1:it.nm==='bush'||it.nm==='boulder'?1+((it.m>>3)%3)*0.2:0.86+((it.m>>3)%3)*0.12, flip:(it.m>>6)&1 }, im=prop(mp.name,mp.vr), k2=im?mp.sc:1; if(!im) im=side(it.kind,it.v); var sw=(im.lw||im.width)*0.72*s*k2, sh=(im.lh||im.height)*0.72*s*k2; if(im.lw&&sw>88*s) X+=(it.x<480?-1:1)*(sw/2-44*s); if(X+sw<0||X-sw>W) continue; cx.globalAlpha=fade*0.32; cx.fillStyle='#000'; if(sw<=88*s){ cx.beginPath(); cx.ellipse(X,y,sw*0.36,Math.max(1,sw*0.07),0,0,6.283); cx.fill(); } cx.globalAlpha=fade; if(im.lw&&mp.flip&&!FIXSZ[mp.name]){ cx.save(); cx.translate(X,0); cx.scale(-1,1); cx.drawImage(im,-sw/2,y-sh,sw,sh); cx.restore(); } else cx.drawImage(im,X-sw/2,y-sh,sw,sh); cx.globalAlpha=1; }
    else if(it.k==='post'){ var pw3=Math.max(1.5,4*s), ph3=26*s; cx.globalAlpha=Math.min(1,fade,(900-it.dd)/200); cx.fillStyle='#0B0718'; cx.fillRect(X-pw3/2-1,y-ph3-1,pw3+2,ph3+1); cx.fillStyle='#F2F0F8'; cx.fillRect(X-pw3/2,y-ph3,pw3,ph3); cx.fillStyle=it.x<480?'#FF4B4B':'#FFB23D'; cx.fillRect(X-pw3/2,y-ph3*0.82,pw3,ph3*0.26); cx.globalAlpha=1; }
    else if(it.k==='span'){ var gi=prop(it.nm); if(gi&&gi.op){ var gw=(RW+SPANW)/gi.op*s, gh=gw*gi.height/gi.width, gxc=pX(480,s)+(0.5-gi.oc)*gw; cx.globalAlpha=Math.max(0,Math.min(fade,(it.dd+70)/50)); cx.drawImage(gi,gxc-gw/2,y-gh+4*s,gw,gh); cx.globalAlpha=1; } }
    else if(it.k==='star'){ var st=it.o, X2=pX(st.x,s), rad=(st.gold?17:13)*s; if(st.gold) cx.drawImage(glow('rgba(255,225,77,.55)'),X2-rad*2,y-rad*3.2,rad*4,rad*4); cx.save(); cx.translate(X2,y-rad*1.2-Math.sin(gt*4+st.d)*3*s); cx.scale(s,s); drawStar(0,0,st.gold?17:13,st.gold?'#FFE14D':'#FFF8D6'); cx.restore(); }
    else if(it.k==='car'){ o=it.o; if(it.dd<-6) fade=Math.max(0,Math.min(1,(it.dd+135)/70)); var cim=rear(o.truck?'truck':o.on?'front':'traffic',o.col,o), cw=(cim.dw||(o.truck?54:50))*s, chh=cw*cim.height/cim.width, X3=pX(o.x,s); cx.globalAlpha=fade; var oaK=o.air>0&&!o.out?Math.sin(Math.PI*(1-o.air/CFG.air)):0;
      if(o.out){ cx.save(); cx.translate(X3,y-chh/2-(o.oy||0)*s); cx.rotate(o.rot); cx.drawImage(cim,-cw/2,-chh/2,cw,chh); cx.restore(); } else { cx.fillStyle='rgba(0,0,0,.34)'; cx.beginPath(); cx.ellipse(X3,y+1.5*s,cw*0.52*(1-oaK*0.4),cw*0.1*(1-oaK*0.4),0,0,6.283); cx.fill(); y-=oaK*60*s; cx.drawImage(cim,X3-cw/2,y-chh+3*s,cw,chh); var brk=!o.on&&o.v<o.v0-2; if(o.sw){ var aw=Math.max(12,cw*0.42), ax=X3+o.sw*cw*0.1, ay=y-chh-aw*0.9, ad=o.sw; cx.globalAlpha=REDUCE||Math.floor(gt*2.5)%2===0?1:0.35; cx.beginPath(); cx.moveTo(ax+ad*aw,ay); cx.lineTo(ax,ay-aw*0.75); cx.lineTo(ax,ay-aw*0.3); cx.lineTo(ax-ad*aw,ay-aw*0.3); cx.lineTo(ax-ad*aw,ay+aw*0.3); cx.lineTo(ax,ay+aw*0.3); cx.lineTo(ax,ay+aw*0.75); cx.closePath(); cx.fillStyle='#FFB23D'; cx.fill(); cx.lineWidth=Math.max(1,aw*0.16); cx.lineJoin='round'; cx.strokeStyle='#0B0718'; cx.stroke(); cx.globalAlpha=1; }
        if(o.sw&&Math.floor(gt*2.5)%2===0){ cx.fillStyle='#FFB23D'; cx.beginPath(); cx.arc(X3+o.sw*cw*0.4,y-chh*0.42,Math.max(2,cw*0.09),0,6.283); cx.fill(); cx.drawImage(glow('rgba(255,178,61,.9)'),X3+o.sw*cw*0.4-cw*0.3,y-chh*0.42-cw*0.3,cw*0.6,cw*0.6); } if(cim.dw&&cim.dw<30&&!o.on){ cx.drawImage(glow('rgba(255,255,255,.5)'),X3-cw*1.1,y-chh*1.1,cw*2.2,chh*1.3); cx.drawImage(cim,X3-cw/2,y-chh+3*s,cw,chh); brk=1; } cx.drawImage(glow(o.on?'rgba(255,244,194,.5)':brk?'rgba(255,40,40,.9)':'rgba(255,60,60,.45)'),X3-cw*0.62,y-chh*(brk?0.75:0.9),cw*1.24,chh*(brk?0.8:1.1)); } cx.globalAlpha=1; }
    else if(it.k==='bar'&&prop('barrier')){ var bi=it.v&&prop('barrels')||prop('barrier'), bw2=(LW-6)*s, bh2=bw2*bi.height/bi.width; cx.drawImage(bi,X-bw2/2,y-bh2+2*s,bw2,bh2); }
    else if(it.k==='ramp'){ /* drawn in code as one solid wedge in the road's own perspective, so it never flips or changes angle as the lane crosses the middle of the screen */
        var rw2=(LW-4)*s, s9=FOC/(it.dd+70+CB), yg=rdyr(it.dd+70), Xb=480+(it.x-480-(camK-rdx(it.dd+70)))*s9, wb2=(LW-4)*s9, yt=yg-30*s9, INK='#0B0718', lw9=Math.max(1,2.4*s), q;
        function rpoly(pts,fill){ cx.beginPath(); for(q=0;q<pts.length;q+=2){ if(q) cx.lineTo(pts[q],pts[q+1]); else cx.moveTo(pts[q],pts[q+1]); } cx.closePath(); cx.fillStyle=fill; cx.fill(); cx.lineWidth=lw9; cx.lineJoin='round'; cx.strokeStyle=INK; cx.stroke(); }
        cx.fillStyle='rgba(0,0,0,.3)'; cx.beginPath(); cx.ellipse(Xb,yg+1*s9,wb2*0.62,5*s9,0,0,6.28); cx.fill();
        rpoly([X-rw2/2,y, Xb-wb2/2,yg, Xb-wb2/2,yt],'#4A4560'); rpoly([X+rw2/2,y, Xb+wb2/2,yg, Xb+wb2/2,yt],'#4A4560');
        rpoly([X-rw2/2,y, X+rw2/2,y, Xb+wb2/2,yt, Xb-wb2/2,yt],it.v?'#FF7A3D':'#FFB23D');
        cx.fillStyle=INK; for(k=0;k<2;k++){ var f0=0.2+k*0.36, f1=f0+0.2, f2=f0+0.12, ya=y+(yt-y)*f0, yb9=y+(yt-y)*f1, yc=y+(yt-y)*f2, yd=y+(yt-y)*(f1+0.12), xa=X+(Xb-X)*f0, xb9=X+(Xb-X)*f1, xc=X+(Xb-X)*f2, xd=X+(Xb-X)*(f1+0.12), wa=(rw2+(wb2-rw2)*f0)*0.32, wc=(rw2+(wb2-rw2)*f2)*0.32;
          cx.beginPath(); cx.moveTo(xa-wa,ya); cx.lineTo(xb9,yb9); cx.lineTo(xa+wa,ya); cx.lineTo(xc+wc,yc); cx.lineTo(xd,yd); cx.lineTo(xc-wc,yc); cx.closePath(); cx.fill(); }
        cx.strokeStyle='#FFF4C2'; cx.lineWidth=Math.max(1,3*s9); cx.beginPath(); cx.moveTo(Xb-wb2/2+3*s9,yt+2.5*s9); cx.lineTo(Xb+wb2/2-3*s9,yt+2.5*s9); cx.stroke(); }
      else if(it.k==='slip'){ /* the slipstream behind a truck, drawn on the road so the drafting rule can be seen */
        var sw9=(LW-26)*s, sS=FOC/(it.dd+34+CB), sY=rdyr(it.dd+34), sX=480+(it.x-480-(camK-rdx(it.dd+34)))*sS, sW=(LW-26)*sS, sm=sY+(y-sY)*0.45, smx=sX+(X-sX)*0.45, smw=sW+(sw9-sW)*0.45;
        if(sY<y){ cx.globalAlpha=(REDUCE?0.5:0.3+0.25*Math.sin(gt*5-it.v*1.1))*Math.min(1,fade); cx.fillStyle='#3DE0FF'; cx.beginPath(); cx.moveTo(X-sw9/2,y); cx.lineTo(sX,sm); cx.lineTo(X+sw9/2,y); cx.lineTo(smx+smw/2,sm); cx.lineTo(sX,sY); cx.lineTo(smx-smw/2,sm); cx.closePath(); cx.fill(); cx.globalAlpha=1; } }
      else if(it.k==='pad'){ /* drawn in code flat on the road in the road's own perspective (like the ramp), so it never tilts or flips */
        var pw2=(LW-10)*s, sP=FOC/(it.dd+60+CB), yP=rdyr(it.dd+60), XP=480+(it.x-480-(camK-rdx(it.dd+60)))*sP, wP=(LW-10)*sP, pk2;
        if(yP<y){ if(!REDUCE) cx.drawImage(glow('rgba(61,224,255,.45)'),X-pw2*0.75,yP-(y-yP)*0.5,pw2*1.5,(y-yP)*2);
        cx.beginPath(); cx.moveTo(X-pw2/2,y); cx.lineTo(X+pw2/2,y); cx.lineTo(XP+wP/2,yP); cx.lineTo(XP-wP/2,yP); cx.closePath(); cx.fillStyle='#10202E'; cx.fill(); cx.lineJoin='round'; cx.lineWidth=Math.max(1.5,3.2*s); cx.strokeStyle='#3DE0FF'; cx.stroke();
        cx.fillStyle='#3DE0FF'; for(k=0;k<3;k++){ pk2=REDUCE?k/3:((k/3+gt*0.9)%1); var g0=0.06+pk2*0.62, g1=g0+0.2, g2=g0+0.1, g3=g1+0.1, ya2=y+(yP-y)*g0, yb3=y+(yP-y)*g1, yc2=y+(yP-y)*g2, yd2=y+(yP-y)*g3, xa2=X+(XP-X)*g0, xb3=X+(XP-X)*g1, xc2=X+(XP-X)*g2, xd2=X+(XP-X)*g3, wa2=(pw2+(wP-pw2)*g0)*0.34, wc2=(pw2+(wP-pw2)*g2)*0.34;
          cx.globalAlpha=REDUCE?1:Math.min(1,pk2*5,(1-pk2)*5); cx.beginPath(); cx.moveTo(xa2-wa2,ya2); cx.lineTo(xb3,yb3); cx.lineTo(xa2+wa2,ya2); cx.lineTo(xc2+wc2,yc2); cx.lineTo(xd2,yd2); cx.lineTo(xc2-wc2,yc2); cx.closePath(); cx.fill(); } cx.globalAlpha=1; } }
      else if(it.k==='cone'&&prop('cone')){ var ci=prop('cone'), ch2=24*s, cw2=ch2*ci.width/ci.height; cx.drawImage(ci,X-cw2/2,y-ch2+1.5*s,cw2,ch2); }
    else if(it.k==='bar'){ var bw=(LW-8)*s, bh=26*s; cx.fillStyle='#0B0718'; cx.fillRect(X-bw/2-2,y-bh-2,bw+4,bh+2); cx.fillStyle='#FFB23D'; cx.fillRect(X-bw/2,y-bh,bw,bh*0.55); cx.fillStyle='#0B0718'; for(k=0;k<4;k++) cx.fillRect(X-bw/2+bw*(0.06+k*0.25),y-bh,bw*0.1,bh*0.55); cx.fillRect(X-bw/2+2*s,y-bh*0.45,4*s,bh*0.45); cx.fillRect(X+bw/2-6*s,y-bh*0.45,4*s,bh*0.45); }
    else if(it.k==='rb'){ var rim=rbCar(), rw=(LW+10)*s, rh=rw*rim.height/rim.width, fl=(Math.floor(gt*2)+it.ph)%2; cx.globalAlpha=Math.min(1,fade*1.5); cx.drawImage(rim,X-rw/2,y-rh+2*s,rw,rh); cx.drawImage(glow(fl?'rgba(255,60,60,.85)':'rgba(70,120,255,.85)'),X-rw*0.3,y-rh*1.45,rw*0.6,rw*0.6); cx.fillStyle=fl?'#FF4B4B':'#5C8BFF'; cx.fillRect(X-rw*0.09,y-rh*0.98,rw*0.18,rh*0.1); cx.globalAlpha=1; }
    else if(it.k==='cone'){ cx.fillStyle='#FF7A3D'; cx.beginPath(); cx.moveTo(X-6*s,y); cx.lineTo(X,y-18*s); cx.lineTo(X+6*s,y); cx.fill(); cx.fillStyle='#fff'; cx.fillRect(X-3*s,y-10*s,6*s,3*s); }
    else if(it.k==='shield'){ var sr=16*s; cx.drawImage(glow('rgba(61,224,255,.6)'),X-sr*2,y-sr*3.4,sr*4,sr*4); cx.fillStyle='#3DE0FF'; cx.strokeStyle='#0B0718'; cx.lineWidth=2.5*s; cx.beginPath(); cx.moveTo(X,y-sr*2.5); cx.lineTo(X+sr,y-sr*2.1); cx.lineTo(X+sr*0.8,y-sr*0.9); cx.lineTo(X,y-sr*0.3); cx.lineTo(X-sr*0.8,y-sr*0.9); cx.lineTo(X-sr,y-sr*2.1); cx.closePath(); cx.fill(); cx.stroke(); }
    else if(it.k==='gate'&&prop('arch')){ var ai=prop('arch'), al=pX(RX-80,s), ar=pX(RX+RW+80,s), ah=(ar-al)*0.78; cx.drawImage(ai,al,y-ah+4*s,ar-al,ah); if(s>0.42){ cx.fillStyle='#fff'; cx.font='800 '+Math.round(22*s)+'px '+WF; cx.textAlign='center'; cx.fillText(P.cop?'STATE LINE':'FLAG '+(r.n+1),(al+ar)/2,y-ah+ah*0.155); } }
    else if(it.k==='gate'){ var gl=pX(RX-22,s), gr=pX(RX+RW+22,s), gh=150*s, th=30*s; cx.fillStyle='#0B0718'; cx.fillRect(gl-5*s,y-gh,10*s,gh); cx.fillRect(gr-5*s,y-gh,10*s,gh); cx.fillRect(gl-5*s,y-gh,gr-gl+10*s,th); cx.fillStyle=P.cop?'#FFE14D':T.edge; cx.fillRect(gl,y-gh+3*s,gr-gl,th-6*s);
      if(s>0.5){ cx.fillStyle='#0B0718'; cx.font='800 '+Math.round(20*s)+'px '+WF; cx.textAlign='center'; cx.fillText(P.cop?'STATE LINE':'FLAG '+(r.n+1),(gl+gr)/2,y-gh+th*0.74); } } } }
  items(false);
  if(S.cop&&!REDUCE) copTint();
  /* my car: nitro flames, the car (it leans into lane changes), the shield, sparks */
  s=FOC/CB; y=HZ+HC*s; var mx=pX(car.x,s), mim=rear('me',myCar.c), mw=(mim.dw||52)*s, mh=mw*mim.height/mim.width, tilt=Math.max(-0.1,Math.min(0.1,(laneX(r.lane)-car.x)*0.0036+(car.vx||0)*0.0003))+(REDUCE?0:rdCurv(r.pd,r.n)*48*Math.min(1,car.v/CFG.V)), airK=r.air>0?Math.sin(Math.PI*(1-r.air/CFG.air)):0, blink=gt<inv&&!(r.air>0)&&Math.floor(gt*8)%2;
  cx.fillStyle='rgba(0,0,0,.36)'; cx.beginPath(); cx.ellipse(mx,y+1,mw*0.52*(1-airK*0.45),mw*0.1*(1-airK*0.45),0,0,6.28); cx.fill(); if(airK>0) y-=airK*130;
  var nfl=r.nitro>0, nEnd=nfl&&r.nitro<0.7, aft=!nfl&&r.gear===5&&S.phase==='drive'&&r.stall<=0;
  cx.save(); cx.translate(mx,y+4); cx.rotate(tilt+(r.stall>0?Math.sin(gt*30)*0.12:0)); if(!REDUCE) cx.transform(1,0,-tilt*1.3,1,0,0); if(blink) cx.globalAlpha=0.45; var braking=brakeK<0.97||r.stall>0||r.bog>0||car.v<(car.pv||0)-0.3; car.pv=car.v; var sq=REDUCE?0:Math.max(0,1-(gt-J.squat)/0.2), bob=0; cx.scale((1+sq*0.07)*(1+airK*0.22),(1-sq*0.09)*(1+airK*0.22)); cx.drawImage(mim,-mw/2,-mh+bob,mw,mh); if(braking&&!(r.air>0)){ var bg=glow('rgba(255,40,40,.95)'); cx.drawImage(bg,-mw*0.5,-mh*0.66,mw*0.4,mh*0.5); cx.drawImage(bg,mw*0.1,-mh*0.66,mw*0.4,mh*0.5); } if(nfl||aft){ for(var fq=-1;fq<=1;fq+=2){ var fxx=fq*mw*0.2, fy=-mh*0.1, fl2=mh*(aft?0.16+(REDUCE?0.05:Math.random()*0.12):0.55+(REDUCE?0.1:Math.random()*0.3)), fw=mw*(aft?0.055:0.085); cx.drawImage(glow(nEnd?'rgba(255,150,40,.85)':'rgba(61,224,255,.8)'),fxx-fw*3,fy-fw*2,fw*6,fl2*1.5); cx.fillStyle='#0B0718'; cx.beginPath(); cx.moveTo(fxx-fw-2,fy); cx.quadraticCurveTo(fxx-fw*1.5-2,fy+fl2*0.5,fxx,fy+fl2+4); cx.quadraticCurveTo(fxx+fw*1.5+2,fy+fl2*0.5,fxx+fw+2,fy); cx.fill(); cx.fillStyle=nEnd?'#FF9A2A':'#3DE0FF'; cx.beginPath(); cx.moveTo(fxx-fw,fy); cx.quadraticCurveTo(fxx-fw*1.4,fy+fl2*0.5,fxx,fy+fl2); cx.quadraticCurveTo(fxx+fw*1.4,fy+fl2*0.5,fxx+fw,fy); cx.fill(); cx.fillStyle='#F4FDFF'; cx.beginPath(); cx.moveTo(fxx-fw*0.5,fy); cx.quadraticCurveTo(fxx-fw*0.6,fy+fl2*0.3,fxx,fy+fl2*0.55); cx.quadraticCurveTo(fxx+fw*0.6,fy+fl2*0.3,fxx+fw*0.5,fy); cx.fill(); } } cx.restore(); if(airK>0) y+=airK*130;
  var sKeep=s, yKeep=y; items(true); s=sKeep; y=yKeep;   /* anything you have passed is closer to the camera than your car */
  var wh=(gt-J.whoosh)/0.28; if(wh>=0&&wh<1&&!REDUCE){ var wx=pX(J.whooshX,s), wdir=J.whooshX<car.x?-1:1; cx.globalAlpha=0.55*(1-wh); cx.fillStyle='#FFFFFF'; for(i=0;i<3;i++) cx.fillRect(wx-18+i*18*wdir,y-mh*(0.25+i*0.22)+wh*120,6,90+i*20); cx.globalAlpha=1; }
  if(S.shield){ /* bumper shield: a cel-shaded glass bubble, ink rim, cyan glow and one glossy highlight; it breathes slowly (off with reduce-motion) */
    var sbr=REDUCE?1:1+Math.sin(gt*2.4)*0.025, sx=mw*0.64*sbr, sy=mh*0.62*sbr, scy=y-mh*0.45; cx.save();
    cx.drawImage(glow('rgba(61,224,255,.35)'),mx-sx*1.25,scy-sy*1.25,sx*2.5,sy*2.5);
    cx.beginPath(); cx.ellipse(mx,scy,sx,sy,0,0,6.28); cx.fillStyle='rgba(61,224,255,.13)'; cx.fill(); cx.lineWidth=6; cx.strokeStyle='#0B0718'; cx.stroke(); cx.lineWidth=3; cx.strokeStyle='#3DE0FF'; cx.stroke();
    cx.beginPath(); cx.ellipse(mx,scy,sx-7,sy-7,0,Math.PI*0.1,Math.PI*0.9); cx.strokeStyle='rgba(30,143,200,.7)'; cx.lineWidth=4; cx.stroke();
    cx.beginPath(); cx.ellipse(mx,scy,sx-9,sy-9,0,Math.PI*1.12,Math.PI*1.42); cx.strokeStyle='rgba(255,255,255,.85)'; cx.lineWidth=5; cx.lineCap='round'; cx.stroke(); cx.restore(); }
  for(i=0;i<parts.length;i++){ var pt=parts[i], ps=FOC/(Math.max(near+4,pt.d-r.pd)+CB); cx.globalAlpha=Math.min(1,pt.t*4); cx.fillStyle=pt.c; var pz2=Math.max(2,1.7*ps); cx.beginPath(); cx.arc(pX(pt.x,ps),HZ+(HC-14)*ps,pz2,0,6.283); cx.fill(); } cx.globalAlpha=1;
  /* speed streaks from the vanishing point on nitro */
  if(!REDUCE&&S.phase==='drive'&&r.nitro>0){ cx.strokeStyle='rgba(255,255,255,.35)'; cx.lineWidth=2; for(i=0;i<16;i++){ var an=i*0.3927+0.2, t0=((gt*2.2+i*0.37)%1), r0=120+t0*420; cx.beginPath(); cx.moveTo(480+Math.cos(an)*r0,HZ+Math.sin(an)*r0*0.7); cx.lineTo(480+Math.cos(an)*(r0+70),HZ+Math.sin(an)*(r0+70)*0.7); cx.stroke(); } }
  ST(1,0,0,1,0,0);   /* HUD from here on: it never shakes */
  /* the police ride in the rear-view mirror: the closer they are, the bigger they get */
  var c=S.cop; if(c){ var mk=1-Math.max(0,Math.min(1,c.gap/CFG.copMax)), mxx=292, my=60, on=Math.floor(gt*2)%2, cs=0.35+mk*0.75; cx.fillStyle='#0B0718'; rr(cx,mxx-104,my-36,208,72,16); cx.fill(); cx.fillStyle='#1B1838'; rr(cx,mxx-98,my-30,196,60,12); cx.fill();
    cx.save(); cx.beginPath(); rr(cx,mxx-98,my-30,196,60,12); cx.clip(); cx.fillStyle='#2A2450'; cx.fillRect(mxx-98,my+4,196,30); cx.translate(mxx,my+12); cx.scale(cs,cs);
    cx.drawImage(glow(on?'rgba(255,60,60,.8)':'rgba(70,120,255,.8)'),-58,-62,60,60); cx.drawImage(glow(on?'rgba(70,120,255,.8)':'rgba(255,60,60,.8)'),-2,-62,60,60);
    var cfi=copFront(); if(cfi){ cx.drawImage(cfi,-46,-50,92,92*cfi.height/cfi.width); } else { cx.fillStyle='#0B0718'; rr(cx,-36,-30,72,50,8); cx.fill(); cx.fillStyle='#F1F4FA'; rr(cx,-33,-10,66,27,6); cx.fill(); cx.fillStyle='#14161C'; cx.fillRect(-33,2,66,8); cx.fillStyle='#8FD0FF'; rr(cx,-25,-27,50,17,4); cx.fill(); cx.fillStyle='#FFF4C2'; cx.fillRect(-30,-6,12,6); cx.fillRect(18,-6,12,6);
    cx.fillStyle=on?'#FF4B4B':'#5C8BFF'; cx.fillRect(-16,-35,15,7); cx.fillStyle=on?'#5C8BFF':'#FF4B4B'; cx.fillRect(1,-35,15,7); } cx.restore(); txt(c.gap<70?'Right behind you!':'Police',mxx,my+54,'800 15px '+IF,c.gap<70?'#FF7A7A':'#C6B8F0');
    /* right behind you: the police car pulls up alongside from the bottom of the screen */
    var near2=Math.max(0,1-c.gap/95), ramK=Math.max(0,1-(gt-J.ram)/0.35); if(near2>0||ramK>0){ var pim=rear('cop',''), sd2=r.lane>=NL-1?-1:1, ps2=s*1.18, pw=52*ps2, ph2=pw*pim.height/pim.width, px2=pX(car.x+sd2*(LW+8)*(1-ramK*0.5),s), py2=y+70+(1-Math.max(near2,ramK))*230;
      cx.drawImage(glow(on?'rgba(255,60,60,.8)':'rgba(70,120,255,.8)'),px2-pw*0.5,py2-ph2*1.25,pw,pw*0.7); cx.drawImage(pim,px2-pw/2,py2-ph2,pw,ph2); } }
  /* nitro: cool blue edges; top gear: thin wind streaks */
  if(r.nitro>0&&S.phase==='drive'){ var vg=cx.createRadialGradient(480,300,260,480,300,560); vg.addColorStop(0,'rgba(61,224,255,0)'); vg.addColorStop(1,r.nitro<0.7?'rgba(255,150,40,'+(REDUCE?0.3:0.22+0.14*Math.sin(gt*15)).toFixed(2)+')':'rgba(61,224,255,.22)');   /* v38: the last 0.7 s of nitro glows orange and pulses (2.4/s), so its end is no surprise */ cx.fillStyle=vg; cx.fillRect(0,0,W,H); }
  /* the speed lines stay on during nitro, where they turn cyan and thicken */
  if(!REDUCE&&S.phase==='drive'&&car.v>CFG.V*0.6){ var nOn=r.nitro>0, sk=nOn?1:Math.min(1,(car.v/CFG.V-0.6)/0.4), nS=nOn?18:6+Math.round(sk*6); cx.strokeStyle=nOn?'rgba(160,240,255,.3)':'rgba(255,255,255,'+(0.06+sk*0.1).toFixed(2)+')'; cx.lineWidth=nOn?2.5:2; for(i=0;i<nS;i++){ var an5=i*6.283/nS+0.4, t5=((gt*(1.4+sk)+i*0.41)%1), r5=330+t5*330; cx.beginPath(); cx.moveTo(480+Math.cos(an5)*r5,HZ+Math.sin(an5)*r5*0.7); cx.lineTo(480+Math.cos(an5)*(r5+46+sk*50),HZ+Math.sin(an5)*(r5+46+sk*50)*0.7); cx.stroke(); }
    }
  drawHeat(); drawWipe();
  if(r.cc>=2&&S.phase==='drive') txt('×'+Math.min(r.cc,5)+' combo',mx+(r.lane>=NL-1?-150:150),y-mh*0.7,'800 28px '+WF,r.cc>=5?'#FFE14D':'#3DFFB0');
  spacePrompt(mx,y-mh-18);
  bar(); if(S.phase==='lights') lamp(); }
/* v35 (ChatGPT play-test 2026-12-13): Space shifts, fires nitro and launches, and players could not tell which one it would do.
   A big prompt over the car now says what Space does right now. */
function spacePrompt(x,y){ var r=S.r; if(S.phase!=='drive'||r.stall>0) return; var z=pz(), can=r.gear<r.maxGear, rpm=Math.max(0,r.rpm), inZ=can&&rpm>=z&&rpm<=CFG.PZEND, nit=S.boost>=100&&r.nitro<=0, t, c;
  if(inZ) { t=nit?'SPACE: SHIFT + NITRO!':'SPACE: SHIFT!'; c='#3DFFB0'; } else if(nit&&!can) { t='SPACE: NITRO!'; c='#3DE0FF'; } else return; spOn=gt;
  var k=REDUCE?1:1+Math.sin(gt*10)*0.04; cx.save(); cx.translate(x,Math.max(150,y)); cx.scale(k,k); txt(t,0,0,'900 30px '+WF,c); cx.restore(); }

function clock(s){ s=Math.max(0,Math.ceil(s)); return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2); }
function hudSet(){ if(!S||!S.started||!S.r) return; var r=S.r, m=mult(), nx=RK.multNext(S.streak), g=GOALS[r.goal], np=CFG.plan.length;
  hud.set({ time:clock(S.left), score:S.score, flag:{ f:r.pd/r.L, text:(r.n+1)+' / '+np+'  '+SCN[r.scen].nm }, cop:S.cop?{ f:S.cop.gap/CFG.copMax, text:S.cop.gap<70?'Right behind you!':'Stay ahead' }:0,
    streak:m>1?'×'+m:'',
    goal:r.gdone?g.t+' ✓':g.end||(r.goal==='perfect3'&&!r.pfN)?g.t:g.t+'  '+goalProg()+'/'+g.n });
  document.body.classList.toggle('sr-driving',!!S.started&&!S.over);
  hud.hide('cop',!S.cop||VIEW==='chase'); hud.hide('streak',m<=1||VIEW==='chase'); hud.hide('goal',!(r.pd/r.L<0.5||S.phase!=='drive')||r.gdone); hud.flag('time','warn',S.left<=10&&S.phase==='drive'); hud.flag('cop','warn',!!S.cop&&S.cop.gap<70); hud.flag('streak','hot',m>1); hud.flag('goal','hot',r.gdone); }
/* render scale (feel check v28 #2): the game draws at 960x540; if a slow computer averages over 34 ms a frame across 90 frames of
   driving, it drops to 720x405 and then 600x338 (the picture is stretched back to full size, slightly softer). Nothing in the rules changes. */
var RS=1, RSK=[1,0.75,0.625], RSF={n:0,ms:0};
function ST(a,b,c,d,e,f){ cx.setTransform(a*RS,b*RS,c*RS,d*RS,e*RS,f*RS); }
function rsWatch(ms){ if(SIM||!S||S.phase!=='drive'||document.hidden||ms>250) return; RSF.n++; RSF.ms+=ms; if(RSF.n<90) return;
  var avg=RSF.ms/RSF.n; RSF.n=0; RSF.ms=0; var i=RSK.indexOf(RS); if(avg>34&&i<RSK.length-1){ RS=RSK[i+1]; cv.width=Math.round(960*RS); cv.height=Math.round(540*RS); } }
/* v34 (overnight check 2026-12-05): a stretch's roadside pictures and the traffic cars used to be made the first time each one came into
   view. At 6x slowdown that was about 110 stutters in 46 s of driving, the worst 0.2 s. Now they are made while the pit card is up (the drive
   is paused then), a few milliseconds a frame, so driving does not stop to make one. A picture that isn't ready yet is still made on the
   spot, exactly as before. The sound buffers are made here too, so the first light of the first race doesn't hang. Rules and pictures are unchanged. */
var WARM={n:-1,scen:'',q:[],made:0};
function warmList(){ var sc=S.r.scen, L=LAY[sc], q=[], seen={}, a, i, v, nv;
  function P(nm,vr){ var k=nm+'#'+vr; if(nm&&!seen[k]){ seen[k]=1; q.push([0,nm,vr]); } }
  function C(nm,vr){ var k='c'+nm+'#'+vr; if(!seen[k]){ seen[k]=1; q.push([1,nm,vr]); } }
  if(L){ a=[].concat(L.nL,L.nR,L.fL,L.fR); for(i=0;i<a.length;i++){ if(!a[i]) continue; nv=(PVAR[a[i]]||[0]).length; for(v=0;v<nv;v++) P(a[i],v); } }
  (SPAN[sc]||[]).forEach(function(nm){ P(nm,0); }); (FLYS[sc]||[]).forEach(function(nm){ P(nm,0); }); ['cone','barrier','barrels','arch','fireworks','copter'].forEach(function(nm){ P(nm,0); });   /* fireworks: the last 1000 of every stretch; copter: a chase can start in any stretch */
  PTYPE.forEach(function(nm){ C(nm,0); }); PBIG.forEach(function(nm){ C(nm,0); }); C('cop',0); C('cop_side',0); if(S.r.onc) PFRONT.forEach(function(nm){ C(nm+'_f',0); });
  for(a in CARBODY) for(v=1;v<8;v++) if(a==='truck'||a==='van'?BOXCOL[v]:CARCOL[v]) C(a,v);
  if(S.r.onc) PFRONT.forEach(function(nm){ for(v=1;v<8;v++) C(nm+'_f',v); });
  return q; }
function warmStep(){ try{ var Wm=WARM, sc=S.r.scen, t0=performance.now(), n, it, got;
    if(Wm.n!==S.r.n||Wm.scen!==sc){ Wm.n=S.r.n; Wm.scen=sc; Wm.q=warmList(); }
    if(!SRS_B&&!RK.muted()&&RK.vol('fx')>0){ if(srsBuf()) return; }
    n=Wm.q.length; while(n-->0){ it=Wm.q.shift();
      if(it[0]?PCAN[it[1]+'#'+it[2]]:PROP[sc+it[1]+it[2]]) continue;                                          /* already made */
      got=it[0]?painted(it[1],it[2]):prop(it[1],it[2]);
      if(got){ Wm.made++; if(performance.now()-t0>6) return; continue; }                                      /* a few milliseconds a frame, then the card gets its turn */
      if(it[0]?!(window.SRCARS&&SRCARS[it[1]]):!(window.SRPROPS&&SRPROPS[it[1]])) continue;                 /* no such picture */
      Wm.q.push(it); } }catch(e){ WARM.q=[]; } }                                                               /* its image is still loading: back in line */
function loop(ts){ var dt=last?Math.min(0.05,(ts-last)/1000):0; if(last) rsWatch(ts-last); last=ts; step(dt); draw(); stretchEnd(); hudSet(); if(!SIM&&S&&S.started&&!S.over&&S.r&&S.phase==='pit'&&RK.busy()) warmStep(); engine(!!S&&S.started&&!S.over&&S.phase==='drive'&&!RK.busy()); requestAnimationFrame(loop); }

/* ---------------- input: two actions. Left/Right (or A/D) change lanes; Space (or Up/W) shifts, and fires nitro in top gear ---------------- */
addEventListener('keydown',function(e){ if(e.target&&e.target.tagName==='INPUT') return; if(e.ctrlKey||e.metaKey||e.altKey) return; var k=e.key.toLowerCase(); if(/^arrow| $/.test(k)) e.preventDefault(); if(e.repeat||!S||!S.started||S.over||RK.busy()) return;
  if(k===' '&&!SIM){ if(S.phase==='flag'&&S.pitT>0.42&&S.pitT<1.0){ S.pitT=0.42; return; } if(S.phase==='pit'&&S.pitT>0&&S.pitT<1.5){ S.pitT=0; return; } }   /* Space skips the rest of the flag roll-out (the wipe still plays) and the name plate (balance check v29) */
  if(k==='arrowleft'||k==='a') steer(-1); else if(k==='arrowright'||k==='d') steer(1); else if(k===' '||k==='arrowup'||k==='w') pressShift(); else if(k==='arrowdown'||k==='s') brakeOn=1; });
addEventListener('keyup',function(e){ var k=(e.key||'').toLowerCase(); if(k==='arrowdown'||k==='s') brakeOn=0; }); addEventListener('blur',function(){ brakeOn=0; });
cv.addEventListener('pointerdown',function(e){ if(!S||!S.started||S.over||RK.busy()) return; var b=cv.getBoundingClientRect(), x=(e.clientX-b.left)/b.width*W, y=(e.clientY-b.top)/b.height*H;
  if(S.phase==='lights'||(x<(VIEW==='chase'?420:300)&&y>(VIEW==='chase'?420:340))) pressShift(); else steer(x<sx(car.x)?-1:1); });

var saved=load(); if(saved){ S=saved; play(false); setTimeout(function(){ var t=document.getElementById('sr-toast'); if(!t||RK.busy()) return;   /* v38: no toast while a question card is up (it covered the feedback line) */ t.textContent='Welcome back, '+(S.name||'driver')+'! Your run goes on. Shift+R starts a new game.'; t.classList.add('low'); t.hidden=false; setTimeout(function(){ t.hidden=true; t.classList.remove('low'); },3500);   /* v35: at the bottom, clear of a resumed question card */ },400);   /* a toast, so it shows even over a resumed question card */ } else S=fresh('');
requestAnimationFrame(loop);

/* ================= BOTS (balance runs and the Gameplay checks) =================
   hint() looks at the road like a player would and says which key to press. sim() plays whole runs in fast-forward with a driving skill and a math skill. */
var BOT={ pro:{ttc:0.26,jit:0.05,blind:0,shift:'pro',launch:1,rb:1.6}, kid:{ttc:0.5,jit:0.58,blind:0.1,shift:'kid',launch:0.5,rb:1.0}, slow:{ttc:0.48,jit:0.85,blind:0.2,shift:'kid',launch:0.25,rb:0.7}, none:{none:1,shift:'none',launch:0} }, bs={};
function threat(lane,from,to){ var r=S.r, best=null, i, o, a, b;
  for(i=0;i<traffic.length;i++){ o=traffic[i]; if(o.out||o.lane!==lane) continue; a=o.d-o.len/2-CARL/2-r.pd; b=o.d+o.len/2+CARL/2-r.pd; if(b>from&&a<to&&(!best||a<best.a)) best={a:a,v:o.v,id:o}; }
  for(i=0;i<works.length;i++){ var w=works[i]; if(w.lane!==lane) continue; a=w.d0-CARL/2-r.pd; b=w.d1+CARL/2-r.pd; if(b>from&&a<to&&(!best||a<best.a)) best={a:a,v:0,id:w}; }
  for(i=0;i<patches.length;i++){ var p=patches[i]; if(p.hit||(p.type!=='oil'&&p.type!=='sand')||lane<p.l0||lane>p.l1) continue; a=p.d-CARL/2-r.pd; b=p.d+p.len+CARL/2-r.pd; if(b>from&&a<to&&(!best||a<best.a)) best={a:a,v:0,id:p}; }
  return best; }
function hint(B){ B=B||BOT.pro; var r=S.r; if(S.phase==='lights') return S.lt>=S.lg+(B.launch>=1?0.05:0.2)?'Space':null; if(S.phase!=='drive') return null;
  if(!B.none){ var wb=rbNear(r.pd,car.v*B.rb+60,0); if(wb&&wb.gap!==r.lane&&gt>=(bs.rbT||0)){ bs.rbT=gt+0.16; return wb.gap<r.lane?'ArrowLeft':'ArrowRight'; }
    var jb=jamNear(r.pd,car.v*B.rb*1.4+260,40), onRamp=jb&&(r.lane===jb.a||r.lane===jb.a+1); if(jb&&!onRamp&&gt>=(bs.rbT||0)){ bs.rbT=gt+0.16; return r.lane<jb.a?'ArrowRight':'ArrowLeft'; }
    var th=threat(r.lane,-10,700); if(th&&onRamp&&th.a>jb.d-r.pd-30) th=null;
    if(th){ if(bs.id!==th.id){ bs.id=th.id; bs.ttc=B.ttc-Math.random()*B.jit; }
      var closing=Math.max(20,car.v-th.v), ttc=th.a/closing;
      if(ttc<bs.ttc||th.a<8){ var look=closing*0.9+120, opts=[r.lane-1,r.lane+1].filter(function(l){ return l>=0&&l<NL; }), best=null, bd=-1;
        if(Math.random()<B.blind) return opts[ri(0,opts.length-1)]<r.lane?'ArrowLeft':'ArrowRight';
        opts.forEach(function(l){ var t2=threat(l,-CARL,r.onc&&l===0?look*2.4:look), d=t2?t2.a:9999; if(d>bd){ bd=d; best=l; } });
        if(best!=null&&bd>30) return best<r.lane?'ArrowLeft':'ArrowRight'; } } }
  if(B.shift==='none') return null;
  var z=pz(); if(r.gear<r.maxGear){ if(bs.g!==r.gear){ bs.g=r.gear; bs.at=B.shift==='pro'?z+0.03:z-0.12+Math.random()*0.5; } if(r.rpm>=Math.min(bs.at,0.999)&&(bs.at<1||limT>bs.at-1)) return 'Space'; }
  else if(S.boost>=100&&r.nitro<=0&&!threat(r.lane,0,260)) return 'Space';
  return null; }
function simPit(acc){ var got=0, miss=0, asked=0, ok; while(got<2&&miss<=1){ asked++; ok=Math.random()<acc; S.answered++; if(ok){ got++; S.correct++; S.streak++; S.best=Math.max(S.best,S.streak); add(CFG.qpts); } else { miss++; S.streak=0; } }
  var res={right:got,asked:asked,missed:miss,perfect:got===2&&miss===0,spare:asked>2}; S.sq=(S.sq||0)+asked;
  var R=S.r; R.maxGear=3+Math.min(2,got); R.jam=got<2?1:0; if(R.jam) S.jams=(S.jams||0)+1; S.boost=Math.min(100,S.boost+fillK()*CFG.pitNitro[Math.min(2,got)]); S.launch=res.perfect?1:0; if(res.perfect&&rollOffer()) tuneUp(S.offer[0]); lights(); }
function sim(o){ o=o||{}; var B=BOT[o.drive||'pro'], acc=o.acc==null?1:o.acc, dt=1/60, t=0, reach=[], k, keep=S, keepT=[traffic,stars,patches,works], car0=myCar, sp=0; if(o.car) myCar=CARS.filter(function(c){ return c.id===o.car; })[0]||myCar; SIM=true; S=fresh('bot'); S.started=true; begin(); newStretch(0); bs={};
  while(!S.over&&t<1500){ if(S.phase==='pit'){ simPit(acc); continue; }
    k=hint(B); if(S.phase==='lights'){ if(B.launch>0&&S.lt>=S.lg&&!S.lp){ S.lp=1; go(Math.random()<B.launch?'perfect':'ok'); } }
    else if(o.spam){ if(++sp%o.spam===0) pressShift(); }   /* test bot: taps Space every o.spam frames and never steers (ChatGPT play-test 2026-12-13) */
    else if(k==='ArrowLeft') steer(-1); else if(k==='ArrowRight') steer(1); else if(k==='Space') pressShift();
    step(dt); t+=dt; }
  var out={ score:S.score, goals:S.goals, won:S.won, stretch:S.n+1, flags:S.flags, secs:Math.round(t), q:S.sq||0, right:S.correct, crashes:S.crashes, closes:S.closes, busts:S.busts, chases:S.chases||0, escapes:S.escapes||0, left:Math.round(S.left) };
  myCar=car0; SIM=false; S=keep; traffic=keepT[0]; stars=keepT[1]; patches=keepT[2]; works=keepT[3]; STRIPK=''; return out; }

window.__G={ pop:function(t){ pop(car.x,S.r.pd+70,t,'good'); }, state:function(){ return S; }, rs:function(){ return RS; }, warm:function(){ return { left:WARM.q.length, made:WARM.made, cars:Object.keys(PCAN).length, props:Object.keys(PROP).length, sound:!!SRS_B }; }, results:RES, card:card, pick:pick, hud:hud, rk:RK, cfg:CFG, open:function(k){ return card.open(k||'pit'); }, end:function(w){ endRun(!!w); }, step:step, car:function(){ return car; }, traffic:function(){ return traffic; }, patches:function(){ return patches; },
  traffic:function(){ return traffic; }, hint:function(d){ return hint(BOT[d||'pro']); }, sim:sim, bot:BOT, showQ:function(){ return card.open('pit'); },
  jump:function(n,phase,scen,haz){ newStretch(n); if(scen){ S.r.scen=scen; S.r.haz=haz||[]; buildRoad(); } S.r.maxGear=5; if(phase==='drive') go('ok'); else if(phase==='end'){ go('ok'); S.r.pd=S.r.L-600; } save(); },
  set:function(k,v){ if(k in S) S[k]=v; else S.r[k]=v; }, addRamp:function(l,d){ patches.push({type:'ramp',l0:l,l1:l,d:d,len:70,hit:0}); }, zoom:function(){ return zoom; }, clockT:function(){ return gt; } };
})();
