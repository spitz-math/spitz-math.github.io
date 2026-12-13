//@@ ART
/* ================= REMASTER ART: the Lantern Peak climber and pixel-art ledges =================
   Same tower, same rules. Only the drawing changed: the hero is the Lantern Peak sprite (2x, crisp pixels), ledges are
   pixel rock with grass, snow or metal on top, checkpoints are lanterns that light up, and each zone has its own sky. */
var PIX=window.LPPIX||null, HERO=null, BG1=null, HS=2;
if(PIX){ HERO=new Image(); HERO.src=PIX.hero; BG1=new Image(); BG1.src=PIX.bg1; }
function ready(im){ return !!(im&&im.complete&&im.naturalWidth>0); }
/* draw w x h "art pixels" with draw(g), then blow them up s times with no smoothing */
function pxc(w,h,s,draw){ var a=document.createElement('canvas'); a.width=w; a.height=h; var g=a.getContext('2d'); draw(g); if(s===1) return a;
  var b=document.createElement('canvas'); b.width=w*s; b.height=h*s; var g2=b.getContext('2d'); g2.imageSmoothingEnabled=false; g2.drawImage(a,0,0,b.width,b.height); return b; }
function srnd(seed){ var s=seed|0; return function(){ s=s+0x6D2B79F5|0; var t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
/* ledge colors for each zone, plus the special ledges (same meaning as before: ice is pale blue, crumbling is cracked brown) */
var PAL=[ {rock:'#6E5B4A',rock2:'#5E4D3F',hi:'#86705C',top:'#7DB45E',top2:'#5E9A4A',tuft:'#A6D67A',line:'#2A1B2E'},
          {rock:'#6B6A8E',rock2:'#5A5979',hi:'#8584A8',top:'#F2B47C',top2:'#D88E5E',tuft:'#FFD3A0',line:'#2A1B2E'},
          {rock:'#4C5470',rock2:'#3F465E',hi:'#646E8E',top:'#EEF3FF',top2:'#B9C4DE',tuft:'#FFFFFF',line:'#141A30'},
          {rock:'#4B3A6E',rock2:'#3E2F5C',hi:'#634C8E',top:'#C77DFF',top2:'#9B5BD6',tuft:'#E2B8FF',line:'#140E24',brick:true},
          {rock:'#5F6372',rock2:'#4E5260',hi:'#7A7F90',top:'#FFE44D',top2:'#D8BC30',tuft:'#FFF6A8',line:'#12141C',metal:true} ];
var PAL_ICE={rock:'#8ED8F8',rock2:'#74C4EA',hi:'#D2F2FF',top:'#E8FAFF',top2:'#B8ECFF',tuft:'#FFFFFF',line:'#1A4A6A',ice:true},
    PAL_CR={rock:'#8A5A3A',rock2:'#744A2E',hi:'#A87250',top:'#C98B5A',top2:'#A87046',tuft:'#E0A878',line:'#2A1B12',crack:true};
/* one ledge = a left cap, repeating middles (3 kinds so it never looks tiled) and a right cap, each 14 art pixels tall at 2x */
var LT={}, TH=14;
function ledgeTiles(key,c){ if(LT[key]) return LT[key];
  function col(g,x,top,r){ var lip=(r()<0.35)?1:0;
    g.fillStyle=c.line; g.fillRect(x,0,1,1); g.fillRect(x,TH-1,1,1);
    g.fillStyle=c.top; g.fillRect(x,1,1,3); g.fillStyle=c.top2; g.fillRect(x,4,1,1+lip);
    for(var y=5+lip;y<TH-1;y++){ g.fillStyle=(c.brick?((y===9)||((x+(y>9?4:0))%8===0)):c.metal?(y===9||x%12===0):(r()<0.16))?c.rock2:c.rock; g.fillRect(x,y,1,1); }
    if(r()<0.18){ g.fillStyle=c.tuft; g.fillRect(x,1,1,1); }
    if(!c.brick&&!c.metal&&r()<0.08){ g.fillStyle=c.hi; g.fillRect(x,7+Math.floor(r()*4),2,1); }
    if(c.metal&&x%12===3){ g.fillStyle=c.hi; g.fillRect(x,11,1,1); } }
  var o={M:[]}, k;
  for(k=0;k<3;k++) o.M.push(pxc(24,TH+(c.ice?6:0),HS,function(g){ var r=srnd(k*977+key.length*31); for(var x=0;x<24;x++) col(g,x,true,r);
    if(c.crack){ g.fillStyle=c.line; [[5,6],[6,7],[6,8],[7,9],[8,10],[16,5],[17,6],[16,7],[17,8],[18,9]].forEach(function(q){ g.fillRect(q[0],q[1],1,1); }); }
    if(c.ice){ g.fillStyle='#FFFFFF'; g.fillRect(3+k*5,2,4,1); g.fillStyle='#BFE3FF'; [[4,3],[12,4],[19,2]].forEach(function(q,j){ if((j+k)%3===2) return; g.fillRect(q[0],TH,3,1); g.fillRect(q[0]+1,TH,1,q[1]); }); } }));
  function cap(left){ return pxc(6,TH,HS,function(g){ var r=srnd(left?11:23); for(var x=0;x<6;x++) col(g,x,true,r);
    var e=left?0:5, e2=left?1:4; g.clearRect(e,0,1,2); g.clearRect(e,TH-2,1,2); g.fillStyle=c.line; g.fillRect(e,2,1,TH-4); g.fillRect(e2,0,1,1); g.fillRect(e2,TH-1,1,1); g.fillRect(e2+(left?-1:1)*0,1,1,1); g.fillRect(e2,TH-2,1,1); }); }
  o.L=cap(true); o.R=cap(false); return LT[key]=o; }
function drawLedge(px,py,w,key,c,seed){ var t=ledgeTiles(key,c), X=Math.round(px), Y=Math.round(py), cw=6*HS, mw=24*HS, end=X+Math.round(w)-cw, j=0;
  cx.fillStyle='rgba(0,0,0,.22)'; cx.fillRect(X+6,Y+8,Math.round(w),TH*HS);
  for(var x=X+cw;x<end;x+=mw){ var m=t.M[(seed+j++)%3], ww=Math.min(mw,end-x); cx.drawImage(m,0,0,ww,m.height,x,Y,ww,m.height); }
  cx.drawImage(t.L,X,Y); cx.drawImage(t.R,end,Y); }
function zKey(z){ var i=ZONES.indexOf(z); return i<0?0:i; }
function drawPlat(p,py,z){ var x0=cxAt(p,gt), px=x0-p.w/2, k=p.kind, a=1;
  if(p.goneAt){ var gtime=gt-p.goneAt; if(gtime<0.7){ py+=gtime*gtime*1400; a=1-gtime/0.7; } else if(gtime>RETURN_S-0.6){ a=(gtime-(RETURN_S-0.6))/0.6*0.9; } else return; }
  else if(p.crAt){ px+=Math.round(Math.sin(gt*70)*3); }
  cx.globalAlpha=a; px=Math.round(px); py=Math.round(py);
  if(k==='spring'){ var bo=p.boing!==undefined&&gt-p.boing<0.25?Math.round(Math.sin((gt-p.boing)/0.25*Math.PI)*10):0, L='#2A1B2E';
    cx.fillStyle='rgba(0,0,0,.22)'; cx.fillRect(px+6,py+34,p.w,8);
    cx.fillStyle=L; cx.fillRect(px,py+28,p.w,10); cx.fillStyle='#566074'; cx.fillRect(px+2,py+30,p.w-4,6); cx.fillStyle='#8A93A8'; cx.fillRect(px+2,py+30,p.w-4,2);   // base
    [0.22,0.5,0.78].forEach(function(f){ var sx=Math.round(px+p.w*f), top=py+8+bo, n=4, hgt=(py+28-top)/n;                                                       // coils
      for(var s=0;s<n;s++){ var yy=Math.round(top+s*hgt); cx.fillStyle=L; cx.fillRect(sx-12,yy,24,6); cx.fillStyle=s%2?'#AEB7CA':'#E2E7F0'; cx.fillRect(sx-10,yy+2,20,2); } });
    cx.fillStyle=L; cx.fillRect(px,py-6+bo,p.w,16); cx.fillStyle='#E8553D'; cx.fillRect(px+2,py-4+bo,p.w-4,12); cx.fillStyle='#FFB199'; cx.fillRect(px+6,py-2+bo,p.w-12,2);   // pad
    cx.fillStyle='#B83A2A'; cx.fillRect(px+2,py+6+bo,p.w-4,2); }
  else { var c=k==='ice'?PAL_ICE:k==='crumble'?PAL_CR:PAL[zKey(z)], key=k==='ice'?'ice':k==='crumble'?'cr':'z'+zKey(z);
    drawLedge(px,py,p.w,key,c,p.i);
    if(p.amp){ cx.fillStyle='#2A1B2E'; arrow(px+12,py+14,-1,'#2A1B2E',1); arrow(px+p.w-12,py+14,1,'#2A1B2E',1); arrow(px+12,py+14,-1,'#FFF04D',0); arrow(px+p.w-12,py+14,1,'#FFF04D',0); } }
  cx.globalAlpha=1; }
/* a little pixel arrow on a moving ledge, pointing out (o = 1 draws the outline, a size larger) */
function arrow(x,y,d,col,o){ cx.fillStyle=col; for(var i=0;i<5+o;i++){ var hh=2*(5+o-i)-1; cx.fillRect(x+d*(i*2)-(d<0?2:0)+(o?-d*2:0),y-hh,2,hh*2); } }

//@@ MAN
/* the climber: Lantern Peak sprite frames, picked from what the body is doing */
var TINT={};
function tinted(col){ if(TINT[col]) return TINT[col]; if(!ready(HERO)) return null; var c=document.createElement('canvas'); c.width=HERO.naturalWidth; c.height=HERO.naturalHeight;
  var g=c.getContext('2d'); g.drawImage(HERO,0,0); g.globalCompositeOperation='source-in'; g.fillStyle=col; g.fillRect(0,0,c.width,c.height); return TINT[col]=c; }
function heroFrame(){ if(!P.on) return P.vy>60?'jump':'fall'; if(P.sq>0.45) return 'land'; if(Math.abs(P.vx)>40) return Math.sin(P.walk*16)>0?'run':'idle'; return 'idle'; }
function drawMan(x,y,ghost){ var air=!P.on, f=P.face||1, sq=P.sq, sx=1+0.16*sq, syy=1-0.16*sq;
  if(air&&!P.spin){ var st=Math.min(0.08,Math.abs(P.vy)/16000); sx-=st; syy+=st; }
  cx.save(); cx.translate(Math.round(x),Math.round(y)); cx.imageSmoothingEnabled=false;
  if(!air&&!ghost){ cx.fillStyle='rgba(0,0,0,.28)'; cx.fillRect(-20,-3,40,6); cx.fillRect(-14,-5,28,10); }
  if(P.rot){ cx.translate(0,-40); cx.rotate(P.rot); cx.translate(0,40); }
  cx.scale(sx,syy);
  var tb=turbo();
  if(!ghost&&tb&&(Math.abs(P.vx)>200||air)){ var fl=Math.round(10+tb*8+Math.random()*8), fc=tb>=3?'#FF6BD6':tb>=2?'#FF8A1F':'#FFC93C';    // Turbo shoes: pixel flames
    [-10,8].forEach(function(lx){ var bx=lx-(air?0:f*4); cx.fillStyle=fc; for(var i=0;i<fl;i+=4){ var wv=Math.max(2,10-i*0.6); if(air) cx.fillRect(bx-wv/2+2,i,wv,4); else cx.fillRect(bx-f*i*0.8-wv/2+2,-6-i*0.2,wv,4); }
      cx.fillStyle='#FFF6C8'; cx.fillRect(bx,air?0:-6,4,4); }); }
  var fr=heroFrame(), r=PIX&&PIX.heroF[fr], img=ghost?tinted(ghost):(ready(HERO)?HERO:null);
  if(r&&img){ var w=r[2]*HS, h=r[3]*HS; cx.scale(f,1); cx.drawImage(img,r[0],r[1],r[2],r[3],-Math.round(w/2),-h,w,h); cx.scale(f,1); }
  else if(!ghost){ cx.fillStyle='#E8553D'; cx.fillRect(-18,-70,36,70); }          // art not loaded yet: a plain block, never a blank
  if(!ghost&&P.glide){ var Lc='#2A1B2E'; cx.fillStyle=Lc; cx.fillRect(-40,-122,80,6); cx.fillRect(-46,-116,92,8); cx.fillStyle='#FF8A5C'; cx.fillRect(-36,-120,72,4); cx.fillStyle='#FFC23D'; cx.fillRect(-42,-114,84,4);
    cx.fillStyle=Lc; cx.fillRect(-40,-108,2,30); cx.fillRect(38,-108,2,30); cx.fillRect(-2,-108,2,24); }
  if(!ghost&&tb){ cx.fillStyle=['','#FFC93C','#FF8A1F','#FF6BD6'][tb]; cx.fillRect(-18,-6,14,4); cx.fillRect(4,-6,14,4); }    // glowing soles
  if(!ghost&&(buffOn('rocket')||P.vy>1900)){ var rf=Math.round(40+Math.random()*30);
    for(var k=0;k<rf;k+=6){ var ww=Math.max(4,24-k*0.4); cx.fillStyle=k<rf*0.45?'#FFF04D':'#FF8A1F'; cx.fillRect(-ww/2,k,ww,6); } }
  cx.restore();
  /* running fast kicks up a little dust */
  if(!ghost&&!air&&Math.abs(P.vx)>0.75*VMAX&&Math.random()<0.18&&dust.length<70) dust.push({x:x-f*16,h:P.h+2,vx:-f*(60+Math.random()*80),vy:40+Math.random()*60,t:0.12,col:'rgba(255,248,232,.7)'}); }

//@@ BACK
/* the sky behind the tower: stepped pixel bands, the Pinewood valley at the bottom, then one big sky thing per zone */
function bandStrip(c,sk){ var A=sk[0].match(/\d+/g).map(Number), B=sk[1].match(/\d+/g).map(Number), n=14, bh=Math.ceil(H/n);
  for(var b=0;b<n;b++){ var k=b/(n-1); c.fillStyle='rgb('+A.map(function(v,j){ return Math.round(v+(B[j]-v)*k); }).join(',')+')'; c.fillRect(0,b*bh,1,bh+1); } }
var SKYOBJ={};
function skyObj(i){ if(SKYOBJ[i]) return SKYOBJ[i]; var o=null;
  if(i===1) o=pxc(40,40,5,function(g){ for(var y=0;y<40;y++) for(var x=0;x<40;x++){ var d=Math.hypot(x-19.5,y-19.5); if(d<19){ g.fillStyle=d<13?'#FFE6A8':d<16?'#FFC27A':'#FF9A6A'; g.fillRect(x,y,1,1); } }
    g.fillStyle='rgba(255,154,106,.0)'; [26,30,33].forEach(function(y,j){ g.clearRect(0,y,40,1+j); }); });                      // the setting sun, with bands cut through it
  else if(i===2) o=pxc(120,40,4,function(g){ var r=srnd(5); var hs=[]; for(var x=0;x<120;x++){ var h=14+Math.round(20*Math.abs(Math.sin(x/17+1))+6*Math.abs(Math.sin(x/6.1))); hs.push(Math.min(40,h)); }
    for(x=0;x<120;x++){ for(var y=40-hs[x];y<40;y++){ g.fillStyle=y<40-hs[x]+4?'#DCE6FA':y<40-hs[x]+12?'#8E9CC8':'#6E7AA6'; g.fillRect(x,y,1,1); } } });           // far snowy peaks
  else if(i===3) o=pxc(44,30,5,function(g){ for(var y=0;y<30;y++) for(var x=0;x<44;x++){ var dx=x-21.5, dy=y-14.5, d=Math.hypot(dx,dy);
      if(d<10){ g.fillStyle=(dy<-3)?'#E0B8FF':(dy<3)?'#B98BFF':'#8A5CD6'; g.fillRect(x,y,1,1); }
      else if(Math.abs(dy*2.6-dx*0.6)<2.2&&Math.abs(dx)<21&&!(d<10.5&&dy<0)){ g.fillStyle='#FFC6F0'; g.fillRect(x,y,1,1); } } });         // a ringed planet
  else if(i===4) o=pxc(48,48,6,function(g){ for(var y=0;y<48;y++) for(var x=0;x<48;x++){ var d=Math.hypot(x-23.5,y-23.5); if(d<22){ g.fillStyle=d<20?'#F4F0DC':'#D9D2B0'; g.fillRect(x,y,1,1); } }
    [[15,14,5],[30,22,4],[20,31,3],[33,11,2],[11,26,2]].forEach(function(q){ for(var y=-q[2];y<=q[2];y++) for(var x=-q[2];x<=q[2];x++) if(x*x+y*y<=q[2]*q[2]){ g.fillStyle=(x+y<0)?'#C9C1A0':'#E2DBBE'; g.fillRect(q[0]+x,q[1]+y,1,1); } }); });   // the moon
  return SKYOBJ[i]=o; }
var BGC=null;
function bg1(){ if(BGC) return BGC; BGC=document.createElement('canvas'); BGC.width=W; BGC.height=594; var g=BGC.getContext('2d'); g.imageSmoothingEnabled=false; g.drawImage(BG1,0,0,W,594); return BGC; }   // scaled once, not every frame
var CLOUD=null;
function cloud(){ return CLOUD||(CLOUD=pxc(48,14,5,function(g){ g.fillStyle='#FFFFFF'; g.fillRect(8,6,34,6); g.fillRect(14,2,12,4); g.fillRect(24,4,12,2); g.fillRect(4,9,42,4);
  g.fillStyle='#DCEBF2'; g.fillRect(4,12,42,2); })); }
function drawBack0(m){ var i, y, zi=zoneIx(m), wz=function(j){ var z=ZONES[j], n=ZONES[j+1], a=Math.min(1,Math.max(0,(m-z.m+40)/60)), b=n?Math.min(1,Math.max(0,(n.m-m)/40)):1; return Math.min(a,b); };
  cx.imageSmoothingEnabled=false;
  /* stars come out as the sky darkens (square pixels, a slow twinkle) */
  var sa=Math.min(0.9,Math.max(0,(m-180)/300)); if(sa>0){ cx.fillStyle='#fff'; for(i=0;i<70;i++){ cx.globalAlpha=sa*(0.5+0.5*((i*37)%10)/10); y=Math.round((((i*193)%H)+cam*0.08)%H); cx.fillRect((i*271)%W,y,(i%3)?2:4,(i%3)?2:4); } cx.globalAlpha=1; }
  /* one big thing in the sky for each zone: the sun at Sunset Cliffs, far peaks at Ice Peaks, a planet at Star Tower, the moon at Moon Base */
  for(i=1;i<ZONES.length;i++){ var a=wz(i); if(a<=0.01) continue; var o=skyObj(i), drift=Math.max(-160,Math.min(140,(m-ZONES[i].m)*0.6)); cx.globalAlpha=a*(i===2?0.7:1);
    if(i===1) cx.drawImage(o,W-330,Math.round(260+drift));
    else if(i===2) cx.drawImage(o,Math.round((W-o.width)/2),Math.round(H-o.height-150+drift*0.5));
    else if(i===3) cx.drawImage(o,90,Math.round(150+drift*0.5));
    else cx.drawImage(o,W-380,Math.round(110+drift*0.2)); }
  cx.globalAlpha=1;
  /* the Pinewood valley the climb starts from; it sinks away as you go up */
  var by=Math.round(700-594+cam*0.3); if(by<H&&ready(BG1)){ for(var f=0;f<6;f++){ cx.fillStyle='rgba(191,227,232,'+((f+1)/7).toFixed(2)+')'; cx.fillRect(0,by-96+f*16,W,16); } cx.drawImage(bg1(),0,by); }
  /* drifting pixel clouds (gone by the time the stars are out) */
  var ca=Math.max(0,0.75-m/420); if(ca>0.02){ var cl=cloud(); for(i=0;i<5;i++){ y=Math.round((((i*211)%(H+240))+cam*0.35)%(H+240)-120); cx.globalAlpha=ca*(i%2?0.7:1); cx.drawImage(cl,Math.round((i*397+gt*(8+i*3))%(W+260))-200,y); } cx.globalAlpha=1; }
  /* snow drifts down through Ice Peaks */
  var sn=wz(2); if(sn>0.02){ cx.fillStyle='#fff'; cx.globalAlpha=sn*0.8; for(i=0;i<40;i++){ var fx=Math.round(((i*157)+Math.sin(gt*0.8+i)*20+W)%W), fy=Math.round(((i*263)+gt*(40+i%5*12)+cam*0.2)%H); cx.fillRect(fx,fy,i%4?2:4,i%4?2:4); } cx.globalAlpha=1; }
  /* the ground under the first floor: rock */
  var gy=sy(0); if(gy<H+20){ cx.fillStyle='#4A3A2E'; cx.fillRect(0,gy,W,H-gy+20); cx.fillStyle='#3E3026'; for(var s=0;s<W;s+=36) for(var r2=gy+40;r2<H;r2+=30) cx.fillRect(s+((r2/30|0)%2)*18,r2,14,6); } }

//@@ FLOOR
/* every 10th ledge is a full floor: rock across the screen, a height sign, and a lantern that lights when it is your checkpoint */
function drawFloor(p,py,z){ py=Math.round(py); var zi=zKey(z); drawLedge(-12,py,W+24,'z'+zi,PAL[zi],p.i);
  if(isWayFloor(p.i)) drawWaystone(300,py,p.i<S.nextWay,!!S.way&&p.i<=S.way.i&&S.way.i<nextWayAfter(p.i));
  if(p.i>0){ var fx=W-150, lit=S.cp>=p.i, L='#2A1B2E';
    cx.fillStyle=L; cx.fillRect(fx-4,py-80,10,80); cx.fillStyle='#7A5A3A'; cx.fillRect(fx-2,py-78,6,78); cx.fillStyle=L; cx.fillRect(fx-4,py-84,34,6); cx.fillRect(fx+20,py-84,4,12);   // post and arm
    var lx=fx+22, ly=py-72;
    if(lit){ cx.fillStyle='rgba(255,200,90,.22)'; cx.fillRect(lx-26,ly-6,52,46); cx.fillStyle='rgba(255,200,90,.18)'; cx.fillRect(lx-36,ly+2,72,30); }
    cx.fillStyle=L; cx.fillRect(lx-12,ly,24,30); cx.fillRect(lx-8,ly-4,16,4);
    cx.fillStyle=lit?'#FFC23D':'#5C5670'; cx.fillRect(lx-9,ly+4,18,22); cx.fillStyle=lit?'#FFF1C2':'#7D7792'; cx.fillRect(lx-3,ly+8,6,12);
    cx.textAlign='left'; cx.font='800 26px Inter, sans-serif'; cx.lineWidth=6; cx.strokeStyle='rgba(0,0,0,.6)'; cx.strokeText(Math.floor(p.h/20)+' m',22,py-14); cx.fillStyle='#fff'; cx.fillText(Math.floor(p.h/20)+' m',22,py-14); } }

//@@ GEM
var GEMS={};
function gemArt(gold){ var k=gold?'g':'c'; if(GEMS[k]) return GEMS[k];
  var c1=gold?'#FFC82E':'#2DE2E6', c2=gold?'#E09A12':'#1AA9B8', hi=gold?'#FFF3B0':'#C8FFFF', s=gold?5:4;
  return GEMS[k]=pxc(11,13,s,function(g){ for(var y=0;y<13;y++){ var hw=y<6?y:12-y; for(var x=5-hw;x<=5+hw;x++){ var edge=(x===5-hw||x===5+hw||y===0||y===12); g.fillStyle=edge?'#1B1328':(x<5&&y<6)?hi:(x>5||y>6)?c2:c1; g.fillRect(x,y,1,1); } } }); }
function drawGem(gx,gy,gold){ var a=gemArt(gold); cx.imageSmoothingEnabled=false; cx.drawImage(a,Math.round(gx-a.width/2),Math.round(gy-a.height/2)); }

//@@ PLAY
/* ================= v2: free movement, Waystones and new moves =================
   Running and jumping are free. A Waystone waits on floor 10, then every 30 ledges: the tower freezes for exactly 3 questions,
   right or wrong (Kody 2026-11-19: math well = a better game, never a wall). 2 or 3 right teaches the next move; 3 of 3 also
   gives a heart back; 0 or 1 right means no move this time (it is offered again next Waystone). Moves come in a fixed order:
   Wall Kick, Double Jump, Glide, Air Dash, Triple Jump, then boosts that stack up to 3 times. */
var WAY_FIRST=10, WAY_EVERY=30;   /* v34: every 30 ledges again (v4 chose 40 because cards cost clock time; since v33 the clock stops behind cards). All-right strong bot: 24 questions, slower climber 6-10 */
function isWayFloor(i){ return i>=WAY_FIRST&&(i-WAY_FIRST)%WAY_EVERY===0; }
function nextWayAfter(i){ return WAY_FIRST+WAY_EVERY*(Math.floor((i-WAY_FIRST)/WAY_EVERY)+1); }
var MOVES=[ {id:'wall', name:'Wall Kick', d:'Jump just as you hit a side wall to kick up off it', how:'Jump at a side wall'},
            {id:'dbl', name:'Double Jump', d:'Jump again in the air', how:'Jump in the air'},
            {id:'glide', name:'Glide', d:'Hold Jump while falling to float down', how:'Hold Jump, falling'},
            {id:'dash', name:'Air Dash', d:'A fast burst sideways in the air', how:'X or K'},
            {id:'triple', name:'Triple Jump', d:'A third jump in the air', how:'Jump in the air', need:'dbl'} ];
var BOOSTS=[ {id:'jump', name:'Spring Boots', d:'Jump higher'}, {id:'speed', name:'Speed Shoes', d:'Run faster'},
             {id:'combo', name:'Combo Clock', d:'More time to land a combo'}, {id:'magnet', name:'Gem Magnet', d:'Grab gems from farther away'} ];
function moveDef(id){ return MOVES.filter(function(m){ return m.id===id; })[0]||BOOSTS.filter(function(m){ return m.id===id; })[0]||{id:'pts',name:'+150 Points',d:'Every move is maxed out!'}; }
function airMax(){ return (S.mv.dbl?1:0)+(S.mv.triple?1:0); }
function doJump(vm){ var nearL=P.x<PW/2+10, nearR=P.x>W-PW/2-10; if(!P.on&&(nearL||nearR)&&!(gt-(P.wallT===undefined?-9:P.wallT)<0.3)){ P.wallT=gt; P.wallSide=nearL?1:-1; }
  var kick=!P.on&&S.mv.wall&&gt-(P.wallT===undefined?-9:P.wallT)<0.3;
  if(kick){ P.vx=P.wallSide*vm*0.95; P.vy=JV*1.12*Math.sqrt(U('jump')); P.face=P.wallSide; P.spin=P.wallSide; P.rot=0; P.wallT=-9; S.kicks=(S.kicks||0)+1;
    S.jumps++; S.bounces++; SND.boing(); puff(P.x,P.h+40,6); fxAdd('kick',P.x-P.wallSide*PW/2,P.h,P.wallSide); return; }
  var air=!P.on; if(air&&(P.airJ||0)>=airMax()) return;
  if(air){ P.airJ=(P.airJ||0)+1; puff(P.x,P.h,6,'rgba(190,240,255,.9)'); }
  P.on=null; var sp=Math.abs(P.vx); P.vy=(JV+JK*sp)*Math.sqrt(U('jump'))*(air?0.92:1); P.spin=sp>0.78*vm?(P.vx>0?1:-1):0; P.rot=0;
  S.jumps++; SND.jump(sp/VMAX); if(!air&&sp>300) puff(P.x,P.h,5); }
function doDash(mv,vm){ if(!dashQ) return; dashQ=false; if(!S.mv.dash||P.on||P.dashed) return; var d=mv||P.face||1;
  P.dashed=true; P.dashT=0.2; P.vx=d*vm*1.8; P.face=d; P.vy=Math.max(P.vy,60); SND.dash(); puff(P.x,P.h+30,6,'rgba(255,214,140,.9)'); }
SND.dash=function(){ tone(520,1040,0,0.12,'triangle',0.09); tone(260,520,0.02,0.1,'sine',0.05); };
SND.way=function(){ [523.25,783.99,1046.5].forEach(function(f,i){ tone(f,f,i*0.09,0.22,'triangle',0.11); }); };
function openWay(){ S.way={i:P.on.i,got:0,n:0,res:[]}; keys.l=keys.r=keys.j=false; ptr={}; jumpQ=false; dashQ=false; P.vx=0; SND.way();
  newQ(); save(); hud(); nudge(); }
function closeWay(){ if(S.over||!S.way) return; var w=S.way, r=w.got; S.way=null; S.ways++; S.nextWay=nextWayAfter(w.i); S.q=null; S.qDone=false; S.bonus+=r*20+(r>=WAY_NEED?300:0);
  if(r>=WAY_NEED){ (SND.wayWon||SND.goal)(); var q=stagePoint(cv,P.x,sy(P.h)-80); confetti(q[0],q[1],60,2.4); }   /* v40: a lost Waystone always ends on a wrong answer, which already thudded */
  var healed=r>=WAY_NEED&&wayHeal(); S.offer=makeOffer().concat([r,healed?1:0]); showOffer(); showQ(); save(); hud();
  if(r>0&&fogOn()) pop(P.x,P.h+300,'FOG PUSHED BACK',r+' right answer'+(r===1?'':'s'),'#7CF0FF'); }
/* the reward is fixed: the next move in order, then the boosts in turn (each up to 3 times), then points */
var BOOST_ORDER=['jump','speed','combo','magnet'];
function makeOffer(){ var m=MOVES.filter(function(x){ return !S.mv[x.id]&&(!x.need||S.mv[x.need]); })[0]; if(m) return [m.id];
  var nb=S.learned.filter(isBoost).length; for(var k=0;k<12;k++){ var id=BOOST_ORDER[(nb+k)%4]; if(S.lv[id]<3) return [id]; } return ['pts']; }
function isBoost(id){ return BOOSTS.some(function(x){ return x.id===id; }); }
function showOffer(){ var el=$('jmr-offer'); if(!S.offer){ el.hidden=true; return; } var id=S.offer[0], r=S.offer[1]===undefined?WAY_NEED:S.offer[1], d=moveDef(id), win=r>=WAY_NEED;
  $('jmr-offerh').textContent=!win?(r===WAY_NEED-1?'So close!':'Not this time'):isBoost(id)?'Upgrade!':id==='pts'?'Bonus!':'New move!';
  $('jmr-offer').classList.toggle('miss',!win);
  var score='<span class="jmr-score">'+r+' right'+(S.offer[2]?' · +1 heart':'')+(win?' · +300':'')+(win?'':' · next Waystone in 30 ledges or less, 2 right learns it')+'</span>';
  $('jmr-picks').innerHTML='<button class="jmr-pick'+(win?'':' locked')+'" data-i="0">'+score+'<b>'+d.name+(isBoost(id)?' <small>level '+(S.lv[id]+1)+' of 3</small>':'')+'</b><span class="d">'+d.d+'</span>'+(d.how&&win?'<span class="jmr-how">'+d.how+'</span>':'')+'</button>';
  el.hidden=false; offerAt=now(); }
var LASTR=3;
function pickOffer(i){ if(!S.offer||!S.offer[0]||S.over) return; if(now()-offerAt<CARD_LOCK) return; var id=S.offer[0], d=moveDef(id); LASTR=S.offer[1]===undefined?WAY_NEED:S.offer[1]; S.offer=null; $('jmr-offer').hidden=true;
  var won=LASTR>=WAY_NEED;
  if(won){ if(id==='pts') S.bonus+=150; else if(isBoost(id)) S.lv[id]=Math.min(3,S.lv[id]+1); else S.mv[id]=1; S.learned.push(id); } if(won) SND.learn(); keys.l=!!held.l; keys.r=!!held.r; keys.j=!!held.j; jumpQ=false; save(); showQ(); hud(); }
$('jmr-picks').addEventListener('click',function(e){ var b=e.target.closest('.jmr-pick'); if(b) pickOffer(+b.dataset.i); });
/* between Waystones the question panel shows the moves you have */
function idleQ(){ $('jm-tag').textContent='Climb'; $('jm-reward').textContent=''; $('jm-q').classList.remove('vis'); $('jm-visual').innerHTML='';
  var left=Math.max(0,S.nextWay-(S.pi||0)); $('jm-prompt').innerHTML=S.rush?'<span class="jmr-idle">Summit Rush! Reach the <b class="g">golden lantern</b></span>':'<span class="jmr-idle">Next Waystone in <b>'+left+'</b> ledge'+(left===1?'':'s')+'</span>';
  var rows=[['Run','← →'],['Jump','Space or ↑']]; MOVES.forEach(function(m){ if(S.mv[m.id]) rows.push([m.name,m.how]); });
  BOOSTS.forEach(function(b){ if(S.lv[b.id]) rows.push([b.name,'Level '+S.lv[b.id]]); });
  $('jm-choices').innerHTML='<div class="jmr-moves"><div class="jmr-mh">Your moves</div>'+rows.map(function(r){ return '<div class="jmr-mv"><b>'+r[0]+'</b><span>'+r[1]+'</span></div>'; }).join('')+'</div>';
  var fb=$('jm-fb'); fb.className='jm-fb'; fb.innerHTML='At each Waystone, every right answer pushes the fog back. 2 right teaches a new move and gives back a heart. Miss one and you get a spare question.'; $('jm-next').disabled=true; }
var idleLeft=-1; setInterval(function(){ if(S&&S.started&&!S.over&&!S.way){ var l=(S.rush?'r':'')+(S.nextWay-(S.pi||0)); if(l!==idleLeft){ idleLeft=l; idleQ(); } } },300);

//@@ WAYDRAW
/* a Waystone on every full floor: a stone pillar whose rune glows cyan ahead of you and gold once it is passed */
function drawWaystone(x,py,done,active){ var L='#1B1328', rune=done?'#FFC23D':'#7CF0FF';
  if(active||!done){ cx.fillStyle=done?'rgba(255,194,61,.18)':'rgba(124,240,255,.16)'; cx.fillRect(x-34,py-96,68,92); }
  cx.fillStyle=L; cx.fillRect(x-22,py-86,44,86); cx.fillRect(x-26,py-12,52,12);
  cx.fillStyle='#8A8FA6'; cx.fillRect(x-18,py-82,36,72); cx.fillStyle='#A9AEC2'; cx.fillRect(x-18,py-82,36,6); cx.fillStyle='#6E7388'; cx.fillRect(x+10,py-76,8,66); cx.fillRect(x-22,py-8,44,6);
  cx.fillStyle=rune; [[-6,-70,12,4],[-2,-66,4,22],[-10,-56,20,4],[-6,-42,4,12],[2,-42,4,12],[-6,-30,12,4]].forEach(function(r){ cx.fillRect(x+r[0],py+r[1],r[2],r[3]); });
  if(active){ var ns=waySlots(S.way), x0=x-ns*10; for(var k=0;k<ns;k++){ cx.fillStyle=L; cx.fillRect(x0+2+k*20,py-112,16,16); var rr2=S.way?S.way.res[k]:undefined; cx.fillStyle=rr2===1?'#FFC23D':rr2===0?'#FF6B6B':'#3A3550'; cx.fillRect(x0+4+k*20,py-110,12,12); } } }

//@@ FOG
/* ================= hearts and the rising fog (Kody 2026-11-17) =================
   3 hearts. After the first Waystone a fog rises up the tower, a little faster the higher you are, and never more than
   about 5 ledges below you. Sinking into it costs a heart and lifts you to a safe ledge above it; at 0 hearts the run ends.
   The fog stops at every Waystone, and passing one gives a heart back and pushes the fog down. */
var FOG_GAP=1200, HEART_MAX=3, FOG_START=20, CALM_PER=3, CALM_MAX=12;   /* v12: 1200 (was 700) so one fall on the hard upper tower is not a heart; speed unchanged */
/* v4: the fog also starts 20 s into the climb (so standing still loses), each right answer holds it 3 s (shown under the
   hearts), combos of 4+ floors hold it too, and it runs 25% faster in the Summit Rush */
function fogOn(){ return S.ways>0||(S.climbT||0)>=FOG_START; }
function fogSpeed(){ return Math.min(FOG_CAP,FOG_V0+Math.floor(S.top/20)*FOG_RAMP)*(S.rush?1.25:1)*(1+FOG_LATE*lateK())*(1+FOG_PER_MOVE*moveN()); }
var FOG_V0=24, FOG_RAMP=0.07, FOG_CAP=85;    /* v8: Kody 'way too easy' (v4 was 24 + 0.07/m, cap 85, gap 560) */
function fogCalm(s){ S.calm=Math.min(CALM_MAX,(S.calm||0)+s); }
function fogStep(dt){ var was=fogOn(); S.climbT=(S.climbT||0)+dt; if(!was&&fogOn()&&!S.ways){ pop(P.x,P.h+260,'THE FOG RISES!','climb up and away','#D6C8F0',true); SND.fogRise(); }
  if(!fogOn()){ S.fog=P.h-FOG_NEAR; return; }
  var low=P.h-fogGap()-(S.drop||0);
  if(S.calm>0){ S.calm=Math.max(0,S.calm-dt); S.fog=Math.max(S.fog,low); }
  else { S.fog=Math.max(S.fog+fogSpeed()*dt, low); if(S.drop) S.drop=Math.max(0,S.drop-fogSpeed()*dt); }
  if(P.h+PH*0.45<S.fog) fogHit(); }
var lastHit=-1e9;   /* game seconds (S.climbT), not the wall clock */
/* v34 (Kody 2026-11-27 'All 4', item 1: the average climber died at ~2:00 with 4-6 questions). Softer for a hurt player, same for a clean one:
   HURT_SAFE: after ANY lost heart (rock or fog) no second heart can be lost for 8 s (was 4 s fog-only, 4 s rock-only, so a rock then a fall cost two);
   FOG_HIT_CALM: the fog waits 5 s after a hit (was 3); FOG_MERCY: the fog trails 150 px farther back for each heart you are missing. */
var FOG_AGAIN=4, FOG_HIT_CALM=5, FOG_MERCY=150, HURT_SAFE=8, hurtAt=-1e9;
function hurtSafe(){ return (S.climbT||0)-hurtAt<HURT_SAFE; }
function fogHit(){ var again=(S.climbT||0)-lastHit<FOG_AGAIN||hurtSafe(); if(!again) hurtAt=S.climbT||0; lastHit=S.climbT||0; if(!again) S.hearts=Math.max(0,S.hearts-1); SND.crash(); shk=10; endCombo();   /* v11: a second dip within 4 s only lifts you again */
  if(S.hearts<=0){ S.fogOut=true; endRun(); return; }
  var tgt=null; for(var i=Math.max(0,S.pi-20);i<plats.length;i++){ var p=plats[i]; if(p.h>S.fog+300&&solid(p)&&p.kind!=='spring'&&p.kind!=='crumble'&&p.kind!=='ice'&&!p.amp){ tgt=p; break; } }
  if(tgt){ P.on=tgt; P.h=tgt.h; P.x=tgt.floor?W/2:cxAt(tgt,gt); P.vx=0; P.vy=0; P.lastI=tgt.i; S.pi=tgt.i; P.airJ=0; P.dashed=false; P.glide=false; }
  S.fog=P.h-FOG_NEAR; S.drop=0; S.calm=Math.max(S.calm||0,FOG_HIT_CALM); cam=P.h;   /* v8: 3 s of held fog after a hit, so one mistake never costs two hearts */ pop(P.x,P.h+160,'FOG!',S.hearts+(S.hearts===1?' heart left':' hearts left'),'#FF8FA3',true); hud(); save(); }
var HEAL_ALL=false;
function wayHeal(){ if(S.hearts<HEART_MAX){ var n=HEAL_ALL?HEART_MAX-S.hearts:1; S.hearts+=n; pop(P.x,P.h+230,n>1?'HEARTS FULL':'+1 HEART','','#FF8FA3'); return true; } return false; }
var FOGC=null;
function fogTop(){ return FOGC||(FOGC=pxc(64,8,4,function(g){ for(var x=0;x<64;x++){ var h=3+Math.round(2*Math.sin(x/5)+1.5*Math.sin(x/2.3)); g.fillStyle='rgba(214,200,240,.55)'; g.fillRect(x,8-h-2,1,2); g.fillStyle='rgba(176,156,214,.78)'; g.fillRect(x,8-h,1,h); } })); }
function drawFog(){ if(!S.started||!fogOn()) return; var y=Math.min(Math.round(sy(S.fog)),H-40);   /* it always peeks in at the bottom, so you know it is there */ var ft=fogTop(), off=Math.round((gt*20)%256);
  var calm=S.calm>0, edge=calm?'#7CF0FF':'#FF8FA3';
  cx.fillStyle=calm?'rgba(124,240,255,.22)':'rgba(255,143,163,.25)'; cx.fillRect(0,y-26,W,26);             // a glow just above the edge
  for(var x=-off;x<W;x+=ft.width) cx.drawImage(ft,x,y-ft.height);
  cx.fillStyle='rgba(150,124,200,.9)'; cx.fillRect(0,y,W,H-y+40); cx.fillStyle='rgba(84,60,132,.75)'; cx.fillRect(0,y+50,W,H-y);
  cx.fillStyle=edge; cx.fillRect(0,y-2,W,4); drawWisps(y);
  var near=P.h-S.fog; if(!S.over&&!S.way&&!S.offer){
    if(near<240){ cx.fillStyle='rgba(255,143,163,.10)'; cx.fillRect(0,0,W,H); }
    if(near<340&&!calm){ var bob=RM()?0:Math.round(Math.sin(gt*4)*4); panel(W/2-210,y-118+bob,420,62); cx.textAlign='center'; cx.fillStyle='#FF8FA3'; cx.font='400 36px '+DF; cx.fillText('FOG CLOSE! CLIMB ↑',W/2,y-76+bob); } } }
function RM(){ return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches); }
function drawHearts(){ if(!S.started) return; var x0=512, y0=26; panel(x0-14,14,218,72);
  for(var k=0;k<HEART_MAX;k++){ var x=x0+k*64, on=k<S.hearts; heartPx(x,y0,on); }
  if(fogOn()&&!S.over){ var held=S.calm>0, gap=Math.max(0,Math.round((P.h-S.fog)/20)); panel(x0-14,92,218,44); cx.textAlign='center'; cx.font='800 24px Inter, sans-serif';
    cx.fillStyle=held?'#7CF0FF':gap<17?'#FF8FA3':'#D6C8F0'; cx.fillText(held?'FOG HELD '+Math.ceil(S.calm)+' s':'FOG '+gap+' m BELOW',x0+95,122); } }   /* always says how close the fog is */
var HEARTS={};
function heartPx(x,y,on){ var k=on?'on':'off'; if(!HEARTS[k]) HEARTS[k]=pxc(11,10,5,function(g){ var M=['.##...##...','#hh#.#hh#..','#hhffffff#.','#hffffffff#','#ffffffff#.','.#ffffff#..','..#ffff#...','...#ff#....','....##.....','...........'];
    M.forEach(function(r,yy){ for(var xx=0;xx<11;xx++){ var c=r[xx]; if(c==='.') continue; g.fillStyle=c==='#'?'#1B1328':c==='h'?(on?'#FFC2CF':'#7A7590'):(on?'#FF4F6E':'#4A4660'); g.fillRect(xx,yy,1,1); } }); });
  cx.drawImage(HEARTS[k],x,y); }

//@@ WALLS
/* the tower's side walls, drawn so it is clear you can bounce (and, once learned, kick) off them */
var WALLT={};
function wallTile(zi){ if(WALLT[zi]) return WALLT[zi]; var c=PAL[zi];
  return WALLT[zi]=pxc(9,24,2,function(g){ g.fillStyle=c.rock; g.fillRect(0,0,9,24); g.fillStyle=c.rock2; g.fillRect(0,11,9,1); g.fillRect(0,23,9,1); g.fillRect(4,0,1,11); g.fillRect(1,12,1,11); g.fillStyle=c.hi; g.fillRect(6,3,2,1); g.fillRect(3,15,2,1); }); }
function drawWalls(){ var zi=zoneIx(cam/20), t=wallTile(zi), th=t.height, off=Math.round(((cam%th)+th)%th), L='#1B1328';
  for(var y=-th+off;y<H;y+=th){ cx.drawImage(t,0,y); cx.drawImage(t,W-t.width,y); }
  cx.fillStyle=L; cx.fillRect(t.width,0,3,H); cx.fillRect(W-t.width-3,0,3,H);
  if(S.mv&&S.mv.wall){ var ar=OLD48?null:wallArrow48(); cx.fillStyle='#7CF0FF'; for(var k=0;k<8;k++){ var yy=Math.round(((k*140+cam*1)%(H+140)+H+140)%(H+140))-70;      // up arrows on the walls once Wall Kick is learned
      if(ar){ cx.drawImage(ar,3,yy); cx.drawImage(ar,W-15,yy); }                                      /* v48: one picture per arrow (was three boxes) */
      else [3,W-15].forEach(function(x){ cx.fillRect(x+4,yy,4,4); cx.fillRect(x+2,yy+4,8,4); cx.fillRect(x,yy+8,12,4); }); } } }
/* the first few times you touch a wall in the air after learning Wall Kick, a prompt says what to do */
function drawKickHint(){ if(!S.started||S.over||!S.mv.wall||(S.kicks||0)>=3||P.on) return; if(!(gt-(P.wallT===undefined?-9:P.wallT)<0.45)) return;
  var x=Math.max(130,Math.min(W-130,P.x+(P.wallSide||1)*90)), y=sy(P.h)-110; panel(x-104,y-34,208,56); cx.textAlign='center'; cx.fillStyle='#7CF0FF'; cx.font='400 34px '+DF; cx.fillText('JUMP!',x,y+6); }

//@@ V4
/* ================= v4 (Nov 22 remake pass): rockfall stretches and the Summit Rush finale =================
   Rockfall: halfway between Waystones (ledges 25-34, 65-74, ...) rocks drop from the sky. Each one shows a warning
   mark at the top for 0.8 s first. A hit knocks you sideways and breaks your combo; it never costs a heart (only the fog does).
   Summit Rush: the last 60 seconds. A golden lantern waits 40 ledges up; reaching it pays 400, then the next one is 30 higher.
   No Waystones during the rush, the fog runs 25% faster, and combos pay double. */
var ROCK_LEN=10, ROCK_FROM=WAY_FIRST+WAY_EVERY/2-ROCK_LEN/2, ROCK_WARN=0.8, ROCK_EVERY=1.15, ROCK_V=560, SUMMIT_UP=40, SUMMIT_NEXT=30, SUMMIT_PTS=400, RUSH_S=60;
var rocks=[], rockT=0, bonkT=0;
function inRocks(i){ return i>=ROCK_FROM&&(i-ROCK_FROM)%WAY_EVERY<ROCK_LEN; }
function rockStep(dt){ var i=P.lastI||0, live=inRocks(i)&&!S.rush;
  if(live&&!S.rockOn){ S.rockOn=true; banner={t0:now(),txt:'Rockfall!',sub:'watch the sky',kind:'rock'}; SND.rockWarn(); }
  if(!live&&S.rockOn) S.rockOn=false;
  rockT-=dt; bonkT-=dt;
  if(live&&rockT<=0){ rockT=rockEvery(); var x=Math.max(60,Math.min(W-60,P.x+(Math.random()-0.5)*520)); rocks.push({x:x,h:cam+700,warn:ROCK_WARN}); }
  rocks.forEach(function(r){ if(r.warn>0){ r.warn-=dt; r.h=cam+700; return; } r.h-=ROCK_V*dt;
    if(bonkT<=0&&Math.abs(r.x-P.x)<PW/2+24&&r.h<P.h+PH+10&&r.h>P.h-10){ r.dead=true; bonk(r); } });
  rocks=rocks.filter(function(r){ return !r.dead&&sy(r.h)<H+80; }); }
function bonk(r){ bonkT=2; var d=P.x>=r.x?1:-1; P.vx=d*340; if(P.on){ P.on=null; P.vy=-120; } else P.vy=Math.min(P.vy,-120);   /* v13: a hit knocks you AND costs a heart (Kody: 'they're a real threat, let them') */
  endCombo(); CB.on=false; shk=RM()?0:8; SND.bonk(); fxAdd('bonk',P.x,P.h);
  /* v10: back to a knock with no heart lost: on the narrow v10 ledges a knock already costs height (v8-v9 took a heart) */
  if(S.hearts>1&&!hurtSafe()){ S.hearts--; hurtAt=S.climbT||0; pop(P.x,P.h+160,'BONK!',S.hearts+(S.hearts===1?' heart left':' hearts left'),'#FFB020',true); hud(); save(); } else pop(P.x,P.h+160,'BONK!','','#FFB020'); }
var ROCKC=null;
function rockPx(){ return ROCKC||(ROCKC=pxc(12,12,5,function(g){ var M=['...####.....','..#bbbb##...','.#bbhbbbb#..','#bbhhbbbbb#.','#bbbbbbbsb#.','#bbbbbbbsbb#','#bsbbbbbbbb#','.#bbbbbbsb#.','.#bbbbbbbb#.','..##bbbb##..','....####....','............'];
  M.forEach(function(row,y){ for(var x=0;x<12;x++){ var c=row[x]; if(c==='.') continue; g.fillStyle=c==='#'?'#1B1328':c==='h'?'#E8C79A':c==='s'?'#6B3F22':'#A8693A'; g.fillRect(x,y,1,1); } }); })); }
function drawRocks(){ if(!rocks.length) return; var img=rockPx();
  rocks.forEach(function(r){ if(r.warn>0){ var a=0.55+0.45*(1-r.warn/ROCK_WARN); cx.globalAlpha=a; cx.fillStyle='#1B1328'; cx.fillRect(r.x-22,150,44,52); cx.fillStyle='#FFB020'; cx.fillRect(r.x-18,154,36,44);
      cx.fillStyle='#1B1328'; cx.fillRect(r.x-4,160,8,22); cx.fillRect(r.x-4,186,8,8); cx.globalAlpha=1; return; }
    cx.drawImage(img,Math.round(r.x-img.width/2),Math.round(sy(r.h)-img.height)); }); }
/* ---- Summit Rush ---- */
function rushStep(){ var left=S.endAt-now();
  if(!S.rush&&left<=RUSH_S*1000&&left>0){ S.rush={i:summitAfter(S.pi||0,SUMMIT_UP),n:0}; rocks=[]; banner={t0:now(),txt:'Summit Rush!',sub:'last minute',kind:'rush'}; SND.way(); idleLeft=-1; save(); }
  if(S.rush){ while(plats.length<=S.rush.i+2) genTo(plats[plats.length-1].h+400);
    if(P.on&&P.on.i>=S.rush.i){ S.rush.n++; S.bonus+=SUMMIT_PTS; fxAdd('sum',P.x,P.h); pop(P.x,P.h+240,'SUMMIT!','+'+SUMMIT_PTS,'#FFC23D',true); SND.combo(30);
      var q=stagePoint(cv,P.x,sy(P.h)-80); confetti(q[0],q[1],80,2.6); S.rush.i=summitAfter(S.rush.i,SUMMIT_NEXT); save(); } } }
function summitAfter(i,up){ var t=i+up; while(plats.length<=t+3) genTo(plats[plats.length-1].h+400);
  while(t%FLOOR_EVERY===0||plats[t].amp||plats[t].kind){ t++; while(plats.length<=t+3) genTo(plats[plats.length-1].h+400); } return t; }   /* a plain, still ledge */
var LANT=null;
function lanternPx(){ return LANT||(LANT=pxc(12,18,4,function(g){ var M=['....####....','...#....#...','..########..','..#gggggg#..','.#gyyyyyyg#.','.#gywwwwyg#.','.#gywwwwyg#.','.#gyywwyyg#.','.#gyyyyyyg#.','..#gggggg#..','..########..','....#..#....','....####....','............','............','............','............','............'];
  M.forEach(function(row,y){ for(var x=0;x<12;x++){ var c=row[x]; if(c==='.') continue; g.fillStyle=c==='#'?'#1B1328':c==='g'?'#C8891E':c==='y'?'#FFC23D':'#FFF3C4'; g.fillRect(x,y,1,1); } }); })); }
function drawRush(){ if(!S.rush||S.over) return; var p=plats[S.rush.i]; if(!p) return; var img=lanternPx(), x=cxAt(p,gt), py=sy(p.h);
  drawBeam(x,py); if(py>40){ var gl=RM()?0.3:0.25+0.1*Math.sin(gt*3); cx.globalAlpha=gl; cx.fillStyle='#FFC23D'; cx.fillRect(x-70,py-150,140,150); cx.globalAlpha=1;
    cx.drawImage(img,Math.round(x-img.width/2),Math.round(py-img.height-6)); cx.textAlign='center'; cx.fillStyle='#FFC23D'; cx.font='400 30px '+DF; cx.fillText('SUMMIT',x,py-img.height-18); }
  else if(!banner){ var n=Math.max(0,S.rush.i-(S.pi||0)); panel(W/2-190,150,380,60); cx.textAlign='center'; cx.fillStyle='#FFC23D'; cx.font='400 34px '+DF; cx.fillText('SUMMIT ↑ '+n+' LEDGES',W/2,192); } }
/* ================= v5 pixel effects (Kody 2026-11-22: small and few). Drawn in code on a 4 px grid, PixelFX-style timing:
   a quick hit, a short hold, a fade. Presentation only: none of this touches the rules. At most 6 at once. */
var FXS=[], FXMAX=6;
function fxAdd(k,x,h,d){ if(FXS.length>=FXMAX) FXS.shift(); FXS.push({k:k,x:x,h:h,d:d||1,t0:now(),s:Math.random()*6}); }
function px4(x,y,s,c){ cx.fillStyle=c; cx.fillRect(Math.round(x/4)*4,Math.round(y/4)*4,s,s); }
var FXDUR={kick:0.3,land:0.4,sum:0.7,bonk:0.3};
function drawFx(){ var t=now();
  FXS=FXS.filter(function(f){ return (t-f.t0)/1000<FXDUR[f.k]; });
  FXS.forEach(function(f){ var e=(t-f.t0)/1000, k=e/FXDUR[f.k], y=sy(f.h), a=k<0.6?1:1-(k-0.6)/0.4; cx.globalAlpha=a;
    if(f.k==='kick'){ /* wall-kick sparks: a 4-point star at the wall, then 5 sparks flying off the wall */
      var r=Math.round(4+k*10); if(k<0.35){ px4(f.x-2,y-46-r,4,'#FFFFFF'); px4(f.x-2,y-42+r,4,'#FFFFFF'); px4(f.x-2-r*f.d*-1,y-44,4,'#7CF0FF'); px4(f.x-2,y-44,8,'#FFF3C4'); }
      for(var i=0;i<5;i++){ var an=(-0.9+i*0.45), sp=60+i*18; px4(f.x+f.d*Math.cos(an)*sp*e*3,y-44+Math.sin(an)*sp*e*3,4,i%2?'#7CF0FF':'#FFF3C4'); } }
    else if(f.k==='land'){ /* heavy-landing dust: two low puffs rolling out along the ledge */
      for(var j=0;j<4;j++){ var dx=(18+j*14)*(0.4+k), sz=k<0.5?8:4, c=j%2?'rgba(236,226,206,.95)':'rgba(255,255,255,.9)'; px4(f.x-dx,y-6-j%2*4-k*6,sz,c); px4(f.x+dx-4,y-6-j%2*4-k*6,sz,c); } }
    else if(f.k==='sum'){ /* Summit reached: a ring of gold pixels and four rays */
      var R=20+k*90; for(var q=0;q<12;q++){ var aa=q/12*6.283+f.s; px4(f.x+Math.cos(aa)*R,y-60+Math.sin(aa)*R*0.8,k<0.5?8:4,q%2?'#FFC23D':'#FFF3C4'); }
      if(k<0.4) [[0,-1],[0,1],[-1,0],[1,0]].forEach(function(v){ for(var s=1;s<4;s++) px4(f.x+v[0]*(R*0.5+s*8),y-60+v[1]*(R*0.4+s*8),4,'#FFFFFF'); }); }
    else if(f.k==='bonk'){ /* rock hit: a small orange star */
      var rr=6+k*14; [[1,0],[-1,0],[0,1],[0,-1],[0.7,0.7],[-0.7,0.7],[0.7,-0.7],[-0.7,-0.7]].forEach(function(v,i){ px4(f.x+v[0]*rr,y-70+v[1]*rr,i<4?8:4,i<4?'#FFB020':'#FFF3C4'); }); }
    cx.globalAlpha=1; }); }
/* the summit lantern sends a stepped beam of light up the tower, so you can see where to go */
function drawBeam(x,py){ var g=RM()?0.22:0.18+0.06*Math.sin(gt*2.4); cx.globalAlpha=g; cx.fillStyle='#FFC23D';
  for(var s=0;s<6;s++){ var w=40-s*6; cx.fillRect(Math.round(x-w/2),py-130-(s+1)*90,w,90); } cx.globalAlpha=1; }
/* fog edge shimmer: a few light wisps drifting along the top of the fog */
function drawWisps(y){ for(var i=0;i<7;i++){ var x=((i*157+gt*(18+i*5))%(W+80))-40, yy=y-8-((i*37)%14); cx.fillStyle=i%2?'rgba(255,255,255,.55)':'rgba(230,214,255,.6)'; cx.fillRect(Math.round(x/4)*4,Math.round(yy/4)*4,12+(i%3)*4,4); } }

//@@ HUD6
/* ================= v6 game UI (Kody 2026-11-22: match the newer games) =================
   The tower fills the middle of the screen. Everything you read lives on the two side columns, drawn as outlined text on the
   sky (no boxes, no chips): time and score, goals, Turbo and your moves on the left; height, hearts, the fog and the
   next-Waystone meter on the right. Questions open as a game window over the tower only at a Waystone. Numbers use Spitz Digits. */
var SKYD=document.getElementById('jmr-sky'), SL=document.getElementById('jmr-sl').getContext('2d'), SR=document.getElementById('jmr-sr').getContext('2d'), sideT=0, sideKey=['','',''];
/* speed: the sky behind the columns is a CSS gradient changed every 10 m, and each column is its own small canvas
   that redraws only when one of its own numbers changes (one 1920x1080 canvas cost half the frame rate at 6x slowdown) */
function sideLayer(i,key){ if(sideKey[i]===key) return false; sideKey[i]=key; return true; }
var SW=1920, SH=1080, TX=352, TW=1216, INK='#0B0F1C', WF="'Pixelify Sans', Inter, sans-serif", NF="'Spitz Digits', 'Pixelify Sans', Inter, sans-serif";
function otext(c,txt,x,y,font,col,al,lw,mw){ c.font=font; c.textAlign=al||'left'; c.lineJoin='round'; c.lineWidth=lw||9; c.strokeStyle=INK; if(mw){ c.strokeText(txt,x,y,mw); c.fillStyle=col; c.fillText(txt,x,y,mw); return; } c.strokeText(txt,x,y); c.fillStyle=col; c.fillText(txt,x,y); }
/* (an older sideHud() lived here; the one that runs is further down) */
/* the in-tower layer keeps only what belongs in the world: the zone banner, first-time hints and touch buttons */
function towerHud(t,live){
  if(banner){ var bk=(t-banner.t0)/2200; if(bk>=1) banner=null; else { cx.globalAlpha=Math.min(1,bk*6,(1-bk)*4); cx.textAlign='center';
      otext(cx,banner.kind?banner.sub:'New zone · '+banner.sub,W/2,216,'800 30px Inter, sans-serif','#FFC93C','center',8); otext(cx,banner.txt,W/2,296,'400 76px '+WF,'#FFFFFF','center',12); cx.globalAlpha=1; } }
  [['l','◀'],['r','▶'],['j','▲']].concat(S.mv&&S.mv.dash?[['d','»']]:[]).forEach(function(b){ var B=BTN[b[0]], on=Object.keys(ptr).some(function(k){ return ptr[k]===b[0]; }); cx.fillStyle=on?'rgba(255,176,32,.75)':'rgba(8,9,13,.45)'; cx.beginPath(); cx.arc(B.x,B.y,B.r,0,6.28); cx.fill();
    cx.lineWidth=4; cx.strokeStyle='rgba(243,245,249,.5)'; cx.stroke(); cx.fillStyle='#F3F5F9'; cx.textAlign='center'; cx.font='800 '+(b[0]==='j'?56:48)+'px Inter, sans-serif'; cx.textBaseline='middle'; cx.fillText(b[1],B.x,B.y+3); cx.textBaseline='alphabetic'; });
  if(live&&!S.way&&!S.offer&&S.jumps<3&&!banner){ otext(cx,'← → Run     ↑ Jump',W/2,320,'400 60px '+WF,'#FFFFFF','center',12);
    otext(cx,S.jumps===0&&(S.climbT||0)>6?'Press ← or → to run, then ↑ to jump!':'Run fast to jump higher. Skip floors to combo!',W/2,374,'800 30px Inter, sans-serif','#FFC93C','center',8); }
  sideHud(); }

//@@ V12
/* ================= v12 (Nov 25 remake spec, approved by Kody) =================
   - Waystones: 3 right teaches the move (and a heart, +300). After a miss you get one spare question; two misses end it.
   - The fog never wins on math alone: its top speed sits below a steady climber's pace with no moves. Right answers and
     combos push it back (real distance the fog has to climb again), shown as FOG PUSHED BACK.
   - Each stretch between Waystones features one ledge type (moving, springs, crumble, ice), easy the first time round.
   - A faster start: the first ledges sit close, an arrow marks the next ledge, and standing still 6 s shows a nudge. */
var FOG_NEAR=700, FOG_PUSH=180,   /* the fog starts (and restarts after a hit) 700 px below; while you climb it may trail up to FOG_GAP */
    COMBO_PUSH=60, COMBO_CAPF=30, CARD_LOCK=800, AGAIN_LOCK=500, NUDGE_S=6;
var held={}, offerAt=0;
function wayDone(w){ return w.got>=WAY_NEED||(w.n-w.got)>=2; }
function waySlots(w){ return w&&w.n>w.got?WAY_NEED+1:WAY_NEED; }   /* the spare slot appears after the first miss */
function fogPush(px){ if(!fogOn()) return; S.drop=(S.drop||0)+px; S.fog-=px; }
var STRETCH=[{k:'move',txt:'Moving ledges!',sub:'time your jump'},{k:'spring',txt:'Spring stairs!',sub:'bounce up'},
             {k:'crumble',txt:'Crumble steps!',sub:'keep moving'},{k:'ice',txt:'Ice ledges!',sub:'slippery'}];
function stretchAt(i){ if(i<WAY_FIRST) return null; var s=Math.floor((i-WAY_FIRST)/WAY_EVERY), o=(i-WAY_FIRST)%WAY_EVERY;
  if(o<3||o>12) return null; return {s:s,def:STRETCH[s%STRETCH.length],hard:s>=STRETCH.length}; }
function stretchGen(p,prev,r){ var st=stretchAt(p.i); if(!st||p.floor||p.tall) return; var k=st.def.k, x=(r[7]*13.7)%1;
  if(x>(st.hard?0.75:0.5)) return;            /* first time round about half the ledges, later most of them */
  if(k==='move'){ if(!p.amp){ delete p.kind; p.amp=Math.round(45+r[9]*(st.hard?60:25)); p.spd=1.0+r[10]*(st.hard?0.7:0.35); p.ph=r[5]*6.28; } }
  else if(k==='spring'){ if(prev.kind==='spring') return; p.amp=0; p.kind='spring'; delete p.gem; }
  else if(k==='crumble'){ if(prev.kind==='crumble') return; p.amp=0; p.kind='crumble'; }
  else if(k==='ice'){ if(p.kind!=='ice'){ p.amp=0; p.kind='ice'; p.w+=30; } }
  p.cx=Math.max(p.w/2+20+p.amp,Math.min(W-p.w/2-20-p.amp,p.cx)); }
function stretchStep(){ var st=stretchAt(P.lastI||0); if(st&&S.stretch!==st.s&&!S.rush){ S.stretch=st.s; banner={t0:now(),txt:st.def.txt,sub:st.def.sub,kind:'stretch'}; } }
/* nobody moving for 6 s gets a nudge; the next ledge is marked for the first few jumps */
function idleStep(dt){ if(keys.l||keys.r||keys.j||ptrDir()||!P.on) S.idleT=0; else S.idleT=(S.idleT||0)+dt; }
function drawNudge(){ if(!S.started||S.over||S.way||S.offer||banner) return; var bob=RM()?0:Math.round(Math.sin(gt*5)*5);
  if((S.jumps||0)<3){ var p=plats[(P.lastI||0)+1]; if(p){ var x=Math.round(p.floor?P.x:cxAt(p,gt)), y=Math.round(sy(p.h))-70+bob;
      cx.fillStyle='#1B1328'; cx.fillRect(x-20,y-26,40,20); cx.fillRect(x-28,y-8,56,8); cx.fillRect(x-20,y,40,8); cx.fillRect(x-12,y+8,24,8); cx.fillRect(x-4,y+16,8,6);
      cx.fillStyle='#FFC23D'; cx.fillRect(x-14,y-22,28,16); cx.fillRect(x-22,y-6,44,6); cx.fillRect(x-14,y,28,6); cx.fillRect(x-6,y+6,12,8); } }
  if((S.idleT||0)>NUDGE_S){ var py=Math.round(sy(P.h))-170+bob; panel(W/2-250,py-40,500,62); cx.textAlign='center'; cx.fillStyle='#FFC23D'; cx.font='400 34px '+DF;
    cx.fillText(S.rockOn&&!S.rush?'MOVE! ROCKS ARE FALLING ↑':fogOn()?'CLIMB! THE FOG IS COMING ↑':'CLIMB! RUN AND JUMP ↑',W/2,py+2); } }   /* v42: rocks named */
/* v13 (Kody's v12 notes): "two questions and a spare third if needed"; rocks take a heart (never the last one);
   the fog climbs faster near the end and keeps up with climbers who have every move ("once i had all the upgrades i was
   FLYING and never in any danger"). lateK runs 0 -> 1 from 1:30 into the round to the end; each learned move adds speed
   and takes away trailing room. */
var WAY_NEED=2, FOG_LATE=0.25, FOG_PER_MOVE=0.04, LATE_FROM=90;
/* rocks fall faster the higher you climb: every 1.15 s in the first Rockfall, down to every 0.6 s from ledge 265 up */
function rockEvery(){ var k=Math.max(0,Math.min(1,((P.lastI||0)-ROCK_FROM)/240)); return ROCK_EVERY*(1-0.48*k); }
function moveN(){ var n=0; MOVES.forEach(function(m){ if(S.mv[m.id]) n++; }); return n; }
function lateK(){ var len=(S.len||5)*60, el=len-Math.max(0,(S.endAt-now())/1000); return Math.max(0,Math.min(1,(el-LATE_FROM)/(len-LATE_FROM))); }
function fogGap(){ return Math.max(600,FOG_GAP-60*moveN()-200*lateK())+FOG_MERCY*Math.max(0,HEART_MAX-S.hearts); }
/* v15 side columns (Kody 2026-11-25: "maybe more score to the right and put hearts on the left"). Grouped by job:
   LEFT = you and your survival: time, hearts, the fog, Turbo, your moves. RIGHT = score and progress: score, height,
   the next Waystone (or Summit), goals, combo. This later declaration replaces the v6 sideHud. */
/* v15: arrows in the moves list are drawn as one pixel shape so ← → ↑ match in size and weight */
var ARW={'↑':['...#...','..###..','.#####.','#######','..###..','..###..','..###..'],'←':['...#...','..##...','.######','#######','.######','..##...','...#...'],'→':['...#...','...##..','######.','#######','######.','...##..','...#...']};
function arwDraw(c,ch,x,y,col){ var m=ARW[ch], u=3, ox=x+2, oy=y-19; c.fillStyle=INK; m.forEach(function(row,j){ for(var i=0;i<7;i++) if(row[i]==='#') c.fillRect(ox+i*u-2,oy+j*u-2,u+4,u+4); }); c.fillStyle=col; m.forEach(function(row,j){ for(var i=0;i<7;i++) if(row[i]==='#') c.fillRect(ox+i*u-0.4,oy+j*u-0.4,u+0.8,u+0.8); }); }
function keyText(c,txt,right,y,col){ var font='800 22px Inter, sans-serif', AW=25, parts=[], w=0; c.font=font;
  txt.split(/([←→↑])/).forEach(function(p){ if(!p) return; if(ARW[p]){ parts.push([p,AW]); w+=AW; } else { var pw=c.measureText(p).width; parts.push([p,pw]); w+=pw; } });
  var x=right-w; parts.forEach(function(p){ if(ARW[p[0]]) arwDraw(c,p[0],x,y,col); else otext(c,p[0],x,y,font,col,'left',6); x+=p[1]; }); }
/* (an older sideHud() lived here; the one that runs is further down) */
//@@ V16
/* ================= v16 (overnight check 2026-11-26) =================
   - pops wait in a line: none while a Waystone or New move! card is open, then one at a time, so words never stack
   - P / Esc pause (between Waystones); the 5:00 clock runs on GAME time, so a hidden tab or a slow Chromebook never eats the clock
   - on-screen touch buttons only show on a touch screen */
var popQ=[], popNext=0, paused=false, touchSeen=false;
function pop(x,h,txt,lab,col,big){ popQ.push({dh:h-P.h,txt:txt,lab:lab||'',col:col||'#fff',big:!!big}); if(popQ.length>4) popQ.splice(popQ.findIndex(function(o){ return !o.big; })>=0?popQ.findIndex(function(o){ return !o.big; }):0,1); }
function popStep(){ var t=now(); if(!popQ.length||S.way||S.offer||t<popNext) return; var o=popQ.shift();
  pops.push({x:Math.max(250,Math.min(W-250,P.x)),h:P.h+Math.max(120,Math.min(200,o.dh)),t0:t,txt:o.txt,lab:o.lab,col:o.col,big:o.big}); popNext=t+(o.big?1300:850); }
function touchUI(){ try{ return touchSeen||(matchMedia('(pointer: coarse)').matches&&!matchMedia('(any-pointer: fine)').matches); }catch(e){ return touchSeen; } }
cv.addEventListener('pointerdown',function(e){ if(e.pointerType==='touch'||e.pointerType==='pen') touchSeen=true; },true);
function canPause(){ return S.started&&!S.over&&!S.way&&!S.offer; }
function setPause(on){ if(on&&!canPause()) return; if(paused===on) return; paused=on; keys.l=keys.r=keys.j=false; ptr={}; }
addEventListener('keydown',function(e){ if(e.metaKey||e.ctrlKey||e.altKey) return; if(e.target&&e.target.tagName==='INPUT') return; if(document.querySelector('#sz-ask:not([hidden])')) return;
  var k=e.key.toLowerCase(); if(k==='p'||k==='escape'){ if(paused){ setPause(false); e.preventDefault(); e.stopImmediatePropagation(); } else if(canPause()){ setPause(true); e.preventDefault(); e.stopImmediatePropagation(); } return; }
  if(paused&&k!=='f'&&k!=='n'&&k!=='m'){ setPause(false); e.preventDefault(); e.stopImmediatePropagation(); } },true);
document.addEventListener('visibilitychange',function(){ if(document.hidden) setPause(true); });
cv.addEventListener('pointerdown',function(e){ if(paused){ setPause(false); e.stopImmediatePropagation(); e.preventDefault(); } },true);
function drawPause(){ cx.save(); cx.fillStyle='rgba(8,9,20,.66)'; cx.fillRect(0,0,W,H); var y=H*0.62; panel(W/2-330,y-92,660,170); cx.textAlign='center'; cx.lineJoin='round';
  cx.font='400 76px '+DF; cx.lineWidth=10; cx.strokeStyle='#000'; cx.strokeText('Paused',W/2,y-10); cx.fillStyle='#FFFFFF'; cx.fillText('Paused',W/2,y-10);
  cx.font='800 30px Inter, sans-serif'; cx.lineWidth=7; cx.strokeText('Press P or any key to keep climbing',W/2,y+50); cx.fillStyle='#7CF0FF'; cx.fillText('Press P or any key to keep climbing',W/2,y+50); cx.restore(); }
/* (an older loop() lived here; the one that runs is further down) */
window.__G16={ pops:function(){ return pops; }, popQ:function(){ return popQ; }, paused:function(){ return paused; }, touchUI:touchUI, pop:pop, gt:function(){ return gt; } };
//@@ V17
/* v17: one painted sky per zone (Task Drop art, art/skies/), scrolling up the painting as you climb, crossfading between zones.
   A zone with no painting falls back to the code sky (drawBack0). */
var SKYIM=(window.SJMSKY||[]).map(function(u){ if(!u) return null; var im=new Image(); im.src=u; return im; });
function skyHas(i){ return !!(SKYIM[i]&&ready(SKYIM[i])); }
function skyPaint(i,m,a){ var im=SKYIM[i]; if(a<=0.01||!skyHas(i)) return; var z=ZONES[i], n=ZONES[i+1], span=n?n.m-z.m:300,
    k=Math.min(1,Math.max(0,(m-z.m)/span)), dh=Math.round(W*im.naturalHeight/im.naturalWidth), y=Math.round(-(dh-H)*(1-k));
  cx.globalAlpha=a; cx.drawImage(im,0,y,W,dh); cx.globalAlpha=1; }
function drawBack(m){ var i, zi=zoneIx(m), n=ZONES[zi+1];
  if(!skyHas(zi)) return drawBack0(m);
  cx.imageSmoothingEnabled=false;
  skyPaint(zi,m,1); if(n) skyPaint(zi+1,m,Math.min(1,Math.max(0,(m-(n.m-30))/30)));
  /* the Pinewood valley the climb starts from; it sinks away as you go up */
  var by=Math.round(700-594+cam*0.3); if(by<H&&ready(BG1)){ for(var f=0;f<6;f++){ cx.fillStyle='rgba(191,227,232,'+((f+1)/7).toFixed(2)+')'; cx.fillRect(0,by-96+f*16,W,16); } cx.drawImage(bg1(),0,by); }
  /* snow drifts down through Ice Peaks */
  var z2=ZONES[2], z3=ZONES[3], sn=Math.min(1,Math.max(0,(m-z2.m+40)/60),Math.max(0,(z3.m-m)/40));
  if(sn>0.02){ cx.fillStyle='#fff'; cx.globalAlpha=sn*0.8; for(i=0;i<40;i++){ var fx=Math.round(((i*157)+Math.sin(gt*0.8+i)*20+W)%W), fy=Math.round(((i*263)+gt*(40+i%5*12)+cam*0.2)%H); cx.fillRect(fx,fy,i%4?2:4,i%4?2:4); } cx.globalAlpha=1; }
  /* the ground under the first floor: rock */
  var gy=sy(0); if(gy<H+20){ cx.fillStyle='#4A3A2E'; cx.fillRect(0,gy,W,H-gy+20); cx.fillStyle='#3E3026'; for(var s=0;s<W;s+=36) for(var r2=gy+40;r2<H;r2+=30) cx.fillRect(s+((r2/30|0)%2)*18,r2,14,6); } }
window.__G17={skyHas:skyHas, SKYIM:SKYIM};
//@@ V19
/* ================= v19 (Kody 2026-11-26: "clean up those side panels ... more like a stylized arcade cabinet") =================
   The two side columns are now the cabinet around the tower screen: a purple cabinet body with gold trim, side-art stripes,
   a lit marquee with the logo (left), a speaker grille (right) and a control panel that lists your moves (left).
   Each body is drawn once into its own canvas; the numbers still redraw only when they change. Nothing blinks. */
function cabBg(right){ var k=document.createElement('canvas'); k.width=352; k.height=1080; var c=k.getContext('2d'), i, x, y;
  var g=c.createLinearGradient(0,0,0,1080); g.addColorStop(0,'#2F1E5E'); g.addColorStop(1,'#160F31'); c.fillStyle=g; c.fillRect(0,0,352,1080);
  /* side art: three stripes sweeping up from the outer bottom corner (dim, so text stays easy to read) */
  var cols=['#FFC23D','#FF8A00','#FF5FA2'];
  for(i=0;i<3;i++){ var o=i*40; c.fillStyle=cols[i]; c.globalAlpha=.13; c.beginPath();
    if(!right){ c.moveTo(0,620+o); c.lineTo(352,300+o); c.lineTo(352,326+o); c.lineTo(0,646+o); }
    else { c.moveTo(352,620+o); c.lineTo(0,300+o); c.lineTo(0,326+o); c.lineTo(352,646+o); }
    c.fill(); }
  c.globalAlpha=.35; c.fillStyle='#E8EEFF'; for(i=0;i<26;i++){ x=(i*137+(right?61:23))%320+16; y=(i*389+97)%1040+20; c.fillRect(x,y,i%3?3:5,i%3?3:5); }
  c.globalAlpha=1;
  /* gold T-molding: thick next to the tower, thin on the outside */
  function trim(x,w){ c.fillStyle='#0B0F1C'; c.fillRect(x,0,w,1080); c.fillStyle='#C98A1E'; c.fillRect(x+3,0,w-6,1080); c.fillStyle='#FFC23D'; c.fillRect(x+3,0,Math.max(2,(w-6)>>1),1080); c.fillStyle='#FFE7A3'; c.fillRect(x+4,0,2,1080); }
  if(!right){ trim(334,18); trim(0,10); } else { trim(0,18); trim(342,10); }
  function frame(x,y,w,h,fill){ c.fillStyle='#0B0F1C'; c.fillRect(x-6,y-6,w+12,h+12); c.fillStyle='#FFC23D'; c.fillRect(x,y,w,h); c.fillStyle='#C98A1E'; c.fillRect(x+3,y+h-4,w-3,4); c.fillRect(x+w-4,y+3,4,h-3);
    c.fillStyle='#0B0F1C'; c.fillRect(x+8,y+8,w-16,h-16); c.fillStyle=fill; c.fillRect(x+12,y+12,w-24,h-24); }
  var L=right?40:28, Wd=284;
  if(!right){
    /* marquee: a lit box for the logo, with little steady bulbs along the top and bottom */
    frame(L,22,Wd,246,'#1B1446'); var rg=c.createRadialGradient(L+Wd/2,140,10,L+Wd/2,140,170); rg.addColorStop(0,'rgba(124,240,255,.28)'); rg.addColorStop(1,'rgba(124,240,255,0)'); c.fillStyle=rg; c.fillRect(L+12,34,Wd-24,222);
    for(x=L+20;x<L+Wd-14;x+=22){ [30,258].forEach(function(by){ c.fillStyle='#0B0F1C'; c.fillRect(x-1,by-1,8,8); c.fillStyle=(x/22|0)%2?'#FFF6D6':'#FF8A00'; c.fillRect(x,by,6,6); }); }
    /* control panel: a slanted top with a lip at the front */
    var py=744; c.fillStyle='#0B0F1C'; c.beginPath(); c.moveTo(L-6,py+18); c.lineTo(L+18,py-6); c.lineTo(L+Wd+6,py-6); c.lineTo(L+Wd+6,1068); c.lineTo(L-6,1068); c.fill();
    c.fillStyle='#4A3590'; c.beginPath(); c.moveTo(L,py+20); c.lineTo(L+20,py); c.lineTo(L+Wd,py); c.lineTo(L+Wd,1040); c.lineTo(L,1040); c.fill();
    c.fillStyle='#3A2874'; c.fillRect(L+8,py+56,Wd-16,1040-py-64);
    c.fillStyle='#FFC23D'; c.fillRect(L+20,py,Wd-20,4); c.fillStyle='#24194F'; c.fillRect(L,1040,Wd,22);
    /* joystick and two buttons */
    var jx=L+186, jy=py+30; c.fillStyle='#0B0F1C'; c.fillRect(jx-14,jy+6,28,8); c.fillRect(jx-4,jy-10,8,20); c.fillStyle='#8A9BC4'; c.fillRect(jx-2,jy-8,4,16);
    c.beginPath(); c.arc(jx,jy-14,13,0,6.29); c.fillStyle='#0B0F1C'; c.fill(); c.beginPath(); c.arc(jx,jy-14,10,0,6.29); c.fillStyle='#FF5F6B'; c.fill(); c.fillStyle='#FFD0D4'; c.fillRect(jx-5,jy-20,4,4);
    [[L+226,'#FFC23D'],[L+258,'#7CF0FF']].forEach(function(b){ c.beginPath(); c.arc(b[0],jy,12,0,6.29); c.fillStyle='#0B0F1C'; c.fill(); c.beginPath(); c.arc(b[0],jy-2,9,0,6.29); c.fillStyle=b[1]; c.fill(); });
  } else {
    /* speaker grille */
    frame(L,22,Wd,118,'#120C2A');
    for(y=48;y<124;y+=16) for(x=L+28;x<L+Wd-20;x+=16){ c.fillStyle='#05030F'; c.fillRect(x,y,8,8); c.fillStyle='#2A2052'; c.fillRect(x,y+6,8,2); }
  }
  return k; }
var CAB=[null,null];
function cab(right){ var i=right?1:0; if(!CAB[i]) CAB[i]=cabBg(right); return CAB[i]; }
function sideHud(force){ var t=now(); if(!force&&t-sideT<100) return; sideT=t;
  var live=S.started&&!S.over, m=cam/20, left=S.started?Math.max(0,S.endAt-t):S.len*60000, secs=Math.ceil(left/1000), clock=Math.floor(secs/60)+':'+('0'+(secs%60)).slice(-2);
  var wayLeft=Math.max(0,S.nextWay-(S.pi||0)), rushLeft=S.rush?Math.max(0,S.rush.i-(S.pi||0)):0, gap=Math.max(0,Math.round((P.h-S.fog)/20)), tb=turbo();
  if(force) sideKey=['','',''];
  var sk=skyAt(Math.floor(m/10)*10); if(sideLayer(0,sk.join())) SKYD.style.background='#0B0F1C';
  var c=SL, L=48, lab='500 34px '+WF, sm='800 24px Inter, sans-serif';
  if(sideLayer(1,[S.started,clock,S.hearts,Math.ceil(S.calm||0),fogOn()?gap:-1,S.streak,tb,JSON.stringify(S.mv)].join('|'))){
    c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,352,SH); c.drawImage(cab(false),0,0);
    if(S.started){
      otext(c,'Time',L,334,lab,'#A9C2EE'); otext(c,clock,L,414,'400 88px '+NF,secs<=30?'#FF8FA3':'#FFFFFF');
      heartPx(-99,-99,true); heartPx(-99,-99,false); for(var k=0;k<HEART_MAX;k++) c.drawImage(HEARTS[k<S.hearts?'on':'off'],L+k*90,446,77,70);
      if(fogOn()){ var held=S.calm>0; otext(c,held?'Safe from fog '+Math.ceil(S.calm)+' s':'Fog '+gap+' m below',L,568,'800 28px Inter, sans-serif',held?'#7CF0FF':gap<17?'#FF8FA3':'#D6C8F0',null,7); }
      else otext(c,'Fog starts soon',L,568,'800 28px Inter, sans-serif','#D6C8F0',null,7);
      var nx=tb>=3?0:[5,10,15][tb];
      otext(c,tb?'Turbo '+tb+'!':'Turbo',L,646,lab,tb?['','#FFC93C','#FF8A1F','#FF6BD6'][tb]:'#A9C2EE');
      otext(c,tb>=3?'Top speed!':(nx-S.streak)+' more right in a row',L,686,'800 24px Inter, sans-serif','#FFFFFF',null,6);
      otext(c,'Moves',L,792,lab,'#FFC93C'); var rows=[['Run','← →'],['Jump','↑ / Space']]; MOVES.forEach(function(mv){ if(S.mv[mv.id]) rows.push([mv.name,mv.id==='dash'?'X / K':mv.id==='wall'?'at wall':mv.id==='glide'?'hold ↑':'↑ in air']); });
      /* v25: every row stays inside the control panel (inner edge x 312, lip at y 1040): smaller rows, short key hints */
      rows.slice(0,7).forEach(function(r,j){ var y=830+j*30; otext(c,r[0],L,y,'800 24px Inter, sans-serif','#FFFFFF',null,6,150); keyText(c,r[1],L+246,y,'#7CF0FF'); });
        /* v39: moves still to learn, dimmed, so the panel shows what the Waystones teach */
        MOVES.forEach(function(mv){ if(S.mv[mv.id]||rows.length>=7) return; var y=830+rows.length*30; rows.push(1); otext(c,mv.name,L,y,'800 24px Inter, sans-serif','#7E78AC',null,6,150); otext(c,'?',L+246,y,'800 24px Inter, sans-serif','#7E78AC','right',6); }); } }
  c=SR; if(!sideLayer(2,[S.started,S.score,Math.floor(Math.max(0,P.h)/20),wayLeft,rushLeft,!!S.rush,S.ways,JSON.stringify(S.goals&&S.goals.map(function(g){ return [g.txt,Math.min(goalProg(g),g.n)]; })),live&&CB.on?CB.floors+':'+Math.round(CB.t*10):0].join('|'))) return;
  c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,352,SH); c.drawImage(cab(true),0,0); c.setTransform(1,0,0,1,-(TX+TW),0);
  if(!S.started) return;
  var R=TX+TW+48;
  /* v39: the grille box shows the zone you are in (it read as a dead screen) */
  var zi39=zoneIx(Math.max(0,P.h)/20), zn=ZONES[zi39]; c.fillStyle='#120C2A'; c.fillRect(TX+TW+46,34,268,94);   /* v46: inside the gold frame (inner x 46-313); v39 ran 16 px past both sides */
  otext(c,'Zone '+(zi39+1)+' of '+ZONES.length,TX+TW+180,70,'800 24px Inter, sans-serif','#A9C2EE','center',6); otext(c,zn.name,TX+TW+180,114,'400 38px '+WF,zn.top,'center',8,248);
  otext(c,'Score',R,200,lab,'#A9C2EE'); otext(c,S.score.toLocaleString(),R,282,'400 88px '+NF,'#FFC93C');
  otext(c,'Height',R,346,lab,'#A9C2EE'); otext(c,Math.floor(Math.max(0,P.h)/20)+' m',R,414,'400 64px '+NF,'#FFFFFF');
  var rush=!!S.rush, n=rush?rushLeft:wayLeft, tot=rush?(S.rush.n?SUMMIT_NEXT:SUMMIT_UP):(S.nextWay>WAY_FIRST?WAY_EVERY:WAY_FIRST), lv=Math.max(0,Math.min(1,1-n/tot)), col=rush?'#FFC23D':'#7CF0FF';
  otext(c,rush?'Summit':'Next Waystone',R,494,lab,col); otext(c,n+(n===1?' ledge':' ledges'),R,538,'800 28px Inter, sans-serif','#FFFFFF',null,7);
  c.fillStyle=INK; c.fillRect(R-6,556,264,40); c.fillStyle='#1B1446'; c.fillRect(R,562,252,28); c.fillStyle=col; c.fillRect(R,562,Math.round(252*lv),28);
  otext(c,'Waystones cleared',R,630,'800 24px Inter, sans-serif','#A9C2EE',null,6); otext(c,''+S.ways,R+252,630,'800 24px Inter, sans-serif','#FFFFFF','right',6);
  if(S.goals){ otext(c,'Goals',R,708,lab,'#A9C2EE'); S.goals.forEach(function(g,j){ var y=752+j*76, pr=Math.min(goalProg(g),g.n);
      otext(c,'★',R,y,'400 30px '+WF,'#FFC93C',null,7); otext(c,g.txt,R+38,y,'800 24px Inter, sans-serif','#FFFFFF',null,7,248);
      c.fillStyle=INK; c.fillRect(R+32,y+14,136,22); c.fillStyle='#1B1446'; c.fillRect(R+36,y+18,128,14); c.fillStyle='#FFC93C'; c.fillRect(R+36,y+18,Math.round(128*pr/g.n),14);
      otext(c,pr+' / '+g.n,R+256,y+36,'800 24px Inter, sans-serif','#A9C2EE','right',6); }); }
  if(CB.on&&live){ var w=comboWord(Math.max(4,CB.floors)), lvl=Math.max(0,CB.t/U('combo'));
    otext(c,'Combo',R,902,lab,'#A9C2EE'); otext(c,''+CB.floors,R,958,'400 64px '+NF,CB.jumps>=2&&CB.floors>=4?w[2]:'#FFFFFF'); otext(c,CB.floors===1?'floor':'floors',R+12+c.measureText(''+CB.floors).width,958,'800 28px Inter, sans-serif','#FFFFFF',null,7);
    c.fillStyle=INK; c.fillRect(R-6,972,264,32); c.fillStyle='#1B1446'; c.fillRect(R,978,252,20); c.fillStyle=lvl>0.3?'#FFC93C':'#FF7A7A'; c.fillRect(R,978,Math.round(252*lvl),20); } }
/* the start screen's Type-your-name hint hides once Start unlocks */
(function(){ function gh(){ var g=document.getElementById('jm-go'), h=document.getElementById('jmr-gohint'); if(g&&h) h.style.visibility=g.disabled?'':'hidden'; }
  var ni=document.getElementById('jm-nameinput'); if(ni){ ni.addEventListener('input',function(){ setTimeout(gh,0); }); } setTimeout(gh,300);
  var d=document.querySelector('.jmr-allkeys'); if(d) d.addEventListener('toggle',function(){ dispatchEvent(new Event('resize')); });
  var a=document.querySelector('.jm-logoimg img'), b=document.querySelector('.jmr-mlogo img'); if(a&&b&&!b.getAttribute('src')) b.src=a.src; })();
window.__G19={cab:cab};
//@@ V22
/* ================= v22 (Kody 2026-11-26): approved ChatGPT ledge sheet 1e63b628 + hero move poses 5e95af29 =================
   art/make_play_art.py cuts them into play_art.js (window.SJMART). Ledges are drawn as left cap + repeated middle + right cap,
   one look per zone (Ice Peaks = the grassy ledge with snow), the cracked look for crumbling ledges, ice for slippery ones.
   The hero switches to a painted pose for wall kick, double-jump flip, glide, air dash and getting hurt.
   If the art has not loaded yet, the old code drawing is used. */
var ART=window.SJMART||null, AL=null;
function artIm(u){ var im=new Image(); im.src=u; return im; }
if(ART){ AL={z:ART.z.map(artIm), crack:ART.crack.map(artIm), ice:artIm(ART.ice), icecrack:artIm(ART.icecrack), spring:artIm(ART.spring), rocks:ART.rocks.map(artIm), pose:{}};
  Object.keys(ART.pose).forEach(function(k){ AL.pose[k]=artIm(ART.pose[k]); }); }
function artLedge(im,px,py,w){ var iw=im.naturalWidth, ih=im.naturalHeight, cs=Math.round(iw*0.2), dc=Math.min(cs,Math.floor(w/3)), mx=cs, mw=iw-2*cs, x=px+dc, end=px+w-dc, y=py-4, j=0;
  cx.drawImage(im,0,0,cs,ih,px,y,dc,ih);
  while(x<end){ var ww=Math.min(mw,end-x), sx=mx+((j++*37)%Math.max(1,mw-ww+1)); cx.drawImage(im,sx,0,ww,ih,x,y,ww,ih); x+=ww; }
  cx.drawImage(im,iw-cs,0,cs,ih,end,y,dc,ih); }
var drawPlat0=drawPlat;
drawPlat=function(p,py,z){ if(!AL) return drawPlat0(p,py,z); var k=p.kind, zi=zKey(z);
  var im=k==='spring'?AL.spring:k==='ice'?AL.ice:k==='crumble'?AL.crack[zi]:AL.z[zi], base=AL.z[zi];
  if(!ready(im)||!ready(base)) return drawPlat0(p,py,z);
  var x0=cxAt(p,gt), px=x0-p.w/2, a=1;
  if(p.goneAt){ var gtime=gt-p.goneAt; if(gtime<0.7){ py+=gtime*gtime*1400; a=1-gtime/0.7; } else if(gtime>RETURN_S-0.6){ a=(gtime-(RETURN_S-0.6))/0.6*0.9; } else return; }
  else if(p.crAt){ px+=Math.round(Math.sin(gt*70)*3); }
  cx.globalAlpha=a; px=Math.round(px); py=Math.round(py); cx.imageSmoothingEnabled=false;
  if(k==='spring'){ var bo=p.boing!==undefined&&gt-p.boing<0.25?Math.round(Math.sin((gt-p.boing)/0.25*Math.PI)*10):0, s=Math.min(1,p.w/im.naturalWidth), dw=Math.round(im.naturalWidth*s), dh=Math.round(im.naturalHeight*s);
    artLedge(base,px,py-8+dh+2,p.w); cx.drawImage(im,Math.round(x0-dw/2),py-8+bo,dw,dh-bo); }   // the spring stands on this zone's ledge
  else { artLedge(im,px,py,p.w);
    if(p.amp){ arrow(px+12,py+16,-1,'#2A1B2E',1); arrow(px+p.w-12,py+16,1,'#2A1B2E',1); arrow(px+12,py+16,-1,'#FFF04D',0); arrow(px+p.w-12,py+16,1,'#FFF04D',0); } }
  cx.globalAlpha=1; };
var drawRocks0=drawRocks;
drawRocks=function(){ var im=AL&&AL.rocks[1]; if(!im||!ready(im)) return drawRocks0(); if(!rocks.length) return;
  rocks.forEach(function(r){ if(r.warn>0){ var a=0.55+0.45*(1-r.warn/ROCK_WARN); cx.globalAlpha=a; cx.fillStyle='#1B1328'; cx.fillRect(r.x-22,150,44,52); cx.fillStyle='#FFB020'; cx.fillRect(r.x-18,154,36,44);
      cx.fillStyle='#1B1328'; cx.fillRect(r.x-4,160,8,22); cx.fillRect(r.x-4,186,8,8); cx.globalAlpha=1; return; }
    var w=im.naturalWidth, h=im.naturalHeight; cx.save(); cx.translate(Math.round(r.x),Math.round(sy(r.h)-h/2)); cx.rotate(RM()?0:-r.h*0.004); cx.drawImage(im,-Math.round(w/2),-Math.round(h/2)); cx.restore(); }); };
/* which painted pose the hero is in right now (null = the normal run/jump frames) */
var POSE_T={};
function heroPose(ghost){ if(!AL) return null; var nm=null;
  if(bonkT>BONK_S-0.65||((S.climbT||0)-lastHit<0.6&&lastHit>0)) nm='hurt';
  else if(!P.on&&P.dashT>0) nm='dash';
  else if(P.glide) nm='glide';
  else if(!P.on&&gt-(P.wallT===undefined?-9:P.wallT)<0.32) nm='wall';
  else if(!P.on&&P.spin) nm='flip';
  var im=nm&&AL.pose[nm]; if(!im||!ready(im)) return null; if(!ghost) return im;
  var key=nm+ghost; if(POSE_T[key]) return POSE_T[key];
  var c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight; var g=c.getContext('2d'); g.drawImage(im,0,0); g.globalCompositeOperation='source-in'; g.fillStyle=ghost; g.fillRect(0,0,c.width,c.height); return POSE_T[key]=c; }
window.__G22={AL:AL, heroPose:heroPose};
//@@ V24
/* v24: the full-width floors every 10 ledges use the zone's painted ledge too (code ledge only until the art loads),
   and the end screen shows the one-line logo (its img copies the start logo, so the picture is not embedded twice) */
var drawLedge0=drawLedge;
drawLedge=function(px,py,w,key,c,seed){ var m=/^z(\d)$/.exec(key), im=m&&AL&&AL.z[+m[1]]; if(!im||!ready(im)) return drawLedge0(px,py,w,key,c,seed); cx.imageSmoothingEnabled=false; artLedge(im,Math.round(px),Math.round(py),Math.round(w)); };
(function(){ var a=document.querySelector('.jm-logoimg img'), b=document.querySelector('.jmr-endlogo img'); if(a&&b) b.src=a.src; })();
//@@ V25
/* v25: approved props sheet d27e32c2 (art/make_props.py -> props.js, window.SJMPROPS): the Waystone glows cyan ahead of
   you and rests dark once passed, the Summit Rush lantern, the checkpoint lantern posts (dim until reached) and the gems.
   Each falls back to the old code drawing until its picture has loaded. */
var PR={}; Object.keys(window.SJMPROPS||{}).forEach(function(k){ PR[k]=artIm(window.SJMPROPS[k]); });
var gemArt0=gemArt; gemArt=function(gold){ return !gold&&ready(PR.gem)?PR.gem:gemArt0(gold); };
var lanternPx0=lanternPx; lanternPx=function(){ return ready(PR.lantern)?PR.lantern:lanternPx0(); };
var drawWaystone0=drawWaystone;
drawWaystone=function(x,py,done,active){ var im=done?PR.stone:PR.stonelit; if(!ready(im)) return drawWaystone0(x,py,done,active);
  cx.imageSmoothingEnabled=false; cx.drawImage(im,Math.round(x-im.width/2),Math.round(py-im.height+4));
  if(active){ var L='#1B1328', ns=waySlots(S.way), x0=x-ns*10; for(var k=0;k<ns;k++){ cx.fillStyle=L; cx.fillRect(x0+2+k*20,py-130,16,16); var r=S.way?S.way.res[k]:undefined; cx.fillStyle=r===1?'#FFC23D':r===0?'#FF6B6B':'#3A3550'; cx.fillRect(x0+4+k*20,py-128,12,12); } } };
var POSTDIM=null;
function postDim(){ if(POSTDIM||!ready(PR.post)) return POSTDIM; var c=document.createElement('canvas'); c.width=PR.post.width; c.height=PR.post.height; var g=c.getContext('2d'); g.drawImage(PR.post,0,0);
  g.globalCompositeOperation='source-atop'; g.fillStyle='rgba(20,16,40,.55)'; g.fillRect(0,0,c.width,c.height); return POSTDIM=c; }
var drawFloor0=drawFloor;
drawFloor=function(p,py,z){ if(!ready(PR.post)) return drawFloor0(p,py,z); py=Math.round(py); var zi=zKey(z); drawLedge(-12,py,W+24,'z'+zi,PAL[zi],p.i);
  if(isWayFloor(p.i)) drawWaystone(300,py,p.i<S.nextWay,!!S.way&&p.i<=S.way.i&&S.way.i<nextWayAfter(p.i));
  if(p.i>0){ var lit=S.cp>=p.i, im=lit?PR.post:postDim(), fx=W-150;
    if(lit){ cx.fillStyle='rgba(255,200,90,.16)'; cx.fillRect(fx-10,py-im.height-6,60,60); }
    cx.imageSmoothingEnabled=false; cx.drawImage(im,fx-Math.round(im.width/2),py-im.height+2);
    cx.textAlign='left'; cx.font='800 26px Inter, sans-serif'; cx.lineWidth=6; cx.strokeStyle='rgba(0,0,0,.6)'; var lx=(typeof thornSide==='function'&&(thornSide(p.h+10)===1||thornSide(p.h+40)===1))?60:22;   /* v46: clear of left thorns */
    cx.strokeText(Math.floor(p.h/20)+' m',lx,py-14); cx.fillStyle='#fff'; cx.fillText(Math.floor(p.h/20)+' m',lx,py-14); } };
window.__G25={PR:PR};
//@@ V27
/* v27 game feel (spitz-game-feel): presentation only. Nothing here runs inside update(); juiceStep() only READS state after
   each frame and answers with stretch, sparkles, sparks, debris and a short hit-stop. Own random numbers (jRnd), so the
   game's own Math.random stream is untouched. Hit-stop slows the world for at most 0.12 s and the clock is paused for it.
   Reduce motion: no shake (render already skips it), half the particles, a smaller stretch. */
var J={stop:0,hs:0,parts:[],seed:20261126,prev:null,wayQ:null,seen:{}}, JMAX=40;
function jRnd(){ J.seed=(J.seed*1103515245+12345)&0x7fffffff; return J.seed/0x7fffffff; }
function jStop(s){ J.stop=Math.max(J.stop,Math.min(0.12,s)); }                       /* overlapping stops: the longest wins */
function jShake(n){ if(!RM()) shk=Math.min(14,Math.max(shk,n)); }
function jStretch(a){ J.hs=Math.max(J.hs,RM()?a*0.5:a); }
function jBurst(kind,x,h,n,col,spd){ if(RM()) n=Math.ceil(n/2);
  for(var k=0;k<n&&J.parts.length<JMAX;k++){ var a=kind==='chunk'?Math.PI*(0.15+0.7*jRnd()):jRnd()*6.283, s=(spd||260)*(0.5+jRnd()*0.7);
    J.parts.push({k:kind,x:x+(kind==='chunk'?(jRnd()-0.5)*90:0),h:h,vx:Math.cos(a)*s,vh:Math.sin(a)*s+(kind==='glint'?80:0),t:0,life:kind==='ring'?0.45:0.45+jRnd()*0.3,col:col}); } }
function jRing(x,h,col,r){ if(J.parts.length<JMAX) J.parts.push({k:'ring',x:x,h:h,vx:0,vh:0,t:0,life:0.45,col:col,r:r||70}); }
function jSnap(){ return {gems:S.gems,combos:S.combos,rush:S.rush?S.rush.n:0,ways:S.ways,jumps:S.jumps,bounces:S.bounces,springs:S.springs,hearts:S.hearts,bonk:bonkT,cp:S.cp,on:!!P.on,offer:!!S.offer}; }
function juiceStep(dt){ var live=S.started&&!S.over;
  if(J.stop>0) shk=Math.max(0,shk-dt*28);                                                /* shake keeps fading on real time through a stop */
  J.hs=Math.max(0,J.hs-dt*4.5);
  J.parts.forEach(function(o){ o.t+=dt; if(o.k==='ring') return; o.x+=o.vx*dt; o.h+=o.vh*dt; o.vh-=(o.k==='chunk'?1500:o.k==='glint'?260:700)*dt; o.vx*=Math.pow(0.12,dt); });
  J.parts=J.parts.filter(function(o){ return o.t<o.life; });
  if(!live){ J.prev=null; J.stop=0; return; }
  var c=jSnap(), p=J.prev; J.prev=c; if(!p) return;
  if(c.springs>p.springs){ jStretch(1.25); jRing(P.x,P.h+10,'#FFB3D9',60); jBurst('glint',P.x,P.h+20,6,'#FFD1E8',220); jShake(3); }
  else if(c.jumps>p.jumps) jStretch(c.bounces>p.bounces?0.6:p.on?0.55:0.4);
  if(c.gems>p.gems){ for(var k=Math.max(0,S.pi-14);k<plats.length&&k<S.pi+20;k++){ var g=plats[k]; if(g.gem===undefined||!S.got[g.i]||J.seen['g'+g.i]) continue; J.seen['g'+g.i]=1;
      var gx=cxAt(g,gt)+g.gem, gh=g.h+74;
      if(g.gold){ jStop(0.05); jRing(gx,gh,'#FFD45C',64); jBurst('glint',gx,gh,12,'#FFE27A',300); jShake(4); }
      else { jRing(gx,gh,'#7CF0FF',40); jBurst('glint',gx,gh,6,'#B8FAFF',220); } } }
  if(c.combos>p.combos){ var f=CB.floors, w=comboWord(f);
    if(f>=25){ jStop(0.1); jRing(P.x,P.h+30,w[2],90); jBurst('glint',P.x,P.h+30,24,w[2],380); }
    else if(f>=12){ jStop(0.06); jRing(P.x,P.h+30,w[2],76); jBurst('glint',P.x,P.h+30,12,w[2],320); }
    else jBurst('glint',P.x,P.h+30,6,w[2],240); }
  if(c.rush>p.rush){ jStop(0.12); jShake(12); jRing(P.x,P.h+40,'#FFC23D',110); jBurst('glint',P.x,P.h+40,28,'#FFE27A',420); }
  if(c.bonk>p.bonk+0.5){ jStop(0.06); jBurst('spark',P.x,P.h+60,8,'#FF9A3C',420); }
  else if(c.hearts<p.hearts){ jStop(0.05); jBurst('spark',P.x,P.h+30,6,'#C9A2FF',360); }
  if(c.cp>p.cp){ var fl=plats[c.cp]; if(fl) jBurst('glint',W-150+20,fl.h+70,10,'#FFD27A',200); }
  if(c.ways>p.ways&&S.offer){ var r=S.offer[S.offer.length-2]; if(r>=WAY_NEED) J.wayQ={h:P.on?P.on.h:P.h}; }
  if(p.offer&&!c.offer&&J.wayQ){ jRing(300,J.wayQ.h+60,'#7CF0FF',90); jBurst('glint',300,J.wayQ.h+60,16,'#B8FAFF',300); jShake(4); J.wayQ=null; }
  for(var i=Math.max(0,S.pi-8);i<plats.length&&i<S.pi+16;i++){ var q=plats[i]; if(q.goneAt&&J.seen['c'+i]!==q.goneAt){ J.seen['c'+i]=q.goneAt;
      jBurst('chunk',cxAt(q,gt),q.h-4,7,PAL_CR&&PAL_CR.top||'#C98B5A',260); } } }
function jDraw(){ if(!J.parts.length) return; cx.save();
  J.parts.forEach(function(o){ var k=o.t/o.life, a=k<0.6?1:1-(k-0.6)/0.4, x=Math.round(o.x/2)*2, y=Math.round(sy(o.h)/2)*2; cx.globalAlpha=a; cx.fillStyle=o.col;
    if(o.k==='ring'){ var e=1-Math.pow(1-k,3), R=12+o.r*e, n=16; for(var j=0;j<n;j++){ var an=j/n*6.283; cx.fillRect(Math.round(o.x+Math.cos(an)*R)-3,Math.round(sy(o.h)+Math.sin(an)*R*0.8)-3,6,6); } }
    else if(o.k==='glint'){ var s=k<0.5?4:2; cx.fillRect(x-s/2,y-s*2,s,s*4); cx.fillRect(x-s*2,y-s/2,s*4,s); }
    else if(o.k==='spark'){ var L=Math.hypot(o.vx,o.vh)||1, ux=o.vx/L, uy=-o.vh/L; for(var j2=0;j2<4;j2++) cx.fillRect(Math.round(x-ux*j2*5)-2,Math.round(y-uy*j2*5)-2,4,4); }
    else { cx.fillRect(x-5,y-5,10,10); cx.fillStyle='rgba(0,0,0,.35)'; cx.fillRect(x-5,y+2,10,3); } });
  cx.restore(); cx.globalAlpha=1; }
var drawFx27=drawFx; drawFx=function(){ drawFx27(); jDraw(); };
var drawMan27=drawMan;
drawMan=function(x,y,ghost){ if(ghost||!J.hs) return drawMan27(x,y,ghost); var s=P.sq, e=J.hs>1?1:J.hs; P.sq=s-e*e*(3-2*e)*0.9;   /* sq<0 = stretch tall and thin */
  try{ drawMan27(x,y,ghost); } finally { P.sq=s; } };
/* (an older loop() lived here; the one that runs is further down) */
window.__G27={J:J,juiceStep:juiceStep,jStop:jStop};
//@@ V28
/* v28 balance fixes from the 2026-11-26 balance check (Kody picked "the 6 fixes only"):
   1 wall kick: one kick per wall until you land or kick off the other wall (hold Left + mash Up no longer climbs forever)
   2 the Shift+R box pauses the game and ignores keys for its first second (mashing can't wipe a run)
   3 the New move! card closes by itself after 5 s (the move is taken, or the miss card just closes)
   4 4 s safe from rocks after a rock hit (was 2 s), so two hits can't land back to back
   5 a run answered in another tab: this tab stops and says so, so a second tab can't peek at the answer
   6 long answers (two lines) get a smaller font so they fit their buttons */
var BONK_S=4, OFFER_AUTO=5000, ASK_LOCK=1000, STALE=false;
var bonk28=bonk; bonk=function(r){ bonk28(r); bonkT=BONK_S; };
var landOn28=landOn; landOn=function(p){ P.kickSide=0; return landOn28(p); };
var doJump28=doJump;
doJump=function(vm){ var nearL=P.x<PW/2+10, nearR=P.x>W-PW/2-10, side=nearL?1:nearR?-1:0, k0=S.kicks||0, had=S.mv.wall;
  if(P.on) P.kickSide=0;
  var same=!P.on&&had&&P.kickSide&&(side===P.kickSide||(!side&&gt-(P.wallT===undefined?-9:P.wallT)<0.3&&P.wallSide===P.kickSide));
  if(same) S.mv.wall=0;
  try{ doJump28(vm); } finally { if(same) S.mv.wall=had; }
  if((S.kicks||0)>k0) P.kickSide=P.wallSide; };
var showQ28=showQ; showQ=function(){ var r=showQ28.apply(this,arguments);
  document.querySelectorAll('#jm-choices .jm-ch').forEach(function(b){ b.classList.toggle('jmr-long',(b.textContent||'').replace(/^\s*\d\s*/,'').length>16); }); return r; };
var save28=save; save=function(){ if(STALE) return; save28(); };
var answer28=answer; answer=function(i){ if(STALE) return; answer28(i); };
var pickOffer28=pickOffer; pickOffer=function(i){ if(STALE) return; pickOffer28(i); };
addEventListener('storage',function(e){ if(e.key===KEY&&S.started&&!S.over&&!STALE){ STALE=true; keys.l=keys.r=keys.j=false; } });
var askAt=0;
function askLocked(){ var a=$('sz-ask'); return !!a&&!a.hidden&&S.started&&!S.over&&(!askAt||now()-askAt<ASK_LOCK); }   /* askAt is set on the box's first frame, so "not set yet" counts as locked */
addEventListener('keydown',function(e){ if(askLocked()){ e.preventDefault(); e.stopImmediatePropagation(); } },true);
function drawStale(){ cx.save(); cx.fillStyle='rgba(8,9,20,.78)'; cx.fillRect(0,0,W,H); cx.textAlign='center'; cx.lineJoin='round'; var y=H*0.5;
  cx.font='800 40px Inter, sans-serif'; cx.lineWidth=8; cx.strokeStyle='#000'; cx.strokeText('This run is open in another tab',W/2,y); cx.fillStyle='#FFFFFF'; cx.fillText('This run is open in another tab',W/2,y);
  cx.font='800 28px Inter, sans-serif'; cx.lineWidth=6; cx.strokeText('Keep playing there, or reload this page',W/2,y+50); cx.fillStyle='#7CF0FF'; cx.fillText('Keep playing there, or reload this page',W/2,y+50); cx.restore(); }
/* (the main loop now lives in V33, the only loop() in this file) */
window.__G28={stale:function(){ return STALE; }, askAt:function(){ return askAt; }, BONK_S:BONK_S};
//@@ V29
/* v29: the gold gem is the approved blue gem (props d27e32c2) recoloured gold in code, by brightness: outline stays, then
   dark gold, gold, pale gold highlight. No new art. */
var GOLDGEM=null;
function goldGem(){ if(GOLDGEM||!ready(PR.gem)) return GOLDGEM; var im=PR.gem, c=document.createElement('canvas'); c.width=im.width; c.height=im.height;
  var g=c.getContext('2d'); g.drawImage(im,0,0); var d=g.getImageData(0,0,c.width,c.height), a=d.data;
  for(var i=0;i<a.length;i+=4){ if(a[i+3]<8) continue; var r=a[i],gg=a[i+1],b=a[i+2], l=(0.3*r+0.59*gg+0.11*b)/255, col;
    if(l<0.18) continue; col=l<0.42?[168,104,18]:l<0.62?[236,164,28]:l<0.82?[255,206,64]:[255,244,176]; a[i]=col[0]; a[i+1]=col[1]; a[i+2]=col[2]; }
  g.putImageData(d,0,0); return GOLDGEM=c; }
var gemArt29=gemArt; gemArt=function(gold){ return gold&&goldGem()?goldGem():gemArt29(gold); };
//@@ V30
/* v30 (Kody: "too many styles of arrows... they need to be the same regardless where we are"): every ← → ↑ drawn on a canvas
   (nudge, fog and Summit banners, side panels) becomes the same 7x7 pixel arrow the title keycaps and the Moves list use,
   sized to the text around it and drawn in the text's own colour and outline. One patch on the canvas text calls. */
(function(){ var P=CanvasRenderingContext2D.prototype, F0=P.fillText, S0=P.strokeText, M0=P.measureText, RX=/([←→↑])/,
  SH={'↑':['...#...','..###..','.#####.','#######','..###..','..###..','..###..'],'←':['...#...','..##...','.######','#######','.######','..##...','...#...'],'→':['...#...','...##..','######.','#######','######.','...##..','...#...']};
  function px(c){ var m=/(\d+(?:\.\d+)?)px/.exec(c.font); return m?+m[1]:16; }
  function cell(c){ return Math.max(2,Math.round(px(c)*0.66/7)); }
  function parts(c,t){ var u=cell(c), aw=7*u+Math.round(u*1.6), out=[], w=0; t.split(RX).forEach(function(s){ if(!s) return; if(SH[s]){ out.push([s,aw]); w+=aw; } else { var sw=M0.call(c,s).width; out.push([s,sw]); w+=sw; } }); return {p:out,w:w,u:u}; }
  function draw(c,t,x,y,stroke){ var L=parts(c,t), al=c.textAlign, x0=al==='center'?x-L.w/2:(al==='right'||al==='end')?x-L.w:x, b=c.textBaseline, f=px(c),
      cy=b==='middle'?y:b==='top'||b==='hanging'?y+f*0.5:b==='bottom'||b==='ideographic'?y-f*0.5:y-f*0.36, u=L.u, g=stroke?c.lineWidth/2:0;
    c.save(); c.textAlign='left';
    L.p.forEach(function(q){ if(SH[q[0]]){ var ax=Math.round(x0+u*0.8), ay=Math.round(cy-3.5*u); c.fillStyle=stroke?c.strokeStyle:c.fillStyle;
        SH[q[0]].forEach(function(row,ry){ for(var rx=0;rx<7;rx++) if(row[rx]==='#') c.fillRect(ax+rx*u-g,ay+ry*u-g,u+2*g,u+2*g); }); }
      else (stroke?S0:F0).call(c,q[0],x0,y);
      x0+=q[1]; });
    c.restore(); }
  P.fillText=function(t,x,y,mw){ if(typeof t==='string'&&RX.test(t)) return draw(this,t,x,y,false); return F0.apply(this,arguments); };
  P.strokeText=function(t,x,y,mw){ if(typeof t==='string'&&RX.test(t)) return draw(this,t,x,y,true); return S0.apply(this,arguments); };
  P.measureText=function(t){ var m=M0.apply(this,arguments); if(typeof t!=='string'||!RX.test(t)) return m; var w=parts(this,t).w, o={}; for(var k in m) o[k]=m[k]; o.width=w; return o; };
})();
/* the tower canvas has its own fillText/strokeText (a 700 px max width, set where cx is made): point them at the patched ones */
['fillText','strokeText'].forEach(function(m){ var f=CanvasRenderingContext2D.prototype[m]; cx[m]=function(t,x,y,mw){ return f.call(cx,t,x,y,mw||700); }; });
//@@ V31
/* v31: approved hero everyday frames 0144bbb4 (art/make_frames.py -> frames.js, window.SJMFRAMES) replace the old Lantern Peak
   frames: idle, a 4-step run (A B C B), jump, fall and land. The move poses still win (hurt > dash > glide > wall > flip). */
var FR={}; Object.keys(window.SJMFRAMES||{}).forEach(function(k){ FR[k]=artIm(window.SJMFRAMES[k]); });
function frameIm(nm,ghost){ var im=FR[nm]; if(!im||!ready(im)) return null; if(!ghost) return im;
  var key='f'+nm+ghost; if(POSE_T[key]) return POSE_T[key];
  var c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight; var g=c.getContext('2d'); g.drawImage(im,0,0); g.globalCompositeOperation='source-in'; g.fillStyle=ghost; g.fillRect(0,0,c.width,c.height); return POSE_T[key]=c; }
var heroPose31=heroPose;
heroPose=function(ghost){ var z=heroPose31(ghost); if(z) return z; var f=heroFrame(), nm;
  if(f==='run'||f==='idle'&&P.on&&Math.abs(P.vx)>40) nm=['runA','runB','runC','runB'][Math.floor((P.walk||0)*32/Math.PI)%4];
  else nm=f==='jump'?'jump':f==='fall'?'fall':f==='land'?'land':'idle';
  return frameIm(nm,ghost); };
//@@ V32
/* v32: approved patchwork cloth glider wing 35579846 (art/make_glider.py -> glider.js, window.SJMGLIDER).
   While gliding, the wing rides above the hero's head (mirrored with the hero) with two short dark cords down to the hands.
   Called from drawMan right before the glide pose is drawn, so the cords sit behind the arms. */
var GLW=window.SJMGLIDER?artIm(window.SJMGLIDER):null;
function cord32(x0,y0,x1,y1){ var n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))/2));
  for(var i=0;i<=n;i++){ var k=i/n; cx.fillRect(Math.round(x0+(x1-x0)*k)-1,Math.round(y0+(y1-y0)*k)-1,2,2); } }
function glideWing(pz,ph){ if(!P.glide||!GLW||!ready(GLW)||!AL||pz!==AL.pose.glide) return;
  var bob=RM()?0:Math.round(Math.sin(gt*5)), top=-ph-38+bob, L=-64;
  cx.fillStyle='#2A1B2E'; cord32(L+34,top+32,-25,-ph+40); cord32(L+98,top+21,29,-ph+38);
  cx.drawImage(GLW,L,top); }
var drawMan32=drawMan;                                // a wall-kick spin keeps turning in the air; while gliding the hero hangs upright under the wing
drawMan=function(x,y,ghost){ if(!P.glide) return drawMan32(x,y,ghost); var r=P.rot; P.rot=0; try{ drawMan32(x,y,ghost); } finally{ P.rot=r; } };
window.__G32={GLW:GLW, glideWing:glideWing};
//@@ V33
/* v33 (Kody 2026-11-27, "do all but 1" from the v32 checks):
   1 the round clock stops behind the question card and the New move! card (reading never costs climbing time)
   2 the Start a new game? box ignores CLICKS for its first second too, and its buttons look dim until they work
   3 after a miss, a sentence that the reason and the explanation share prints once
   4 a refused same-wall kick says so ("Land first")
   5 the New move! card's 5 s only count while the card can be used (not behind pause or the restart box)
   6 pop-up words next to a side wall are kept inside the tower (popStep in V16; they used to be cut off by the wall)
   This is the only loop() in the file: older versions' loops were removed from the source. */
var CARD_CLOCK=true, KICK_HINT_S=4, kickHintAt=-99;
/* 7 (overnight masher test) a HELD key never answers: key repeats of 1-9, Enter, Y and N are dropped, so holding the right answer
     can't also answer the next question unseen, and a held Y can't wipe the run when the restart box's lock ends.
   8 a brand-new question ignores number keys for its first 0.3 s (mashing Enter then a number used to answer it 40 ms after it appeared) */
var Q_LOCK=300, lastQ33=null, qAt33=0;
addEventListener('keydown',function(e){ if(e.target&&e.target.tagName==='INPUT') return; var k=(e.key||'').toLowerCase(), dig=/^[1-9]$/.test(k);
  if(e.repeat&&(dig||k==='enter'||k==='y'||k==='n')){ e.preventDefault(); e.stopImmediatePropagation(); return; }
  if(dig&&S.started&&!S.over&&S.way&&S.q&&!S.qDone&&now()-qAt33<Q_LOCK){ e.preventDefault(); e.stopImmediatePropagation(); } },true);
['click','pointerdown','mousedown','pointerup','mouseup','touchstart','touchend'].forEach(function(ev){
  addEventListener(ev,function(e){ var a=$('sz-ask'); if(a&&askLocked()&&a.contains(e.target)){ e.preventDefault(); e.stopImmediatePropagation(); } },true); });
/* the miss text is "reason<br>explanation"; drop any sentence of the reason that the explanation (or the reason itself) already says */
function sentences33(h){ return String(h||'').split(/(?<=[.!?])\s+(?![^<]*>)/).filter(function(x){ return x.trim(); }); }
function plain33(h){ var d=document.createElement('div'); d.innerHTML=h; return (d.textContent||'').replace(/\s+/g,' ').trim().toLowerCase(); }
function dedupe33(why,explain){ var seen={}, ex=sentences33(explain).filter(function(s){ var k=plain33(s); if(seen[k]) return false; seen[k]=1; return true; });
  var own={}, wy=sentences33(why).filter(function(s){ var k=plain33(s); if(k.length<8) return true; if(seen[k]||own[k]) return false; own[k]=1; return true; });
  return [wy.join(' '),ex.join(' ')]; }
var markAnswered33=markAnswered;
markAnswered=function(i,fresh){ var q=S.q, c=q&&q.choices[i]; if(!c||c.ok||!c.why||!q.explain) return markAnswered33(i,fresh);
  var why0=c.why, ex0=q.explain, d=dedupe33(why0,ex0); c.why=d[0]; q.explain=d[1];
  try{ markAnswered33(i,fresh); } finally { c.why=why0; q.explain=ex0; }
  if(!d[0]){ var fb=$('jm-fb'); fb.innerHTML=fb.innerHTML.replace('</span><br>','</span>'); } };
var doJump33=doJump;
doJump=function(vm){ var k0=S.kicks||0, vy0=P.vy, air=!P.on, atWall=P.x<PW/2+10||P.x>W-PW/2-10, had=!!P.kickSide;
  doJump33(vm);
  if(air&&had&&atWall&&S.mv.wall&&(S.kicks||0)===k0&&P.vy===vy0&&gt-kickHintAt>KICK_HINT_S){ kickHintAt=gt; pop(P.x,P.h+90,'LAND FIRST','or kick off the other wall','#FFC93C'); } };
function loop(){ var t=now(), raw=(t-lastF)/1000, dt=Math.min(0.033,raw), gd=dt; lastF=t;
  var ask=$('sz-ask'), asking=!!ask&&!ask.hidden&&S.started&&!S.over; if(asking){ if(!askAt) askAt=t; } else askAt=0;
  if(ask) ask.classList.toggle('jmr-wait',asking&&t-askAt<ASK_LOCK);
  if(S.q!==lastQ33){ lastQ33=S.q; qAt33=t; }
  var hold=paused||asking||STALE, card=CARD_CLOCK&&!!(S.way||S.offer);
  if(J.stop>0&&!hold){ J.stop-=dt; gd=dt*0.05; }
  if(S.started&&!S.over&&raw>0){ var lost=(hold||card)?raw:Math.max(0,raw-gd); if(lost>0){ S.endAt+=lost*1000; } }   /* the clock only counts time the game really played */
  if(hold&&S.offer&&offerAt) offerAt+=raw*1000;                                                                    /* the card's 5 s wait too */
  if(!hold){ update(gd); popStep(); juiceStep(dt); if(S.offer&&offerAt&&t-offerAt>OFFER_AUTO&&!S.over) pickOffer(0); }
  render(); if(paused) drawPause(); if(STALE) drawStale(); requestAnimationFrame(loop); }
window.__G34={tune:function(o){ if('again' in o) FOG_AGAIN=o.again; if('hitCalm' in o) FOG_HIT_CALM=o.hitCalm; if('mercy' in o) FOG_MERCY=o.mercy; if('per' in o) CALM_PER=o.per; if('max' in o) CALM_MAX=o.max; if('hurt' in o) HURT_SAFE=o.hurt; if('healAll' in o) HEAL_ALL=o.healAll; if('rockEvery' in o) ROCK_EVERY=o.rockEvery; }};
window.__G33={askLocked:askLocked, dedupe:dedupe33, CARD_CLOCK:CARD_CLOCK, Q_LOCK:Q_LOCK};
//@@ V35
/* v35 (Kody 2026-11-27 "test and clean up the code and the game"): the small bugs left on the v33 list
   1 the "open in another tab" message is a real overlay above the question card (it was drawn on the canvas, under the card)
   2 a run that comes back from a reload in the middle of climbing comes back paused, not running
   3 Enter or Space on a focused button of the restart box presses it (after its 1 s lock); the box opens with No focused
   4 pop-up words are cleared when the New move card opens, so none sits under its title
   5 (build.py) on spitzmath.com the test hooks are read-only; test copies, localhost and the QA checks keep them */
var STALE_EL=null;
function staleDom(){ if(!STALE||STALE_EL) return; var host=$('stage')||document.body;   /* the whole stage, above the question card (z 6) and under the restart box (z 40) */
  STALE_EL=document.createElement('div'); STALE_EL.id='jmr-stale'; STALE_EL.setAttribute('role','alert');
  STALE_EL.innerHTML='<b>This run is open in another tab</b><span>Keep playing there, or reload this page</span>'; host.appendChild(STALE_EL); }
setInterval(staleDom,300);
var resumePause35=false;
function resume35(){ if(!resumePause35&&S.started&&!S.over&&!S.way&&!S.offer){ resumePause35=true; setPause(true); } }
setTimeout(resume35,0);   /* runs once the saved run has loaded (the load is further down the file) */
new MutationObserver(function(){ var a=$('sz-ask'), n=$('sz-askno'); if(a&&!a.hidden&&n&&document.activeElement!==n&&document.activeElement!==$('sz-askyes')){ try{ n.focus({preventScroll:true}); }catch(e){} } })
  .observe(document.documentElement,{attributes:true,attributeFilter:['hidden'],subtree:true});
addEventListener('keydown',function(e){ var a=$('sz-ask'); if(!a||a.hidden||askLocked()||e.repeat) return; var el=document.activeElement;
  if((e.key==='Enter'||e.key===' ')&&el&&(el.id==='sz-askyes'||el.id==='sz-askno')){ e.preventDefault(); e.stopImmediatePropagation(); el.click(); } },true);
var showOffer35=showOffer; showOffer=function(){ if(S.offer&&$('jmr-offer').hidden) pops.length=0; return showOffer35(); };
window.__G35={staleEl:function(){ return STALE_EL; }, resume:resume35};
//@@ V36
/* v36 (Kody 2026-11-27 "fix those two small left overs")
   1 (build.py) "Press F for full screen" sits at the bottom of the right side panel, off the tower, so it never covers a ledge or a card
   2 a reload keeps the score to the point: the run is saved the moment the score changes (gem, landing, combo, heart), within a
     tenth of a second, instead of waiting for the once-a-second save. save() already skips a stale second tab. */
var sig36=null;   /* the first look only notes the score: a tab that has just loaded a run must not save (that would mark the other tab stale) */
function sig(){ return [S.bonus,S.top,S.pi,S.gems,S.hearts,S.combos,S.ways,Math.floor((S.climbT||0)*4)].join('|'); }   /* v37: plus 4 saves a second while climbing, so a reload rewinds the fog by 0.25 s at most */
setInterval(function(){ if(!S.started||S.over) return; var g=sig(); if(sig36===null){ sig36=g; return; } if(g!==sig36){ sig36=g; save(); } },100);
window.__G36={sig:sig};
//@@ V37
/* v37 (balance check 2026-11-27, Kody "Fix all")
   1 STUCK HELP: no new height for 6 s while the keys are in use = a "RUN, THEN JUMP" hint and the fog slows to 40%; at 10 s every ground
     jump is a BOOST JUMP (a full running jump and a bit more) until you get higher. Hands-off idling gets none of it.
   2 2 right at a Waystone fills ALL hearts (was one), so right answers keep an average climber in the run. One heart at most per 12 s (was 8),
     the fog waits 8 s after a hit (was 5) and trails 300 px farther per missing heart (was 150).
   3 the wall goal counts real Wall Kicks only (plain bumps counted before) and is not offered before Wall Kick is learned.
   4 (build.py) height pays 2 points a metre (was 1), so climbing is a bigger share of the score.
   5 the restart box closes on any key that is not Y (after its lock), and after a restart the name box ignores typing for 1.5 s.
   6 (build.py) a short run that ends in the fog gets climbing advice, not "answer more".
   7 Waystone pace (below). */
var STUCK_HINT=6, STUCK_BOOST=10, STUCK_FOG=0.4, BOOST_K=1.12, stuckT=0, stuckTop=-1, stuckSaid=0, inputAt=-9, boostOn=false;
HEAL_ALL=true; HURT_SAFE=12; FOG_HIT_CALM=8; FOG_MERCY=300;   /* v37 mercy (was 8 s, 5 s, 150 px): with the pace rule the slower-climber bot with all answers right reaches 5:00 with 14-22 questions; all wrong is out at 2:43-4:00 */
var update37=update; update=function(dt){ if(!S.started||S.over) return update37(dt);
  var j0=S.jumps, b0=S.bounces, k0=S.kicks||0, on0=!!P.on; if(keys.l||keys.r||keys.j||jumpQ) inputAt=gt;
  update37(dt);
  if(S.bounces>b0&&(S.kicks||0)===k0) S.bounces=b0;   /* a bump is not a kick */
  if(S.way||S.offer||S.over) return;
  wayPace();
  if(S.top!==stuckTop){ stuckTop=S.top; stuckT=0; stuckSaid=0; boostOn=false; } else if(gt-inputAt<2) stuckT+=dt;
  if(STUCK_HINT>0&&stuckT>=STUCK_HINT&&stuckSaid<1){ stuckSaid=1; pop(P.x,P.h+200,'RUN, THEN JUMP','a running jump goes higher','#FFC93C',true); }
  if(STUCK_BOOST>0&&stuckT>=STUCK_BOOST&&stuckSaid<2){ stuckSaid=2; boostOn=true; pop(P.x,P.h+200,'BOOST JUMP!','your jumps go higher','#7CF0FF',true); }
  if(boostOn&&on0&&S.jumps>j0&&P.vy>0) P.vy=Math.max(P.vy,(JV+JK*VMAX)*BOOST_K); };
var fogSpeed37=fogSpeed; fogSpeed=function(){ return fogSpeed37()*(STUCK_HINT>0&&stuckT>=STUCK_HINT?STUCK_FOG:1); };
var pickGoal37=pickGoal; pickGoal=function(not){ return pickGoal37(S.mv&&S.mv.wall?not:not.concat(['bounce'])); };
addEventListener('keydown',function(e){ var a=$('sz-ask'); if(!a||a.hidden) return; var k=(e.key||'').toLowerCase();
  if(k==='y'&&!askLocked()&&!e.repeat){ try{ sessionStorage.setItem('jmr_wiped','1'); }catch(x){} return; }
  if(askLocked()||e.repeat||k==='y'||k==='n'||k==='escape'||k==='enter'||k===' '||k==='tab'||k==='shift'||k==='control'||k==='alt'||k==='meta'||k==='r') return;
  e.preventDefault(); e.stopImmediatePropagation(); $('sz-askno').click(); },true);
document.addEventListener('click',function(e){ if(e.target&&e.target.id==='sz-askyes'){ try{ sessionStorage.setItem('jmr_wiped','1'); }catch(x){} } },true);
(function(){ var w=false; try{ w=sessionStorage.getItem('jmr_wiped')==='1'; sessionStorage.removeItem('jmr_wiped'); }catch(x){} var n=$('jm-nameinput'); if(!w||!n) return; n.readOnly=true; setTimeout(function(){ n.readOnly=false; },1500); })();
/* 7 WAYSTONE PACE: a Waystone still comes every 30 ledges, but after WAY_PACE_S seconds of climbing since the last one the next Waystone
     moves down to the next full floor above you. A slower climber meets about as many Waystones (questions, moves, heart refills) as a fast one. */
var WAY_PACE_S=18, WAY_MIN_S=0, KICK_AIR=false;   /* WAY_MIN_S and KICK_AIR are balance switches for sims, both off: a minimum gap between Waystones cut a strong climber to 16-18 questions, and making a Wall Kick use up the air jumps did not slow Jump mashing */
var doJump37=doJump; doJump=function(vm){ var k0=S.kicks||0; doJump37(vm); if(KICK_AIR&&(S.kicks||0)>k0) P.airJ=airMax(); };
isWayFloor=function(i){ return i===S.nextWay||(S.wayAt?S.wayAt.indexOf(i)>=0:(i<S.nextWay&&i>=WAY_FIRST&&(i-WAY_FIRST)%WAY_EVERY===0)); };
nextWayAfter=function(i){ return i+WAY_EVERY; };
var closeWay37=closeWay; closeWay=function(){ var w=S.way, nw=S.nextWay; closeWay37(); if(w&&!S.way){ (S.wayAt=S.wayAt||[]).push(nw); S.nextWay=nw+WAY_EVERY; S.wayT=S.climbT||0; idleLeft=-1; save(); hud(); } };
function wayPace(){ if(S.rush||S.way||S.offer||!S.ways) return; var since=(S.climbT||0)-(S.wayT||0);
  if(since<WAY_MIN_S){ if(S.nextWay-(S.pi||0)<=9){ S.nextWay+=FLOOR_EVERY; idleLeft=-1; hud(); } return; }
  if(WAY_PACE_S<=0||since<WAY_PACE_S) return; var f=(Math.floor((S.pi||0)/FLOOR_EVERY)+1)*FLOOR_EVERY;
  if(f<S.nextWay){ S.nextWay=f; idleLeft=-1; pop(P.x,P.h+230,'WAYSTONE AHEAD','on the next floor','#7CF0FF',true); save(); hud(); } }
window.__G37={pace:function(s,m){ WAY_PACE_S=s; if(m!==undefined) WAY_MIN_S=m; }, kickAir:function(b){ KICK_AIR=!!b; }, stuck:function(){ return {t:stuckT,boost:boostOn,said:stuckSaid}; }, tune:function(o){ if('hint' in o) STUCK_HINT=o.hint; if('boost' in o) STUCK_BOOST=o.boost; if('fog' in o) STUCK_FOG=o.fog; if('k' in o) BOOST_K=o.k; if('healAll' in o) HEAL_ALL=o.healAll; }};
//@@ V38
/* v38 (Kody 2026-11-28 "fix the small polishes")
   1 a run that comes back from a reload says "Welcome back!" on the pause card (it said only "Paused")
   2 the "Not this time" card says when the next Waystone comes (above, in showOffer)
   3 a run under 30% right is not told "Get 70% right to make the board. You got 0%." (shared scorecode.js untouched): the game swaps the
     line for one about the next run. 30% and up keep the board line. */
var drawPause38=drawPause, back38=false;
drawPause=function(){ if(!back38) return drawPause38(); cx.save(); cx.fillStyle='rgba(8,9,20,.66)'; cx.fillRect(0,0,W,H); var y=H*0.62; panel(W/2-330,y-92,660,170); cx.textAlign='center'; cx.lineJoin='round';
  cx.font='400 70px '+DF; cx.lineWidth=10; cx.strokeStyle='#000'; cx.strokeText('Welcome back!',W/2,y-10); cx.fillStyle='#FFFFFF'; cx.fillText('Welcome back!',W/2,y-10);
  cx.font='800 30px Inter, sans-serif'; cx.lineWidth=7; cx.strokeText('Press any key to keep climbing',W/2,y+50); cx.fillStyle='#7CF0FF'; cx.fillText('Press any key to keep climbing',W/2,y+50); cx.restore(); };
var setPause38=setPause; setPause=function(on){ setPause38(on); if(!on) back38=false; };
var resume38=resume35; resume35=function(){ var was=resumePause35; resume38(); if(!was&&resumePause35&&paused) back38=true; };
setTimeout(function(){ if(resumePause35&&paused) back38=true; },0);
var LOW_BOARD=0.3;
new MutationObserver(function(){ var e=document.querySelector('#jm-end .spz-board'); if(!e||e.dataset.j38) return; var a=+S.answered||0, c=+S.correct||0;
  if(/^🎯/.test(e.textContent)&&a>0&&c/a<LOW_BOARD){ e.dataset.j38='1'; e.textContent=c>0?'⭐ You got '+c+' right. Get 2 right at a Waystone to learn a new move!':'⭐ Every right answer pushes the fog back. Try for 2 right at a Waystone next time!'; } })
  .observe(document.documentElement,{childList:true,subtree:true,characterData:true});
window.__G38={back:function(){ return back38; }};

//@@ V39
/* ================= v39 (Kody 2026-11-29 "All", final art pass before launch) =================
   1 Waystone card in the Burger Blaster card look (gold frame, tilt, coin numbers, dashed answer slots, "Space or Enter" footer),
     sitting high in the tower with the camera dropped so the climber and the Waystone stay in view below it
   2 rocks recoloured from tan (they read as cookies) to grey stone   3 skies: band seams blended, Ice Peaks aurora redrawn in code,
     drifting clouds / twinkling stars per zone   4 summit lantern: soft round glow, outlined SUMMIT tag, a banner when you reach it
   5 end screen on the title painting, gold card, bright Play again   6 zone banners on a plate, title above the small line
   7 moving-ledge arrows outside the ledge ends   9 right panel shows the zone, moves panel lists moves still to learn
   10 Waystone rune = an up arrow (was a crosshair); Waystones and gems drawn in front of the ledges   11 no first-jump arrow on top
   of the idle sign   12 fog = a soft rising mist, light in the dark zones   13 side panel text 24 px and up (12 px at 960x540)
   All presentation: no rule, score or save changes. */
(function(){ var css=[
 '#jm-q{ top:26px !important; padding:24px 36px 24px !important; background:#221A4E !important; border:6px solid #FFC23D !important; border-radius:6px !important;',
 '  box-shadow:0 0 0 5px #0B0F1C, 16px 16px 0 5px rgba(0,0,0,.5) !important; transform:rotate(-1deg) !important; gap:12px !important; }',
 '#jm-q .jm-qhead{ min-height:62px; }',
 '#jm-q .jmr-wt{ font:700 52px/1 var(--display) !important; color:#FFC23D !important; -webkit-text-stroke:5px #0B0F1C; paint-order:stroke fill; text-shadow:4px 4px 0 #0B0F1C; letter-spacing:.02em; }',
 '#jm-q .jmr-wayn{ gap:12px !important; margin-left:6px; }',
 '#jm-q .jmr-wayn i{ width:46px !important; height:46px !important; border-radius:50% !important; background:none !important; box-shadow:none !important; border:4px dashed #A9C2EE; box-sizing:border-box; display:grid; place-items:center; font:900 26px/1 Inter, sans-serif; font-style:normal; color:#fff; }',
 '#jm-q .jmr-wayn i.now{ border:4px dashed #FFC23D; }',
 '#jm-q .jmr-wayn i.ok{ border:4px solid #0B0F1C; background:#2FBF71 !important; } #jm-q .jmr-wayn i.ok::after{ content:"\\2713"; }',
 '#jm-q .jmr-wayn i.no{ border:4px solid #0B0F1C; background:#FF5F73 !important; } #jm-q .jmr-wayn i.no::after{ content:"\\2715"; }',
 '#jm-q .jm-tag{ color:#C9B8FF !important; font-size:26px !important; }',
 '#jm-q .jm-prompt{ color:#FFFFFF !important; text-shadow:4px 4px 0 #0B0F1C !important; }',
 '#jm-q .jm-ch{ background:#2E2466 !important; border:5px solid #FFC23D !important; box-shadow:6px 6px 0 #0B0F1C !important; border-radius:4px !important; color:#FFFFFF; position:relative; }',
 '#jm-q .jm-ch:not(:disabled):hover{ background:#3A2F80 !important; }',
 '#jm-q .jm-ch .k{ width:56px !important; height:56px !important; border-radius:50% !important; background:#FFC53D !important; color:#2B1B14 !important; border:4px solid #0B0F1C; box-sizing:border-box; box-shadow:none !important; font:400 32px/1 var(--display) !important; }',
 '#jm-q .jm-ch.right{ background:#1D5A40 !important; border-color:#5BE39A !important; } #jm-q .jm-ch.right::after{ content:"\\2713"; position:absolute; right:18px; font:900 34px/1 Inter, sans-serif; color:#5BE39A; }',
 '#jm-q .jm-ch.wrong{ background:#5A1D32 !important; border-color:#FF7A8C !important; } #jm-q .jm-ch.wrong::after{ content:"\\2715"; position:absolute; right:18px; font:900 34px/1 Inter, sans-serif; color:#FF7A8C; }',
 '#jm-q .jm-ch:disabled:not(.right):not(.wrong){ opacity:.45; border-color:#8A7A4A !important; }',
 '#jm-q .jm-fb{ color:#E4DBFF !important; } #jm-q .jm-fb b{ color:#FFFFFF; }',
 '#jm-q .jm-next{ align-self:flex-end !important; background:none !important; box-shadow:none !important; padding:0 4px !important; margin-top:-6px; color:#FFE6A3 !important; font:800 28px/1 Inter, sans-serif !important; }',
 '#jm-q .jm-next:disabled{ visibility:hidden; }',
 '.jmr-pick{ background:#221A4E !important; border:6px solid #FFC23D !important; border-radius:6px !important; box-shadow:0 0 0 5px #0B0F1C, 16px 16px 0 5px rgba(0,0,0,.5) !important; transform:rotate(-1deg); }',
 '.jmr-offer.miss .jmr-pick{ border-color:#A9C2EE !important; }',
 /* 5 end screen */
 '#jm-end{ background-size:cover !important; background-position:center !important; }',
 '#jm-end .jm-box{ background:#16264A; border:6px solid #FFC23D; box-shadow:0 0 0 6px #0B0F1C, inset 0 0 0 4px #0B0F1C, inset 0 0 0 8px #C98A1E, 10px 12px 0 6px rgba(8,10,30,.55); padding:26px 44px 30px !important; }',
 '#jm-end .jm-again{ background:#FFC23D !important; color:#2B1B14 !important; border:5px solid #0B0F1C !important; box-shadow:0 7px 0 #0B0F1C !important; padding:0 56px !important; font-size:34px !important; }',
 '#jm-end .jm-again:hover,#jm-end .jm-again:focus-visible{ background:#FFD76A !important; }',
 '#jm-end .jm-credit{ color:#FFFFFF !important; opacity:1 !important; text-shadow:0 2px 0 #0B0F1C, 0 0 6px #0B0F1C; }',
 /* 13 title keycap legend: 22 px and up on the 1920 stage (11 px at 960x540) */
 '#jm-start .sz-ctl, #jm-start .sz-ctl kbd, #jm-start .sz-ctl span{ font-size:max(22px,1em) !important; }'
].join('\n'); var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
 function endBg(){ var a=document.getElementById('jm-start'), e=document.getElementById('jm-end'); if(!a||!e) return; var bi=getComputedStyle(a).backgroundImage, m=/url\([^)]*\)/.exec(bi); if(!m) return;
   e.style.backgroundImage='linear-gradient(rgba(8,10,34,.62),rgba(8,10,34,.62)), '+m[0]; }
 endBg(); setTimeout(endBg,500);
 var nx=document.getElementById('jm-next'); if(nx) nx.textContent='Space or Enter ›';
 addEventListener('keydown',function(e){ if(e.key===' '&&!e.repeat&&S.way&&S.qDone&&nx&&!nx.disabled&&!S.offer){ e.preventDefault(); newQ(); } }); })();

/* 1 camera: during a Waystone card the climber sits low in the tower, below the card */
var WAY_CAM=200;
function wayCamT(){ return S.way?WAY_CAM:0; }

/* 2 rocks: grey stone */
var ROCK39=null;
function rock39(im){ if(ROCK39) return ROCK39; var c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight; var g=c.getContext('2d'); g.drawImage(im,0,0);
  var d=g.getImageData(0,0,c.width,c.height), a=d.data; for(var i=0;i<a.length;i+=4){ if(!a[i+3]) continue; var l=0.3*a[i]+0.59*a[i+1]+0.11*a[i+2];
    if(l<45){ a[i]=22; a[i+1]=20; a[i+2]=34; continue; } var v=Math.min(255,Math.round(30+l*0.92)); a[i]=Math.round(v*0.86); a[i+1]=Math.round(v*0.88); a[i+2]=Math.min(255,Math.round(v*0.98)+6); }
  g.putImageData(d,0,0); return ROCK39=c; }
drawRocks=function(){ var im=AL&&AL.rocks[1]; if(!im||!ready(im)) return drawRocks0(); if(!rocks.length) return; var rk=rock39(im);
  rocks.forEach(function(r){ if(r.warn>0){ var a=0.55+0.45*(1-r.warn/ROCK_WARN); cx.globalAlpha=a; cx.fillStyle='#1B1328'; cx.fillRect(r.x-22,150,44,52); cx.fillStyle='#FFB020'; cx.fillRect(r.x-18,154,36,44);
      cx.fillStyle='#1B1328'; cx.fillRect(r.x-4,160,8,22); cx.fillRect(r.x-4,186,8,8); cx.globalAlpha=1; return; }
    var w=rk.width, h=rk.height; cx.save(); cx.translate(Math.round(r.x),Math.round(sy(r.h)-h/2)); cx.rotate(RM()?0:-r.h*0.004); cx.imageSmoothingEnabled=false; cx.drawImage(rk,-Math.round(w/2),-Math.round(h/2)); cx.restore(); }); };

/* 3 skies: blend the hard band seams (only pixels of each row's main sky colour mix, so mountains, cliffs and clouds stay crisp),
   take out the Ice Peaks aurora squiggle, then add a code aurora and drifting clouds / twinkling stars */
var SKY39=[];
function sky39(i){ if(SKY39[i]!==undefined) return SKY39[i]; var im=SKYIM[i]; if(!im||!ready(im)) return null;
  var w=im.naturalWidth, h=im.naturalHeight, c=document.createElement('canvas'); c.width=w; c.height=h; var g=c.getContext('2d'); g.drawImage(im,0,0);
  var d=g.getImageData(0,0,w,h), a=d.data, x, y, k, mode=new Int32Array(h), band=new Uint8Array(w*h), cnt={};
  for(y=0;y<h;y++){ cnt={}; var best=-1, bn=0; for(x=0;x<w;x++){ k=(y*w+x)*4; var key=(a[k]<<16)|(a[k+1]<<8)|a[k+2]; cnt[key]=(cnt[key]||0)+1; if(cnt[key]>bn){ bn=cnt[key]; best=key; } } mode[y]=bn>=w*0.45?best:-1; }
  if(i===2){ for(y=0;y<Math.round(h*0.3);y++) for(x=0;x<Math.round(w*0.35);x++){ k=(y*w+x)*4; var gr=a[k+1]-Math.max(a[k],a[k+2]*0.85); if(gr>18&&mode[y]>=0){ a[k]=mode[y]>>16; a[k+1]=(mode[y]>>8)&255; a[k+2]=mode[y]&255; } } }
  for(y=0;y<h;y++){ if(mode[y]<0) continue; for(x=0;x<w;x++){ k=(y*w+x)*4; if(((a[k]<<16)|(a[k+1]<<8)|a[k+2])===mode[y]) band[y*w+x]=1; } }
  var R=Math.round(h/36), o=new Uint8ClampedArray(a);
  var pr=new Float64Array(h+1), pg=new Float64Array(h+1), pb=new Float64Array(h+1), pn=new Int32Array(h+1);   /* per column running sums: one pass */
  for(x=0;x<w;x++){ for(y=0;y<h;y++){ k=(y*w+x)*4; var on=band[y*w+x]; pr[y+1]=pr[y]+(on?a[k]:0); pg[y+1]=pg[y]+(on?a[k+1]:0); pb[y+1]=pb[y]+(on?a[k+2]:0); pn[y+1]=pn[y]+(on?1:0); }
    for(y=0;y<h;y++){ if(!band[y*w+x]) continue; var lo=Math.max(0,y-R), hi=Math.min(h,y+R+1), n=pn[hi]-pn[lo]; k=(y*w+x)*4; o[k]=Math.round((pr[hi]-pr[lo])/n); o[k+1]=Math.round((pg[hi]-pg[lo])/n); o[k+2]=Math.round((pb[hi]-pb[lo])/n); } }
  d.data.set(o); g.putImageData(d,0,0); return SKY39[i]=c; }
/* the five blended skies are made one at a time while the title screen shows, so no zone change has to wait for one */
(function prep(i){ if(i>4) return; if(!skyHas(i)) return setTimeout(prep,300,i); sky39(i); setTimeout(prep,250,i+1); })(0);
skyPaint=function(i,m,a){ var im=sky39(i)||SKYIM[i]; if(a<=0.01||!skyHas(i)) return; var z=ZONES[i], n=ZONES[i+1], span=n?n.m-z.m:300,
    k=Math.min(1,Math.max(0,(m-z.m)/span)), iw=im.naturalWidth||im.width, ih=im.naturalHeight||im.height, dh=Math.round(W*ih/iw), y=Math.round(-(dh-H)*(1-k));
  cx.globalAlpha=a; cx.drawImage(im,0,y,W,dh); cx.globalAlpha=1; };
function zw39(m,j){ var z=ZONES[j], n=ZONES[j+1]; return Math.min(1,Math.max(0,(m-z.m+30)/30),n?Math.max(0,Math.min(1,(n.m-m)/30)):1); }
var CLOUD39=null;
function cloud39(){ return CLOUD39||(CLOUD39=pxc(24,10,4,function(g){ var M=['.......######...........','.....##oooooo##..####...','....#ooooooooooo#oooo#..','..##oooooooooooooooooo#.','.#oooooooooooooooooooooo#','#oooooooooooooooooooooo#.','#ssssssssssssssssssssss#.','.######################..','........................','........................'];
  M.forEach(function(r,yy){ for(var xx=0;xx<24;xx++){ var ch=r[xx]; if(ch==='.') continue; g.fillStyle=ch==='#'?'rgba(255,255,255,.0)':ch==='s'?'rgba(214,232,248,.95)':'rgba(255,255,255,.95)'; g.fillRect(xx,yy,1,1); } }); })); }
var drawBack39=drawBack;
drawBack=function(m){ Q39=[]; flushed39=false; drawBack39(m); if(!skyHas(zoneIx(m))) return; var t=gt, i, a;
  /* drifting clouds (grass), pink streaks (sunset) */
  a=Math.max(zw39(m,0),zw39(m,1)); if(a>0.02){ var cl=cloud39(); for(i=0;i<4;i++){ var sp=10+i*5, x=((i*331+t*sp)%(W+cl.width*2))-cl.width, y=Math.round(((i*233+cam*0.15)%(H+120))-60);
      cx.globalAlpha=a*(zw39(m,1)>zw39(m,0)?0.45:0.85); if(zw39(m,1)>zw39(m,0)){ cx.fillStyle='#FF9EC4'; cx.fillRect(Math.round(x/4)*4,y,120+i*30,8); cx.fillRect(Math.round(x/4)*4+40,y+8,80,4); } else cx.drawImage(cl,Math.round(x/4)*4,y); } cx.globalAlpha=1; }
  /* aurora curtain (ice) */
  a=zw39(m,2); if(a>0.02){ for(i=0;i<3;i++){ var base=60+i*70+Math.round(cam*0.05)%40, col=['#5BF0B8','#7CF0FF','#B08CFF'][i]; cx.globalAlpha=a*0.16; cx.fillStyle=col;
      for(var x2=0;x2<W;x2+=8){ var yy=base+Math.round(Math.sin(x2/90+t*0.6+i*2)*26+Math.sin(x2/37+t*0.9)*8); cx.fillRect(x2,yy,8,70+((x2/8+i)%3)*12); } } cx.globalAlpha=1; }
  /* twinkling stars (star tower, moon base) */
  a=Math.max(zw39(m,3),zw39(m,4)); if(a>0.02){ for(i=0;i<36;i++){ var sx=(i*263)%W, sy2=Math.round(((i*157)+cam*0.08)%H), tw=0.5+0.5*Math.sin(t*(1.5+i%5*0.4)+i); if(RM()) tw=0.7;
      cx.globalAlpha=a*tw; cx.fillStyle=i%7?'#FFFFFF':'#FFE59A'; var s=i%5?4:8; cx.fillRect(Math.round(sx/4)*4,Math.round(sy2/4)*4,s,s===8?4:4); if(s===8) cx.fillRect(Math.round(sx/4)*4+2,Math.round(sy2/4)*4-2,4,8); } cx.globalAlpha=1;
    if(!RM()){ var ph=(t%9)/9; if(ph<0.12){ var k2=ph/0.12, sx3=W*0.15+k2*W*0.5, sy3=120+k2*160; cx.globalAlpha=a*(1-k2); cx.fillStyle='#FFFFFF'; for(var q=0;q<6;q++) cx.fillRect(Math.round(sx3-q*14),Math.round(sy3-q*4.5),8-q,4); cx.globalAlpha=1; } } } };

/* 4 summit lantern: a soft round glow and an outlined tag (the flat see-through box read like a selection) */
function glow39(x,y,r,col,al){ for(var k=5;k>=1;k--){ cx.globalAlpha=al*(0.22+0.16*(5-k)/4); cx.fillStyle=col; cx.beginPath(); cx.arc(x,y,r*k/5,0,6.29); cx.fill(); } cx.globalAlpha=1; }
drawRush=function(){ if(!S.rush||S.over) return; var p=plats[S.rush.i]; if(!p) return; var img=lanternPx(), x=cxAt(p,gt), py=sy(p.h);
  if(py>40){ var pul=RM()?1:0.85+0.15*Math.sin(gt*3); glow39(x,py-img.height/2-6,120*pul,'#FFC23D',0.45);
    cx.imageSmoothingEnabled=false; cx.drawImage(img,Math.round(x-img.width/2),Math.round(py-img.height-6)); otext(cx,'SUMMIT',x,py-img.height-24,'400 38px '+DF,'#FFC23D','center',9); }
  else if(!banner){ var n=Math.max(0,S.rush.i-(S.pi||0)); panel(W/2-200,150,400,64); cx.textAlign='center'; cx.fillStyle='#FFC23D'; cx.font='400 36px '+DF; cx.fillText('SUMMIT ↑ '+n+' LEDGES',W/2,194); } };
var pop39=pop; pop=function(x,h,txt,lab,col,big){ if(txt==='SUMMIT!'){ banner={t0:now(),txt:'Summit!',sub:lab||'',kind:'summit'}; return; } return pop39(x,h,txt,lab,col,big); };

/* 6 zone banners on a plate: big title first, the small line under it */
function banner39(t){ if(!banner) return; var bk=(t-banner.t0)/2200; if(bk>=1){ banner=null; return; }
  var sub=banner.kind?banner.sub:'New zone · '+banner.sub; cx.font='400 76px '+WF; var tw=cx.measureText(banner.txt).width; cx.font='800 32px Inter, sans-serif'; var sw=cx.measureText(sub).width, bw=Math.max(tw,sw)+90;
  cx.globalAlpha=Math.min(1,bk*6,(1-bk)*4); cx.fillStyle='#0B0F1C'; cx.fillRect(Math.round(W/2-bw/2)-6,190,Math.round(bw)+12,160); cx.fillStyle=banner.kind==='summit'?'#5A3A10':'#221A4E'; cx.fillRect(Math.round(W/2-bw/2),196,Math.round(bw),148);
  cx.fillStyle='#FFC23D'; cx.fillRect(Math.round(W/2-bw/2),196,Math.round(bw),6); cx.fillRect(Math.round(W/2-bw/2),338,Math.round(bw),6);
  otext(cx,banner.txt,W/2,276,'400 76px '+WF,banner.kind==='summit'?'#FFC23D':'#FFFFFF','center',12); if(sub) otext(cx,sub,W/2,322,'800 32px Inter, sans-serif','#FFC93C','center',8); cx.globalAlpha=1; }
var towerHud39=towerHud; towerHud=function(t,live){ if(banner){ banner39(t); var keep=banner; if(keep){ banner={t0:t,txt:'',sub:'',kind:'x'}; towerHud39(t,live); banner=keep; return; } } towerHud39(t,live); };

/* 7 moving ledges: the arrows sit just outside each end and nudge the way the ledge is going */
var drawPlat39=drawPlat;
drawPlat=function(p,py,z){ var amp=p.amp; if(!amp||p.kind) return drawPlat39(p,py,z); var c0=p.cx; p.cx=cxAt(p,gt); if(window.__G44) __G44.plat[p.i]=p.cx; p.amp=0; try{ drawPlat39(p,py,z); } finally { p.amp=amp; p.cx=c0; } if(p.goneAt) return;   /* v44: draw the ledge where it really is (v39 drew moving ledges frozen at their centre) */
  var px=Math.round(cxAt(p,gt)-p.w/2), y=Math.round(py)+14, dir=Math.cos(gt*(p.spd||1)+(p.ph||0)), nl=dir<0?-4:0, nr=dir>0?4:0;
  arr39(px-10+nl,y,-1); arr39(px+p.w+10+nr,y,1); };
function arr39(x,y,d){ var M=[[0,0],[1,-1],[1,0],[1,1],[2,-2],[2,-1],[2,0],[2,1],[2,2]], cs=4;   /* a 3-column pixel triangle pointing d */
  M.forEach(function(q){ cx.fillStyle='#0B0F1C'; cx.fillRect(Math.round(x+d*(2-q[0])*cs)-2,y+q[1]*cs-2,cs+4,cs+4); });
  M.forEach(function(q){ cx.fillStyle='#FFF04D'; cx.fillRect(Math.round(x+d*(2-q[0])*cs),y+q[1]*cs,cs,cs); }); }

/* 10 Waystone rune: an up arrow (climb) in place of the crosshair; Waystones and gems are drawn in front of the ledges */
var RUNE39={};
function rune39(lit){ var key=lit?'lit':'done', im=lit?PR.stonelit:PR.stone; if(RUNE39[key]) return RUNE39[key]; if(!ready(im)) return null;
  var c=document.createElement('canvas'); c.width=im.width; c.height=im.height; var g=c.getContext('2d'); g.drawImage(im,0,0); var d=g.getImageData(0,0,c.width,c.height), a=d.data, w=c.width, x, y, k, cnt={}, best=0, bk=0;
  for(y=26;y<=68;y++) for(x=12;x<=52;x++){ k=(y*w+x)*4; var key2=(a[k]<<16)|(a[k+1]<<8)|a[k+2]; var gl=lit?(a[k+1]>150&&a[k+2]>150&&a[k]<170):false; if(a[k]+a[k+1]+a[k+2]<150||gl) continue; cnt[key2]=(cnt[key2]||0)+1; if(cnt[key2]>bk){ bk=cnt[key2]; best=key2; } }
  for(y=25;y<=69;y++) for(x=11;x<=53;x++){ k=(y*w+x)*4; if(!a[k+3]) continue; var glyph=a[k]+a[k+1]+a[k+2]<150||(lit&&a[k+2]>140&&a[k+1]>120&&a[k]<150);
    if(glyph){ a[k]=best>>16; a[k+1]=(best>>8)&255; a[k+2]=best&255; } }
  g.putImageData(d,0,0);
  var M=['...##...','..####..','.######.','###..###','##.##.##','...##...','...##...','...##...'], cs=4, ox=Math.round(w/2-16), oy=30;
  M.forEach(function(r,yy){ for(var xx=0;xx<8;xx++){ if(r[xx]!=='#') continue; g.fillStyle='#0B0F1C'; g.fillRect(ox+xx*cs-2,oy+yy*cs-2,cs+4,cs+4); } });
  M.forEach(function(r,yy){ for(var xx=0;xx<8;xx++){ if(r[xx]!=='#') continue; g.fillStyle=lit?'#7CF0FF':'#3A2E5C'; g.fillRect(ox+xx*cs,oy+yy*cs,cs,cs); if(lit&&yy<3){ g.fillStyle='#E8FDFF'; g.fillRect(ox+xx*cs,oy+yy*cs,cs,1); } } });
  return RUNE39[key]=c; }
var Q39=[], flushed39=false;
var drawWaystone39=drawWaystone;
drawWaystone=function(x,py,done,active){ Q39.push(function(){ var r=rune39(!done); if(!r) return drawWaystone39(x,py,done,active);
  cx.imageSmoothingEnabled=false; cx.drawImage(r,Math.round(x-r.width/2),Math.round(py-r.height+4));
  if(active){ var L='#1B1328', ns=waySlots(S.way), x0=x-ns*10; for(var k=0;k<ns;k++){ cx.fillStyle=L; cx.fillRect(x0+2+k*20,py-130,16,16); var rr=S.way?S.way.res[k]:undefined; cx.fillStyle=rr===1?'#FFC23D':rr===0?'#FF6B6B':'#3A3550'; cx.fillRect(x0+4+k*20,py-128,12,12); } } }); };
var drawGem39=drawGem; drawGem=function(gx,gy,gold){ Q39.push(function(){ G44.gemA=cx.globalAlpha; drawGem39(gx,gy,gold); }); };
var G44={gemA:1,plat:{}}; window.__G44=G44;   /* v44 test hooks: alpha a gem was drawn at, and where each moving ledge was drawn */
var drawMan39=drawMan; drawMan=function(x,y,ghost){ if(!flushed39){ flushed39=true; var q=Q39; Q39=[]; cx.save(); cx.globalAlpha=1; q.forEach(function(f){ f(); }); cx.restore(); } return drawMan39(x,y,ghost); };   /* v44: full strength even when the first drawMan is a faint speed-trail copy */

/* 11 the first-jump arrow stays off the idle sign */
var drawNudge39=drawNudge; drawNudge=function(){ if((S.idleT||0)>NUDGE_S&&(S.jumps||0)<3){ var j=S.jumps; S.jumps=3; drawNudge39(); S.jumps=j; return; } drawNudge39(); };

/* 12 fog: a soft rising mist (deep violet over light skies, pale mist over the dark zones) */
drawFog=function(){ if(!S.started||!fogOn()) return; var y=Math.min(Math.round(sy(S.fog)),H-40), dark=zoneIx(cam/20)>=3, calm=S.calm>0, edge=calm?'#7CF0FF':'#FF8FA3';
  var c1=dark?'200,186,240':'92,70,150', c2=dark?'150,130,210':'58,40,108', i, g=cx.createLinearGradient(0,y-110,0,y+140);
  g.addColorStop(0,'rgba('+c1+',0)'); g.addColorStop(0.35,'rgba('+c1+',.35)'); g.addColorStop(0.5,'rgba('+c1+',.82)'); g.addColorStop(1,'rgba('+c2+',.96)'); cx.fillStyle=g; cx.fillRect(0,y-110,W,H-y+160);
  cx.beginPath(); for(i=0;i<16;i++){ var px=((i*97+gt*(12+i%4*6))%(W+240))-120, rx=70+(i%4)*22, ry=22+(i%3)*8, py=y-4-Math.round(Math.sin(gt*1.3+i)*6)-(i%3)*6; cx.moveTo(px+rx,py); cx.ellipse(Math.round(px),py,rx,ry,0,0,6.29); }
  cx.globalAlpha=dark?0.5:0.45; cx.fillStyle='rgb('+c1+')'; cx.fill();
  cx.globalAlpha=1; cx.fillStyle=edge; cx.globalAlpha=0.85; cx.fillRect(0,y-3,W,4); cx.globalAlpha=1; drawWisps(y-20);
  var near=P.h-S.fog; if(!S.over&&!S.way&&!S.offer){
    if(near<240){ cx.fillStyle='rgba(255,143,163,.10)'; cx.fillRect(0,0,W,H); }
    if(near<340&&!calm){ var bob=RM()?0:Math.round(Math.sin(gt*4)*4); panel(W/2-210,y-150+bob,420,62); cx.textAlign='center'; cx.fillStyle='#FF8FA3'; cx.font='400 36px '+DF; cx.fillText('FOG CLOSE! CLIMB ↑',W/2,y-108+bob); } } };
popStep=function(){ var t=now(); if(!popQ.length||S.way||S.offer||t<popNext) return; var o=popQ.shift(); cx.font='400 '+(o.big?84:54)+'px '+DF; var hw=Math.ceil(cx.measureText(o.txt).width/2)+24;
  pops.push({x:Math.max(hw,Math.min(W-hw,P.x)),h:P.h+Math.max(120,Math.min(200,o.dh)),t0:t,txt:o.txt,lab:o.lab,col:o.col,big:o.big}); popNext=t+(o.big?1300:850); };
/* a tab that has just loaded a saved run does not save until the player touches a key or the mouse, or the run itself changes (the base timer saved
   once a second, which could mark the other, still-playing tab stale just because this one was opened) */
var fresh39=false, sigLoad39=null, save39=save; setTimeout(function(){ fresh39=!!(S&&S.started&&!S.over); if(fresh39) sigLoad39=sig(); },0);   /* S is loaded further down the page */
save=function(){ if(fresh39&&S&&S.started&&!S.over){ if(sig()===sigLoad39) return; fresh39=false; } return save39.apply(this,arguments); };
['keydown','pointerdown','touchstart'].forEach(function(ev){ addEventListener(ev,function(e){ if(e.isTrusted!==false) fresh39=false; },true); });
window.__G39={fresh:function(){ return fresh39; }, rock:function(){ return AL&&ready(AL.rocks[1])?rock39(AL.rocks[1]):null; }, sky:function(i){ return sky39(i); }, rune:rune39, wayCam:function(){ return WAY_CAM; }};
//@@ V40
/* ================= v40 (Kody 2026-11-29 "fix finding 1 and any other fixes we need for sound"): sound and music pass =================
   Built in AFTER the Pixel Arcade sound block, so these replace its picks. Measured with tools/ears (downloads/jump_man/ears_v39).
   1 the song "Sky Climb" stays the same notes, but Chromebook speakers barely play below 250 Hz (94% of the old mix sat there):
     bass up an octave with a soft square edge, kick lighter, arpeggio and lead about twice as loud. It also drops back while paused.
   3 one sound per Waystone result: the move pick plays a short "learned" zip (only when won), not the round jingle again
   4 the checkpoint chime waits a moment and is skipped when a Waystone opens on the same floor; it is softer (lowpass, quieter)
   5 fog hit louder; the fog rising, the Rockfall warning and a rock to the head each get their own sound
   6 right answer = its own soft rising triangle chime; wrong = a soft low two-note dip, never louder than the right one */
(function(){
  var pa=window.__pa||function(){ return false; }, T=function(){ return (typeof performance!=='undefined'?performance.now():Date.now()); };
  SONG.step=function(ctx,g,i,t,sd){ var bar=Math.floor(i/16), c=JM_CH[bar%4], k=i%16, du=paused?0.45:1;
    if(k%4===0||k===10){ var bf=c[0]*2*(k===8?1.5:1);
      mNote(ctx,g.out,'triangle',bf,t,sd*1.8,0.30*du,1800,null); mNote(ctx,g.out,'square',bf,t,sd*1.4,0.035*du,1400,null); }   // bass, an octave up
    if(k%8===0) mKick(ctx,g.out,t,0.22*du,170,70);
    if(k%8===4) mHit(ctx,g,g.act,t,0.07,0.16*du,2500);
    if(k%2===1) mHit(ctx,g,g.act,t,0.02,0.05*du,8000);
    mNote(ctx,g.act,'square',c[1][JM_ARP[k]],t,sd*0.8,0.12*du,2600,null);                                                  // arpeggio
    if(bar%8>=4) JM_LEAD.forEach(function(m){ if(m[0]===k) mNote(ctx,g.act,'square',m[1],t,m[2]*sd*0.95,0.15*du,3200,g.echo); });   // lead
  };
  var gold0=function(){ if(!pa('gem',0.05,1,3200)) tone(1046.5,1046.5,0,0.14,'triangle',0.08); }, way0=SND.way, gT=null, wayAt=-1e9;
  SND.gold=function(){ if(T()-wayAt<300) return; clearTimeout(gT); gT=setTimeout(function(){ gT=null; if(T()-wayAt<300) return; gold0(); },80); };
  SND.way=function(){ wayAt=T(); if(gT){ clearTimeout(gT); gT=null; } return way0.apply(this,arguments); };
  SND.learn=function(){ if(muted) return; tone(784,1568,0,0.14,'triangle',0.09); tone(1175,1175,0.1,0.16,'triangle',0.06); };
  SND.crash=function(){ if(!pa('hurt',0.042,1)) tone(300,120,0,0.3,'triangle',0.16); };                                    // fog hit (a heart lost)
  SND.fogRise=function(){ if(muted) return; tone(523.25,392,0,0.32,'triangle',0.1); tone(466.16,349.23,0.24,0.45,'triangle',0.09); };
  SND.rockWarn=function(){ if(muted) return; [[988,784],[880,698],[784,622]].forEach(function(f,i){ tone(f[0],f[1],i*0.12,0.13,'triangle',0.08); }); };
  SND.bonk=function(){ if(!(pa('hurt',0.032,1.3)&&pa('smash',0.04,0.92))) tone(420,160,0,0.2,'triangle',0.16); };
  SND.crack=function(){ if(!pa('smash',0.036,1.06)) tone(150,90,0,0.12,'triangle',0.08); };                                  // a ledge crumbling
  SND.correct=function(){ if(muted) return; tone(1046.5,1046.5,0,0.09,'triangle',0.085); tone(1318.5,1318.5,0.075,0.12,'triangle',0.08); tone(1568,1568,0.15,0.28,'triangle',0.072); };
  SND.miss=function(){ if(muted) return; tone(440,415,0,0.14,'triangle',0.065); tone(349.23,311,0.13,0.3,'triangle',0.065); };
  window.__G40={ step:SONG.step, snd:SND };
})();
//@@ V41
/* ================= v41 game feel pass (spitz-game-feel, 2026-11-29): presentation only, on top of the v27 juice =================
   The v27 layer already covers jumps, springs, gems, combos, Summit Rush, bonks, fog hits, crumbles and the Waystone reward.
   What was missing were the two moments students watch most closely, and both sit OUTSIDE the tower canvas, so they are CSS:
   1 the answer tile: a right answer pops (scale up with overshoot, soft green glow); a wrong one gets a gentle side nudge only
   2 the hearts in the left panel: a lost heart gives a short pink ring and a small shake; hearts filled back get a gold ring each
   Reduce motion: no pop, nudge or shake; the rings stay (they do not move anything). Nothing here reads or changes rules. */
(function(){ var css=document.createElement('style'); css.textContent=[
  '@keyframes jmfPop{0%{transform:scale(1)}45%{transform:scale(1.075)}70%{transform:scale(0.985)}100%{transform:scale(1)}}',
  '@keyframes jmfGlow{0%{box-shadow:6px 6px 0 #0B0F1C,0 0 0 0 rgba(91,227,154,.75)}100%{box-shadow:6px 6px 0 #0B0F1C,0 0 0 22px rgba(91,227,154,0)}}',
  '@keyframes jmfNudge{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}55%{transform:translateX(5px)}80%{transform:translateX(-2px)}}',
  '#jm-q .jm-ch.jmf-pop{ animation:jmfPop .26s ease-out, jmfGlow .5s ease-out; z-index:2; }',
  '#jm-q .jm-ch.jmf-nudge{ animation:jmfNudge .3s ease-out; }',
  '@keyframes jmfRing{0%{transform:translate(-50%,-50%) scale(.45);opacity:.95}100%{transform:translate(-50%,-50%) scale(1.5);opacity:0}}',
  '@keyframes jmfShake{0%,100%{transform:translate(-50%,-50%)}30%{transform:translate(calc(-50% - 4px),-50%)}65%{transform:translate(calc(-50% + 3px),-50%)}}',
  '.jmf-ring{ position:fixed; pointer-events:none; border-radius:50%; border:4px solid; box-sizing:border-box; animation:jmfRing .55s ease-out forwards; z-index:30; }',
  '.jmf-ring.lost{ border-color:#FF8FB8; } .jmf-ring.gain{ border-color:#FFC23D; }',
  '.jmf-ring.lost.shake{ animation:jmfRing .55s ease-out forwards, jmfShake .25s ease-out; }',
  '@media (prefers-reduced-motion: reduce){ #jm-q .jm-ch.jmf-pop, #jm-q .jm-ch.jmf-nudge{ animation:none; } .jmf-ring.lost.shake{ animation:jmfRing .55s ease-out forwards; } }'
  ].join('\n'); document.head.appendChild(css); })();
var markAnswered40=markAnswered;
markAnswered=function(i,fresh){ var r=markAnswered40.apply(this,arguments);
  if(fresh&&S.q&&!RM()){ var b=$('jm-choices').querySelectorAll('.jm-ch')[i]; if(b){ var cl=S.q.choices[i]&&S.q.choices[i].ok?'jmf-pop':'jmf-nudge';
      b.classList.remove('jmf-pop','jmf-nudge'); void b.offsetWidth; b.classList.add(cl); setTimeout(function(){ b.classList.remove(cl); },600); } }
  return r; };
var heartsSeen41=null;
function heartRing41(k,kind){ var cv=document.getElementById('jmr-sl'); if(!cv) return; var R=cv.getBoundingClientRect(); if(!R.width) return;
  var s=R.width/352, d=document.createElement('div'); d.className='jmf-ring '+kind+(kind==='lost'&&!RM()?' shake':'');
  var sz=Math.round(96*s); d.style.width=d.style.height=sz+'px'; d.style.left=Math.round(R.left+(48+k*90+38)*s)+'px'; d.style.top=Math.round(R.top+(446+35)*s)+'px';
  document.body.appendChild(d); setTimeout(function(){ d.remove(); },650); }
setInterval(function(){ if(!S||!S.started||S.over){ heartsSeen41=null; return; } var h=S.hearts|0;
  if(heartsSeen41!==null&&h!==heartsSeen41&&!document.hidden){ if(h<heartsSeen41) for(var k=h;k<heartsSeen41;k++) heartRing41(k,'lost');
    else for(var k2=heartsSeen41;k2<h;k2++) (function(k3,n){ setTimeout(function(){ heartRing41(k3,'gain'); },n*90); })(k2,k2-heartsSeen41); }
  heartsSeen41=h; },80);
window.__G41={ ring:heartRing41 };
//@@ V42
/* ================= v42 (Kody 2026-11-29 "all of those should be fixed": balance check of v41, reviews/balance_super_jump_man_v41_2026-11-29) =================
   1 WAYSTONE PACE: a Waystone is never sooner than 20 s of climbing after the last one (it moves up a floor). A skilled climber got 38-50
     questions a run; bots now: skilled all right 20-22, slower all right 16-18 (was 16-20).
   2 a reload in mid-fall keeps the fall: the save notes how low you have fallen below your last ledge (and saves as the page closes);
     on reload you stand on the highest ledge at or below that height, not back on the ledge you jumped from.
   3 standing still: the 6 s idle sign says "MOVE! ROCKS ARE FALLING" in a Rockfall stretch (it only spoke of the fog before).
   4 restart box (Shift+R): the Y key does nothing; "Yes" needs a second tap within 3 s ("Tap again to start over"). This game only:
     the shared kit is untouched.
   5 when the Wall Kick goal appears, a pop says how to do one.
   6 the stuck slowdown (fog at 40%) lasts 8 s per stuck spot and only while you are pressing keys; its hint says so on screen. */
WAY_MIN_S=20;
/* 2 */
var save42=save;
save=function(){ try{ if(S&&S.started&&!S.over&&P&&!P.on&&!S.way&&!S.offer){ var lp=plats[S.pi||0]; S.fallH=(lp&&P.h<lp.h-40)?Math.round(P.h):null; } else if(S) S.fallH=null; }catch(e){}
  return save42.apply(this,arguments); };
addEventListener('pagehide',function(){ try{ if(S&&S.started&&!S.over&&!STALE&&localStorage.getItem(KEY)!==null) save(); }catch(e){} });   /* only a run that is still saved: a wipe or a new game stays wiped */
var resetTower42=resetTower;
resetTower=function(){ resetTower42.apply(this,arguments);
  if(S&&S.started&&!S.over&&S.fallH!=null){ var i=S.pi||0, fh=S.fallH; S.fallH=null;
    if(plats[i]&&fh<plats[i].h){ while(i>0&&plats[i].h>fh+1) i--; var p=plats[i]; S.pi=i; P.on=p; P.h=p.h; P.x=p.floor?W/2:cxAt(p,gt); P.lastI=i; P.vx=0; P.vy=0; cam=P.h; } } };
/* 3 (the idle sign after 6 s already existed; on the shared test machine it showed late) now names the rocks in a Rockfall stretch: see drawNudge */
/* 4 */
(function(){ var y=$('sz-askyes'), armed=0, T=null; if(!y) return; var label=y.textContent.replace(/\s*\(Y\)\s*$/,''); y.textContent=label;
  function disarm(){ armed=0; clearTimeout(T); y.textContent=label; y.classList.remove('arm42'); }
  addEventListener('keydown',function(e){ var a=$('sz-ask'); if(!a||a.hidden) return; if((e.key||'').toLowerCase()==='y'){ e.preventDefault(); e.stopImmediatePropagation(); } },true);
  addEventListener('click',function(e){ if(!e.target||e.target.id!=='sz-askyes') return; if(armed) { disarm(); return; }
    e.preventDefault(); e.stopImmediatePropagation(); armed=1; y.textContent='Tap again to start over'; y.classList.add('arm42'); clearTimeout(T); T=setTimeout(disarm,3000); },true);
  new MutationObserver(function(){ var a=$('sz-ask'); if(a&&a.hidden&&armed) disarm(); }).observe($('sz-ask'),{attributes:true,attributeFilter:['hidden']});
  window.__G42ask=function(){ return {armed:armed,label:y.textContent}; }; })();
/* 5 */
var makeGoal42=makeGoal;
makeGoal=function(k){ var g=makeGoal42.apply(this,arguments); if(k==='bounce'&&S&&S.started&&!S.over&&P) setTimeout(function(){ if(!S.over) pop(P.x,P.h+260,'WALL KICK GOAL','jump just as you hit a side wall','#7CF0FF',true); },400); return g; };
/* 6 */
var STUCK_FOG_S=8;
fogSpeed=function(){ var slow=STUCK_HINT>0&&stuckT>=STUCK_HINT&&stuckT<STUCK_HINT+STUCK_FOG_S&&gt-inputAt<2; return fogSpeed37()*(slow?STUCK_FOG:1); };
var pop42=pop; pop=function(x,h,t,s){ if(t==='RUN, THEN JUMP') s='fog slowed for 8 s'; return pop42.apply(this,[x,h,t,s].concat([].slice.call(arguments,4))); };
window.__G42={ fallH:function(){ return S.fallH; } };
//@@ V43
/* ================= v43 (Kody 2026-11-29 "make the stings"): three chiptune stings built from the song "Sky Climb" =================
   Same instruments as the song (square lead + triangle, triangle bass an octave down), C major, the lead motif G-E-G-A-G.
   Unison and octaves only, every note in the key. They replace three stock Pixel Arcade sounds, so the big moments quote the game's
   own tune: a won Waystone (short, 1.0 s), the end-of-run win (2.3 s), and the fog ending (1.9 s, gentle, lands on C major).
   Goals keep the pack's "extra life" sound, so a goal and a Waystone no longer sound the same. */
(function(){
  var G5=783.99,E5=659.25,A5=880,C6=1046.5,D6=1174.66,E6=1318.51,G6=1567.98,D5=587.33,C5=523.25,B5=987.77;
  function lead(f,t,d,v){ tone(f,f,t,d,'square',0.045*v); tone(f,f,t,d,'triangle',0.1*v); }
  function bass(f,t,d,v){ tone(f,f,t,d,'triangle',0.16*v); }
  function play(notes,bs,v){ if(muted) return; notes.forEach(function(n){ lead(n[0],n[1],n[2],v); }); (bs||[]).forEach(function(n){ bass(n[0],n[1],n[2],v); }); }
  /* Waystone won: the motif, quick, up to C */
  SND.wayWon=function(){ var u=0.075; play([[G5,0,u*1.4],[E5,u,u*1.4],[G5,u*2,u*1.4],[A5,u*3,u*1.4],[C6,u*4,0.55]],[[261.63,u*4,0.5]],0.41); };
  /* win: the motif at song speed, a climb to G6, then home on C6 over a C bass octave */
  SND.win=function(){ var u=0.1; play([[G5,0,u*2.6],[E5,u*3,u*0.9],[G5,u*4,u*1.8],[A5,u*6,u*1.8],[G5,u*8,u*1.8],[C6,u*10,u*0.9],[E6,u*11,u*0.9],[G6,u*12,u*1.8],[E6,u*14,u*0.9],[C6,u*15,0.85]],
      [[130.81,0,u*2.6],[110,u*4,u*3.6],[87.31,u*8,u*1.8],[98,u*10,u*4.6],[130.81,u*15,0.85],[261.63,u*15,0.85]],1.08); };
  /* fog ending: the motif slowed, stepping down G-E-D-C over A-F-G-C: a soft "next time", not a buzzer */
  SND.over=function(){ var u=0.16; play([[G5,0,u*0.9],[E5,u,u*0.9],[G5,u*2,u*0.9],[A5,u*3,u*1.8],[G5,u*5,u*0.9],[E5,u*6,u*0.9],[D5,u*7,u*0.9],[C5,u*8,0.6]],
      [[220,u*3,u*1.8],[174.61,u*5,u*1.8],[196,u*7,u*0.9],[130.81,u*8,0.6]],0.57); };
  window.__G43={ wayWon:SND.wayWon, win:SND.win, over:SND.over };
})();
//@@ V45
/* ================= v45 (Kody 2026-11-29: "wall jumping is just kinda insane... hug a wall and wall jump into double/triple... no real danger"):
   late-game danger for wall chains, the crazy moves stay.
   1 THORN WALLS from Ice Peaks (250 m) up: red thorn stretches on one side wall at a time, closer together in each higher zone.
     You can't kick off thorns, and touching them in the air knocks you away and costs a heart (same rules as a rock: one heart at most
     per 12 s, never the last heart). A banner names them the first time.
   2 in a Rockfall stretch, a climber who hugs a wall gets more rocks dropped right at them.
   3 fog runs 15% faster in Star Tower and 30% faster in Moon Base. */
var TH_FROM=5000, TH_LEN=380, thornT=0, thornSaid=false, TH_FOG=[1,1,1,1.15,1.3];
function thPeriod(h){ var z=zoneIx(h/20); return z>=4?620:z>=3?820:1080; }
function thornSide(h){ if(h<TH_FROM) return 0; var p=thPeriod(h), d=h-TH_FROM, k=Math.floor(d/p); if(d-k*p<p-TH_LEN) return 0; return k%2?-1:1; }   /* 1 = left wall, -1 = right */
function thornBody(){ var a=thornSide(P.h+8), b=thornSide(P.h+PH-8); return a||b; }
function nearSide(){ return P.x<PW/2+12?1:P.x>W-PW/2-12?-1:0; }
function thornHit(side){ thornT=0.7; P.vx=side*400; P.vy=Math.min(P.vy,-280); P.wallT=-9; endCombo(); CB.on=false; shk=RM()?0:8; SND.bonk(); fxAdd('bonk',P.x,P.h);
  if(S.hearts>1&&!hurtSafe()){ S.hearts--; hurtAt=S.climbT||0; pop(P.x,P.h+160,'THORNS!',S.hearts+(S.hearts===1?' heart left':' hearts left'),'#FF4D6D',true); hud(); save(); } else pop(P.x,P.h+160,'THORNS!','',"#FF4D6D"); }
var doJump45=doJump; doJump=function(vm){ var side=nearSide(), th=!P.on&&side&&thornBody()===side, had=S.mv.wall;
  if(th){ S.mv.wall=0; P.wallT=-9; } try{ doJump45(vm); } finally { if(th) S.mv.wall=had; } };
var rockStep45=rockStep; rockStep=function(dt){ var n0=rocks.length; rockStep45(dt); if(S.over) return;
  if(rocks.length>n0){ var r=rocks[rocks.length-1]; if(r.warn>0&&(P.x<150||P.x>W-150)&&Math.random()<0.6) r.x=Math.max(60,Math.min(W-60,P.x)); }
  thornT-=dt; var side=nearSide();
  if(!P.on&&side&&thornT<=0&&thornBody()===side) thornHit(side);
  if(!thornSaid&&(thornSide(cam+700)||thornSide(cam+350)||thornSide(cam))){ thornSaid=true; banner={t0:now(),txt:'Thorn Walls!',sub:"you can't kick off red walls",kind:'rock'}; SND.rockWarn(); } };
var fogSpeed45=fogSpeed; fogSpeed=function(){ return fogSpeed45()*TH_FOG[zoneIx((S.top||0)/20)]; };
var th45=false, drawWalls45=drawWalls; drawWalls=function(){ drawWalls45(); th45=true; };
var drawMan45=drawMan; drawMan=function(x,y,ghost){ if(th45){ th45=false; cx.save(); cx.globalAlpha=1; drawThorns(); cx.restore(); } return drawMan45(x,y,ghost); };   /* thorns go over the backdrop and ledges, under the climber */
function drawThorns(){ var tw=18, k=RM()?0:Math.sin(gt*5)*1.5;
  for(var y=-12;y<H+12;y+=2){ var h=cam+640-y, s=thornSide(h); if(!s) continue; var x0=s>0?0:W-tw-3;
    cx.fillStyle='#5A1022'; cx.fillRect(x0,y,tw+3,2); cx.globalAlpha=0.14; cx.fillStyle='#FF4D6D'; cx.fillRect(s>0?tw+3:W-tw-3-34,y,34,2); cx.globalAlpha=1; }
  var y0=Math.floor((cam+640)/16)*16;     /* one thorn every 16 px of height, pointing into the tower */
  for(var hh=y0-H-32;hh<=y0+32;hh+=16){ var s2=thornSide(hh+8); if(!s2) continue; var ys=Math.round(sy(hh+16)), bx=s2>0?tw+3:W-tw-3;
    for(var r=0;r<8;r++){ var len=Math.round((r<4?r+1:8-r)*6+k); cx.fillStyle='#1B1328'; cx.fillRect(s2>0?bx:bx-len-2,ys+r*2-1,len+2,4); }
    for(r=0;r<8;r++){ var l2=Math.round((r<4?r+1:8-r)*6+k)-2; if(l2<=0) continue; cx.fillStyle=r<3?'#FF8FA3':'#FF3B5C'; cx.fillRect(s2>0?bx:bx-l2,ys+r*2,l2,2); } } };
window.__G45={side:thornSide, from:TH_FROM, said:function(){ return thornSaid; }};
//@@ V46
/* ================= v46 thorn look pass (Kody 2026-11-30 "thorns make it so much better. should we update the look" -> yes to all 3):
   1 thorns fit each zone: icy spikes in Ice Peaks, purple crystal shards in Star Tower, yellow electric spikes in Moon Base;
     every thorn keeps a red edge so "red = don't kick" holds everywhere
   2 a red warning notch blinks (2 a second, steady with Reduce Motion) at the top of the wall before a thorn stretch scrolls in
   3 a hit throws thorn chips off the wall and flashes that stretch of wall red */
var TH46=[null,null,{a:'#F2FBFF',b:'#9FD0F5'},{a:'#D9A8FF',b:'#8A3FE0'},{a:'#FFF7A8',b:'#FFC21A'}], chips46=[], flash46=null;
function th46(h){ return TH46[Math.max(2,zoneIx(h/20))]; }
drawThorns=function(){ var tw=18, k=RM()?0:Math.sin(gt*5)*1.5, y, h, s;
  for(y=-12;y<H+12;y+=2){ h=cam+640-y; s=thornSide(h); if(!s) continue; var x0=s>0?0:W-tw-3;
    cx.fillStyle='#5A1022'; cx.fillRect(x0,y,tw+3,2); cx.globalAlpha=0.14; cx.fillStyle='#FF4D6D'; cx.fillRect(s>0?tw+3:W-tw-3-34,y,34,2); cx.globalAlpha=1; }
  if(flash46&&!RM()){ var fe=(now()-flash46.t0)/1000; if(fe<0.35){ cx.globalAlpha=0.55*(1-fe/0.35); cx.fillStyle='#FF3B5C'; var fy=Math.round(sy(flash46.h+140)); cx.fillRect(flash46.side>0?0:W-tw-3-30,fy,tw+33,280); cx.globalAlpha=1; } }
  var y0=Math.floor((cam+640)/16)*16;
  for(var hh=y0-H-32;hh<=y0+32;hh+=16){ var s2=thornSide(hh+8); if(!s2) continue; var ys=Math.round(sy(hh+16)), bx=s2>0?tw+3:W-tw-3, z=zoneIx(hh/20), c=th46(hh), r, len;
    var tall=z>=3?((hh/16)%2?1.15:0.8):1;                 /* crystal and electric spikes alternate long and short */
    for(r=0;r<8;r++){ len=Math.round(((r<4?r+1:8-r)*7)*tall+k); cx.fillStyle='#1B1328'; cx.fillRect(s2>0?bx:bx-len-2,ys+r*2-1,len+2,4); }
    for(r=0;r<8;r++){ len=Math.round(((r<4?r+1:8-r)*7)*tall+k)-2; if(len<=0) continue; cx.fillStyle='#FF3B5C'; cx.fillRect(s2>0?bx:bx-len,ys+r*2,len,2);   /* red edge */
      var inl=len-4; if(inl>0&&r>0&&r<7){ cx.fillStyle=r<3?c.a:c.b; cx.fillRect(s2>0?bx:bx-inl,ys+r*2,inl,2); } }
    if(z>=4&&!RM()&&((Math.floor(gt*8)+hh/16)%7===0)){ cx.fillStyle='#FFFFFF'; var tx=s2>0?bx+20:bx-24; cx.fillRect(tx,ys+5,4,2); cx.fillRect(tx+(s2>0?4:-4),ys+3,4,2); cx.fillRect(tx+(s2>0?8:-8),ys+7,4,2); } }
  var top=cam+640;                                           /* warning: thorns just above the screen */
  for(var a=20;a<=300;a+=20){ var s3=thornSide(top+a); if(!s3) continue; if(thornSide(top-4)===s3) break;
    if(RM()||Math.floor(gt*4)%2===0){ var nx=s3>0?tw+5:W-tw-5, d=s3>0?1:-1; cx.fillStyle='#1B1328'; cx.fillRect(s3>0?nx-2:nx-30,4,32,30); cx.fillStyle='#FF3B5C';
      for(var q=0;q<6;q++){ var l=q<3?(q+1)*8:(6-q)*8; cx.fillRect(d>0?nx:nx-l,6+q*4,l,4); } cx.fillStyle='#FFFFFF'; cx.fillRect(d>0?nx+3:nx-7,14,4,6); cx.fillRect(d>0?nx+3:nx-7,22,4,3); }
    break; }
  if(chips46.length){ var tn=now(); chips46=chips46.filter(function(o){ return tn-o.t0<650; });
    chips46.forEach(function(o){ var e=(tn-o.t0)/1000; cx.globalAlpha=Math.min(1,(0.65-e)/0.25); cx.fillStyle='#1B1328'; var X=Math.round(o.x+o.vx*e), Y=Math.round(sy(o.h+o.vy*e-900*e*e)); cx.fillRect(X-1,Y-1,o.s+2,o.s+2); cx.fillStyle=o.c; cx.fillRect(X,Y,o.s,o.s); }); cx.globalAlpha=1; } };
var thornHit46=thornHit; thornHit=function(side){ thornHit46(side); flash46={side:side,h:P.h,t0:now()}; if(RM()) return; var c=th46(P.h), x=side>0?24:W-24;
  for(var i=0;i<10;i++) chips46.push({x:x,h:P.h+20+Math.random()*40,vx:side*(120+Math.random()*260),vy:120+Math.random()*320,s:i%3?4:6,c:i%3===0?'#FF3B5C':i%2?c.a:c.b,t0:now()}); };
window.__G46={chips:function(){ return chips46.length; }, flash:function(){ return flash46; }, theme:th46};
//@@ V48
/* ================= v48 speed pass (overnight check 2026-12-05). Nothing looks or plays differently. =================
   Measured at 6x slowdown (standing still): 28 fps low in the tower, 11 to 18 fps beside a thorn wall. Where the time went:
   1 SIDE PANELS. One changed number (the score, the height, the combo bar ticking 10 times a second) re-drew every outlined line of
     text on that panel. Each line now lives in its own small picture, re-drawn only when its own words change. Outlined text was
     the largest single cost in the frame.
   2 THORN WALLS. A thorn stretch was up to 900 tiny boxes a frame (one per 2 px of wall, 22 per thorn). The wall band is now one
     box per stretch and each thorn is one small picture, kept per zone colour, side and length. Same pixels, same sway.
   3 The banded sky strip is skipped while a painted sky covers the whole tower (it was painted over every frame).
   4 Wall Kick arrows are one picture each (were 3 boxes each); the reduce-motion and touch checks ask the browser once instead of
     several times a frame; the score is only formatted when it changes. */
var OLD48=false,   /* tests flip this to draw the old way and compare pixels (hook __G48.old; test hooks are stripped on the site) */
    SLOT48={}, SLOTN48=0, otext48=otext, keyText48=keyText;
function slot48(id){ var o=SLOT48[id]; if(!o){ if(SLOTN48>140){ SLOT48={}; SLOTN48=0; } o=SLOT48[id]={c:document.createElement('canvas'),sig:null,ax:0,ay:0}; o.c.width=8; o.c.height=8; o.g=o.c.getContext('2d'); SLOTN48++; } return o; }
function fit48(o,w,h){ if(o.c.width<w||o.c.height<h){ o.c.width=Math.max(o.c.width,w); o.c.height=Math.max(o.c.height,h); } else o.g.clearRect(0,0,o.c.width,o.c.height); }
/* a line on a side panel: one slot per place on the panel (x, y, alignment). Whole-pixel places only, so the picture lands on the
   same pixels the text did; anything else is drawn the old way. */
otext=function(c,txt,x,y,font,col,al,lw,mw){
  if(OLD48||(c!==SL&&c!==SR)||x!==Math.round(x)||y!==Math.round(y)) return otext48(c,txt,x,y,font,col,al,lw,mw);
  c.font=font;                                    /* callers measure with the panel's font straight after a line */
  var a=al||'left', o=slot48((c===SL?'L':'R')+x+','+y+a), sig=txt+'\n'+font+'\n'+col+'\n'+(lw||9)+'\n'+(mw||0);
  if(o.sig!==sig){ o.sig=sig; var g=o.g; g.font=font; var m=g.measureText(txt), w=Math.ceil(mw?Math.min(mw,m.width):m.width), px=parseFloat((/(\d+(?:\.\d+)?)px/.exec(font)||[0,24])[1]), pad=Math.ceil((lw||9)/2)+4,
        up=Math.ceil(Math.max(px,m.actualBoundingBoxAscent||0)), dn=Math.ceil(Math.max(px*0.35,m.actualBoundingBoxDescent||0));
    fit48(o,w+2*pad+2,up+dn+2*pad); o.ax=a==='center'?pad+Math.ceil(w/2)+1:a==='right'?pad+w+1:pad; o.ay=pad+up;
    otext48(g,txt,o.ax,o.ay,font,col,al,lw,mw); }
  c.drawImage(o.c,x-o.ax,y-o.ay); };
/* a key hint in the Moves list (pixel arrows + words), right-aligned: one slot per row */
keyText=function(c,txt,right,y,col){
  if(OLD48||(c!==SL&&c!==SR)||right!==Math.round(right)||y!==Math.round(y)) return keyText48(c,txt,right,y,col);
  var o=slot48((c===SL?'L':'R')+'k'+right+','+y), sig=txt+'\n'+col;
  if(o.sig!==sig){ o.sig=sig; fit48(o,300,52); o.ax=290; o.ay=34; keyText48(o.g,txt,o.ax,o.ay,col); }
  c.drawImage(o.c,right-o.ax,y-o.ay); };
if(document.fonts&&document.fonts.addEventListener) document.fonts.addEventListener('loadingdone',function(){ SLOT48={}; SLOTN48=0; sideKey=['','','']; });   /* the real fonts arrived: draw every line again */

/* the painted sky covers the tower canvas (it is opaque and at least as tall), so the strip under it never shows; a shake slides
   the painting a few pixels, so the strip is still drawn then */
var SKYOPQ48=[];
function skyOpaque48(zi){ if(SKYOPQ48[zi]===undefined){ var ok=false; try{ var k=document.createElement('canvas'); k.width=k.height=24; var g=k.getContext('2d'); g.drawImage(SKYIM[zi],0,0,24,24); var d=g.getImageData(0,0,24,24).data; ok=true; for(var i=3;i<d.length;i+=4) if(d[i]<255){ ok=false; break; } }catch(e){ ok=false; } SKYOPQ48[zi]=ok; } return SKYOPQ48[zi]; }
function skyFull48(m){ if(OLD48||shk>0.5) return false; var zi=zoneIx(m), im=SKYIM[zi]; return !!(skyHas(zi)&&Math.round(W*im.naturalHeight/im.naturalWidth)>=H&&skyOpaque48(zi)); }

var RMQ48=null, TQ48=null; try{ if(window.matchMedia){ RMQ48=matchMedia('(prefers-reduced-motion: reduce)'); TQ48=[matchMedia('(pointer: coarse)'),matchMedia('(any-pointer: fine)')]; } }catch(e){}
RM=function(){ return !!(RMQ48&&RMQ48.matches); };
touchUI=function(){ return touchSeen||!!(TQ48&&TQ48[0].matches&&!TQ48[1].matches); };
function fmt48(n){ if(n!==fmt48.n){ fmt48.n=n; fmt48.a=n.toLocaleString(); } return fmt48.a; }
var WARW48=null;
function wallArrow48(){ if(!WARW48){ WARW48=document.createElement('canvas'); WARW48.width=12; WARW48.height=12; var g=WARW48.getContext('2d'); g.fillStyle='#7CF0FF'; g.fillRect(4,0,4,4); g.fillRect(2,4,8,4); g.fillRect(0,8,12,4); } return WARW48; }

/* thorn walls: the v46 drawing, box for box, with the wall band merged into one box per stretch and each thorn kept as a picture */
var TS48={}, TSN48=0, drawThorns46=drawThorns;
function thornSpr48(s2,c,tall,k){ var l1=Math.round(7*tall+k), l2=Math.round(14*tall+k), l3=Math.round(21*tall+k), l4=Math.round(28*tall+k), key=s2+'|'+c.a+'|'+l1+','+l2+','+l3+','+l4, o=TS48[key];
  if(o) return o; if(TSN48>300){ TS48={}; TSN48=0; }
  var L=[l1,l2,l3,l4,l4,l3,l2,l1], w=Math.max(l1,l2,l3,l4)+2, cv=document.createElement('canvas'), g, r, len, inl; cv.width=w; cv.height=18; g=cv.getContext('2d');
  /* x runs from the wall edge: a left wall thorn grows right from 0, a right wall thorn grows left from w; row r sits at y = 2r */
  for(r=0;r<8;r++){ len=L[r]; g.fillStyle='#1B1328'; g.fillRect(s2>0?0:w-len-2,r*2,len+2,4); }
  for(r=0;r<8;r++){ len=L[r]-2; if(len<=0) continue; g.fillStyle='#FF3B5C'; g.fillRect(s2>0?0:w-len,r*2+1,len,2);
    inl=len-4; if(inl>0&&r>0&&r<7){ g.fillStyle=r<3?c.a:c.b; g.fillRect(s2>0?0:w-inl,r*2+1,inl,2); } }
  TSN48++; return TS48[key]={c:cv,w:w}; }
function thornBand48(s,y,h){ var tw=18; cx.fillStyle='#5A1022'; cx.fillRect(s>0?0:W-tw-3,y,tw+3,h); cx.globalAlpha=0.14; cx.fillStyle='#FF4D6D'; cx.fillRect(s>0?tw+3:W-tw-3-34,y,34,h); cx.globalAlpha=1; }
drawThorns=function(){ if(OLD48) return drawThorns46(); var tw=18, k=RM()?0:Math.sin(gt*5)*1.5, y, s, run=0, ry=0;
  for(y=-12;y<H+12;y+=2){ s=thornSide(cam+640-y); if(s!==run){ if(run) thornBand48(run,ry,y-ry); run=s; ry=y; } } if(run) thornBand48(run,ry,y-ry);
  if(flash46&&!RM()){ var fe=(now()-flash46.t0)/1000; if(fe<0.35){ cx.globalAlpha=0.55*(1-fe/0.35); cx.fillStyle='#FF3B5C'; var fy=Math.round(sy(flash46.h+140)); cx.fillRect(flash46.side>0?0:W-tw-3-30,fy,tw+33,280); cx.globalAlpha=1; } }
  var y0=Math.floor((cam+640)/16)*16;
  for(var hh=y0-H-32;hh<=y0+32;hh+=16){ var s2=thornSide(hh+8); if(!s2) continue; var ys=Math.round(sy(hh+16)), bx=s2>0?tw+3:W-tw-3, z=zoneIx(hh/20), c=th46(hh);
    var tall=z>=3?((hh/16)%2?1.15:0.8):1;                 /* crystal and electric spikes alternate long and short */
    var o=thornSpr48(s2,c,tall,k); cx.drawImage(o.c,s2>0?bx:bx-o.w,ys-1);
    if(z>=4&&!RM()&&((Math.floor(gt*8)+hh/16)%7===0)){ cx.fillStyle='#FFFFFF'; var tx=s2>0?bx+20:bx-24; cx.fillRect(tx,ys+5,4,2); cx.fillRect(tx+(s2>0?4:-4),ys+3,4,2); cx.fillRect(tx+(s2>0?8:-8),ys+7,4,2); } }
  var top=cam+640;                                           /* warning: thorns just above the screen */
  for(var a=20;a<=300;a+=20){ var s3=thornSide(top+a); if(!s3) continue; if(thornSide(top-4)===s3) break;
    if(RM()||Math.floor(gt*4)%2===0){ var nx=s3>0?tw+5:W-tw-5, d=s3>0?1:-1; cx.fillStyle='#1B1328'; cx.fillRect(s3>0?nx-2:nx-30,4,32,30); cx.fillStyle='#FF3B5C';
      for(var q=0;q<6;q++){ var l=q<3?(q+1)*8:(6-q)*8; cx.fillRect(d>0?nx:nx-l,6+q*4,l,4); } cx.fillStyle='#FFFFFF'; cx.fillRect(d>0?nx+3:nx-7,14,4,6); cx.fillRect(d>0?nx+3:nx-7,22,4,3); }
    break; }
  if(chips46.length){ var tn=now(); chips46=chips46.filter(function(o){ return tn-o.t0<650; });
    chips46.forEach(function(o){ var e=(tn-o.t0)/1000; cx.globalAlpha=Math.min(1,(0.65-e)/0.25); cx.fillStyle='#1B1328'; var X=Math.round(o.x+o.vx*e), Y=Math.round(sy(o.h+o.vy*e-900*e*e)); cx.fillRect(X-1,Y-1,o.s+2,o.s+2); cx.fillStyle=o.c; cx.fillRect(X,Y,o.s,o.s); }); cx.globalAlpha=1; } };
window.__G48={slots:function(){ return SLOTN48; }, thorns:function(){ return TSN48; }, skyFull:skyFull48, old:function(v){ OLD48=!!v; sideKey=['','','']; sideT=0; }, redraw:function(){ sideKey=['','','']; sideT=0; }};
//@@ V49
/* ================= v49 (Kody 2026-12-13 "All", from his ChatGPT play test). Struggling climbers get an early win; the end screen
   celebrates the climb.
   1 (build.py) the start card shows Air Dash as locked ("X/K = 🔒 Air Dash"): it is learned at a Waystone.
   2 a right answer before the fog has started (first Waystone reached inside 20 s) used to push nothing back. The push is now saved
     and taken off the fog the moment it starts.
   3 after a wrong answer the "Space or Enter" footer shows straight away, dimmed, with a bar that fills over the 2 s wait (it was
     invisible for 2 s, so the game looked frozen).
   4 (build.py) heart words match the game: 2 right refills every heart.
   6 slow-climb help: every 15 s of play with keys in use, a climb under 25 m says "STEP BACK, THEN RUN!" and gives 10 s of boost jumps
     (the v37 stuck help only counted time with no new ledge at all, so creeping up one ledge at a time never got help).
   7 a lost Waystone (under 2 right) gives +1 heart if one is missing, and the next Waystone comes 20 ledges up instead of 30.
   8 Double Jump is the first move, Wall Kick the second.
   9 end screen leads with the climb: zone reached + metres, then Climbed / Moves / Summit lanterns (or Waystones) / Correct, and a small
     line with accuracy, height points and bonus points. A next-goal line names the next zone.
   10 pop-up words sit higher, clear of the next ledges (routine ones near the top, big ones a bit lower), and routine ones wait while a
     rock warning is up. */
/* 8 */
(function(){ var i=-1; MOVES.forEach(function(m,k){ if(m.id==='wall') i=k; }); if(i===0&&MOVES[1]&&MOVES[1].id==='dbl'){ var w=MOVES.shift(); MOVES.splice(1,0,w); } })();
/* 2 */
var fogPush49=fogPush; fogPush=function(px){ if(!fogOn()){ S.fogBank=(S.fogBank||0)+px; return; } return fogPush49(px); };
var fogStep49=fogStep; fogStep=function(dt){ fogStep49(dt); if(S.fogBank&&fogOn()&&!S.over){ var b=S.fogBank; S.fogBank=0; S.fog-=b; S.drop=(S.drop||0)+b; } };
/* 3 */
(function(){ var st=document.createElement('style'); st.id='jmr-v49'; st.textContent=[
  '#jm-q .jm-next.wait49:disabled{ visibility:visible !important; opacity:.5; position:relative; }',
  '#jm-q .jm-next.wait49::after{ content:""; position:absolute; left:4px; right:4px; bottom:-10px; height:5px; background:#FFE6A3; transform-origin:left center; animation:jm49fill 2s linear forwards; }',
  '@keyframes jm49fill{ from{ transform:scaleX(0); } to{ transform:scaleX(1); } }',
  '#jmr-endzone{ margin:4px 0 0; } #jmr-endzone b{ display:block; font:700 64px/1 var(--display); color:#FFC23D; text-shadow:6px 6px 0 #0B0F1C; letter-spacing:.02em; }',
  '#jmr-endzone span{ display:block; margin-top:8px; font:800 28px/1.2 Inter, sans-serif; color:#7CF0FF; }',
  '#jmr-endpts{ margin:0 0 8px; font:800 22px/1.3 Inter, sans-serif; color:#C9D6F2; }'
].join('\n'); document.head.appendChild(st);
  var nx=$('jm-next'), fb=$('jm-fb'); if(!nx||!fb) return;
  function sync(){ var w=!!(S&&S.qDone&&nx.disabled); if(w) nx.classList.add('wait49'); else nx.classList.remove('wait49'); }
  new MutationObserver(sync).observe(fb,{childList:true,subtree:true,characterData:true});
  new MutationObserver(sync).observe(nx,{attributes:true,attributeFilter:['disabled']}); })();
/* 6 */
var SLOW_WIN=15, SLOW_GAIN=500, SLOW_HELP=10, slowT=0, slowTop0=0, slowHelp=0, slowSaid=-99, slowS=null;
var update49=update; update=function(dt){ if(!S.started||S.over) return update49(dt);
  if(slowS!==S){ slowS=S; slowT=0; slowTop0=S.top||0; slowHelp=0; slowSaid=-99; }
  var j0=S.jumps, on0=!!P.on; update49(dt); if(S.over||S.way||S.offer) return;
  if(gt-inputAt<2) slowT+=dt;
  if(slowT>=SLOW_WIN){ if((S.top||0)-slowTop0<SLOW_GAIN){ slowHelp=SLOW_HELP; if(gt-slowSaid>25){ slowSaid=gt; pop(P.x,P.h+200,'STEP BACK, THEN RUN!','boost jumps for 10 s','#FFC93C',true); } } slowT=0; slowTop0=S.top||0; }
  if(slowHelp>0){ slowHelp-=dt; if(on0&&S.jumps>j0&&P.vy>0) P.vy=Math.max(P.vy,(JV+JK*VMAX)*BOOST_K); } };
/* 7 */
var MISS_NEXT=20;
var closeWay49=closeWay; closeWay=function(){ var w=S.way, r=w?w.got:0, nw=S.nextWay; closeWay49.apply(this,arguments);
  if(!w||S.way||S.over||r>=WAY_NEED) return; S.nextWay=Math.min(S.nextWay,nw+MISS_NEXT); var healed=0;
  if(S.hearts<HEART_MAX){ S.hearts++; healed=1; } if(S.offer){ S.offer[2]=healed; showOffer(); } save(); hud(); };
/* 9 */
function end49(){ var m=Math.floor(Math.max(0,S.top||0)/20), zi=zoneIx(m), nz=ZONES[zi+1], a=+S.answered||0, c=+S.correct||0, mv=MOVES.filter(function(x){ return S.mv&&S.mv[x.id]; }).length,
    box=$('jm-endname'); if(!box) return; var el=$('jmr-endzone'); if(!el){ el=document.createElement('div'); el.id='jmr-endzone'; box.parentNode.insertBefore(el,box); }
  var head=zi>0?ZONES[zi].name.toUpperCase()+' REACHED!':m.toLocaleString()+' M CLIMBED!',
      sub=(zi>0?m.toLocaleString()+' m climbed · ':'')+(nz?'Next: reach '+nz.name+' at '+nz.m+' m':'Next: beat '+m.toLocaleString()+' m');
  el.innerHTML='<b></b><span></span>'; el.firstChild.textContent=head; el.lastChild.textContent=sub;
  var rushOn=!!S.rush, tiles=[['Climbed',m.toLocaleString()+' m'],['Moves',mv+' of '+MOVES.length],rushOn?['Summit lanterns',String(S.rush.n||0)]:['Waystones',String(S.ways||0)],['Correct',c+' of '+a]];
  $('jm-endstats').innerHTML=tiles.map(function(t){ return '<div class="jm-stat"><div class="l">'+t[0]+'</div><div class="v">'+t[1]+'</div></div>'; }).join('');
  var pl=$('jmr-endpts'); if(!pl){ pl=document.createElement('p'); pl.id='jmr-endpts'; $('jm-endstats').parentNode.insertBefore(pl,$('jm-endstats').nextSibling); }
  pl.textContent='Accuracy '+(a?Math.round(100*c/a):0)+'% · Height points '+(m*2).toLocaleString()+' · Bonus points +'+(S.bonus||0).toLocaleString(); }
var showEnd49=showEnd; showEnd=function(){ var r=showEnd49.apply(this,arguments); try{ end49(); }catch(e){} return r; };
/* 10 */
var POP_UP=400, POP_UP_BIG=300;
popStep=function(){ var t=now(); if(!popQ.length||S.way||S.offer||t<popNext) return; var o=popQ[0];
  if(!o.big&&rocks.some(function(r){ return r.warn>0; })) return; popQ.shift();
  cx.font='400 '+(o.big?84:54)+'px '+DF; var hw=Math.ceil(cx.measureText(o.txt).width/2)+24;
  pops.push({x:Math.max(hw,Math.min(W-hw,P.x)),h:P.h+(o.big?POP_UP_BIG:POP_UP),t0:t,txt:o.txt,lab:o.lab,col:o.col,big:o.big}); popNext=t+(o.big?1300:850); };
window.__G49={ moves:function(){ return MOVES.map(function(m){ return m.id; }); }, slow:function(){ return {t:slowT,help:slowHelp,top0:slowTop0}; }, tune:function(o){ if('win' in o) SLOW_WIN=o.win; if('gain' in o) SLOW_GAIN=o.gain; } };
//@@ V50
/* ================= v50 (Kody's ChatGPT retest of v49, 2026-12-13, rated 8.8): one polish pass.
   1 END SCREEN FITS: on the sets with 5 topics (systems, Shift, parabolas...) the Play again button fell below a 1366x620 screen.
     Topic tiles are now one compact line each in 3 columns, the score is a bit smaller, "Time!" is dropped when the climb headline
     shows (the fog tip still shows), and if the box still runs past the bottom the topic list is hidden so Play again always shows.
   2 HELP STAYS ON SCREEN: big pop-ups (hints, warnings, STEP BACK, FOG HIT) are pinned to a spot on the screen instead of the tower,
     so they no longer scroll off when the camera moves. Small score pops still ride the tower.
   3 a lost Waystone gives the +1 heart only with at least 1 right (0 right still brings the next Waystone sooner).
   4 (build.py) side panel says "Waystones visited" (a lost one counted as "cleared"); the next move to learn shows in cyan with NEXT.
   5 a run that barely climbed says "LET'S GET CLIMBING!" (0 m), "FIRST STEPS!" (under 25 m) or "NICE START!" (under 100 m), and
     a run with no questions shows "—" for accuracy and Correct instead of 0%. */
/* 1 + 5 */
(function(){ var st=document.createElement('style'); st.id='jmr-v50'; st.textContent=[
  '#jm-end .jm-final{ font-size:112px !important; margin-top:2px !important; }',
  '#jm-end .jm-topics{ grid-template-columns:repeat(3,1fr) !important; gap:4px 28px !important; margin:6px 0 10px !important; }',
  '#jm-end .jm-topics .jm-stat{ display:flex !important; justify-content:space-between; align-items:baseline; gap:12px; padding:0 !important; border:0 !important; box-shadow:none !important; background:none !important; }',
  '#jm-end .jm-topics .jm-stat .l{ font:700 21px/1.25 Inter, sans-serif !important; letter-spacing:0 !important; text-transform:none !important; color:#A9C2EE !important; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; text-align:left; }',
  '#jm-end .jm-topics .jm-stat .v{ font:800 22px/1.25 Inter, sans-serif !important; color:#FFFFFF !important; white-space:nowrap; }',
  '#jm-end.tight50 .jm-topics{ display:none !important; }',
  '#jm-end.tight50 #jmr-endpts{ margin-bottom:2px; }'
].join('\n'); document.head.appendChild(st); })();
function fit50(){ var e=$('jm-end'); if(!e||e.hidden) return; var bx=e.querySelector('.jm-box'), ag=$('jm-again'); if(!bx||!ag) return;
  e.classList.remove('tight50'); var lim=e.getBoundingClientRect().bottom-4; if(ag.getBoundingClientRect().bottom>lim||bx.getBoundingClientRect().bottom>lim+4) e.classList.add('tight50'); }
var end49b=end49; end49=function(){ end49b();
  var m=Math.floor(Math.max(0,S.top||0)/20), a=+S.answered||0, z=$('jmr-endzone');
  if(z&&m<100){ z.firstChild.textContent=m<=0?"LET'S GET CLIMBING!":m<25?'FIRST STEPS!':'NICE START!'; z.lastChild.textContent=(m>0?m+' m climbed · ':'')+'Next: reach '+ZONES[1].name+' at '+ZONES[1].m+' m'; }
  if(!a){ var t=$('jm-endstats').querySelectorAll('.jm-stat .v'); if(t[3]) t[3].textContent='—'; var pl=$('jmr-endpts'); if(pl) pl.textContent=pl.textContent.replace(/^Accuracy 0%/,'Accuracy —'); }
  var w=$('jmr-endwhy'); if(w) w.style.display=(!S.fogOut&&w.textContent==='Time!')?'none':'';
  fit50(); [300,1200,2600,4500].forEach(function(ms){ setTimeout(fit50,ms); }); };
addEventListener('resize',function(){ fit50(); });
/* 2 */
var POP_PIN_Y=330;
var update50=update; update=function(dt){ update50(dt); for(var i=0;i<pops.length;i++){ var o=pops[i]; if(o.pin) o.h=cam+640-o.py; } };
var popStep49=popStep; popStep=function(){ var n=pops.length; popStep49(); if(pops.length>n){ var o=pops[pops.length-1]; if(o.big){ o.pin=true; o.py=POP_PIN_Y; o.h=cam+640-o.py; } } };
/* 3 */
var closeWay50=closeWay; closeWay=function(){ var w=S.way, r=w?w.got:0, h0=S.hearts; closeWay50.apply(this,arguments);
  if(w&&!S.way&&!S.over&&r===0&&S.hearts>h0){ S.hearts=h0; if(S.offer){ S.offer[2]=0; showOffer(); } save(); hud(); } };
window.__G50={ fit:fit50, pinY:function(){ return POP_PIN_Y; } };
