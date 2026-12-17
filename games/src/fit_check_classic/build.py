#!/usr/bin/env python3
"""Builds fit_check.html from the Spitz solo starter + play.js (the dressing room and runway).
usage: build.py <starter.html> <play.js> <out.html>"""
import sys, re
src = open(sys.argv[1]).read()
play = open(sys.argv[2]).read()

def rep(old, new, count=1):
    global src
    n = src.count(old)
    if n == 0 or (count and n != count):
        sys.exit('replace failed (%d hits): %r' % (n, old[:80]))
    src = src.replace(old, new)

def cut(start, end, new):
    global src
    a = src.index(start); b = src.index(end, a)
    src = src[:a] + new + src[b:]

HANGER = '<svg class="pr-crown" aria-hidden="true" viewBox="0 0 60 42"><path d="M30 13V11a6 6 0 1 0-6-6M30 13 4 36h52Z" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
rep('<span class="pr-crown" aria-hidden="true"></span>', HANGER, 2)
rep('.pr-crown{ flex:none; width:50px; height:36px; background:var(--gold); clip-path:polygon(0 100%,0 22%,24% 56%,50% 0,76% 56%,100% 22%,100% 100%); }',
    '.pr-crown{ flex:none; width:56px; height:40px; color:var(--gold); }')
src = re.sub(r'<title>[^<]*</title>', '<title>Spitz Arcade - Fit Check</title>', src, count=1)   # tab title: Spitz Arcade - <game> (Kody, 2026-10-22)
# start and end screens: let the shared hint code put the F hint in the game screen's top right corner, scaled like every game (2026-10-24)
rep(""".sz-fs{ top:30px !important; bottom:auto !important; left:42% !important; }
body:has(#pr-start:not([hidden])) .sz-fs, body:has(#pr-end:not([hidden])) .sz-fs{ top:24px !important; left:auto !important; right:24px; transform:none !important; }
:root{ --sz-fs-corner:0; }   /* this game places the full screen hint itself */
""", """body:not(:has(#pr-start:not([hidden]))):not(:has(#pr-end:not([hidden]))) .sz-fs{ top:30px !important; bottom:auto !important; left:42% !important; }   /* during play only */
""")
rep('family=Bangers&family=Inter:wght@500;600;700;800', 'family=Paytone+One&family=Lexend:wght@500;600;700;800;900&family=Inter:wght@800')
cut(':root{ --paper', '*{ box-sizing',
    ''':root{ --paper:#130A1A; --panel:#1F1229; --panel-2:#2A1A36; --text:#FBF4FF; --muted:#B9A5CC; --border:#3E2852; --accent:#FF6CB3;
  --gold:#FFD23F; --teal:#63F2DC; --grape:#FF6CB3; --storm:#7A3F9E;
  --c-line:#FF4B4B; --c-m:#FFC82E; --c-b:#FF3DB4; --c-pt:#FFF04D; --c-ans:#D9A6FF; --c-x:#2DE2C8; --ok:#4ADE80; --no:#FF7A7A;
  --display:'Paytone One','Lexend',system-ui,sans-serif; --body:'Lexend','Inter',system-ui,sans-serif;
  --sz-mark:#FF6CB3; --sz-ink:#B9A5CC; }
''')
src = src.replace('156,107,255', '255,108,179').replace('46,242,196', '99,242,220').replace('#0C0919', '#1A0A14').replace('#120E22', '#130A1A').replace('#3B3166', '#4A2C5E').replace('#140F26', '#1A0E24')
rep('.pr-logo b{ color:var(--teal);', '.pr-logo b{ color:var(--accent);')
rep('.pr-big b{ color:var(--teal);', '.pr-big b{ color:var(--accent);')
rep('background:var(--teal); box-shadow:inset 0 -4px 0 #17A988;', 'background:var(--accent); box-shadow:inset 0 -4px 0 #B83A7C;')
rep('.pr-ch:not(:disabled):hover{ border-color:var(--teal); }', '.pr-ch:not(:disabled):hover{ border-color:var(--accent); }')
rep('.pr-next{ height:76px; border-radius:16px; background:var(--teal);', '.pr-next{ height:76px; border-radius:16px; background:var(--accent);')
rep('box-shadow:0 6px 0 #17A988; }\n.pr-next:disabled', 'box-shadow:0 6px 0 #B83A7C; }\n.pr-next:disabled')
rep('.pr-go{ height:96px; padding:0 90px; transform:skewX(-10deg); border-radius:16px; background:var(--teal);', '.pr-go{ height:96px; padding:0 90px; transform:skewX(-10deg); border-radius:16px; background:var(--accent);')
rep('box-shadow:0 8px 0 #17A988; }', 'box-shadow:0 8px 0 #B83A7C; }')
rep('.pr-step b{ display:block; font:400 44px/1 var(--display); letter-spacing:.04em; color:var(--teal);', '.pr-step b{ display:block; font:400 40px/1 var(--display); letter-spacing:.02em; color:var(--teal);')
rep('.pr-step:nth-child(2) b{ color:var(--grape); }', '.pr-step:nth-child(2) b{ color:var(--accent); }')
rep('.pr-name{ font:400 64px/1.1 var(--display); letter-spacing:.03em; color:var(--teal);', '.pr-name{ font:400 64px/1.1 var(--display); letter-spacing:.02em; color:var(--accent);')
rep('.pr-pips span.on{ background:var(--teal); }', '.pr-pips span.on{ background:var(--accent); }')
rep('#pr-scorechip{ --c:var(--grape); }', '#pr-scorechip{ --c:var(--accent); }')
# Paytone is wide: a bit less tracking and smaller sizes where the starter used Bangers sizes
rep('font:400 58px/1 var(--display); letter-spacing:.03em; }', 'font:400 50px/1 var(--display); letter-spacing:.01em; }')
rep('.pr-chip .v{ font:400 40px/1.05 var(--display); letter-spacing:.03em;', '.pr-chip .v{ font:400 34px/1.1 var(--display); letter-spacing:0;')
rep('#pr-timerchip .v{ font-size:44px; }', '#pr-timerchip .v{ font-size:38px; }')
rep('.pr-big{ margin:0; display:flex; justify-content:center; align-items:center; gap:30px; font:400 180px/1 var(--display); letter-spacing:.03em; }', '.pr-big{ margin:0; display:flex; justify-content:center; align-items:center; gap:30px; font:400 150px/1 var(--display); letter-spacing:0; }')
rep('.pr-big .pr-crown{ width:120px; height:86px; }', '.pr-big .pr-crown{ width:150px; height:105px; }')
rep('.pr-final{ font:400 130px/1 var(--display); letter-spacing:.03em;', '.pr-final{ font:400 116px/1 var(--display); letter-spacing:0;')
rep('.pr-shopbtn{ margin-right:8px; height:76px; padding:0 30px; transform:skewX(-10deg); border-radius:10px; background:var(--gold); color:#2A1A00; font:400 38px/1 var(--display);', '.pr-shopbtn{ margin-right:8px; height:76px; padding:0 30px; transform:skewX(-10deg); border-radius:10px; background:var(--gold); color:#2A1A00; font:400 32px/1 var(--display);')
rep('.pr-tag{ padding:9px 18px 7px; transform:skewX(-10deg); border-radius:8px; background:var(--grape); color:#fff; font:400 28px/1 var(--display); letter-spacing:.05em;', '.pr-tag{ padding:9px 18px 7px; transform:skewX(-10deg); border-radius:8px; background:var(--grape); color:#2A0E1E; font:400 24px/1 var(--display); letter-spacing:.01em;')
rep('.pr-reward{ font:400 30px/1 var(--display); letter-spacing:.04em;', '.pr-reward{ font:400 26px/1 var(--display); letter-spacing:0;')
rep('.pr-q.fast .pr-prompt{ font:400 110px/1 var(--display); letter-spacing:.03em;', '.pr-q.fast .pr-prompt{ font:400 96px/1 var(--display); letter-spacing:0;')
rep('.pr-q.fast .pr-ch{ position:relative; min-height:150px; justify-content:center; border-radius:24px; font:400 72px/1 var(--display); }', '.pr-q.fast .pr-ch{ position:relative; min-height:150px; justify-content:center; border-radius:24px; font:400 64px/1 var(--display); }')

# top bar + screens
rep('<span><b>STARTER</b> <i>GAME</i></span>', '<span><b>FIT</b> <i>CHECK</i></span>', 2)
rep('<span class="l">Paint</span>', '<span class="l">Gems</span>')
rep('aria-label="The play area. Press Space or click the target to throw."', 'aria-label="The dressing room. Click a piece to wear it, then walk the runway."')
rep('Answer correctly to earn paint and cash.</div>', 'Answer correctly to earn gems and cash.</div>')
rep('You have 5 minutes: answer questions to fill your paint, then spend it hitting the target.', 'You have 5 minutes: answer questions for gems, style a look that fits the theme, and walk the runway for the judges.')
rep('<div class="pr-step"><b>1. Answer</b>Each right answer fills your paint and earns cash.</div>', '<div class="pr-step"><b>1. Answer</b>Each right answer earns gems and cash.</div>')
rep('<div class="pr-step"><b>2. Play</b>Press Space or click the target. Each throw costs 1 paint.</div>', '<div class="pr-step"><b>2. Style</b>Pick clothes that fit the theme (they cost gems). Read the judges\' secret notes.</div>')
rep('<div class="pr-step"><b>3. Upgrade</b>Spend cash in the shop on upgrades and power-ups.</div>', '<div class="pr-step"><b>3. Walk</b>Three judges give stars. Spend cash in the shop on upgrades.</div>')
rep('Keys: 1–4 answer · Enter next question · Space throws (or click the target)<br>B shop · N music · M mute · Shift+R new game · F full screen',
    'Keys: 1–4 answer · Enter next question · click a piece to wear it (or ← → rack, ↑ ↓ pick, Space wear)<br>G walk the runway · B shop · N music · M mute · Shift+R new game · F full screen')

rep("var KEY='starter_game_v1';", "var KEY='fit_check_v1';")

# sounds + song
cut('var SND={', '/* ================= SPITZ KIT', r'''var SND={
  wear:function(rare){ tone(880,1320,0,0.09,'sine',0.07); tone(1318.5,1318.5,0.05,0.14,'triangle',0.05); noise(0,0.02,70,3500); if(rare){ tone(C7,C7,0.1,0.2,'sine',0.04); tone(2637,2637,0.16,0.25,'sine',0.03); } },
  off:function(){ tone(660,440,0,0.1,'triangle',0.07); },
  tab:function(){ tone(1100,1100,0,0.03,'triangle',0.035); },
  hit:function(){ tone(G5,G5,0,0.12,'triangle',0.09); tone(C6,C6,0.07,0.2,'triangle',0.08); },
  empty:function(){ tone(330,300,0,0.06,'triangle',0.12); tone(330,300,0.1,0.06,'triangle',0.12); },
  correct:function(){ tone(G5,G5,0,0.14,'sine',0.13); tone(B5,B5,0.07,0.14,'sine',0.12); tone(D6,D6,0.14,0.32,'triangle',0.1); },   // a soft rising chime
  cash:function(){ tone(1568,1568,0,0.06,'triangle',0.1); tone(2093,2093,0.06,0.14,'triangle',0.09); },
  miss:function(){ tone(233,175,0.02,0.36,'triangle',0.18); },
  tick:function(){ tone(1200,1200,0,0.05,'triangle',0.1); },
  walk:function(){ [C5,E5,G5,C6].forEach(function(f,i){ tone(f,f,i*0.09,0.2,'triangle',0.08); }); tone(130.81,261.63,0,0.5,'sine',0.1); },
  stars:function(n){ for(var i=0;i<n;i++) tone(784*Math.pow(2,i/6),784*Math.pow(2,i/6),i*0.07,0.12,'sine',0.07); },
  big:function(slay){ var t=0.02; [C5,E5,G5].forEach(function(f,i){ brass(f,t+i*0.08,0.22,0.08); }); brass(C6,t+0.3,slay?0.9:0.5,0.09);
    if(slay){ [E6,G6,C7].forEach(function(f,i){ tone(f,f,0.55+i*0.09,0.3,'sine',0.05); }); } },
  win:function(){ var t=0.1; [G5/2,C5,E5,G5].forEach(function(f,i){ tone(f,f,t+i*0.1,0.16,'triangle',0.11); });
    [C5,E5,G5].forEach(function(f){ tone(f,f,t+0.5,1.2,'triangle',0.07); tone(f/2,f/2,t+0.5,1.2,'sine',0.06); }); tone(130.81,130.81,t+0.5,1.1,'triangle',0.2); }
};

/* ================= SONG: "Strike a Pose" (disco house, 120 bpm, F to C) =================
   Four-on-the-floor kick, octave disco bass, offbeat hats, syncopated seventh-chord stabs and a glossy hook every fourth bar.
   The top layer drops back while the student reads. */
var FC_CH=[[87.31,[349.23,440.00,523.25,659.25]],[82.41,[329.63,392.00,493.88,587.33]],[73.42,[293.66,349.23,440.00,523.25]],[65.41,[261.63,329.63,392.00,493.88]]];
var FC_HOOK=[[0,12],[2,16],[4,19],[7,16],[10,14],[12,12]];
var SONG={ level:0.1, echo:0.375,
  want:function(){ return !!S&&S.started&&!S.over; },
  busy:function(){ return szActive(2500); },
  sd:function(){ return 60/120/4; },
  voice:function(f,t0,dur){ tone(f,f,t0,dur,'triangle',0.1); tone(f*2,f*2,t0,dur*0.5,'sine',0.035); },
  step:function(ctx,g,i,t,sd){ var bar=Math.floor(i/16), c=FC_CH[bar%4], k=i%16;
    if(k%4===0) mKick(ctx,g.out,t,0.4,150,46);
    if(k===4||k===12) mHit(ctx,g,g.act,t,0.1,0.045,1600,5000);                                        // claps on 2 and 4
    if(k%4===2) mHit(ctx,g,g.act,t,0.07,0.028,7000);                                                   // open offbeat hats
    if(k%2===0) mNote(ctx,g.out,'triangle',c[0]*(k%4===2?2:1),t,sd*1.5,0.3,650,null);                   // octave disco bass
    if(k===3||k===6||k===11) c[1].forEach(function(f){ mNote(ctx,g.act,'square',f,t,sd*1.3,0.008,1500,g.echo); });   // chord stabs
    if(bar%4===3) FC_HOOK.forEach(function(m){ if(m[0]===k) mNote(ctx,g.act,'triangle',c[0]*2*Math.pow(2,m[1]/12),t,sd*1.8,0.05,3000,g.echo); });
  } };

''')

# the play area
cut('/* ================= THE PLAY AREA', '/* ================= GAME STATE', play + '\n')

# upgrades, power-ups, state
cut('var UPG=[', 'function save(){', r'''var UPG=[
  {id:'bucket', name:'Gem Bag',      vals:FAST?[2,3,4,5]:[4,5,7,9], cost:[30,70,150], fmt:function(v){ return '+'+v+' gems per answer'; }},
  {id:'cash',   name:'Sponsor Deal', vals:FAST?[4,6,9,12]:[10,15,25,40], cost:[35,80,170], fmt:function(v){ return '$'+v+' per answer'; }},
  {id:'stars',  name:'Star Power',   vals:[20,30,45,60], cost:[40,90,190], fmt:function(v){ return v+' points a star'; }}
];
var POW=[
  {id:'tip',  name:'Stylist Tip', cost:20, secs:45, d:'Shows matches'},
  {id:'spot', name:'Spotlight',   cost:35, d:'Next walk scores x2'},
  {id:'pack', name:'Gem Pack',    cost:25, d:'+8 gems right now'}
];
var S;
function fresh(){ return { name:'', len:5, started:false, over:false, endAt:0, score:0, gems:0, cash:0, streak:0, best:0, answered:0, correct:0,
  looks:0, bestStars:0, slays:0, wins:0, notes:null, twist:null, spent:0, look:0, theme:0, recent:[], rack:null, fit:null, own:{}, walk:null, tab:1, cur:0, skin:Math.floor(Math.random()*6),
  topics:QS?QS.topicTable():{}, lv:{bucket:0,cash:0,stars:0}, buff:{tip:0,spot:0}, q:null, qDone:false, picked:-1 }; }
''')
rep("if(v&&v.topics&&v.lv&&v.buff) return v;", "if(v&&v.topics&&v.lv&&v.buff&&typeof v.gems==='number'&&'rack' in v&&'notes' in v) return v;")

# HUD + answers
rep("$('pr-paint').textContent=S.paint;", "$('pr-paint').textContent=S.gems;")
rep("var empty=S.started&&!S.over&&S.paint<1;", "var empty=S.started&&!S.over&&S.gems<CHEAP;")
rep("$('pr-reward').innerHTML='+'+U('bucket')+' paint · +$'", "$('pr-reward').innerHTML='+'+U('bucket')+' gems · +$'")
rep("fb.innerHTML='Answer correctly to earn paint and cash.';", "fb.innerHTML='Answer correctly to earn gems and cash.';")
rep("S.paint+=np;", "S.gems+=np;")
rep("toast('+'+np+' paint · +$'+ca);", "toast('+'+np+' gems · +$'+ca);")
rep("if(p.id==='refill') S.paint+=10; else S.buff[p.id]=p.secs;", "if(p.id==='pack') S.gems+=8; else if(p.id==='spot') S.buff.spot=1; else S.buff[p.id]=p.secs;")

# start / end
rep("$('pr-nameinput').blur(); newQ(); save(); hud(); });", "$('pr-nameinput').blur(); if(!S.rack) nextLook(); newQ(); save(); hud(); });")
rep("function endRun(){ S.over=true;", "function endRun(){ if(S.walk) scoreWalk(); S.over=true;")
rep("['Hits',S.hits],['Cash left','$'+S.cash]", "['Looks',S.looks],['1st places',S.wins||0]")
rep("S=fresh(); S.name=keepName; shots=[]; pops=[];", "S=fresh(); S.name=keepName; fx=[]; cards={}; themeCv=null; modelDirty=true;")

# keys
rep("if(/^[1-4]$/.test(e.key)){ answer(+e.key-1); return; }",
    "if(k==='g'){ e.preventDefault(); walk(); return; }\n  var mv={arrowleft:'l',a:'l',arrowright:'r',d:'r',arrowup:'u',w:'u',arrowdown:'d',s:'d'}[k]; if(mv){ e.preventDefault(); keyMove(mv); return; }\n  if(/^[1-4]$/.test(e.key)){ answer(+e.key-1); return; }")

# boot: a run saved mid-walk finishes that walk; a run saved without a look gets one
rep("else { if(S.q&&!(FAST&&S.qDone)) showQ(); else newQ(); } }",
    "else { if(S.walk) finishWalk(); else if(!S.rack) nextLook(); if(S.q&&!(FAST&&S.qDone)) showQ(); else newQ(); } }")
rep("window.__G={ state:function(){ return S; }, answer:answer, tryFire:tryFire, update:update, canPlay:canPlay,",
    "window.__G={ state:function(){ return S; }, answer:answer, tryFire:tryFire, update:update, canPlay:canPlay, wear:wear, walk:walk, judge:judge, keyMove:keyMove, pieces:pieces, nextLook:nextLook, THEMES:THEMES, BASES:BASES, reset:function(){ cards={}; themeCv=null; modelDirty=true; }, makeRack:makeRack, makeNotes:makeNotes, noteOK:noteOK,")

rep('<div class="pr-grid" id="pr-upg"></div>', '<div class="pr-grid one" id="pr-upg"></div>')
rep('.pr-grid{ display:grid; grid-template-columns:1fr 1fr; gap:14px; }', '.pr-grid{ display:grid; grid-template-columns:1fr 1fr; gap:14px; } .pr-grid.one{ grid-template-columns:1fr; }')
rep('.pr-buy{ height:72px; border-radius:14px; background:var(--gold); color:#2A1A00; font:400 32px/1 var(--display);', '.pr-buy{ height:72px; border-radius:14px; background:var(--gold); color:#2A1A00; font:400 28px/1 var(--display);')
rep('grid-template-columns:minmax(0,1fr) 160px;', 'grid-template-columns:minmax(0,1fr) 190px;')
cut('<!--\n  SPITZ ARCADE: SOLO GAME STARTER', '-->', """<!--
  SPITZ ARCADE: FIT CHECK (a Dress to Impress remix). Built 2026-10-22 from the solo starter by games/new/tools/fit_check/build.py
  (starter + play.js). Change play.js or build.py and rebuild; don't hand-edit this file.
  A round: a theme comes up with two styles and three colors; right answers pay gems; clothes cost gems; wear 3+ pieces and walk the
  runway; the Style, Color and Glam judges give 1-5 stars each; stars x points per star go to the score.
""")
rep('/* RENAME: "paint" is this game\'s resource; call it fuel, energy, ammo... */\n', '')
# prefix
src = src.replace('pr-', 'fc-').replace("'pr'", "'fc'").replace('prPulseO', 'fcPulseO').replace('prNudge', 'fcNudge')
src = src.replace('S.paint', 'S.gems')
src = src.replace('fc-paint', 'fc-gems')

# no shop (Kody, 2026-10-22: "they're already buying things"): gems are the only thing to spend, so no cash, no Shop button, no B key
rep('    <div class="fc-chip" id="fc-cashchip"><span class="l">Cash</span><span class="v" id="fc-cash">$0</span></div>\n', '    <div class="fc-chip" id="fc-cashchip" hidden><span class="l">Cash</span><span class="v" id="fc-cash">$0</span></div>\n')
rep('    <button class="fc-shopbtn" id="fc-shopbtn" aria-label="Open the shop, key B"><span>Shop</span></button>\n', '    <button class="fc-shopbtn" id="fc-shopbtn" hidden aria-label="Shop"><span>Shop</span></button>\n')
rep('Answer correctly to earn gems and cash.</div>', 'Answer correctly to earn gems.</div>')
rep("fb.innerHTML='Answer correctly to earn gems and cash.';", "fb.innerHTML='Answer correctly to earn gems.';")
rep('<b>1. Answer</b>Each right answer earns gems and cash.', '<b>1. Answer</b>Each right answer earns gems. A streak earns bonus gems.')
rep('<b>3. Walk</b>Three judges give stars. Spend cash in the shop on upgrades.', '<b>3. Walk</b>Hit the poses on the beat. The judges score you against two rivals.')
rep('G walk the runway · B shop · N music', 'G walk the runway · arrows pose · N music')
rep("vals:FAST?[2,3,4,5]:[4,5,7,9]", "vals:FAST?[1,2,3,4]:[5,6,7,9]")
rep("$('fc-reward').innerHTML='+'+U('bucket')+' gems · +$'+(U('cash')+streakBonus(S.streak+1));", "$('fc-reward').innerHTML='+'+(U('bucket')+gemBonus(S.streak+1))+' gems';")
rep("var np=U('bucket'), ca=U('cash')+streakBonus(S.streak);", "var np=U('bucket')+gemBonus(S.streak), ca=0;")
rep("S.gems+=np; S.cash+=ca;", "S.gems+=np;")
rep("toast('+'+np+' gems · +$'+ca);", "toast('+'+np+' gems');")
rep("S.streak=0; S.cash=Math.max(0,S.cash-(FAST?3:5));", "S.streak=0;")
rep("function streakBonus(st){", "function gemBonus(st){ return FAST? (st>=10?1:0) : Math.min(Math.floor(st/3),2); }   // a streak of 3 / 6 right pays +1 / +2 gems (facts: +1 from 10)\nfunction streakBonus(st){")
rep("  if(k==='b'){ e.preventDefault(); openShop($('fc-shop').hidden); return; }", "")
src = src.replace("SpitzCode.show('fc','starter',S)", "SpitzCode.show('fc','fit_check',S)")
open(sys.argv[3], 'w').write(src)
left = [m for m in re.findall(r'[^\n]*(?:paint|STARTER|starter_game)[^\n]*', src)]
print('built', sys.argv[3], len(src), 'bytes; leftover mentions:', len(left))
for l in left: print('  ', l.strip()[:140])

# 2026-10-24: the shared pieces (brand styles, F hint, music switch + engine, confetti, set name, the burger credit) now come from
# games/kit.js; this last step takes them out of what was just built (tools/kit_pass.py). Test copies get kit.js built in.
import sys as _sys; _sys.path.insert(0, '/mnt/project-files/games/tools'); from kit_pass import kit_files
kit_files([sys.argv[3]], None)
