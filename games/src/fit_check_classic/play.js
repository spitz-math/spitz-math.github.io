/* ================= THE PLAY AREA: the dressing room and the runway =================
   A theme comes up ("Snow Day: Winter + Cozy, white / blue / red"). Right answers pay gems; each piece of clothing costs gems to wear
   (a piece you already bought this look is free to put back on). Wear 3 or more pieces, then walk the runway: three judges give
   1 to 5 stars each (Style = the theme's styles, Color = the theme's colors, Glam = a full look + designer pieces). Stars x points
   per star go to the score, then a new theme comes up. Nothing happens to the student while they read: the look just waits. */
var W=1054, H=936;
var cv=$('fc-canvas'), cx=cv.getContext('2d'), HELD={};
function FONT(px){ return '400 '+px+'px '+getComputedStyle(document.documentElement).getPropertyValue('--display'); }
function BFONT(w,px){ return w+' '+px+'px Lexend,Inter,system-ui,sans-serif'; }
function pick(a){ return a[Math.floor(Math.random()*a.length)]; }

var TAGS={ Sporty:'#5B9BFF', Cozy:'#FFA24D', Fancy:'#F2C14E', Summer:'#FFE14D', Spooky:'#B184FF', Street:'#FF5F6E', Fantasy:'#FF7EC2', Winter:'#8FE0FF', Retro:'#3FE6CC', Outdoors:'#6BDB6B' };
var COLS={ red:'#EE4256', orange:'#FF9435', yellow:'#FFD23F', green:'#45C35C', teal:'#26CDB8', blue:'#4C84F5', purple:'#9B60F2', pink:'#FF6CB3', black:'#2B2635', white:'#F3EFE8', brown:'#966641', gold:'#E0AE36' };
var CNAMES=Object.keys(COLS);
var THEMES=[
  ['Beach Day',['Summer','Sporty'],['yellow','teal','orange']],   ['Snow Day',['Winter','Cozy'],['white','blue','red']],
  ['Game Day',['Sporty','Street'],['red','white','blue']],        ['Spooky Night',['Spooky','Fantasy'],['black','purple','orange']],
  ['Red Carpet',['Fancy','Retro'],['red','gold','black']],        ['Camping Trip',['Outdoors','Cozy'],['green','brown','orange']],
  ['Totally 80s',['Retro','Street'],['pink','teal','purple']],    ['Superhero',['Fantasy','Sporty'],['red','blue','gold']],
  ['Pajama Party',['Cozy','Fantasy'],['pink','purple','white']],  ['Music Festival',['Street','Summer'],['orange','pink','yellow']],
  ['Royal Ball',['Fancy','Fantasy'],['purple','gold','blue']],    ['Rainy Day',['Cozy','Outdoors'],['yellow','blue','green']],
  ['Skate Park',['Street','Sporty'],['black','green','red']],     ['Ski Trip',['Winter','Sporty'],['red','white','teal']],
  ['Picture Day',['Retro','Fancy'],['blue','white','green']],     ['Garden Party',['Summer','Fancy'],['pink','green','yellow']],
  ['Haunted Mansion',['Spooky','Fancy'],['black','purple','white']], ['Hiking Trail',['Outdoors','Sporty'],['green','orange','brown']]
];
/* [id, name, styles it can carry, full (covers top + bottom)] */
var BASES={
  hair:[['crop','Short Crop',['Sporty','Street','Retro']],['waves','Long Waves',['Fancy','Summer','Fantasy']],['puff','Curly Puff',['Retro','Cozy','Summer']],
    ['buns','Space Buns',['Fantasy','Street','Cozy']],['pony','Ponytail',['Sporty','Summer','Outdoors']],['braids','Braids',['Outdoors','Cozy','Fantasy']],
    ['spiky','Spiky',['Street','Spooky','Retro']],['updo','Updo',['Fancy','Winter']],['afro','Afro',['Retro','Street','Fancy']],['mohawk','Mohawk',['Street','Spooky']],
    ['bob','Bob',['Fancy','Winter','Spooky','Cozy']]],
  top:[['tee','Tee',['Summer','Street','Sporty']],['hoodie','Hoodie',['Cozy','Street','Winter']],['jersey','Jersey',['Sporty','Street']],['puffer','Puffer',['Winter','Outdoors']],
    ['sweater','Sweater',['Cozy','Winter','Retro']],['tank','Tank Top',['Summer','Sporty']],['blazer','Blazer',['Fancy','Retro']],['flannel','Flannel',['Outdoors','Cozy','Retro']],
    ['moto','Moto Jacket',['Street','Spooky','Retro']],['gown','Gown',['Fancy','Fantasy'],1],['sundress','Sundress',['Summer','Cozy','Fancy'],1],
    ['hero','Hero Suit',['Fantasy','Sporty'],1],['cloak','Cloak',['Spooky','Fantasy','Winter'],1]],
  bottom:[['jeans','Jeans',['Street','Outdoors','Retro']],['shorts','Shorts',['Summer','Sporty']],['joggers','Joggers',['Sporty','Cozy']],['skirt','Skirt',['Fancy','Retro','Summer']],
    ['cargo','Cargo Pants',['Outdoors','Street']],['snow','Snow Pants',['Winter','Outdoors']],['slacks','Slacks',['Fancy','Retro']],['pjs','PJ Pants',['Cozy','Fantasy']],
    ['tutu','Tutu',['Fantasy','Fancy']],['leggings','Leggings',['Spooky','Sporty','Winter']]],
  shoes:[['sneakers','Sneakers',['Sporty','Street']],['hightops','High-Tops',['Street','Retro','Sporty']],['boots','Boots',['Winter','Outdoors','Spooky']],['sandals','Sandals',['Summer']],
    ['oxfords','Dress Shoes',['Fancy','Retro']],['slippers','Slippers',['Cozy']],['rain','Rain Boots',['Outdoors','Cozy']],['skates','Roller Skates',['Retro','Fantasy','Sporty']],
    ['platform','Platforms',['Spooky','Fantasy','Street']],['heels','Heels',['Fancy','Summer']]],
  extra:[['cap','Cap',['Sporty','Street','Summer']],['shades','Sunglasses',['Summer','Street','Retro']],['beanie','Beanie',['Winter','Cozy','Street']],['crown','Crown',['Fancy','Fantasy']],
    ['witch','Witch Hat',['Spooky','Fantasy']],['phones','Headphones',['Street','Retro','Sporty']],['scarf','Scarf',['Winter','Cozy','Fancy']],['pack','Backpack',['Outdoors','Sporty']],
    ['bow','Bow',['Fancy','Cozy','Retro']],['cape','Cape',['Fantasy','Spooky']],['bucket','Bucket Hat',['Summer','Outdoors','Retro']]]
};
var SLOTS=['hair','top','bottom','shoes','extra'], SLOTNAME={hair:'Hair',top:'Top',bottom:'Bottom',shoes:'Shoes',extra:'Extra'};
var SKINS=['#F7D7BC','#EDBB94','#D29A6C','#A9714A','#7A4C33','#4E3226'];
var CHEAP=3;   // pieces cost 3 gems (full outfits 4, designer 5): a strong look takes about 4 algebra answers or 15 facts
function base(it){ return BASES[it.s].filter(function(b){ return b[0]===it.b; })[0]; }
function theme(){ var t=THEMES[S.theme]; return {name:t[0],tags:t[1],cols:t[2]}; }

function fitsStyle(it,th){ return base(it)[2].some(function(t){ return th.tags.indexOf(t)>=0; }); }
/* every rack holds 8 pieces: 2 that fit the styles and the colors, 2 the styles only, 2 the colors only, 2 neither, plus one designer piece.
   Pieces don't show their style: a Puffer fits Winter because it's a puffer. Students read the piece and decide. */
function makeRack(s,th){ var out=[], used={}, plan=['pp','pp','st','st','co','co','x','x'];
  plan.forEach(function(kind){ var sOK=kind==='pp'||kind==='st', cOK=kind==='pp'||kind==='co', b=null, col=null, n=0;
    while(n++<80){ var cand=pick(BASES[s]); if(cand[2].some(function(t){ return th.tags.indexOf(t)>=0; })!==sOK) continue;
      if(used[cand[0]]&&n<40) continue; b=cand; break; }
    if(!b) b=pick(BASES[s]);
    var pool=cOK?th.cols:CNAMES.filter(function(c){ return th.cols.indexOf(c)<0; });
    for(var k=0;k<20;k++){ col=pick(pool); if(!used[b[0]+col]) break; }
    used[b[0]]=1; used[b[0]+col]=1; out.push({s:s,b:b[0],col:col,full:b[3]?1:0,rare:0}); });
  out.sort(function(){ return Math.random()-0.5; });
  var r=pick(out.filter(function(it){ return fitsStyle(it,th)&&th.cols.indexOf(it.col)>=0; })); r.rare=1;   // the designer piece always fits, so 15 stars is always possible
  out.forEach(function(it){ it.cost=CHEAP+(it.full?1:0)+(it.rare?2:0); });
  return out; }
function cap1(w){ return w.charAt(0).toUpperCase()+w.slice(1); }
var HATS=['cap','beanie','crown','witch','bucket'];
/* each judge has one secret taste per look (+1 star when it's met), and the client adds a twist (+3 to the look score) */
function makeNotes(th){ var R=S.rack, all=[]; SLOTS.forEach(function(s){ R[s].forEach(function(it){ all.push(it); }); });
  var g=[{k:'designer',txt:'wants 2 designer pieces'}];
  if(R.extra.some(function(it){ return HATS.indexOf(it.b)>=0; })) g.push({k:'hat',txt:'wants a hat or a crown'});
  if(R.top.some(function(it){ return it.full; })) g.push({k:'full',txt:'wants a gown, dress, suit or cloak'});
  var n2=pick(g), skip=n2.k==='hat'?['extra']:n2.k==='full'?['top','bottom']:[];   // the notes never fight over the same slot, so 15 stars stays possible
  var lv=pick(all.filter(function(it){ return skip.indexOf(it.s)<0&&!it.full&&fitsStyle(it,th)&&th.cols.indexOf(it.col)>=0; })), n0={k:'love',b:lv.b,txt:'wants '+(/s$/.test(base(lv)[1])?'':'a ')+base(lv)[1]};
  var n1=null; if(Math.random()<0.5&&n2.k!=='full'){ var ok=R.shoes.some(function(a){ return th.cols.indexOf(a.col)>=0&&R.top.some(function(b){ return !b.full&&b.col===a.col; }); }); if(ok) n1={k:'match',txt:'wants shoes that match your top'}; }
  if(!n1){ var bad=all.filter(function(it){ return th.cols.indexOf(it.col)<0; }); var bc=bad.length?pick(bad).col:'brown'; n1={k:'hate',col:bc,txt:'hates anything '+bc}; }
  S.notes=[n0,n1,n2];
  S.twist=pick([{k:'budget',txt:'spend 16 gems or less'},{k:'two',txt:'use only 2 colors'},{k:'theme',txt:'every piece in a theme color'},{k:'plain',txt:'no designer pieces'}]); }
function nextLook(){ var t, n=0; do{ t=Math.floor(Math.random()*THEMES.length); }while(S.recent.indexOf(t)>=0&&n++<50);
  S.recent.push(t); if(S.recent.length>8) S.recent.shift();
  S.theme=t; S.look++; var th=theme(); S.rack={}; SLOTS.forEach(function(s){ S.rack[s]=makeRack(s,th); }); makeNotes(th); S.spent=0;
  S.fit={hair:null,top:null,bottom:null,shoes:null,extra:null}; S.own={}; S.walk=null; S.cur=0; cards={}; themeCv=null; rivalsCv=null; modelDirty=true; save(); hud(); }
function worn(s){ var i=S.fit[s]; return i==null?null:S.rack[s][i]; }
function wornAll(){ return SLOTS.map(worn).filter(Boolean); }
function pieces(){ var n=0; SLOTS.forEach(function(s){ var it=worn(s); if(it) n+=it.full?2:1; }); return n; }
function canDress(){ return canPlay()&&!S.walk&&!!S.rack; }
function wear(s,i){ if(!canDress()) return; var it=S.rack[s][i], key=s+i;
  if(S.fit[s]===i){ S.fit[s]=null; SND.off(); modelDirty=true; save(); hud(); return; }   // click a piece you're wearing to take it off
  var free=!!S.own[key];
  if(!free&&S.gems<it.cost){ nudge(); return; }
  if(!free){ S.gems-=it.cost; S.own[key]=1; S.spent+=it.cost; }
  S.fit[s]=i; if(s==='top'&&it.full) S.fit.bottom=null;
  if(s==='bottom'){ var t=worn('top'); if(t&&t.full) S.fit.top=null; }
  SND.wear(it.rare); poof(s,it); modelDirty=true; save(); hud(); }

/* ---------- judging ---------- */
function noteOK(n){ var f=wornAll();
  switch(n.k){
    case 'love': return f.some(function(it){ return it.b===n.b; });
    case 'hate': return f.length>0&&!f.some(function(it){ return it.col===n.col; });
    case 'match': var a=worn('shoes'), b=worn('top'); return !!(a&&b&&a.col===b.col);
    case 'hat': var e=worn('extra'); return !!(e&&HATS.indexOf(e.b)>=0);
    case 'full': var t=worn('top'); return !!(t&&t.full);
    case 'designer': return f.filter(function(it){ return it.rare; }).length>=2;
    case 'budget': return f.length>0&&S.spent<=16;
    case 'two': var cs={}; f.forEach(function(it){ cs[it.col]=1; }); return f.length>0&&Object.keys(cs).length<=2;
    case 'theme': var th=theme(); return f.length>0&&f.every(function(it){ return th.cols.indexOf(it.col)>=0; });
    case 'plain': return f.length>0&&!f.some(function(it){ return it.rare; }); }
  return false; }
function judge(){ var th=theme(), st=0, co=0, rare=0, n=pieces();
  wornAll().forEach(function(it){ var w=it.full?2:1; if(fitsStyle(it,th)) st+=w; if(th.cols.indexOf(it.col)>=0) co+=w; if(it.rare) rare++; });
  var ok=S.notes.map(noteOK);
  var j=[Math.min(4,1+st)+(ok[0]?1:0), Math.min(4,1+co)+(ok[1]?1:0), Math.min(4,1+(n>=5?2:n>=4?1:0)+Math.min(1,rare))+(ok[2]?1:0)];
  var stars=j[0]+j[1]+j[2]; return {j:j, ok:ok, stars:stars, twist:noteOK(S.twist), slay:stars===15}; }
var RIVALS=['Runway Rae','Glitter Gus','Vogue Vic','Strut Sam','Posey Paz','Sparkle Sky','Chic Charlie','Fierce Frankie'];
function makeRivals(){ var names=RIVALS.slice().sort(function(){ return Math.random()-0.5; });
  return [0,1].map(function(k){ var f=SLOTS.map(function(s){ return (s==='extra'&&Math.random()<0.4)?null:pick(S.rack[s]); });
    if(f[1].full) f[2]=null;
    return {name:names[k], skin:Math.floor(Math.random()*6), fit:f, score:Math.max(8,Math.min(20,Math.round(10+Math.random()*7+Math.min(S.look,5)*0.5)))}; }); }
var PT=[2.0,2.85,3.7,4.55], LEAD=0.85, DIRS=['l','u','r','d'];
function walk(){ if(!canDress()) return;
  if(pieces()<3){ toast('Wear at least 3 pieces to walk'); SND.empty(); return; }
  var r=judge();
  S.walk={t:0, r:r, done:0, fit:SLOTS.map(function(s){ return worn(s); }), dirs:PT.map(function(){ return pick(DIRS); }), hits:[], rivals:makeRivals()};
  S.cur=0; rivalsCv=null; SND.walk(); save(); hud(); }
/* pose battle: a ring closes on an arrow; press that arrow (WASD works too, or click/Space) as it lands */
function pose(dir){ var w=S.walk; if(!w||w.t>=PT[PT.length-1]+0.6) return;
  for(var i=0;i<PT.length;i++){ if(w.hits[i]!=null) continue; var d=Math.abs(w.t-PT[i]);
    if(d>0.32){ if(w.t<PT[i]) return; continue; }
    var ok=dir==='any'||dir===w.dirs[i], perfect=ok&&d<=0.14; w.hits[i]=ok?(perfect?2:1):0; w.pose={d:w.dirs[i],t:w.t}; w.fb={txt:ok?(perfect?'PERFECT!':'GOOD'):'MISS',t:w.t};
    if(ok){ tone(G5*(perfect?1.5:1.26),G5*(perfect?1.5:1.26),0,0.16,'triangle',0.09); tone(C6*(perfect?1.5:1.26),C6*(perfect?1.5:1.26),0.06,0.22,'sine',0.07);
      for(var q=0;q<16;q++){ var a=Math.random()*6.28, sp=80+Math.random()*160; fx.push({x:527+Math.cos(a)*40,y:420+Math.sin(a)*60,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-60,t:0,max:0.7,c:pick(['#FFD23F','#FF6CB3','#63F2DC','#FFFFFF'])}); } }
    else SND.miss();
    save(); return; } }
function hype(w){ return w.hits.filter(function(h){ return h>0; }).length; }
var J_T=[5.2,5.6,6.0], TOT_T=6.5, END_T=9.0;
function scoreWalk(){ var w=S.walk; if(!w||w.done) return; w.done=1; var r=w.r;
  PT.forEach(function(pt,i){ if(w.hits[i]==null) w.hits[i]=0; });
  r.hype=hype(w); r.look=r.stars+r.hype+(r.twist?3:0);
  r.place=1+w.rivals.filter(function(v){ return v.score>r.look; }).length;
  r.pts=r.look*U('stars')+[150,75,0][r.place-1]+(r.slay?100:0);
  S.score+=r.pts; S.looks++; S.bestStars=Math.max(S.bestStars,r.stars); if(r.slay) S.slays++; if(r.place===1) S.wins=(S.wins||0)+1; save(); hud(); }
function finishWalk(){ scoreWalk(); nextLook(); }

/* ---------- effects ---------- */
var fx=[], AT=0, modelDirty=true, cards={}, themeCv=null, bgDress=null, bgRun=null, judgesCv=null, hover=-1, hoverT=-1, hoverW=false;
function poof(s,it){ var y={hair:330,top:458,bottom:602,shoes:706,extra:330}[s]; for(var i=0;i<14;i++){ var a=Math.random()*6.28, sp=60+Math.random()*120;
  fx.push({x:240+Math.cos(a)*30,y:y+Math.sin(a)*30,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-40,t:0,max:0.6+Math.random()*0.3,c:i%3?COLS[it.col]:'#FFFFFF',k:'spark'}); } }
var nudgeT=0; function nudge(){ if(now()-nudgeT<1200) return; nudgeT=now(); var q=$('fc-q'); q.classList.remove('nudge'); void q.offsetWidth; q.classList.add('nudge'); SND.empty(); toast('Out of gems: answer a question!'); }

function update(dt){ AT+=dt;
  if(S.buff.tip>0) S.buff.tip=Math.max(0,S.buff.tip-dt);
  fx=fx.filter(function(p){ p.t+=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=160*dt; return p.t<p.max; });
  var w=S.walk; if(w){ var t0=w.t; w.t+=dt;
    if(!w.done) PT.forEach(function(pt,i){ if(w.hits[i]==null&&w.t>pt+0.32){ w.hits[i]=0; w.fb={txt:'MISS',t:w.t}; tone(220,180,0,0.15,'triangle',0.07); } });
    PT.forEach(function(pt){ if(t0<pt-LEAD&&w.t>=pt-LEAD) tone(1320,1320,0,0.05,'sine',0.035); });   // a soft tick as each ring appears
    J_T.forEach(function(jt,k){ if(t0<jt&&w.t>=jt) SND.stars(w.r.j[k]); });
    if(t0<TOT_T&&w.t>=TOT_T){ scoreWalk(); if(w.r.place===1) SND.big(w.r.slay); else SND.hit(); var p=stagePoint(cv,W/2,300); confetti(p[0],p[1],w.r.place===1?140:50,2.6); }
    if(w.t>=END_T) finishWalk(); } }

/* ---------- drawing helpers ---------- */
function hex2(h){ return [parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]; }
function shade(h,a){ var c=hex2(h), t=a<0?0:255, k=Math.abs(a); return 'rgb('+c.map(function(v){ return Math.round(v+(t-v)*k); }).join(',')+')'; }
function line(h){ return h===COLS.black?'#5E5672':shade(h,-0.38); }
function P(c,fill,f,lw){ c.beginPath(); f(c); c.fillStyle=fill; c.fill(); if(lw!==0){ c.strokeStyle=line(fill.charAt(0)==='#'?fill:'#888888'); c.lineWidth=lw||3; c.lineJoin='round'; c.stroke(); } }
function rr(c,x,y,w,h,r){ c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function star4(c,x,y,r,col){ c.beginPath(); c.moveTo(x,y-r); c.quadraticCurveTo(x,y,x+r,y); c.quadraticCurveTo(x,y,x,y+r); c.quadraticCurveTo(x,y,x-r,y); c.quadraticCurveTo(x,y,x,y-r); c.fillStyle=col||'#FFF6C8'; c.fill(); }
function star5(c,x,y,r,fill,stroke){ c.beginPath(); for(var i=0;i<10;i++){ var a=-Math.PI/2+i*Math.PI/5, rad=i%2?r*0.45:r; c.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad); } c.closePath(); c.fillStyle=fill; c.fill(); if(stroke){ c.strokeStyle=stroke; c.lineWidth=3; c.stroke(); } }
function gem(c,x,y,r){ c.beginPath(); c.moveTo(x-r,y-r*0.3); c.lineTo(x-r*0.55,y-r*0.85); c.lineTo(x+r*0.55,y-r*0.85); c.lineTo(x+r,y-r*0.3); c.lineTo(x,y+r); c.closePath();
  c.fillStyle='#63F2DC'; c.fill(); c.strokeStyle='#0E6E66'; c.lineWidth=2.5; c.stroke(); c.beginPath(); c.moveTo(x-r,y-r*0.3); c.lineTo(x+r,y-r*0.3); c.moveTo(x-r*0.3,y-r*0.3); c.lineTo(x,y+r); c.lineTo(x+r*0.3,y-r*0.3); c.strokeStyle='rgba(14,110,102,.6)'; c.lineWidth=1.5; c.stroke(); }

/* ---------- the model (local units: head top near y=10, feet near y=545, centered on x=0) ---------- */
function legPath(c,side,y0,y1,pad){ var hw=function(y){ return 21-(y-290)*0.028+pad; }, cxl=function(y){ return side*(29-(y-290)*0.01); };
  c.moveTo(cxl(y0)-hw(y0),y0); c.lineTo(cxl(y1)-hw(y1),y1); c.lineTo(cxl(y1)+hw(y1),y1); c.lineTo(cxl(y0)+hw(y0),y0); c.closePath(); }
function torsoPath(c,pad,y1){ var b=y1||300; c.moveTo(-64-pad,142); c.quadraticCurveTo(0,128-pad,64+pad,142); c.quadraticCurveTo(70+pad,190,50+pad,250); c.lineTo(56+pad,b); c.lineTo(-56-pad,b); c.lineTo(-50-pad,250); c.quadraticCurveTo(-70-pad,190,-64-pad,142); c.closePath(); }
function sleeve(c,col,long,w){ [-1,1].forEach(function(sd){ c.beginPath(); c.moveTo(sd*60,150); c.lineTo(sd*(long?86:76),long?318:214); c.strokeStyle=line(col); c.lineWidth=(w||32)+6; c.lineCap='round'; c.stroke(); c.strokeStyle=col; c.lineWidth=w||32; c.stroke(); }); c.lineCap='butt'; }
function arms(c,skin){ [-1,1].forEach(function(sd){ c.beginPath(); c.moveTo(sd*60,152); c.lineTo(sd*86,322); c.strokeStyle=shade(skin,-0.18); c.lineWidth=28; c.lineCap='round'; c.stroke(); c.strokeStyle=skin; c.lineWidth=23; c.stroke(); }); c.lineCap='butt'; }
function hands(c,skin){ [-1,1].forEach(function(sd){ c.beginPath(); c.arc(sd*88,334,14,0,7); c.fillStyle=skin; c.fill(); c.strokeStyle=shade(skin,-0.18); c.lineWidth=3; c.stroke(); }); }
function capPath(c){ c.moveTo(-55,74); c.quadraticCurveTo(-60,2,0,2); c.quadraticCurveTo(60,2,55,74); c.quadraticCurveTo(48,36,14,34); c.quadraticCurveTo(-30,32,-55,74); c.closePath(); }

function hairBack(c,it){ var h=COLS[it.col];
  switch(it.b){
    case 'waves': P(c,h,function(c){ c.moveTo(-58,50); c.bezierCurveTo(-82,140,-86,220,-62,262); c.quadraticCurveTo(0,280,62,262); c.bezierCurveTo(86,220,82,140,58,50); c.closePath(); }); break;
    case 'puff': P(c,h,function(c){ c.arc(0,40,74,0,7); }); break;
    case 'afro': P(c,h,function(c){ c.arc(0,52,84,0,7); }); break;
    case 'pony': P(c,h,function(c){ c.moveTo(34,10); c.bezierCurveTo(100,10,96,120,70,200); c.quadraticCurveTo(60,150,52,90); c.closePath(); }); break;
    case 'updo': P(c,h,function(c){ c.arc(0,-4,30,0,7); }); break;
    case 'bob': P(c,h,function(c){ rr(c,-66,24,132,104,30); }); break;
  } }
function hairFront(c,it){ var h=COLS[it.col];
  switch(it.b){
    case 'mohawk': P(c,shade(h,-0.15),function(c){ capPath(c); },0); c.globalAlpha=1; P(c,h,function(c){ c.moveTo(-14,40); c.quadraticCurveTo(-22,-30,0,-44); c.quadraticCurveTo(22,-30,14,40); c.closePath(); }); return;
    case 'spiky': P(c,h,function(c){ c.moveTo(-56,70); for(var i=0;i<=6;i++){ var x=-56+i*18.7; c.lineTo(x-6,i%2?-2:-26+Math.abs(i-3)*6); c.lineTo(x+4,22); } c.lineTo(56,70); c.quadraticCurveTo(30,30,0,38); c.quadraticCurveTo(-30,30,-56,70); c.closePath(); }); return;
    case 'braids': P(c,h,capPath); [-1,1].forEach(function(sd){ for(var k=0;k<8;k++) P(c,h,function(c){ c.arc(sd*(52+k*1.5),84+k*22,13-k*0.4,0,7); },2); }); return;
    case 'buns': [-1,1].forEach(function(sd){ P(c,h,function(c){ c.arc(sd*42,4,26,0,7); }); }); P(c,h,capPath); return;
    case 'bob': P(c,h,function(c){ c.moveTo(-60,96); c.quadraticCurveTo(-64,0,0,0); c.quadraticCurveTo(64,0,60,96); c.lineTo(46,96); c.lineTo(48,44); c.lineTo(-48,44); c.lineTo(-46,96); c.closePath(); }); return;
    case 'waves': P(c,h,function(c){ c.moveTo(-56,90); c.quadraticCurveTo(-64,0,0,0); c.quadraticCurveTo(64,0,58,90); c.quadraticCurveTo(44,40,8,36); c.quadraticCurveTo(-36,40,-56,90); c.closePath(); }); return;
    case 'afro': P(c,h,function(c){ c.moveTo(-62,60); c.quadraticCurveTo(-62,0,0,0); c.quadraticCurveTo(62,0,62,60); c.quadraticCurveTo(30,30,0,32); c.quadraticCurveTo(-30,30,-62,60); c.closePath(); }); return;
    default: P(c,h,capPath); }
  if(it.b==='crop'){ c.strokeStyle=shade(h,-0.3); c.lineWidth=2; c.beginPath(); c.moveTo(-20,14); c.quadraticCurveTo(0,26,20,12); c.stroke(); } }

function drawTop(c,it,skin){ var col=COLS[it.col], dk=shade(col,-0.2), lt=shade(col,0.35);
  switch(it.b){
    case 'tee': sleeve(c,col,false); P(c,col,function(c){ torsoPath(c,2,300); }); break;
    case 'tank': P(c,col,function(c){ c.moveTo(-46,150); c.lineTo(-30,138); c.lineTo(-22,170); c.quadraticCurveTo(0,182,22,170); c.lineTo(30,138); c.lineTo(46,150); c.quadraticCurveTo(64,200,48,250); c.lineTo(56,300); c.lineTo(-56,300); c.lineTo(-48,250); c.quadraticCurveTo(-64,200,-46,150); c.closePath(); }); break;
    case 'hoodie': P(c,dk,function(c){ c.ellipse(0,140,58,26,0,0,7); }); sleeve(c,col,true,36); P(c,col,function(c){ torsoPath(c,5,314); });
      P(c,dk,function(c){ rr(c,-38,244,76,46,14); },0); c.strokeStyle=lt; c.lineWidth=4; c.beginPath(); c.moveTo(-12,146); c.lineTo(-14,196); c.moveTo(12,146); c.lineTo(14,196); c.stroke(); break;
    case 'jersey': sleeve(c,col,false,40); P(c,col,function(c){ torsoPath(c,4,306); });
      c.strokeStyle='#FFFFFF'; c.lineWidth=6; [-1,1].forEach(function(sd){ c.beginPath(); c.moveTo(sd*70,196); c.lineTo(sd*82,190); c.stroke(); });
      c.fillStyle=it.col==='white'?'#2B2635':'#FFFFFF'; c.font='900 64px Lexend,Inter,sans-serif'; c.textAlign='center'; c.fillText('7',0,248); break;
    case 'puffer': sleeve(c,col,true,42); P(c,col,function(c){ torsoPath(c,12,312); }); c.strokeStyle=dk; c.lineWidth=3; for(var y=176;y<310;y+=30){ c.beginPath(); c.moveTo(-60,y); c.quadraticCurveTo(0,y+6,60,y); c.stroke(); }
      P(c,dk,function(c){ rr(c,-34,128,68,26,12); }); c.strokeStyle=lt; c.lineWidth=3; c.beginPath(); c.moveTo(0,150); c.lineTo(0,310); c.stroke(); break;
    case 'sweater': sleeve(c,col,true,36); P(c,col,function(c){ torsoPath(c,5,306); }); P(c,dk,function(c){ rr(c,-60,290,120,18,6); },0);
      c.strokeStyle=lt; c.lineWidth=5; c.beginPath(); for(var x=-60;x<=60;x+=15){ c.lineTo(x,(x/15)%2?196:212); } c.stroke(); break;
    case 'blazer': sleeve(c,col,true,34); P(c,col,function(c){ torsoPath(c,4,312); }); P(c,'#F3EFE8',function(c){ c.moveTo(-22,136); c.lineTo(22,136); c.lineTo(0,220); c.closePath(); },2);
      P(c,dk,function(c){ c.moveTo(-24,134); c.lineTo(0,222); c.lineTo(-34,190); c.closePath(); c.moveTo(24,134); c.lineTo(0,222); c.lineTo(34,190); c.closePath(); },0);
      c.fillStyle=lt; [244,276].forEach(function(y){ c.beginPath(); c.arc(0,y,5,0,7); c.fill(); }); break;
    case 'flannel': sleeve(c,col,true,34); P(c,col,function(c){ torsoPath(c,4,310); }); c.save(); c.beginPath(); torsoPath(c,4,310); c.clip();
      c.strokeStyle='rgba(0,0,0,.28)'; c.lineWidth=8; for(var i=-60;i<=60;i+=30){ c.beginPath(); c.moveTo(i,130); c.lineTo(i,320); c.stroke(); } for(var j=160;j<320;j+=34){ c.beginPath(); c.moveTo(-80,j); c.lineTo(80,j); c.stroke(); }
      c.restore(); c.strokeStyle=dk; c.lineWidth=3; c.beginPath(); c.moveTo(0,140); c.lineTo(0,310); c.stroke(); break;
    case 'moto': sleeve(c,col,true,34); P(c,col,function(c){ torsoPath(c,4,304); }); c.strokeStyle='#C9C4D6'; c.lineWidth=4; c.beginPath(); c.moveTo(-8,138); c.lineTo(14,300); c.stroke();
      P(c,dk,function(c){ c.moveTo(-36,140); c.lineTo(-8,138); c.lineTo(-30,196); c.closePath(); c.moveTo(36,140); c.lineTo(14,140); c.lineTo(36,190); c.closePath(); });
      c.fillStyle='#D8D3E4'; [[-44,160],[46,160],[-50,286],[50,286]].forEach(function(p){ c.beginPath(); c.arc(p[0],p[1],4,0,7); c.fill(); }); break;
    case 'gown': P(c,col,function(c){ c.moveTo(-44,150); c.quadraticCurveTo(0,166,44,150); c.quadraticCurveTo(56,200,44,250); c.bezierCurveTo(80,330,120,440,134,540); c.quadraticCurveTo(0,560,-134,540); c.bezierCurveTo(-120,440,-80,330,-44,250); c.quadraticCurveTo(-56,200,-44,150); c.closePath(); });
      c.strokeStyle=dk; c.lineWidth=3; [-60,0,60].forEach(function(x){ c.beginPath(); c.moveTo(x*0.3,262); c.quadraticCurveTo(x*0.8,400,x*1.4,546); c.stroke(); }); P(c,lt,function(c){ rr(c,-46,244,92,14,7); },0); break;
    case 'sundress': c.strokeStyle=col; c.lineWidth=6; [-1,1].forEach(function(sd){ c.beginPath(); c.moveTo(sd*26,140); c.lineTo(sd*34,172); c.stroke(); });
      P(c,col,function(c){ c.moveTo(-46,168); c.quadraticCurveTo(0,182,46,168); c.quadraticCurveTo(56,210,46,250); c.lineTo(104,420); c.quadraticCurveTo(0,436,-104,420); c.lineTo(-46,250); c.quadraticCurveTo(-56,210,-46,168); c.closePath(); });
      c.fillStyle=lt; for(var d=0;d<14;d++){ c.beginPath(); c.arc(-70+(d%5)*35+(Math.floor(d/5)%2)*17,280+Math.floor(d/5)*44,6,0,7); c.fill(); } break;
    case 'hero': [-1,1].forEach(function(sd){ P(c,col,function(c){ legPath(c,sd,280,522,3); }); }); sleeve(c,col,true,30); P(c,col,function(c){ torsoPath(c,3,306); });
      P(c,'#F2C14E',function(c){ c.arc(0,200,30,0,7); }); star5(c,0,200,20,col); P(c,'#F2C14E',function(c){ rr(c,-58,268,116,18,6); }); break;
    case 'cloak':
      P(c,col,function(c){ c.moveTo(-60,140); c.quadraticCurveTo(0,124,60,140); c.lineTo(120,540); c.quadraticCurveTo(0,556,-120,540); c.closePath(); });
      P(c,dk,function(c){ c.moveTo(-14,150); c.lineTo(14,150); c.lineTo(34,546); c.lineTo(-34,546); c.closePath(); },0);
      c.fillStyle='#F2C14E'; c.beginPath(); c.arc(0,150,9,0,7); c.fill(); break;
  }
  if(it.b!=='cloak'&&it.b!=='tank'&&it.b!=='sundress'&&it.b!=='gown'){ c.fillStyle=skin; c.beginPath(); c.moveTo(-18,134); c.quadraticCurveTo(0,162,18,134); c.closePath(); c.fill(); }
}
function drawBottom(c,it){ var col=COLS[it.col], dk=shade(col,-0.22), lt=shade(col,0.35), Lg=function(y1,pad){ [-1,1].forEach(function(sd){ P(c,col,function(c){ legPath(c,sd,276,y1,pad); }); }); P(c,col,function(c){ c.moveTo(-58,268); c.lineTo(58,268); c.lineTo(60,330); c.lineTo(-60,330); c.closePath(); }); };
  switch(it.b){
    case 'jeans': Lg(522,4); c.strokeStyle=lt; c.lineWidth=2; c.setLineDash([6,5]); [-1,1].forEach(function(sd){ c.beginPath(); c.moveTo(sd*44,300); c.lineTo(sd*42,515); c.stroke(); }); c.setLineDash([]); P(c,dk,function(c){ rr(c,-58,266,116,12,4); },0); break;
    case 'shorts': Lg(384,6); P(c,dk,function(c){ rr(c,-58,266,116,10,4); },0); break;
    case 'joggers': Lg(512,5); [-1,1].forEach(function(sd){ P(c,dk,function(c){ rr(c,sd*29-20,506,40,16,6); },0); }); c.strokeStyle='#FFFFFF'; c.lineWidth=4; [-1,1].forEach(function(sd){ c.beginPath(); c.moveTo(sd*56,290); c.lineTo(sd*48,505); c.stroke(); }); break;
    case 'skirt': P(c,col,function(c){ c.moveTo(-54,268); c.lineTo(54,268); c.lineTo(88,412); c.quadraticCurveTo(0,424,-88,412); c.closePath(); }); c.strokeStyle=dk; c.lineWidth=3; [-40,-14,14,40].forEach(function(x){ c.beginPath(); c.moveTo(x*0.7,276); c.lineTo(x*1.15,414); c.stroke(); }); break;
    case 'cargo': Lg(522,8); [-1,1].forEach(function(sd){ P(c,dk,function(c){ rr(c,sd*40-16,370,32,40,5); }); }); break;
    case 'snow': Lg(522,13); [-1,1].forEach(function(sd){ P(c,dk,function(c){ rr(c,sd*29-22,392,44,34,10); },0); }); P(c,dk,function(c){ rr(c,-62,264,124,14,5); },0); break;
    case 'slacks': Lg(522,3); c.strokeStyle=dk; c.lineWidth=2.5; [-1,1].forEach(function(sd){ c.beginPath(); c.moveTo(sd*29,300); c.lineTo(sd*27,520); c.stroke(); }); P(c,'#2B2635',function(c){ rr(c,-58,266,116,10,3); },0); break;
    case 'pjs': Lg(522,7); c.save(); c.beginPath(); [-1,1].forEach(function(sd){ legPath(c,sd,276,522,7); }); c.rect(-60,268,120,62); c.clip(); c.fillStyle=lt;
      for(var y=280;y<520;y+=26) for(var x=-70;x<70;x+=24){ c.beginPath(); c.arc(x+((y/26)%2)*12,y,4.5,0,7); c.fill(); } c.restore(); break;
    case 'tutu': for(var k=2;k>=0;k--) P(c,k%2?lt:col,function(c){ var w=100-k*12, y=356-k*24; c.moveTo(-50,266); c.lineTo(50,266); c.lineTo(w,y); for(var i=0;i<=8;i++){ var x=w-i*(2*w/8); c.quadraticCurveTo(x+w/8,y+18,x,y); } c.closePath(); }); break;
    case 'leggings': Lg(518,1); c.strokeStyle=shade(col,0.45); c.lineWidth=5; [-1,1].forEach(function(sd){ for(var y=320;y<510;y+=28){ c.beginPath(); c.moveTo(sd*29-20,y); c.lineTo(sd*29+20,y); c.stroke(); } }); break;
  } }
function drawShoes(c,it,skin){ var col=COLS[it.col], dk=shade(col,-0.25), lt=shade(col,0.4);
  [-1,1].forEach(function(sd){ var x=sd*29, fx2=x+sd*8;
    switch(it.b){
      case 'sneakers': P(c,col,function(c){ c.ellipse(fx2,530,30,16,0,0,7); }); P(c,'#F3EFE8',function(c){ rr(c,fx2-32,536,64,10,5); },2); c.strokeStyle=lt; c.lineWidth=3; c.beginPath(); c.moveTo(fx2-10,522); c.lineTo(fx2+8,520); c.stroke(); break;
      case 'hightops': P(c,col,function(c){ c.moveTo(x-18,486); c.lineTo(x+18,486); c.lineTo(fx2+30,528); c.lineTo(fx2+30,540); c.lineTo(fx2-30,540); c.lineTo(fx2-28,526); c.closePath(); }); P(c,'#F3EFE8',function(c){ rr(c,fx2-32,536,64,10,5); },2); P(c,'#F3EFE8',function(c){ c.arc(fx2+sd*18,532,8,0,7); },0); break;
      case 'boots': P(c,col,function(c){ c.moveTo(x-20,446); c.lineTo(x+20,446); c.lineTo(x+18,516); c.lineTo(fx2+30,528); c.lineTo(fx2+30,544); c.lineTo(fx2-28,544); c.lineTo(x-18,516); c.closePath(); }); P(c,dk,function(c){ rr(c,x-22,440,44,12,4); },0); break;
      case 'sandals': P(c,skin,function(c){ c.ellipse(fx2,530,26,13,0,0,7); },2); P(c,dk,function(c){ rr(c,fx2-30,538,60,8,4); },0); c.strokeStyle=col; c.lineWidth=6; c.beginPath(); c.moveTo(fx2-20,526); c.lineTo(fx2+18,522); c.moveTo(x-12,516); c.lineTo(x+12,516); c.stroke(); break;
      case 'oxfords': P(c,col,function(c){ c.moveTo(x-18,516); c.lineTo(x+18,516); c.quadraticCurveTo(fx2+40,524,fx2+30,542); c.lineTo(fx2-26,542); c.closePath(); }); c.strokeStyle=lt; c.lineWidth=3; c.beginPath(); c.moveTo(fx2-6,524); c.lineTo(fx2+16,528); c.stroke(); break;
      case 'slippers': P(c,col,function(c){ c.ellipse(fx2,530,34,18,0,0,7); }); P(c,lt,function(c){ c.ellipse(fx2,520,24,9,0,0,7); },0); P(c,'#FFFFFF',function(c){ c.arc(fx2+sd*14,516,8,0,7); },0); break;
      case 'rain': P(c,col,function(c){ c.moveTo(x-22,430); c.lineTo(x+22,430); c.lineTo(x+20,514); c.lineTo(fx2+30,528); c.lineTo(fx2+30,544); c.lineTo(fx2-28,544); c.lineTo(x-20,514); c.closePath(); }); c.strokeStyle='rgba(255,255,255,.55)'; c.lineWidth=4; c.beginPath(); c.moveTo(x-10,440); c.lineTo(x-10,500); c.stroke(); break;
      case 'skates': P(c,col,function(c){ c.moveTo(x-18,476); c.lineTo(x+18,476); c.lineTo(fx2+30,526); c.lineTo(fx2+30,540); c.lineTo(fx2-28,540); c.lineTo(fx2-26,520); c.closePath(); }); P(c,'#F3EFE8',function(c){ rr(c,fx2-30,538,60,6,3); },2);
        [-16,16].forEach(function(o){ P(c,'#FFD23F',function(c){ c.arc(fx2+o,550,8,0,7); }); }); break;
      case 'platform': P(c,col,function(c){ c.moveTo(x-20,452); c.lineTo(x+20,452); c.lineTo(x+18,512); c.lineTo(fx2+30,520); c.lineTo(fx2+30,532); c.lineTo(fx2-28,532); c.lineTo(x-18,512); c.closePath(); }); P(c,'#2B2635',function(c){ rr(c,fx2-32,530,64,20,5); },2); break;
      case 'heels': P(c,col,function(c){ c.moveTo(x-16,516); c.lineTo(x+14,516); c.quadraticCurveTo(fx2+36,522,fx2+32,536); c.lineTo(fx2-14,536); c.lineTo(fx2-22,526); c.closePath(); }); P(c,dk,function(c){ rr(c,fx2-24,526,7,22,2); },0); break;
    } }); }
function drawExtra(c,it,back){ var col=COLS[it.col], dk=shade(col,-0.25), lt=shade(col,0.4);
  if(back){ if(it.b==='pack') P(c,col,function(c){ rr(c,-84,150,168,150,30); });
    if(it.b==='cape') P(c,col,function(c){ c.moveTo(-64,140); c.lineTo(64,140); c.bezierCurveTo(110,300,120,420,128,530); c.quadraticCurveTo(0,548,-128,530); c.bezierCurveTo(-120,420,-110,300,-64,140); c.closePath(); });
    return; }
  switch(it.b){
    case 'cap': P(c,col,function(c){ c.moveTo(-54,40); c.quadraticCurveTo(-54,-8,0,-8); c.quadraticCurveTo(54,-8,54,40); c.closePath(); }); P(c,dk,function(c){ c.moveTo(0,40); c.lineTo(84,40); c.quadraticCurveTo(84,52,60,52); c.lineTo(0,50); c.closePath(); }); P(c,lt,function(c){ c.arc(0,-6,6,0,7); },0); break;
    case 'shades': P(c,col,function(c){ rr(c,-44,52,38,24,10); rr(c,6,52,38,24,10); }); c.strokeStyle=line(col); c.lineWidth=4; c.beginPath(); c.moveTo(-6,60); c.lineTo(6,60); c.moveTo(-44,58); c.lineTo(-54,54); c.moveTo(44,58); c.lineTo(54,54); c.stroke();
      c.strokeStyle='rgba(255,255,255,.6)'; c.lineWidth=3; c.beginPath(); c.moveTo(-36,58); c.lineTo(-28,58); c.moveTo(14,58); c.lineTo(22,58); c.stroke(); break;
    case 'beanie': P(c,col,function(c){ c.moveTo(-56,40); c.quadraticCurveTo(-56,-16,0,-16); c.quadraticCurveTo(56,-16,56,40); c.closePath(); }); P(c,dk,function(c){ rr(c,-58,26,116,22,8); }); P(c,lt,function(c){ c.arc(0,-20,13,0,7); }); break;
    case 'crown': P(c,col,function(c){ c.moveTo(-38,22); c.lineTo(-44,-24); c.lineTo(-22,0); c.lineTo(0,-34); c.lineTo(22,0); c.lineTo(44,-24); c.lineTo(38,22); c.closePath(); }); [[-22,10,'#FF6CB3'],[0,8,'#4C84F5'],[22,10,'#45C35C']].forEach(function(j){ P(c,j[2],function(c){ c.arc(j[0],j[1],5,0,7); },0); }); break;
    case 'witch': P(c,col,function(c){ c.ellipse(0,24,92,16,0,0,7); }); P(c,col,function(c){ c.moveTo(-44,22); c.quadraticCurveTo(-10,-60,6,-108); c.quadraticCurveTo(30,-112,36,-92); c.quadraticCurveTo(20,-80,24,-40); c.lineTo(44,22); c.closePath(); }); P(c,'#FFD23F',function(c){ rr(c,-42,6,86,12,3); },0); break;
    case 'phones': c.strokeStyle=line(col); c.lineWidth=12; c.beginPath(); c.arc(0,58,60,Math.PI*1.08,Math.PI*1.92); c.stroke(); c.strokeStyle=col; c.lineWidth=8; c.stroke(); [-1,1].forEach(function(sd){ P(c,col,function(c){ rr(c,sd*60-15,44,30,44,12); }); P(c,lt,function(c){ c.arc(sd*60,66,6,0,7); },0); }); break;
    case 'scarf': P(c,col,function(c){ rr(c,-40,116,80,30,14); }); P(c,col,function(c){ c.moveTo(16,136); c.lineTo(42,136); c.lineTo(50,248); c.lineTo(26,250); c.closePath(); }); c.strokeStyle=dk; c.lineWidth=4; for(var y=160;y<248;y+=22){ c.beginPath(); c.moveTo(20+(y-136)*0.08,y); c.lineTo(44+(y-136)*0.06,y); c.stroke(); } break;
    case 'pack': [-1,1].forEach(function(sd){ P(c,dk,function(c){ c.moveTo(sd*30,140); c.lineTo(sd*44,140); c.lineTo(sd*52,262); c.lineTo(sd*40,262); c.closePath(); }); }); break;
    case 'bow': P(c,col,function(c){ c.moveTo(30,2); c.lineTo(-4,-20); c.lineTo(-2,22); c.closePath(); c.moveTo(30,2); c.lineTo(64,-20); c.lineTo(62,22); c.closePath(); }); P(c,dk,function(c){ c.arc(30,2,9,0,7); }); break;
    case 'cape': P(c,'#F2C14E',function(c){ c.arc(-30,146,8,0,7); c.moveTo(38,146); c.arc(30,146,8,0,7); }); break;
    case 'bucket': P(c,col,function(c){ c.moveTo(-44,26); c.quadraticCurveTo(-44,-12,0,-12); c.quadraticCurveTo(44,-12,44,26); c.closePath(); }); P(c,dk,function(c){ c.moveTo(-46,24); c.lineTo(46,24); c.lineTo(72,46); c.lineTo(-72,46); c.closePath(); }); break;
  } }
/* a hat sits on the hair: anything of the hair above the hat line (buns, updos, spikes, the top of an afro) tucks under it */
var HATY={cap:36,beanie:32,bucket:22,witch:20};
function underHat(c,ex,f){ var y=ex&&HATY[ex.b]; if(y==null) return f(); c.save(); c.beginPath(); c.rect(-300,y,600,800); c.clip(); f(); c.restore(); }
function sparkles(c,it){ var pts={hair:[[-40,20],[44,60],[0,-6]],top:[[-40,190],[40,250],[0,300]],bottom:[[-30,330],[34,430],[-24,480]],shoes:[[-50,512],[50,520],[0,500]],extra:[[-30,0],[40,40],[0,150]]}[it.s];
  if(it.full) pts=[[-40,190],[60,400],[-70,480]]; pts.forEach(function(p,i){ star4(c,p[0],p[1],10+i*2,'#FFF3B0'); }); }
/* the whole model; f = {slot: item} (missing slots show the plain base layer), opt.ghost = a faint mannequin for the rack cards */
function drawModel(c,f,skin,opt){ opt=opt||{}; var g=opt.ghost, hair=f.hair, top=f.top, bot=f.bottom, sh=f.shoes, ex=f.extra;
  if(g){ c.save(); c.globalAlpha=0.16; skin='#C9B8F0'; }
  if(!g){ if(top&&top.b==='cloak') P(c,shade(COLS[top.col],-0.2),function(c){ c.ellipse(0,74,76,88,0,0,7); }); if(hair) underHat(c,ex,function(){ hairBack(c,hair); }); if(ex) drawExtra(c,ex,true); }
  [-1,1].forEach(function(sd){ P(c,skin,function(c){ legPath(c,sd,280,522,0); },2); });
  if(!sh||g) [-1,1].forEach(function(sd){ P(c,skin,function(c){ c.ellipse(sd*37,528,24,12,0,0,7); },2); });
  arms(c,skin); P(c,skin,function(c){ rr(c,-15,96,30,46,10); },0); P(c,skin,function(c){ torsoPath(c,0,300); },2);
  P(c,skin,function(c){ c.ellipse(0,64,52,58,0,0,7); },2);
  if(g){ c.restore(); c.save(); if(hair){ hairBack(c,hair); hairFront(c,hair); } if(ex){ drawExtra(c,ex,true); drawExtra(c,ex,false); } if(top) drawTop(c,top,'rgba(0,0,0,0)'); if(bot) drawBottom(c,bot); if(sh) drawShoes(c,sh,'#E8C7A8');
    var it=hair||top||bot||sh||ex; if(it&&it.rare) sparkles(c,it); c.restore(); return; }
  /* face */
  c.fillStyle='#2A1E26'; [-1,1].forEach(function(sd){ c.beginPath(); c.ellipse(sd*18,68,5.5,7,0,0,7); c.fill(); });
  c.fillStyle='#FFFFFF'; [-1,1].forEach(function(sd){ c.beginPath(); c.arc(sd*18+2,65,2,0,7); c.fill(); });
  c.fillStyle='rgba(255,110,140,.28)'; [-1,1].forEach(function(sd){ c.beginPath(); c.ellipse(sd*32,86,9,5,0,0,7); c.fill(); });
  c.strokeStyle='#5A2E3A'; c.lineWidth=3; c.lineCap='round'; c.beginPath(); c.arc(0,84,11,0.25,Math.PI-0.25); c.stroke(); c.lineCap='butt';
  /* base layer under anything not chosen yet */
  var full=top&&top.full;
  if(!bot&&!full){ [-1,1].forEach(function(sd){ P(c,'#4A4362',function(c){ legPath(c,sd,276,372,4); }); }); P(c,'#4A4362',function(c){ c.moveTo(-58,268); c.lineTo(58,268); c.lineTo(60,330); c.lineTo(-60,330); c.closePath(); }); }
  var tall=sh&&['boots','rain','platform','skates'].indexOf(sh.b)>=0;   // tall boots go over the pants
  if(sh&&!tall) drawShoes(c,sh,skin);
  if(bot) drawBottom(c,bot);
  if(tall) drawShoes(c,sh,skin);
  if(top) drawTop(c,top,skin); else { sleeve(c,'#5B5478',false,30); P(c,'#5B5478',function(c){ torsoPath(c,1,298); }); c.fillStyle=skin; c.beginPath(); c.moveTo(-18,134); c.quadraticCurveTo(0,158,18,134); c.closePath(); c.fill(); }
  hands(c,skin);
  if(ex&&ex.b==='pack') drawExtra(c,ex,false);
  if(hair) underHat(c,ex,function(){ hairFront(c,hair); }); else P(c,'#3B3450',capPath,0);   // no hair chosen yet: a plain wrap
  if(ex&&ex.b!=='pack') drawExtra(c,ex,false);
  [hair,top,bot,sh,ex].forEach(function(it){ if(it&&it.rare) sparkles(c,it); }); }

/* ---------- layout ---------- */
var MX=236, TABY=128, TABH=64, GX=478, GY=208, CW=276, CH=164, GAP=12;
var WALKB={x:36,y:820,w:400,h:92}, SKIN={y:774};
function cardRect(i){ return {x:GX+(i%2)*(CW+GAP), y:GY+Math.floor(i/2)*(CH+GAP), w:CW, h:CH}; }
function tabRect(k){ var w=(W-GX-20-4*8)/5; return {x:GX+k*(w+8), y:TABY, w:w, h:TABH}; }
function skinRect(k){ return {x:MX-6*58/2+k*58+4, y:SKIN.y, w:50, h:34}; }
var MODEL={ox:170,oy:40,w:340,h:610};
var modelCv=document.createElement('canvas'); modelCv.width=MODEL.w; modelCv.height=MODEL.h;
function renderFit(cvs,fit,skin){ var c=cvs.getContext('2d'); c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,MODEL.w,MODEL.h); c.setTransform(1,0,0,1,MODEL.ox,MODEL.oy);
  var f={}; SLOTS.forEach(function(s,k){ f[s]=fit[k]; }); drawModel(c,f,SKINS[skin]); c.setTransform(1,0,0,1,0,0); }
function renderModel(fit){ renderFit(modelCv,fit||SLOTS.map(worn),S.skin); }
var rivalsCv=null;
function rivalCanvases(){ if(rivalsCv) return rivalsCv; rivalsCv=S.walk.rivals.map(function(v){ var b=document.createElement('canvas'); b.width=MODEL.w; b.height=MODEL.h; renderFit(b,v.fit,v.skin); return b; }); return rivalsCv; }

function makeBgDress(){ var b=document.createElement('canvas'); b.width=W; b.height=H; var c=b.getContext('2d');
  var g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#1E1028'); g.addColorStop(1,'#120A1A'); c.fillStyle=g; c.fillRect(0,0,W,H);
  var sp=c.createRadialGradient(MX,600,40,MX,600,330); sp.addColorStop(0,'rgba(255,108,179,.20)'); sp.addColorStop(1,'rgba(255,108,179,0)'); c.fillStyle=sp; c.fillRect(0,120,470,700);
  /* mirror arch with bulbs */
  c.strokeStyle='#4B2E5E'; c.lineWidth=10; c.beginPath(); c.moveTo(56,760); c.lineTo(56,450); c.arc(MX,450,180,Math.PI,0); c.lineTo(416,760); c.stroke();
  for(var i=0;i<=12;i++){ var a=Math.PI+i*Math.PI/12, x=MX+Math.cos(a)*180, y=450+Math.sin(a)*180; c.fillStyle='#FFE6A8'; c.beginPath(); c.arc(x,y,7,0,7); c.fill(); c.fillStyle='rgba(255,230,168,.18)'; c.beginPath(); c.arc(x,y,14,0,7); c.fill(); }
  c.fillStyle='rgba(255,255,255,.05)'; c.beginPath(); c.ellipse(MX,736,150,22,0,0,7); c.fill();
  /* rack panel */
  c.fillStyle='#180D22'; c.beginPath(); rr(c,GX-12,TABY-14,W-GX+2,H-TABY+2,22); c.fill(); c.strokeStyle='#3A2450'; c.lineWidth=3; c.stroke();
  c.strokeStyle='#C9A4E8'; c.lineWidth=6; c.lineCap='round'; c.beginPath(); c.moveTo(GX+8,TABY-14); c.lineTo(W-26,TABY-14); c.stroke(); c.lineCap='butt';
  return b; }
function makeBgRun(){ var b=document.createElement('canvas'); b.width=W; b.height=H; var c=b.getContext('2d');
  var g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#24112F'); g.addColorStop(1,'#0E0715'); c.fillStyle=g; c.fillRect(0,0,W,H);
  /* backdrop */
  c.fillStyle='#2E1840'; c.fillRect(197,40,660,250); c.strokeStyle='#FF6CB3'; c.lineWidth=6; c.strokeRect(197,40,660,250);
  /* catwalk in perspective */
  c.fillStyle='#3A2150'; c.beginPath(); c.moveTo(430,290); c.lineTo(624,290); c.lineTo(930,760); c.lineTo(124,760); c.closePath(); c.fill();
  var cg=c.createLinearGradient(0,290,0,760); cg.addColorStop(0,'rgba(255,108,179,.05)'); cg.addColorStop(1,'rgba(255,108,179,.22)'); c.fillStyle=cg; c.fill();
  c.strokeStyle='#FFD7EC'; c.lineWidth=4; c.beginPath(); c.moveTo(430,290); c.lineTo(124,760); c.moveTo(624,290); c.lineTo(930,760); c.stroke();
  for(var i=0;i<9;i++){ var t=i/8, y=290+t*t*470, xl=430-(430-124)*t*t, xr=624+(930-624)*t*t; [xl,xr].forEach(function(x){ c.fillStyle='#FFE6A8'; c.beginPath(); c.arc(x,y,3+t*6,0,7); c.fill(); }); }
  /* crowd silhouettes */
  for(var r=0;r<3;r++) for(var k=0;k<7;k++){ [1,-1].forEach(function(sd){ var x=sd>0?20+k*28+r*14:W-20-k*28-r*14, y=420+r*90+k*40, s=0.8+r*0.25;
    if(sd>0&&x>110+(y-300)*0.0) {} c.fillStyle=['#2A1838','#331D44','#3C2250'][r]; c.beginPath(); c.arc(x,y,16*s,0,7); c.fill(); c.beginPath(); c.ellipse(x,y+40*s,26*s,28*s,0,Math.PI,0); c.fill(); }); }
  return b; }
function makeJudges(){ var b=document.createElement('canvas'); b.width=W; b.height=180; var c=b.getContext('2d'), J=[['STYLE','#FF6CB3',{s:'hair',b:'updo',col:'black'},{s:'extra',b:'shades',col:'pink'}],['COLOR','#FFD23F',{s:'hair',b:'afro',col:'purple'},null],['GLAM','#3FE6CC',{s:'hair',b:'waves',col:'gold'},{s:'extra',b:'crown',col:'gold'}]];
  c.fillStyle='#1A0E24'; c.fillRect(0,0,W,180); c.fillStyle='#FF6CB3'; c.fillRect(0,0,W,5);
  J.forEach(function(j,k){ var x=60+k*335; c.save(); c.translate(x+44,26); c.scale(0.5,0.5); drawModel(c,{hair:j[2],top:{s:'top',b:'blazer',col:k===1?'teal':'black'},extra:j[3]},SKINS[[1,4,2][k]]); c.restore();
    c.fillStyle='#1A0E24'; c.fillRect(x-10,124,330,60); c.fillStyle=j[1]; c.font=FONT(30); c.textAlign='left'; c.fillText(j[0],x+110,56); });
  return b; }
function makeThemeCv(){ var b=document.createElement('canvas'); b.width=W; b.height=112; var c=b.getContext('2d'), th=theme();
  c.fillStyle='#24122F'; c.beginPath(); rr(c,14,10,W-28,96,20); c.fill(); c.strokeStyle='#FF6CB3'; c.lineWidth=3; c.stroke();
  c.textAlign='left'; c.fillStyle='#C9A4E8'; c.font=BFONT(800,18); c.fillText('LOOK '+S.look+' · THEME',36,42);
  c.fillStyle='#FFFFFF'; c.font=FONT(46); c.fillText(th.name,34,92);
  var x=W-36; c.textAlign='right';
  th.cols.slice().reverse().forEach(function(cn){ c.fillStyle=COLS[cn]; c.beginPath(); c.arc(x-16,70,16,0,7); c.fill(); c.strokeStyle='#FFFFFF'; c.lineWidth=2.5; c.stroke(); x-=40; });
  c.fillStyle='#C9A4E8'; c.font=BFONT(800,18); c.fillText('COLORS',W-36,38);
  x-=14; th.tags.slice().reverse().forEach(function(t){ c.font=BFONT(800,24); var w=c.measureText(t.toUpperCase()).width+28; c.fillStyle=TAGS[t]; c.beginPath(); rr(c,x-w,50,w,40,20); c.fill(); c.fillStyle='#1A0E24'; c.textAlign='center'; c.fillText(t.toUpperCase(),x-w/2,79); c.textAlign='right'; x-=w+10; });
  c.fillStyle='#C9A4E8'; c.font=BFONT(800,18); c.fillText('STYLES',x+10+ (0),38);
  return b; }
var FOCUS={hair:[-96,-30,192,300],top:[-112,110,224,232],full:[-140,110,280,450],bottom:[-110,256,220,296],shoes:[-80,420,160,140],head:[-80,-44,160,170],tall:[-100,-120,200,240],face:[-66,20,132,100],scarf:[-80,96,160,170],pack:[-100,120,200,200],cape:[-140,120,280,430]};
function card(s,i){ var key=s+i; if(cards[key]) return cards[key]; var it=S.rack[s][i], b=document.createElement('canvas'); b.width=CW; b.height=CH; var c=b.getContext('2d');
  c.fillStyle=it.rare?'#2F1C3C':'#24162F'; c.beginPath(); rr(c,0,0,CW,CH,16); c.fill();
  c.fillStyle='#3A2A4A'; c.beginPath(); rr(c,8,8,120,CH-16,12); c.fill();
  var fb=it.s==='extra'?(['scarf','pack','cape'].indexOf(it.b)>=0?FOCUS[it.b]:it.b==='witch'?FOCUS.tall:it.b==='shades'?FOCUS.face:FOCUS.head):it.full?FOCUS.full:FOCUS[it.s], k=Math.min(110/fb[2],(CH-26)/fb[3]);
  c.save(); c.beginPath(); rr(c,8,8,120,CH-16,12); c.clip(); c.translate(68-(fb[0]+fb[2]/2)*k, CH/2-(fb[1]+fb[3]/2)*k); c.scale(k,k); var f={}; f[s]=it; drawModel(c,f,'#000',{ghost:1}); c.restore();
  var bn=base(it)[1], fs=28; c.textAlign='left'; c.fillStyle='#FFFFFF'; do{ c.font=FONT(fs); fs--; }while(c.measureText(bn).width>CW-148&&fs>16); c.fillText(bn,138,40);
  c.fillStyle=COLS[it.col]; c.beginPath(); c.arc(152,78,12,0,7); c.fill(); c.strokeStyle='#FFFFFF'; c.lineWidth=2; c.stroke(); c.fillStyle='#E6DAF2'; c.font=BFONT(700,20); c.fillText(cap1(it.col),172,85);
  if(it.rare){ c.fillStyle='#FFD23F'; c.beginPath(); rr(c,14,CH-38,108,24,12); c.fill(); c.fillStyle='#2A1A00'; c.font=BFONT(800,14); c.textAlign='center'; c.fillText('✦ DESIGNER',68,CH-21); }
  cards[key]=b; return b; }

/* ---------- draw ---------- */
function draw(){ var c=cx; if(!bgDress){ bgDress=makeBgDress(); bgRun=makeBgRun(); judgesCv=makeJudges(); }
  if(!S.rack){ c.drawImage(bgDress,0,0); return; }
  if(S.walk) return drawRun(c);
  /* everything but the model and the sparkles is drawn into one layer, and only redrawn when something on it changes (slow Chromebooks) */
  var key=[S.look,S.tab,S.cur,hover,hoverT,hoverW,S.gems,S.spent,S.skin,S.buff.spot,Math.ceil(S.buff.tip),JSON.stringify(S.fit),Object.keys(S.own).join(),S.started&&!S.over].join('|');
  if(key!==layerKey||!themeCv){ layerKey=key; drawLayer(layerCv.getContext('2d')); }
  c.drawImage(layerCv,0,0);
  if(modelDirty){ renderModel(); modelDirty=false; }
  var bob=Math.sin(AT*2)*3, K=0.8; c.drawImage(modelCv,MX-MODEL.ox*K,282+bob,MODEL.w*K,MODEL.h*K);
  if(S.started&&!S.over&&S.gems<CHEAP){ c.fillStyle='rgba(18,10,26,.9)'; c.beginPath(); rr(c,34,690,404,64,18); c.fill(); c.strokeStyle='#63F2DC'; c.lineWidth=3; c.stroke();
    c.fillStyle='#FFFFFF'; c.font=FONT(25); c.textAlign='center'; c.fillText('Answer a question for gems',MX+16,731); gem(c,62,720,14); }
  fxDraw(c); }
var layerCv=document.createElement('canvas'), layerKey=''; layerCv.width=W; layerCv.height=H;
function drawLayer(c){ c.drawImage(bgDress,0,0); if(!themeCv) themeCv=makeThemeCv(); c.drawImage(themeCv,0,0);
  /* judges' notes and the client's twist, with a live check mark */
  c.fillStyle='#1E1028'; c.beginPath(); rr(c,18,124,436,148,18); c.fill(); c.strokeStyle='#4B2E5E'; c.lineWidth=3; c.stroke();
  c.textAlign='left'; c.font=BFONT(800,16); c.fillStyle='#C9A4E8'; c.fillText("JUDGES' SECRET NOTES  (+1 STAR EACH)",34,148);
  var NC=['#FF6CB3','#FFD23F','#3FE6CC'], NN=['STYLE','COLOR','GLAM'];
  S.notes.forEach(function(n,k){ var y=176+k*28, ok=noteOK(n); c.font=BFONT(800,19); c.fillStyle=NC[k]; c.fillText(NN[k],34,y); c.fillStyle=ok?'#9BF5B0':'#F3EAFB'; c.font=BFONT(600,19); c.fillText(n.txt,112,y); if(ok){ c.fillStyle='#4ADE80'; c.font=BFONT(900,20); c.textAlign='right'; c.fillText('✓',440,y); c.textAlign='left'; } });
  var tok=noteOK(S.twist); c.font=BFONT(800,19); c.fillStyle='#FFD23F'; c.fillText('TWIST',34,262); c.fillStyle=tok?'#9BF5B0':'#FFF1C2'; c.font=BFONT(600,19);
  c.fillText(S.twist.txt+(S.twist.k==='budget'?' ('+S.spent+' spent)':'')+'  +3',112,262); if(tok){ c.fillStyle='#4ADE80'; c.font=BFONT(900,20); c.textAlign='right'; c.fillText('✓',440,262); c.textAlign='left'; }
  /* skin tones */
  SKINS.forEach(function(sk,k){ var r=skinRect(k); c.fillStyle=sk; c.beginPath(); rr(c,r.x,r.y,r.w,r.h,12); c.fill(); if(k===S.skin){ c.strokeStyle='#FFFFFF'; c.lineWidth=4; c.stroke(); } });
  /* walk button */
  var n=pieces(), ok=n>=3, hv=hoverW||S.cur===8; c.fillStyle=ok?'#FF6CB3':'#2E1E3A'; c.beginPath(); rr(c,WALKB.x,WALKB.y,WALKB.w,WALKB.h,20); c.fill();
  if(ok){ c.fillStyle='rgba(0,0,0,.25)'; c.fillRect(WALKB.x+20,WALKB.y+WALKB.h-8,WALKB.w-40,0); }
  if(hv){ c.strokeStyle='#FFD23F'; c.lineWidth=5; c.stroke(); }
  c.textAlign='center'; c.fillStyle=ok?'#2A0E1E':'#9C86B0'; c.font=FONT(40); c.fillText(ok?'Walk the runway':'Wear 3+ pieces',MX,WALKB.y+52); c.font=BFONT(700,18); c.fillText(ok?'press G or click · '+n+' pieces on':n+' of 3 pieces on',MX,WALKB.y+78);
  if(S.buff.spot>0){ c.fillStyle='#FFD23F'; c.font=FONT(26); c.fillText('★ Spotlight: next walk x2',MX,WALKB.y-14); }
  /* tabs */
  SLOTS.forEach(function(s,k){ var r=tabRect(k), on=S.tab===k; c.fillStyle=on?'#FF6CB3':hoverT===k?'#3A2450':'#2A1A36'; c.beginPath(); rr(c,r.x,r.y,r.w,r.h,14); c.fill();
    c.fillStyle=on?'#2A0E1E':'#E6DAF2'; c.font=FONT(26); c.fillText(SLOTNAME[s],r.x+r.w/2,r.y+40); if(worn(s)||(s==='bottom'&&worn('top')&&worn('top').full)){ c.fillStyle=on?'#2A0E1E':'#3FE6CC'; c.beginPath(); c.arc(r.x+r.w-14,r.y+14,6,0,7); c.fill(); } });
  /* rack */
  var s=SLOTS[S.tab], th=theme(), tip=S.buff.tip>0;
  S.rack[s].forEach(function(it,i){ var r=cardRect(i), on=S.fit[s]===i, own=!!S.own[s+i], cur=S.cur===i||hover===i;
    c.drawImage(card(s,i),r.x,r.y);
    c.lineWidth=on?6:cur?5:3; c.strokeStyle=on?'#3FE6CC':cur?'#FFD23F':it.rare?'#E0AE36':'#3A2450'; c.beginPath(); rr(c,r.x,r.y,r.w,r.h,16); c.stroke();
    c.textAlign='right'; if(on){ c.fillStyle='#3FE6CC'; c.font=BFONT(800,18); c.fillText('WEARING',r.x+r.w-14,r.y+r.h-16); }
    else if(own){ c.fillStyle='#C9A4E8'; c.font=BFONT(800,18); c.fillText('OWNED',r.x+r.w-14,r.y+r.h-16); }
    else { var poor=S.gems<it.cost; c.fillStyle=poor?'#8C7A9C':'#63F2DC'; c.font=FONT(30); c.fillText(it.cost,r.x+r.w-14,r.y+r.h-14); gem(c,r.x+r.w-44-(it.cost>9?16:0),r.y+r.h-24,11); }
    if(tip){ var sm=fitsStyle(it,th), cm=th.cols.indexOf(it.col)>=0; if(sm||cm){ c.fillStyle=sm&&cm?'#FFD23F':'#3FE6CC'; c.beginPath(); c.arc(r.x+r.w-22,r.y+24,15,0,7); c.fill(); c.fillStyle='#1A0E24'; c.textAlign='center'; c.font=BFONT(900,18); c.fillText(sm&&cm?'★':'✓',r.x+r.w-22,r.y+31); } } });
  if(tip){ c.textAlign='center'; c.fillStyle='#FFD23F'; c.font=FONT(22); c.fillText('Stylist tip: ★ fits both, ✓ fits one  '+Math.ceil(S.buff.tip)+'s',GX+(W-GX-20)/2,H-12); }
}
function fxDraw(c){ fx.forEach(function(p){ c.globalAlpha=Math.max(0,1-p.t/p.max); star4(c,p.x,p.y,7,p.c); }); c.globalAlpha=1; }
var ARROW={l:Math.PI,u:-Math.PI/2,r:0,d:Math.PI/2};
function arrow(c,x,y,dir,s,col){ c.save(); c.translate(x,y); c.rotate(ARROW[dir]); c.beginPath(); c.moveTo(s,0); c.lineTo(0,-s*0.85); c.lineTo(0,-s*0.38); c.lineTo(-s,-s*0.38); c.lineTo(-s,s*0.38); c.lineTo(0,s*0.38); c.lineTo(0,s*0.85); c.closePath(); c.fillStyle=col; c.fill(); c.restore(); }
function drawRun(c){ var w=S.walk, t=w.t, th=theme(); c.drawImage(bgRun,0,0);
  c.textAlign='center'; c.fillStyle='#FFE6A8'; c.font=FONT(54); c.fillText(th.name,527,140); c.fillStyle='#C9A4E8'; c.font=BFONT(800,20); c.fillText(th.tags.join(' + ').toUpperCase()+'  ·  '+th.cols.join(' / ').toUpperCase(),527,186);
  /* spotlights sweep softly (no flashing) */
  c.globalAlpha=0.10; c.fillStyle='#FFFFFF'; [-1,1].forEach(function(sd){ var a=Math.sin(t*1.3+sd)*0.25; c.beginPath(); c.moveTo(527+sd*380,0); c.lineTo(527+Math.sin(a)*300-90,760); c.lineTo(527+Math.sin(a)*300+90,760); c.closePath(); c.fill(); }); c.globalAlpha=1;
  if(modelDirty){ renderModel(w.fit); modelDirty=false; }
  if(t>=TOT_T) return drawPodium(c,w,t);
  var WT=2.0, p=Math.min(1,t/WT), e=1-Math.pow(1-p,2), sc=0.42+e*0.46, feet=330+e*370, sway=Math.sin(t*9)*(p<1?4:0), bob=Math.abs(Math.sin(t*9))*(p<1?6:0);
  c.save(); c.translate(527+sway,feet-bob);
  if(w.pose){ var k=Math.max(0,1-(t-w.pose.t)/0.45), q=Math.sin(Math.min(1,(t-w.pose.t)/0.12)*Math.PI/2)*k;
    if(w.pose.d==='l'){ c.rotate(-0.13*q); c.translate(-26*q,0); } else if(w.pose.d==='r'){ c.rotate(0.13*q); c.translate(26*q,0); }
    else if(w.pose.d==='u') c.translate(0,-56*q); else c.scale(1+0.08*q,1-0.1*q); }
  c.scale(sc,sc); c.drawImage(modelCv,-MODEL.ox,-(545+MODEL.oy)); c.restore();
  /* the pose battle */
  var last=PT[PT.length-1];
  var bx=860, by=430;
  if(t<last+0.7){ c.fillStyle='rgba(20,10,28,.82)'; c.beginPath(); rr(c,bx-132,by+116,264,100,16); c.fill(); c.textAlign='center'; c.fillStyle='#FFFFFF'; c.font=FONT(28); c.fillText(t<PT[0]-LEAD+0.2?'Get ready to pose!':'Press the arrow',bx,by+150);
    c.font=BFONT(700,18); c.fillStyle='#E6DAF2'; c.fillText('when the ring lands',bx,by+178); c.fillStyle='#C9A4E8'; c.fillText('(or click / Space)',bx,by+202); c.fillStyle='rgba(20,10,28,.75)'; c.beginPath(); c.arc(bx,by,74,0,7); c.fill(); c.strokeStyle='#FF6CB3'; c.lineWidth=5; c.stroke();
    for(var i=0;i<PT.length;i++){ if(w.hits[i]!=null) continue; var dt2=PT[i]-t; if(dt2>LEAD||dt2<-0.32) continue;
      arrow(c,bx,by,w.dirs[i],44,'#FFD23F'); var rad=74+Math.max(0,dt2)/LEAD*110; c.strokeStyle='rgba(255,210,63,'+(dt2<0?0.4:0.95)+')'; c.lineWidth=6; c.beginPath(); c.arc(bx,by,rad,0,7); c.stroke(); break; }
    /* hype meter */
    c.textAlign='left'; c.fillStyle='#FFFFFF'; c.font=FONT(26); c.fillText('HYPE',40,344); for(var h=0;h<PT.length;h++) star5(c,140+h*38,334,15,w.hits[h]>0?'#FF6CB3':'#2E1E3A',w.hits[h]>0?'#8A2A5A':null); }
  if(w.fb&&t-w.fb.t<0.6){ c.globalAlpha=1-(t-w.fb.t)/0.6; c.textAlign='center'; c.fillStyle=w.fb.txt==='MISS'?'#FF8A8A':w.fb.txt==='GOOD'?'#63F2DC':'#FFD23F'; c.font=FONT(46); c.fillText(w.fb.txt,bx,300-(t-w.fb.t)*60); c.globalAlpha=1; }
  /* judges */
  c.drawImage(judgesCv,0,H-180);
  w.r.j.forEach(function(st,k){ var x=60+k*335; if(t<J_T[k]) { for(var q=0;q<5;q++) star5(c,x+122+q*38,H-180+98,15,'#2E1E3A'); return; }
    var into=Math.min(1,(t-J_T[k])/0.35); for(var q2=0;q2<5;q2++) star5(c,x+122+q2*38,H-180+98,15*(q2<st?(0.6+0.4*into):1),q2<st?'#FFD23F':'#2E1E3A',q2<st?'#8A5A00':null);
    c.textAlign='left'; c.fillStyle='#FFFFFF'; c.font=FONT(26); c.fillText(st+' / 5',x+112,H-180+150); c.font=BFONT(700,17); c.fillStyle=w.r.ok[k]?'#9BF5B0':'#B9A5CC'; c.fillText(w.r.ok[k]?'note ✓':'note ✗',x+200,H-180+148); });
  fxDraw(c); }
function drawPodium(c,w,t){ var r=w.r, a=Math.min(1,(t-TOT_T)/0.4);
  c.fillStyle='rgba(14,7,21,'+(0.75*a)+')'; c.fillRect(0,0,W,H);
  var you={name:S.name||'You', score:r.look, cv:modelCv, you:1}, rc=rivalCanvases();
  var list=[you].concat(w.rivals.map(function(v,k){ return {name:v.name, score:v.score, cv:rc[k]}; })).sort(function(x,y){ return y.score-x.score||(y.you?1:0)-(x.you?1:0); });
  var spots=[{x:527,top:600,h:'1'},{x:250,top:650,h:'2'},{x:804,top:690,h:'3'}], BOT=900;
  list.forEach(function(en,k){ var sp=spots[k], rise=Math.min(1,Math.max(0,(t-TOT_T-0.2*k)/0.5)), top=BOT-(BOT-sp.top)*rise;
    c.fillStyle=en.you?'#FF6CB3':'#3A2150'; c.beginPath(); rr(c,sp.x-110,top,220,BOT-top+40,14); c.fill(); c.strokeStyle=en.you?'#FFD23F':'#6A4A86'; c.lineWidth=4; c.stroke();
    var K=0.42; c.drawImage(en.cv,sp.x-MODEL.ox*K,top-(545+MODEL.oy)*K,MODEL.w*K,MODEL.h*K);
    c.textAlign='center'; c.fillStyle=en.you?'#2A0E1E':'#FFFFFF'; c.font=FONT(44); c.fillText(sp.h,sp.x,top+50);
    c.font=BFONT(800,20); c.fillText(en.you?'YOU':en.name,sp.x,top+80); c.font=FONT(26); c.fillText('★ '+en.score,sp.x,top+112); });
  var ta=Math.min(1,Math.max(0,(t-TOT_T-0.6)/0.4)); c.globalAlpha=ta; c.textAlign='center'; c.fillStyle='#1E1028'; c.beginPath(); rr(c,197,40,660,250,20); c.fill(); c.strokeStyle='#FF6CB3'; c.lineWidth=5; c.stroke();
  c.fillStyle=r.place===1?'#FFD23F':'#FFFFFF'; c.font=FONT(62); c.fillText(r.slay&&r.place===1?'SLAY! 1st place!':['1st place!','2nd place!','3rd place'][r.place-1],527,126);
  c.font=BFONT(700,24); c.fillStyle='#E6DAF2'; c.fillText('judges ★'+r.stars+'  +  hype ★'+r.hype+(r.twist?'  +  twist ★3':'')+'  =  ★'+r.look,527,180);
  c.fillStyle='#63F2DC'; c.font=FONT(40); c.fillText('+'+r.pts.toLocaleString()+' points',527,246); c.globalAlpha=1;
  fxDraw(c); }

var lastF=now();
function loop(){ var t=now(), dt=Math.min(0.05,(t-lastF)/1000); lastF=t; if(canPlay()) update(dt); draw(); requestAnimationFrame(loop); }
function toWorld(e){ var r=cv.getBoundingClientRect(); return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}; }
function inR(p,r){ return p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h; }
function hitTest(p){ for(var i=0;i<8;i++) if(inR(p,cardRect(i))) return {card:i}; for(var k=0;k<5;k++) if(inR(p,tabRect(k))) return {tab:k};
  if(inR(p,WALKB)) return {walk:1}; for(var j=0;j<6;j++) if(inR(p,skinRect(j))) return {skin:j}; return {}; }
cv.addEventListener('pointerdown',function(e){ if(S&&S.walk&&canPlay()){ e.preventDefault(); pose('any'); return; } if(!canDress()) return; e.preventDefault(); var h=hitTest(toWorld(e));   // one click per action (trackpads)
  if(h.card!=null){ S.cur=h.card; wear(SLOTS[S.tab],h.card); } else if(h.tab!=null){ setTab(h.tab); } else if(h.walk) walk(); else if(h.skin!=null){ S.skin=h.skin; modelDirty=true; SND.tick(); save(); } });
cv.addEventListener('pointermove',function(e){ var h=S&&S.rack?hitTest(toWorld(e)):{}; hover=h.card!=null?h.card:-1; hoverT=h.tab!=null?h.tab:-1; hoverW=!!h.walk; cv.style.cursor=(h.card!=null||h.tab!=null||h.walk||h.skin!=null)?'pointer':'default'; });
cv.addEventListener('pointerleave',function(){ hover=-1; hoverT=-1; hoverW=false; });
cv.addEventListener('contextmenu',function(e){ e.preventDefault(); });
function setTab(k){ S.tab=(k+5)%5; SND.tab(); save(); }
/* keys: left/right change the rack, up/down step through the pieces (and the Walk button), Space wears, G walks */
function keyMove(dir){ if(S.walk&&canPlay()){ pose(dir); return; } if(!canDress()) return; if(dir==='l'||dir==='r'){ setTab(S.tab+(dir==='r'?1:-1)); if(S.cur>7) S.cur=0; return; }
  S.cur=(S.cur+(dir==='d'?1:-1)+9)%9; SND.tab(); }
function tryFire(){ if(S.walk&&canPlay()){ pose('any'); return; } if(!canDress()) return; if(S.cur===8) walk(); else wear(SLOTS[S.tab],S.cur); }
