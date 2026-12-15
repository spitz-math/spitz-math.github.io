"""v27 final art pass (Kody 2026-11-29: "All." on the 14-item art pass list). Runs after art_patch.py.
usage: python3 polish_patch.py in.html out.html"""
import sys
src, dst = sys.argv[1], sys.argv[2]
h = open(src).read()
def rep(a, b, n=1):
    global h; c = h.count(a); assert c == n, (c, a[:90]); h = h.replace(a, b)

# 1. every fort shows its name banner for about a second BEFORE the card drops in (it used to sit hidden under the card,
#    with stray letters like "ND!" poking out). Firing waits meanwhile (S.trayDue), as it already did for the King.
rep("if(code==='king'&&!FASTSIM&&!RM){ S.tray=null; S.trayDue=1; save(); setTimeout(function(){ if(!S.over&&!S.won&&!S.clearing&&!S.tray&&S.trayDue&&fortOf(S.level).d==='king') trayOpen(); },1150); } else trayOpen();",
    "if(!FASTSIM){ var lv0=S.level; S.tray=null; S.trayDue=1; save(); setTimeout(function(){ if(!S.over&&!S.won&&!S.clearing&&!S.tray&&S.trayDue&&S.level===lv0) trayOpen(); },code==='king'?1150:1100); } else trayOpen();")
rep("function trayOpen(){ S.trayDue=0;", "function trayOpen(){ if(banner&&!banner.stars&&banner.t<110) banner.t=110; S.trayDue=0;")

# 2. the Castle looks like a castle: two stone towers with lookouts, a stone gate with a Muncher and TNT inside,
#    and a wall walk on top with a guard hut and boulders. Built from the approved block art only.
rep("wall:function(){ return [430,function(x){ var h=180+Math.floor(r()*60); blk('stone',x+20,GY-h/2,40,h); blk('stone',x+410,GY-h/2,40,h); blk('wood',x+215,GY-h-ROOF/2,430,ROOF); t=GY-h-ROOF;",
    "wall:function(){ return [430,function(x){ var th=3+(r()<0.5?1:0); [x+32,x+398].forEach(function(tx){ var tt=col(tx,GY,'stone',th); blk('wood',tx,tt-ROOF/2,84,ROOF); mun(tx,tt-ROOF-MUNCH_R); });"
    " blk('stone',x+128,GY-75,POST,150); blk('stone',x+302,GY-75,POST,150); blk('stone',x+215,GY-150-ROOF/2,300,ROOF); t=GY-150-ROOF;"
    " mun(x+180,GY-MUNCH_R,0); tnt(x+252,GY); t2=hut(x+215,t,r()<0.5?'glass':'wood',110,90); rock(x+108,t); rock(x+322,t); tip='Storm the castle!'; }]; },\n      wallOld:function(){ return [430,function(x){ var h=180+Math.floor(r()*60); blk('stone',x+20,GY-h/2,40,h); blk('stone',x+410,GY-h/2,40,h); blk('wood',x+215,GY-h-ROOF/2,430,ROOF); t=GY-h-ROOF;")

# 3. the win moment: the fed King becomes the painted happy King, bouncing on the roof; his painted crown flips up
#    off his head and lands back on it (was: he faded out and a flat drawn crown fell)
rep("J.kingLanded=0; J.crown=null;", "J.kingLanded=0; J.crown=null; J.happy=null;")
rep("if(m.hp<=0){ SND.crown(); J.slowUntil=now()+1300; J.crown={", "if(m.hp<=0){ SND.crown(); J.slowUntil=now()+1300; J.happy={x:m.position.x,t0:now()}; J.crown={")
rep("function drawMuncher(m,t){ var c=cx, x=m.position.x, y=m.position.y, k=1, a=1, INK='#2B1B14';",
    "function drawMuncher(m,t){ var c=cx, x=m.position.x, y=m.position.y, k=1, a=1, INK='#2B1B14'; if(m.king&&J.happy&&SPRok) return;")
rep("  if(J.crown){ var cr=J.crown; if(!RM){",
    """  if(J.happy&&SPRok){ var hk=J.happy, el=(now()-hk.t0)/1000, q5=SPRL.k5, s5=2.0, w5=q5[2]*s5, h5=q5[3]*s5, kx=Math.max(760,Math.min(W-230,hk.x)), fade=Math.min(1,el/0.25),
      bo=RM?0:Math.abs(Math.sin(el*5.2))*46*Math.max(0,1-el/3.4), sq=RM?1:1+0.06*Math.cos(el*10.4)*Math.max(0,1-el/3.4), cl=38, cp=RM?1:Math.min(1,Math.max(0,(el-0.15)/1.25));
    c.save(); c.globalAlpha=fade; c.translate(kx,GY-bo); c.scale(1/sq,sq);
    if(cp<1){ c.save(); c.beginPath(); c.rect(-w5/2-20,-h5+cl*s5,w5+40,h5); c.clip(); c.drawImage(SPR,q5[0],q5[1],q5[2],q5[3],-w5/2,-h5,w5,h5); c.restore();
      var cy=-h5-4*300*cp*(1-cp); c.save(); c.translate(0,cy+cl*s5/2); c.rotate(cp*Math.PI*4); c.drawImage(SPR,q5[0]+42,q5[1],74,cl,-37*s5,-cl*s5/2,74*s5,cl*s5); c.restore(); }
    else c.drawImage(SPR,q5[0],q5[1],q5[2],q5[3],-w5/2,-h5,w5,h5);
    c.restore(); dirty=true; }
  if(J.crown&&!(J.happy&&SPRok)){ var cr=J.crown; if(!RM){""")

# 4. the King's meter says "FEED HIM 3 MORE" inside its own dark pill (it sat on a cloud), and his special-burger hint sits lower
rep("bw=kmax*74+34, bx0=W/2-bw/2, by0=150;", "bw=kmax*74+34+330, bx0=W/2-bw/2, by0=150;")
rep("canvasText(kfed>=kmax?'FULL!':'FEED HIM '+(kmax-kfed)+' MORE',W/2,by0+112,34,kfed>=kmax?'#FFC53D':'#FFF4DC'); }",
    "canvasText(kfed>=kmax?'FULL!':'FEED HIM '+(kmax-kfed)+' MORE',bx0+kmax*74+34+165,by0+35,36,kfed>=kmax?'#FFC53D':'#FFF4DC'); }")
rep("fortOf(S.level).d==='king'?322:S.wind?252:210", "fortOf(S.level).d==='king'?282:S.wind?262:210")

# 7. wind: a dark sign with a gold arrow that grows with the wind (was a thin white arrow on a cream cloud); hidden while a fort clears
rep("if(S.wind){ var wl=Math.abs(S.wind)*2400, wd=S.wind>0?1:-1, wy=162; cx.save();",
    """if(S.wind&&!S.clearing){ var wl=Math.abs(S.wind)*2400, wd=S.wind>0?1:-1, wy=172, pw2=wl+190, px2=W/2-pw2/2;
      cx.save(); cx.fillStyle='rgba(43,27,20,.86)'; cx.strokeStyle='#2B1B14'; cx.lineWidth=5; cx.beginPath(); if(cx.roundRect) cx.roundRect(px2,wy-34,pw2,68,34); else cx.rect(px2,wy-34,pw2,68); cx.fill(); cx.stroke(); cx.restore();
      canvasText('WIND',wd>0?px2+62:px2+pw2-62,wy+15,32,'#FFF4DC');
      var ax=wd>0?px2+124:px2+pw2-124; cx.save(); cx.lineCap='round'; cx.strokeStyle='#05030C'; cx.lineWidth=15; cx.beginPath(); cx.moveTo(ax,wy); cx.lineTo(ax+wd*(wl-10),wy); cx.stroke(); cx.strokeStyle='#FFC53D'; cx.lineWidth=8; cx.stroke();
      cx.fillStyle='#FFC53D'; cx.strokeStyle='#05030C'; cx.lineWidth=4; cx.lineJoin='round'; cx.beginPath(); cx.moveTo(ax+wd*(wl+22),wy); cx.lineTo(ax+wd*(wl-12),wy-19); cx.lineTo(ax+wd*(wl-12),wy+19); cx.closePath(); cx.fill(); cx.stroke(); cx.restore(); }
    if(false){ var wl=0, wd=1, wy=0; cx.save();""")

# 8. FORT CLEAR! and the other banners get a soft dark glow so they read over clouds
rep("c.save(); c.globalAlpha=al; c.translate(W/2,360); c.scale(sc,sc);",
    "c.save(); c.globalAlpha=al; c.translate(W/2,360); c.scale(sc,sc); c.save(); c.scale(1.7,0.62); var bgl=c.createRadialGradient(0,10,30,0,10,300); bgl.addColorStop(0,'rgba(43,27,20,.24)'); bgl.addColorStop(1,'rgba(43,27,20,0)'); c.fillStyle=bgl; c.fillRect(-300,-300,600,600); c.restore();")

# 9 (+4, 8). clouds fade back while they drift under the score, the King's meter, the wind sign or a banner
rep("CLDS.forEach(function(o){ if(!RM) o.x+=o.v*wd*dt; var w=o.r[2]; if(o.x>W+20) o.x=-w-20; else if(o.x<-w-20) o.x=W+20; c.drawImage(",
    """var zs=[[W-640,0,W,215]]; if(S&&S.started&&!S.over&&(S.wind||fortOf(S.level).d==='king')) zs.push([W/2-430,100,W/2+430,300]); if(banner) zs.push([W/2-560,190,W/2+560,480]);
  CLDS.forEach(function(o){ if(!RM) o.x+=o.v*wd*dt; var w=o.r[2]; if(o.x>W+20) o.x=-w-20; else if(o.x<-w-20) o.x=W+20;
    var ov=0; zs.forEach(function(z){ var ix=Math.max(0,Math.min(o.x+w,z[2])-Math.max(o.x,z[0])), iy=Math.max(0,Math.min(o.y+o.r[3],z[3])-Math.max(o.y,z[1])); ov=Math.max(ov,ix*iy/(w*o.r[3])); });
    var ta=1-0.55*Math.min(1,ov*2.2); o.a=o.a==null?ta:o.a+(ta-o.a)*Math.min(1,dt*5); if(Math.abs(ta-o.a)>0.01) dirty=true; c.globalAlpha=o.a; c.drawImage(""")
rep("o.y,w,o.r[3]); }); }", "o.y,w,o.r[3]); c.globalAlpha=1; }); }")

# 5. the end picture is drawn again when the art finishes loading (after a reload on the end screen it was blank)
rep("  try{ var ea=$('bb-endart'), eg=ea.getContext('2d'); eg.clearRect(0,0,300,300); if(SPRok){",
    "  bbEndArt(); try{ var ea=null; if(false){")
rep("function showEnd(celebrate){", """function bbEndArt(){ try{ var ea=$('bb-endart'), eg=ea.getContext('2d'); eg.clearRect(0,0,300,300); if(SPRok){ var en=S.won?'k5':'m1', eq=SPRL[en], es=Math.min(290/eq[2],290/eq[3]); eg.drawImage(SPR,eq[0],eq[1],eq[2],eq[3],150-eq[2]*es/2,296-eq[3]*es,eq[2]*es,eq[3]*es); } }catch(e){} }
function showEnd(celebrate){""")
rep("SPR.onload=function(){ SPRok=true; };", "SPR.onload=function(){ SPRok=true; try{ if(!$('bl-end').hidden) bbEndArt(); }catch(e){} };")

# 6. the card always ends left of the fort (graph cards covered a Muncher at 1366 wide); shorter footer, one line
rep("trayReadyAt=now()+450; save(); trayRender(); }", "trayReadyAt=now()+450; save(); trayRender(); }\n"
    "function bbPlaceTray(){ var el=$('bb-tray'); if(!el||el.hidden||!engine) return; el.style.removeProperty('left'); var par=el.offsetParent; if(!par) return; var k=par.clientWidth/W, fl=1e9;\n"
    "  blocks.forEach(function(b){ fl=Math.min(fl,b.position.x-(b.w||40)/2); }); munchers.forEach(function(m){ if(m.state==='hungry') fl=Math.min(fl,m.position.x-(m.king?KING_R:MUNCH_R)-6); }); if(fl>=1e9) return;\n"
    "  var half=el.offsetWidth*0.8/2+12, maxC=fl*k-24-half, minC=half+14; if(el.offsetLeft>maxC) el.style.setProperty('left',Math.round(Math.max(minC,maxC))+'px','important'); }")
rep("  el.hidden=false; var sn=0;", "  el.hidden=false; bbPlaceTray(); var sn=0;")
rep("'Right answer = special burger (up to '+SPEC_MAX+'). Wrong = it stays plain. You keep every burger.'", "'Right = special burger. Wrong = plain burger. You keep every burger.'")

# 10. end screen: fact groups that were never asked are left out, the groups sit in two tidy columns
rep("$('bl-endtopics').innerHTML=Object.keys(S.topics).map(function(k){ var t=S.topics[k]; return",
    "$('bl-endtopics').innerHTML=Object.keys(S.topics).filter(function(k){ return S.topics[k][1]>0; }).map(function(k){ var t=S.topics[k]; return")

CSS = """
/* ===== v27 final art pass ===== */
#bl-end .bl-topics{ display:grid !important; grid-template-columns:repeat(2,max-content); gap:4px 44px !important; }
#bl-end .bl-topics .bb-prac{ grid-column:1 / -1; }
.spz-hub b{ color:#FFF4DC !important; }
#bl-end .spz-code a{ background:#C42F21 !important; color:#FFF4DC !important; border:3px solid #2B1B14; box-shadow:3px 3px 0 #2B1B14; }
#bl-start .sz-ctl svg{ --sz-mark:#E2382C; overflow:visible; }
#bl-start .sz-ctl svg rect{ stroke:#2B1B14; stroke-width:3.5; }
#sz-ask{ background:rgba(43,27,20,.6) !important; }
#sz-ask::before, #sz-ask::after{ display:none !important; }
#sz-ask .bl-box{ background:#FFF4DC !important; color:#2B1B14 !important; border:7px solid #2B1B14 !important; border-radius:30px !important; box-shadow:16px 16px 0 rgba(43,27,20,.85) !important; padding:48px 64px !important; transform:rotate(-.8deg); }
#sz-ask h2{ color:#E2382C !important; font:400 84px/1.05 'Bangers',sans-serif !important; letter-spacing:.03em; -webkit-text-stroke:2px #2B1B14; text-shadow:4px 4px 0 #2B1B14; }
#sz-ask .bl-sub{ color:#6E5440 !important; font:700 32px/1.3 var(--body) !important; }
#sz-ask .sz-askrow button{ background:#FFFFFF !important; color:#2B1B14 !important; border:5px solid #2B1B14 !important; box-shadow:6px 6px 0 #2B1B14; }
#sz-ask #sz-askyes{ background:#FFC53D !important; }
"""
rep("</style>", CSS + "</style>", h.count("</style>"))

# ===== v28: Burger Blaster Deluxe (Kody's ChatGPT sheets 2026-11-29): new title painting (heroes on the edges, calm middle), logo on top in code =====
import os as _os
_here = _os.path.dirname(_os.path.abspath(__file__))
_old = open(_os.path.join(_here, 'art/title_frame.webp.b64')).read().strip(); _new = open(_os.path.join(_here, 'art/title_deluxe.webp.b64')).read().strip(); _logo = open(_os.path.join(_here, 'art/logo.webp.b64')).read().strip()
rep(_old, _new)
rep('<title>Spitz Arcade - Burger Blaster</title>', '<title>Spitz Arcade - Burger Blaster Deluxe</title>')
rep('<div class="bl-over" id="bl-start"><div class="bl-box">', '<div class="bl-over" id="bl-start"><img id="bb-logo" alt="Burger Blaster Deluxe" src="data:image/webp;base64,%s"><div class="bl-box">' % _logo)
CSS2 = """
#bb-logo{ position:absolute; left:50%; top:10px; width:840px; height:auto; transform:translateX(-50%); z-index:3; pointer-events:none; filter:drop-shadow(6px 8px 0 rgba(43,27,20,.35)); }
"""
rep("</style>", CSS2 + "</style>", h.count("</style>"))
# ===== v29: Kody "center card is covering the title card": a smaller card in the calm middle, so the slingshot, burgers and King's fort all show =====
CSS3 = """
#bb-logo{ width:700px; top:6px; left:945px; }
#bl-start > .bl-box{ position:absolute !important; left:975px; top:262px; transform:translateX(-50%); width:740px !important; margin:0 !important; padding:16px 26px 12px !important; }
#bl-start .bl-sub{ font-size:24px !important; line-height:1.3 !important; margin:0 0 10px !important; }
#bl-start .bl-steps{ grid-template-columns:1fr !important; gap:8px !important; margin-bottom:14px !important; }
#bl-start .bl-step{ display:flex; align-items:center; gap:16px; padding:7px 14px !important; font-size:21px !important; transform:rotate(-.6deg) !important; }
#bl-start .bl-step:nth-child(2){ transform:rotate(.5deg) !important; }
#bl-start .bl-step b{ flex:none; width:150px; font-size:32px !important; margin:0 !important; padding:0 !important; }
#bl-start .bl-row{ flex-wrap:nowrap !important; gap:12px !important; margin-bottom:10px !important; }
#bl-start .bl-input{ width:400px !important; height:72px !important; font-size:28px !important; }
#bl-start .sz-mus{ height:72px !important; }
#bl-start .bl-go{ height:70px !important; font-size:48px !important; }
#bl-start .bl-keys{ margin-top:6px !important; }
#bl-start .sz-ctl{ zoom:.66; flex-wrap:nowrap !important; }
#bl-start .sz-ctl .l{ font-size:31px !important; }
"""
rep("</style>", CSS3 + "</style>", h.count("</style>"))
# ===== v30: sound audit fixes (ears check on v28, 2026-11-29) =====
# 1. feeding the King is the loudest moment (was 12 dB under a fort clear)
rep("""  win:function(){ var t=0.1; [C5,E5,G5,C6].forEach(function(f,i){ tone(f,f,t+i*0.1,0.16,'triangle',0.11); });
    [G4,B4,D5].forEach(function(f){ tone(f*2,f*2,t+0.5,1.2,'triangle',0.1); tone(f,f,t+0.5,1.2,'sine',0.08); }); tone(98,98,t+0.5,1.1,'triangle',0.22); }""",
"""  win:function(){ var t=0.1; [G4,C5,E5,G5].forEach(function(f,i){ brass(f,t+i*0.1,0.1,0.15); });                              // a brass run up...
    [G4,C5,E5,G5].forEach(function(f){ brass(f,t+0.42,1.05,0.13); }); tone(196,196,t+0.42,1.0,'triangle',0.2);                   // ...into a big held chord
    [G5,C6,E6].forEach(function(f,i){ tone(f,f,t+0.46+i*0.09,0.45,'triangle',0.08); }); }""")
# 2. wood (and stone, glass) breaks no longer stack into the loudest sound in the game
rep("""  smash:function(m){ if(m==='glass'){ [1760,2093,1568,2349].forEach(function(f,i){ tone(f,f*0.96,i*0.03,0.09,'triangle',0.05); }); }
    else if(m==='stone'){ tone(140,70,0,0.22,'sine',0.2); noise(0,0.12,140,0,500); }
    else { tone(240,140,0,0.12,'triangle',0.16); tone(160,100,0.05,0.14,'triangle',0.12); } },""",
"""  smash:function(m){ if(limited('sm'+m,80)) return;
    if(m==='glass'){ [1175,1397,1047,1568].forEach(function(f,i){ tone(f,f*0.96,i*0.03,0.1,'triangle',0.06); }); }                  // 4. a clink, not a shriek
    else if(m==='stone'){ tone(140,70,0,0.22,'sine',0.17); tone(720,300,0,0.09,'triangle',0.12); noise(0,0.1,90,0,1600); }        // 5. a crack Chromebooks can play
    else { tone(240,140,0,0.12,'triangle',0.12); tone(160,100,0.05,0.14,'triangle',0.09); tone(520,300,0,0.06,'triangle',0.06); } },""")
rep("""  glass:function(v){ if(limited('g',70)) return; tone(2350,2200,0,0.07,'triangle',Math.min(0.07,0.025+v*0.004)); tone(3140,3000,0.02,0.06,'sine',0.03); },""",
"""  glass:function(v){ if(limited('g',70)) return; tone(1320,1250,0,0.07,'triangle',Math.min(0.08,0.03+v*0.004)); tone(1760,1700,0.02,0.06,'sine',0.035); },""")
rep("""  stone:function(v){ if(limited('s',70)) return; tone(120,85,0,0.12,'sine',Math.min(0.2,0.07+v*0.01));""",
"""  stone:function(v){ if(limited('s',70)) return; tone(120,85,0,0.12,'sine',Math.min(0.2,0.07+v*0.01)); tone(640,420,0,0.04,'triangle',Math.min(0.07,0.025+v*0.004));""")
rep("""  cash:function(){ tone(1568,1568,0,0.06,'triangle',0.1); tone(2093,2093,0.06,0.14,'triangle',0.09); },""",
"""  cash:function(){ tone(1047,1047,0,0.06,'sine',0.1); tone(1319,1319,0.06,0.14,'sine',0.09); },""")
rep("""noise(0,0.14,260,0,700); },""", """noise(0,0.14,260,0,700); tone(900,260,0,0.14,'triangle',0.1); noise(0,0.08,120,0,2200); },""")
# 3. music up to the level of the other Arcade games, and the clav and organ hook lifted out of the bass
rep("var SONG={ level:0.1, echo:0.29,", "var SONG={ level:0.2, echo:0.29,")
rep("mNote(ctx,g.act,'square',f,t,sd*0.5,0.012,1800,null);", "mNote(ctx,g.act,'square',f,t,sd*0.5,0.018,2200,null);")
rep("mNote(ctx,g.act,'triangle',c[0]*4*Math.pow(2,(m[1]-12)/12),t,sd*1.6,0.045,2600,g.echo);", "mNote(ctx,g.act,'triangle',c[0]*4*Math.pow(2,(m[1]-12)/12),t,sd*1.6,0.065,2600,g.echo);")
# ===== v31: Kody "the card looks weird right between the buildings": centred again (title-art rule), floats in the sky above the rooftops,
#        tilted like the question card with a HOW TO PLAY tab; Start joins the name row so the card is shorter =====
rep('<p class="bl-sub"><span class="sz-setname">Slope-intercept form.</span> Feed every Muncher in 10 forts. Run out of burgers and the run is over.</p>',
    '<div class="bb-tab" aria-hidden="true">How to play</div><p class="bl-sub"><span class="sz-setname">Slope-intercept form.</span> Feed every Muncher in 10 forts!</p>')
rep('<div class="bl-step"><b>3. Survive</b>Clear a fort to win a burger back. Clear it in a few shots for one more.</div>',
    '<div class="bl-step"><b>3. Survive</b>Out of burgers = run over. Clearing a fort wins a burger back (2 if you are quick).</div>')
rep('♪ Music on</button></div>\n    <button class="bl-go" id="bl-go" disabled>Start</button>', '♪ Music on</button><button class="bl-go" id="bl-go" disabled>Start</button></div>')
CSS4 = """
#bb-logo{ left:50%; }
#bl-start > .bl-box{ left:960px; top:262px; width:740px !important; transform:translateX(-50%) rotate(-1deg); padding:40px 26px 14px !important; box-shadow:14px 16px 0 rgba(43,27,20,.85), 0 30px 60px rgba(0,0,0,.25); }
#bl-start .bb-tab{ position:absolute; left:50%; top:-30px; transform:translateX(-50%) rotate(1.5deg); background:#E2382C; color:#FFF4DC; border:5px solid #2B1B14; border-radius:14px; box-shadow:5px 5px 0 #2B1B14; padding:6px 26px 4px; font:400 40px/1 'Bangers',sans-serif; letter-spacing:.05em; text-shadow:2px 2px 0 #2B1B14; white-space:nowrap; }
#bl-start .bl-sub{ font-size:25px !important; margin:0 0 10px !important; }
#bl-start .bl-sub .sz-setname{ color:#2E8B2E; }
#bl-start .bl-steps{ gap:8px !important; margin-bottom:12px !important; }
#bl-start .bl-step{ padding:6px 14px !important; }
#bl-start .bl-row{ gap:10px !important; margin-bottom:8px !important; }
#bl-start .bl-input{ width:290px !important; height:70px !important; font-size:25px !important; padding:0 14px !important; }
#bl-start .sz-mus{ height:70px !important; font-size:24px !important; padding:0 14px !important; white-space:nowrap; }
#bl-start .bl-go{ height:70px !important; padding:0 28px !important; font-size:46px !important; }
#bl-start .bl-input::placeholder{ font-size:22px; }
"""
rep("</style>", CSS4 + "</style>", h.count("</style>"))
# ===== v32: new soundtrack (Kody picked round-1 style A, funk band): OGG loops from music/make_bb_final.py, King's fort gets its own faster loop.
#        The old code song still plays until the files have loaded (or if they can't), so the game never goes silent. =====
JSM = r"""
/* v32 soundtrack: "Food Fight Funk" (main, 71 s loop) and "King of the Grill" (King's fort, 31 s loop), see audio/burger_blaster/CREDITS.md */
var BBM={ url:{ main:'audio/burger_blaster/funk_main.ogg', king:'audio/burger_blaster/funk_king.ogg', intro:'audio/burger_blaster/sting_intro.ogg', clear:'audio/burger_blaster/sting_clear.ogg', win:'audio/burger_blaster/sting_win.ogg', over:'audio/burger_blaster/sting_over.ogg' }, buf:{}, g:null, cur:null, src:null, fd:null, dk:null, last:0, tried:false, BASE:0.6 };
function bbmLoad(){ if(BBM.tried) return; BBM.tried=true;        // fetched and decoded as the page opens, so even the first Start has its sting
  var C=window.OfflineAudioContext||window.webkitOfflineAudioContext; if(!C) return; var oc; try{ oc=new C(2,1,44100); }catch(e){ return; }
  Object.keys(BBM.url).forEach(function(k){ fetch(BBM.url[k]).then(function(r){ if(!r.ok) throw new Error('no '+k); return r.arrayBuffer(); })
    .then(function(b){ return new Promise(function(res,rej){ oc.decodeAudioData(b,res,rej); }); }).then(function(d){ BBM.buf[k]=d; }).catch(function(){}); }); }
bbmLoad();
function bbmStop(t,fade){ if(!BBM.src) return; var s=BBM.src, fd=BBM.fd; BBM.src=null; BBM.cur=null;
  try{ fd.gain.cancelScheduledValues(t); fd.gain.setValueAtTime(Math.max(0.0001,fd.gain.value),t); fd.gain.linearRampToValueAtTime(0.0001,t+fade); s.stop(t+fade+0.05); }catch(e){} }
var bbSongStep=SONG.step;
SONG.step=function(ctx,g,i,t,sd){ BBM.last=ctx.currentTime;
  if(!BBM.buf.main) return bbSongStep(ctx,g,i,t,sd);                                   // files still loading: the old code song
  var want=(S&&S.started&&!S.over&&isBoss(S.level)&&BBM.buf.king)?'king':'main';
  if(g!==BBM.g||want!==BBM.cur){ var same=(g===BBM.g), fade=same?0.8:0.05; bbmStop(t,fade);
    var s=ctx.createBufferSource(), fd=ctx.createGain(), dk=ctx.createGain(); s.buffer=BBM.buf[want]; s.loop=true;
    fd.gain.setValueAtTime(0.0001,t); fd.gain.linearRampToValueAtTime(1,t+fade); dk.gain.value=BBM.BASE*(BBM.duckTill>t?0.3:1);
    s.connect(fd); fd.connect(dk); dk.connect(g.out); s.start(t); BBM.g=g; BBM.cur=want; BBM.src=s; BBM.fd=fd; BBM.dk=dk; }
  if(!(BBM.duckTill>ctx.currentTime)) BBM.dk.gain.setTargetAtTime(BBM.BASE*(SONG.busy()?1:0.6),ctx.currentTime,0.35); };              // reading a question: the band backs off
window.__BBM=BBM;   /* test hook */
setInterval(function(){ if(BBM.src&&AC&&AC.currentTime-BBM.last>2.5) bbmStop(AC.currentTime,0.3); },500);   // music turned off or the run ended
"""
rep("var KIT=SpitzKit.game(", JSM + "var KIT=SpitzKit.game(")
# ===== v33: Kody "intro and ending fanfares in the style of the bands": funk-band stings (music/make_bb_stings.py) replace the code fanfares.
#        Each one falls back to the old code sound if its file did not load. =====
JSS = r"""
/* v33 stings: start, fort clear, King fed, out of burgers. The music backs off under each one. */
function bbSting(k,vol){ var a=AC, b=BBM.buf[k]; if(!a||!b) return false; if(muted) return true;
  var s=a.createBufferSource(), g=a.createGain(); s.buffer=b; g.gain.value=vol; s.connect(g); g.connect(a.destination); s.start(a.currentTime+0.02);
  var t=a.currentTime; BBM.duckTill=t+b.duration; if(BBM.dk){ BBM.dk.gain.cancelScheduledValues(t); BBM.dk.gain.setTargetAtTime(BBM.BASE*0.3,t,0.05); }
  return true; }
var bbOldClear=SND.clear, bbOldWin=SND.win;
SND.clear=function(){ if(!bbSting('clear',0.85)) bbOldClear(); };
SND.win=function(){ if(!bbSting('win',1.0)){ bbOldClear(); bbOldWin(); } };
"""
rep("var KIT=SpitzKit.game(", JSS + "var KIT=SpitzKit.game(")
rep("SND.clear(); SND.win(); hud();", "SND.win(); hud();")
rep("hud(); jingle(); });", "hud(); if(!bbSting('intro',0.75)) jingle(); });")
rep("function endRun(){ S.over=true;", "function endRun(){ if(!S.won&&!S.over) bbSting('over',0.7); S.over=true;")
# ===== v34: game-feel pass (spitz-game-feel). Presentation only: no rule, score or timing changes. =====
# 1. screen shake: smooth summed sines that decay on real time (was random jitter that decayed per drawn frame), fully off with reduce motion
rep("if(shake>0.5){ c.setTransform(1,0,0,1,(Math.random()-0.5)*shake,(Math.random()-0.5)*shake); shake*=0.86; } else shake=0;",
    "if(shake>0.5&&!RM){ var st=now()/1000, sdt=Math.min(0.05,Math.max(0.004,st-(J.shT||st))); J.shT=st; c.setTransform(1,0,0,1,shake*0.55*Math.sin(st*51)*Math.cos(st*17),shake*0.45*Math.sin(st*69+1.3)); shake*=Math.pow(0.86,sdt*60); } else { shake=0; J.shT=0; }")
# 2. the score rolls up to its new total and pops when points land
rep("var scs=S.score.toLocaleString(); canvasText(scs,W-34,74,64,'#FFF4DC','right'); cx.save(); cx.font=\"64px \"+DF;",
    "if(J.ss==null||S.score<J.ss) J.ss=S.score; if(S.score>Math.round(J.ss)){ if(S.score-Math.round(J.ss)>(J.ssGap||0)) J.scPop=now(); J.ss+=Math.max(1,(S.score-J.ss)*0.18); if(J.ss>S.score) J.ss=S.score; } J.ssGap=S.score-Math.round(J.ss); var scs=Math.round(J.ss).toLocaleString(), spk=(!RM&&now()-(J.scPop||0)<260)?1+0.16*Math.sin(Math.PI*(now()-J.scPop)/260):1; canvasText(scs,W-34,74,64*spk,'#FFF4DC','right'); cx.save(); cx.font=\"64px \"+DF;")
rep("var anim=shake>0||", "var anim=shake>0||(J.ss!=null&&Math.round(J.ss)!==S.score)||")
# 3. Munchers squash wide and spring back tall when they're hit or fed (was an even puff)
rep("if(m.ouch>0){ k*=1+m.ouch*0.18; m.ouch=Math.max(0,m.ouch-0.08); }",
    "var sqx=1, sqy=1; if(m.ouch>0){ var ow=RM?0:Math.sin((1-m.ouch)*Math.PI*2.4)*m.ouch; sqx=1+0.24*ow; sqy=1-0.18*ow; k*=1+m.ouch*0.08; m.ouch=Math.max(0,m.ouch-0.08); }")
rep("var zk=k*(m.R||MUNCH_R)/22; c.scale(zk,zk);", "var zk=k*(m.R||MUNCH_R)/22; c.scale(zk*sqx,zk*sqy);")
# 4. banners pop in with a little overshoot
rep("sc=bt<10?0.6+bt*0.04:1;", "sc=RM?1:bt<14?0.6+0.4*bbBackOut(bt/14):1;")
JSF = """
function bbBackOut(k){ var c1=1.70158, c3=c1+1, m=k-1; return 1+c3*m*m*m+c1*m*m; }
"""
rep("var KIT=SpitzKit.game(", JSF + "var KIT=SpitzKit.game(")
# 5. answer tiles: a right answer pops, a wrong one gives a small soft nudge (never punishing)
CSS5 = """
.bb-tray .c.right{ animation:bbRightPop .36s cubic-bezier(.34,1.56,.64,1); }
.bb-tray .c.wrong{ animation:bbWrongNudge .34s ease-out; }
@keyframes bbRightPop{ 0%{ transform:scale(.9); } 100%{ transform:scale(1); } }
@keyframes bbWrongNudge{ 0%,100%{ transform:translateX(0); } 25%{ transform:translateX(-6px); } 55%{ transform:translateX(5px); } 80%{ transform:translateX(-2px); } }
@media (prefers-reduced-motion: reduce){ .bb-tray .c.right, .bb-tray .c.wrong{ animation:none; } }
"""
rep("</style>", CSS5 + "</style>", h.count("</style>"))

# ---- v35 (Kody 2026-11-29 "fix all" after balance check v34, reviews/balance_burger_blaster_deluxe_v34_2026-11-30/RESULTS.md) ----
# 1. F5 mid-shot was an unlimited undo: a reload refunds the burger in flight ONCE per run (an accident), after that the shot is spent
rep("if(S.fly){ S.burgers++; if(S.fly.spec) S.spec.unshift(S.fly.spec); S.shots=Math.max(0,S.shots-1); S.lvShots=Math.max(0,S.lvShots-1); S.fly=null; save(); }",
    "if(S.fly){ if(!S.flyBack){ S.flyBack=1; S.burgers++; if(S.fly.spec) S.spec.unshift(S.fly.spec); S.shots=Math.max(0,S.shots-1); S.lvShots=Math.max(0,S.lvShots-1); } S.fly=null; save(); }")
# 2. a special that has landed can't be set off any more (its hint goes, Space fires the next burger), and it clears away like a plain one.
#    The Onion Bomb still counts on the ground: it goes off by itself or with Space.
rep("return f.spec&&!f.used; })[0]||null;", "return f.spec&&!f.used&&(!f.hitAt||f.spec==='bomb'); })[0]||null;")
rep("(!b.spec&&b.hitAt&&stepN-b.hitAt>170)", "(b.hitAt&&stepN-b.hitAt>170&&!(b.spec==='bomb'&&!b.used))")
# 3. kinder end screen for a very low score: no 0 tiles, and the board line becomes a tip
rep("['Munchers fed',S.fed+S.bonked]].map(function(a){", "['Munchers fed',S.fed+S.bonked]].filter(function(a){ return !((a[0]==='Best streak'&&!S.best)||(a[0]==='Accuracy'&&!S.correct)); }).map(function(a){")
rep("$('bl-end').hidden=false;", "bbKindLine(acc2); $('bl-end').hidden=false;")
JSK = r"""
function bbKindLine(acc){ function go(){ try{ if(!(S.answered>=5&&acc<30)) return; var all=$('bl-end').querySelectorAll('*');
    for(var i=0;i<all.length;i++){ var e=all[i]; if(!e.children.length&&/^🎯 Get \d+% right/.test(e.textContent)) e.textContent='🎯 Tip: a right answer loads a special burger. Try for one right answer every fort!'; } }catch(err){} }
  go(); setTimeout(go,60); setTimeout(go,600); }
"""
rep("var KIT=SpitzKit.game(", JSK + "var KIT=SpitzKit.game(")
# 4. Shift+R box: the Y key only counts 1 s after the box opens and not as a held key (a masher's stray Y can't wipe the run)
rep("function askNew(o){ $('sz-ask').hidden=!o; }", "var askAt=0; function askNew(o){ if(o&&$('sz-ask').hidden) askAt=now(); $('sz-ask').hidden=!o; }")
rep("if(k0(e)==='y') newRun();", "if(k0(e)==='y'){ if(!e.repeat&&now()-askAt>1000) newRun(); }")
# 5a. skipping the fort-clear: the leftover confetti fades out instead of falling over the next fort's banner
rep("function nextLevel(){ if(S.over) return; S.level++; S.clearing=false;",
    "function nextLevel(){ if(S.over) return; try{ var cf=$('bl-confetti'); cf.style.transition='opacity .25s'; cf.style.opacity='0'; clearTimeout(bbCfT); bbCfT=setTimeout(function(){ cf.style.transition=''; cf.style.opacity=''; },2600); }catch(err){} S.level++; S.clearing=false;")
rep("var KIT=SpitzKit.game(", "var bbCfT=0;\nvar KIT=SpitzKit.game(")
# 5b. word pops (BONK, YUM) step up instead of landing on top of each other
rep("pops.push({x:x,y:y,t:t,c:c,life:0,sum:+mm[1]}); return; } pops.push({x:x,y:y,t:t,c:c,life:0,big:1}); }",
    "pops.push({x:x,y:bbPopY(x,y),t:t,c:c,life:0,sum:+mm[1]}); return; } pops.push({x:x,y:bbPopY(x,y),t:t,c:c,life:0,big:1}); } function bbPopY(x,y){ for(var k=0;k<6;k++){ var hit=false; for(var i=0;i<pops.length;i++){ var q=pops[i]; if(q.life<40&&Math.abs(q.x-x)<170&&Math.abs(q.y-y)<52){ hit=true; break; } } if(!hit) return y; y-=56; } return y; }")
# 6a. Space, Enter or a click during the fort's name banner opens the card now (the King still drops in first)
rep("if(e.key==='Enter'){ if(S.tray){ e.preventDefault(); if(e.repeat) return; trayNext(); } return; }",
    "if(e.key==='Enter'){ if(S.tray){ e.preventDefault(); if(e.repeat) return; trayNext(); } else if(bbEarlyTray()) e.preventDefault(); return; }")
rep("if(S.tray){ trayNext(); return; } if(skipClear()) return;", "if(S.tray){ trayNext(); return; } if(bbEarlyTray()) return; if(skipClear()) return;")
rep("cv.addEventListener('pointerdown',function(e){ lastInput=now(); if(!S.started||S.over||S.tray) return;",
    "cv.addEventListener('pointerdown',function(e){ lastInput=now(); if(!S.started||S.over||S.tray) return; if(bbEarlyTray()) return;")
JSE = r"""
function bbEarlyTray(){ if(FASTSIM||!S.started||S.over||S.won||S.tray||!S.trayDue||S.clearing) return false; if(fortOf(S.level).d==='king') return false; trayOpen(); return true; }
"""
rep("var KIT=SpitzKit.game(", JSE + "var KIT=SpitzKit.game(")
# 6b. King win: after the 2 s moment, say that Space goes on
rep("if(engine&&S.started&&!S.over){ var ls=liveSpec();",
    "if(S.won&&!S.over&&wonAt&&now()-wonAt>2000){ canvasText('SPACE or click to see your score',W/2,860,40,'#FFF4DC'); dirty=true; }\n  if(engine&&S.started&&!S.over){ var ls=liveSpec();")
# 7. the song fades out with the run instead of playing on for 2-3 s over the end screen
rep("SONG.step=function(ctx,g,i,t,sd){ BBM.last=ctx.currentTime;", "SONG.step=function(ctx,g,i,t,sd){ if(S&&S.over){ if(BBM.src) bbmStop(ctx.currentTime,0.6); return; } BBM.last=ctx.currentTime;")
rep("function endRun(){ if(!S.won&&!S.over) bbSting('over',0.7);", "function endRun(){ if(!S.won&&!S.over) bbSting('over',0.7); try{ if(BBM.src&&AC) bbmStop(AC.currentTime,0.8); }catch(err){}")

# ---- v36 (Kody 2026-11-29 8:04 PM: "the burger I get from the question flickers and takes forever to get into my pile") ----
# Cause: draw() asked for the next frame (dirty=true) but the loop cleared dirty right AFTER draw, so the +1 burger only got the
# 120 ms keep-alive redraw (about 8 fps = flicker), and it moved 1/60 s per DRAW, so its 0.6 s trip took about 4 s.
rep("if(dirty||anim||t-lastDraw>120){ draw(t); lastDraw=t; dirty=false; }", "if(dirty||anim||J.fly.length||t-lastDraw>120){ dirty=false; draw(t); lastDraw=t; }")
rep("J.fly=J.fly.filter(function(f){ f.t+=1/60;", "var bbFdt=Math.min(0.05,Math.max(0,(now()-(J.flyLast||now()))/1000)); J.flyLast=now(); J.fly=J.fly.filter(function(f){ f.t+=bbFdt;")

# ---- v37 (Kody 2026-11-30 7:51 AM) ----
# 1. King's happy dance: the crown-pop cut a full-width strip off the top of the sprite, so his ear tips vanished while the crown flew.
#    Now only the crown's own shape is lifted off; the ears stay on his head.
OLD_K = "if(cp<1){ c.save(); c.beginPath(); c.rect(-w5/2-20,-h5+cl*s5,w5+40,h5); c.clip(); c.drawImage(SPR,q5[0],q5[1],q5[2],q5[3],-w5/2,-h5,w5,h5); c.restore();\n      var cy=-h5-4*300*cp*(1-cp); c.save(); c.translate(0,cy+cl*s5/2); c.rotate(cp*Math.PI*4); c.drawImage(SPR,q5[0]+42,q5[1],74,cl,-37*s5,-cl*s5/2,74*s5,cl*s5); c.restore(); }"
NEW_K = ("if(cp<1){ var X0=-w5/2, Y0=-h5, crP=function(){ c.moveTo(X0+42*s5,Y0-2); c.lineTo(X0+116*s5,Y0-2); c.lineTo(X0+116*s5,Y0+31*s5); c.lineTo(X0+97*s5,Y0+31*s5); c.lineTo(X0+97*s5,Y0+38.5*s5); c.lineTo(X0+50*s5,Y0+38.5*s5); c.lineTo(X0+50*s5,Y0+31*s5); c.lineTo(X0+42*s5,Y0+31*s5); c.closePath(); };\n"
         "      c.save(); c.beginPath(); c.rect(X0-30,Y0-30,w5+60,h5+60); crP(); c.clip('evenodd'); c.drawImage(SPR,q5[0],q5[1],q5[2],q5[3],X0,Y0,w5,h5); c.restore();\n"
         "      var dy=-4*300*cp*(1-cp), px=X0+79*s5, py=Y0+19*s5; c.save(); c.translate(px,py+dy); c.rotate(cp*Math.PI*4); c.translate(-px,-py); c.beginPath(); crP(); c.clip(); c.drawImage(SPR,q5[0],q5[1],q5[2],q5[3],X0,Y0,w5,h5); c.restore(); }")
rep(OLD_K, NEW_K)
# 2. end screen score code box: Send my score sat alone on the left with its note centred under it. Now the button and its note share one row.
CSS6 = """
#bl-end .spz-code{ justify-content:flex-start; gap:12px 22px; }
#bl-end .spz-code .n{ flex:1 1 220px; flex-basis:auto; text-align:left; font-size:20px; }
#bl-end .spz-code .b{ text-align:left; }
"""
rep("</style>", CSS6 + "</style>", h.count("</style>"))

# ---- v38 (Kody 2026-11-30 8:00 AM: "rarely saw a TNT go off; a well placed burger often cleared a fort like it was nothing; I often broke boulders before getting them to roll") ----
# Boulders can't break (they roll and crush), TNT goes off on any burger hit or a hard knock, and the forts and Munchers are a bit sturdier,
# so the TNT and the boulder become the smart shot instead of any burger doing it all.
rep("var MAT={ wood:{d:0.0012,hp:18,pts:100,fric:0.8}, glass:{d:0.0008,hp:6,pts:50,fric:0.5}, stone:{d:0.0026,hp:48,pts:150,fric:0.9}, tnt:{d:0.0011,hp:4,pts:200,fric:0.8}, rock:{d:0.004,hp:60,pts:150,fric:0.6} };",
    "var MAT={ wood:{d:0.0012,hp:BBT.wood,pts:100,fric:0.8}, glass:{d:0.0008,hp:BBT.glass,pts:50,fric:0.5}, stone:{d:0.0026,hp:BBT.stone,pts:150,fric:0.9}, tnt:{d:0.0011,hp:BBT.tnt,pts:200,fric:0.8}, rock:{d:0.004,hp:1e9,pts:150,fric:0.6} };")
rep("var MUNCH_R=28, MUNCH_HP=2;", "var MUNCH_R=28, MUNCH_HP=BBT.mhp;")
rep("var dmg=Math.max(0,rel-1.0)*weight(o);", "var dmg=Math.max(0,rel-1.0)*weight(o); if(x.mat==='tnt'&&o.kind==='burger'&&rel>BBT.tntRel) dmg=99;")
rep("if(x.mat==='tnt') booms.push(", "if(x.mat==='tnt') S.tntN=(S.tntN||0)+1; if(x.mat==='tnt') booms.push(")
rep("var M=window.Matter, W=1664,", "var BBT={wood:40,glass:10,stone:85,tnt:1.0,mhp:4.5,tntRel:1.2};   /* v38 toughness (Kody: TNT rarely went off, one burger cleared a fort, boulders broke) */\nvar M=window.Matter, W=1664,")
# every fort after the first gets a TNT crate (two in the hard forts) on the roof right beside a Muncher's tower, where an aimed shot meets it
rep("  var nm=d.munchers.filter(function(m){ return !m.k; }).length, king=d.munchers.filter(function(m){ return m.k; })[0];",
    "  if(slot>0&&!d.munchers.some(function(m){ return m.k; })){ var tw=(n===202||n===205)?2:1, ms=d.munchers.slice().sort(function(){ return r()-0.5; });\n"
    "    for(var ti=0;ti<ms.length&&tw>0;ti++){ var dxs=[-75,75,-110,110]; for(var di=0;di<dxs.length;di++){ var tx=ms[ti].x+dxs[di]; if(free(tx,GY-25,50,50)){ var o3={m:'tnt',x:tx,y:GY-25,w:50,h:50,a:0}; d.blocks.push(o3); placed.push(o3); tw--; break; } } } }\n"
    "  var nm=d.munchers.filter(function(m){ return !m.k; }).length, king=d.munchers.filter(function(m){ return m.k; })[0];")
# ---- v39 (overnight check 2026-12-05): a wide picture keeps its own shape on the card. The two newest table questions (Find b
# "fbTable", Growth and decay "egTable") draw a 380x200 table. The card forced every picture into a 480x480 box, so that table sat
# between two near-black bars (the box's dark backing showing above and below it). Square pictures are exactly as before.
rep("</style>", ".bb-tray.vis .body .vis svg{ height:auto !important; }   /* v39: wide tables keep their shape (no dark bars) */\n</style>", h.count("</style>"))
# ---- v39: a very tall card stays on the screen. The newest Systems questions ("write the system from a story": a four-line
# story with four two-line answers) plus the reason shown after a miss made the card taller than the screen, so the reason and
# "Space or Enter" ran off the bottom. The card is drawn at 0.8 size from a fixed top; when it would pass the bottom it now
# shrinks just enough to fit (never below 0.69, which keeps the smallest text at 11 px on a 1366x620 Chromebook), and only
# then moves up toward the top of the screen. A card that already fits is not touched at all.
rep("b.style.setProperty('font-size',fz+'px','important'); }); } }catch(err){}\n  Array.prototype.forEach.call(el.querySelectorAll('canvas'),function(cv2){",
    "b.style.setProperty('font-size',fz+'px','important'); }); } }catch(err){}\n  bbFitTray(el);\n  Array.prototype.forEach.call(el.querySelectorAll('canvas'),function(cv2){")
rep("function trayTotal(){ return TRAY_N; }",
    "function bbFitTray(el){ try{ el.style.removeProperty('transform'); el.style.removeProperty('top'); var par=el.offsetParent; if(!par) return;\n"
    "  var gap=24, top=el.offsetTop, h=el.offsetHeight, room=par.clientHeight-gap-top; if(h*0.8<=room) return;\n"
    "  var k=Math.max(0.69,room/h); if(h*k>room){ top=Math.max(20,par.clientHeight-gap-h*k); el.style.setProperty('top',Math.round(top)+'px','important'); room=par.clientHeight-gap-top; k=Math.max(0.6,Math.min(k,room/h)); }\n"
    "  el.style.setProperty('transform','translate(-50%,0) rotate(-1deg) scale('+k.toFixed(3)+')','important'); }catch(err){} }\n"
    "function trayTotal(){ return TRAY_N; }")

# ---- v40 (Kody 2026-12-13: fixes from the ChatGPT play-test report, option "Bugs + fort fairness") ----
# 1. A burger that only hits the roof no longer wakes the whole fort. It used to: any burger touch woke every block, and the
#    "something is still moving" check counted the rolling burger itself, so a shot that never reached a tower could still
#    tip a shaky one over and feed Munchers (10 of 20 weak test shots scored). Now only a touch on a block or Muncher wakes it.
rep("if((a.kind==='burger'||b.kind==='burger')&&shotWoke!==shotStep&&rel>2){",
    "if((a.kind==='burger'||b.kind==='burger')&&a.kind!=='ground'&&b.kind!=='ground'&&shotWoke!==shotStep&&rel>2){")
rep("if(stepN%15===0&&M.Composite.allBodies(world).some(function(b){ return !b.isStatic&&!b.isSleeping&&b.speed>0.6; })) wakeAll();",
    "if(stepN%15===0&&M.Composite.allBodies(world).some(function(b){ return !b.isStatic&&!b.isSleeping&&b.kind!=='burger'&&b.speed>0.6; })) wakeAll();")
# 2. The aim line bends with the wind, the same way the wind pushes a flying burger (S.wind each step for 240 steps, above the roof).
rep("for(var i=1;i<=steps;i++){ vx*=fa; vy=vy*fa+GRAV; x+=vx; y+=vy;",
    "for(var i=1;i<=steps;i++){ vx*=fa; vy=vy*fa+GRAV; x+=vx; y+=vy; if(S&&S.wind&&i<240&&y<GY-40) vx+=S.wind;")
# 3. Mashing Space can't throw away burgers: while the last burger is still in the air and hasn't touched anything (up to 2.5 s),
#    Space only sets off a special. Dragging a new shot still works for kids who want a quick follow-up.
rep("fire(S.aim[0],S.aim[1]); } return; }",
    "if(!flying.some(function(b){ return b.main&&!b.hitFort&&stepN-b.born<150; })) fire(S.aim[0],S.aim[1]); } return; }")
rep("var bg=a.kind==='burger'?a:b.kind==='burger'?b:null; if(bg&&!bg.hitAt) bg.hitAt=stepN;",
    "var bg=a.kind==='burger'?a:b.kind==='burger'?b:null; if(bg&&!bg.hitAt) bg.hitAt=stepN; if(bg&&(bg===a?b:a).kind!=='ground') bg.hitFort=1;")
# 4. A drag too short to reach anything is cancelled (was 18% power, now 30%) and says "Pull farther!" while you hold it.
rep("if(!cancel&&d&&d[1]>0.18) fire(d[0],d[1]);", "if(!cancel&&d&&d[1]>=0.3) fire(d[0],d[1]);")
rep("c.lineWidth=2.5; c.strokeStyle='#2B1B14'; c.stroke(); }); c.globalAlpha=1; }",
    "c.lineWidth=2.5; c.strokeStyle='#2B1B14'; c.stroke(); }); c.globalAlpha=1; if(d&&d[1]<0.3) canvasText('Pull farther!',SL.x+40,SL.y-230,46,'#FF8A3D','left'); }\n"
    "  /* v40: first fling of the run: a finger shows the pull-back until the first burger flies */\n"
    "  if(ready&&S.level===0&&!S.shots&&!drag&&!S.trayDue){ var ph=RM?0.75:(now()%1700)/1700, e2=Math.min(1,ph/0.7), hx=SL.x-150*e2, hy=SL.y+60*e2; dirty=true;\n"
    "    c.save(); c.setLineDash([10,10]); c.lineWidth=4; c.strokeStyle='rgba(255,244,220,.85)'; c.beginPath(); c.moveTo(SL.x,SL.y); c.lineTo(hx,hy); c.stroke(); c.setLineDash([]);\n"
    "    c.beginPath(); c.arc(hx,hy,20,0,7); c.fillStyle='#FFF4DC'; c.fill(); c.lineWidth=5; c.strokeStyle='#2B1B14'; c.stroke(); c.restore();\n"
    "    canvasText('Drag back, then let go!',SL.x-170,SL.y-300,48,'#FFC53D','left'); canvasText('or aim with arrows, then Space',SL.x-170,SL.y-250,34,'#FFF4DC','left'); }")
# 5. Clear words for the bonus burger: it comes from using few burgers (3 stars), not from being quick.
rep("Clearing a fort wins a burger back (2 if you are quick).", "Clear a fort to win a burger back. Use few burgers to win 2!")
# 6. After a miss the explanation is bigger and darker, so a struggling reader sees the fix first.
rep("'<div class=\"foot\">'+foot+'</div>", "'<div class=\"foot'+(t.done&&!q.choices[t.picked].ok?' miss':'')+'\">'+foot+'</div>")
rep("</style>", ".bb-tray .foot.miss{ font-size:32px !important; color:#2B1B14 !important; }   /* v40: the fix after a miss reads first */\n</style>", h.count("</style>"))
# 7. Fair forts. Every generated fort is checked before it is built: for each Muncher, the burger paths that reach it without
#    first hitting a brick platform or a boulder are counted over a grid of aims. A fort where some Muncher has almost no way in
#    (the report's Fort 6: two brick steps with boulders in front, 15 burgers, no luck) is rebuilt from the next seed. Same seed
#    = same fort, so a reload still rebuilds the fort you were on. After 3 burgers, the hint says "try a high arc" when only
#    high shots can reach the Munchers that are left.
FAIR = r"""
/* v40 fair forts: count the aims whose burger reaches (tx,ty) before it meets a brick platform or a boulder */
var BB_FAIR=10;
function bbAims(tx,ty,obs,amin,amax,pmin){ var n=0, fa=1-0.002;
  for(var a=amin;a<=amax;a+=2) for(var pw=pmin||0.4;pw<=1.001;pw+=0.04){ var v=aimVel(a,pw), x=SL.x, y=SL.y, vx=v.x, vy=v.y, ok=false;
    for(var i=1;i<=420;i++){ vx*=fa; vy=vy*fa+GRAV; x+=vx; y+=vy; if(y>GY-18||x>W+40) break;
      if((x-tx)*(x-tx)+(y-ty)*(y-ty)<56*56){ ok=true; break; }
      var hit=false; for(var k=0;k<obs.length;k++){ var o=obs[k]; if(o.R){ if((x-o.x)*(x-o.x)+(y-o.y)*(y-o.y)<o.R*o.R){ hit=true; break; } } else if(Math.abs(x-o.x)<o.w&&Math.abs(y-o.y)<o.h){ hit=true; break; } }
      if(hit) break; }
    if(ok) n++; }
  return n; }
function bbFair(d){ var obs=[], dx=FX, low=1e9;
  d.statics.forEach(function(s){ obs.push({x:s.x+dx,y:s.y,w:s.w/2+28,h:s.h/2+28}); });
  d.blocks.forEach(function(o){ if(o.m==='rock') obs.push({x:o.x+dx,y:o.y,R:o.w/2+28}); });
  if(!obs.length) return 1e9;
  d.munchers.forEach(function(m){ if(m.k) return; low=Math.min(low,bbAims(m.x+dx,m.y,obs,-10,80)); });
  return low; }
var bbOldDef0=oldDef;
/* v40 variety: in the hard forts (6-8) at least one Muncher sits where a flat full-power shot can't reach it directly,
   so "always fire at 12 degrees" stops clearing late forts and the player has to pick a new shot */
function bbFlatProof(d){ var obs=[], dx=FX; d.statics.forEach(function(s){ obs.push({x:s.x+dx,y:s.y,w:s.w/2+28,h:s.h/2+28}); });
  d.blocks.forEach(function(o){ if(o.m==='rock'||o.m==='stone') obs.push(o.m==='rock'?{x:o.x+dx,y:o.y,R:o.w/2+28}:{x:o.x+dx,y:o.y,w:o.w/2+28,h:o.h/2+28}); });
  return d.munchers.some(function(m){ return !m.k&&bbAims(m.x+dx,m.y,obs,-10,22,0.84)===0; }); }
function bbGrade(n,d){ var f=bbFair(d); return (f>=BB_FAIR?2:0)+(n===202&&bbFlatProof(d)?1:0)+Math.min(f,1e6)/1e7; }
oldDef=function(n,slot){ var d=bbOldDef0(n,slot); if(n<200||n>205) return d; var s0=S.seed, k=0, best=d, bg=bbGrade(n,d), want=n===202?3:2;
  while(bg<want&&++k<10){ S.seed=s0+k*104729; var d2=bbOldDef0(n,slot), g2=bbGrade(n,d2); if(g2>bg){ best=d2; bg=g2; } }
  S.seed=s0; return best; };
window.__BBF={ fair:function(seed,lv,raw){ var s0=S.seed, o=oldDef; S.seed=seed; if(raw) oldDef=bbOldDef0; var d=levelDef(lv); oldDef=o; S.seed=s0; return bbFair(d); }, flat:function(seed,lv,raw){ var s0=S.seed, o=oldDef; S.seed=seed; if(raw) oldDef=bbOldDef0; var d=levelDef(lv); oldDef=o; S.seed=s0; return [fortOf(lv).d,bbFlatProof(d)]; }, hint:function(){ return bbHighArcHint(); } };   /* test hook (read only) */
function bbHighArcHint(){ var obs=[];
  statics.forEach(function(s){ obs.push({x:s.position.x,y:s.position.y,w:s.w/2+28,h:s.h/2+28}); });
  blocks.forEach(function(b){ if(b.mat==='rock'&&!b.dead) obs.push({x:b.position.x,y:b.position.y,R:b.w/2+28}); });
  if(!obs.length) return false;
  return munchers.some(function(m){ return m.state==='hungry'&&!m.king&&bbAims(m.position.x,m.position.y,obs,-10,34)===0&&bbAims(m.position.x,m.position.y,obs,36,80)>0; }); }
function bbFirstAim(){"""
rep("function bbFirstAim(){", FAIR)
rep("toast('Tough fort! Longer aim line');", "toast(bbHighArcHint()?'Tough fort! Try a high arc over the wall':'Tough fort! Longer aim line');")

# 8. The King has a tantrum halfway down his belly meter (Kody picked this over more King health): he hops up, yells
#    "MORE BURGERS!", and his landing stomp shoves the fort around him (no damage, no points), so his cover shifts and the
#    second half needs a fresh look. Step-based, so bots and reloads see the same thing.
rep("if(m.hp<=0){ feed(m,'fed'); return; } award(250,m.position.x,m.position.y-60,how+' +','#FFC53D'); }",
    "if(m.hp<=0){ feed(m,'fed'); return; } award(250,m.position.x,m.position.y-60,how+' +','#FFC53D'); if(!m.tantrum&&m.hp<=Math.ceil(m.hpMax/2)){ m.tantrum=1; J.tantrum={m:m,at:stepN+24}; } }")
rep("if(wakeSoon){ wakeSoon=false; wakeAll(); }",
    "if(wakeSoon){ wakeSoon=false; wakeAll(); }\n  if(J.tantrum&&stepN>=J.tantrum.at){ var tk=J.tantrum.m; if(tk.state!=='hungry'||world.bodies.indexOf(tk)<0) J.tantrum=null; else if(!J.tantrum.hop){ J.tantrum.hop=1; J.tantrum.at=stepN+38; wakeAll(); M.Body.setVelocity(tk,{x:0,y:-12}); pop(tk.position.x,tk.position.y-tk.R-70,'MORE BURGERS!','#FF6A3D'); SND.king(); }\n"
    "    else { J.tantrum=null; if(!RM) shake=Math.max(shake,9); rings.push({x:tk.position.x,y:tk.position.y+tk.R,R:300,t:0}); SND.boom(); M.Composite.allBodies(world).forEach(function(b){ if(b.isStatic||b.dead||b===tk||b.kind==='burger') return; var dx=b.position.x-tk.position.x, dy=b.position.y-tk.position.y, dd=Math.hypot(dx,dy); if(dd>300) return; var f=1-dd/300; if(b.isSleeping) M.Sleeping.set(b,false); M.Body.setVelocity(b,{x:b.velocity.x+(dd>1?dx/dd:0)*7*f,y:b.velocity.y-6*f}); }); dirty=true; } }")


# ---- v41 (Kody 2026-12-13: fixes from the second ChatGPT play-test report, 8.9/10) ----
# 1. The first-fling finger demo no longer shows under the question card (it waits until both questions are done).
rep("if(ready&&S.level===0&&!S.shots&&!drag&&!S.trayDue){", "if(ready&&S.level===0&&!S.shots&&!drag&&!S.trayDue&&!S.tray){")
# 2. Two right answers always load two specials. With 1 burger left, the second special had no burger to ride on
#    (the 2-for-2 bonus burger only arrives after the card), so it was lost. It is now owed and loaded with the bonus burger.
rep("if(traySpecials()<=SPEC_MAX&&S.spec.length<Math.max(0,S.burgers)){ S.spec.push(SPECS[S.specN++%3]); setTimeout(SND.special,200); } SND.correct(); }",
    "if(traySpecials()<=SPEC_MAX){ if(S.spec.length<Math.max(0,S.burgers)){ S.spec.push(SPECS[S.specN++%3]); setTimeout(SND.special,200); } else t.owed=(t.owed||0)+1; } SND.correct(); }")
rep("if(perfect){ var pb=giveBurgers(1); toast(pb.g?'2 for 2! +1 burger':'2 for 2! Pile full: +'+pb.pts+' points'); }",
    "if(perfect){ var pb=giveBurgers(1); toast(pb.g?'2 for 2! +1 burger':'2 for 2! Pile full: +'+pb.pts+' points'); }\n  while(t.owed>0&&S.spec.length<S.burgers){ S.spec.push(SPECS[S.specN++%3]); t.owed--; }")
# 3. Shot coach (12-14 deep pass: after 2 dry shots on forts 1-3, 5 after that): after 5 burgers in a fort without feeding or bonking a Muncher, a green dotted path shows one shot that
#    really reaches a hungry Muncher (wind included, around brick platforms, boulders and stone), with a ghost pouch to match.
#    It teaches the shot; it never breaks anything for you. It goes away once a Muncher goes down.
rep("S.lvShots=0; S.lvPar=d.par;", "S.lvShots=0; S.lvDry=0; J.coach=null; S.lvPar=d.par;")
rep("S.shots++; S.lvShots++;", "S.shots++; S.lvShots++; S.lvDry=(S.lvDry||0)+1; J.coach=null;")
rep("function feed(m,how){ m.state=how; m.t=0;", "function feed(m,how){ m.state=how; m.t=0; S.lvDry=0; J.coach=null;")
COACH = r"""
/* v41 shot coach: one aim that reaches a hungry Muncher, the way the burger really flies (wind too) */
function bbCoachHits(tx,ty,obs){ var out=[], fa=1-0.002;
  for(var a=-10;a<=80;a+=2) for(var pw=0.4;pw<=1.001;pw+=0.03){ var v=aimVel(a,pw), x=SL.x, y=SL.y, vx=v.x, vy=v.y, ok=false;
    for(var i=1;i<=420;i++){ vx*=fa; vy=vy*fa+GRAV; x+=vx; y+=vy; if(S.wind&&i<240&&y<GY-40) vx+=S.wind; if(y>GY-12||x>W+40) break;
      if((x-tx)*(x-tx)+(y-ty)*(y-ty)<46*46){ ok=true; break; }
      var hit=false; for(var k=0;k<obs.length;k++){ var o=obs[k]; if(o.R){ if((x-o.x)*(x-o.x)+(y-o.y)*(y-o.y)<o.R*o.R){ hit=true; break; } } else if(Math.abs(x-o.x)<o.w&&Math.abs(y-o.y)<o.h){ hit=true; break; } }
      if(hit) break; }
    if(ok) out.push([a,Math.round(pw*100)/100]); }
  return out; }
function bbCoach(){ var tg=munchers.filter(function(m){ return m.state==='hungry'&&!m.king; }); if(!tg.length) return {none:1};
  var hard=[], soft=[]; statics.forEach(function(s){ var o={x:s.position.x,y:s.position.y,w:s.w/2+24,h:s.h/2+24}; hard.push(o); soft.push(o); });
  blocks.forEach(function(b){ if(b.dead) return; if(b.mat==='rock'){ var o={x:b.position.x,y:b.position.y,R:b.w/2+24}; hard.push(o); soft.push(o); } else if(b.mat==='stone') hard.push({x:b.position.x,y:b.position.y,w:b.w/2+22,h:(b.h||b.w)/2+22}); });
  var best=null; [hard,soft].some(function(obs){ tg.forEach(function(m){ var hs=bbCoachHits(m.position.x,m.position.y,obs); if(hs.length&&(!best||hs.length>best.hs.length)) best={m:m,hs:hs}; }); return !!best; });
  if(!best) return {none:1};
  var ca=0, cp=0; best.hs.forEach(function(q){ ca+=q[0]; cp+=q[1]; }); ca/=best.hs.length; cp/=best.hs.length;
  var pick=best.hs.reduce(function(o,q){ var d=Math.abs(q[0]-ca)/10+Math.abs(q[1]-cp)/0.1; return !o||d<o.d?{q:q,d:d}:o; },null).q;
  var tx=best.m.position.x, ty=best.m.position.y, pts=path(pick[0],pick[1],420), cut=pts.length;
  for(var i=0;i<pts.length;i++) if(Math.hypot(pts[i][0]-tx,pts[i][1]-ty)<62){ cut=i+1; break; }
  return {a:pick[0],pw:pick[1],tx:tx,ty:ty,pts:pts.slice(0,cut)}; }
function bbDrawCoach(c){ if(!S||!S.started||S.over||S.clearing||S.tray||S.trayDue||(S.lvDry||0)<(S.level<3?2:5)||flying.length||!haveBurger()) return;
  if(!J.coach){ J.coach=bbCoach(); if(!J.coach.none) toast('Here is a shot that works: match the green path!'); }
  var co=J.coach; if(co.none) return; var t=now();
  c.save(); co.pts.forEach(function(p,i){ c.globalAlpha=0.9; c.beginPath(); c.arc(p[0],p[1],7,0,7); c.fillStyle='#9BE87A'; c.fill(); c.lineWidth=2.5; c.strokeStyle='#2B1B14'; c.stroke(); });
  var rr=58+(RM?0:Math.sin(t/180)*6); c.globalAlpha=1; c.setLineDash([12,9]); c.lineWidth=6; c.strokeStyle='#9BE87A'; c.beginPath(); c.arc(co.tx,co.ty,rr,0,7); c.stroke(); c.setLineDash([]);
  var px=SL.x-Math.cos(co.a*Math.PI/180)*co.pw*PULL*0.55*1.45, py=SL.y+Math.sin(co.a*Math.PI/180)*co.pw*PULL*0.55*1.45;
  c.globalAlpha=0.85; c.setLineDash([8,8]); c.lineWidth=4; c.strokeStyle='#9BE87A'; c.beginPath(); c.moveTo(SL.x,SL.y); c.lineTo(px,py); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.arc(px,py,22,0,7); c.fillStyle='rgba(155,232,122,.55)'; c.fill(); c.lineWidth=4; c.strokeStyle='#2B1B14'; c.stroke(); c.restore();
  var top=co.pts.reduce(function(o,p){ return p[1]<o[1]?p:o; },co.pts[0]||[SL.x,SL.y]);
  canvasText('Try this shot!',Math.max(SL.x+120,Math.min(W-260,top[0])),Math.max(150,top[1]-40),44,'#9BE87A'); dirty=true; }
/* v41 the King's entrance: after he thuds down he roars for his burgers before the card comes in */
function bbKingRoar(){ if(!S||S.over||S.won||S.tray||fortOf(S.level).d!=='king') return; var k=munchers.filter(function(m){ return m.king; })[0]; if(!k) return;
  SND.king(); if(!RM) shake=Math.max(shake,8); rings.push({x:k.position.x,y:k.position.y+k.R,R:340,t:0}); k.madUntil=now()+1400; k.ouch=0.6;
  pop(k.position.x,k.position.y-k.R-90,'BRING ME BURGERS!','#FF6A3D'); dirty=true; }
function bbFirstAim(){"""
rep("function bbFirstAim(){", COACH)
rep("canvasText('Drag back, then let go!',SL.x-170,SL.y-300,48,'#FFC53D','left'); canvasText('or aim with arrows, then Space',SL.x-170,SL.y-250,34,'#FFF4DC','left'); }",
    "canvasText('Drag back, then let go!',SL.x-170,SL.y-300,48,'#FFC53D','left'); canvasText('or aim with arrows, then Space',SL.x-170,SL.y-250,34,'#FFF4DC','left'); }\n  bbDrawCoach(c);")
# 4. The special's "what Space does" line under the loaded burger is bigger, with the action in capitals.
rep("canvasText(SPEC[lsp].name.toUpperCase()+' loaded',SL.x-150,SL.y-120,36,SPEC[lsp].c,'left'); canvasText('Space in the air: '+SPEC[lsp].tip,SL.x-150,SL.y-84,26,'#FFF4DC','left');",
    "canvasText(SPEC[lsp].name.toUpperCase()+' loaded',SL.x-150,SL.y-128,38,SPEC[lsp].c,'left'); canvasText('Space in the air: '+SPEC[lsp].tip.toUpperCase()+'!',SL.x-150,SL.y-86,34,'#FFF4DC','left');")
rep("hint:function(){ return bbHighArcHint(); } };", "hint:function(){ return bbHighArcHint(); }, coach:function(){ var o=bbCoach(); return o.none?null:{a:o.a,pw:o.pw,tx:Math.round(o.tx),ty:Math.round(o.ty)}; } };")   # v41 test hook
# 5. A drag can't launch a second burger in the first second of the last one's flight (Space already waits for it to hit).
rep("if(!cancel&&d&&d[1]>=0.3) fire(d[0],d[1]); }",
    "if(!cancel&&d&&d[1]>=0.3){ if(flying.some(function(b){ return b.main&&!b.hitFort&&stepN-b.born<60; })){ toast('Wait for it to land!'); return; } fire(d[0],d[1]); } }")
# 6. A long explanation after a miss puts its last sentence (the fix) on its own bold line.
rep("if(pw&&pe.indexOf(pw.replace(/[.!]+$/,'').slice(0,28))>=0) return e; return (w+' '+e).trim(); }",
    "return bbFixLine(pw&&pe.indexOf(pw.replace(/[.!]+$/,'').slice(0,28))>=0?e:(w+' '+e).trim()); }\n"
    "function bbFixLine(s){ var plain=s.replace(/<[^>]*>/g,''); if(plain.length<110) return s; var re=/[.!?] (?=\\S)/g, m, cut=-1;\n"
    "  while((m=re.exec(s))){ var hd=s.slice(0,m.index+1), tl=s.slice(m.index+2), bal=function(x){ return (x.match(/<[a-z]/gi)||[]).length===(x.match(/<\\//g)||[]).length; };\n"
    "    if(bal(hd)&&bal(tl)&&hd.replace(/<[^>]*>/g,'').length>=25&&tl.replace(/<[^>]*>/g,'').length>=12) cut=m.index; }\n"
    "  return cut<0?s:s.slice(0,cut+1)+'<b class=\"fix\">'+s.slice(cut+2)+'</b>'; }")
rep("</style>", ".bb-tray .foot b.fix{ display:block; margin-top:6px; font-weight:800; color:#2B1B14; }   /* v41: the fix gets its own line */\n</style>", h.count("</style>"))
# 7. The King gets a real entrance: he drops in, roars "BRING ME BURGERS!" with a stomp, then his card comes in (2.5 s, was 1.15 s).
rep("if(!FASTSIM){ var lv0=S.level; S.tray=null; S.trayDue=1; save(); setTimeout(function(){ if(!S.over&&!S.won&&!S.clearing&&!S.tray&&S.trayDue&&S.level===lv0) trayOpen(); },code==='king'?1150:1100); }",
    "if(!FASTSIM){ var lv0=S.level; S.tray=null; S.trayDue=1; save(); if(code==='king') setTimeout(bbKingRoar,1250); setTimeout(function(){ if(!S.over&&!S.won&&!S.clearing&&!S.tray&&S.trayDue&&S.level===lv0) trayOpen(); },code==='king'?2500:1100); }")

# ---- v42 (Kody 2026-12-15, playtest a4aec94f run 7, Fix r:question-card-readable) ----
# The King's card covered his "FEED HIM 4 MORE" meter and sat over the half-faded "THE KING!" banner.
# 1. On the King's fort the card starts just below the meter pill (canvas y 150-220), so the goal stays readable.
#    A card too tall for that still shrinks and moves up exactly as before (bbFitTray), so it never leaves the screen.
rep("function bbFitTray(el){ try{ el.style.removeProperty('transform'); el.style.removeProperty('top'); var par=el.offsetParent; if(!par) return;\n",
    "function bbFitTray(el){ try{ el.style.removeProperty('transform'); el.style.removeProperty('top'); var par=el.offsetParent; if(!par) return;\n"
    "  if(S&&!S.won&&fortOf(S.level).d==='king'){ var kcv=$('bl-canvas'), ktop=Math.round(kcv.offsetTop+238*kcv.offsetHeight/H); if(ktop>el.offsetTop) el.style.setProperty('top',ktop+'px','important'); }\n")
# 2. The King's name banner has had its 2.5 s (drop-in and roar); it goes when his card comes in instead of fading behind it.
rep("function trayOpen(){ if(banner&&!banner.stars&&banner.t<110) banner.t=110; S.trayDue=0;",
    "function trayOpen(){ if(banner&&!banner.stars&&banner.t<110) banner.t=110; if(banner&&!banner.stars&&fortOf(S.level).d==='king') banner=null; S.trayDue=0;")

open(dst, 'w').write(h); print('polish_patch ok', len(h))
