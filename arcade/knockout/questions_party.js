/* PARTY COPY, built by arcade/knockout/src/build_questions.py from games/questions.js. Do not edit; edit games/questions.js and rebuild. */
/* Spitz Arcade shared question sets.
   Every solo game loads this file. A game asks SpitzQ.forGame(prefix) for its questions,
   and the hub link picks the set and topics:  game.html?set=slope&topics=write,slope
   The first five sets started as the generator code in Hoop Buds, Splat Range and Shift Racer (now kept in tools/sets/).
   Every answer is checked independently before it is shown. */
(function(){
'use strict';

function makeMult(PFX){
  var MINUS='−';
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
  function R(n,d){ if(d<0){ n=-n; d=-d; } var g=gcd(n,d)||1; return {n:n/g,d:d/g}; }
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function fmtR(r){ if(r.d===1) return num(r.n); return (r.n<0?MINUS:'')+frac(Math.abs(r.n),r.d); }
  function coef(r,v){ if(r.d===1&&r.n===1) return v; if(r.d===1&&r.n===-1) return MINUS+v; return fmtR(r)+v; }
  function pt(x,y){ return '('+num(x)+', '+num(y)+')'; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function psStr(m,h,k){ var c=(m.d===1&&m.n===1)?'':(m.d===1&&m.n===-1)?MINUS:fmtR(m); return 'y'+sgn(-k)+' = '+c+'(x'+sgn(-h)+')'; }
  function siStr(m,b){ return 'y = '+coef(m,'x')+sgn(b); }
  function stdNorm(A,B,C){ var g=gcd(gcd(A,B),C)||1; A/=g; B/=g; C/=g; if(A<0||(A===0&&B<0)){ A=-A; B=-B; C=-C; } return {A:A,B:B,C:C}; }
  function stdStr(L){ var a=L.A===1?'x':L.A===-1?MINUS+'x':num(L.A)+'x';
    var b=L.B===1?' + y':L.B===-1?' '+MINUS+' y':L.B>0?' + '+L.B+'y':' '+MINUS+' '+(-L.B)+'y'; return a+b+' = '+num(L.C); }
  function linePS(m,h,k){ return {A:-m.n,B:m.d,C:m.d*k-m.n*h}; }          // y-k=m(x-h)  ->  -p x + q y = qk - ph
  function lineSI(m,b){ return {A:-m.n,B:m.d,C:m.d*b}; }
  function sameLine(a,b){ return a.A*b.B===b.A*a.B && a.A*b.C===b.A*a.C && a.B*b.C===b.B*a.C; }
  function onLine(L,x,y){ return L.A*x+L.B*y===L.C; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function M(r){ return '<span class="c-m">'+fmtR(r)+'</span>'; }
  function P(x,y){ return '<span class="c-pt">'+pt(x,y)+'</span>'; }
  var SLOPES=[2,-2,3,-3,4,-4,5,-5].map(function(n){ return R(n,1); }).concat(
    [[1,2],[-1,2],[1,3],[-1,3],[2,3],[-2,3],[3,2],[-3,2],[3,4],[-3,4]].map(function(a){ return R(a[0],a[1]); }));
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html}; }
  function rEq(a,b){ return a.n*b.d===b.n*a.d; }
  function siRev(m,b){ var a=R(Math.abs(m.n),m.d); return 'y = '+num(b)+(m.n>0?' + ':' '+MINUS+' ')+coef(a,'x'); }   // y = 4 − 3x
  function B(v){ return '<span class="c-b">'+v+'</span>'; }
  
  /* ================= QUESTION GENERATOR: multiplication facts 0–12 =================
     Facts are grouped by their smaller factor, so the end screen shows which tables need work. */
  var GROUPS={ 'Facts 0–3':[0,3], 'Facts 4–6':[4,6], 'Facts 7–9':[7,9], 'Facts 10–12':[10,12] };
  function fact(a,b){ return a+' × '+b; }
  /* three wrong answers in plausibility order, with a random number of them below the answer: the choices are
     sorted smallest to largest, so this keeps the right answer from always landing in the same spot */
  function spread(ans,cand){ var lo=[], hi=[], seen={}; seen[ans]=1;
    cand.forEach(function(c){ if(c[0]<0||seen[c[0]]) return; seen[c[0]]=1; (c[0]<ans?lo:hi).push(c); });
    var k=Math.floor(Math.random()*4), out=lo.slice(0,k); out=out.concat(hi.slice(0,3-out.length)); return out.concat(lo.slice(k,k+3-out.length)); }
  function mulQ(topic){ var g=GROUPS[topic], s=ri(g[0],g[1]), o=ri(s,12), flip=Math.random()<0.5, a=flip?o:s, b=flip?s:o, ans=a*b;
    var near=[[a*(b+1),'That is '+fact(a,b+1)+'.'],[(a+1)*b,'That is '+fact(a+1,b)+'.']]; if(b>0) near.push([a*(b-1),'That is '+fact(a,b-1)+'.']); if(a>0) near.push([(a-1)*b,'That is '+fact(a-1,b)+'.']);
    near.sort(function(){ return Math.random()-0.5; });
    var special=a===0||b===0||a===1||b===1, addWhy=(a===0||b===0)?'Anything times 0 is 0.':(a===1||b===1)?'Anything times 1 stays the same.':'You added. '+fact(a,b)+' means '+a+' groups of '+b+'.';
    var cand=(special||Math.random()<0.5)? [[a+b,addWhy]].concat(near) : near.concat([[a+b,addWhy]]), skip=(a===0||b===0)? addWhy : 'Skip-count by '+Math.max(a,b)+', '+Math.min(a,b)+' times.';
    cand=cand.concat([[ans+10,skip],[ans-10,skip],[ans+2,skip],[ans-2,skip],[ans+1,skip],[ans-1,skip]]);
    var ch=[C(''+ans,ans)].concat(spread(ans,cand).map(function(c){ return C(''+c[0],c[0],c[1]); }));
    return { topic:topic, prompt:eq(fact(a,b)+' = ?'), data:{a:a,b:b}, choices:ch, explain:eq(fact(a,b)+' = <span class="c-ans">'+ans+'</span>')+'. <br>'+tip(a,b),   /* v50: the answer and the tip on two lines (ChatGPT play test 2026-12-13: they ran together) */
      check:function(v){ var t=0; for(var i=0;i<a;i++) t+=b; return v===t; } }; }                      /* repeated addition, separate from a*b */
  /* 2026-12-13 (ChatGPT playtest: "Answer: 66 · 11 × 6 = 66" gives no way to work it out next time): one short strategy per fact */
  function tip(a,b){ var has=function(k){ return a===k||b===k; }, oth=function(k){ return a===k?b:a; }, n, t=a*b;
    if(has(0)) return 'Anything times 0 is 0.';
    if(has(1)) return 'Anything times 1 stays the same.';
    if(has(10)){ n=oth(10); return 'Times 10: put a 0 on the end of '+n+'.'; }
    if(has(2)){ n=oth(2); return 'Double it: '+n+' + '+n+' = '+t+'.'; }
    if(has(11)){ n=oth(11); return n<=9?'Times 11: '+n+' × 10 = '+(n*10)+', plus one more '+n+' = '+t+'.':n+' × 10 = '+(n*10)+', plus one more '+n+' = '+t+'.'; }
    if(has(5)){ n=oth(5); return 'Times 5 is half of times 10: half of '+(n*10)+' is '+t+'.'; }
    if(has(9)){ n=oth(9); return n+' × 10 = '+(n*10)+', take away one '+n+': '+t+'.'; }
    if(has(4)){ n=oth(4); return 'Double, then double again: '+n+' → '+(2*n)+' → '+t+'.'; }
    if(has(12)){ n=oth(12); return n+' × 10 = '+(n*10)+', plus '+n+' × 2 = '+(n*2)+': '+t+'.'; }
    if(has(3)){ n=oth(3); return 'Double '+n+' is '+(2*n)+', plus one more '+n+' = '+t+'.'; }
    var k=Math.min(a,b), m=Math.max(a,b); return m+' × 5 = '+(m*5)+', plus '+m+' × '+(k-5)+' = '+(m*(k-5))+': '+t+'.'; }   /* 6-8 times 6-8: break off a 5 */
  var GEN={}; Object.keys(GROUPS).forEach(function(t){ GEN[t]=function(){ return mulQ(t); }; });
  var BAG=['Facts 0–3','Facts 4–6','Facts 4–6','Facts 7–9','Facts 7–9','Facts 7–9','Facts 10–12','Facts 10–12'];
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      /* smallest to largest, quick to scan. An answer of 0 is always the smallest, so those get a random order (2026-10-30: "pick the smallest" was right 44 in 100 times in Facts 0–3) */
      if(q.data.a*q.data.b===0) for(var j=3;j>0;j--){ var x=Math.floor(Math.random()*(j+1)), c=q.choices[j]; q.choices[j]=q.choices[x]; q.choices[x]=c; }
      else q.choices.sort(function(x,y){ return x.val-y.val; });
      q.visual=''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  var topicBag=[], lastFact='';
  return { build:build }; }

function makeLinear(PFX){
  var MINUS='−';
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
  function R(n,d){ if(d<0){ n=-n; d=-d; } var g=gcd(n,d)||1; return {n:n/g,d:d/g}; }
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function fmtR(r){ if(r.d===1) return num(r.n); return (r.n<0?MINUS:'')+frac(Math.abs(r.n),r.d); }
  function coef(r,v){ if(r.d===1&&r.n===1) return v; if(r.d===1&&r.n===-1) return MINUS+v; return fmtR(r)+v; }
  function pt(x,y){ return '('+num(x)+', '+num(y)+')'; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function psStr(m,h,k){ var c=(m.d===1&&m.n===1)?'':(m.d===1&&m.n===-1)?MINUS:fmtR(m); return 'y'+sgn(-k)+' = '+c+'(x'+sgn(-h)+')'; }
  function siStr(m,b){ return 'y = '+coef(m,'x')+sgn(b); }
  function stdNorm(A,B,C){ var g=gcd(gcd(A,B),C)||1; A/=g; B/=g; C/=g; if(A<0||(A===0&&B<0)){ A=-A; B=-B; C=-C; } return {A:A,B:B,C:C}; }
  function stdStr(L){ var a=L.A===1?'x':L.A===-1?MINUS+'x':num(L.A)+'x';
    var b=L.B===1?' + y':L.B===-1?' '+MINUS+' y':L.B>0?' + '+L.B+'y':' '+MINUS+' '+(-L.B)+'y'; return a+b+' = '+num(L.C); }
  function linePS(m,h,k){ return {A:-m.n,B:m.d,C:m.d*k-m.n*h}; }          // y-k=m(x-h)  ->  -p x + q y = qk - ph
  function lineSI(m,b){ return {A:-m.n,B:m.d,C:m.d*b}; }
  function sameLine(a,b){ return a.A*b.B===b.A*a.B && a.A*b.C===b.A*a.C && a.B*b.C===b.B*a.C; }
  function onLine(L,x,y){ return L.A*x+L.B*y===L.C; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function M(r){ return '<span class="c-m">'+fmtR(r)+'</span>'; }
  function P(x,y){ return '<span class="c-pt">'+pt(x,y)+'</span>'; }
  var SLOPES=[2,-2,3,-3,4,-4,5,-5].map(function(n){ return R(n,1); }).concat(
    [[1,2],[-1,2],[1,3],[-1,3],[2,3],[-2,3],[3,2],[-3,2],[3,4],[-3,4]].map(function(a){ return R(a[0],a[1]); }));
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html}; }
  function rEq(a,b){ return a.n*b.d===b.n*a.d; }
  function siRev(m,b){ var a=R(Math.abs(m.n),m.d); return 'y = '+num(b)+(m.n>0?' + ':' '+MINUS+' ')+coef(a,'x'); }   // y = 4 − 3x
  function B(v){ return '<span class="c-b">'+v+'</span>'; }
  
  /* graph: window −6..6, red line (lesson color), lemon dots for marked points */
  function graphSVG(g){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='';
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#2A3142" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" font-weight="800" fill="#9BA5B8" font-family="Inter,sans-serif">'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" font-weight="800" fill="#9BA5B8" font-family="Inter,sans-serif">'+num(n)+'</text>'; });
    h+='<text x="'+(S-8)+'" y="'+(+Y(0)-10)+'" text-anchor="end" font-size="22" font-weight="800" fill="#C9D1E0" font-family="Inter,sans-serif">x</text><text x="'+(+X(0)+10)+'" y="22" font-size="22" font-weight="800" fill="#C9D1E0" font-family="Inter,sans-serif">y</text>';
    var x1,y1,x2,y2;
    if(g.h!==undefined){ x1=-7; x2=7; y1=y2=g.h; } else if(g.v!==undefined){ y1=-7; y2=7; x1=x2=g.v; }
    else { x1=-7; x2=7; y1=g.b+g.m.n*x1/g.m.d; y2=g.b+g.m.n*x2/g.m.d; }
    h+='<line x1="'+X(x1)+'" y1="'+Y(y1)+'" x2="'+X(x2)+'" y2="'+Y(y2)+'" stroke="#FF4B4B" stroke-width="6" stroke-linecap="round"/>';
    (g.dots||[]).forEach(function(p){ h+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="9" fill="#FFF04D" stroke="#0E1016" stroke-width="3"/>'; });
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Graph of a line">'+h+'</svg>'; }
  
  /* ================= QUESTION GENERATORS =================
     Each returns {topic,prompt,visual,choices[0]=correct,explain,data,check}. check(val) is an independent
     test of whether a choice is right; the build step rejects any question where a distractor also passes. */
  var GEN={
  siSlope:function(){ var m=pick(SLOPES), b=nz(-9,9), rev=Math.random()<0.3, e=rev?siRev(m,b):siStr(m,b);
    return { topic:'Slope-intercept form', prompt:'What is the <span class="c-m">slope</span> of '+eq(e)+'?', data:{m:m,b:b},
      check:function(v){ return v.n!==undefined && rEq(v,R((b+m.n)-b,m.d)); },        /* rise from (0,b) to (d, b+n) over run d */
      choices:[ C(fmtR(m),m), C(num(b),R(b,1),'That is b, the y-intercept. The slope is the number multiplied by x.'),
        C(fmtR(R(-m.n,m.d)),R(-m.n,m.d),'Keep the sign in front of x: it is '+(m.n>0?'+':MINUS)+', so the slope is '+(m.n>0?'positive':'negative')+'.'),
        C(fmtR(R(m.d,m.n)),R(m.d,m.n),'Don’t flip it. The slope is the x-coefficient exactly as written.') ],
      explain:'In y = mx + b, the slope m is the number with x: '+M(m)+'.' }; },
  siYInt:function(){ var m=pick(SLOPES), b=nz(-9,9), rev=Math.random()<0.3, e=rev?siRev(m,b):siStr(m,b); if(Math.abs(b)===Math.abs(m.n)&&m.d===1) return null;
    return { topic:'Slope-intercept form', prompt:'What is the <span class="c-b">y-intercept</span> of '+eq(e)+'?', data:{m:m,b:b},
      check:function(v){ return v.n!==undefined && rEq(v,R(m.n*0+b*m.d,m.d)); },      /* y when x = 0 */
      choices:[ C(num(b),R(b,1)), C(fmtR(m),m,'That is the slope, m. The y-intercept is b, the number without x.'),
        C(num(-b),R(-b,1),'Keep b’s sign: '+eq(e)+' has b = '+num(b)+'.'),
        C(fmtR(R(-m.n,m.d)),R(-m.n,m.d),'That comes from the slope. The y-intercept is the constant, the number without x.') ],
      explain:'In y = mx + b, b is the number without x. The y-intercept is '+B(num(b))+', the point '+P(0,b)+'.' }; },
  siBuild:function(){ var m=pick(SLOPES), b=nz(-9,9); if(m.d===1&&Math.abs(m.n)===Math.abs(b)) return null;
    var bad1=m.d===1? siStr(R(b,1),m.n) : null; if(!bad1) return null;
    return { topic:'Slope-intercept form', prompt:'Which equation has slope '+M(m)+' and y-intercept '+B(num(b))+'?', data:{m:m,b:b},
      check:function(v){ return v.A!==undefined && onLine(v,0,b) && onLine(v,m.d,b+m.n); },
      choices:[ C(siStr(m,b),lineSI(m,b)), C(bad1,lineSI(R(b,1),m.n),'Swapped. The slope goes with x and the y-intercept stands alone: y = mx + b.'),
        C(siStr(m,-b),lineSI(m,-b),'Check b’s sign: the y-intercept is '+num(b)+'.'),
        C(siStr(R(-m.n,m.d),b),lineSI(R(-m.n,m.d),b),'Check the slope’s sign: it is '+num(m.n)+'.') ],
      explain:'Put m with x and b by itself: '+eq(siStr(m,b))+'.' }; },
  graphSlope:function(){ var a=nz(-5,5), b=nz(-5,5); if(Math.abs(a)===Math.abs(b)) return null; var m=R(b,-a);
    return { topic:'Graphs', prompt:'What is the <span class="c-m">slope</span> of the line?', visual:graphSVG({m:m,b:b,dots:[[a,0],[0,b]]}), data:{a:a,b:b},
      check:function(v){ return v.n!==undefined && rEq(v,R(b-0,0-a)); },
      choices:[ C(fmtR(m),m), C(fmtR(R(-m.n,m.d)),R(-m.n,m.d),m.n>0?'The line goes uphill left to right, so the slope is positive.':'The line goes downhill left to right, so the slope is negative.'),
        C(fmtR(R(m.d,m.n)),R(m.d,m.n),'That is run over rise. Count up or down first (rise), then over (run).'),
        C(fmtR(R(-m.d,m.n)),R(-m.d,m.n),'Flipped and the wrong sign. Rise over run, and check uphill or downhill.') ],
      explain:'From one dot to the other: rise '+num(Math.abs(b)*(m.n>0?1:-1))+', run '+Math.abs(a)+'. Slope = '+M(m)+'.' }; },
  graphYInt:function(){ var a=nz(-5,5), b=nz(-5,5); if(Math.abs(a)===Math.abs(b)) return null; var m=R(b,-a), L=lineSI(m,b);
    return { topic:'Graphs', prompt:'What is the <span class="c-b">y-intercept</span>?', visual:graphSVG({m:m,b:b}), data:{a:a,b:b},
      check:function(v){ return v.x===0 && onLine(L,v.x,v.y); },
      choices:[ C(pt(0,b),{x:0,y:b}), C(pt(b,0),{x:b,y:0},'That point is on the x-axis. The y-intercept is where the line crosses the y-axis: (0, y).'),
        C(pt(0,-b),{x:0,y:-b},'Check the sign: the line crosses the y-axis '+(b>0?'above':'below')+' the origin.'),
        C(pt(a,0),{x:a,y:0},'That is where the line crosses the x-axis, the x-intercept.') ],
      explain:'The line crosses the y-axis at '+B(pt(0,b))+'.' }; },
  graphXInt:function(){ var a=nz(-5,5), b=nz(-5,5); if(Math.abs(a)===Math.abs(b)) return null; var m=R(b,-a), L=lineSI(m,b);
    return { topic:'Graphs', prompt:'What is the <span class="c-x">x-intercept</span>?', visual:graphSVG({m:m,b:b}), data:{a:a,b:b},
      check:function(v){ return v.y===0 && onLine(L,v.x,v.y); },
      choices:[ C(pt(a,0),{x:a,y:0}), C(pt(0,a),{x:0,y:a},'That point is on the y-axis. The x-intercept is where the line crosses the x-axis: (x, 0).'),
        C(pt(-a,0),{x:-a,y:0},'Check the sign: the line crosses the x-axis '+(a>0?'right':'left')+' of the origin.'),
        C(pt(0,b),{x:0,y:b},'That is where the line crosses the y-axis, the y-intercept.') ],
      explain:'The line crosses the x-axis at <span class="c-x">'+pt(a,0)+'</span>.' }; },
  hvType:function(){ var hz=Math.random()<0.5, c=nz(-9,9), e=(hz?'y':'x')+' = '+num(c);
    var HOY='HOY: y = a number is Horizontal with 0 slope.', VUX='VUX: x = a number is Vertical with Undefined slope.';
    var opts=[['Horizontal, slope 0','H0'],['Vertical, undefined slope','VU'],['Horizontal, undefined slope','HU'],['Vertical, slope 0','V0']];
    var why=hz? {VU:'Vertical with undefined slope is VUX, for x = a number. This line is y = a number. '+HOY, HU:'Right direction, wrong slope. '+HOY, V0:'Right slope, wrong direction. '+HOY}
              : {H0:'Horizontal with 0 slope is HOY, for y = a number. This line is x = a number. '+VUX, V0:'Right direction, wrong slope. '+VUX, HU:'Right slope, wrong direction. '+VUX};
    var ok=hz?'H0':'VU', ch=[C(opts.filter(function(o){ return o[1]===ok; })[0][0],{hv:ok})];
    opts.forEach(function(o){ if(o[1]!==ok) ch.push(C(o[0],{hv:o[1]},why[o[1]])); });
    return { topic:'HOY & VUX', prompt:'Describe the line '+eq(e)+'.', data:{hz:hz}, check:function(v){ return v.hv===(e.charAt(0)==='y'?'H0':'VU'); }, choices:ch,
      explain: hz? HOY.replace('HOY:','<b>HOY</b>:') : VUX.replace('VUX:','<b>VUX</b>:') }; },
  hvGraph:function(){ var hz=Math.random()<0.5, c=nz(-5,5), v=hz?'y':'x', o=hz?'x':'y';
    return { topic:'HOY & VUX', prompt:'Which equation matches the line?', visual:graphSVG(hz?{h:c}:{v:c}), data:{hz:hz,c:c},
      check:function(val){ return val.e===(hz?'y':'x') && val.c===c && !val.s; },
      choices:[ C(v+' = '+num(c),{e:v,c:c}), C(o+' = '+num(c),{e:o,c:c},hz?'x = a number is a vertical line (VUX). This line is horizontal: y = a number.':'y = a number is a horizontal line (HOY). This line is vertical: x = a number.'),
        C(v+' = '+num(-c),{e:v,c:-c},'Check the sign: the line is '+(hz?(c>0?'above':'below')+' the x-axis':(c>0?'right':'left')+' of the y-axis')+'.'),
        C('y = '+coef(R(c,1),'x'),{e:'y',c:c,s:1},'y = '+coef(R(c,1),'x')+' is slanted. A '+(hz?'horizontal line has no x-term: y = a number.':'vertical line is x = a number.')) ],
      explain: hz? '<b>HOY</b>: a horizontal line is y = a number. Every point has y = '+num(c)+', so '+eq('y = '+num(c))+'.' : '<b>VUX</b>: a vertical line is x = a number. Every point has x = '+num(c)+', so '+eq('x = '+num(c))+'.' }; },
  psWrite:function(){ var m=pick(SLOPES), h=nz(-9,9), k=nz(-9,9); if(Math.abs(h)===Math.abs(k)) return null;
    return { topic:'Point-slope form', prompt:'Write the line through '+P(h,k)+' with slope '+M(m)+' in point-slope form.', data:{m:m,h:h,k:k},
      check:function(v){ return v.A!==undefined && onLine(v,h,k) && onLine(v,h+m.d,k+m.n); },
      choices:[ C(psStr(m,h,k),linePS(m,h,k)), C(psStr(m,-h,-k),linePS(m,-h,-k),'Both signs flipped. The form subtracts the point: y − y₁ = m(x − x₁).'),
        C(psStr(m,k,h),linePS(m,k,h),'x and y are swapped. The x-coordinate goes with x and the y-coordinate goes with y.'),
        C(psStr(m,-h,k),linePS(m,-h,k),'The x sign is off. x₁ = '+num(h)+', so it is (x'+sgn(-h)+').') ],
      explain:'y − y₁ = m(x − x₁) with x₁ = '+num(h)+' and y₁ = '+num(k)+': '+eq(psStr(m,h,k))+'.' }; },
  psPoint:function(){ var m=pick(SLOPES), h=nz(-9,9), k=nz(-9,9); if(Math.abs(h)===Math.abs(k)) return null; var L=linePS(m,h,k);
    if(onLine(L,-h,-k)) return null;   /* that point would be on the line too */
    return { topic:'Point-slope form', prompt:'What <span class="c-pt">point</span> does '+eq(psStr(m,h,k))+' use?', data:{m:m,h:h,k:k},
      check:function(v){ return v.x===h && v.y===k && onLine(L,v.x,v.y); },
      choices:[ C(pt(h,k),{x:h,y:k}), C(pt(-h,-k),{x:-h,y:-k},'Those are the numbers with the signs as written. The form subtracts, so switch both signs.'),
        C(pt(-h,k),{x:-h,y:k},'Switch the x sign too: x'+sgn(-h)+' means x₁ = '+num(h)+'.'),
        C(pt(h,-k),{x:h,y:-k},'Switch the y sign too: y'+sgn(-k)+' means y₁ = '+num(k)+'.') ],
      explain:'y − y₁ = m(x − x₁): switch the signs you see. The point is '+P(h,k)+'.' }; },
  psSlope:function(){ var m=pick(SLOPES), h=nz(-9,9), k=nz(-9,9); if(Math.abs(h)===Math.abs(k)) return null;
    return { topic:'Point-slope form', prompt:'What is the <span class="c-m">slope</span> of '+eq(psStr(m,h,k))+'?', data:{m:m,h:h,k:k},
      check:function(v){ return v.n!==undefined && rEq(v,R((k+m.n)-k,(h+m.d)-h)); },
      choices:[ C(fmtR(m),m), C(fmtR(R(-m.n,m.d)),R(-m.n,m.d),'Keep the sign in front of the parentheses: the slope is '+(m.n>0?'positive':'negative')+'.'),
        C(num(k),R(k,1),'That is y₁, part of the point. The slope is the number in front of the parentheses.'),
        C(num(-h),R(-h,1),'That number is inside the parentheses, so it belongs to the point. The slope is in front.') ],
      explain:'In y − y₁ = m(x − x₁), the slope m is the number in front of the parentheses: '+M(m)+'.' }; },
  slopeHV:function(){ var hz=Math.random()<0.5, c=nz(-9,9); if(Math.abs(c)===1) return null;
    var z=C('0',{hv:'0'}, 'This line is vertical. VUX: Vertical, Undefined slope, X = a number.'),
        u=C('Undefined',{hv:'u'},'This line is horizontal. HOY: Horizontal, 0 slope, Y = a number.'),
        n=C(num(c),{hv:'c'},'The '+num(c)+' tells where the line crosses the '+(hz?'y':'x')+'-axis, not its slope.'),
        o=C('1',{hv:'1'},hz? 'There is no x-term, so nothing gives a slope of 1. HOY: Horizontal, 0 slope.' : 'x = a number is a vertical line, not y = 1x. VUX: Vertical, Undefined slope.');
    return { topic:'HOY & VUX', prompt:'What is the <span class="c-m">slope</span> of '+eq((hz?'y':'x')+' = '+num(c))+'?', data:{hz:hz},
      check:function(v){ return v.hv===(hz?'0':'u'); },
      choices: hz? [C('0',{hv:'0'}),u,n,o] : [C('Undefined',{hv:'u'}),z,n,o],
      explain: hz? '<b>HOY</b>: Horizontal, 0 slope, Y = a number. The slope is <span class="c-m">0</span>.' : '<b>VUX</b>: Vertical, Undefined slope, X = a number. The slope is <span class="c-m">undefined</span>.' }; }
  };
  var TOPICS={ 'Slope-intercept form':['siSlope','siSlope','siYInt','siYInt','siBuild'], 'Point-slope form':['psWrite','psPoint','psSlope'], 'Graphs':['graphSlope','graphYInt','graphXInt'], 'HOY & VUX':['hvType','hvGraph','slopeHV'] };
  var BAG=['Slope-intercept form','Slope-intercept form','Point-slope form','Point-slope form','Graphs','Graphs','HOY & VUX'];
  function build(type){ for(var tries=0;tries<300;tries++){ var q=GEN[type](); if(!q) continue;
      var keys=q.choices.map(function(c){ return c.key; }); if(new Set(keys).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      for(var i=3;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=q.choices[i]; q.choices[i]=q.choices[j]; q.choices[j]=t; }
      q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  var topicBag=[], lastType='';
  return { build:build }; }

function makeShift(PFX){
  var MINUS='−';
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
  function R(n,d){ if(d<0){ n=-n; d=-d; } var g=gcd(n,d)||1; return {n:n/g,d:d/g}; }
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function fmtR(r){ if(r.d===1) return num(r.n); return (r.n<0?MINUS:'')+frac(Math.abs(r.n),r.d); }
  function coef(r,v){ if(r.d===1&&r.n===1) return v; if(r.d===1&&r.n===-1) return MINUS+v; return fmtR(r)+v; }
  function pt(x,y){ return '('+num(x)+', '+num(y)+')'; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function psStr(m,h,k){ var c=(m.d===1&&m.n===1)?'':(m.d===1&&m.n===-1)?MINUS:fmtR(m); return 'y'+sgn(-k)+' = '+c+'(x'+sgn(-h)+')'; }
  function siStr(m,b){ return 'y = '+coef(m,'x')+sgn(b); }
  function stdNorm(A,B,C){ var g=gcd(gcd(A,B),C)||1; A/=g; B/=g; C/=g; if(A<0||(A===0&&B<0)){ A=-A; B=-B; C=-C; } return {A:A,B:B,C:C}; }
  function stdStr(L){ var a=L.A===1?'x':L.A===-1?MINUS+'x':num(L.A)+'x';
    var b=L.B===1?' + y':L.B===-1?' '+MINUS+' y':L.B>0?' + '+L.B+'y':' '+MINUS+' '+(-L.B)+'y'; return a+b+' = '+num(L.C); }
  function linePS(m,h,k){ return {A:-m.n,B:m.d,C:m.d*k-m.n*h}; }          // y-k=m(x-h)  ->  -p x + q y = qk - ph
  function lineSI(m,b){ return {A:-m.n,B:m.d,C:m.d*b}; }
  function sameLine(a,b){ return a.A*b.B===b.A*a.B && a.A*b.C===b.A*a.C && a.B*b.C===b.B*a.C; }
  function onLine(L,x,y){ return L.A*x+L.B*y===L.C; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function M(r){ return '<span class="c-m">'+fmtR(r)+'</span>'; }
  function P(x,y){ return '<span class="c-pt">'+pt(x,y)+'</span>'; }
  var SLOPES=[2,-2,3,-3,4,-4,5,-5].map(function(n){ return R(n,1); }).concat(
    [[1,2],[-1,2],[1,3],[-1,3],[2,3],[-2,3],[3,2],[-3,2],[3,4],[-3,4]].map(function(a){ return R(a[0],a[1]); }));
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html}; }
  function rEq(a,b){ return a.n*b.d===b.n*a.d; }
  function siRev(m,b){ var a=R(Math.abs(m.n),m.d); return 'y = '+num(b)+(m.n>0?' + ':' '+MINUS+' ')+coef(a,'x'); }   // y = 4 − 3x
  function B(v){ return '<span class="c-b">'+v+'</span>'; }
  
  /* translation helpers */
  var W_OUT='The number is outside the parentheses, so the graph moves up or down.';
  var W_IN='The number is inside with x, so the graph moves left or right.';
  function fnot(dx,dy){ return 'f(x'+sgn(-dx)+')'+sgn(dy); }                               // f(x − 3) + 4
  function dirStr(dx,dy){ var k=Math.abs(dx||dy); return (dx?(dx>0?'Right ':'Left '):(dy>0?'Up ':'Down '))+k+(k===1?' unit':' units'); }
  function low(s){ return s.charAt(0).toLowerCase()+s.slice(1); }
  function CD(dx,dy,why){ return C(dirStr(dx,dy),{dx:dx,dy:dy},why); }
  function CN(dx,dy,why,bare){ return C((bare?'':'g(x) = ')+fnot(dx,dy),{dx:dx,dy:dy},why); }
  function fx(n,m,b){ return n+'(x) = '+coef(m,'x')+sgn(b); }
  function CL(m,b,why){ return C(fx('g',m,b),lineSI(m,b),why); }
  function moved(m,px,py,dx,dy){ return linePS(m,px+dx,py+dy); }                            // the line through (px,py) with slope m, slid by (dx,dy)
  var GS=[R(2,1),R(-2,1),R(3,1),R(-3,1),R(1,2),R(-1,2)];
  
  /* graph: window −6..6. f is dashed gray, g is the red line (lesson color). Each line = {m,px,py}. */
  function graphSVG(f,g,dots,dotCol){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='';
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#2A3142" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" font-weight="800" fill="#9BA5B8" font-family="Inter,sans-serif">'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" font-weight="800" fill="#9BA5B8" font-family="Inter,sans-serif">'+num(n)+'</text>'; });
    function seg(L,attr){ var y1=L.py+L.m.n*(-7-L.px)/L.m.d, y2=L.py+L.m.n*(7-L.px)/L.m.d; return '<line x1="'+X(-7)+'" y1="'+Y(y1)+'" x2="'+X(7)+'" y2="'+Y(y2)+'" '+attr+'/>'; }
    h+=seg(f,'stroke="#C9D1E0" stroke-width="5" stroke-dasharray="14 10"')+seg(g,'stroke="#FF4B4B" stroke-width="6" stroke-linecap="round"');
    (dots||[]).forEach(function(p){ h+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="9" fill="'+dotCol+'" stroke="#0E1016" stroke-width="3"/>'; });
    var lx=f.m.n>0?8:S-112;
    h+='<rect x="'+lx+'" y="8" width="104" height="72" rx="10" fill="#0E1016" fill-opacity=".88" stroke="#343B4D" stroke-width="2"/>'+
       '<path d="M'+(lx+12)+' 30h40" stroke="#C9D1E0" stroke-width="5" stroke-dasharray="12 8"/><text x="'+(lx+64)+'" y="38" font-size="24" font-weight="800" fill="#C9D1E0" font-family="Inter,sans-serif">f</text>'+
       '<path d="M'+(lx+12)+' 60h40" stroke="#FF4B4B" stroke-width="6"/><text x="'+(lx+64)+'" y="68" font-size="24" font-weight="800" fill="#FF4B4B" font-family="Inter,sans-serif">g</text>';
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Graph of two lines: f dashed and g solid red">'+h+'</svg>'; }
  
  /* stretch / compression / reflection helpers (a·f(x) + d topics) */
  var Z=R(0,1), ONE=R(1,1);
  var A_BIG=[R(2,1),R(3,1),R(4,1),R(3,2),R(5,2)], A_SMALL=[R(1,2),R(1,3),R(1,4),R(2,3),R(3,4)], A_FRAC=[R(5,4),R(7,4),R(4,3)];
  function neg(r){ return R(-r.n,r.d); }
  function inv(r){ return R(r.d,r.n); }
  function absA(r){ return Math.abs(r.n/r.d); }
  function steepOf(a){ var v=absA(a); return v>1?'steeper':v<1?'less':'same'; }
  function sgnR(r){ if(r.n===0) return ''; return (r.n>0?' + ':' '+MINUS+' ')+(r.d===1?Math.abs(r.n):frac(Math.abs(r.n),r.d)); }
  function gfx(a,D){ return 'g(x) = '+coef(a,'f(x)')+sgnR(D); }
  function CGf(a,D,why){ return C(gfx(a,D),{a:a,d:D},why); }
  function CGb(a,D,why){ return C(coef(a,'f(x)')+sgnR(D),{a:a,d:D},why); }                  /* bare, for answers beside a graph */
  function sizeWhy(a){ return absA(a)>1? (a.d>1? fmtR(a)+' is a fraction, but it’s bigger than 1: steeper.' : fmtR(a)+' is bigger than 1, so it gets steeper.') : fmtR(a)+' is between 0 and 1, so it gets less steep.'; }
  function descTxt(v){ if(v.steep==='same'&&!v.flip&&v.dy.n!==0) return 'Shifted '+(v.dy.n>0?'up ':'down ')+fmtR(R(Math.abs(v.dy.n),v.dy.d));
    var s=v.steep==='steeper'?'steeper':v.steep==='less'?'less steep':'same steepness'; return v.flip?'Reflected, '+s:s.charAt(0).toUpperCase()+s.slice(1); }
  function CDs(v,why){ return C(descTxt(v),v,why); }
  function truthDesc(a,d){ return function(v){ return v.flip!==undefined&&v.dy!==undefined&&v.flip===(a.n<0)&&v.steep===steepOf(a)&&rEq(v.dy,R(d,1)); }; }
  function truthFn(a,d){ return function(v){ return v.a!==undefined&&rEq(v.a,a)&&rEq(v.d,R(d,1)); }; }
  var W_MULT='Multiplying changes the steepness. Adding is what moves the line up or down.';
  var W_NOFLIP='Nothing negative is out front, so it isn’t reflected.';
  /* f(x) = x dashed, g(x) = a·x + d red, window −6..6. The f/g key goes in whichever corner no line or point crosses (null if none is clear). */
  function tfSVG(a,d){ var S=380, u=S/12, X=function(x){ return (x+6)*u; }, Y=function(y){ return (6-y)*u; }, h='', m=a.n/a.d;
    var pts=[[0,d]], x2=a.d, y2=d+a.n; if(Math.abs(y2)<=5&&Math.abs(x2)<=5) pts.push([x2,y2]); else if(Math.abs(d-a.n)<=5) pts.push([-a.d,d-a.n]);
    if(Math.abs(d)>5) return null;
    function hits(cx,cy){ for(var t=0;t<=240;t++){ var x=-6+12*t/240, A=[[x,x],[x,m*x+d]];
        for(var k=0;k<2;k++){ var px=X(A[k][0]), py=Y(A[k][1]); if(px>=cx-8&&px<=cx+112&&py>=cy-8&&py<=cy+80) return true; } }
      return pts.some(function(p){ var px=X(p[0]), py=Y(p[1]); return px>=cx-14&&px<=cx+118&&py>=cy-14&&py<=cy+86; }); }
    var spot=null; [[8,8],[S-112,8],[8,S-80],[S-112,S-80]].some(function(c){ if(!hits(c[0],c[1])){ spot=c; return true; } return false; });
    if(!spot) return null;
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i).toFixed(1)+'" y1="0" x2="'+X(i).toFixed(1)+'" y2="'+S+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i).toFixed(1)+'" x2="'+S+'" y2="'+Y(i).toFixed(1)+'" stroke="#2A3142" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(Y(0)+24)+'" text-anchor="middle" font-size="21" font-weight="800" fill="#9BA5B8" font-family="Inter,sans-serif">'+num(n)+'</text>'+
      '<text x="'+(X(0)-8)+'" y="'+(Y(n)+7)+'" text-anchor="end" font-size="21" font-weight="800" fill="#9BA5B8" font-family="Inter,sans-serif">'+num(n)+'</text>'; });
    h+='<line x1="'+X(-7)+'" y1="'+Y(-7)+'" x2="'+X(7)+'" y2="'+Y(7)+'" stroke="#C9D1E0" stroke-width="5" stroke-dasharray="14 10"/>';
    h+='<line x1="'+X(-7)+'" y1="'+Y(-7*m+d)+'" x2="'+X(7)+'" y2="'+Y(7*m+d)+'" stroke="#FF4B4B" stroke-width="6" stroke-linecap="round"/>';
    pts.forEach(function(p,i){ h+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="9" fill="'+(i?'#FFE14D':'#FF3DB4')+'" stroke="#0E1016" stroke-width="3"/>'; });
    var lx=spot[0], ly=spot[1];
    h+='<rect x="'+lx+'" y="'+ly+'" width="104" height="72" rx="10" fill="#0E1016" fill-opacity=".88" stroke="#343B4D" stroke-width="2"/>'+
       '<path d="M'+(lx+12)+' '+(ly+22)+'h40" stroke="#C9D1E0" stroke-width="5" stroke-dasharray="12 8"/><text x="'+(lx+64)+'" y="'+(ly+30)+'" font-size="24" font-weight="800" fill="#C9D1E0" font-family="Inter,sans-serif">f</text>'+
       '<path d="M'+(lx+12)+' '+(ly+52)+'h40" stroke="#FF4B4B" stroke-width="6"/><text x="'+(lx+64)+'" y="'+(ly+60)+'" font-size="24" font-weight="800" fill="#FF4B4B" font-family="Inter,sans-serif">g</text>';
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Graph of two lines: f dashed and g solid red">'+h+'</svg>'; }

  /* ================= QUESTION GENERATORS =================
     Each returns {topic,prompt,visual,choices[0]=correct,explain,data,check}. check(val) is an independent
     test of whether a choice is right; the build step rejects any question where a distractor also passes. */
  var GEN={
  vDescribe:function(){ var d=nz(-9,9);
    return { topic:'Vertical shifts', prompt:'How does '+eq('g(x) = '+fnot(0,d))+' move the graph of f(x)?', data:{dx:0,dy:d},
      check:function(v){ return v.dx===0&&v.dy===d; },
      choices:[ CD(0,d), CD(0,-d,'Outside the parentheses the sign means what it says: + is up, '+MINUS+' is down.'), CD(d,0,W_OUT), CD(-d,0,W_OUT) ],
      explain:'A number <b>outside</b> f(x) changes the outputs, so the graph moves up or down: '+eq(fnot(0,d))+' is '+low(dirStr(0,d))+'.' }; },
  hDescribe:function(){ var c=nz(-9,9);
    return { topic:'Horizontal shifts', prompt:'How does '+eq('g(x) = '+fnot(c,0))+' move the graph of f(x)?', data:{dx:c,dy:0},
      check:function(v){ return v.dx===c&&v.dy===0; },
      choices:[ CD(c,0), CD(-c,0,'Inside the parentheses the shift goes opposite the sign: x '+MINUS+' is right, x + is left.'), CD(0,c,W_IN), CD(0,-c,W_IN) ],
      explain:'A number <b>inside</b> with x moves the graph left or right, opposite the sign: '+eq(fnot(c,0))+' is '+low(dirStr(c,0))+'.' }; },
  vWrite:function(){ var d=nz(-9,9), w='Inside the parentheses moves the graph left or right. Up and down go outside.';
    return { topic:'Vertical shifts', prompt:'The graph of f(x) is translated <b>'+low(dirStr(0,d))+'</b>. Which equation is g(x)?', data:{dx:0,dy:d},
      check:function(v){ return v.dx===0&&v.dy===d; },
      choices:[ CN(0,d), CN(0,-d,'Outside the parentheses, up is + and down is '+MINUS+'.'), CN(d,0,w), CN(-d,0,w) ],
      explain:'Up and down go <b>outside</b> the parentheses: '+low(dirStr(0,d))+' is '+eq('g(x) = '+fnot(0,d))+'.' }; },
  hWrite:function(){ var c=nz(-9,9), w='Outside the parentheses moves the graph up or down. Left and right go inside with x.';
    return { topic:'Horizontal shifts', prompt:'The graph of f(x) is translated <b>'+low(dirStr(c,0))+'</b>. Which equation is g(x)?', data:{dx:c,dy:0},
      check:function(v){ return v.dx===c&&v.dy===0; },
      choices:[ CN(c,0), CN(-c,0,'Inside goes opposite the sign: right is x '+MINUS+' a number, left is x + a number.'), CN(0,c,w), CN(0,-c,w) ],
      explain:'Left and right go <b>inside</b> with x, opposite the sign: '+low(dirStr(c,0))+' is '+eq('g(x) = '+fnot(c,0))+'.' }; },
  newYInt:function(){ var m=pick(SLOPES), b=nz(-9,9), d=nz(-9,9), nb=b+d, L=moved(m,0,b,0,d);
    return { topic:'Vertical shifts', prompt:eq(fx('f',m,b))+' is translated <b>'+low(dirStr(0,d))+'</b>. What is the new <span class="c-b">y-intercept</span>?', data:{m:m,b:b,dy:d},
      check:function(v){ return v.n!==undefined&&rEq(v,R(L.C,L.B)); },                 /* y where the moved line meets x = 0 */
      choices:[ C(num(nb),R(nb,1)), C(num(b-d),R(b-d,1),'Up adds to b and down subtracts. This shift is '+(d>0?'up':'down')+'.'),
        C(num(Math.abs(d)),R(Math.abs(d),1),'That is the size of the shift. Start at b = '+num(b)+' and move '+low(dirStr(0,d))+'.'),
        C(num(b),R(b,1),'That is the old y-intercept. The whole line moved, so b changes.') ],
      explain:'Start at b = '+num(b)+' and move '+low(dirStr(0,d))+': the new y-intercept is '+B(num(nb))+'.' }; },
  eqV:function(){ var m=pick(SLOPES), b=nz(-9,9), d=nz(-9,9), ms=R(m.n+d*m.d,m.d), L=moved(m,0,b,0,d); if(ms.n===0) return null;
    return { topic:'New equations', prompt:eq(fx('f',m,b))+' and '+eq('g(x) = '+fnot(0,d))+'. Which is g(x)?', data:{m:m,b:b},
      check:function(v){ return v.A!==undefined&&sameLine(v,L); },
      choices:[ CL(m,b+d), CL(m,b-d,'Check the sign: '+fnot(0,d)+' shifts '+(d>0?'up':'down')+', so b goes '+(d>0?'up':'down')+' by '+Math.abs(d)+'.'),
        CL(ms,b,'A translation never changes the slope. Only b changes here.'),
        CL(m,d,'That replaces b with the shift. Add the shift to b instead.') ],
      explain:'Same slope, and b changes by the shift: '+num(b)+sgn(d)+' = '+B(num(b+d))+'.' }; },
  eqH:function(){ var m=R(pick([2,-2,3,-3,4,-4]),1), b=nz(-6,6), c=nz(-4,4), nb=b-m.n*c, L=moved(m,0,b,c,0); if(m.n===c) return null;
    var inner=num(m.n)+'(x'+sgn(-c)+')'+sgn(b);
    return { topic:'New equations', prompt:eq(fx('f',m,b))+' and '+eq('g(x) = '+fnot(c,0))+'. Which is g(x)?', data:{m:m,b:b},
      check:function(v){ return v.A!==undefined&&sameLine(v,L); },
      choices:[ CL(m,nb), CL(m,b-c,'Distribute: in '+eq(inner)+' the '+num(m.n)+' multiplies the '+Math.abs(c)+' too.'),
        CL(m,b+m.n*c,'Sign slip. Substitute exactly what is inside: '+eq(inner)+'.'),
        CL(R(m.n-c,1),b,num(m.n)+'x and '+Math.abs(c)+' are not like terms, so they don’t combine. The slope stays '+num(m.n)+'.') ],
      explain:'Replace x with (x'+sgn(-c)+'): '+eq(inner)+' = '+eq(num(m.n)+'x'+sgn(-m.n*c)+sgn(b))+', so '+eq(fx('g',m,nb))+'.' }; },
  eqCompare:function(){ var m=pick(SLOPES), b=nz(-9,9), d=nz(-9,9), b2=b+d, L=lineSI(m,b2); if(b2===0) return null;
    return { topic:'New equations', prompt:eq(fx('f',m,b))+' and '+eq(fx('g',m,b2))+'. How was f(x) shifted up or down to make g(x)?', data:{m:m,b:b,b2:b2},
      check:function(v){ return v.dx===0&&sameLine(moved(m,0,b,0,v.dy),L); },
      choices:[ CD(0,d), CD(0,-d,'Compare the y-intercepts: b goes from '+num(b)+' to '+num(b2)+', which is '+(d>0?'up':'down')+'.'),
        CD(0,b2,'That is g’s y-intercept. The shift is the change in b.'), CD(0,b,'That is f’s y-intercept. The shift is the change in b.') ],
      explain:'The slopes match, so only b changed: from '+num(b)+' to '+num(b2)+' is '+low(dirStr(0,d))+'.' }; },
  slopeStays:function(){ var m=pick(SLOPES), b=nz(-9,9), s=nz(-9,9), hz=Math.random()<0.5, dx=hz?s:0, dy=hz?0:s, L=moved(m,0,b,dx,dy);
    var ms=R(m.n+s*m.d,m.d), ng=R(-m.n,m.d); if(Math.abs(s)<2) return null;
    return { topic:'New equations', prompt:eq(fx('f',m,b))+' is translated <b>'+low(dirStr(dx,dy))+'</b>. What is the <span class="c-m">slope</span> of the new line?', data:{m:m},
      check:function(v){ return v.n!==undefined&&rEq(v,R(-L.A,L.B)); },                /* slope read off the moved line */
      choices:[ C(fmtR(m),m), C(fmtR(ms),ms,'Don’t add the shift to the slope. A translation slides the line without tilting it.'),
        C(fmtR(ng),ng,'A slide never flips a line. The slope keeps its sign.'),
        C(num(s),R(s,1),'That is the shift. The slope is still the number with x.') ],
      explain:'A translation slides every point the same way, so the line stays just as steep. The slope is still '+M(m)+'.' }; },
  graphEq:function(){ var m=pick(GS), b=ri(-4,4), d=nz(-6,6); if(Math.abs(d)<2||Math.abs(b+d)>5) return null; var L=moved(m,0,b,0,d);
    var w='The line moved up or down, so the number goes outside the parentheses.';
    return { topic:'Graphs', prompt:'f (dashed) slides up or down to make g (red). Which is g(x)?', data:{m:m,fp:[0,b]},
      visual:graphSVG({m:m,px:0,py:b},{m:m,px:0,py:b+d},[[0,b],[0,b+d]],'#FF3DB4'),
      check:function(v){ return v.dx!==undefined&&sameLine(moved(m,0,b,v.dx,v.dy),L); },
      choices:[ CN(0,d,'',1), CN(0,-d,'The red line crosses the y-axis '+(d>0?'above':'below')+' the dashed one, so the shift is '+(d>0?'up':'down')+'.',1), CN(d,0,w,1), CN(-d,0,w,1) ],
      explain:'Count between the y-intercepts: '+low(dirStr(0,d))+', so '+eq('g(x) = '+fnot(0,d))+'.' }; },
  graphHow:function(){ var m=pick(GS), b=ri(-4,4), d=nz(-6,6); if(Math.abs(d)<2||Math.abs(b+d)>5) return null; var L=moved(m,0,b,0,d);
    var k=Math.abs(d), h=k*m.d/Math.abs(m.n), alt=(h%1===0&&h!==k)?h:(k<6?k+1:k-1), sg=d>0?1:-1, w='Count along the y-axis, from one y-intercept to the other.';
    return { topic:'Graphs', prompt:'f (dashed) slides up or down to make g (red). How far?', data:{m:m,fp:[0,b]},
      visual:graphSVG({m:m,px:0,py:b},{m:m,px:0,py:b+d},[[0,b],[0,b+d]],'#FF3DB4'),
      check:function(v){ return v.dx===0&&sameLine(moved(m,0,b,0,v.dy),L); },
      choices:[ CD(0,d), CD(0,-d,'The red line crosses the y-axis '+(d>0?'above':'below')+' the dashed one, so the shift is '+(d>0?'up':'down')+'.'), CD(0,sg*alt,w), CD(0,-sg*alt,w) ],
      explain:'From the dashed line’s y-intercept to the red line’s y-intercept is '+low(dirStr(0,d))+'.' }; },
  graphH:function(){ var m=pick(GS), a=ri(-4,4), c=nz(-6,6); if(Math.abs(c)<2||Math.abs(a+c)>5) return null; var L=linePS(m,a+c,0);
    var w='The line moved left or right, so the number goes inside with x.';
    return { topic:'Graphs', prompt:'f (dashed) slides left or right to make g (red). Which is g(x)?', data:{m:m,fp:[a,0]},
      visual:graphSVG({m:m,px:a,py:0},{m:m,px:a+c,py:0},[[a,0],[a+c,0]],'#2DE2C8'),
      check:function(v){ return v.dx!==undefined&&sameLine(moved(m,a,0,v.dx,v.dy),L); },
      choices:[ CN(c,0,'',1), CN(-c,0,'Inside goes opposite the sign: the line moved '+(c>0?'right':'left')+', so it is x '+(c>0?MINUS:'+')+' '+Math.abs(c)+'.',1), CN(0,c,w,1), CN(0,-c,w,1) ],
      explain:'Count between the x-intercepts: '+low(dirStr(c,0))+'. Inside goes opposite the sign: '+eq('g(x) = '+fnot(c,0))+'.' }; },
  /* ===== Stretches, compressions and reflections: g(x) = a·f(x) + d with f(x) = x (added Oct 2026) =====
     Same words as the lesson: |a| > 1 is a vertical stretch (steeper), 0 < |a| < 1 is a vertical compression (less steep),
     a negative a reflects the line across the x-axis, and d moves the y-intercept. Wrong choices are the documented errors:
     a fraction read as steeper, a read as a shift, a missed reflection, a negative read as less steep, 1/a for the slope,
     the sign of d, and a and d swapped. Text is kept as short as the shift questions so every game's panel fits. */
  stDescribe:function(){ var big=Math.random()<0.5, a=big?pick(A_BIG.concat(A_FRAC)):pick(A_SMALL), s=steepOf(a), o=s==='steeper'?'less':'steeper';
    return { topic:'Stretches & compressions', prompt:eq('g(x) = '+coef(a,'f(x)'))+'. How does the graph of g compare to '+eq('f(x) = x')+'?', data:{a:a,d:0},
      check:truthDesc(a,0),
      choices:[ CDs({flip:false,steep:s,dy:Z}), CDs({flip:false,steep:o,dy:Z}, sizeWhy(a)), CDs({flip:false,steep:'same',dy:a}, W_MULT), CDs({flip:true,steep:s,dy:Z}, W_NOFLIP) ],
      explain:fmtR(a)+' is '+(s==='steeper'?'bigger than 1: a vertical <b>stretch</b>, so g is steeper.':'between 0 and 1: a vertical <b>compression</b>, so g is less steep.')+' It still crosses at (0, 0).' }; },
  stWrite:function(){ var want=Math.random()<0.5?'steeper':'less', a=want==='steeper'?pick(A_BIG):pick(A_SMALL), k=ri(1,4);
    return { topic:'Stretches & compressions', prompt:'Which graph is <b>'+(want==='steeper'?'steeper':'less steep')+'</b> than '+eq('f(x) = x')+' and still goes through (0, 0)?', data:{a:a,d:0},
      check:function(v){ return v.a!==undefined&&rEq(v.d,Z)&&v.a.n>0&&steepOf(v.a)===want; },
      choices:[ CGf(a,Z), CGf(inv(a),Z, want==='steeper'?'A number between 0 and 1 out front makes it less steep.':'A number bigger than 1 out front makes it steeper.'),
        C('g(x) = f(x)'+sgn(k),{a:ONE,d:R(k,1)},'Adding '+k+' moves the line up, so it misses (0, 0).'),
        C('g(x) = f(x '+MINUS+' '+k+')',{a:ONE,d:R(-k,1)},'That moves the line right, so it misses (0, 0).') ],
      explain:(want==='steeper'?'Bigger than 1':'Between 0 and 1')+' out front makes it '+(want==='steeper'?'steeper':'less steep')+' and keeps (0, 0): '+eq(gfx(a,Z))+'.' }; },
  stGraph:function(){ var a=pick([R(2,1),R(3,1),R(1,2),R(1,3),R(3,2),R(2,3)]), k=ri(1,3), vis=tfSVG(a,0); if(!vis) return null;
    return { topic:'Stretches & compressions', prompt:'f(x) = x is dashed. Which is g(x) (red)?', data:{a:a,d:0}, visual:vis,
      check:truthFn(a,0),
      choices:[ CGb(a,Z), CGb(inv(a),Z,'Rise over run: count up first, then right. That one is flipped.'),
        CGb(neg(a),Z,'The red line goes up from left to right, so it isn’t reflected.'),
        C('f(x)'+sgn(k),{a:ONE,d:R(k,1)},'g still crosses at (0, 0). It got '+(absA(a)>1?'steeper':'less steep')+', not shifted.') ],
      explain:'From (0, 0): up '+a.n+', right '+a.d+'. The slope is '+M(a)+', so g(x) = '+eq(coef(a,'f(x)'))+'.' }; },

  flDescribe:function(){ var p=pick(A_BIG.concat(A_SMALL)), a=neg(p), s=steepOf(a), o=s==='steeper'?'less':'steeper';
    return { topic:'Reflections', prompt:eq('g(x) = '+coef(a,'f(x)'))+'. How does the graph of g compare to '+eq('f(x) = x')+'?', data:{a:a,d:0},
      check:truthDesc(a,0),
      choices:[ CDs({flip:true,steep:s,dy:Z}), CDs({flip:false,steep:s,dy:Z},'The minus out front reflects the line across the x-axis.'),
        CDs({flip:true,steep:o,dy:Z},'The minus flips it, but '+fmtR(p)+(s==='steeper'?' is bigger than 1: still steeper.':' is between 0 and 1: still less steep.')),
        CDs({flip:false,steep:'same',dy:a}, W_MULT) ],
      explain:'The minus reflects it across the x-axis, and '+fmtR(p)+(s==='steeper'?' is bigger than 1, so it’s steeper too.':' is between 0 and 1, so it’s less steep too.') }; },
  flGraph:function(){ var a=pick([R(-2,1),R(-3,1),R(-1,2),R(-1,3),R(-3,2),R(-2,3)]), k=ri(1,3), vis=tfSVG(a,0); if(!vis) return null;
    return { topic:'Reflections', prompt:'f(x) = x is dashed. Which is g(x) (red)?', data:{a:a,d:0}, visual:vis,
      check:truthFn(a,0),
      choices:[ CGb(a,Z), CGb(neg(a),Z,'The red line goes down from left to right, so a is negative.'),
        CGb(inv(a),Z,'Rise over run: count down first, then right. That one is flipped.'),
        Math.random()<0.65? CGb(neg(inv(a)),Z,'Flipped, and the red line goes down, so a is negative.') : C('f(x) '+MINUS+' '+k,{a:ONE,d:R(-k,1)},'g still crosses at (0, 0). It was reflected, not shifted down.') ],
      explain:'From (0, 0): down '+(-a.n)+', right '+a.d+'. The slope is '+M(a)+', so g(x) = '+eq(coef(a,'f(x)'))+'.' }; },
  flStmt:function(){ var p=pick(A_BIG.concat(A_SMALL)), a=Math.random()<0.6?neg(p):p, flip=a.n<0, s=steepOf(a), o=s==='steeper'?'less':'steeper';
    function T(f,st,why){ return C((f?'is':'is not')+' / '+(st==='steeper'?'steeper than':'less steep than'),{flip:f,steep:st},why); }
    var wF=flip?'There’s a minus out front, so it is reflected.':'Nothing negative is out front, so it isn’t reflected.',
        wS=fmtR(p)+(s==='steeper'?' is bigger than 1, so it’s steeper.':' is between 0 and 1, so it’s less steep.');
    return { topic:'Reflections', prompt:eq(gfx(a,Z))+'. The graph of g <b>___</b> reflected across the x-axis and is <b>___</b> the graph of '+eq('f(x) = x')+'.', data:{a:a,d:0},
      check:function(v){ return v.flip===flip&&v.steep===s; },
      choices:[ T(flip,s), T(!flip,s,wF), T(flip,o,wS), T(!flip,o,'Both blanks are off: it '+(flip?'is':'isn’t')+' reflected, and it’s '+(s==='steeper'?'steeper':'less steep')+'.') ],
      explain:(flip?'The minus reflects it':'No minus, so no reflection')+', and '+wS }; },

  adStmt:function(){ var p=pick(A_BIG.concat(A_SMALL,A_FRAC)), a=Math.random()<0.3?neg(p):p, d=nz(-9,9), s=steepOf(a), o=s==='steeper'?'less':'steeper', it=d>0?'greater':'less', io=d>0?'less':'greater';
    function T(st,i,why){ return C((st==='steeper'?'steeper than':'less steep than')+' / '+(i==='same'?'the same as':i+' than'),{steep:st,int:i},why); }
    var wS='a = '+fmtR(a)+': '+fmtR(p)+(s==='steeper'?' is bigger than 1, so g is steeper.':' is between 0 and 1, so g is less steep.'),
        wI='d = '+num(d)+', so g crosses at '+num(d)+': '+it+' than f’s 0.';
    return { topic:'All together: a·f(x) + d', prompt:eq(gfx(a,R(d,1)))+'. The graph of g is <b>___</b> the graph of '+eq('f(x) = x')+' and has a y-intercept <b>___</b> that of f.', data:{a:a,d:d},
      check:function(v){ return v.steep===s&&v.int===it; },
      choices:[ T(s,it), T(o,it,wS), T(s,io,wI), T(s,'same','d isn’t 0, so the y-intercept moved. '+wI) ],
      explain:wS+' '+wI }; },
  adNew:function(){ var a=pick(A_BIG.concat(A_SMALL,A_FRAC)), d=nz(-9,9), s=steepOf(a), o=s==='steeper'?'less':'steeper', up=d>0;
    function T(st,u,why){ return C((st==='steeper'?'Steeper':'Less steep')+'; y-intercept '+(u?'up':'down'),{steep:st,up:u},why); }
    var wS=fmtR(a)+(s==='steeper'?' is bigger than 1, so it’s steeper.':' is between 0 and 1, so it’s less steep.'),
        wI='The y-intercept went from 0 to '+num(d)+': '+(up?'up':'down')+'.';
    return { topic:'All together: a·f(x) + d', prompt:eq('f(x) = x')+' gets a new slope of '+M(a)+' and a new y-intercept of '+B(num(d))+'. Which is true?', data:{a:a,d:d},
      check:function(v){ return v.steep===s&&v.up===up; },
      choices:[ T(s,up), T(o,up,wS), T(s,!up,wI), T(o,!up,'Both are off: it’s '+(s==='steeper'?'steeper':'less steep')+', and the y-intercept went '+(up?'up':'down')+'.') ],
      explain:wS+' '+wI }; },
  adWrite:function(){ var a=pick(A_BIG.concat(A_SMALL,[R(-2,1),R(-3,1),R(-1,2),R(-2,3)])), d=nz(-9,9), D=R(d,1), aTxt=(a.n<0?' '+MINUS+' ':' + ')+fmtR(R(Math.abs(a.n),a.d));
    return { topic:'All together: a·f(x) + d', prompt:eq('f(x) = x')+' gets a new slope of '+M(a)+' and a new y-intercept of '+B(num(d))+'. Which is the new function?', data:{a:a,d:d},
      check:truthFn(a,d),
      choices:[ CGf(a,D), CGf(a,R(-d,1),'Check the sign of d: the y-intercept is '+num(d)+'.'),
        CGf(inv(a),D,'The slope goes out front as it is: '+fmtR(a)+', not '+fmtR(inv(a))+'.'),
        C('g(x) = '+coef(D,'f(x)')+aTxt,{a:D,d:a},'a and d are swapped: slope out front, y-intercept at the end.') ],
      explain:'Slope out front, y-intercept at the end: '+eq(gfx(a,D))+'.' }; },
  adGraph:function(){ var a=pick([R(2,1),R(3,1),R(-2,1),R(-3,1),R(1,2),R(-1,2),R(2,3),R(-2,3)]), d=nz(-4,4), D=R(d,1), vis=tfSVG(a,d); if(!vis) return null;
    var wD='Look where g crosses the y-axis: at '+num(d)+'.', s=Math.random()<0.5? [neg(a),'g goes '+(a.n>0?'up':'down')+' from left to right, so a is '+(a.n>0?'positive':'negative')+'.'] : [inv(a),'Rise over run: count '+(a.n>0?'up':'down')+' first, then right.'];
    return { topic:'All together: a·f(x) + d', prompt:'f(x) = x is dashed. Which is g(x) (red)?', data:{a:a,d:d}, visual:vis,
      check:truthFn(a,d),
      choices:[ CGb(a,D), CGb(a,R(-d,1),wD), CGb(s[0],D,s[1]), CGb(s[0],R(-d,1),s[1]+' '+wD) ],   /* two slopes × two intercepts */
      explain:'Begin at '+B(num(d))+', then move '+(a.n>0?'up ':'down ')+Math.abs(a.n)+', right '+a.d+': g(x) = '+eq(coef(a,'f(x)')+sgnR(D))+'.' }; }

  };
  var TOPICS={ 'Vertical shifts':['vDescribe','vWrite','newYInt'], 'Horizontal shifts':['hDescribe','hWrite'], 'Graphs':['graphEq','graphHow','graphH'], 'New equations':['eqV','eqH','eqCompare','slopeStays'] };
  var BAG=['Vertical shifts','Vertical shifts','Horizontal shifts','Horizontal shifts','Graphs','Graphs','New equations','New equations'];
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q) continue;
      var keys=q.choices.map(function(c){ return c.key; }); if(new Set(keys).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      for(var i=3;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=q.choices[i]; q.choices[i]=q.choices[j]; q.choices[j]=t; }
      q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  var topicBag=[], lastType='';
  return { build:build }; }

/* Functions, Integers and Squares & roots and Graphing were written for the arcade (tools/sets/func.js, int.js, sq.js, plot.js), not taken from a game. */
function makeFunc(PFX){
  /* ================= QUESTION GENERATOR: is the relation a function? =================
     Ordered pairs, tables, mapping diagrams and graphs. Every picture is a 380×380 SVG with the game's
     -graph class, the same box the slope graphs use, so it fits each game's question panel. */
  var MINUS='−';
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function pt(x,y){ return '('+num(x)+', '+num(y)+')'; }
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html}; }
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';
  function svg(h,label){ return '<svg class="'+PFX+'-graph" width="380" height="380" viewBox="0 0 380 380" role="img" aria-label="'+label+'">'+h+'</svg>'; }

  /* a relation: n pairs. A function has n different x's (half the time two of them share a y, the classic trap).
     A non-function repeats one x with two different y's. */
  function relation(isFn,n,lim){ lim=lim||9; var xs=shuffle(range(-lim,lim)).slice(0,isFn?n:n-1), P=[];
    xs.forEach(function(x){ P.push([x,ri(-lim,lim)]); });
    if(!isFn){ var y2; do{ y2=ri(-lim,lim); }while(y2===P[0][1]); P.push([xs[0],y2]); }
    if(Math.random()<0.5){ var a=isFn?0:1, b=isFn?1:2; P[b][1]=P[a][1]; }        /* a repeated y (never on the doubled x) */
    return shuffle(P); }
  function range(a,b){ var r=[]; for(var i=a;i<=b;i++) r.push(i); return r; }
  function ysOf(P,x){ var s={}; P.forEach(function(p){ if(p[0]===x) s[p[1]]=1; }); return Object.keys(s).map(Number); }
  function dupX(P){ for(var i=0;i<P.length;i++) if(ysOf(P,P[i][0]).length>1) return P[i][0]; return null; }
  function dupY(P){ for(var i=0;i<P.length;i++) for(var j=i+1;j<P.length;j++) if(P[i][1]===P[j][1]&&P[i][0]!==P[j][0]) return P[i][1]; return null; }

  /* answers stay short (one line on the narrowest answer button, and short enough for bonus-wave targets): "Yes, it is", or the value that breaks it.
     "No, y = …" is the classic trap: a repeated y never breaks a function. */
  var YES='Yes, it is', ASK=' If not, what breaks it?';
  function noX(x,why){ return C('No, x = '+num(x),{x:x},why); }
  function noY(y,why){ return C('No, y = '+num(y),{y:y},why); }
  var W_Y='A y can repeat. Look for an x with two y’s.';
  function relQ(P,prompt,visual){ var d=dupX(P), r=dupY(P), xs=[]; P.forEach(function(p){ if(xs.indexOf(p[0])<0&&p[0]!==d) xs.push(p[0]); }); shuffle(xs);
    function one(x){ return 'x = '+num(x)+' has only one y.'; }
    var ch= d===null? [ C(YES,{fn:1}), noX(xs[0],one(xs[0])), noX(xs[1],one(xs[1])), r!==null? noY(r,W_Y) : noX(xs[2],one(xs[2])) ]
                    : [ noX(d), C(YES,{fn:1},'x = '+num(d)+' has two y’s.'), noX(xs[0],one(xs[0])), r!==null? noY(r,W_Y) : noX(xs[1],one(xs[1])) ];
    return { topic:'Functions', prompt:prompt, visual:visual||'', data:{P:P}, choices:ch,
      check:function(v){ if(v.fn) return P.every(function(p){ return ysOf(P,p[0]).length===1; });     /* recount every x */
        if(v.x!==undefined) return ysOf(P,v.x).length>1; return false; },                               /* a repeated y never decides it */
      explain: d===null? 'Every x has one y, so it <b>is</b> a function.'+(r!==null?' A repeated y is fine.':'')
        : 'x = <span class="c-ans">'+num(d)+'</span> goes to '+num(ysOf(P,d)[0])+' and '+num(ysOf(P,d)[1])+', so it is <b>not</b> a function.' }; }

  function tableSVG(P){ var n=P.length, h=380/(n+1), s='<rect x="0" y="0" width="380" height="'+h+'" fill="#232838"/>';
    s+='<text x="95" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#C9D1E0"'+FONT+'>x</text><text x="285" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#C9D1E0"'+FONT+'>y</text>';
    P.forEach(function(p,i){ var yy=(i+1)*h+h/2+11;
      s+='<text x="95" y="'+yy+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(p[0])+'</text><text x="285" y="'+yy+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(p[1])+'</text>'; });
    for(var i=1;i<=n;i++) s+='<line x1="0" y1="'+(i*h)+'" x2="380" y2="'+(i*h)+'" stroke="#343B4D" stroke-width="2"/>';
    s+='<line x1="190" y1="0" x2="190" y2="380" stroke="#343B4D" stroke-width="3"/>';
    return svg(s,'Table of x and y values'); }

  function mapSVG(P){ var X=[], Y=[]; P.forEach(function(p){ if(X.indexOf(p[0])<0) X.push(p[0]); if(Y.indexOf(p[1])<0) Y.push(p[1]); });
    X.sort(function(a,b){ return a-b; }); Y.sort(function(a,b){ return a-b; });
    function at(list,i){ return 212+(i-(list.length-1)/2)*64; }
    var s='<defs><marker id="'+PFX+'-mh" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#FFF04D"/></marker></defs>';
    s+='<ellipse cx="80" cy="212" rx="62" ry="158" fill="#1C2130" stroke="#C9D1E0" stroke-width="3"/><ellipse cx="300" cy="212" rx="62" ry="158" fill="#1C2130" stroke="#C9D1E0" stroke-width="3"/>';
    s+='<text x="80" y="38" text-anchor="middle" font-size="30" fill="#C9D1E0"'+FONT+'>x</text><text x="300" y="38" text-anchor="middle" font-size="30" fill="#C9D1E0"'+FONT+'>y</text>';
    P.forEach(function(p){ var y1=at(X,X.indexOf(p[0])), y2=at(Y,Y.indexOf(p[1]));
      s+='<line x1="116" y1="'+y1+'" x2="262" y2="'+y2+'" stroke="#FFF04D" stroke-width="4" marker-end="url(#'+PFX+'-mh)"/>'; });
    X.forEach(function(x,i){ s+='<text x="80" y="'+(at(X,i)+11)+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(x)+'</text>'; });
    Y.forEach(function(y,i){ s+='<text x="300" y="'+(at(Y,i)+11)+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(y)+'</text>'; });
    return svg(s,'Mapping diagram from x to y'); }

  /* graphs: window −6..6 like the slope graphs. A shape is its sampled points (drawn as a path, or as dots),
     plus a vertical line x = bad that hits it twice (non-functions), x-values whose vertical line does not,
     and a horizontal line y = flat that hits it twice when there is one (the horizontal-line trap). */
  function curve(f,t0,t1,step){ var a=[]; for(var t=t0*10;t<=t1*10;t+=step*10) a.push(f(t/10)); return a; }
  function ints(f){ return range(-5,5).filter(f); }
  var SHAPES={
    line:function(){ var m=pick([2,-2,1,-1,3,-3,0.5,-0.5]), b=ri(-3,3); return {path:curve(function(x){ return [x,m*x+b]; },-7,7,0.5),good:ints(function(){ return true; })}; },
    flat:function(){ var c=ri(-4,4); return {path:curve(function(x){ return [x,c]; },-7,7,0.5),good:ints(function(){ return true; })}; },
    para:function(){ var a=pick([1,-1,0.5,-0.5]), h=ri(-2,2), k=a>0?ri(-5,0):ri(0,5); return {path:curve(function(x){ return [x,a*(x-h)*(x-h)+k]; },-7,7,0.1),good:ints(function(){ return true; }),flat:k+a*4}; },
    abs:function(){ var a=pick([1,-1]), h=ri(-2,2), k=a>0?ri(-5,0):ri(0,5); return {path:curve(function(x){ return [x,a*Math.abs(x-h)+k]; },-7,7,0.1),good:ints(function(){ return true; }),flat:k+a*3}; },
    dots:function(){ var P=relation(true,5,5); return {dots:P,good:P.map(function(p){ return p[0]; }),flat:dupY(P)}; },
    vert:function(){ var c=ri(-4,4); return {path:curve(function(y){ return [c,y]; },-7,7,0.5),bad:c,good:ints(function(x){ return x!==c; })}; },
    side:function(){ var a=pick([1,-1,0.5,-0.5]), k=ri(-2,2), h=a>0?ri(-5,0):ri(0,5); return {path:curve(function(y){ return [a*(y-k)*(y-k)+h,y]; },-7,7,0.1),bad:h+a*4,good:ints(function(x){ return a>0?x<h:x>h; })}; },
    sideAbs:function(){ var a=pick([1,-1]), k=ri(-2,2), h=a>0?ri(-5,0):ri(0,5); return {path:curve(function(y){ return [a*Math.abs(y-k)+h,y]; },-7,7,0.1),bad:h+a*2,good:ints(function(x){ return a>0?x<h:x>h; })}; },
    circle:function(){ var r=ri(2,3), h=ri(-5+r,5-r), k=ri(-5+r,5-r), a=[]; for(var i=0;i<=120;i++){ var t=i*Math.PI/60; a.push([h+r*Math.cos(t),k+r*Math.sin(t)]); }
      return {path:a,bad:h+pick([-1,0,1]),good:ints(function(x){ return Math.abs(x-h)>r; }),flat:k}; },
    dotsNo:function(){ var P=relation(false,5,5), d=dupX(P); return {dots:P,bad:d,good:P.map(function(p){ return p[0]; }).filter(function(x){ return x!==d; }),flat:dupY(P)}; }
  };
  function gSVG(sh){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='';
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#2A3142" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'; });
    h+='<text x="'+(S-8)+'" y="'+(+Y(0)-10)+'" text-anchor="end" font-size="22" fill="#C9D1E0"'+FONT+'>x</text><text x="'+(+X(0)+10)+'" y="22" font-size="22" fill="#C9D1E0"'+FONT+'>y</text>';
    if(sh.path) h+='<path d="M'+sh.path.map(function(p){ return X(p[0])+' '+Y(p[1]); }).join('L')+'" fill="none" stroke="#FF4B4B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
    (sh.dots||[]).forEach(function(p){ h+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="10" fill="#FFF04D" stroke="#0E1016" stroke-width="3"/>'; });
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Graph">'+h+'</svg>'; }
  /* the checks read only what is drawn inside the window. vlt: does any x carry two different y's?
     hits(a): how many times the vertical line x = a meets the drawing (a segment lying on it counts as many). */
  function inWin(sh){ return (sh.path||sh.dots).filter(function(p){ return Math.abs(p[0])<=6&&Math.abs(p[1])<=6; }); }
  function vlt(sh){ var seen={}, pts=inWin(sh);
    for(var i=0;i<pts.length;i++){ var k=pts[i][0].toFixed(5), y=pts[i][1]; if(seen[k]!==undefined&&Math.abs(seen[k]-y)>0.05) return false; if(seen[k]===undefined) seen[k]=y; }
    return true; }
  function hits(sh,a){ var pts=inWin(sh), n=0;
    if(sh.dots) return pts.filter(function(p){ return p[0]===a; }).length;
    for(var i=0;i<pts.length;i++){ var d=pts[i][0]-a; if(Math.abs(d)<1e-9) n++; else if(i+1<pts.length){ var e=pts[i+1][0]-a; if(Math.abs(e)>=1e-9&&d*e<0) n++; } }
    return n; }

  function graphQ(fn){ var sh=SHAPES[pick(fn?['line','flat','para','para','abs','abs','dots']:['vert','side','side','sideAbs','circle','circle','dotsNo'])](), g=shuffle(sh.good.slice());
    var W_G=function(x){ return 'The vertical line x = '+num(x)+' doesn’t hit it twice.'; }, W_F='That’s a horizontal line. Test with vertical lines.';
    var trap= sh.flat!==undefined&&sh.flat!==null&&Math.abs(sh.flat)<=5? noY(sh.flat,W_F) : null, ch;
    if(fn) ch=[ C(YES,{fn:1}), noX(g[0],W_G(g[0])), noX(g[1],W_G(g[1])), trap||noX(g[2],W_G(g[2])) ];
    else { if(!g.length||Math.abs(sh.bad)>5) return null;
      ch=[ noX(sh.bad), C(YES,{fn:1},'Some vertical line hits it twice.'), noX(g[0],W_G(g[0])), trap||(g[1]!==undefined?noX(g[1],W_G(g[1])):null) ]; if(!ch[3]) return null; }
    return { topic:'Functions', prompt:'Is the graph a function?'+ASK, visual:gSVG(sh), data:{sh:sh}, choices:ch,
      check:function(v){ if(v.fn) return vlt(sh); if(v.x!==undefined) return hits(sh,v.x)>1; return false; },
      explain: fn? 'No vertical line hits it twice, so it <b>is</b> a function.' : 'The vertical line x = <span class="c-ans">'+num(sh.bad)+'</span> hits it twice, so it is <b>not</b> a function.' }; }

  var GEN={
  fnPoints:function(){ var P=relation(Math.random()<0.5,ri(4,5));
    return relQ(P,'Is it a function?'+ASK+' <span class="c-pt">{'+P.map(function(p){ return pt(p[0],p[1]); }).join(', ')+'}</span>'); },
  fnTable:function(){ var P=relation(Math.random()<0.5,ri(4,5)); return relQ(P,'Is the table a function?'+ASK,tableSVG(P)); },
  fnMap:function(){ var P=relation(Math.random()<0.5,4); return relQ(P,'Is the mapping a function?'+ASK,mapSVG(P)); },
  fnGraph:function(){ return graphQ(Math.random()<0.5); }
  };
  function build(type){ for(var tries=0;tries<300;tries++){ var q=GEN[type](); if(!q) continue;
      var keys=q.choices.map(function(c){ return c.key; }); if(new Set(keys).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      for(var i=3;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=q.choices[i]; q.choices[i]=q.choices[j]; q.choices[j]=t; }
      q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeInt(PFX){
  /* ================= QUESTION GENERATOR: integers =================
     Adding and subtracting integers from 1 to 100 (either sign), and multiplying signed facts to 12.
     Prompts sit in a span that is at most 80px tall, so "−100 − (−100) = ?" fits the facts games' one-line prompt. */
  var MINUS='−';
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function par(n){ return n<0? '('+num(n)+')' : ''+n; }
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html}; }
  function eq(h){ return '<span class="'+PFX+'-eq" style="font-size:clamp(56px,1em,80px);white-space:nowrap">'+h+'</span>'; }
  function eqS(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function signed(lo,hi){ var v=ri(lo,hi); return Math.random()<0.5? -v : v; }
  /* at least one negative most of the time: that is the skill */
  function pair(lo,hi){ var a=signed(lo,hi), b=signed(lo,hi); if(a>0&&b>0&&Math.random()<0.8){ if(Math.random()<0.5) a=-a; else b=-b; } return [a,b]; }
  function choices(ans,cands){ var ch=[C(num(ans),ans)], seen={}; seen[ans]=1;
    cands.forEach(function(c){ if(ch.length<4&&!seen[c[0]]&&Math.abs(c[0])<=200){ seen[c[0]]=1; ch.push(C(num(c[0]),c[0],c[1])); } }); return ch; }
  /* the rule, ending on the answer: "Different signs: 82 − 47 = 35, keep the sign of −82: −35." */
  function addRule(a,b){ var A=Math.abs(a), B=Math.abs(b), s='<span class="c-ans">'+num(a+b)+'</span>.';
    if((a<0)===(b<0)) return 'Same signs: add '+A+' + '+B+' = '+(A+B)+' and keep the sign: '+s;
    return 'Different signs: '+Math.max(A,B)+' − '+Math.min(A,B)+' = '+Math.abs(a+b)+', keep the sign of '+num(A>B?a:b)+': '+s; }
  var GEN={
  intAdd:function(){ var p=pair(1,100), a=p[0], b=p[1], s=a+b, A=Math.abs(a), B=Math.abs(b), big=A>B?a:b; if(A===B) return null;
    var same=(a<0)===(b<0), wrongWay=same? (a<0?-1:1)*Math.abs(A-B) : (big<0?-1:1)*(A+B);
    return { topic:'Adding integers', prompt:eq(num(a)+' + '+par(b)+' = ?'), data:{a:a,b:b},
      check:function(v){ return v-b===a; },                                                       /* undo the addition */
      choices:choices(s,[[-s,'Check the sign.'],[wrongWay,same?'Same signs: add the sizes.':'Different signs: subtract the sizes.'],
        [-wrongWay,same?'Same signs: add the sizes and keep the sign.':'Different signs: subtract the sizes.'],[s+(Math.random()<0.5?10:-10),'Check your regrouping.']]),
      explain:addRule(a,b) }; },
  intSub:function(){ var p=pair(1,100), a=p[0], b=p[1], d=a-b; if(Math.abs(a)===Math.abs(b)) return null;
    return { topic:'Subtracting integers', prompt:eq(num(a)+' − '+par(b)+' = ?'), data:{a:a,b:b},
      check:function(v){ return v+b===a; },                                                       /* undo the subtraction */
      choices:choices(d,[[a+b,'Subtracting means adding the opposite.'],[-d,'Check the sign.'],[-(a+b),'Add the opposite first, then use the sign rules.'],
        [d+(Math.random()<0.5?10:-10),'Check your regrouping.']]),
      explain:'Add the opposite: '+eqS(num(a)+' − '+par(b)+' = '+num(a)+' + '+par(-b)+' = <span class="c-ans">'+num(d)+'</span>')+'.' }; },
  intMul:function(){ var p=pair(2,12), a=p[0], b=p[1], m=a*b, A=Math.abs(a), B=Math.abs(b), sg=m<0?-1:1, n=sg*[(A+1)*B,A*(B+1),(A-1)*B,A*(B-1)][ri(0,3)];
    var rule=(a<0)===(b<0)? 'Same signs give a positive.' : 'Different signs give a negative.';
    return { topic:'Multiplying integers', prompt:eq(num(a)+' × '+par(b)+' = ?'), data:{a:a,b:b},
      check:function(v){ var t=0; for(var i=0;i<A;i++) t+=b; return v===(a<0?-t:t); },          /* repeated addition, separate from a*b */
      choices:choices(m,[[-m,'Check the sign. '+rule],[n,'Check the fact: '+A+' × '+B+' = '+(A*B)+'.'],[-n,'Check the fact and the sign.'],[a+b,'You added. This problem multiplies.']]),
      explain:rule+' '+A+' × '+B+' = '+(A*B)+', so '+eqS(num(a)+' × '+par(b)+' = <span class="c-ans">'+num(m)+'</span>')+'.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; }); q.choices.sort(function(x,y){ return x.val-y.val; });   // smallest to largest, quick to scan
      q.visual=''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeSq(PFX){
  /* ================= QUESTION GENERATOR: squares & square roots =================
     Squaring 1–15, square roots of perfect squares to 225, negative bases ((−7)² vs −7²), and estimating
     a square root between two whole numbers. Prompts are short, like the facts, so the set keeps the one-line prompt. */
  var MINUS='−';
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html}; }
  function eq(h,max){ return '<span class="'+PFX+'-eq" style="font-size:clamp(48px,1em,'+(max||80)+'px);white-space:nowrap">'+h+'</span>'; }
  function eqS(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function rt(n){ return '√<span style="text-decoration:overline">'+n+'</span>'; }
  function ans(h){ return '<span class="c-ans">'+h+'</span>'; }
  function times(a,b){ var t=0; for(var i=0;i<Math.abs(a);i++) t+=b; return a<0?-t:t; }          /* repeated addition, separate from a*b */
  /* wrong answers in plausibility order, with a random number of them below the answer: choices are sorted
     smallest to largest, so this keeps the right answer from always sitting in the same spot */
  function spread(a,cands,min){ var lo=[], hi=[], seen={}; seen[a]=1;
    cands.forEach(function(c){ if(c[0]<min||seen[c[0]]) return; seen[c[0]]=1; (c[0]<a?lo:hi).push(c); });
    var k=Math.floor(Math.random()*4), out=lo.slice(0,k); out=out.concat(hi.slice(0,3-out.length)); return out.concat(lo.slice(k,k+3-out.length)); }
  function choices(a,cands,label){ label=label||num; var ch=[C(label(a),a)], seen={}; seen[a]=1;
    cands.forEach(function(c){ if(ch.length<4&&!seen[c[0]]&&c[0]>=0){ seen[c[0]]=1; ch.push(C(label(c[0]),c[0],c[1])); } }); return ch; }
  var GEN={
  sqSquare:function(){ var n=ri(2,15), s=n*n;
    return { topic:'Squaring', prompt:eq(n+'² = ?'), data:{n:n},
      check:function(v){ return v===times(n,n); },
      choices:choices(s,spread(s,[[2*n,n+'² means '+n+' × '+n+', not '+n+' × 2.'],[(n+1)*(n+1),'That is '+(n+1)+'².'],[(n-1)*(n-1),'That is '+(n-1)+'².'],
        [n*(n+1),'That is '+n+' × '+(n+1)+'.'],[n*(n-1),'That is '+n+' × '+(n-1)+'.'],[s+10,'Check the multiplication.'],[s-10,'Check the multiplication.'],[n+2,n+'² means '+n+' × '+n+'.']],1)),
      explain:n+'² means '+n+' × '+n+' = '+ans(s)+'.' }; },
  sqRoot:function(){ var n=ri(2,15), s=n*n;
    return { topic:'Square roots', prompt:eq(rt(s)+' = ?'), data:{n:n},
      check:function(v){ return v>=0 && times(v,v)===s; },                                     /* the positive number that times itself makes s */
      choices:choices(n,spread(n,[[Math.round(s/2),'Square root doesn’t mean half. Find the number that times itself makes '+s+'.']].concat([1,-1,2,-2,-3].map(function(d){ var k=n+d; return [k,'Check: '+k+' × '+k+' = '+(k*k)+'.']; })),1)),
      explain:rt(s)+' asks what number times itself makes '+s+': '+n+' × '+n+' = '+s+', so '+eqS(rt(s)+' = '+ans(n))+'.' }; },
  sqNeg:function(){ var n=ri(2,12), s=n*n, paren=Math.random()<0.6, a=paren?s:-s;
    var p=paren? '('+num(-n)+')²' : num(-n)+'²', sg=paren?1:-1, k=n+(Math.random()<0.5?1:-1);
    var third= Math.random()<0.34? C(num(-sg*2*n),-sg*2*n,'Squaring means times itself, not times 2. Then check the sign.') : C(num(sg*k*k),sg*k*k,'That is '+(paren?'':MINUS)+k+'².');
    return { topic:'Negatives', prompt:eq(p+' = ?'), data:{n:n,paren:paren},
      check:function(v){ return v===(paren? times(-n,-n) : -times(n,n)); },
      choices:[ C(num(a),a), C(num(-a),-a, paren? 'The negative is inside the parentheses, so it gets squared too.' : 'No parentheses: square '+n+' first, then put the negative in front.'),
        C(num(sg*2*n),sg*2*n,'Squaring means times itself, not times 2.'), third ],
      explain: paren? 'The negative is inside: ('+num(-n)+')('+num(-n)+') = '+ans(num(s))+'.' : 'Square first, then the negative: '+MINUS+'('+n+' × '+n+') = '+ans(num(-s))+'.' }; },
  sqEst:function(){ var lo=ri(2,14), N=ri(lo*lo+1,(lo+1)*(lo+1)-1), half=Math.floor(N/2);
    function lab(k){ return k+' and '+(k+1); }
    return { topic:'Estimating roots', prompt:eq(rt(N)+' is between',62), data:{N:N},
      check:function(v){ return times(v,v)<N && N<times(v+1,v+1); },
      choices:choices(lo,spread(lo,[[half,'That is about half of '+N+'. Compare '+N+' to perfect squares.']].concat([1,-1,2,-2,-3].map(function(d){ var k=lo+d;
        return [k, d>0? k+'² = '+(k*k)+', which is more than '+N+'.' : (k+1)+'² = '+((k+1)*(k+1))+' is still under '+N+', so go higher.']; })),1),lab),
      explain:lo+'² = '+(lo*lo)+' and '+(lo+1)+'² = '+((lo+1)*(lo+1))+'. '+N+' is between them, so '+rt(N)+' is between '+ans(lab(lo))+'.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; }); q.choices.sort(function(x,y){ return x.val-y.val; });   // smallest to largest, quick to scan
      q.visual=''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makePlot(PFX,withB){
  /* ================= QUESTION GENERATOR: graphing slope-intercept lines =================
     withB false: y = mx (through the origin). withB true: y = mx + b with b ≠ 0.
     Pick the line that matches the equation, read the equation off a graph, plot it (start point and rise/run move),
     and points on the line. Graphs use the same 380×380 -graph box as the slope set, so they fit every game. */
  var MINUS='−';
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
  function R(n,d){ if(d<0){ n=-n; d=-d; } var g=gcd(n,d)||1; return {n:n/g,d:d/g}; }
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function fmtR(r){ if(r.d===1) return num(r.n); return (r.n<0?MINUS:'')+frac(Math.abs(r.n),r.d); }
  function coef(r,v){ if(r.d===1&&r.n===1) return v; if(r.d===1&&r.n===-1) return MINUS+v; return fmtR(r)+v; }
  function sgnR(r){ return r.n>0? ' + '+fmtR(r) : r.n<0? ' '+MINUS+' '+fmtR(R(-r.n,r.d)) : ''; }
  function pt(x,y){ return '('+num(x)+', '+num(y)+')'; }
  function rEq(a,b){ return a.n*b.d===b.n*a.d; }
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html}; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function yeq(m,b){ return 'y = '+coef(m,'x')+sgnR(b||R(0,1)); }
  function M(r){ return '<span class="c-m">'+fmtR(r)+'</span>'; }
  function B(v){ return '<span class="c-b">'+v+'</span>'; }
  function lc(s){ return s.charAt(0).toLowerCase()+s.slice(1); }
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';
  var SLOPES=[2,-2,3,-3,4,-4].map(function(n){ return R(n,1); }).concat(
    [[1,2],[-1,2],[1,3],[-1,3],[2,3],[-2,3],[3,2],[-3,2],[3,4],[-3,4]].map(function(a){ return R(a[0],a[1]); }));
  function move(r){ return (r.n>0?'Up ':'Down ')+Math.abs(r.n)+', right '+r.d; }
  function newB(){ return withB? nz(-4,4) : 0; }
  var START=withB? 'the y-intercept' : '(0, 0)';

  /* grid −6..6. Each line {m,b,col,label}; a label sits on its line near the right edge of what is visible. */
  var COLS=['#FF4B4B','#3DE0FF','#FFF04D','#FF8BD8'];
  /* labels: for each line, the visible spot farthest from the other lines and labels (so a label never sits on a crossing) */
  function dist(L,p){ var k=L.m.n/L.m.d; return Math.abs(k*p[0]-p[1]+L.b)/Math.sqrt(k*k+1); }
  function place(lines){ var spots=[];
    lines.forEach(function(L){ var k=L.m.n/L.m.d, best=null, bs=-1;
      for(var x=-4.6;x<=4.61;x+=0.1){ var p=[x,k*x+L.b]; if(Math.abs(p[1])>4.6) continue;
        var sc=Math.min.apply(null,lines.filter(function(o){ return o!==L; }).map(function(o){ return dist(o,p); }).concat(spots.map(function(q){ return Math.hypot(q[0]-p[0],q[1]-p[1])/1.6; })).concat([9]));
        if(sc>bs){ bs=sc; best=p; } }
      spots.push(best); L.at=best; L.room=bs; }); }
  function gSVG(lines,dots){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='';
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#2A3142" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'; });
    lines.forEach(function(L){ var k=L.m.n/L.m.d;
      h+='<line x1="'+X(-7)+'" y1="'+Y(-7*k+L.b)+'" x2="'+X(7)+'" y2="'+Y(7*k+L.b)+'" stroke="'+L.col+'" stroke-width="5" stroke-linecap="round"/>'; });
    lines.forEach(function(L){ if(!L.label) return; var p=L.at;
      h+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="17" fill="#0E1016" stroke="'+L.col+'" stroke-width="4"/><text x="'+X(p[0])+'" y="'+(+Y(p[1])+8)+'" text-anchor="middle" font-size="22" fill="'+L.col+'"'+FONT+'>'+L.label+'</text>'; });
    (dots||[]).forEach(function(p){ h+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="9" fill="#FFF04D" stroke="#0E1016" stroke-width="3"/>'; });
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Graph of lines">'+h+'</svg>'; }
  /* every label must be visible and clear of the others */
  function roomy(lines){ place(lines); return lines.every(function(L){ return L.at&&L.room>=0.8; }); }
  function same(a,b){ return rEq(a.m,b.m)&&a.b===b.b; }

  var GEN={
  plotMatch:function(){ var m=pick(SLOPES), b=newB(), ok={m:m,b:b}, set=[ok,{m:R(-m.n,m.d),b:b},{m:R(m.d,m.n),b:b}];
    set.push(withB? {m:m,b:-b} : {m:R(m.n+(m.n>0?1:-1)*m.d,m.d),b:0});
    if(set.some(function(s,i){ return set.some(function(t,j){ return j<i&&same(s,t); }); })) return null;
    var order=shuffle([0,1,2,3]), L='ABCD', lines=[], idx=[];
    order.forEach(function(k,pos){ lines.push({m:set[k].m,b:set[k].b,col:COLS[pos],label:L[pos]}); idx[k]=pos; });
    if(!roomy(lines)) return null;
    var how='Start at '+(withB?pt(0,b):'(0, 0)')+' and go '+lc(move(m))+'.';
    var why={1:'That line goes the other way.', 2:'That line has rise and run flipped.', 3: withB? 'That line crosses the y-axis at '+num(-b)+'.' : 'Check the steepness.'};
    return { topic:'Pick the line', prompt:'Which line is '+eq(yeq(m,R(b,1)))+'?', visual:gSVG(lines), data:{m:m,b:b}, keepOrder:true,
      check:function(v){ var s=lines[v.i]; return s.m.n*m.d===m.n*s.m.d && s.b===b; },                /* the labeled line has slope m and crosses at b */
      choices:[0,1,2,3].map(function(k){ return C('Line '+L[idx[k]],{i:idx[k]},k?why[k]:''); }),
      explain:how+' That’s <span class="c-ans">Line '+L[idx[0]]+'</span>.' }; },
  plotEq:function(){ var m=pick(SLOPES), b=newB(); if(Math.abs(b+m.n)>5) return null;
    var c4= withB? (m.d===1&&Math.abs(m.n)!==Math.abs(b)? C(yeq(R(b,1),m),{m:R(b,1),b:m},'Swapped: the slope goes with x.') : C(yeq(m,R(-b,1)),{m:m,b:R(-b,1)},'Check where it crosses the y-axis.'))
                 : C('y = x + '+(m.d===1?Math.abs(m.n):frac(Math.abs(m.n),m.d)),{m:R(1,1),b:R(Math.abs(m.n),m.d)},'It goes through (0, 0), so b = 0.');
    var N1=R(-m.n,m.d), F1=R(m.d,m.n), F2=R(-m.d,m.n), wN=m.n>0?'Uphill means a positive slope.':'Downhill means a negative slope.', wF='That is run over rise.', wB='Check where it crosses the y-axis.', one=Math.abs(m.n)===m.d;
    function Q(mm,bb,why){ return C(yeq(mm,R(bb,1)),{m:mm,b:R(bb,1)},why); }
    var S= one||Math.random()<0.5? [N1,wN] : [F1,wF];
    /* two slopes × two intercepts (or, through (0, 0), the slope flipped and negated), so the choices themselves don't point at the answer */
    var set= withB&&b!==0? [Q(m,b),Q(S[0],b,S[1]),Q(m,-b,wB),Q(S[0],-b,S[1]+' '+wB)] : !one? [Q(m,b),Q(N1,b,wN),Q(F1,b,wF),Q(F2,b,wF+' '+wN)] : null;
    return { topic:'Write the equation', prompt:'Which equation matches the line?', visual:gSVG([{m:m,b:b,col:COLS[0]}],[[0,b],[m.d,b+m.n]]), data:{m:m,b:b},
      check:function(v){ return rEq(v.m,R((b+m.n)-b,m.d)) && rEq(v.b,R(b,1)); },                     /* slope between the dots, and where it crosses x = 0 */
      choices:set||[ C(yeq(m,R(b,1)),{m:m,b:R(b,1)}), C(yeq(R(-m.n,m.d),R(b,1)),{m:R(-m.n,m.d),b:R(b,1)},m.n>0?'Uphill means a positive slope.':'Downhill means a negative slope.'),
        C(yeq(R(m.d,m.n),R(b,1)),{m:R(m.d,m.n),b:R(b,1)},'That is run over rise.'), c4 ],
      explain:(withB?'b = '+B(num(b))+', ':'')+'slope = '+M(m)+' ('+lc(move(m))+').' }; },
  plotSteps:function(){ var m=pick(SLOPES), b=newB(); if(Math.abs(m.n)===m.d) return null;
    var E=eq(yeq(m,R(b,1)));
    if(withB&&Math.random()<0.4){                                                                   /* where does the graph start? */
      return { topic:'Plot it', prompt:'To graph '+E+', which point do you plot first?', data:{m:m,b:b},
        check:function(v){ return v.x===0 && v.y===b; },                                               /* the y-intercept: x = 0 */
        choices:[ C(pt(0,b),{x:0,y:b}), C(pt(b,0),{x:b,y:0},'That point is on the x-axis.'),
          C(pt(0,-b),{x:0,y:-b},'Keep b’s sign: b = '+num(b)+'.'), C(pt(m.d,m.n),{x:m.d,y:m.n},'That comes from the slope. Plot b first.') ],
        explain:'Start at b: <span class="c-ans">'+pt(0,b)+'</span>.' }; }
    function mv(r,u,why){ return C((r>0?'Up ':'Down ')+Math.abs(r)+', right '+u,{rise:r,run:u},why); }
    return { topic:'Plot it', prompt:'Graph '+E+'. Start at '+(withB?pt(0,b):'(0, 0)')+'. Which move gets to the next point?', data:{m:m,b:b},
      check:function(v){ return v.rise*m.d===m.n*v.run; },                                            /* rise/run equals m */
      choices:[ mv(m.n,m.d), mv(-m.n,m.d,'Check the sign.'),
        mv(m.n>0?m.d:-m.d,Math.abs(m.n),'Rise is the top, run is the bottom.'), mv(m.n>0?-m.d:m.d,Math.abs(m.n),'Rise over run, with the sign.') ],
      explain:'Rise over run: '+lc(move(m))+', to <span class="c-ans">'+pt(m.d,b+m.n)+'</span>.' }; },
  plotPoint:function(){ var m=pick(SLOPES), b=newB(), k=pick([1,1,2,-1]), x=m.d*k, y=m.n*k+b; if(Math.abs(y)>12||(withB&&y===m.n*k)) return null;
    return { topic:'Points on the line', prompt:'Which point is on '+eq(yeq(m,R(b,1)))+'?', data:{m:m,b:b},
      check:function(v){ return (v.y-b)*m.d===m.n*v.x; },                                             /* y − b = mx, cross-multiplied */
      choices:[ C(pt(x,y),{x:x,y:y}), C(pt(y,x),{x:y,y:x},'x and y are swapped.'),
        withB? C(pt(x,m.n*k),{x:x,y:m.n*k},'Don’t forget b.') : C(pt(x,-y),{x:x,y:-y},'Check the slope’s sign.'),
        withB? C(pt(x,m.n*k-b),{x:x,y:m.n*k-b},'Check b’s sign.') : C(pt(0,m.n),{x:0,y:m.n},'At x = 0, y is 0.') ],
      explain:'y = '+fmtR(m)+' · '+(x<0?'('+num(x)+')':num(x))+(withB?(b>0?' + '+b:' '+MINUS+' '+(-b)):'')+' = '+num(y)+': <span class="c-ans">'+pt(x,y)+'</span>.' }; }
  };
  function build(type){ for(var tries=0;tries<500;tries++){ var q=GEN[type](); if(!q) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      if(q.keepOrder) q.choices.sort(function(a,b){ return a.val.i-b.val.i; });                // Line A, B, C, D
      else for(var i=3;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=q.choices[i]; q.choices[i]=q.choices[j]; q.choices[j]=t; }
      delete q.keepOrder; q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }
function makePlot0(PFX){ return makePlot(PFX,false); }
function makePlotB(PFX){ return makePlot(PFX,true); }

function makeFam(PFX){
  /* ================= QUESTION GENERATOR: function families =================
     Name the family from an equation or a graph: linear, quadratic or exponential. "None of these" is right now and then
     (absolute value, square root, cube, 1/x) so students check the shape instead of guessing among three.
     The answer is checked by numbers alone: constant differences (linear), constant second differences (quadratic),
     constant ratios (exponential), on two windows of x. */
  var MINUS='−';
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function cx(c,v){ return c===1? v : c===-1? MINUS+v : num(c)+v; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html}; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function sup(h){ return '<sup>'+h+'</sup>'; }
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';
  var FAM=['lin','quad','exp','none'], LABEL={lin:'Linear',quad:'Quadratic',exp:'Exponential',none:'None of these'};

  /* each maker returns {f, html, kind} — kind only picks the explanation; the check never reads it */
  var MAKE={
    lin:[ function(){ var m=nz(-5,5), b=nz(-9,9); return {f:function(x){ return m*x+b; }, html:'y = '+cx(m,'x')+sgn(b), kind:'line'}; },
          function(){ var m=nz(-4,4), b=nz(-9,9); return {f:function(x){ return b+m*x; }, html:'y = '+num(b)+(m>0?' + ':' '+MINUS+' ')+cx(Math.abs(m),'x'), kind:'line'}; },
          function(){ var d=pick([2,3,4]), n=pick([1,-1,3,-3]), b=nz(-6,6); if(Math.abs(n)===d) return null; return {f:function(x){ return n*x/d+b; }, html:'y = '+(n<0?MINUS:'')+frac(Math.abs(n),d)+'x'+sgn(b), kind:'line'}; },
          function(){ var m=pick([2,3,4,5,10]); return {f:function(x){ return m*x; }, html:'y = '+m+'x', kind:'line'}; } ],
    quad:[ function(){ var a=nz(-3,3), c=nz(-9,9); return {f:function(x){ return a*x*x+c; }, html:'y = '+cx(a,'x'+sup(2))+sgn(c), kind:'para'}; },
           function(){ var a=nz(-2,3), b=nz(-6,6), c=nz(-9,9); return {f:function(x){ return a*x*x+b*x+c; }, html:'y = '+cx(a,'x'+sup(2))+(b>0?' + ':' '+MINUS+' ')+cx(Math.abs(b),'x')+sgn(c), kind:'para'}; },
           function(){ var a=pick([1,-1,2]), h=nz(-5,5), k=nz(-9,9); return {f:function(x){ return a*(x-h)*(x-h)+k; }, html:'y = '+(a===1?'':a===-1?MINUS:a)+'(x'+sgn(-h)+')'+sup(2)+sgn(k), kind:'para'}; },
           function(){ var p=nz(-6,6); return {f:function(x){ return x*(x+p); }, html:'y = x(x'+sgn(p)+')', kind:'para'}; } ],
    exp:[ function(){ var a=pick([1,2,3,4,5,10]), b=pick([2,3,4,5]); return {f:function(x){ return a*Math.pow(b,x); }, html:'y = '+(a===1?'':a+'(')+b+(a===1?'':')')+sup('x'), kind:'grow'}; },
          function(){ var a=pick([2,4,8,10,50,100]); return {f:function(x){ return a*Math.pow(0.5,x); }, html:'y = '+a+'('+frac(1,2)+')'+sup('x'), kind:'decay'}; },
          function(){ var a=pick([100,200,500,1000]), r=pick(['1.05','1.1','0.9','0.8','1.5']); return {f:function(x){ return a*Math.pow(+r,x); }, html:'y = '+a+'('+r+')'+sup('x'), kind:+r>1?'grow':'decay'}; },
          function(){ var b=pick([2,3,5]); return {f:function(x){ return Math.pow(b,x); }, html:'y = '+b+sup('x'), kind:'grow'}; } ],
    none:[ function(){ var c=nz(-5,5); return {f:function(x){ return Math.abs(x)+c; }, html:'y = |x|'+sgn(c), kind:'abs'}; },
           function(){ var c=nz(-5,5); return {f:function(x){ return Math.sqrt(x)+c; }, html:'y = √<span style="text-decoration:overline">x</span>'+sgn(c), kind:'root'}; },
           function(){ var c=nz(-5,5); return {f:function(x){ return x*x*x+c; }, html:'y = x'+sup(3)+sgn(c), kind:'cube'}; },
           function(){ var k=pick([1,2,4,6]); return {f:function(x){ return k/x; }, html:'y = '+frac(k,'x'), kind:'inv'}; } ]
  };
  /* family by numbers alone; both windows must agree */
  function famOf(vals){ var d1=[], d2=[], r=[]; for(var i=1;i<vals.length;i++) d1.push(vals[i]-vals[i-1]); for(i=1;i<d1.length;i++) d2.push(d1[i]-d1[i-1]);
    for(i=1;i<vals.length;i++) r.push(vals[i-1]===0? NaN : vals[i]/vals[i-1]);
    function flat(a){ return a.every(function(v){ return isFinite(v)&&Math.abs(v-a[0])<1e-9*Math.max(1,Math.abs(a[0])); }); }
    if(flat(d1)&&Math.abs(d1[0])>1e-9) return 'lin'; if(flat(d2)&&Math.abs(d2[0])>1e-9) return 'quad'; if(flat(r)&&r[0]>0&&Math.abs(r[0]-1)>1e-9) return 'exp'; return 'none'; }
  function classify(f){ var out=null;
    [[-2,-1,0,1,2],[1,2,3,4,5]].forEach(function(xs){ var v=xs.map(f); if(!v.every(isFinite)) return; var t=famOf(v); out= out===null||out===t? t : 'none'; });
    return out||'none'; }

  var WHY={ lin:'Linear: x has power 1, a straight line.', quad:'Quadratic: it has x'+sup(2)+', a parabola.',
    exp:'Exponential: x is the exponent.', none:'It’s one of the three. Look at where x is.' };
  var WHYG={ lin:'Linear: a straight line.', quad:'Quadratic: a U shape (a parabola), up or down.', exp:'Exponential: flat on one side, then it bends and gets steep.', none:'It’s one of the three. Check the shape.' };
  var EXPL={ line:'x has power 1: <b>linear</b>.', para:'The highest power of x is 2: <b>quadratic</b>.',
    grow:'x is the exponent: <b>exponential</b> growth.', decay:'x is the exponent: <b>exponential</b> decay.',
    abs:'Absolute value: <b>none of these</b>.', root:'Square root: <b>none of these</b>.', cube:'x has power 3: <b>none of these</b>.', inv:'x is in the denominator: <b>none of these</b>.' };
  var EXPLG={ line:'A straight line is <b>linear</b>.', para:'A U-shaped parabola is <b>quadratic</b>.', grow:'Flat near 0, then shoots up: <b>exponential</b> growth.',
    decay:'Drops fast, then flattens near 0: <b>exponential</b> decay.', abs:'A V shape: <b>none of these</b>.',
    root:'Starts at a point and bends: <b>none of these</b>.', cube:'Rises, flattens, rises: <b>none of these</b>.', inv:'Two separate pieces: <b>none of these</b>.' };

  function gSVG(f){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='', segs=[], cur=[];
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#2A3142" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'; });
    for(var t=-700;t<=700;t+=4){ var x=t/100, y=f(x); if(isFinite(y)&&Math.abs(y)<9) cur.push(X(x)+' '+Y(y)); else if(cur.length){ segs.push(cur); cur=[]; } }
    if(cur.length) segs.push(cur);
    segs.forEach(function(s){ if(s.length>1) h+='<path d="M'+s.join('L')+'" fill="none" stroke="#FF4B4B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'; });
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Graph of a function">'+h+'</svg>'; }
  /* graphs need the shape on screen: some of the curve inside the window, and a parabola's turn visible */
  function shows(g,fam){ var on=0; for(var x=-5;x<=5;x+=0.5){ var y=g.f(x); if(isFinite(y)&&Math.abs(y)<=5.5) on++; } if(on<6) return false;
    if(fam==='quad'){ var best=null; for(x=-5;x<=5;x+=0.25){ var v=g.f(x); if(best===null||Math.abs(g.f(x+0.25)-v)+Math.abs(v-g.f(x-0.25))<best[1]) best=[x,Math.abs(g.f(x+0.25)-v)+Math.abs(v-g.f(x-0.25))]; }
      return Math.abs(best[0])<=3&&Math.abs(g.f(best[0]))<=4; }                               /* the turn sits near the middle, so both arms show */
    return true; }

  function famQ(graph){ var fam=pick(['lin','lin','quad','quad','exp','exp','none']), g=pick(MAKE[fam])(); if(!g) return null;
    if(graph){ if(fam==='exp'&&(g.f(0)>3||g.f(0)<0.4)) return null; if(fam==='lin'&&Math.abs(g.f(1)-g.f(0))>3) return null; if(fam==='quad'&&Math.abs(g.f(1)+g.f(-1)-2*g.f(0))>4) return null; if(!shows(g,fam)) return null; }
    var order=[fam].concat(FAM.filter(function(k){ return k!==fam; }));
    return { topic:graph?'From the graph':'From the equation', prompt: graph? 'Which family is this function?' : 'Which family is '+eq(g.html)+'?',
      visual: graph? gSVG(g.f) : '', data:{fam:fam}, keepOrder:true,
      check:function(v){ return v.k===classify(g.f); },
      choices: order.map(function(k,i){ return C(LABEL[k],{k:k,i:FAM.indexOf(k)},i?(fam==='none'?'It isn’t '+LABEL[k].toLowerCase()+'. '+(graph?'Check the shape.':'Look at where x is.'):(graph?WHYG:WHY)[k==='none'?'none':fam]):''); }),
      explain:(graph?EXPLG:EXPL)[g.kind] }; }

  var GEN={ famEq:function(){ return famQ(false); }, famGraph:function(){ return famQ(true); } };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      q.choices.sort(function(a,b){ return a.val.i-b.val.i; });                                 // always Linear, Quadratic, Exponential, None
      delete q.keepOrder; q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeFindSlope(PFX){
  /* ================= QUESTION GENERATOR: finding slope =================
     From two points, a graph, a table, or an equation (slope-intercept or point-slope form).
     Every answer is a rational number; the check works the slope out a second, separate way. */
  var MINUS='−';
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
  function R(n,d){ if(d<0){ n=-n; d=-d; } var g=gcd(n,d)||1; return {n:n/g,d:d/g}; }
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function fmtR(r){ if(r.d===1) return num(r.n); return (r.n<0?MINUS:'')+frac(Math.abs(r.n),r.d); }
  function coef(r,v){ if(r.d===1&&r.n===1) return v; if(r.d===1&&r.n===-1) return MINUS+v; return fmtR(r)+v; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function pt(x,y){ return '('+num(x)+', '+num(y)+')'; }
  function rEq(a,b){ return a.n*b.d===b.n*a.d; }
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html}; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function M(r){ return '<span class="c-m">'+fmtR(r)+'</span>'; }
  function P(x,y){ return '<span class="c-pt">'+pt(x,y)+'</span>'; }
  function par(n){ return n<0? '('+num(n)+')' : num(n); }
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';
  var SLOPES=[1,-1,2,-2,3,-3,4,-4,5,-5].map(function(n){ return R(n,1); }).concat(
    [[1,2],[-1,2],[1,3],[-1,3],[2,3],[-2,3],[3,2],[-3,2],[3,4],[-3,4],[1,4],[-1,4],[2,5],[-2,5]].map(function(a){ return R(a[0],a[1]); }));
  /* the usual slips, with the slope itself first */
  function slips(m,extra){ var c=[[m,''],[R(-m.n,m.d),'Check the sign: '+(m.n>0?'y goes up as x goes right, so the slope is positive.':'y goes down as x goes right, so the slope is negative.')]];
    if(Math.abs(m.n)!==m.d) c.push([R(m.d,m.n),'That is run over rise. Slope = change in y ÷ change in x.']);
    if(Math.abs(m.n)!==m.d){ var both=[R(-m.d,m.n),'Flipped and the wrong sign. Slope = change in y ÷ change in x.']; c= Math.random()<0.65? c.concat([both],extra||[]) : c.concat(extra||[],[both]); } else c=c.concat(extra||[]); var out=[], seen={};
    c.forEach(function(x){ var k=x[0].n+'/'+x[0].d; if(out.length<4&&!seen[k]&&x[0].d!==0){ seen[k]=1; out.push(C(fmtR(x[0]),x[0],x[1])); } }); return out; }

  function gridSVG(m,b,dots){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='', k=m.n/m.d;
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#2A3142" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'; });
    h+='<line x1="'+X(-7)+'" y1="'+Y(-7*k+b)+'" x2="'+X(7)+'" y2="'+Y(7*k+b)+'" stroke="#FF4B4B" stroke-width="6" stroke-linecap="round"/>';
    dots.forEach(function(p){ h+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="9" fill="#FFF04D" stroke="#0E1016" stroke-width="3"/>'; });
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Graph of a line">'+h+'</svg>'; }
  function tableSVG(rows){ var n=rows.length, h=380/(n+1), s='<rect x="0" y="0" width="380" height="'+h+'" fill="#232838"/>';
    s+='<text x="95" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#C9D1E0"'+FONT+'>x</text><text x="285" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#C9D1E0"'+FONT+'>y</text>';
    rows.forEach(function(p,i){ var yy=(i+1)*h+h/2+11;
      s+='<text x="95" y="'+yy+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(p[0])+'</text><text x="285" y="'+yy+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(p[1])+'</text>'; });
    for(var i=1;i<=n;i++) s+='<line x1="0" y1="'+(i*h)+'" x2="380" y2="'+(i*h)+'" stroke="#343B4D" stroke-width="2"/>';
    s+='<line x1="190" y1="0" x2="190" y2="380" stroke="#343B4D" stroke-width="3"/>';
    return '<svg class="'+PFX+'-graph" width="380" height="380" viewBox="0 0 380 380" role="img" aria-label="Table of x and y values">'+s+'</svg>'; }

  var GEN={
  fsPoints:function(){ var x1=ri(-9,9), y1=ri(-9,9), x2=ri(-9,9), y2=ri(-9,9); if(x1===x2||y1===y2) return null;
    var m=R(y2-y1,x2-x1); if(m.d>6||Math.abs(m.n)>9) return null;
    var extra=[]; if(x1+x2!==0) extra.push([R(y1+y2,x1+x2),'Subtract the coordinates, don’t add them.']); extra.push([R(y2-y1,x1-x2),'Subtract in the same order on top and bottom.']);
    return { topic:'From two points', prompt:'What is the <span class="c-m">slope</span> of the line through '+P(x1,y1)+' and '+P(x2,y2)+'?', data:{m:m},
      check:function(v){ return rEq(v,R(y1-y2,x1-x2)); },                                            /* the other order gives the same slope */
      choices:slips(m,extra),
      explain:'Change in y ÷ change in x: '+eq('('+num(y2)+' − '+par(y1)+') ÷ ('+num(x2)+' − '+par(x1)+')')+' = '+num(y2-y1)+' ÷ '+num(x2-x1)+' = '+M(m)+'.' }; },
  fsGraph:function(){ var m=pick(SLOPES), x1=ri(-4,2), y1=ri(-4,4), x2=x1+m.d*(m.d===1?pick([1,2]):1), y2=y1+(x2-x1)*m.n/m.d; if(Math.abs(x2)>5||Math.abs(y2)>5) return null;
    var b=y1-m.n*x1/m.d;
    return { topic:'From a graph', prompt:'What is the <span class="c-m">slope</span> of the line?', visual:gridSVG(m,b,[[x1,y1],[x2,y2]]), data:{m:m},
      check:function(v){ return rEq(v,R(y2-y1,x2-x1)); },                                            /* rise and run between the two dots */
      choices:slips(m,[[R(y2-y1,1),'Divide the rise by the run.']]),
      explain:'From dot to dot: rise '+num(y2-y1)+', run '+(x2-x1)+'. Slope = '+M(m)+'.' }; },
  fsTable:function(){ var m=pick(SLOPES), dx=m.d*pick(m.d===1?[1,2,3]:[1,2]), b=ri(-6,6), x0=m.d===1?ri(-4,2):m.d*ri(-2,1), rows=[];
    for(var i=0;i<4;i++){ var x=x0+i*dx; rows.push([x,b+m.n*x/m.d]); } if(rows.some(function(r){ return r[1]!==Math.round(r[1])||Math.abs(r[1])>30||Math.abs(r[0])>20; })) return null;   /* whole numbers only */
    var dy=rows[1][1]-rows[0][1], extra=[]; if(dx!==1) extra.push([R(dy,1),'That is the change in y. Divide by the change in x, '+dx+'.']);
    return { topic:'From a table', prompt:'What is the <span class="c-m">slope</span> of the line in the table?', visual:tableSVG(rows), data:{m:m},
      check:function(v){ return rEq(v,R(rows[3][1]-rows[0][1],rows[3][0]-rows[0][0])); },              /* first row to last row */
      choices:slips(m,extra),
      explain:'Each row: y changes by '+num(dy)+' when x changes by '+dx+'. Slope = '+num(dy)+' ÷ '+dx+' = '+M(m)+'.' }; },
  fsEq:function(){ var m=pick(SLOPES); if(m.n===1&&m.d===1||m.n===-1&&m.d===1) return null;
    if(Math.random()<0.5){ var b=nz(-9,9); if(m.d===1&&Math.abs(m.n)===Math.abs(b)) return null;
      return { topic:'From an equation', prompt:'What is the <span class="c-m">slope</span> of '+eq('y = '+coef(m,'x')+sgn(b))+'?', data:{m:m},
        check:function(v){ return rEq(v,R((b*m.d+m.n)-b*m.d,m.d)); },                                /* y at x = 1 minus y at x = 0 */
        choices:slips(m,[[R(b,1),'That is b, the y-intercept. The slope is the number with x.']]),
        explain:'In y = mx + b, the slope is the number with x: '+M(m)+'.' }; }
    var h=nz(-9,9), k=nz(-9,9); if(Math.abs(h)===Math.abs(k)) return null;
    var c=(m.d===1&&m.n===1)?'':(m.d===1&&m.n===-1)?MINUS:fmtR(m);
    return { topic:'From an equation', prompt:'What is the <span class="c-m">slope</span> of '+eq('y'+sgn(-k)+' = '+c+'(x'+sgn(-h)+')')+'?', data:{m:m},
      check:function(v){ return rEq(v,R((k+m.n)-k,(h+m.d)-h)); },                                    /* from the point (h, k) to the next one */
      choices:slips(m,[[R(k,1),'That is y₁, part of the point. The slope is the number in front of the parentheses.'],[R(-h,1),'That number is inside the parentheses, with the point.']]),
      explain:'In y − y₁ = m(x − x₁), the slope is the number in front of the parentheses: '+M(m)+'.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeStdForm(PFX){
  /* ================= QUESTION GENERATOR: standard form intercepts =================
     Ax + By = C with whole-number intercepts, like Kody's "Graphing Using Intercepts" worksheet
     (3x + 5y = 15, x − 2y = 4, 5x + 4y = −20, 3x − y = −3). Students use the cover-up method and
     answer with the intercept as a point. The check plugs the point back into the equation. */
  var MINUS='−';
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function pt(x,y){ return '('+num(x)+', '+num(y)+')'; }
  function C(x,y,why){ var h=pt(x,y); return {html:h,val:{x:x,y:y},why:why||'',key:h}; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function term(a,v){ return a===1? v : a===-1? MINUS+v : num(a)+v; }
  function lhs(A,B){ return term(A,'x')+(B<0? ' '+MINUS+' ' : ' + ')+term(Math.abs(B),'y'); }
  /* intercepts a (x) and b (y) first, then the smallest whole-number equation through them, x coefficient positive */
  function line(){ var a=nz(-6,6), b=nz(-6,6), c=Math.abs(a*b)/gcd(a,b);
    if(Math.random()<0.5) c=-c; var A=c/a, B=c/b; if(A<0){ A=-A; B=-B; c=-c; }
    if(Math.abs(A)>9||Math.abs(B)>9||Math.abs(c)>40) return null;
    return {a:a,b:b,A:A,B:B,c:c}; }
  function onLine(L,v){ return L.A*v.x+L.B*v.y===L.c; }
  var GEN={
  sfX:function(){ var L=line(); if(!L) return null; var a=L.a, b=L.b;
    var wrong=[C(0,a,'Order matters: the x-intercept is (x, 0), so y is 0.'), C(-a,0,'Check the sign when you divide.'),
      C(b,0,'That divides by the y coefficient. Cover up the y term instead.'), C(0,b,'That is the y-intercept, not the x-intercept.')];
    if(L.A!==1) wrong.push(C(L.c,0,'Divide '+num(L.c)+' by '+L.A+', the number with x.'));
    return { topic:'x-intercept', prompt:'What is the <span class="c-m">x-intercept</span> of '+eq(lhs(L.A,L.B)+' = '+num(L.c))+'?', data:L,
      check:function(v){ return v.y===0 && onLine(L,v); },
      choices:[C(a,0)].concat(shuffle(wrong)),
      explain:'Cover up the y term: '+term(L.A,'x')+' = '+num(L.c)+(L.A===1?'':', so x = '+num(a))+'. The x-intercept is <span class="c-ans">'+pt(a,0)+'</span>.' }; },
  sfY:function(){ var L=line(); if(!L) return null; var a=L.a, b=L.b;
    var wrong=[C(b,0,'Order matters: the y-intercept is (0, y), so x is 0.'), C(0,-b,'Check the sign when you divide.'),
      C(0,a,'That divides by the x coefficient. Cover up the x term instead.'), C(a,0,'That is the x-intercept, not the y-intercept.')];
    if(Math.abs(L.B)!==1) wrong.push(C(0,L.c,'Divide '+num(L.c)+' by '+num(L.B)+', the number with y.'));
    return { topic:'y-intercept', prompt:'What is the <span class="c-m">y-intercept</span> of '+eq(lhs(L.A,L.B)+' = '+num(L.c))+'?', data:L,
      check:function(v){ return v.x===0 && onLine(L,v); },
      choices:[C(0,b)].concat(shuffle(wrong)),
      explain:'Cover up the x term: '+term(L.B,'y')+' = '+num(L.c)+(L.B===1?'':', so y = '+num(b))+'. The y-intercept is <span class="c-ans">'+pt(0,b)+'</span>.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q) continue;
      var seen={}; q.choices=q.choices.filter(function(c){ if(seen[c.key]) return false; seen[c.key]=1; return true; }).slice(0,4);
      if(q.choices.length!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeSlideSlice(PFX){
  /* ================= QUESTION GENERATOR: Slide and Slice =================
     Standard form Ax + By = C to slope-intercept form. Slide: move the x term across (By = −Ax + C).
     Slice: divide everything by B (y = −A/B x + C/B). Every line has gcd(A, B) = 1, A > 0 and a whole-number b.
     The checks plug points back into the standard form equation, separate from how the answer was made. */
  var MINUS='−';
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
  function R(n,d){ if(d<0){ n=-n; d=-d; } var g=gcd(n,d)||1; return {n:n/g,d:d/g}; }
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function fmtR(r){ if(r.d===1) return num(r.n); return (r.n<0?MINUS:'')+frac(Math.abs(r.n),r.d); }
  function rEq(a,b){ return a.n*b.d===b.n*a.d; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function term(a,v){ return a===1? v : a===-1? MINUS+v : num(a)+v; }
  function coefR(r,v){ if(r.d===1) return term(r.n,v); return fmtR(r)+v; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function std(L){ return term(L.A,'x')+(L.B<0? ' '+MINUS+' ' : ' + ')+term(Math.abs(L.B),'y')+' = '+num(L.C); }
  function expr(k,c){ return term(k,'x')+sgn(c); }                        /* −3x + 15 */
  function yeq(m,b){ return 'y = '+coefR(m,'x')+sgn(b); }                  /* y = −3/5x + 3 */
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html}; }
  /* A > 0, gcd(A, B) = 1, C a multiple of B so b is whole */
  function line(minB){ var A=ri(1,8), B=nz(-6,6), b=nz(-8,8); if(Math.abs(B)<minB||gcd(A,B)!==1) return null;
    return {A:A,B:B,C:B*b,b:b,m:R(-A,B)}; }
  /* (m, b) is right when (0, b) and (1, m + b) both satisfy Ax + By = C */
  function fits(L,v){ return L.B*v.b===L.C && L.A*v.m.d+L.B*(v.m.n+v.b*v.m.d)===L.C*v.m.d; }
  function YC(m,b,why){ return C(yeq(m,b),{m:m,b:b},why); }
  var GEN={
  ssSlide:function(){ var L=line(2); if(!L) return null; var A=L.A, B=L.B, c=L.C;
    var By=term(B,'y');
    return { topic:'Slide', prompt:'Slide the x term over. '+eq(std(L))+' becomes '+eq(By+' = ?'), data:L,
      check:function(v){ return v.k+A===0 && v.c===c; },                                            /* Ax + (kx + c) = C for every x */
      choices:[C(expr(-A,c),{k:-A,c:c}), C(expr(A,c),{k:A,c:c},'Sliding across the = changes the sign: '+term(A,'x')+' becomes '+term(-A,'x')+'.'),
        C(expr(-A,-c),{k:-A,c:-c},'Only the x term moves. '+num(c)+' stays as it is.'), C(expr(A,-c),{k:A,c:-c},'Only the x term changes sign.')],
      explain:'Subtract '+term(A,'x')+' from both sides: <span class="c-ans">'+By+' = '+expr(-A,c)+'</span>.' }; },
  ssSlice:function(){ var L=line(2); if(!L) return null; var A=L.A, B=L.B, c=L.C, m=L.m, b=L.b;
    var By=term(B,'y'), wrong=[YC(m,c,'Slice everything: divide '+num(c)+' by '+num(B)+' too.'), YC(R(-A,1),b,'Slice everything: divide '+term(-A,'x')+' by '+num(B)+' too.')];
    if(B<0) wrong.push(YC(R(-A,-B),-b,'Divide by '+num(B)+', sign and all.')); else wrong.push(YC(R(A,B),b,'Check the sign of the x term.'));
    wrong.push(YC(R(B,-A),b,'Divide by '+num(B)+'. It goes on the bottom.'));
    if(Math.random()<0.65){ var s=wrong[1+Math.floor(Math.random()*3)], bb=B<0&&Math.random()<0.5? [-b,'Divide by '+num(B)+', sign and all.'] : [c,wrong[0].why]; wrong=[s,YC(m,bb[0],bb[1]),YC(s.val.m,bb[0],s.why===bb[1]?s.why:s.val.m.d===1&&s.val.m.n===-A&&bb[0]===c? 'Slice everything: divide '+term(-A,'x')+' and '+num(c)+' by '+num(B)+'.' : s.why+' '+bb[1])]; }   /* one slope slip, one b slip, and both */
    return { topic:'Slice', prompt:'Slice: divide by '+num(B)+'. '+eq(By+' = '+expr(-A,c))+' becomes', data:L,
      check:function(v){ return fits(L,v); },
      choices:[YC(m,b)].concat(shuffle(wrong)),
      explain:'Divide every term by '+num(B)+': <span class="c-ans">'+yeq(m,b)+'</span>.' }; },
  ssBoth:function(){ var L=line(1); if(!L) return null; var A=L.A, B=L.B, c=L.C, m=L.m, b=L.b;
    var wrong=[YC(R(A,B),b,'Sliding '+term(A,'x')+' across makes it '+term(-A,'x')+'.'), YC(R(B,-A),b,B===1?'The number in front of x stays on top. Nothing to divide by here.':'Divide by '+num(B)+', the number with y.')];
    if(Math.abs(B)!==1) wrong.push(YC(m,c,'Slice everything: divide '+num(c)+' by '+num(B)+' too.'));
    wrong.push(YC(m,-b,'Check the sign of b.'));
    if(Math.random()<0.65){ var s=Math.random()<0.5?0:1, t=wrong[wrong.length-1-(wrong.length>3&&Math.random()<0.5?1:0)]; wrong=[wrong[s],t,YC(wrong[s].val.m,t.val.b,wrong[s].why+' '+t.why)]; }   /* one slope slip, one b slip, and both */
    else wrong=shuffle(wrong).slice(0,3);
    var steps= Math.abs(B)===1&&B===1? 'Slide: <span class="c-ans">'+yeq(m,b)+'</span>.' :
      'Slide: '+term(B,'y')+' = '+expr(-A,c)+'. Slice by '+num(B)+': <span class="c-ans">'+yeq(m,b)+'</span>.';
    return { topic:'Both steps', prompt:'Write '+eq(std(L))+' in slope-intercept form.', data:L,
      check:function(v){ return fits(L,v); },
      choices:[YC(m,b)].concat(wrong),
      explain:steps }; },
  ssSlope:function(){ var L=line(1); if(!L) return null; var A=L.A, B=L.B, c=L.C, m=L.m, b=L.b; if(m.d===1&&Math.abs(m.n)===Math.abs(b)) return null;
    function M(r,why){ return C(fmtR(r),r,why); }
    var wrong=[M(R(A,B),'Sliding '+term(A,'x')+' across changes its sign.'), M(R(-B,A),'That is upside down. Divide by '+num(B)+', the number with y.'), M(R(b,1),'That is b, the y-intercept.')];
    if(Math.abs(A)!==Math.abs(B)) wrong.push(M(R(B,A),'Upside down and the wrong sign.'));
    return { topic:'Find the slope', prompt:'What is the <span class="c-m">slope</span> of '+eq(std(L))+'?', data:L,
      check:function(v){ return rEq(v,R((c-A*B)-c,B*B)); },                                          /* from (0, C/B) to (B, (C − AB)/B) */
      choices:[M(m)].concat(wrong),
      explain:'Slide and slice: '+yeq(m,b)+', so the slope is <span class="c-ans">'+fmtR(m)+'</span>.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q) continue;
      var seen={}; q.choices=q.choices.filter(function(c){ if(seen[c.key]) return false; seen[c.key]=1; return true; }).slice(0,4);
      if(q.choices.length!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeParPerp(PFX){
  /* ================= QUESTION GENERATOR: parallel and perpendicular slopes (Kody, 2026-10-25) =================
     Only finding the slope: no writing equations. Parallel = same slope, perpendicular = opposite reciprocal.
     Wrong choices are the usual slips: sign only, flip only, and mixing up parallel with perpendicular.
     Slopes of 1 and −1 are left out (their flip is themselves, so the slips would be the same number). */
  var MINUS='−';
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
  function R(n,d){ if(d<0){ n=-n; d=-d; } var g=gcd(n,d)||1; return {n:n/g,d:d/g}; }
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function fmtR(r){ if(r.d===1) return num(r.n); return (r.n<0?MINUS:'')+frac(Math.abs(r.n),r.d); }
  function coef(r,v){ return fmtR(r)+v; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function rEq(a,b){ return a.n*b.d===b.n*a.d; }
  function perpTo(a,b){ return a.n*b.n===-a.d*b.d; }                                  /* slopes multiply to −1 */
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html}; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function M(r){ return '<span class="c-m">'+fmtR(r)+'</span>'; }
  function opp(r){ return R(-r.n,r.d); }
  function flip(r){ return R(r.d,r.n); }
  function negRec(r){ return R(-r.d,r.n); }
  var SLOPES=[2,-2,3,-3,4,-4,5,-5].map(function(n){ return R(n,1); }).concat(
    [[1,2],[-1,2],[1,3],[-1,3],[1,4],[-1,4],[2,3],[-2,3],[3,2],[-3,2],[3,4],[-3,4],[4,3],[-4,3],[2,5],[-2,5],[5,2],[-5,2]].map(function(a){ return R(a[0],a[1]); }));
  /* the line: half the time its slope is given, half the time it's read from y = mx + b */
  function given(m){ if(Math.random()<0.5) return { txt:'a line with slope '+M(m), fromEq:false };
    return { txt:eq('y = '+coef(m,'x')+sgn(nz(-9,9))), fromEq:true }; }
  var W_PAR='Parallel lines have the same slope.', W_PERP='Perpendicular slopes are opposite reciprocals: flip it and change the sign.';

  var GEN={
  ppPar:function(){ var m=pick(SLOPES), g=given(m);
    return { topic:'Parallel slopes', prompt:'What is the slope of a line <b>parallel</b> to '+g.txt+'?', data:{m:m},
      check:function(v){ return rEq(v,m); },
      choices:[ C(fmtR(m),m), C(fmtR(opp(m)),opp(m),W_PAR+' Keep the sign.'), C(fmtR(negRec(m)),negRec(m),'That one is perpendicular. '+W_PAR),
        C(fmtR(flip(m)),flip(m),W_PAR+' Don’t flip it.') ],
      explain:(g.fromEq?'The slope is the number with x: '+M(m)+'. ':'')+'Parallel lines have the same slope, so it is '+M(m)+'.' }; },
  ppPerp:function(){ var m=pick(SLOPES), g=given(m), p=negRec(m);
    return { topic:'Perpendicular slopes', prompt:'What is the slope of a line <b>perpendicular</b> to '+g.txt+'?', data:{m:m},
      check:function(v){ return perpTo(v,m); },
      choices:[ C(fmtR(p),p), C(fmtR(flip(m)),flip(m),'You flipped it. Now change the sign too.'), C(fmtR(opp(m)),opp(m),'You changed the sign. Now flip it too.'),
        C(fmtR(m),m,'That is the same slope, so it’s parallel. '+W_PERP) ],
      explain:(g.fromEq?'The slope is the number with x: '+M(m)+'. ':'')+'Flip '+M(m)+' and change the sign: '+M(p)+'.' }; },
  ppPair:function(){ var want=Math.random()<0.5?'par':'perp', ms=shuffle(SLOPES.slice()).slice(0,4);
    function pair(a,b,why){ return C(fmtR(a)+' and '+fmtR(b),{a:a,b:b},why); }
    var ok=want==='par'?function(v){ return rEq(v.a,v.b); }:function(v){ return perpTo(v.a,v.b); };
    var choices=want==='par'?
      [ pair(ms[0],ms[0]), pair(ms[1],negRec(ms[1]),'Those are perpendicular. '+W_PAR), pair(ms[2],opp(ms[2]),W_PAR+' The signs must match too.'), pair(ms[3],flip(ms[3]),W_PAR+' Flipped slopes aren’t the same.') ] :
      [ pair(ms[0],negRec(ms[0])), pair(ms[1],ms[1],'Those are the same slope, so they’re parallel.'), pair(ms[2],flip(ms[2]),'Flipped, but the sign didn’t change. '+W_PERP), pair(ms[3],opp(ms[3]),'The sign changed, but it wasn’t flipped. '+W_PERP) ];
    return { topic:'Spot the pair', prompt:'Which pair of slopes belongs to <b>'+(want==='par'?'parallel':'perpendicular')+'</b> lines?', data:{want:want},
      check:ok, choices:choices,
      explain:want==='par'?'Parallel slopes are the same: '+M(ms[0])+' and '+M(ms[0])+'.':'Opposite reciprocals: '+M(ms[0])+' flipped with the sign changed is '+M(negRec(ms[0]))+'.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeSolve(PFX){
  /* ================= QUESTION GENERATOR: solving equations (Kody, 2026-10-25) =================
     Two-step, distributing, variables on both sides, and combining like terms. Every answer is a whole number
     from −12 to 12. Wrong choices are the usual slips (wrong operation, sign, forgetting a step); the check plugs
     the choice back into the equation. */
  var MINUS='−';
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function term(a,v){ return a===1? v : a===-1? MINUS+v : num(a)+v; }        /* leading term: 3x, −x */
  function sterm(a,v){ return a===1? ' + '+v : a===-1? ' '+MINUS+' '+v : a>0? ' + '+a+v : ' '+MINUS+' '+(-a)+v; }   /* later term: + 3x, − x */
  function par(n){ return n<0? '('+num(n)+')' : num(n); }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function ans(v){ return '<span class="c-ans">x = '+num(v)+'</span>'; }
  function C(v,why){ return {html:'x = '+num(v),val:v,why:why||'',key:'x'+v}; }
  function whole(n,d){ return d!==0 && n%d===0; }
  var W_PLUG='Plug it back in: it doesn’t make both sides equal.';
  /* answer first, then the slips that come out whole and different, then near misses to fill four */
  function choices(x,slips){ var out=[C(x)], seen={}; seen[x]=1;
    if(Math.random()<0.5) seen[-x]=1;                    /* the sign slip only half the time, so the answer isn't always half of a ± pair */
    shuffle(slips).forEach(function(s){ if(out.length<4&&s[0]!==null&&isFinite(s[0])&&Math.round(s[0])===s[0]&&Math.abs(s[0])<=40&&!seen[s[0]]){ seen[s[0]]=1; out.push(C(s[0],s[1])); } });
    shuffle([1,-1,2,-2,3,-3,4,-4]).forEach(function(k){ if(out.length<4&&!seen[x+k]){ seen[x+k]=1; out.push(C(x+k,W_PLUG)); } });
    return out; }
  function div(n,d){ return whole(n,d)? n/d : null; }

  var GEN={
  slTwo:function(){ var x=nz(-12,12), a=nz(-9,9); if(Math.abs(a)===1) return null; var b=nz(-15,15);
    if(Math.random()<0.3){ var A=Math.abs(a), c2=x+b; if(!whole(x,A)) return null; var q=x/A;   /* x/a + b = c */
      var c=q+b;
      return { topic:'Two-step', prompt:'Solve: '+eq(frac('x',A)+sgn(b)+' = '+num(c)), data:{x:x},
        check:function(v){ return v/A+b===c; },
        choices:choices(x,[[(c+b)*A,'Undo '+(b>0?'+ '+b+' by subtracting':MINUS+' '+(-b)+' by adding')+' it.'],[(c-b),'Then multiply by '+A+' to undo the division.'],[div(c-b,A),'Dividing by x’s '+A+' is undone by multiplying, not dividing.'],[-x,'Check the sign.']]),
        explain:'Undo '+num(b)+': '+eq(frac('x',A)+' = '+num(c-b))+'. Multiply by '+A+': '+ans(x)+'.' }; }
    var c=a*x+b;
    return { topic:'Two-step', prompt:'Solve: '+eq(term(a,'x')+sgn(b)+' = '+num(c)), data:{x:x},
      check:function(v){ return a*v+b===c; },
      choices:choices(x,[[div(c+b,a),'To undo '+(b>0?'+ '+b+', subtract':MINUS+' '+(-b)+', add')+' '+Math.abs(b)+' on both sides.'],[-x,'Check the sign when you divide by '+num(a)+'.'],[c-b,'One more step: divide by '+num(a)+'.'],[div(c,a)!==null?div(c,a)-b:null,'Undo the '+Math.abs(b)+' first, then divide.']]),
      explain:(b>0?'Subtract '+b:'Add '+(-b))+': '+eq(term(a,'x')+' = '+num(c-b))+'. Divide by '+num(a)+': '+ans(x)+'.' }; },
  slDist:function(){ var x=nz(-12,12), a=nz(-6,6); if(Math.abs(a)===1) return null; var b=nz(-9,9), c=a*(x+b);
    return { topic:'Distributing', prompt:'Solve: '+eq(num(a)+'(x'+sgn(b)+') = '+num(c)), data:{x:x},
      check:function(v){ return a*(v+b)===c; },
      choices:choices(x,[[div(c-b,a),'Distribute to both terms: '+num(a)+' times '+num(b)+' is '+num(a*b)+'.'],[c/a+b,'Undo '+(b>0?'+ '+b+' by subtracting':MINUS+' '+(-b)+' by adding')+'.'],[-x,'Check the sign when you divide by '+num(a)+'.'],[c-a*b,'One more step: divide by '+num(a)+'.']]),
      explain:'Divide both sides by '+num(a)+': '+eq('x'+sgn(b)+' = '+num(c/a))+'. Then '+(b>0?'subtract '+b:'add '+(-b))+': '+ans(x)+'.' }; },
  slBoth:function(){ var x=nz(-12,12), a=nz(-9,9), c=nz(-9,9); if(a===c||Math.abs(a-c)===1&&Math.random()<0.5) return null; var b=nz(-15,15), d=a*x+b-c*x; if(d===0||Math.abs(d)>40) return null;
    return { topic:'Both sides', prompt:'Solve: '+eq(term(a,'x')+sgn(b)+' = '+term(c,'x')+sgn(d)), data:{x:x},
      check:function(v){ return a*v+b===c*v+d; },
      choices:choices(x,[[div(d-b,a+c),'Subtract '+term(c,'x')+' from both sides, don’t add it.'],[div(d+b,a-c),'Move '+num(b)+' by doing the opposite: '+(b>0?'subtract':'add')+' it.'],[-x,'Check the sign when you divide by '+num(a-c)+'.'],[d-b,'One more step: divide by '+num(a-c)+'.']]),
      explain:'Get x on one side: '+eq(term(a-c,'x')+sgn(b)+' = '+num(d))+'. Then '+eq(term(a-c,'x')+' = '+num(d-b))+', so '+ans(x)+'.' }; },
  slCombine:function(){ var x=nz(-12,12), a=nz(-7,9), c=nz(-7,9); if(a+c===0||Math.abs(a+c)===1) return null; var b=nz(-15,15), d=(a+c)*x+b;
    return { topic:'Combine like terms', prompt:'Solve: '+eq(term(a,'x')+sgn(b)+sterm(c,'x')+' = '+num(d)), data:{x:x},
      check:function(v){ return a*v+b+c*v===d; },
      choices:choices(x,[[div(d-b,a),'Combine both x terms first: '+term(a,'x')+sterm(c,'x')+' = '+term(a+c,'x')+'.'],[div(d+b,a+c),'Undo '+(b>0?'+ '+b+' by subtracting':MINUS+' '+(-b)+' by adding')+'.'],[-x,'Check the sign when you divide by '+num(a+c)+'.'],[div(d-b,a-c),'Combine '+term(a,'x')+' and '+term(c,'x')+' carefully: '+num(a)+' + '+par(c)+' = '+num(a+c)+'.']]),
      explain:'Combine like terms: '+eq(term(a+c,'x')+sgn(b)+' = '+num(d))+'. Then '+eq(term(a+c,'x')+' = '+num(d-b))+', so '+ans(x)+'.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeEvalF(PFX){
  /* ================= QUESTION GENERATOR: evaluating functions (Kody, 2026-10-26) =================
     Only "here's the input, find the output": f(3) from an equation, a squared term, a graph or a table.
     Whole-number answers. Wrong choices are the usual slips (adding instead of multiplying, the sign of a
     negative input, x² read as 2x, and reading the table or graph backwards, finding x instead of f(x)). */
  var MINUS='−';
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function term(a,v){ return a===1? v : a===-1? MINUS+v : num(a)+v; }
  function par(n){ return n<0? '('+num(n)+')' : num(n); }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function F(k){ return '<span class="c-m">f('+num(k)+')</span>'; }
  function ans(v){ return '<span class="c-ans">'+num(v)+'</span>'; }
  function C(v,why){ return {html:num(v),val:v,why:why||'',key:'v'+v}; }
  var W_PLUG='Put the input in for x and work it out again.';
  /* answer first, then the slips that are whole and new, then near misses to fill four */
  function choices(y,slips,plug){ var out=[C(y)], seen={}; seen[y]=1;
    if(Math.random()<0.5) seen[-y]=1;                    /* the sign slip only half the time, so the answer isn't always half of a ± pair */
    shuffle(slips).forEach(function(s){ if(out.length<4&&s[0]!==null&&Math.round(s[0])===s[0]&&Math.abs(s[0])<=99&&!seen[s[0]]){ seen[s[0]]=1; out.push(C(s[0],s[1])); } });
    shuffle([1,-1,2,-2,3,-3]).forEach(function(k){ if(out.length<4&&!seen[y+k]){ seen[y+k]=1; out.push(C(y+k,plug||W_PLUG)); } });
    return out; }
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';
  function gridSVG(m,b){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='';
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#2A3142" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'; });
    h+='<line x1="'+X(-7)+'" y1="'+Y(-7*m+b)+'" x2="'+X(7)+'" y2="'+Y(7*m+b)+'" stroke="#FF4B4B" stroke-width="6" stroke-linecap="round"/>';
    h+='<text x="'+(S-10)+'" y="30" text-anchor="end" font-size="26" fill="#FF4B4B"'+FONT+'>f</text>';
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Graph of the line f">'+h+'</svg>'; }
  function tableSVG(rows){ var n=rows.length, h=380/(n+1), s='<rect x="0" y="0" width="380" height="'+h+'" fill="#232838"/>';
    s+='<text x="95" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#C9D1E0"'+FONT+'>x</text><text x="285" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#C9D1E0"'+FONT+'>f(x)</text>';
    rows.forEach(function(p,i){ var yy=(i+1)*h+h/2+11;
      s+='<text x="95" y="'+yy+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(p[0])+'</text><text x="285" y="'+yy+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(p[1])+'</text>'; });
    for(var i=1;i<=n;i++) s+='<line x1="0" y1="'+(i*h)+'" x2="380" y2="'+(i*h)+'" stroke="#343B4D" stroke-width="2"/>';
    s+='<line x1="190" y1="0" x2="190" y2="380" stroke="#343B4D" stroke-width="3"/>';
    return '<svg class="'+PFX+'-graph" width="380" height="380" viewBox="0 0 380 380" role="img" aria-label="Table of x and f(x) values">'+s+'</svg>'; }

  var GEN={
  efLin:function(){ var m=nz(-6,6), b=nz(-12,12), k=nz(-6,6); if(Math.abs(m)===1&&Math.random()<0.6) return null; var y=m*k+b;
    return { topic:'From an equation', prompt:'If '+eq('f(x) = '+term(m,'x')+sgn(b))+', what is '+F(k)+'?', data:{y:y},
      check:function(v){ return v===m*k+b; },
      choices:choices(y,[[m+k+b,'Multiply '+num(m)+' by '+par(k)+', don’t add them.'],[m*k-b,'Keep the sign: it’s '+num(m)+' · '+par(k)+sgn(b)+'.'],[-m*k+b,'Check the sign: '+num(m)+' times '+par(k)+' is '+num(m*k)+'.'],[m*k,'Don’t forget the '+num(b)+' at the end.']]),
      explain:'Put '+num(k)+' in for x: '+eq(num(m)+' · '+par(k)+sgn(b))+' = '+num(m*k)+sgn(b)+' = '+ans(y)+'.' }; },
  efSq:function(){ var k=Math.random()<0.7? -ri(1,5) : ri(2,5), y, prompt, slips, explain;
    if(Math.random()<0.6){ var b=nz(-12,12); y=k*k+b; prompt='If '+eq('f(x) = x²'+sgn(b))+', what is '+F(k)+'?';
      slips=[[-k*k+b,par(k)+'² is '+par(k)+' · '+par(k)+' = '+(k*k)+'. A negative times a negative is positive.'],[2*k+b,'x² means x times x, not 2 times x.'],[k*k-b,'Keep the sign of the '+num(b)+'.'],[k+b,'Square the input first: '+par(k)+'² = '+(k*k)+'.']];
      explain=par(k)+'² = '+(k*k)+', then '+(k*k)+sgn(b)+' = '+ans(y)+'.'; }
    else { var a=pick([2,3,-2,-1,4]); y=a*k*k; prompt='If '+eq('f(x) = '+term(a,'x²'))+', what is '+F(k)+'?';
      slips=[[(a*k)*(a*k),'Square only x, then multiply by '+num(a)+'.'],[2*a*k,'x² means x times x, not 2 times x.'],[-y,par(k)+'² is positive, so the sign comes from '+num(a)+'.'],[a*k,'Square the input first: '+par(k)+'² = '+(k*k)+'.']];
      explain=par(k)+'² = '+(k*k)+', then '+num(a)+' · '+(k*k)+' = '+ans(y)+'.'; }
    return { topic:'With x²', prompt:prompt, data:{y:y}, check:function(v){ return v===y; }, choices:choices(y,slips), explain:explain }; },
  efGraph:function(){ var m=pick([1,-1,2,-2,0.5,-0.5,3,-3]), b=ri(-4,4), k=nz(-4,4), y=m*k+b; if(y!==Math.round(y)||Math.abs(y)>5) return null;
    var back=(k-b)/m; if(Math.abs(back)>6) back=null;                          /* the x where f(x) = k: reading the graph backwards */
    return { topic:'From a graph', prompt:'What is '+F(k)+'?', visual:gridSVG(m,b), data:{y:y},
      check:function(v){ return v===m*k+b; },
      choices:choices(y,[[back,'That’s the x where f(x) = '+num(k)+'. '+F(k)+' means go to x = '+num(k)+' and read the y.'],[-y,'Check the sign: the line is '+(y>0?'above':'below')+' the x-axis at x = '+num(k)+'.'],[b,'That’s f(0). Go to x = '+num(k)+'.'],[k,'That’s the input. The output is the y-value there.']],'Go to x = '+num(k)+', then read how high the line is there.'),
      explain:'Go to x = '+num(k)+' and read the line’s y-value: '+F(k)+' = '+ans(y)+'.' }; },
  efTable:function(){ var m=nz(-4,4), b=nz(-9,9), x0=ri(-6,0), dx=pick([1,2]), rows=[];
    for(var i=0;i<4;i++){ var x=x0+i*dx; rows.push([x,m*x+b]); } if(rows.some(function(r){ return Math.abs(r[1])>30; })) return null;
    var r=pick(rows), k=r[0], y=r[1], other=rows.filter(function(q){ return q[1]===k; })[0];
    var near=rows[(rows.indexOf(r)+1)%4][1];
    return { topic:'From a table', prompt:'What is '+F(k)+'?', visual:tableSVG(rows), data:{y:y},
      check:function(v){ return v===y; },
      choices:choices(y,[[other?other[0]:null,'That’s the x where f(x) = '+num(k)+'. Find '+num(k)+' in the x column.'],[near,'That’s the output for a different row. Use the row where x = '+num(k)+'.'],[k,'That’s the input. Read across to the f(x) column.'],[-y,'Check the sign in the table.']],'Find the row where x = '+num(k)+' and read across.'),
      explain:'Find x = '+num(k)+' in the table and read across: '+F(k)+' = '+ans(y)+'.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeDomRng(PFX){
  /* ================= QUESTION GENERATOR: domain & range (2026-11-17) =================
     Domain = the x-values (inputs), range = the y-values (outputs). From ordered pairs, a table or a mapping diagram (answer is a list),
     from a graph (a segment with closed dots gives an inequality, separate dots give a list), and from a word problem where only whole
     numbers make sense. Wrong choices are the usual slips: the other list, a repeated value listed twice, the whole grid, a continuous
     answer for a whole-number story, and writing the bigger number first. Picture questions keep every choice at 12 characters or fewer. */
  var MINUS='−', LE=' ≤ ';
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function pt(x,y){ return '('+num(x)+', '+num(y)+')'; }
  function uniq(a){ var o=[]; a.forEach(function(v){ if(o.indexOf(v)<0) o.push(v); }); return o.sort(function(p,q){ return p-q; }); }
  function setH(a){ return '{'+a.map(num).join(', ')+'}'; }
  function same(a,b){ return a.length===b.length&&a.every(function(v,i){ return v===b[i]; }); }
  function plainLen(h){ return h.replace(/<[^>]+>/g,'').length; }
  function SetC(a,why){ var h=setH(a); return {html:h,val:{list:a},why:why||'',key:h}; }
  function IneqC(lo,v,hi,why){ var h=num(lo)+LE+v+LE+num(hi); return {html:h,val:{lo:lo,v:v,hi:hi},why:why||'',key:h}; }
  function W(word){ return '<span class="c-m">'+word+'</span>'; }
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';
  var COORD={ domain:'x', range:'y' }, OTHER={ domain:'range', range:'domain' };
  var WHY_OTHER={ domain:'Those are the y-values, the range. The domain is the x-values.', range:'Those are the x-values, the domain. The range is the y-values.' };

  function gridSVG(draw){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='';
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#2A3142" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'; });
    h+=draw(X,Y);
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Graph on a grid">'+h+'</svg>'; }
  function dot(X,Y,p){ return '<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="10" fill="#FFF04D" stroke="#0E1016" stroke-width="3"/>'; }
  function tableSVG(rows){ var n=rows.length, h=380/(n+1), s='<rect x="0" y="0" width="380" height="'+h+'" fill="#232838"/>';
    s+='<text x="95" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#C9D1E0"'+FONT+'>x</text><text x="285" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#C9D1E0"'+FONT+'>y</text>';
    rows.forEach(function(p,i){ var yy=(i+1)*h+h/2+11;
      s+='<text x="95" y="'+yy+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(p[0])+'</text><text x="285" y="'+yy+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(p[1])+'</text>'; });
    for(var i=1;i<=n;i++) s+='<line x1="0" y1="'+(i*h)+'" x2="380" y2="'+(i*h)+'" stroke="#343B4D" stroke-width="2"/>';
    s+='<line x1="190" y1="0" x2="190" y2="380" stroke="#343B4D" stroke-width="3"/>';
    return '<svg class="'+PFX+'-graph" width="380" height="380" viewBox="0 0 380 380" role="img" aria-label="Table of x and y values">'+s+'</svg>'; }
  function mapSVG(P){ var Xs=uniq(P.map(function(p){ return p[0]; })), Ys=uniq(P.map(function(p){ return p[1]; }));
    function at(list,i){ return 212+(i-(list.length-1)/2)*64; }
    var s='<defs><marker id="'+PFX+'-dmh" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#FFF04D"/></marker></defs>';
    s+='<ellipse cx="80" cy="212" rx="62" ry="158" fill="#1C2130" stroke="#C9D1E0" stroke-width="3"/><ellipse cx="300" cy="212" rx="62" ry="158" fill="#1C2130" stroke="#C9D1E0" stroke-width="3"/>';
    s+='<text x="80" y="38" text-anchor="middle" font-size="30" fill="#C9D1E0"'+FONT+'>x</text><text x="300" y="38" text-anchor="middle" font-size="30" fill="#C9D1E0"'+FONT+'>y</text>';
    P.forEach(function(p){ s+='<line x1="116" y1="'+at(Xs,Xs.indexOf(p[0]))+'" x2="262" y2="'+at(Ys,Ys.indexOf(p[1]))+'" stroke="#FFF04D" stroke-width="4" marker-end="url(#'+PFX+'-dmh)"/>'; });
    Xs.forEach(function(x,i){ s+='<text x="80" y="'+(at(Xs,i)+11)+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(x)+'</text>'; });
    Ys.forEach(function(y,i){ s+='<text x="300" y="'+(at(Ys,i)+11)+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(y)+'</text>'; });
    return '<svg class="'+PFX+'-graph" width="380" height="380" viewBox="0 0 380 380" role="img" aria-label="Mapping diagram from x to y">'+s+'</svg>'; }

  /* four pairs with one repeated value in the asked column (so "list it once" is a real choice), at most 3 distinct values there */
  function pairs(ask,lo,hi){ var P=[], i=COORD[ask]==='x'?0:1, vals=[], k;
    while(vals.length<3){ k=ri(lo,hi); if(vals.indexOf(k)<0) vals.push(k); }
    var col=vals.concat([pick(vals)]); shuffle(col);
    var oth=[]; while(oth.length<4){ k=ri(lo,hi); if(oth.indexOf(k)<0) oth.push(k); }
    for(var n=0;n<4;n++) P.push(i===0? [col[n],oth[n]] : [oth[n],col[n]]);
    /* same x twice must give the same y, or it isn't a function; keep this set to functions so nothing else gets in the way */
    if(i===0){ var seen={}; P.forEach(function(p){ if(seen[p[0]]!==undefined) p[1]=seen[p[0]]; else seen[p[0]]=p[1]; }); }
    return P; }
  function listQ(ask,P,prompt,visual,topic,src){
    var i=COORD[ask]==='x'?0:1, col=P.map(function(p){ return p[i]; }), right=uniq(col), other=uniq(P.map(function(p){ return p[1-i]; }));
    var dup=col.slice().sort(function(a,b){ return a-b; });
    var all=uniq(col.concat(P.map(function(p){ return p[1-i]; })));
    var swap=right.slice(); var sp=P.filter(function(p){ return other.indexOf(p[i])<0&&right.indexOf(p[1-i])<0; })[0];
    if(sp){ swap[swap.indexOf(sp[i])]=sp[1-i]; swap=uniq(swap); }
    var cand=shuffle([SetC(other,WHY_OTHER[ask]), SetC(dup,'List each value once, even if it shows up twice.'),
      SetC(all,'Only the '+COORD[ask]+'-values go in the '+ask+'.'), SetC(swap,src==='pairs'? 'Use the '+(i===0?'first':'second')+' number of each pair for the '+ask+'.' : 'Use only the '+COORD[ask]+'-values for the '+ask+'.')]);
    var out=[SetC(right)], seen={}; seen[out[0].key]=1;
    cand.forEach(function(c){ if(out.length<4&&!seen[c.key]&&c.val.list.length>1&&plainLen(c.html)<=(visual?12:20)){ seen[c.key]=1; out.push(c); } });
    return { topic:topic, prompt:prompt, visual:visual, data:{list:right},
      check:function(v){ return same(v.list,uniq(P.map(function(p){ return p[i]; }))); },
      choices:out,
      explain:'The '+ask+' is the '+COORD[ask]+'-values, each listed once: <span class="c-ans">'+setH(right)+'</span>.' }; }

  var GEN={
  drPairs:function(){ var ask=pick(['domain','range']), P=pairs(ask,-6,9);
    return listQ(ask,P,'What is the '+W(ask)+'? <span class="c-pt">'+P.map(function(p){ return pt(p[0],p[1]); }).join(', ')+'</span>','','Pairs and tables','pairs'); },
  drTable:function(){ var ask=pick(['domain','range']), P=pairs(ask,-5,9);
    return listQ(ask,P,'What is the '+W(ask)+' of the table?',tableSVG(P),'Pairs and tables'); },
  drMap:function(){ var ask=pick(['domain','range']), P=pairs(ask,-5,9);
    return listQ(ask,P,'What is the '+W(ask)+' of the mapping?',mapSVG(P),'Pairs and tables'); },
  drSeg:function(){ var ask=pick(['domain','range']), a=[ri(-5,2),ri(-5,5)], b=[ri(a[0]+2,5),ri(-5,5)];
    if(Math.abs(b[1]-a[1])<2) return null;
    var xl=a[0], xh=b[0], yl=Math.min(a[1],b[1]), yh=Math.max(a[1],b[1]);
    var v=COORD[ask], lo=ask==='domain'?xl:yl, hi=ask==='domain'?xh:yh, olo=ask==='domain'?yl:xl, ohi=ask==='domain'?yh:xh, ov=COORD[OTHER[ask]];
    var vis=gridSVG(function(X,Y){ return '<line x1="'+X(a[0])+'" y1="'+Y(a[1])+'" x2="'+X(b[0])+'" y2="'+Y(b[1])+'" stroke="#FF4B4B" stroke-width="6" stroke-linecap="round"/>'+dot(X,Y,a)+dot(X,Y,b); });
    var cand=[IneqC(olo,v,ohi,WHY_OTHER[ask]), IneqC(lo,ov,hi,'The '+ask+' is about '+v+', so use '+v+'.'),
      IneqC(-6,v,6,'Only count where the graph is, not the whole grid.'), IneqC(lo+1,v,hi,'Closed dots mean the ends count. Start at '+num(lo)+'.'), IneqC(lo,v,hi-1,'Closed dots mean the ends count. Go up to '+num(hi)+'.')];
    if(ask==='range'){ var first=a[1], last=b[1]; if(first>last) cand.push(IneqC(first,v,last,'Write the smaller number first.')); }
    var out=[IneqC(lo,v,hi)], seen={}; seen[out[0].key]=1;
    shuffle(cand).forEach(function(c){ if(out.length<4&&!seen[c.key]&&c.val.lo!==c.val.hi&&plainLen(c.html)<=12){ seen[c.key]=1; out.push(c); } });
    return { topic:'From a graph', prompt:'What is the '+W(ask)+' of the graph?', visual:vis, data:{lo:lo,hi:hi},
      check:function(c){ return c.v===v&&c.lo===Math.min(ask==='domain'?a[0]:a[1],ask==='domain'?b[0]:b[1])&&c.hi===Math.max(ask==='domain'?a[0]:a[1],ask==='domain'?b[0]:b[1]); },
      choices:out,
      explain:'Read the '+v+'-values from end to end: <span class="c-ans">'+num(lo)+LE+v+LE+num(hi)+'</span>.' }; },
  drDots:function(){ var ask=pick(['domain','range']), P=[], xs=[], ys=[], k;
    while(xs.length<3){ k=ri(-5,5); if(xs.indexOf(k)<0) xs.push(k); }
    while(ys.length<3){ k=ri(-5,5); if(ys.indexOf(k)<0) ys.push(k); }
    for(var n=0;n<3;n++) P.push([xs[n],ys[n]]);
    var i=ask==='domain'?0:1, right=uniq(P.map(function(p){ return p[i]; })), lo=right[0], hi=right[2], v=COORD[ask];
    var vis=gridSVG(function(X,Y){ return P.map(function(p){ return dot(X,Y,p); }).join(''); });
    var q=listQ(ask,P,'What is the '+W(ask)+' of the dots?',vis,'From a graph');
    if(q.choices.length<4) q.choices.splice(1,0,IneqC(lo,v,hi,'Only the dots count, not the space between them. List the '+v+'-values.'));
    else q.choices[3]=IneqC(lo,v,hi,'Only the dots count, not the space between them. List the '+v+'-values.');
    var chk=q.check; q.check=function(c){ return c.list? chk(c) : false; };
    return q; },
  drStory:function(){ var S=pick([
      {item:'tickets', one:'ticket', verb:'buy', y:'total cost', cost:true, rate:ri(3,9), say:function(r){ return 'Tickets cost $'+r+' each. You buy 1 to '; }},
      {item:'bracelets', one:'bracelet', verb:'make', y:'beads used', cost:false, rate:ri(5,9), say:function(r){ return 'Each bracelet uses '+r+' beads. You make 1 to '; }},
      {item:'songs', one:'song', verb:'buy', y:'total cost', cost:true, rate:ri(2,4), say:function(r){ return 'Songs cost $'+r+' each. You buy 1 to '; }},
      {item:'boxes', one:'box', verb:'buy', y:'total pencils', cost:false, rate:pick([6,8,10,12]), say:function(r){ return 'A box holds '+r+' pencils. You buy 1 to '; }}]);
    var n=pick([3,4]), ask=pick(['domain','range']), xs=[], ys=[]; for(var k=1;k<=n;k++){ xs.push(k); ys.push(k*S.rate); }
    var right=ask==='domain'?xs:ys, other=ask==='domain'?ys:xs, v=COORD[ask];
    var prompt=S.say(S.rate)+n+'. x = '+S.item+', y = '+S.y+'. What is the '+W(ask)+'?';
    var zero=[0].concat(right), start2=xs.map(function(t){ return t+1; }), plus1=xs.map(function(t){ return S.rate+t-1; });
    var cand=[SetC(other,ask==='domain'? 'Those are the '+S.y+', the y-values. The domain is the x-values, the '+S.item+'.' : 'Those are the '+S.item+', the x-values. The range is the y-values, the '+S.y+'.'),
      SetC(zero,'You '+S.verb+' at least 1, so 0 isn’t in the list.'),
      IneqC(right[0],v,right[n-1],'You can’t '+S.verb+' part of a '+S.one+', so list the whole numbers.'),
      ask==='range'? SetC(plus1,'Each one adds '+S.rate+', so the '+S.y+' jumps by '+S.rate+'.') : SetC(start2,'You can '+S.verb+' just 1, so start at 1.')];
    var out=[SetC(right)], seen={}; seen[out[0].key]=1;
    shuffle(cand).forEach(function(c){ if(out.length<4&&!seen[c.key]){ seen[c.key]=1; out.push(c); } });
    return { topic:'Word problems', prompt:prompt, data:{list:right},
      check:function(c){ return !!c.list&&same(c.list,ask==='domain'?xs:xs.map(function(t){ return t*S.rate; })); },
      choices:out,
      explain:'x is the number of '+S.item+' and y is the '+S.y+'. The '+ask+' is every possible '+v+'-value: <span class="c-ans">'+setH(right)+'</span>.' }; }
  };  /* ===== added 2026-12-02 for Saturday School: open and closed ends, rays, parabolas, and story graphs that stop before the grid does =====
     Choices here are full inequalities: lo/hi may be null (no end), ls/hs = true for a strict < (open dot). Kody's notation: −2 < x ≤ 5, x ≥ 1, All real numbers. */
  function IQ(v,lo,ls,hi,hs,why){ var h;
    if(lo===null&&hi===null) h='All real numbers';
    else if(hi===null) h=v+(ls?' &gt; ':' ≥ ')+num(lo);
    else if(lo===null) h=v+(hs?' &lt; ':' ≤ ')+num(hi);
    else h=num(lo)+(ls?' &lt; ':' ≤ ')+v+(hs?' &lt; ':' ≤ ')+num(hi);
    return {html:h,val:{iq:1,v:v,lo:lo,ls:lo===null?false:!!ls,hi:hi,hs:hi===null?false:!!hs},why:why||'',key:h}; }
  function iqSame(c,t){ if(!c||!c.iq) return false;
    var all=c.lo===null&&c.hi===null; if(all) return t.lo===null&&t.hi===null;     /* "All real numbers" is the same answer for x or y */
    return c.v===t.v&&c.lo===t.lo&&c.hi===t.hi&&(c.lo===null||c.ls===t.ls)&&(c.hi===null||c.hs===t.hs); }
  function pickIQ(right,cand){ var out=[right], seen={}; seen[right.key]=1;
    shuffle(cand).forEach(function(c){ if(c&&out.length<4&&!seen[c.key]){ seen[c.key]=1; out.push(c); } }); return out; }
  function openDot(X,Y,p){ return '<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="10" fill="#0E1016" stroke="#FFF04D" stroke-width="4"/>'; }
  function endDot(X,Y,p,open){ return open? openDot(X,Y,p) : dot(X,Y,p); }
  function arrowDefs(){ return '<defs><marker id="'+PFX+'-dra" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#FF4B4B"/></marker></defs>'; }
  var WHY_OPEN='An open dot means that end is not included: use &lt;. A closed dot is included: use ≤.';
  var WHY_SWAP='Those ends are switched. Open dot → &lt;, closed dot → ≤.';

  GEN.drEnds=function(){ var kind=pick(['seg','seg','ray','para','para']), ask;
    if(kind==='seg'){ ask=pick(['domain','domain','range']);
      var a=[ri(-5,1),ri(-5,5)], b=[ri(a[0]+3,5),ri(-5,5)]; if(Math.abs(b[1]-a[1])<2) return null;
      var oa=Math.random()<0.6, ob=Math.random()<0.6; if(!oa&&!ob){ if(Math.random()<0.5) oa=true; else ob=true; }
      var vis=gridSVG(function(X,Y){ return '<line x1="'+X(a[0])+'" y1="'+Y(a[1])+'" x2="'+X(b[0])+'" y2="'+Y(b[1])+'" stroke="#FF4B4B" stroke-width="6" stroke-linecap="round"/>'+endDot(X,Y,a,oa)+endDot(X,Y,b,ob); });
      /* the truth, read straight off the two ends */
      var lowY=a[1]<b[1]?a:b, highY=a[1]<b[1]?b:a, loOpenY=lowY===a?oa:ob, hiOpenY=highY===a?oa:ob;
      var T= ask==='domain'? {v:'x',lo:a[0],ls:oa,hi:b[0],hs:ob} : {v:'y',lo:lowY[1],ls:loOpenY,hi:highY[1],hs:hiOpenY};
      var O= ask==='domain'? {v:'y',lo:lowY[1],ls:loOpenY,hi:highY[1],hs:hiOpenY} : {v:'x',lo:a[0],ls:oa,hi:b[0],hs:ob};
      var v=T.v, cand=[IQ(v,T.lo,!T.ls,T.hi,!T.hs,WHY_SWAP), IQ(v,T.lo,false,T.hi,false,WHY_OPEN), IQ(v,O.lo,O.ls,O.hi,O.hs,WHY_OTHER[ask]),
        IQ(v,T.lo,T.ls,T.hi,!T.hs,WHY_OPEN), IQ(v,T.lo,!T.ls,T.hi,T.hs,WHY_OPEN)];
      var right=IQ(v,T.lo,T.ls,T.hi,T.hs);
      return { topic:'Open & closed ends', prompt:'What is the '+W(ask)+' of the graph?', visual:vis, data:T,
        check:function(c){ return iqSame(c,T); }, choices:pickIQ(right,cand),
        explain:'Read the '+v+'-values from end to end. Open dot = &lt;, closed dot = ≤: <span class="c-ans">'+right.html+'</span>.' }; }
    if(kind==='ray'){ ask=pick(['domain','range']);
      var s=[ri(-4,3),ri(-4,3)], dir=pick([1,-1]), m=pick([1,-1,2,-2]), op=Math.random()<0.4;
      if(dir<0) s[0]=ri(-3,4);
      /* walk to the edge of the grid */
      var e=[s[0],s[1]]; while(Math.abs(e[0]+dir)<=6&&Math.abs(e[1]+dir*m)<=6){ e=[e[0]+dir,e[1]+dir*m]; }
      if(Math.abs(e[0]-s[0])<2) return null;
      var vis2=gridSVG(function(X,Y){ return arrowDefs()+'<line x1="'+X(s[0])+'" y1="'+Y(s[1])+'" x2="'+X(e[0])+'" y2="'+Y(e[1])+'" stroke="#FF4B4B" stroke-width="6" stroke-linecap="round" marker-end="url(#'+PFX+'-dra)"/>'+endDot(X,Y,s,op); });
      var up=dir*m>0;   /* does y grow along the arrow? */
      var TD= dir>0? {v:'x',lo:s[0],ls:op,hi:null,hs:false} : {v:'x',lo:null,ls:false,hi:s[0],hs:op};
      var TR= up? {v:'y',lo:s[1],ls:op,hi:null,hs:false} : {v:'y',lo:null,ls:false,hi:s[1],hs:op};
      var T2= ask==='domain'?TD:TR, O2= ask==='domain'?TR:TD, v2=T2.v, val=T2.lo!==null?T2.lo:T2.hi, ov=O2.lo!==null?O2.lo:O2.hi;
      var flip= T2.lo!==null? IQ(v2,null,false,val,op,'The arrow points the other way. Follow it: which way does '+v2+' keep going?') : IQ(v2,val,op,null,false,'The arrow points the other way. Follow it: which way does '+v2+' keep going?');
      var swapOC= T2.lo!==null? IQ(v2,val,!op,null,false,WHY_SWAP) : IQ(v2,null,false,val,!op,WHY_SWAP);
      var oth= O2.lo!==null? IQ(v2,ov,op,null,false,WHY_OTHER[ask]) : IQ(v2,null,false,ov,op,WHY_OTHER[ask]);
      var all=IQ(v2,null,false,null,false,'The graph starts at the dot, so it doesn’t cover every '+v2+'-value.');
      var right2=IQ(v2,T2.lo,T2.ls,T2.hi,T2.hs);
      return { topic:'Open & closed ends', prompt:'The arrow keeps going. What is the '+W(ask)+'?', visual:vis2, data:T2,
        check:function(c){ return iqSame(c,T2); }, choices:pickIQ(right2,[flip,swapOC,oth,all]),
        explain:'Start at the dot ('+(op?'open, so &lt; or &gt;':'closed, so ≤ or ≥')+') and follow the arrow: <span class="c-ans">'+right2.html+'</span>.' }; }
    /* parabola: vertex (h, k); range is y ≥ k opening up, y ≤ k opening down; domain is all real numbers */
    ask=Math.random()<0.75?'range':'domain';
    var upP=Math.random()<0.5, h=ri(-3,3), k=upP?ri(-5,1):ri(-1,5), aa=pick([1,1,0.5]), sg=upP?1:-1;
    if(h===k) return null;
    var pts=[]; for(var xx=-6;xx<=6.001;xx+=0.1){ var yy=k+sg*aa*(xx-h)*(xx-h); if(yy>=-6.2&&yy<=6.2) pts.push([xx,yy]); }
    var vis3=gridSVG(function(X,Y){ return arrowDefs()+'<polyline points="'+pts.map(function(p){ return X(p[0])+','+Y(p[1]); }).join(' ')+'" fill="none" stroke="#FF4B4B" stroke-width="6" stroke-linejoin="round" marker-start="url(#'+PFX+'-dra)" marker-end="url(#'+PFX+'-dra)"/>'+dot(X,Y,[h,k]); });
    var TP= ask==='domain'? {v:'x',lo:null,ls:false,hi:null,hs:false} : (upP? {v:'y',lo:k,ls:false,hi:null,hs:false} : {v:'y',lo:null,ls:false,hi:k,hs:false});
    var right3=IQ(TP.v,TP.lo,TP.ls,TP.hi,TP.hs), cand3;
    if(ask==='range') cand3=[ upP? IQ('y',null,false,k,false,'It opens up, so the vertex is the lowest point. y goes up from there: ≥.') : IQ('y',k,false,null,false,'It opens down, so the vertex is the highest point. y goes down from there: ≤.'),
      IQ('y',null,false,null,false,'The range is the y-values. The graph never goes '+(upP?'below':'above')+' the vertex, so not every y works.'),
      upP? IQ('y',h,false,null,false,'Use the y of the vertex, not the x. The vertex is ('+num(h)+', '+num(k)+').') : IQ('y',null,false,h,false,'Use the y of the vertex, not the x. The vertex is ('+num(h)+', '+num(k)+').'),
      upP? IQ('y',k,true,null,false,'The vertex is on the graph, so y = '+num(k)+' counts: ≥, not &gt;.') : IQ('y',null,false,k,true,'The vertex is on the graph, so y = '+num(k)+' counts: ≤, not &lt;.')];
    else cand3=[ upP? IQ('x',k,false,null,false,'That’s the range idea. The arms keep spreading left and right, so every x works.') : IQ('x',null,false,k,false,'That’s the range idea. The arms keep spreading left and right, so every x works.'),
      IQ('x',h,false,null,false,'The graph goes left of the vertex too. The arrows mean it keeps going both ways.'),
      IQ('x',-6,false,6,false,'The arrows mean the graph keeps going past the grid.')];
    return { topic:'Open & closed ends', prompt:'What is the '+W(ask)+' of the parabola?', visual:vis3, data:TP,
      check:function(c){ return iqSame(c,TP); }, choices:pickIQ(right3,cand3),
      explain: ask==='domain'? 'The arms keep going left and right forever, so the domain is <span class="c-ans">All real numbers</span>.' :
        'It opens '+(upP?'up':'down')+', so the vertex ('+num(h)+', '+num(k)+') is the '+(upP?'lowest':'highest')+' point: <span class="c-ans">'+right3.html+'</span>.' }; };

  /* story graphs: the line stops where the story ends, but the grid keeps going (the gas-station item: a third said "All real numbers", a quarter stopped at the grid edge) */
  function aAn(n){ return (/^(8|11$|18$)/.test(''+n)?'An ':'A ')+n; }
  var STOP=[
    {say:function(p){ return aAn(p.y0)+'-gallon tank drains '+p.r+' gallons a minute until it’s empty.'; }, xl:'Minutes', yl:'Gallons', down:true, make:function(){ var r=pick([20,25,40,50]), t=pick([6,8,10,12]); return {r:r,y0:r*t,end:t}; }},
    {say:function(p){ return aAn(p.y0)+'-inch candle burns '+p.r+' inch'+(p.r>1?'es':'')+' an hour until it’s gone.'; }, xl:'Hours', yl:'Inches', down:true, make:function(){ var r=pick([1,2]), t=pick([5,6,8,9]); return {r:r,y0:r*t,end:t}; }},
    {say:function(p){ return 'A gift card has $'+p.y0+'. You spend $'+p.r+' a day until it runs out.'; }, xl:'Days', yl:'Dollars', down:true, make:function(){ var r=pick([5,10]), t=pick([4,5,6,8,10]); return {r:r,y0:r*t,end:t}; }},
    {say:function(p){ return 'A '+p.y0+' cm plant grows '+p.r+' cm a week for '+p.end+' weeks.'; }, xl:'Weeks', yl:'Height (cm)', down:false, make:function(){ var r=pick([2,3]), t=pick([5,6,7,8]), s=pick([2,4,5,6]); return {r:r,y0:s,end:t}; }},
    {say:function(p){ return 'A hiker starts at '+p.y0+' ft and climbs '+p.r+' ft an hour for '+p.end+' hours.'; }, xl:'Hours', yl:'Feet', down:false, make:function(){ var r=pick([100,200]), t=pick([3,4,5,6]), s=pick([100,200,300]); return {r:r,y0:s,end:t}; }}];
  function stopSVG(S,p,G,ymax){ var W0=380, H0=380, L=ymax>=1000?88:ymax>=100?74:62, B=318, R=362, Tt=18, X=function(x){ return (L+(R-L)*x/G).toFixed(1); }, Y=function(y){ return (B-(B-Tt)*y/ymax).toFixed(1); }, h='', xs=G>10?2:1, ys=ymax/5;
    for(var i=0;i<=G;i++) h+='<line x1="'+X(i)+'" y1="'+Tt+'" x2="'+X(i)+'" y2="'+B+'" stroke="#2A3142" stroke-width="2"/>'+(i%xs?'':'<text x="'+X(i)+'" y="'+(B+24)+'" text-anchor="middle" font-size="21" fill="#9BA5B8"'+FONT+'>'+i+'</text>');
    for(var j=0;j<=ymax+0.001;j+=ys) h+='<line x1="'+L+'" y1="'+Y(j)+'" x2="'+R+'" y2="'+Y(j)+'" stroke="#2A3142" stroke-width="2"/><text x="'+(L-8)+'" y="'+(+Y(j)+6)+'" text-anchor="end" font-size="21" fill="#9BA5B8"'+FONT+'>'+Math.round(j)+'</text>';
    h+='<line x1="'+L+'" y1="'+B+'" x2="'+R+'" y2="'+B+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+L+'" y1="'+Tt+'" x2="'+L+'" y2="'+B+'" stroke="#C9D1E0" stroke-width="3"/>';
    h+='<text x="'+((L+R)/2)+'" y="'+(H0-6)+'" text-anchor="middle" font-size="21" fill="#C9D1E0"'+FONT+'>'+S.xl+'</text>';
    h+='<text x="18" y="'+((Tt+B)/2)+'" text-anchor="middle" font-size="21" fill="#C9D1E0" transform="rotate(-90 18 '+((Tt+B)/2)+')"'+FONT+'>'+S.yl+'</text>';
    var y1=S.down?0:p.y0+p.r*p.end;
    h+='<line x1="'+X(0)+'" y1="'+Y(p.y0)+'" x2="'+X(p.end)+'" y2="'+Y(y1)+'" stroke="#FF4B4B" stroke-width="6" stroke-linecap="round"/>';
    h+='<circle cx="'+X(0)+'" cy="'+Y(p.y0)+'" r="9" fill="#FFF04D" stroke="#0E1016" stroke-width="3"/><circle cx="'+X(p.end)+'" cy="'+Y(y1)+'" r="9" fill="#FFF04D" stroke="#0E1016" stroke-width="3"/>';
    return '<svg class="'+PFX+'-graph" width="'+W0+'" height="'+H0+'" viewBox="0 0 '+W0+' '+H0+'" role="img" aria-label="Graph of the story">'+h+'</svg>'; }
  GEN.drStop=function(){ var S=pick(STOP), p=S.make(), ask=Math.random()<0.7?'domain':'range';
    var top=S.down?p.y0:p.y0+p.r*p.end, bot=S.down?0:p.y0;
    var ys=S.yl==='Height (cm)'?'heights':S.yl.toLowerCase();
    var G=p.end+pick([2,4,6]); if(G%2) G++;
    var ymax=top*pick([1.25,1.5,2]); ymax=Math.ceil(ymax/5/ (top>=100?50:top>=20?5:1))*(top>=100?50:top>=20?5:1)*5; if(ymax<=top) return null;
    var vis=stopSVG(S,p,G,ymax);
    var T= ask==='domain'? {v:'x',lo:0,ls:false,hi:p.end,hs:false} : {v:'y',lo:bot,ls:false,hi:top,hs:false};
    var right=IQ(T.v,T.lo,false,T.hi,false), cand;
    if(ask==='domain') cand=[IQ('x',null,false,null,false,'Time can’t be negative, and the story ends. Only the x-values in the story count.'),
      IQ('x',0,false,G,false,'The grid keeps going, but the story stops at '+p.end+'. Use where the line ends, not the edge of the grid.'),
      IQ('x',bot,false,top,false,'Those are the '+ys+', the y-values. The domain is the x-values: '+S.xl.toLowerCase()+'.'),
      IQ('x',0,false,null,false,'The story stops at '+p.end+', so x doesn’t keep going.')];
    else cand=[IQ('y',null,false,null,false,'Only the y-values in the story count: the '+ys+' it really has.'),
      IQ('y',0,false,ymax,false,'The grid goes higher, but the line tops out at '+top+'. Use the line, not the grid.'),
      IQ('y',0,false,p.end,false,'Those are the '+S.xl.toLowerCase()+', the x-values. The range is the y-values.'),
      S.down? IQ('y',0,false,null,false,'It can’t go above where it started: '+top+'.') : IQ('y',0,false,top,false,'It starts at '+p.y0+', not 0. Read where the line starts.')];
    return { topic:'Graphs that stop', prompt:S.say(p)+' What is the '+W(ask)+'?', visual:vis, data:T,
      check:function(c){ return iqSame(c,T); }, choices:pickIQ(right,cand),
      explain:(ask==='domain'? 'The story runs from 0 to '+p.end+' '+S.xl.toLowerCase()+', then stops' : 'The '+ys+' go from '+bot+' to '+top)+': <span class="c-ans">'+right.html+'</span>.' }; };

  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeRoc(PFX){
  /* ================= QUESTION GENERATOR: rate of change (2026-11-17) =================
     Rate of change = change in y ÷ change in x. From a table (x often jumps by more than 1), from a graph with two dots,
     from a word problem with units (two moments in time, not starting at zero, so total ÷ time is a wrong answer), and
     comparing four unit rates ("which is fastest?", where the biggest total is usually not the answer). Whole-number rates. */
  var MINUS='−';
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
  function pt(x,y){ return '('+num(x)+', '+num(y)+')'; }
  function pl(n,w){ return n+' '+w+(n===1?'':'s'); }
  function W(h){ return '<span class="c-m">'+h+'</span>'; }
  /* a choice holding a number: whole numbers, or a fraction n/d for the flipped slip */
  function N(n,d,why){ d=d||1; if(d<0){ n=-n; d=-d; } var g=gcd(n,d)||1; n/=g; d/=g;
    var h=d===1? num(n) : (n<0?MINUS:'')+frac(Math.abs(n),d); return {html:h,val:n/d,why:why||'',key:'n'+n+'/'+d}; }
  function T(h,val,why){ return {html:h,val:val,why:why||'',key:h}; }
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';
  function fill(out,cand){ var seen={}; out.forEach(function(c){ seen[c.key]=1; });
    shuffle(cand).forEach(function(c){ if(c&&out.length<4&&!seen[c.key]){ seen[c.key]=1; out.push(c); } }); return out; }
  function gridSVG(m,b,dots){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='';
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#2A3142" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'; });
    h+='<line x1="'+X(-7)+'" y1="'+Y(-7*m+b)+'" x2="'+X(7)+'" y2="'+Y(7*m+b)+'" stroke="#FF4B4B" stroke-width="6" stroke-linecap="round"/>';
    dots.forEach(function(p){ h+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="9" fill="#FFF04D" stroke="#0E1016" stroke-width="3"/>'; });
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Graph of a line">'+h+'</svg>'; }
  function tableSVG(rows,xl,yl){ var n=rows.length, h=380/(n+1), s='<rect x="0" y="0" width="380" height="'+h+'" fill="#232838"/>';
    s+='<text x="95" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#C9D1E0"'+FONT+'>'+xl+'</text><text x="285" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#C9D1E0"'+FONT+'>'+yl+'</text>';
    rows.forEach(function(p,i){ var yy=(i+1)*h+h/2+11;
      s+='<text x="95" y="'+yy+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(p[0])+'</text><text x="285" y="'+yy+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(p[1])+'</text>'; });
    for(var i=1;i<=n;i++) s+='<line x1="0" y1="'+(i*h)+'" x2="380" y2="'+(i*h)+'" stroke="#343B4D" stroke-width="2"/>';
    s+='<line x1="190" y1="0" x2="190" y2="380" stroke="#343B4D" stroke-width="3"/>';
    return '<svg class="'+PFX+'-graph" width="380" height="380" viewBox="0 0 380 380" role="img" aria-label="Table of x and y values">'+s+'</svg>'; }
  var SIGN_WHY=function(m){ return m>0? 'y goes up as x goes up, so the rate is positive.' : 'y goes down as x goes up, so the rate is negative.'; };

  /* word problems: x and y units, whether y grows or shrinks, how a rate is said */
  var STORIES=[
    {x:'week', y:'dollars', up:true, rates:[5,10,15,20,25], start:[10,60], say:function(x1,y1,x2,y2){ return 'You have $'+y1+' saved in week '+x1+' and $'+y2+' in week '+x2+'.'; }, unit:function(r){ return (r<0?MINUS:'')+'$'+Math.abs(r)+' per week'; }},
    {x:'day', y:'cm', up:true, rates:[2,3,4,5,6], start:[3,12], say:function(x1,y1,x2,y2){ return 'A plant is '+y1+' cm tall on day '+x1+' and '+y2+' cm tall on day '+x2+'.'; }, unit:function(r){ return num(r)+' cm per day'; }},
    {x:'hour', y:'%', up:false, rates:[5,10,15], start:[100,100], say:function(x1,y1,x2,y2){ return 'A phone battery is at '+y1+'% after '+pl(x1,'hour')+' and '+y2+'% after '+pl(x2,'hour')+'.'; }, unit:function(r){ return num(r)+'% per hour'; }},
    {x:'minute', y:'gallons', up:true, rates:[4,6,8,10,12], start:[20,50], say:function(x1,y1,x2,y2){ return 'A pool has '+y1+' gallons after '+pl(x1,'minute')+' and '+y2+' gallons after '+pl(x2,'minute')+'.'; }, unit:function(r){ return num(r)+' gallons per minute'; }},
    {x:'hour', y:'inches', up:false, rates:[1,2,3], start:[14,20], say:function(x1,y1,x2,y2){ return 'A candle is '+y1+' inches tall after '+pl(x1,'hour')+' and '+y2+' inches after '+pl(x2,'hour')+'.'; }, unit:function(r){ return num(r)+(Math.abs(r)===1?' inch':' inches')+' per hour'; }},
    {x:'game', y:'points', up:true, rates:[6,8,12,15], start:[5,30], say:function(x1,y1,x2,y2){ return 'A player has '+y1+' points after game '+x1+' and '+y2+' points after game '+x2+'.'; }, unit:function(r){ return num(r)+' points per game'; }}];
  /* compare: four unit rates, pick the biggest (or the cheapest for a deal) */
  var COMPARE=[
    {prompt:'Who earns the most <span class="c-m">per hour</span>?', lab:function(r,h){ return '$'+(r*h)+' in '+h+' hours'; }, best:'max', per:'hours', unit:function(r){ return '$'+r+' per hour'; }},
    {prompt:'Which car is the <span class="c-m">fastest</span>?', lab:function(r,h){ return (r*h)+' miles in '+h+' hr'; }, best:'max', per:'hours', unit:function(r){ return r+' miles per hour'; }, scale:5},
    {prompt:'Who reads the most pages <span class="c-m">per day</span>?', lab:function(r,h){ return (r*h)+' pages in '+h+' days'; }, best:'max', per:'days', unit:function(r){ return r+' pages per day'; }},
    {prompt:'Which is the <span class="c-m">best deal</span> (lowest price each)?', lab:function(r,h){ return '$'+(r*h)+' for '+h; }, best:'min', per:'items', unit:function(r){ return '$'+r+' each'; }}];

  var GEN={
  rcTable:function(){ var m=nz(-6,6), dx=pick([1,2,2,3,5]), b=ri(-10,10), x0=pick([0,0,ri(-4,4)]), rows=[];
    for(var i=0;i<4;i++){ var x=x0+i*dx; rows.push([x,m*x+b]); } if(rows.some(function(r){ return Math.abs(r[1])>40||Math.abs(r[0])>20; })) return null;
    var dy=m*dx;
    var cand=[Math.random()<0.5&&N(-m,1,'Check the sign: '+SIGN_WHY(m)), N(rows[0][1],1,'That’s a y-value in the table. Find how much y changes for each 1 that x goes up.')];
    if(dx!==1) cand.push(N(dy,1,'That’s the change in y. Divide by the change in x, '+dx+'.'));
    if(Math.abs(m)!==1||dx!==1) cand.push(N(dx,dy,'That’s change in x ÷ change in y. Flip it: change in y ÷ change in x.'));
    [m+1,m-1,m>0?m+2:m-2].forEach(function(w){ if(w) cand.push(N(w,1,'Change in y ÷ change in x: '+num(dy)+' ÷ '+dx+'.')); });   /* never 0: y is changing */
    return { topic:'From a table', prompt:'What is the '+W('rate of change')+'?', visual:tableSVG(rows,'x','y'), data:{m:m},
      check:function(v){ return v===(rows[3][1]-rows[0][1])/(rows[3][0]-rows[0][0]); },
      choices:fill([N(m,1)],cand),
      explain:'Each row, y changes by '+num(dy)+' when x changes by '+dx+': '+num(dy)+' ÷ '+dx+' = <span class="c-ans">'+num(m)+'</span>.' }; },
  rcGraph:function(){ var m=pick([1,-1,2,-2,3,-3,4,-4]), run=Math.abs(m)>=3?1:pick([1,2]), x1=ri(-4,2), b=ri(-4,4), y1=m*x1+b, x2=x1+run, y2=m*x2+b;
    if(Math.abs(y1)>5||Math.abs(y2)>5||Math.abs(x2)>5) return null;
    var cand=[Math.random()<0.5&&N(-m,1,'Check the sign: '+SIGN_WHY(m)), b!==0&&N(b,1,'That’s where the line crosses the y-axis, not the rate of change.')];
    if(run!==1) cand.push(N(y2-y1,1,'That’s the rise. Divide by the run, '+run+'.'));
    if(Math.abs(m)!==1) cand.push(N(run,y2-y1,'That’s run ÷ rise. Flip it: rise ÷ run.'));
    [m+1,m-1,m>0?m+2:m-2].forEach(function(w){ if(w) cand.push(N(w,1,'Count the rise and run between the two dots.')); });   /* never 0: the line is slanted */
    return { topic:'From a graph', prompt:'What is the '+W('rate of change')+'?', visual:gridSVG(m,b,[[x1,y1],[x2,y2]]), data:{m:m},
      check:function(v){ return v===(y2-y1)/(x2-x1); },
      choices:fill([N(m,1)],cand),
      explain:'From dot to dot: rise '+num(y2-y1)+', run '+run+'. '+num(y2-y1)+' ÷ '+run+' = <span class="c-ans">'+num(m)+'</span>.' }; },
  rcStory:function(){ var S=pick(STORIES), r=pick(S.rates)*(S.up?1:-1), x1=ri(1,4), x2=x1+pick([2,3,4,5]), y0=ri(S.start[0],S.start[1]);
    if(S.y==='dollars'||S.y==='gallons') y0=Math.round(y0/5)*5;
    var y1=y0+r*x1, y2=y0+r*x2; if(y2<=0||y1<=0) return null;
    var dy=y2-y1, dx=x2-x1, U=function(v,why){ return T(S.unit(v),v,why); };
    var cand=[U(dy,'That’s the whole change. Divide by the '+dx+' '+S.x+'s in between.'), Math.random()<0.5&&U(-r,'Check the sign: it '+(r>0?'goes up':'goes down')+', so the rate is '+(r>0?'positive':'negative')+'.')];
    if(y2%x2===0&&y2/x2!==r) cand.push(U(y2/x2,'That uses one moment only. Use the change between the two moments.'));
    if(y1%x1===0&&y1/x1!==r&&x1>1) cand.push(U(y1/x1,'That uses one moment only. Use the change between the two moments.'));
    var st=Math.abs(r)>=5?5:1; cand.push(r+st!==0&&U(r+st,'Find the change in '+S.y+' ÷ the change in '+S.x+'s.'),r-st!==0&&U(r-st,'Find the change in '+S.y+' ÷ the change in '+S.x+'s.'));
    return { topic:'Word problems', prompt:S.say(x1,y1,x2,y2)+' What is the '+W('rate of change')+'?', data:{r:r},
      check:function(v){ return v===(y2-y1)/(x2-x1); },
      choices:fill([U(r)],cand),
      explain:'Change ÷ time: '+num(dy)+' ÷ '+dx+' = <span class="c-ans">'+S.unit(r)+'</span>.' }; },
  rcCompare:function(){ var C=pick(COMPARE), sc=C.scale||1, rs=[], hs=[], k;
    while(rs.length<4){ k=sc*ri(sc>1?8:3,sc>1?14:15); if(rs.indexOf(k)<0&&rs.every(function(o){ return Math.abs(o-k)>=sc; })) rs.push(k); }
    for(var i=0;i<4;i++) hs.push(ri(2,6));
    var best=C.best==='max'? Math.max.apply(null,rs) : Math.min.apply(null,rs), bi=rs.indexOf(best);
    var tot=rs.map(function(r,i){ return r*hs[i]; }), bigTot=tot.indexOf(C.best==='max'?Math.max.apply(null,tot):Math.min.apply(null,tot));
    if(bigTot===bi&&Math.random()<0.75) return null;                                           /* usually the biggest total is a trap */
    if(new Set(tot).size<4) return null;
    var out=[T(C.lab(best,hs[bi]),best,'')];
    rs.forEach(function(r,i){ if(i!==bi) out.push(T(C.lab(r,hs[i]),r,'That’s '+C.unit(r)+'. The best is '+C.unit(best)+'.')); });
    return { topic:'Compare rates', prompt:C.prompt, data:{r:best},
      check:function(v){ return v===(C.best==='max'? Math.max.apply(null,rs) : Math.min.apply(null,rs)); },
      choices:out,
      explain:'Divide each total by the number of '+C.per+'. The best is <span class="c-ans">'+C.unit(best)+'</span>.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeIcpt(PFX){
  /* ================= QUESTION GENERATOR: intercepts (2026-11-17) =================
     x-intercept = where the line crosses the x-axis (y is 0), y-intercept = where it crosses the y-axis (x is 0), answered as points.
     From a graph, a table, an equation in y = mx + b (standard form has its own set, Standard form), and what an intercept means
     in a story. Wrong choices: the coordinates in the wrong order, the other intercept, a sign slip, the slope. */
  var MINUS='−';
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function pt(x,y){ return '('+num(x)+', '+num(y)+')'; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function term(a,v){ return a===1? v : a===-1? MINUS+v : num(a)+v; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function P(x,y,why){ var h=pt(x,y); return {html:h,val:{x:x,y:y},why:why||'',key:h}; }
  function T(h,val,why){ return {html:h,val:val,why:why||'',key:h}; }
  function W(h){ return '<span class="c-m" style="white-space:nowrap">'+h+'</span>'; }
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';
  function fill(out,cand){ var seen={}; out.forEach(function(c){ seen[c.key]=1; });
    shuffle(cand).forEach(function(c){ if(c&&out.length<4&&!seen[c.key]){ seen[c.key]=1; out.push(c); } }); return out; }
  function gridSVG(m,b){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='';
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#2A3142" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'; });
    h+='<line x1="'+X(-7)+'" y1="'+Y(-7*m+b)+'" x2="'+X(7)+'" y2="'+Y(7*m+b)+'" stroke="#FF4B4B" stroke-width="6" stroke-linecap="round"/>';
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Graph of a line">'+h+'</svg>'; }
  function tableSVG(rows){ var n=rows.length, h=380/(n+1), s='<rect x="0" y="0" width="380" height="'+h+'" fill="#232838"/>';
    s+='<text x="95" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#C9D1E0"'+FONT+'>x</text><text x="285" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#C9D1E0"'+FONT+'>y</text>';
    rows.forEach(function(p,i){ var yy=(i+1)*h+h/2+11;
      s+='<text x="95" y="'+yy+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(p[0])+'</text><text x="285" y="'+yy+'" text-anchor="middle" font-size="32" fill="#F2F4F8"'+FONT+'>'+num(p[1])+'</text>'; });
    for(var i=1;i<=n;i++) s+='<line x1="0" y1="'+(i*h)+'" x2="380" y2="'+(i*h)+'" stroke="#343B4D" stroke-width="2"/>';
    s+='<line x1="190" y1="0" x2="190" y2="380" stroke="#343B4D" stroke-width="3"/>';
    return '<svg class="'+PFX+'-graph" width="380" height="380" viewBox="0 0 380 380" role="img" aria-label="Table of x and y values">'+s+'</svg>'; }
  /* the line through (a, 0) and (0, b): every check plugs the point back into it */
  function onLine(a,b,v){ return v.x*b+v.y*a===a*b; }
  function pointQ(which,a,b,topic,prompt,visual,extra,how){
    var isX=which==='x', right=isX? P(a,0) : P(0,b);
    var cand=[isX? P(0,a,'Order matters: the x-intercept is (x, 0), so y is 0.') : P(b,0,'Order matters: the y-intercept is (0, y), so x is 0.'),
      isX? P(0,b,'That’s the y-intercept. The x-intercept is where the line crosses the x-axis.') : P(a,0,'That’s the x-intercept. The y-intercept is where the line crosses the y-axis.'),
      isX? P(-a,0,'Check the sign of x.') : P(0,-b,'Check the sign of y.')].concat(extra||[]);
    return { topic:topic, prompt:prompt, visual:visual||'', data:{a:a,b:b},
      check:function(v){ return v&&v.x!==undefined&&(isX? v.y===0 : v.x===0)&&onLine(a,b,v); },
      choices:fill([right],cand),
      explain:how+' The '+which+'-intercept is <span class="c-ans">'+(isX?pt(a,0):pt(0,b))+'</span>.' }; }

  var STORIES=[
    {say:function(m,b){ return 'A tank has y gallons of water after x minutes: '; }, rates:[2,4,5,8,10], x:'minute', y:'gallons',
     yi:function(b){ return 'It starts with '+b+' gallons'; }, xi:function(a){ return 'It’s empty after '+a+' minutes'; }, sl:function(m){ return 'It drains '+m+' gallons a minute'; }},
    {say:function(m,b){ return 'A gift card has y dollars left after x songs: '; }, rates:[1,2,3], x:'song', y:'dollars',
     yi:function(b){ return 'The card starts at $'+b; }, xi:function(a){ return 'It runs out after '+a+' songs'; }, sl:function(m){ return 'Each song costs $'+m; }},
    {say:function(m,b){ return 'A phone has y% battery after x hours: '; }, rates:[5,10,20,25], x:'hour', y:'%', full:100,
     yi:function(b){ return 'It starts at '+b+'%'; }, xi:function(a){ return 'It dies after '+a+' hours'; }, sl:function(m){ return 'It loses '+m+'% each hour'; }},
    {say:function(m,b){ return 'A hiker is y feet from camp after x minutes: '; }, rates:[20,25,40,50], x:'minute', y:'feet',
     yi:function(b){ return 'Starts '+b+' feet from camp'; }, xi:function(a){ return 'At camp after '+a+' minutes'; }, sl:function(m){ return 'Walks '+m+' feet a minute'; }}];

  var GEN={
  icGraph:function(){ var a=nz(-5,5), b=nz(-5,5), which=pick(['x','y']);
    return pointQ(which,a,b,'From a graph','What is the '+W(which+'-intercept')+'?',gridSVG(-b/a,b),
      [P(b,a,'Read where the line crosses the '+which+'-axis.')],'The line crosses the '+which+'-axis at '+pt(which==='x'?a:0,which==='x'?0:b)+'.'); },
  icTable:function(){ var m=pick([1,-1,2,-2,3,-3]), a=nz(-3,3), b=-m*a, which=pick(['x','y']);
    if(Math.abs(b)>9) return null;
    var lo=Math.min(0,a)-ri(0,3-Math.abs(a)), rows=[]; for(var i=0;i<4;i++){ var x=lo+i; rows.push([x,m*(x-a)]); }
    var stray=rows.filter(function(r){ return r[0]!==0&&r[1]!==0; })[0];
    var extra=stray? [P(stray[0],stray[1],'That point isn’t on an axis. Find the row where '+(which==='x'?'y':'x')+' is 0.')] : [];
    return pointQ(which,a,b,'From a table','What is the '+W(which+'-intercept')+'?',tableSVG(rows),extra,
      'Find the row where '+(which==='x'?'y':'x')+' is 0.'); },
  icEq:function(){ var m=nz(-5,5), a=nz(-6,6), b=-m*a, which=pick(['x','y','y']);
    if(Math.abs(b)>15||Math.abs(m)===1&&Math.random()<0.5) return null;
    var extra=[P(0,m,'That’s the slope. The y-intercept is the number added at the end.')];
    if(which==='x') extra=[P(b,0,'Set y = 0 and solve for x.'),P(m,0,'Set y = 0 and solve for x.')];
    var how=which==='y'? 'In y = mx + b, b is the y-intercept.' : 'Set y = 0: '+eq('0 = '+term(m,'x')+sgn(b))+', so x = '+num(a)+'.';
    return pointQ(which,a,b,'From y = mx + b','What is the '+W(which+'-intercept')+' of '+eq('y = '+term(m,'x')+sgn(b))+'?','',extra,how); },
  icMean:function(){ var S=pick(STORIES), m=pick(S.rates), a=S.full? S.full/m : ri(3,12), b=S.full||m*a;
    if(a!==Math.round(a)||a<2||b===a||m===a||m===b) return null;
    var which=pick(['x','y']);
    var right=which==='x'? T(S.xi(a),'x','') : T(S.yi(b),'y','');
    var cand=[which==='x'? T(S.yi(b),'y','That’s the y-intercept: where it starts, when x is 0.') : T(S.xi(a),'x','That’s the x-intercept: when y reaches 0.'),
      T(S.sl(m),'m','That’s the rate of change (the slope), how much it changes each '+S.x+'.'),
      which==='x'? T(S.xi(b),'bad','The x-intercept is when y is 0. Solve 0 = '+MINUS+m+'x + '+b+'.') : T(S.yi(m),'bad','The y-intercept is the number added at the end, '+b+'.')];
    return { topic:'What it means', prompt:S.say(m,b)+eq('y = '+MINUS+m+'x + '+b)+'. What does the '+W(which+'-intercept')+' mean?', data:{a:a,b:b},
      check:function(v){ return v===which; },
      choices:fill([right],cand),
      explain:which==='y'? 'When x is 0, y = '+b+'. <span class="c-ans">'+S.yi(b)+'</span>.' : 'When y is 0, x = '+a+'. <span class="c-ans">'+S.xi(a)+'</span>.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeSys(PFX){
  /* ================= QUESTION GENERATOR: systems of equations (2026-11-30, Kody's picks) =================
     Quick, one-look skills: read where two lines cross, and say how many solutions a system has (one, none or infinitely many),
     from a graph or from two equations in y = mx + b. Every line passes through grid points, so a crossing lands on a grid corner.
     Wrong choices: x and y swapped, a sign slip, a point on only one line; parallel vs same line vs crossing. */
  var MINUS='−';
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
  function R(n,d){ if(d<0){ n=-n; d=-d; } var g=gcd(n,d)||1; return {n:n/g,d:d/g}; }
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function fmtR(r){ return r.d===1? num(r.n) : (r.n<0?MINUS:'')+frac(Math.abs(r.n),r.d); }
  function coef(r,v){ if(r.d===1&&r.n===1) return v; if(r.d===1&&r.n===-1) return MINUS+v; return fmtR(r)+v; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function pt(x,y){ return '('+num(x)+', '+num(y)+')'; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function P(x,y,why){ var h=pt(x,y); return {html:h,val:{x:x,y:y},why:why||'',key:h}; }
  function T(h,val,why){ return {html:h,val:val,why:why||'',key:h}; }
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';
  /* slopes whose lines hit grid points: whole numbers and halves/thirds */
  var SLOPES=[1,-1,2,-2,3,-3].map(function(n){ return R(n,1); }).concat([[1,2],[-1,2],[1,3],[-1,3],[3,2],[-3,2],[2,3],[-2,3]].map(function(a){ return R(a[0],a[1]); }));
  function rEq(a,b){ return a.n*b.d===b.n*a.d; }
  function yAt(L,x){ return L.m.n*(x-L.px)/L.m.d+L.py; }               /* line = slope m through (px, py) */
  function bOf(L){ return yAt(L,0); }
  function onL(L,x,y){ return (y-L.py)*L.m.d===L.m.n*(x-L.px); }       /* exact, no decimals */
  function siStr(m,b){ return 'y = '+coef(m,'x')+sgn(b); }
  function siRev(m,b){ var a=R(Math.abs(m.n),m.d); return 'y = '+num(b)+(m.n>0?' + ':' '+MINUS+' ')+coef(a,'x'); }   // y = 4 − 3x
  function fill(out,cand){ var seen={}; out.forEach(function(c){ seen[c.key]=1; });
    shuffle(cand).forEach(function(c){ if(c&&out.length<4&&!seen[c.key]){ seen[c.key]=1; out.push(c); } }); return out; }
  var RED='#E0262B', BLUE='#1C64D9';
  /* graph: window −6..6 on a WHITE card (Kody, 2026-11-30: dark graphs looked off on bright game cards). Line 1 red, line 2 blue; a second copy of the same line is drawn dashed on top */
  function graphSVG(L1,L2,same){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='<rect x="0" y="0" width="'+S+'" height="'+S+'" rx="14" fill="#FFFFFF"/>';
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#A9B3C3" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#A9B3C3" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#3B4252" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#3B4252" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#3B4252" stroke="#FFFFFF" stroke-width="5" paint-order="stroke"'+FONT+'>'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#3B4252" stroke="#FFFFFF" stroke-width="5" paint-order="stroke"'+FONT+'>'+num(n)+'</text>'; });
    function ln(L,col,w,dash){ return '<line x1="'+X(-7)+'" y1="'+Y(yAt(L,-7))+'" x2="'+X(7)+'" y2="'+Y(yAt(L,7))+'" stroke="'+col+'" stroke-width="'+w+'" stroke-linecap="round"'+(dash?' stroke-dasharray="14 12"':'')+'/>'; }
    h+=same? ln(L1,RED,10)+ln(L2,BLUE,5,true) : ln(L1,RED,6)+ln(L2,BLUE,6);
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" data-light="1" role="img" aria-label="'+(same?'Graph of one red line with a blue dashed line on top of it':'Graph of two lines, one red and one blue')+'">'+h+'</svg>'; }
  /* a line that stays readable in the window: it must cross at least 6 units of x inside −6..6 */
  function inView(L){ var n=0; for(var x=-6;x<=6;x++){ var y=yAt(L,x); if(y>=-6&&y<=6) n++; } return n>=6; }
  /* lines that look clearly different (at least ~25° apart) */
  function apart(a,b){ return Math.abs(Math.atan(a.n/a.d)-Math.atan(b.n/b.d))>0.44; }

  var ONE='One solution', NONE='No solution', INF='Infinitely many solutions', TWO='Two solutions';
  var HOW={ one:'The lines cross at one point, so there is <span class="c-ans">one solution</span>.',
    none:'The lines are parallel (same slope, different y-intercepts). They never meet, so there is <span class="c-ans">no solution</span>.',
    inf:'Both equations make the same line. Every point on it works, so there are <span class="c-ans">infinitely many solutions</span>.' };
  function countChoices(kind,why){ var all={one:T(ONE,'one',why.one),none:T(NONE,'none',why.none),inf:T(INF,'inf',why.inf)};
    var right=all[kind]; right.why=''; var out=[right]; ['one','none','inf'].forEach(function(k){ if(k!==kind) out.push(all[k]); });
    out.push(T(TWO,'two','Two straight lines can cross at most once.')); return out; }
  /* pick a system: kind one / none / inf. Lines are {m, px, py}; b is the y-intercept (a whole number for the equation questions) */
  function system(kind,wholeB){ for(var t=0;t<200;t++){
      var m1=pick(SLOPES), x0=ri(-4,4), y0=ri(-4,4), L1={m:m1,px:x0,py:y0}, L2;
      if(kind==='one'){ var m2=pick(SLOPES); if(!apart(m1,m2)) continue; L2={m:m2,px:x0,py:y0}; }
      else if(kind==='none'){ var d=pick([-4,-3,-2,2,3,4]); L2={m:m1,px:x0,py:y0+d}; }
      else { var k=pick([-2,-1,1,2])*m1.d; L2={m:m1,px:x0+k,py:y0+k*m1.n/m1.d}; }
      if(!inView(L1)||!inView(L2)) continue;
      if(wholeB&&(bOf(L1)!==Math.round(bOf(L1))||bOf(L2)!==Math.round(bOf(L2))||Math.abs(bOf(L1))>9||Math.abs(bOf(L2))>9)) continue;
      return [L1,L2]; } return null; }
  function kindOf(L1,L2){ if(!rEq(L1.m,L2.m)) return 'one'; return onL(L1,L2.px,L2.py)? 'inf' : 'none'; }   /* the check: slopes and a shared point */

  var GEN={
  sysPoint:function(){ var s=system('one',false); if(!s) return null; var L1=s[0], L2=s[1], x=L1.px, y=L1.py;
    if(x===0&&y===0) return null;
    var b1=bOf(L1), b2=bOf(L2), cand=[];
    if(x!==y) cand.push(P(y,x,'Order matters: x comes first, then y. Go across to x, then up or down to y.'));
    if(x!==0) cand.push(P(-x,y,'Check the sign of x: left of the y-axis is negative, right is positive.'));
    if(y!==0) cand.push(P(x,-y,'Check the sign of y: below the x-axis is negative, above is positive.'));
    [[L1,b1],[L2,b2]].forEach(function(a){ if(a[1]===Math.round(a[1])&&Math.abs(a[1])<=6&&!(x===0&&y===a[1])) cand.push(P(0,a[1],'That’s where one line crosses the y-axis. The solution is where the two lines cross each other.')); });
    return { topic:'Point of intersection', prompt:'What is the solution to the system? Find where the lines cross.', visual:graphSVG(L1,L2,false), data:{x:x,y:y},
      check:function(v){ return !!v&&v.x!==undefined&&onL(L1,v.x,v.y)&&onL(L2,v.x,v.y); },
      choices:fill([P(x,y)],cand),
      explain:'The red and blue lines cross at <span class="c-ans">'+pt(x,y)+'</span>. That point is on both lines, so it is the solution.' }; },
  sysGraph:function(){ var kind=pick(['one','one','none','inf']), s=system(kind,false); if(!s) return null; var L1=s[0], L2=s[1];
    var why={ one:'The lines cross, so they share exactly one point.',
      none:'No solution means the lines never meet. These lines cross.',
      inf:'Infinitely many means both are the same line. These are different lines.' };
    if(kind==='none'){ why.one='These lines never cross. They are parallel: same steepness, never touching.'; why.inf='They are two different lines that never touch, not the same line.'; }
    if(kind==='inf'){ why.one='The lines don’t cross at just one point: they sit right on top of each other.'; why.none='The lines do meet. They are the same line, so they touch everywhere.'; }
    return { topic:'Solutions from a graph', prompt:'The red line and the blue line make a system. How many solutions does it have?',   /* the same words for every kind, so the prompt gives nothing away */
      visual:graphSVG(L1,L2,kind==='inf'), data:{kind:kind},
      check:function(v){ return v===kindOf(L1,L2); },
      choices:countChoices(kind,why), explain:HOW[kind] }; },
  sysEq:function(){ var kind=pick(['one','none','inf']), s=system(kind,true); if(!s) return null; var L1=s[0], L2=s[1], b1=bOf(L1), b2=bOf(L2);
    if(kind==='one'&&Math.random()<0.4){ b2=b1; L2={m:L2.m,px:0,py:b1}; }   /* same y-intercept, different slopes: still one solution */
    /* the same line twice is often written the other way round (y = 3 + 2x); other systems get that order sometimes too, so the order alone gives nothing away */
    var e1=siStr(L1.m,b1), e2=Math.random()<(kind==='inf'?0.5:0.3)&&b2!==0? siRev(L2.m,b2) : siStr(L2.m,b2);
    var why={ one:'Different slopes mean the lines cross once.',
      none:'No solution needs the same slope. These slopes are different.',
      inf:'Infinitely many needs the same slope and the same y-intercept.' };
    if(kind==='one'&&b1===b2){ why.inf='Same y-intercept, but the slopes are different, so they are different lines. They cross once, at (0, '+num(b1)+').'; why.none='The slopes are different, so the lines cross once.'; }
    if(kind==='none'){ why.one='Same slope means the lines are parallel, so they can’t cross once.'; why.inf='Same slope, but the y-intercepts are different, so they are different lines.'; }
    if(kind==='inf'){ why.one='Same slope and same y-intercept: it’s the same line twice.'; why.none='Same slope, but the y-intercept is the same too, so they are the same line, not parallel.'; }
    var how={ one:'The slopes are different, so the lines cross once: <span class="c-ans">one solution</span>.',
      none:'Same slope, different y-intercepts: parallel lines never meet, so there is <span class="c-ans">no solution</span>.',
      inf:'Same slope and same y-intercept: it’s the same line, so there are <span class="c-ans">infinitely many solutions</span>.' };
    return { topic:'Solutions from equations', prompt:'How many solutions? '+eq(e1)+' and '+eq(e2), data:{kind:kind},
      check:function(v){ return v===kindOf(L1,L2); },
      choices:countChoices(kind,why), explain:how[kind] }; }
  };  /* ===== added 2026-12-02 for Saturday School: standard form first ("Slide & Slice" to y = mx + b), and writing the system from a story =====
     A line in standard form is {A, B, C} for Ax + By = C, all whole numbers. Wrong choices: the x-coefficient used as the slope without
     moving it, a sign slip on b, forgetting to divide by B; parallel vs same line when the x-coefficients look alike. */
  function stdStr(A,B,C){ var h=(A===1?'':A===-1?MINUS:num(A))+'x'; h+=B>0? ' + '+(B===1?'':B)+'y' : ' '+MINUS+' '+(B===-1?'':-B)+'y'; return h+' = '+num(C); }
  function siW(m,b){ return m===0? 'y = '+num(b) : 'y = '+(m===1?'':m===-1?MINUS:num(m))+'x'+sgn(b); }   /* 2026-12-16: a swapped wrong choice read "y = 0x + 20" */
  function stdLine(m,b,Bk){ var A=-m*Bk, C=b*Bk; if(A<0){ A=-A; Bk=-Bk; C=-C; } return {A:A,B:Bk,C:C}; }   /* x-term written first and positive */
  function kindStd(p,q){ var det=p.A*q.B-q.A*p.B; if(det!==0) return 'one'; return (p.A*q.C===q.A*p.C&&p.B*q.C===q.B*p.C)? 'inf' : 'none'; }
  function sysPair(e1,e2){ return eq(e1)+'<br>'+eq(e2); }
  GEN.sysStd=function(){ var m1=nz(-3,3), b1=nz(-6,6), B1=pick([1,1,2]), L=stdLine(m1,b1,B1);
    if(Math.random()<0.5){
      /* rewrite: which system in y = mx + b is it? the second equation is already in y = form */
      var m2=nz(-3,3), b2=ri(-6,6); if(m2===m1&&b2===b1) return null;
      var e2=siW(m2,b2), right=siW(m1,b1), slipM=L.A/L.B, cand=[];
      if(slipM===Math.round(slipM)&&slipM!==m1) cand.push(T(sysPair(siW(slipM,b1),e2),{m:slipM,b:b1},'Slide the x-term to the other side first. Its sign flips: the slope is '+num(m1)+', not '+num(slipM)+'.'));
      cand.push(T(sysPair(siW(m1,-b1),e2),{m:m1,b:-b1},L.B>0? 'Only the x-term slides across. The number on the right keeps its sign after you slice.' : 'You slice by '+num(L.B)+'. Dividing by a negative changes the sign of every term, the number on the right too.'));   /* 2026-12-05: with −y the number does change sign, so the old hint argued for this wrong choice */
      if(Math.abs(L.B)!==1) cand.push(T(sysPair(siW(m1*L.B,b1*L.B),e2),{m:m1*L.B,b:b1*L.B},'Slice: divide every term by '+num(L.B)+', not just the y-term.'));
      else cand.push(T(sysPair(siW(-m1,-b1),e2),{m:-m1,b:-b1},'Check the signs: slide −'+(L.A===1?'':L.A)+'x across, then divide by '+num(L.B)+'.'));
      cand.push(T(sysPair(siW(slipM===Math.round(slipM)?slipM:-m1,-b1),e2),{m:slipM===Math.round(slipM)?slipM:-m1,b:-b1},'Both signs flipped. Slide the x-term across, then slice by the y-coefficient.'));
      return { topic:'Standard form first', prompt:'Rewrite in y = mx + b. Which system do you get? '+eq(stdStr(L.A,L.B,L.C))+' and '+eq(e2), data:{m:m1,b:b1},
        check:function(v){ return !!v&&v.m!==undefined&&v.m*L.B===-L.A&&v.b*L.B===L.C; },
        choices:fill([T(sysPair(right,e2),{m:m1,b:b1})],cand),
        explain:L.B===1?'Slide: <span class="c-ans">'+right+'</span>. It is already solved for y, so there is nothing to slice.':'Slide: '+eq((L.B===-1?MINUS:num(L.B))+'y = '+(L.A===-1?'':L.A===1?MINUS:num(-L.A))+'x'+sgn(L.C))+'. Slice by '+num(L.B)+': <span class="c-ans">'+right+'</span>.' }; }   /* 2026-12-13: no "slice by 1" step (ChatGPT playtest) */
    /* how many solutions, with standard form in the mix */
    var kind=pick(['one','one','none','inf']), Q, e2b, mQ=m1, bQ=b1;
    if(kind==='one'){ mQ= Math.random()<0.5&&L.A/L.B!==m1&&L.A%L.B===0? L.A/L.B : nz(-3,3); if(mQ===m1) return null; bQ=ri(-6,6); e2b=siW(mQ,bQ); Q=stdLine(mQ,bQ,1); }
    else if(kind==='none'){ bQ=b1+pick([-3,-2,2,3]); if(Math.random()<0.5){ e2b=siW(m1,bQ); Q=stdLine(m1,bQ,1); } else { Q=stdLine(m1,bQ,pick([1,2])); e2b=stdStr(Q.A,Q.B,Q.C); } }
    else { var k=pick([2,3]); Q={A:L.A*k,B:L.B*k,C:L.C*k}; e2b=Math.random()<0.5? stdStr(Q.A,Q.B,Q.C) : siW(m1,b1); if(e2b===siW(m1,b1)) Q=stdLine(m1,b1,1); }
    var trueKind=kindStd(L,Q); if(trueKind!==kind) return null;
    var why={ one:'Rewrite both in y = mx + b. The slopes are different, so the lines cross once.',
      none:'Rewrite both in y = mx + b. No solution needs the same slope with a different b.',
      inf:'Rewrite both in y = mx + b. Infinitely many needs the same slope and the same b.' };
    if(kind==='none'){ why.one='Rewrite both: the slopes are the same, so the lines are parallel.'; why.inf='Same slope, but rewrite them: the b’s are different, so they are different lines.'; }
    if(kind==='inf'){ why.one='Rewrite both: same slope and same b. It’s one line written two ways.'; why.none='Rewrite both: the b’s match too, so it’s the same line, not parallel.'; }
    if(kind==='one'){ why.none='The x-coefficient isn’t the slope until you solve for y. Rewrite: the slopes are '+num(m1)+' and '+num(mQ)+'.'; }
    return { topic:'Standard form first', prompt:'How many solutions? '+eq(stdStr(L.A,L.B,L.C))+' and '+eq(e2b), data:{kind:kind},
      check:function(v){ return v===kindStd(L,Q); },
      choices:countChoices(kind,why),
      explain:'In y = mx + b: '+eq(siW(m1,b1))+' and '+eq(siW(-Q.A/Q.B,Q.C/Q.B))+'. '+HOW[kind] }; };

  /* writing the system from a story (never the theater item on the entry check) */
  var MIX=[
    {say:function(n,t,p,q){ return 'The school sold '+n+' tickets for $'+t+'. Adult tickets cost $'+p+' and student tickets cost $'+q+'.'; }, v:['a','s'], name:['adult tickets','student tickets'], money:true, P:[[8,4],[10,5],[12,6],[9,5]]},
    {say:function(n,t,p,q){ return 'A snack stand sold '+n+' hot dogs and nachos for $'+t+'. Hot dogs cost $'+p+' and nachos cost $'+q+'.'; }, v:['h','n'], name:['hot dogs','nachos'], money:true, P:[[3,2],[4,3],[5,2],[4,2]]},
    {say:function(n,t,p,q){ return 'A team made '+n+' baskets for '+t+' points. Some were 2-pointers and some were 3-pointers.'; }, v:['x','y'], name:['2-pointers','3-pointers'], money:false, P:[[2,3]]},
    {say:function(n,t,p,q){ return 'The club bought '+n+' shirts and hats for $'+t+'. Shirts cost $'+p+' and hats cost $'+q+'.'; }, v:['s','h'], name:['shirts','hats'], money:true, P:[[15,10],[12,8],[14,6]]}];
  var PLAN=[
    {who:['Gym A','Gym B'], per:'class', v:'x = classes', make:function(){ return [[pick([3,4,5]),pick([10,15,20])],[pick([1,2]),pick([30,35,40])]]; }},
    {who:['Bowl-O','Lane 9'], per:'game', v:'x = games', make:function(){ return [[pick([4,5,6]),pick([2,3])],[pick([2,3]),pick([8,10,12])]]; }},
    {who:['Pro Plan','Fun Plan'], per:'month', v:'x = months', make:function(){ return [[pick([10,15]),pick([20,25,30])],[pick([20,25]),pick([0,5])]]; }}];
  function lin(c1,x,c2,y,t){ return (c1===1?'':c1)+x+' + '+(c2===1?'':c2)+y+' = '+t; }
  GEN.sysWrite=function(){
    if(Math.random()<0.65){ var S=pick(MIX), pq=pick(S.P), p=pq[0], q=pq[1], A=ri(4,18), Bn=ri(4,18); if(A===Bn) return null;
      var n=A+Bn, t=p*A+q*Bn; if(t>=1000||(n===150&&t===1110)) return null;
      var x=S.v[0], y=S.v[1], cnt=x+' + '+y+' = '+n, mon=lin(p,x,q,y,t);
      var right=T(sysPair(cnt,mon),{c:[1,1,n],m:[p,q,t]});
      var cand=[T(sysPair(cnt,lin(q,x,p,y,t)),{c:[1,1,n],m:[q,p,t]},'Match each '+(S.money?'price':'point value')+' to its letter: '+x+' is '+S.name[0]+', so it gets '+(S.money?'$':'')+p+'.'),
        T(sysPair(x+' + '+y+' = '+t,lin(p,x,q,y,n)),{c:[1,1,t],m:[p,q,n]},'The totals are mixed up. '+x+' + '+y+' counts '+(S.money?'items':'baskets')+': '+n+'. The '+(S.money?'money adds':'points add')+' up to '+t+'.'),
        T(sysPair(cnt,lin(p,x,q,y,n)),{c:[1,1,n],m:[p,q,n]},'Both equations can’t equal '+n+'. The '+(S.money?'money':'points')+' equation equals '+t+'.'),
        T(sysPair(x+' + '+y+' = '+t,lin(p,x,q,y,t)),{c:[1,1,t],m:[p,q,t]},x+' + '+y+' counts how many: '+n+', not '+t+'.')];
      return { topic:'Write the system', prompt:S.say(n,t,p,q)+' Let '+x+' = '+S.name[0]+' and '+y+' = '+S.name[1]+'. Which system fits?', data:{n:n,t:t},
        check:function(v){ return !!v&&!!v.c&&v.c[2]===A+Bn&&v.m[0]===p&&v.m[1]===q&&v.m[2]===p*A+q*Bn; },
        choices:fill([right],cand),
        explain:'One equation counts how many: '+eq(cnt)+'. The other adds up the '+(S.money?'money':'points')+': <span class="c-ans">'+eq(mon)+'</span>.' }; }   /* 2026-12-13: the question asks for the system, so no "Answer: 9 shirts, 16 hats" */
    var Pn=pick(PLAN), r=Pn.make(), r1=r[0][0], f1=r[0][1], r2=r[1][0], f2=r[1][1]; if(r1===r2||f1===f2||r1===f1||r2===f2) return null;
    var good=T(sysPair(siW(r1,f1),siW(r2,f2)),{a:[r1,f1],b:[r2,f2]});
    var cand2=[T(sysPair(siW(f1,r1),siW(f2,r2)),{a:[f1,r1],b:[f2,r2]},'The cost per '+Pn.per+' multiplies x. The one-time fee is b.'),
      T(sysPair(siW(r1,f2),siW(r2,f1)),{a:[r1,f2],b:[r2,f1]},'Keep each place’s fee with its own price per '+Pn.per+'.'),
      T(sysPair(siW(r1,f1),siW(r1,f2)),{a:[r1,f1],b:[r1,f2]},Pn.who[1]+' costs $'+r2+' per '+Pn.per+', not $'+r1+'.')];
    var fee=function(f){ return f? '$'+f+' to join' : 'nothing to join'; };
    return { topic:'Write the system', prompt:Pn.who[0]+': '+fee(f1)+', then $'+r1+' per '+Pn.per+'. '+Pn.who[1]+': '+fee(f2)+', then $'+r2+' per '+Pn.per+'. Let '+Pn.v+', y = total cost. Which system fits?', data:{},
      check:function(v){ return !!v&&!!v.a&&v.a[0]===r1&&v.a[1]===f1&&v.b[0]===r2&&v.b[1]===f2; },
      choices:fill([good],cand2),
      explain:'Price per '+Pn.per+' is the slope, the fee is b: <span class="c-ans">'+eq(siW(r1,f1))+' and '+eq(siW(r2,f2))+'</span>.' }; };

  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeXform(PFX){
  /* ================= QUESTION GENERATOR: transformations (Grade 8, 2026-12-04, Kody) =================
     Easy skills practice on the coordinate plane: where a point lands after a translation, a reflection across an axis, a rotation of
     90° or 180° about the origin, or a dilation centered at the origin; and the algebraic rule (x, y) → (…) for a transformation, from
     words, from the rule itself, or from a picture of a shape and its image. Wrong choices are the usual slips: the wrong direction,
     x and y mixed up, the other axis, the other turn, adding the scale factor instead of multiplying.
     Every answer is checked against the transformation itself (sin/cos for turns), not against the rule text. */
  var MINUS='−';
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function kH(k){ return k===0.5? frac(1,2) : k===0.25? frac(1,4) : ''+k; }          /* scale factors: 2, 3, 4, ½, ¼ */
  function pt(x,y){ return '('+num(x)+', '+num(y)+')'; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function P(x,y,why){ var h=pt(x,y); return {html:h,val:{x:x,y:y},why:why||'',key:h}; }
  function T(h,val,why){ return {html:h,val:val,why:why||'',key:h}; }
  function fill(out,cand){ var seen={}; out.forEach(function(c){ seen[c.key]=1; });
    shuffle(cand).forEach(function(c){ if(c&&out.length<4&&!seen[c.key]){ seen[c.key]=1; out.push(c); } }); return out; }
  function units(n){ return n===1? '1 unit' : n+' units'; }
  function moveW(a,b){ var w=[]; if(a) w.push(units(Math.abs(a))+(a>0?' right':' left')); if(b) w.push(units(Math.abs(b))+(b>0?' up':' down')); return w.join(' and '); }
  function moveS(a,b){ var w=[]; if(a) w.push(Math.abs(a)+(a>0?' right':' left')); if(b) w.push(Math.abs(b)+(b>0?' up':' down')); return w.join(', '); }

  /* A rule is (x, y) → (p·x + q·y + e, r·x + s·y + f). */
  function Rl(p,q,r,s,e,f){ return {p:p,q:q,r:r,s:s,e:e||0,f:f||0}; }
  function ap(R,x,y){ return [R.p*x+R.q*y+R.e, R.r*x+R.s*y+R.f]; }
  function sameR(a,b){ return a.p===b.p&&a.q===b.q&&a.r===b.r&&a.s===b.s&&a.e===b.e&&a.f===b.f; }
  function part(c,v,first){ if(!c) return ''; var neg=c<0, a=Math.abs(c), t=(a===1?'':kH(a))+v;
    return first? (neg?MINUS:'')+t : (neg?' '+MINUS+' ':' + ')+t; }
  function comp(cx,cy,k){ var s=part(cx,'x',true); s+=part(cy,'y',!s); if(k) s+=s? (k<0?' '+MINUS+' ':' + ')+Math.abs(k) : num(k); return s||'0'; }
  function rs(R){ return '('+comp(R.p,R.q,R.e)+', '+comp(R.r,R.s,R.f)+')'; }
  var ARROW='(x, y) → ';
  var RULE={ rx:Rl(1,0,0,-1), ry:Rl(-1,0,0,1), cw:Rl(0,1,-1,0), ccw:Rl(0,-1,1,0), r180:Rl(-1,0,0,-1), swap:Rl(0,1,1,0) };
  function TR(a,b){ return Rl(1,0,0,1,a,b); }
  function DIL(k){ return Rl(k,0,0,k); }

  /* The transformation itself, worked out geometrically (the check uses these, never the rule table above) */
  function turn(deg,x,y){ var t=deg*Math.PI/180, c=Math.round(Math.cos(t)), s=Math.round(Math.sin(t)); return [x*c-y*s, x*s+y*c]; }   /* counterclockwise */
  var DO={ tr:function(o,x,y){ return [x+o.a,y+o.b]; },
    rx:function(o,x,y){ return [x,-y]; },                                            /* mirror over the x-axis: same distance on the other side */
    ry:function(o,x,y){ return [-x,y]; },
    cw:function(o,x,y){ return turn(-90,x,y); }, ccw:function(o,x,y){ return turn(90,x,y); }, r180:function(o,x,y){ return turn(180,x,y); },
    dil:function(o,x,y){ return [o.k*x,o.k*y]; } };
  function act(o,x,y){ return DO[o.t](o,x,y); }
  /* a rule matches a transformation when it sends three points that aren't on one line to the same places */
  function ruleIs(R,o){ return [[0,0],[1,0],[0,1],[3,-2]].every(function(p){ var a=ap(R,p[0],p[1]), b=act(o,p[0],p[1]); return a[0]===b[0]&&a[1]===b[1]; }); }

  var NAME={ rx:'a reflection across the x-axis', ry:'a reflection across the y-axis', cw:'a rotation of 90° clockwise about the origin',
    ccw:'a rotation of 90° counterclockwise about the origin', r180:'a rotation of 180° about the origin' };
  var HOWR={ rx:'Across the x-axis, x stays the same and y changes sign: (x, y) → (x, '+MINUS+'y).',
    ry:'Across the y-axis, y stays the same and x changes sign: (x, y) → ('+MINUS+'x, y).',
    cw:'A 90° clockwise turn swaps x and y, then makes the new y the opposite: (x, y) → (y, '+MINUS+'x).',
    ccw:'A 90° counterclockwise turn swaps x and y, then makes the new x the opposite: (x, y) → ('+MINUS+'y, x).',
    r180:'A 180° turn keeps the order and changes both signs: (x, y) → ('+MINUS+'x, '+MINUS+'y).' };
  /* why a student might pick the rule for kind k when the question is about something else */
  var WHYR={ rx:'That flips across the x-axis (y changes sign).', ry:'That flips across the y-axis (x changes sign).',
    cw:'That is a 90° clockwise turn.', ccw:'That is a 90° counterclockwise turn.',
    r180:'Changing both signs is a 180° turn.', swap:'Swapping x and y alone isn’t one of these moves. A 90° turn also changes one sign.' };
  function letter(){ return pick(['A','B','C','D','J','K','M','P','R','T']); }
  /* a point with no zero and |x| ≠ |y|, so every slip gives a different answer */
  function point(lo,hi){ var x,y; do{ x=nz(lo,hi); y=nz(lo,hi); }while(Math.abs(x)===Math.abs(y)); return [x,y]; }

  /* ---------- picture: a triangle (blue) and its image (red) on a −6..6 grid, drawn on a white card ---------- */
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';
  function picSVG(A,B){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='<rect x="0" y="0" width="'+S+'" height="'+S+'" rx="14" fill="#FFFFFF"/>';
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#D3D9E3" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#D3D9E3" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#3B4252" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#3B4252" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#3B4252" stroke="#FFFFFF" stroke-width="5" paint-order="stroke"'+FONT+'>'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#3B4252" stroke="#FFFFFF" stroke-width="5" paint-order="stroke"'+FONT+'>'+num(n)+'</text>'; });
    function tri(T,fill,col){ return '<polygon points="'+T.map(function(p){ return X(p[0])+','+Y(p[1]); }).join(' ')+'" fill="'+fill+'" stroke="'+col+'" stroke-width="5" stroke-linejoin="round"/>'+
      T.map(function(p){ return '<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="6" fill="'+col+'"/>'; }).join(''); }
    h+=tri(A,'rgba(28,100,217,0.22)','#1C64D9')+tri(B,'rgba(224,38,43,0.22)','#E0262B');
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" data-light="1" role="img" aria-label="Graph of a blue triangle and a red triangle, its image">'+h+'</svg>'; }
  function setKey(T){ return T.map(function(p){ return p[0]+','+p[1]; }).sort().join(' '); }
  /* a lopsided triangle: no two sides the same length, so no flip or turn of it lands on itself; chunky (no slivers) so its shape reads */
  function triangle(lo,hi){ for(var t=0;t<100;t++){ var T=[[ri(lo,hi),ri(lo,hi)],[ri(lo,hi),ri(lo,hi)],[ri(lo,hi),ri(lo,hi)]];
      var d=[0,1,2].map(function(i){ var a=T[i], b=T[(i+1)%3]; return (a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1]); });
      var area=Math.abs((T[1][0]-T[0][0])*(T[2][1]-T[0][1])-(T[2][0]-T[0][0])*(T[1][1]-T[0][1]));
      var lo2=Math.min.apply(null,d), hi2=Math.max.apply(null,d);
      if(area>=6&&area<=16&&lo2>=5&&hi2<=29&&area/Math.sqrt(hi2)>=1.6&&d[0]!==d[1]&&d[1]!==d[2]&&d[0]!==d[2]) return T; } return null; }

  /* translation wrong choices: each direction slip, and x/y mixed up */
  function trCands(a,b,mk){ return [mk(-a,b,'Right and left change x: right adds, left subtracts.'), mk(a,-b,'Up and down change y: up adds, down subtracts.'),
    mk(b,a,'Right/left moves change x, and up/down moves change y.'), mk(-a,-b,'Both moves went the wrong way.')]; }

  var GEN={
  xfTrans:function(){ var p=point(-6,6), x=p[0], y=p[1], a=nz(-6,6), b=nz(-6,6); if(Math.abs(a)===Math.abs(b)) return null;
    if(Math.abs(x+a)>9||Math.abs(y+b)>9) return null;
    var L=letter(), o={t:'tr',a:a,b:b}, useRule=Math.random()<0.3;
    var prompt= useRule? 'Use the rule '+eq(ARROW+rs(TR(a,b)))+' on '+L+pt(x,y)+'. Where is '+L+'′?'
      : L+pt(x,y)+' is translated '+moveW(a,b)+'. Where is '+L+'′?';
    return { topic:'Translations', prompt:prompt, data:{x:x,y:y,a:a,b:b},
      check:function(v){ var r=act(o,x,y); return !!v&&v.x===r[0]&&v.y===r[1]; },
      choices:fill([P(x+a,y+b)],trCands(a,b,function(da,db,why){ return P(x+da,y+db,why); })),
      explain:moveW(a,b).replace(/^./,function(c){ return c.toUpperCase(); })+' means (x, y) → '+rs(TR(a,b))+': '+pt(x,y)+' → <span class="c-ans">'+pt(x+a,y+b)+'</span>.' }; },
  xfRefl:function(){ var p=point(-7,7), x=p[0], y=p[1], k=pick(['rx','ry']), L=letter(), o={t:k}, r=act(o,x,y);
    var other=k==='rx'? 'ry':'rx', ro=act({t:other},x,y);
    var cand=[P(ro[0],ro[1],k==='rx'? 'That reflects across the y-axis. Across the x-axis, x stays the same and y changes sign.' : 'That reflects across the x-axis. Across the y-axis, y stays the same and x changes sign.'),
      P(-x,-y,'A reflection changes only one sign. Changing both is a 180° turn.'),
      P(y,x,'Don’t swap x and y. A reflection across an axis keeps the order.'), P(x,y,'The point moves to the other side of the axis.')];
    return { topic:'Reflections', prompt:L+pt(x,y)+' is reflected across the '+(k==='rx'?'x':'y')+'-axis. Where is '+L+'′?', data:{x:x,y:y,k:k},
      check:function(v){ return !!v&&v.x===r[0]&&v.y===r[1]; },
      choices:fill([P(r[0],r[1])],cand), explain:HOWR[k]+' So '+pt(x,y)+' → <span class="c-ans">'+pt(r[0],r[1])+'</span>.' }; },
  xfRot:function(){ var p=point(-7,7), x=p[0], y=p[1], k=pick(['cw','ccw','r180']), L=letter(), o={t:k}, r=act(o,x,y);
    var cand=['cw','ccw','r180','swap','rx'].filter(function(j){ return j!==k; }).map(function(j){ var q=ap(RULE[j],x,y);
      var why= j==='swap'? WHYR.swap : j==='rx'? 'That is a flip across the x-axis, not a turn.' : WHYR[j]+(k==='r180'? ' A 180° turn keeps the order and changes both signs.' : '');
      return P(q[0],q[1],why); });
    var turnW= k==='r180'? 'rotated 180°' : 'rotated 90° '+(k==='cw'?'clockwise':'counterclockwise');
    return { topic:'Rotations', prompt:L+pt(x,y)+' is '+turnW+' about the origin. Where is '+L+'′?', data:{x:x,y:y,k:k},
      check:function(v){ return !!v&&v.x===r[0]&&v.y===r[1]; },
      choices:fill([P(r[0],r[1])],cand), explain:HOWR[k]+' So '+pt(x,y)+' → <span class="c-ans">'+pt(r[0],r[1])+'</span>.' }; },
  xfDil:function(){ var k=pick([2,2,3,3,4,0.5,0.5]), L=letter(), x, y;
    if(k<1){ x=2*nz(-5,5); y=2*nz(-5,5); } else { x=nz(-5,5); y=nz(-5,5); if(Math.abs(k*x)>15||Math.abs(k*y)>15) return null; }
    if(Math.abs(x)===Math.abs(y)) return null;
    var o={t:'dil',k:k}, r=act(o,x,y), cand=[P(k*x,y,'Multiply both x and y by the scale factor.'), P(x,k*y,'Multiply both x and y by the scale factor.')];
    if(k>1) cand.push(P(x+k,y+k,'A dilation multiplies by the scale factor. It doesn’t add.'));
    else cand.push(P(2*x,2*y,'A scale factor of ½ makes it smaller: multiply by ½ (that’s dividing by 2).'));
    if(k>1&&x%k===0&&y%k===0) cand.push(P(x/k,y/k,'A scale factor of '+k+' makes it bigger: multiply by '+k+', don’t divide.'));
    return { topic:'Dilations', prompt:L+pt(x,y)+' is dilated by a scale factor of '+kH(k)+', centered at the origin. Where is '+L+'′?', data:{x:x,y:y,k:k},
      check:function(v){ return !!v&&v.x===r[0]&&v.y===r[1]; },
      choices:fill([P(r[0],r[1])],cand), explain:'Multiply both coordinates by '+kH(k)+': '+pt(x,y)+' → <span class="c-ans">'+pt(r[0],r[1])+'</span>.' }; },

  /* words → rule */
  xfRule:function(){ var kind=pick(['tr','tr','rx','ry','cw','ccw','r180','dil']), o, right, cand, words, how;
    function C(R,why){ return T(rs(R),R,why); }
    if(kind==='tr'){ var a=nz(-7,7), b=nz(-7,7); if(Math.abs(a)===Math.abs(b)) return null; o={t:'tr',a:a,b:b}; right=TR(a,b);
      cand=trCands(a,b,function(da,db,why){ return C(TR(da,db),why); }); words='translates a shape '+moveW(a,b);
      how='Right/left changes x and up/down changes y, so the rule is '; }
    else if(kind==='dil'){ var k=pick([2,3,4,0.5]); o={t:'dil',k:k}; right=DIL(k);
      cand=[C(TR(k===0.5?2:k,k===0.5?2:k),'A dilation multiplies by the scale factor. It doesn’t add.'), C(Rl(k,0,0,1),'Multiply both x and y by the scale factor.'),
        C(DIL(k===0.5?2:k===4?0.25:0.5),k===0.5?'A scale factor of ½ shrinks: multiply by ½.':'A scale factor of '+k+' grows: multiply by '+k+'.')];
      words='dilates a shape by a scale factor of '+kH(k)+', centered at the origin'; how='Multiply both x and y by '+kH(k)+': '; }
    else { o={t:kind}; right=RULE[kind]; cand=['rx','ry','cw','ccw','r180','swap'].filter(function(j){ return j!==kind; }).map(function(j){ return C(RULE[j],WHYR[j]); });
      words='is '+NAME[kind]; how=HOWR[kind].replace(/:.*$/,'')+', so the rule is '; }
    return { topic:'Transformation rules', prompt:'Which rule '+(kind==='tr'||kind==='dil'? words : 'is '+NAME[kind].replace(/^a /,'for a '))+'? '+eq(ARROW+'?'), data:{kind:kind},
      check:function(v){ return !!v&&ruleIs(v,o); },
      choices:fill([C(right)],cand), explain:how+'<span class="c-ans">'+ARROW+rs(right)+'</span>.' }; },
  /* rule → what it does */
  xfName:function(){ var kind=pick(['tr','rx','ry','cw','ccw','r180','dil']), o, R, rightW, cand=[];
    function N(h,obj,why){ return T(h,obj,why); }
    function cap(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
    var LONG={ rx:'Reflection across the x-axis', ry:'Reflection across the y-axis', cw:'Rotation 90° clockwise', ccw:'Rotation 90° counterclockwise', r180:'Rotation 180°' };
    if(kind==='tr'){ var a=nz(-6,6), b=nz(-6,6); if(Math.abs(a)===Math.abs(b)) return null; o={t:'tr',a:a,b:b}; R=TR(a,b);
      rightW=N('Translation '+moveS(a,b),o);
      cand=trCands(a,b,function(da,db,why){ return N('Translation '+moveS(da,db),{t:'tr',a:da,b:db},why); }); }
    else if(kind==='dil'){ var k=pick([2,3,4]); o={t:'dil',k:k}; R=DIL(k); rightW=N('Dilation, scale factor '+k,o);
      cand=[N('Translation '+moveS(k,k),{t:'tr',a:k,b:k},'A translation adds. Multiplying x and y by '+k+' is a dilation.'),
        N('Dilation, scale factor '+frac(1,k),{t:'dil',k:1/k},'Multiplying by '+k+' makes it bigger, so the scale factor is '+k+'.'),
        N('Rotation 180°',{t:'r180'},'A turn doesn’t change the size. Multiplying by '+k+' does.')]; }
    else { o={t:kind}; R=RULE[kind]; rightW=N(LONG[kind],o);
      cand=['rx','ry','cw','ccw','r180'].filter(function(j){ return j!==kind; }).map(function(j){ return N(LONG[j],{t:j},'That one is '+ARROW+rs(RULE[j])+'.'); }); }
    return { topic:'Transformation rules', prompt:'What does the rule '+eq(ARROW+rs(R))+' do?', data:{kind:kind},
      check:function(v){ return !!v&&ruleIs(R,v); },
      choices:fill([rightW],cand),
      explain:(kind==='tr'? 'Adding to x moves right, subtracting moves left; adding to y moves up, subtracting moves down. ' : kind==='dil'? 'Multiplying both x and y by the same number is a dilation. ' : HOWR[kind]+' ')+'It’s a <span class="c-ans">'+rightW.html.charAt(0).toLowerCase()+rightW.html.slice(1)+'</span>.' }; },
  /* picture → rule */
  xfPic:function(){ var kind=pick(['tr','tr','tr','tr','rx','rx','ry','ry','r180']), A=triangle(kind==='tr'?-5:-5,kind==='tr'?5:5), o, right, cand;
    function C(R,why){ return T(rs(R),R,why); }
    if(!A) return null;
    if(kind==='tr'){ var a=nz(-6,6), b=nz(-6,6); if(Math.abs(a)===Math.abs(b)) return null; o={t:'tr',a:a,b:b}; right=TR(a,b);
      cand=trCands(a,b,function(da,db,why){ return C(TR(da,db),why); }); }
    else { o={t:kind}; right=RULE[kind]; cand=['rx','ry','r180','swap'].filter(function(j){ return j!==kind; }).map(function(j){ return C(RULE[j],WHYR[j]); }); }
    var B=A.map(function(p){ return act(o,p[0],p[1]); });
    if(B.some(function(p){ return Math.abs(p[0])>6||Math.abs(p[1])>6; })) return null;
    /* the two triangles' boxes must not touch, or the picture is hard to read */
    function box(T,i){ var v=T.map(function(p){ return p[i]; }); return [Math.min.apply(null,v),Math.max.apply(null,v)]; }
    var ax=box(A,0), bx=box(B,0), ay=box(A,1), by=box(B,1);
    if(!(ax[1]<bx[0]||bx[1]<ax[0]||ay[1]<by[0]||by[1]<ay[0])) return null;
    var want=setKey(B);
    return { topic:'Transformation rules', prompt:'Which rule maps blue onto red?', visual:picSVG(A,B), data:{kind:kind},
      /* the check: the rule sends the blue corners exactly onto the red corners */
      check:function(v){ return !!v&&setKey(A.map(function(p){ return ap(v,p[0],p[1]); }))===want; },
      choices:fill([C(right)],cand),
      explain:(kind==='tr'? 'Each corner moves '+moveW(o.a,o.b)+', so the rule is ' : HOWR[kind].replace(/:.*$/,'')+', so the rule is ')+'<span class="c-ans">'+ARROW+rs(right)+'</span>.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeProp(PFX){
  /* ================= QUESTION GENERATOR: proportional or not (Grade 8, 2026-12-04, Kody) =================
     Proportional means y = kx: y ÷ x is the same every time and the line goes through (0, 0). Non-proportional is y = mx + b with b ≠ 0.
     From a table, a graph (one line, or pick the proportional line out of four), an equation, and a word problem.
     The yes/no questions also name k ("Yes: y = 3x"), so a right "yes" means the student found the constant too.
     Wrong choices: k flipped (x ÷ y), the step in y used as k, one row's ratio used for a table that isn't proportional,
     a start fee counted as the rate, adding instead of multiplying. Picture questions keep every choice at 12 characters or fewer. */
  var MINUS='−';
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
  function R(n,d){ if(d<0){ n=-n; d=-d; } var g=gcd(n,d)||1; return {n:n/g,d:d/g}; }
  function rEq(a,b){ return a.n*b.d===b.n*a.d; }
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function fmtR(r){ return r.d===1? num(r.n) : (r.n<0?MINUS:'')+frac(Math.abs(r.n),r.d); }
  function coef(r){ if(r.d===1&&r.n===1) return 'x'; if(r.d===1&&r.n===-1) return MINUS+'x'; return fmtR(r)+'x'; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function T(h,val,why){ return {html:h,val:val,why:why||'',key:h}; }
  function fill(out,cand){ var seen={}; out.forEach(function(c){ seen[c.key]=1; });
    shuffle(cand).forEach(function(c){ if(c&&out.length<4&&!seen[c.key]){ seen[c.key]=1; out.push(c); } }); return out; }
  /* the yes/no answers: "Yes: y = 3x" carries k; "No" is not proportional */
  function YES(k,why){ return T('Yes: y = '+coef(k),{prop:true,k:k},why); }
  function NO(why){ return T('No',{prop:false},why); }
  function okAns(v,prop,k){ return !!v&&v.prop===prop&&(!prop||rEq(v.k,k)); }
  function money(n){ return '$'+n; }
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';

  /* table on a white card */
  function tableSVG(rows){ var n=rows.length, h=380/(n+1), s='<rect x="0" y="0" width="380" height="380" rx="14" fill="#FFFFFF"/><rect x="0" y="0" width="380" height="'+h+'" rx="14" fill="#E9EDF3"/><rect x="0" y="'+(h/2)+'" width="380" height="'+(h/2)+'" fill="#E9EDF3"/>';
    s+='<text x="95" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#3B4252"'+FONT+'>x</text><text x="285" y="'+(h/2+12)+'" text-anchor="middle" font-size="34" fill="#3B4252"'+FONT+'>y</text>';
    rows.forEach(function(p,i){ var yy=(i+1)*h+h/2+11;
      s+='<text x="95" y="'+yy+'" text-anchor="middle" font-size="32" fill="#1C2130"'+FONT+'>'+num(p[0])+'</text><text x="285" y="'+yy+'" text-anchor="middle" font-size="32" fill="#1C2130"'+FONT+'>'+num(p[1])+'</text>'; });
    for(var i=1;i<=n;i++) s+='<line x1="0" y1="'+(i*h)+'" x2="380" y2="'+(i*h)+'" stroke="#B9C1CE" stroke-width="2"/>';
    s+='<line x1="190" y1="0" x2="190" y2="380" stroke="#B9C1CE" stroke-width="3"/>';
    return '<svg class="'+PFX+'-graph" width="380" height="380" viewBox="0 0 380 380" data-light="1" role="img" aria-label="Table of x and y values">'+s+'</svg>'; }
  /* grid −6..6 on a white card; lines {m (R), b, col, label} */
  var COLS=['#E0262B','#1C64D9','#0E9F8C','#C2187A'];
  function dist(L,p){ var k=L.m.n/L.m.d; return Math.abs(k*p[0]-p[1]+L.b)/Math.sqrt(k*k+1); }
  function place(lines){ var spots=[];
    lines.forEach(function(L){ var k=L.m.n/L.m.d, best=null, bs=-1;
      for(var x=-4.6;x<=4.61;x+=0.1){ var p=[x,k*x+L.b]; if(Math.abs(p[1])>4.6) continue;
        var sc=Math.min.apply(null,lines.filter(function(o){ return o!==L; }).map(function(o){ return dist(o,p); }).concat(spots.map(function(q){ return Math.hypot(q[0]-p[0],q[1]-p[1])/1.6; })).concat([9]));
        if(sc>bs){ bs=sc; best=p; } }
      spots.push(best); L.at=best; L.room=bs; }); }
  function gSVG(lines){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='<rect x="0" y="0" width="'+S+'" height="'+S+'" rx="14" fill="#FFFFFF"/>';
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#D3D9E3" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#D3D9E3" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#3B4252" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#3B4252" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#3B4252" stroke="#FFFFFF" stroke-width="5" paint-order="stroke"'+FONT+'>'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#3B4252" stroke="#FFFFFF" stroke-width="5" paint-order="stroke"'+FONT+'>'+num(n)+'</text>'; });
    lines.forEach(function(L){ var k=L.m.n/L.m.d;
      h+='<line x1="'+X(-7)+'" y1="'+Y(-7*k+L.b)+'" x2="'+X(7)+'" y2="'+Y(7*k+L.b)+'" stroke="'+L.col+'" stroke-width="6" stroke-linecap="round"/>'; });
    lines.forEach(function(L){ if(!L.label) return; var p=L.at;
      h+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="17" fill="#FFFFFF" stroke="'+L.col+'" stroke-width="4"/><text x="'+X(p[0])+'" y="'+(+Y(p[1])+8)+'" text-anchor="middle" font-size="22" fill="'+L.col+'"'+FONT+'>'+L.label+'</text>'; });
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" data-light="1" role="img" aria-label="'+(lines.length>1?'Graph of four lines labeled A to D':'Graph of a line')+'">'+h+'</svg>'; }
  function roomy(lines){ place(lines); return lines.every(function(L){ return L.at&&L.room>=0.8; }); }
  /* a line stays readable when it crosses at least 6 units of x inside the window */
  function inView(m,b){ var n=0; for(var x=-6;x<=6;x++){ var y=m.n*x/m.d+b; if(y>=-6&&y<=6) n++; } return n>=6; }
  var GK=[[1,1],[2,1],[3,1],[1,2],[3,2],[2,3],[1,3]].map(function(a){ return R(a[0],a[1]); });   /* graph slopes: positive, grid friendly */

  var GEN={
  prTable:function(){ var prop=Math.random()<0.5, x0=ri(1,3), dx=pick([1,1,2]), rows=[], k, m, b=0;
    if(prop){ k=pick([R(2,1),R(3,1),R(4,1),R(5,1),R(6,1),R(1,2),R(3,2),R(5,2)]); m=k; if(k.d===2){ x0=2*ri(1,2); dx=2; } }
    else { m=R(ri(2,5),1); b=pick([-1,1,2,3,4,5]); }
    var withZero=Math.random()<0.25; if(withZero) x0=0;
    for(var i=0;i<4;i++){ var x=x0+i*dx; rows.push([x, m.n*x/m.d+b]); }
    if(rows.some(function(r){ return r[1]<0||r[1]>60||r[1]!==Math.round(r[1]); })) return null;
    var cand=[];
    if(prop){ var step=R(m.n*dx,m.d);
      cand.push(NO('y ÷ x is '+fmtR(k)+' in every row, so it is proportional.'));
      if(!rEq(R(k.d,k.n),k)) cand.push(YES(R(k.d,k.n),'Divide y by x to find k, not x by y.'));
      if(!rEq(step,k)) cand.push(YES(step,'That’s how much y grows each row. k is y ÷ x.'));
      cand.push(YES(R(k.n+k.d,k.d),'Check: y ÷ x = '+fmtR(k)+' in every row.')); }
    else { var nz0=rows.filter(function(r){ return r[0]!==0; }), f=nz0[0], l=nz0[nz0.length-1];
      cand.push(YES(m,'y goes up by the same amount each row, but y ÷ x changes from row to row.'));
      /* one row's y ÷ x, when it is a friendly number (no 16/7) */
      [f,l].forEach(function(r){ var q=R(r[1],r[0]); if(q.d<=3) cand.push(YES(q,'That works for the row x = '+r[0]+' only. Check y ÷ x in every row.')); });
      cand.push(YES(R(m.n+1,1),'y ÷ x isn’t the same in every row, so there is no k.')); cand.push(YES(R(b>0?b:m.n+2,1),'y ÷ x isn’t the same in every row, so there is no k.')); }
    return { topic:'From a table', prompt:'Is this table proportional?', visual:tableSVG(rows), data:{rows:rows},
      /* the check: y ÷ x is the same in every row (and x = 0 gives y = 0) */
      check:function(v){ var ok=rows.every(function(r){ return r[0]===0? r[1]===0 : r[1]*rows[rows.length-1][0]===rows[rows.length-1][1]*r[0]; }), kk=R(rows[3][1],rows[3][0]);
        return okAns(v,ok,kk); },
      choices:fill([prop?YES(k):NO()],cand),
      explain: prop? 'Divide y by x in each row: it is always '+fmtR(k)+'. That makes it proportional: <span class="c-ans">y = '+coef(k)+'</span>.'
        : 'Divide y by x: the answers aren’t the same in every row'+(withZero?' (and x = 0 gives y = '+b+', not 0)':'')+', so it is <span class="c-ans">not proportional</span>.' }; },
  prLine:function(){ var prop=Math.random()<0.5, m=pick(GK), b=prop?0:nz(-3,3); if(!inView(m,b)) return null;
    var L={m:m,b:b,col:'#E0262B'}, cand=[];
    if(prop){ cand.push(NO('It’s a straight line through (0, 0), so it is proportional.'));
      if(!rEq(R(m.d,m.n),m)) cand.push(YES(R(m.d,m.n),'Rise over run: up '+m.n+' for every '+m.d+' right.'));
      cand.push(YES(R(-m.n,m.d),'The line goes up from left to right, so k is positive.'));
      cand.push(YES(R(m.n+m.d,m.d),'Rise over run: up '+m.n+' for every '+m.d+' right.')); }
    else { cand.push(YES(m,'Right steepness, but the line misses (0, 0). It crosses the y-axis at '+num(b)+'.'));
      if(b>0&&!rEq(R(b,1),m)) cand.push(YES(R(b,1),'That’s where the line crosses the y-axis. Proportional lines go through (0, 0).'));
      if(!rEq(R(m.d,m.n),m)) cand.push(YES(R(m.d,m.n),'A proportional line must go through (0, 0). This one doesn’t.'));
      cand.push(YES(R(m.n+m.d,m.d),'A proportional line must go through (0, 0). This one doesn’t.')); }
    return { topic:'From a graph', prompt:'Is this graph proportional?', visual:gSVG([L]), data:{m:m,b:b},
      check:function(v){ return okAns(v,b===0,m); },
      choices:fill([prop?YES(m):NO()],cand),
      explain: prop? 'It’s a straight line through (0, 0), going up '+m.n+' for every '+m.d+' right: <span class="c-ans">y = '+coef(m)+'</span>.'
        : 'The line doesn’t go through (0, 0). It crosses the y-axis at '+num(b)+', so it is <span class="c-ans">not proportional</span>.' }; },
  prPick:function(){ var m=pick(GK), set=[{m:m,b:0}], tries=0;
    /* the others miss (0, 0): one parallel to the answer, the rest with other slopes */
    set.push({m:m,b:nz(-3,3)});
    while(set.length<4&&tries++<50){ var mm=pick(GK), bb=nz(-3,3);
      if(set.some(function(s){ return rEq(s.m,mm)&&s.b===bb; })) continue; set.push({m:mm,b:bb}); }
    if(set.length<4||!set.every(function(s){ return inView(s.m,s.b); })) return null;
    var order=shuffle([0,1,2,3]), Lt='ABCD', lines=[], idx=[];
    order.forEach(function(k,pos){ lines.push({m:set[k].m,b:set[k].b,col:COLS[pos],label:Lt[pos]}); idx[k]=pos; });
    if(!roomy(lines)) return null;
    return { topic:'From a graph', prompt:'Which line is proportional?', visual:gSVG(lines), data:{m:m}, keepOrder:true,
      check:function(v){ return !!v&&lines[v.i].b===0; },           /* the line goes through (0, 0) */
      choices:[0,1,2,3].map(function(k){ var s=set[k]; return T('Line '+Lt[idx[k]],{i:idx[k]},k?'Line '+Lt[idx[k]]+' crosses the y-axis at '+num(s.b)+', not at (0, 0).':''); }),
      explain:'A proportional line is straight and goes through (0, 0). That’s <span class="c-ans">Line '+Lt[idx[0]]+'</span>.' }; },
  prEq:function(){ var not=Math.random()<0.3, kk=pick([R(2,1),R(3,1),R(4,1),R(5,1),R(6,1),R(7,1),R(8,1),R(9,1),R(1,2),R(1,3),R(3,4),R(2,5)]), b=nz(1,9);
    function E(m,bv,why,rev){ var h=rev? 'y = '+num(bv)+(m.n>0?' + ':' '+MINUS+' ')+coef(R(Math.abs(m.n),m.d)) : m.n===0? 'y = '+num(bv) : 'y = '+coef(m)+sgn(bv); return T(h,{m:m,b:bv},why); }
    var isP=function(v){ return v.b===0&&v.m.n!==0; };
    if(!not){ var cand=[E(kk,b,'Adding '+b+' moves the line off (0, 0). Proportional is just y = kx.'),
        E(kk,-b,'Subtracting '+b+' moves the line off (0, 0). Proportional is just y = kx.'),
        E(R(1,1),kk.d===1?kk.n:b,'Adding is not multiplying. When x = 0, y isn’t 0.'),
        E(R(0,1),b,'y is '+b+' for every x, so it doesn’t go through (0, 0).'),
        E(kk,b,'Adding '+b+' moves the line off (0, 0). Proportional is just y = kx.',true)];
      return { topic:'From an equation', prompt:'Which equation shows a proportional relationship?', data:{k:kk},
        check:function(v){ return !!v&&isP(v); }, choices:fill([E(kk,0)],cand),
        explain:'Proportional equations look like y = kx, with nothing added or subtracted: <span class="c-ans">y = '+coef(kk)+'</span>.' }; }
    var ks=shuffle([R(2,1),R(3,1),R(4,1),R(5,1),R(1,2),R(1,3),R(7,1)]).filter(function(k){ return !rEq(k,kk); }), wrong=E(kk,pick([b,-b]),'',Math.random()<0.3);
    return { topic:'From an equation', prompt:'Which equation is NOT proportional?', data:{k:kk},
      check:function(v){ return !!v&&!isP(v); },
      choices:fill([wrong],ks.slice(0,3).map(function(k){ return E(k,0,'y = '+coef(k)+' is y = kx with k = '+fmtR(k)+', so it is proportional.'); })),
      explain:'<span class="c-ans">'+wrong.html+'</span> adds or subtracts a number, so it doesn’t go through (0, 0). The others are all y = kx.' }; },
  prStory:function(){ var prop=Math.random()<0.5, k=ri(2,9), b=ri(2,15); if(b===k) return null;
    var P1=[ function(){ return 'Movie tickets cost '+money(k)+' each. y is the cost of x tickets.'; },
      function(){ return 'Each box holds '+k+' cupcakes. y is the number of cupcakes in x boxes.'; },
      function(){ return 'A printer prints '+k+' pages a minute. y is the pages printed in x minutes.'; },
      function(){ return 'You earn '+money(k)+' an hour. y is what you earn in x hours.'; },
      function(){ return 'A cyclist rides '+k+' miles an hour. y is the miles ridden in x hours.'; } ];
    var cash=true;
    var P0=[ function(){ return 'A taxi charges '+money(b)+' to start plus '+money(k)+' a mile. y is the cost of x miles.'; },
      function(){ cash=false; return 'A plant is '+b+' inches tall and grows '+k+' inches a week. y is its height after x weeks.'; },
      function(){ return 'You have '+money(b)+' saved and add '+money(k)+' each week. y is the total after x weeks.'; },
      function(){ return 'Bowling costs '+money(b)+' for shoes plus '+money(k)+' a game. y is the cost of x games.'; },
      function(){ return 'A gym costs '+money(b)+' to join plus '+money(k)+' a visit. y is the cost of x visits.'; } ];
    var K=R(k,1), cand=[], text=pick(prop?P1:P0)(), B=cash? money(b) : b+' inches';
    if(prop){ cand.push(NO('When x = 0, y = 0, and each one adds '+k+'. That’s y = '+k+'x, proportional.'));
      cand.push(YES(R(k+1,1),'Each one adds '+k+', so k = '+k+'.')); cand.push(YES(R(2*k,1),'Each one adds '+k+', so k = '+k+'.')); }
    else { cand.push(YES(K,'The '+B+' at the start means y isn’t 0 when x is 0.'));
      cand.push(YES(R(b,1),B+' is the start amount, not the rate. And the start amount means it isn’t proportional.'));
      cand.push(YES(R(k+b,1),'The start amount counts once, not every time. It means y isn’t 0 when x is 0.')); }
    return { topic:'Word problems', prompt:text+' Is it proportional?', data:{k:k,b:prop?0:b},
      check:function(v){ return okAns(v,prop,K); },
      choices:fill([prop?YES(K):NO()],cand),
      explain: prop? 'When x = 0, y = 0, and each one adds '+k+': <span class="c-ans">y = '+k+'x</span>. That’s proportional.'
        : 'It starts at '+B+', so y = '+k+'x + '+b+'. When x = 0, y isn’t 0, so it is <span class="c-ans">not proportional</span>.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); if(q.keepOrder) q.choices.sort(function(a,b){ return a.val.i-b.val.i; });   // Line A, B, C, D
      delete q.keepOrder; q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeDiv(PFX){
  /* ================= QUESTION GENERATOR: division facts (2026-12-04, Kody: "a general division topic, similar to multiplication") =================
     The multiplication facts run backwards: a ÷ b with b 1–12 and the answer 0–12, so every answer is a whole number. Grouped by the number
     you divide by, so the end screen shows which tables need work. Wrong answers: the next or last fact (one group too many or too few),
     subtracting instead of dividing, and near misses. Choices are sorted smallest to largest, like multiplication, with the right answer's
     spot spread out (spread()). */
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html}; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  var GROUPS={ 'Divide by 1–3':[1,3], 'Divide by 4–6':[4,6], 'Divide by 7–9':[7,9], 'Divide by 10–12':[10,12] };
  function spread(ans,cand){ var lo=[], hi=[], seen={}; seen[ans]=1;
    cand.forEach(function(c){ if(c[0]<0||seen[c[0]]) return; seen[c[0]]=1; (c[0]<ans?lo:hi).push(c); });
    var k=Math.floor(Math.random()*4), out=lo.slice(0,k); out=out.concat(hi.slice(0,3-out.length)); return out.concat(lo.slice(k,k+3-out.length)); }
  function divQ(topic){ var g=GROUPS[topic], b=ri(g[0],g[1]), q=ri(0,12), a=b*q;
    var cand=[[q+1,'Check: '+b+' × '+(q+1)+' = '+(b*(q+1))+', not '+a+'.'],[q-1,'Check: '+b+' × '+(q-1)+' = '+(b*(q-1))+', not '+a+'.']];
    cand.sort(function(){ return Math.random()-0.5; });
    if(a-b>=0&&a-b<=30&&b>1) cand.push([a-b,'You subtracted. '+a+' ÷ '+b+' asks how many groups of '+b+' make '+a+'.']);
    if(b===1) cand.unshift([1,'Dividing by 1 leaves the number the same.']);
    if(q===0) cand.unshift([b,'0 split into groups is 0 in each group.']);
    var think='Think: '+b+' × ? = '+a+'.';
    if(b!==q&&b>1) cand.push([b,'That is the number you divide by. '+think]);
    cand=cand.concat([[q+2,think],[q-2,think],[q-3,think],[q+3,think],[q-4,think],[q+10,think]]);
    var ch=[C(''+q,q)].concat(spread(q,cand).map(function(c){ return C(''+c[0],c[0],c[1]); }));
    return { topic:topic, prompt:eq(a+' ÷ '+b+' = ?'), data:{a:b,b:q,n:a}, choices:ch,
      explain:eq(a+' ÷ '+b+' = <span class="c-ans">'+q+'</span>')+' because '+b+' × '+q+' = '+a+'.',
      check:function(v){ var t=a, n=0; while(t>=b){ t-=b; n++; } return t===0&&v===n; } }; }   /* repeated subtraction, separate from a/b */
  var GEN={}; Object.keys(GROUPS).forEach(function(t){ GEN[t]=function(){ return divQ(t); }; });
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(!q.check(q.choices[0].val)) continue;                                                  // the answer must pass the independent check
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;              // and no distractor may pass it
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      /* an answer of 0 is always the smallest, so those get a random order (as multiplication does) */
      if(q.data.b===0) for(var j=3;j>0;j--){ var x=Math.floor(Math.random()*(j+1)), c=q.choices[j]; q.choices[j]=q.choices[x]; q.choices[x]=c; }
      else q.choices.sort(function(x,y){ return x.val-y.val; });
      q.visual=''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeFindB(PFX){
  /* ================= QUESTION GENERATOR: Find b (2026-12-02 for Saturday School; on the whole site since 2026-12-05) =================
     Write y = mx + b through a point: get m, plug in the point, solve for b. From a slope and a point, from a table, parallel through a point,
     perpendicular through a point. Wrong choices come from Kody's item analysis: a sign slip solving for b, the point's y used as b,
     perpendicular as opposite only / reciprocal only / same slope, parallel with a changed slope. Exact fractions, never decimals. */
  var MINUS='−';
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
  function R(n,d){ if(d===undefined) d=1; if(d<0){ n=-n; d=-d; } var g=gcd(n,d)||1; return {n:n/g,d:d/g}; }
  function add(a,b){ return R(a.n*b.d+b.n*a.d,a.d*b.d); } function mul(a,b){ return R(a.n*b.n,a.d*b.d); } function neg(a){ return R(-a.n,a.d); }
  function eqR(a,b){ return a.n*b.d===b.n*a.d; }
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function fmt(r){ return r.d===1? num(r.n) : (r.n<0?MINUS:'')+frac(Math.abs(r.n),r.d); }
  function coef(r){ if(r.d===1&&r.n===1) return 'x'; if(r.d===1&&r.n===-1) return MINUS+'x'; return fmt(r)+'x'; }
  function bTxt(b){ if(b.n===0) return ''; var a=R(Math.abs(b.n),b.d); return (b.n>0?' + ':' '+MINUS+' ')+fmt(a); }
  function line(m,b){ return '<span class="'+PFX+'-eq">y = '+coef(m)+bTxt(b)+'</span>'; }
  function pt(x,y){ return '('+num(x)+', '+num(y)+')'; }
  function W(h){ return '<span class="c-m">'+h+'</span>'; }
  function C(m,b,why){ var h=line(m,b); return {html:h,val:{m:m,b:b},why:why||'',key:'m'+m.n+'/'+m.d+'b'+b.n+'/'+b.d}; }
  function bFor(m,x,y){ return add(R(y),neg(mul(m,R(x)))); }          /* b = y − m·x */
  var SL=[R(1),R(-1),R(2),R(-2),R(3),R(-3),R(4),R(-4),R(1,2),R(-1,2),R(1,3),R(-1,3),R(2,3),R(-2,3),R(3,4),R(-3,4)];
  function slopeFor(m){ return m.d===1? [-6,-4,-3,-2,-1,1,2,3,4,6] : [-2*m.d,-m.d,m.d,2*m.d]; }   /* x that keeps b whole */
  function out(right,cand){ var o=[right], seen={}; seen[right.key]=1; shuffle(cand).forEach(function(c){ if(c&&o.length<4&&!seen[c.key]){ seen[c.key]=1; o.push(c); } }); return o; }
  function slips(m,x,y){ var b=bFor(m,x,y);
    return [ C(m,add(R(y),mul(m,R(x))),'Sign slip solving for b. Undo '+fmt(mul(m,R(x)))+' on both sides: b = '+num(y)+' − ('+fmt(mul(m,R(x)))+') = '+fmt(b)+'.'),
      C(m,R(y),'That uses the point’s y as b. b is where the line crosses the y-axis: plug in the point and solve.'),
      C(m,neg(b),'Check the sign of b: b = '+num(y)+' − ('+fmt(mul(m,R(x)))+') = '+fmt(b)+'.') ]; }
  var GEN={
  fbPoint:function(){ var m=pick(SL), x=pick(slopeFor(m)), b0=nz(-8,8), y=add(mul(m,R(x)),R(b0)); if(y.d!==1||Math.abs(y.n)>12) return null; y=y.n;
    if(eqR(m,R(3))&&x===2&&y===-1) return null;                                         /* entry check item */
    var b=bFor(m,x,y), right=C(m,b);
    return { topic:'Slope and a point', prompt:'Write the line with slope '+W(fmt(m))+' through '+'<span class="c-pt">'+pt(x,y)+'</span>.', data:{},
      check:function(v){ return !!v&&eqR(v.m,m)&&eqR(add(mul(v.m,R(x)),v.b),R(y)); },
      choices:out(right,slips(m,x,y)), explain:'Plug in: '+num(y)+' = '+fmt(m)+'('+num(x)+') + b, so b = '+fmt(b)+'. <span class="c-ans">'+line(m,b)+'</span>' }; },
  fbTable:function(){ var m=pick([R(2),R(-2),R(3),R(-3),R(4),R(-4),R(5)]), b=R(nz(-6,9)), x0=ri(-3,2), st=pick([1,2,2,3]), xs=[x0,x0+st,x0+st*2+(Math.random()<0.4?st:0)];
    var ys=xs.map(function(x){ return add(mul(m,R(x)),b).n; }); if(ys.some(function(v){ return Math.abs(v)>30; })) return null;
    var tbl='<svg class="'+PFX+'-graph" width="380" height="380" viewBox="0 0 380 380" role="img" aria-label="Table of x and y values"><rect x="0" y="0" width="380" height="380" rx="14" fill="#FFFFFF"/>';
    tbl+='<rect x="0" y="0" width="90" height="380" fill="#E9EDF3"/><text x="45" y="107" text-anchor="middle" font-size="36" fill="#1C2130" font-family="Inter,sans-serif" font-weight="800">x</text><text x="45" y="297" text-anchor="middle" font-size="36" fill="#1C2130" font-family="Inter,sans-serif" font-weight="800">y</text>';
    xs.forEach(function(x,i){ var cx=90+(i+0.5)*(290/3); tbl+='<text x="'+cx+'" y="107" text-anchor="middle" font-size="36" fill="#1C2130" font-family="Inter,sans-serif" font-weight="800">'+num(x)+'</text><text x="'+cx+'" y="297" text-anchor="middle" font-size="36" fill="#1C2130" font-family="Inter,sans-serif" font-weight="800">'+num(ys[i])+'</text>'; });
    tbl+='<line x1="0" y1="190" x2="380" y2="190" stroke="#B9C1CE" stroke-width="3"/><line x1="90" y1="0" x2="90" y2="380" stroke="#B9C1CE" stroke-width="3"/></svg>';
    tbl=tbl.replace('<svg ','<svg data-light="1" ');
    var right=C(m,b), x=xs[0], y=ys[0], dx=xs[1]-xs[0], dy=ys[1]-ys[0];
    var cand=slips(m,x,y).concat([ C(R(dx,dy),bFor(R(dx,dy),x,y),'Slope is change in y over change in x: '+num(dy)+' ÷ '+num(dx)+'.'), dx!==1? C(R(dy),bFor(R(dy),x,y),'Divide by the change in x ('+dx+'). The x-values jump by '+dx+'.') : null ]);
    return { topic:'From a table', prompt:'Write the line that fits the table.', visual:tbl, data:{},
      check:function(v){ return !!v&&eqR(v.m,m)&&eqR(v.b,b); }, choices:out(right,cand),
      explain:'m = '+num(dy)+' ÷ '+num(dx)+' = '+fmt(m)+'. Plug in '+pt(x,y)+': b = '+fmt(b)+'. <span class="c-ans">'+line(m,b)+'</span>' }; },
  fbPar:function(){ var m=pick(SL), b0=R(nz(-6,6)), x=pick(slopeFor(m)), y=add(mul(m,R(x)),R(nz(-7,7))); if(y.d!==1||Math.abs(y.n)>12) return null; y=y.n;
    var b=bFor(m,x,y); if(eqR(b,b0)) return null; var right=C(m,b), pm=R(-m.d,m.n);
    var cand=slips(m,x,y).concat([ C(pm,bFor(pm,x,y),'That slope is perpendicular. Parallel lines keep the same slope: '+fmt(m)+'.'), C(m,b0,'Same slope, but it has to go through '+pt(x,y)+'. Plug it in to find the new b.') ]);
    return { topic:'Parallel through a point', prompt:'Write the line '+W('parallel')+' to '+line(m,b0)+' through <span class="c-pt">'+pt(x,y)+'</span>.', data:{},
      check:function(v){ return !!v&&eqR(v.m,m)&&eqR(add(mul(v.m,R(x)),v.b),R(y)); }, choices:out(right,cand),
      explain:'Parallel keeps the slope '+fmt(m)+'. Plug in '+pt(x,y)+': b = '+fmt(b)+'. <span class="c-ans">'+line(m,b)+'</span>' }; },
  fbPerp:function(){ var m0=pick(SL), m=R(-m0.d,m0.n), x=pick(slopeFor(m)), y=add(mul(m,R(x)),R(nz(-7,7))); if(y.d!==1||Math.abs(y.n)>12) return null; y=y.n;
    if(eqR(m0,R(-2))&&x===4&&y===1) return null;                                      /* entry check item */
    var b0=R(nz(-6,6)), b=bFor(m,x,y), right=C(m,b), opp=neg(m0), rec=R(m0.d,m0.n);
    var cand=[ C(opp,bFor(opp,x,y),'Opposite only. Perpendicular flips the fraction AND the sign: '+fmt(m)+'.'),
      eqR(rec,opp)? null : C(rec,bFor(rec,x,y),'Reciprocal only. Perpendicular flips the fraction AND the sign: '+fmt(m)+'.'),
      C(m0,bFor(m0,x,y),'That keeps the same slope, which makes it parallel. Flip and change the sign.') ].concat(slips(m,x,y));
    return { topic:'Perpendicular through a point', prompt:'Write the line '+W('perpendicular')+' to '+line(m0,b0)+' through <span class="c-pt">'+pt(x,y)+'</span>.', data:{},
      check:function(v){ return !!v&&eqR(mul(v.m,m0),R(-1))&&eqR(add(mul(v.m,R(x)),v.b),R(y)); }, choices:out(right,cand),
      explain:'Flip and change the sign: m = '+fmt(m)+'. Plug in '+pt(x,y)+': b = '+fmt(b)+'. <span class="c-ans">'+line(m,b)+'</span>' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeExpo(PFX){
  /* ================= QUESTION GENERATOR: exponent rules (2026-12-05, Kody's pick; TEKS A.11B) =================
     Multiplying powers (add the exponents), dividing powers (subtract), power of a power (multiply), zero and negative exponents.
     Every choice is checked by its value at x = 2 and x = 3, so a wrong choice can't be the same expression in disguise.
     Wrong choices: multiplying exponents instead of adding (and the other way round), adding the numbers in front instead of multiplying,
     the number in front left out of a power, a negative exponent read as a negative number. */
  var MINUS='−', SUP='⁰¹²³⁴⁵⁶⁷⁸⁹';
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function sup(n){ return (n<0?'⁻':'')+String(Math.abs(n)).split('').map(function(d){ return SUP[+d]; }).join(''); }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function ans(h){ return '<span class="c-ans">'+h+'</span>'; }
  function pw(b,e){ return e===1? b : b+sup(e); }
  /* c·v^e as text: 1 and −1 in front are left off, v^0 leaves just the number */
  function mono(c,v,e){ if(e===0) return num(c); return (c===1?'':c===-1?MINUS:num(c))+pw(v,e); }
  var XS=[2,3];
  function sig(f){ return XS.map(function(x){ var y=f(x); return Math.round(y*1e6)/1e6; }); }
  function same(a,b){ return a.length===b.length&&a.every(function(v,i){ return Math.abs(v-b[i])<1e-9*Math.max(1,Math.abs(b[i])); }); }
  function C(html,f,why){ var s=sig(f); return {html:html,val:s,why:why||'',key:s.join('|')}; }
  function M(c,v,e,why){ return C(mono(c,v,e),function(x){ return c*Math.pow(x,e); },why); }
  function out(right,cand){ var o=[right], seen={}; seen[right.key]=1; shuffle(cand).forEach(function(c){ if(c&&o.length<4&&!seen[c.key]){ seen[c.key]=1; o.push(c); } }); return o; }
  var VARS=['x','x','x','y','n','a'];
  var GEN={
  exProd:function(){ var v=pick(VARS), a=ri(2,8), b=ri(2,8), r;
    if(a*b===a+b) return null;
    var kind=pick(['plain','plain','coef','num']);
    if(kind==='num'){ var B=pick([2,3,5,10]), Bs=''+B;
      r=C(pw(Bs,a+b),function(){ return Math.pow(B,a+b); });
      return { topic:'Multiplying powers', prompt:'Simplify. '+eq(pw(Bs,a)+' · '+pw(Bs,b)), data:{},
        check:function(s){ return same(s,sig(function(){ return Math.pow(B,a)*Math.pow(B,b); })); },
        choices:out(r,[ C(pw(Bs,a*b),function(){ return Math.pow(B,a*b); },'Same base: add the exponents, don’t multiply them.'),
          C(pw(''+(B*B),a+b),function(){ return Math.pow(B*B,a+b); },'The base stays '+B+'. Only the exponents add.'),
          C(pw(''+(2*B),a+b),function(){ return Math.pow(2*B,a+b); },'The base stays '+B+'. Only the exponents add.'),
          Math.abs(a-b)>1? C(pw(Bs,Math.abs(a-b)),function(){ return Math.pow(B,Math.abs(a-b)); },'Subtracting exponents is for dividing. Multiplying adds them.') : null ]),
        explain:'Same base, so add the exponents: '+a+' + '+b+' = '+(a+b)+'. '+ans(pw(Bs,a+b)) }; }
    if(kind==='coef'){ var c1=ri(2,6), c2=ri(2,6), P=c1*c2;
      if(c1+c2===P) return null;
      r=M(P,v,a+b);
      return { topic:'Multiplying powers', prompt:'Simplify. '+eq(mono(c1,v,a)+' · '+mono(c2,v,b)), data:{},
        check:function(s){ return same(s,sig(function(x){ return c1*Math.pow(x,a)*c2*Math.pow(x,b); })); },
        choices:out(r,[ M(c1+c2,v,a+b,'Multiply the numbers in front: '+c1+' × '+c2+' = '+P+'. Don’t add them.'),
          M(P,v,a*b,'Add the exponents when you multiply powers: '+a+' + '+b+'.'),
          M(c1+c2,v,a*b,'Multiply the numbers ('+c1+' × '+c2+') and add the exponents ('+a+' + '+b+').') ]),
        explain:'Multiply the numbers: '+c1+' × '+c2+' = '+P+'. Add the exponents: '+a+' + '+b+' = '+(a+b)+'. '+ans(mono(P,v,a+b)) }; }
    r=M(1,v,a+b);
    return { topic:'Multiplying powers', prompt:'Simplify. '+eq(pw(v,a)+' · '+pw(v,b)), data:{},
      check:function(s){ return same(s,sig(function(x){ return Math.pow(x,a)*Math.pow(x,b); })); },
      choices:out(r,[ M(1,v,a*b,'Same base: add the exponents, don’t multiply them.'), M(2,v,a+b,'The '+v+'’s don’t add up to 2'+v+'. Keep the base and add the exponents.'),
        M(2,v,a*b,'Keep the base '+v+' and add the exponents: '+a+' + '+b+'.'), Math.abs(a-b)>1? M(1,v,Math.abs(a-b),'Subtracting exponents is for dividing. Multiplying adds them.') : null ]),
      explain:'Same base, so add the exponents: '+a+' + '+b+' = '+(a+b)+'. '+ans(pw(v,a+b)) }; },
  exQuot:function(){ var v=pick(VARS), b=ri(2,5), a=b+ri(2,7), r;
    if(Math.random()<0.5){ var c2=ri(2,5), k=ri(2,6), c1=c2*k;
      r=M(k,v,a-b);
      return { topic:'Dividing powers', prompt:'Simplify. '+eq('('+mono(c1,v,a)+') ÷ ('+mono(c2,v,b)+')'), data:{},
        check:function(s){ return same(s,sig(function(x){ return c1*Math.pow(x,a)/(c2*Math.pow(x,b)); })); },
        choices:out(r,[ c1-c2!==k? M(c1-c2,v,a-b,'Divide the numbers in front: '+c1+' ÷ '+c2+' = '+k+'. Don’t subtract them.') : null,
          M(k,v,a+b,'Dividing powers subtracts the exponents: '+a+' − '+b+'.'),
          M(c1,v,a-b,'The '+c2+' on the bottom divides too: '+c1+' ÷ '+c2+' = '+k+'.'),
          a%b===0&&a/b!==a-b? M(k,v,a/b,'Subtract the exponents. Don’t divide them.') : null ]),
        explain:'Divide the numbers: '+c1+' ÷ '+c2+' = '+k+'. Subtract the exponents: '+a+' − '+b+' = '+(a-b)+'. '+ans(mono(k,v,a-b)) }; }
    r=M(1,v,a-b);
    return { topic:'Dividing powers', prompt:'Simplify. '+eq(pw(v,a)+' ÷ '+pw(v,b)), data:{},
      check:function(s){ return same(s,sig(function(x){ return Math.pow(x,a)/Math.pow(x,b); })); },
      choices:out(r,[ M(1,v,a+b,'Dividing powers subtracts the exponents: '+a+' − '+b+'.'),
        a%b===0&&a/b!==a-b? M(1,v,a/b,'Subtract the exponents. Don’t divide them.') : null,
        M(1,v,b-a,'Top minus bottom: '+a+' − '+b+' = '+(a-b)+'.'), C(num(a-b),function(){ return a-b; },'The '+v+' doesn’t cancel. Subtract the exponents and keep the base.') ]),
      explain:'Same base, so subtract the exponents: '+a+' − '+b+' = '+(a-b)+'. '+ans(pw(v,a-b)) }; },
  exPow:function(){ var v=pick(VARS), a=ri(2,6), b=ri(2,4), r;
    if(a*b===a+b) return null;
    if(Math.random()<0.45){ var c=pick([2,2,3,3,4,5]); if(c===5&&b>2) b=2; if(c===4&&b>3) b=3; var cb=Math.pow(c,b);
      r=M(cb,v,a*b);
      return { topic:'Power of a power', prompt:'Simplify. '+eq('('+mono(c,v,a)+')'+sup(b)), data:{},
        check:function(s){ return same(s,sig(function(x){ return Math.pow(c*Math.pow(x,a),b); })); },
        choices:out(r,[ M(c,v,a*b,'The '+c+' gets the power too: '+pw(''+c,b)+' = '+cb+'.'),
          c*b!==cb? M(c*b,v,a*b,pw(''+c,b)+' means '+c+' times itself '+b+' times, not '+c+' × '+b+'.') : null,
          M(cb,v,a+b,'Power of a power: multiply the exponents, '+a+' × '+b+'.') ]),
        explain:'Everything inside gets the power: '+pw(''+c,b)+' = '+cb+' and '+a+' × '+b+' = '+(a*b)+'. '+ans(mono(cb,v,a*b)) }; }
    r=M(1,v,a*b);
    return { topic:'Power of a power', prompt:'Simplify. '+eq('('+pw(v,a)+')'+sup(b)), data:{},
      check:function(s){ return same(s,sig(function(x){ return Math.pow(Math.pow(x,a),b); })); },
      choices:out(r,[ M(1,v,a+b,'Power of a power: multiply the exponents, don’t add them.'), M(b,v,a,'The exponent '+b+' is a power, not a number to multiply by.'),
        M(b,v,a*b,'Nothing multiplies the front. Just multiply the exponents: '+a+' × '+b+'.') ]),
      explain:'Power of a power, so multiply the exponents: '+a+' × '+b+' = '+(a*b)+'. '+ans(pw(v,a*b)) }; },
  exZero:function(){ var v=pick(VARS), kind=pick(['zero','zero2','negnum','negnum','negvar']), r;
    if(kind==='zero'){ var base=pick([''+ri(2,25),''+ri(2,25),v,'('+ri(2,9)+v+')']);
      r=C('1',function(){ return 1; });
      return { topic:'Zero & negative exponents', prompt:'Simplify. '+eq(base+'⁰'), data:{}, check:function(s){ return same(s,[1,1]); },
        choices:out(r,[ C('0',function(){ return 0; },'Anything (except 0) to the zero power is 1, not 0.'),
          /^\d+$/.test(base)? C(base,function(){ return +base; },'The zero power doesn’t leave the number alone. It makes it 1.') : C(base.replace(/[()]/g,''),function(x){ var m=base.match(/\d+/); return (m?+m[0]:1)*x; },'The zero power makes the whole thing 1.'),
          C(MINUS+'1',function(){ return -1; },'A zero exponent never makes a negative. It makes 1.') ]),
        explain:'Anything (except 0) to the zero power is '+ans('1')+'.' }; }
    if(kind==='zero2'){ var c=ri(2,9);
      r=C(''+c,function(){ return c; });
      return { topic:'Zero & negative exponents', prompt:'Simplify. '+eq(c+pw(v,0)), data:{}, check:function(s){ return same(s,[c,c]); },
        choices:out(r,[ C('1',function(){ return 1; },'The zero power is only on the '+v+'. The '+c+' stays: '+c+' × 1.'), C('0',function(){ return 0; },v+'⁰ is 1, not 0, so it’s '+c+' × 1.'),
          C(c+v,function(x){ return c*x; },v+'⁰ is 1, so the '+v+' goes away: '+c+' × 1.') ]),
        explain:'Only the '+v+' has the zero power: '+v+'⁰ = 1, so '+c+' × 1 = '+ans(''+c)+'.' }; }
    if(kind==='negnum'){ var B=ri(2,5), k=ri(2,3); if(Math.pow(B,k)>64) return null; var P=Math.pow(B,k);
      r=C(frac(1,P),function(){ return 1/P; });
      return { topic:'Zero & negative exponents', prompt:'Simplify. '+eq(pw(''+B,-k)), data:{}, check:function(s){ return same(s,[1/P,1/P]); },
        choices:out(r,[ C(num(-P),function(){ return -P; },'A negative exponent doesn’t make the answer negative. It means 1 over '+pw(''+B,k)+'.'),
          B*k!==P? C(num(-B*k),function(){ return -B*k; },'That multiplied '+B+' × '+num(-k)+'. A negative exponent means 1 over '+pw(''+B,k)+'.') : null,
          B*k!==P? C(frac(1,B*k),function(){ return 1/(B*k); },pw(''+B,k)+' means '+B+' times itself '+k+' times, not '+B+' × '+k+'.') : null,
          C(''+P,function(){ return P; },'The negative exponent flips it: 1 over '+pw(''+B,k)+'.') ]),
        explain:'A negative exponent means 1 over the positive power: 1 over '+pw(''+B,k)+' = '+ans(frac(1,P))+'.' }; }
    var e=ri(2,7);
    r=C(frac(1,pw(v,e)),function(x){ return 1/Math.pow(x,e); });
    return { topic:'Zero & negative exponents', prompt:'Write with a positive exponent. '+eq(pw(v,-e)), data:{},
      check:function(s){ return same(s,sig(function(x){ return Math.pow(x,-e); })); },
      choices:out(r,[ C(MINUS+pw(v,e),function(x){ return -Math.pow(x,e); },'A negative exponent doesn’t make it negative. It moves the power under 1.'),
        C(pw(v,e),function(x){ return Math.pow(x,e); },'The power goes under 1 to make the exponent positive.'),
        C(MINUS+frac(1,pw(v,e)),function(x){ return -1/Math.pow(x,e); },'It goes under 1, and it stays positive.') ]),
      explain:'Move it under 1 and the exponent turns positive: '+ans(frac(1,pw(v,e)))+'.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.html; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeFactor(PFX){
  /* ================= QUESTION GENERATOR: factoring (2026-12-05, Kody's pick; TEKS A.10E, A.10F, A.10D) =================
     x² + bx + c, the greatest common factor, difference of squares (and a sum of squares that doesn't factor), and ax² + bx + c with
     a prime a. Every choice is checked by its value at x = 2, 3 and 5 (three points pin down a quadratic); the GCF topic also checks the
     factor out front is the greatest one. Wrong choices: numbers that multiply to c but add to the wrong b, flipped signs, (x − k)² for
     x² − k², a smaller common factor, a forgotten x. */
  var MINUS='−';
  function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ var t=a%b; a=b; b=t; } return a; }
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function ans(h){ return '<span class="c-ans">'+h+'</span>'; }
  function cx(c,v){ return c===1? v : c===-1? MINUS+v : num(c)+v; }                 /* 3x, x, −x */
  function tcx(c,v){ return c===0? '' : c>0? ' + '+(c===1?'':c)+v : ' '+MINUS+' '+(c===-1?'':-c)+v; }   /* + 3x, − x */
  function quad(a,b,c){ return cx(a,'x²')+tcx(b,'x')+sgn(c); }                         /* ax² + bx + c */
  function bin(a,p){ return cx(a,'x')+sgn(p); }                                       /* ax + p */
  function prod(a1,p,a2,q){ var A='('+bin(a1,p)+')', B='('+bin(a2,q)+')'; return A===B? A+'²' : A+B; }
  var XS=[2,3,5];
  function sig(f){ return XS.map(f); }
  function same(a,b){ return a.every(function(v,i){ return v===b[i]; }); }
  function P2(a1,p,a2,q,why){ var h=prod(a1,p,a2,q), s=sig(function(x){ return (a1*x+p)*(a2*x+q); }); return {html:h,val:{s:s},why:why||'',key:s.join('|')}; }
  var NONE='Doesn’t factor';
  function out(right,cand){ var o=[right], seen={}; seen[right.key]=1; shuffle(cand).forEach(function(c){ if(c&&o.length<4&&!seen[c.key]){ seen[c.key]=1; o.push(c); } }); return o; }
  var GEN={
  fcTri:function(){ var p=nz(-9,9), q=nz(-9,9), b=p+q, c=p*q; if(b===0||Math.abs(c)>60) return null;
    var T=sig(function(x){ return x*x+b*x+c; }), right=P2(1,p,1,q);
    var alt=[]; for(var r=-Math.abs(c);r<=Math.abs(c);r++){ if(r!==0&&c%r===0){ var s=c/r; if(r+s!==b&&r<=s) alt.push([r,s]); } }
    var cand=[ P2(1,-p,1,-q,'Those multiply to '+num(c)+' but add to '+num(-b)+'. You need them to add to '+num(b)+'.'),
      P2(1,p,1,-q,'Check the last term: '+num(p)+' × '+num(-q)+' = '+num(-c)+', not '+num(c)+'.'),
      P2(1,-p,1,q,'Check the last term: '+num(-p)+' × '+num(q)+' = '+num(-c)+', not '+num(c)+'.') ];
    if(alt.length){ var A=pick(alt); cand.push(P2(1,A[0],1,A[1],'Those multiply to '+num(c)+' but add to '+num(A[0]+A[1])+'. You need '+num(b)+'.')); }
    return { topic:'x² + bx + c', prompt:'Factor. '+eq(quad(1,b,c)), data:{}, check:function(v){ return !!v.s&&same(v.s,T); }, choices:out(right,cand),
      explain:'Find two numbers that multiply to '+num(c)+' and add to '+num(b)+': '+num(p)+' and '+num(q)+'. '+ans(prod(1,p,1,q)) }; },
  fcGcf:function(){ var g=pick([2,2,3,3,4,5,6]), m=ri(1,5), n=nz(-7,7); if(gcd(m,n)!==1||m===Math.abs(n)) return null;
    var withX=Math.random()<0.55, G=withX? g+'x' : ''+g;
    function F(outC,outX,in1,in2,why){ /* outC·x^outX·(in1·x^(1-..)...) built as text + value */
      var h=(outC===1?'':outC)+(outX?'x':'')+'('+(withX? cx(in1,'x')+sgn(in2) : cx(in1,'x')+sgn(in2))+')';
      var s=sig(function(x){ return outC*(outX?x:1)*(in1*x+in2); });
      return {html:h,val:{s:s,g:(outC===1?'':outC)+(outX?'x':'')},why:why||'',key:h}; }
    var T=withX? sig(function(x){ return g*m*x*x+g*n*x; }) : sig(function(x){ return g*m*x+g*n; });
    var shown=withX? cx(g*m,'x²')+tcx(g*n,'x') : cx(g*m,'x')+sgn(g*n);
    var right=F(g,withX,m,n), cand;
    if(withX) cand=[ F(g,false,m,n,'There’s an x in both terms too. Pull out '+G+'.'),   /* g(mx² + nx) shown below */
      F(1,true,g*m,g*n,'Both numbers share '+g+' too. Pull out '+G+'.'), F(g,true,m,g*n,'Divide BOTH terms by '+G+': '+num(g*n)+'x ÷ '+G+' = '+num(n)+'.'),
      F(g,true,m,-n,'Check the sign inside: '+num(g*n)+'x ÷ '+G+' = '+num(n)+'.') ];
    else cand=[ g===4||g===6? F(2,false,g*m/2,g*n/2,'2 goes into both, but so does '+g+'. Pull out the greatest one.') : null,
      F(g,false,m,g*n,'Divide BOTH terms by '+g+': '+num(g*n)+' ÷ '+g+' = '+num(n)+'.'), F(g,false,m,-n,'Check the sign inside: '+num(g*n)+' ÷ '+g+' = '+num(n)+'.'),
      F(g,true,m,n,'Only one term has an x, so x isn’t a common factor.') ];
    if(withX){ var h0=g+'('+cx(m,'x²')+tcx(n,'x')+')'; cand[0]={html:h0,val:{s:T,g:''+g},why:'There’s an x in both terms too. Pull out '+G+'.',key:h0}; }
    return { topic:'Greatest common factor', prompt:'Factor out the GCF. '+eq(shown), data:{}, check:function(v){ return !!v.s&&same(v.s,T)&&v.g===G; }, choices:out(right,cand),
      explain:'The greatest factor both terms share is '+G+'. Divide each term by it: '+ans(right.html) }; },
  fcDos:function(){ var k=ri(2,10), kind=pick(['x','x','x','ax','sum']), a=kind==='ax'? pick([2,3,4,5]) : 1;
    if(kind==='ax'&&gcd(a,k)!==1) return null;
    var c=-k*k, A2=a*a;
    if(kind==='sum'){ var Ts=sig(function(x){ return x*x+k*k; });
      return { topic:'Difference of squares', prompt:'Factor. '+eq('x²'+sgn(k*k)), data:{}, check:function(v){ return !!v.none; },
        choices:out({html:NONE,val:{none:true},why:'',key:'none'},[ P2(1,k,1,-k,'That multiplies to x² − '+(k*k)+'. A sum of two squares doesn’t factor.'),
          P2(1,k,1,k,'That makes x² + '+(2*k)+'x + '+(k*k)+'. There’s no x term here.'), P2(1,-k,1,-k,'That makes x² − '+(2*k)+'x + '+(k*k)+'.') ]),
        explain:'x² + '+(k*k)+' is a sum of squares, not a difference, so it '+ans('doesn’t factor')+'.' }; }
    var T=sig(function(x){ return A2*x*x+c; }), right=P2(a,k,a,-k);
    var cand=[ P2(a,-k,a,-k,'That makes a middle term: '+quad(A2,-2*a*k,k*k)+'.'), P2(a,k,a,k,'That makes a middle term: '+quad(A2,2*a*k,k*k)+'.'),
      {html:NONE,val:{none:true},why:'A difference of two squares always factors: (a + b)(a − b).',key:'none'} ];
    if(a>1) cand.push(P2(1,k,1,-k,'That makes x² − '+(k*k)+'. Take the square root of '+A2+'x² too: '+a+'x.'));
    return { topic:'Difference of squares', prompt:'Factor. '+eq(quad(A2,0,c)), data:{}, check:function(v){ return !!v.s&&same(v.s,T); }, choices:out(right,cand),
      explain:'Both are perfect squares: '+(a>1?A2+'x² = ('+a+'x)²':'x² = (x)²')+' and '+(k*k)+' = '+k+'². So '+ans(prod(a,k,a,-k)) }; },
  fcLead:function(){ var a=pick([2,3,5]), p=nz(-7,7), q=nz(-5,5); if(gcd(a,p)!==1||p===q) return null;
    var b=p+a*q, c=p*q; if(b===0) return null;
    var T=sig(function(x){ return a*x*x+b*x+c; }), right=P2(a,p,1,q);
    var cand=[ P2(a,q,1,p,'Right numbers, wrong spots. That gives a middle term of '+num(a*p+q)+'x, not '+num(b)+'x.'),
      P2(a,-p,1,-q,'Check the signs: that gives '+quad(a,-b,c)+'.'), P2(a,p,1,-q,'Check the last term: '+num(p)+' × '+num(-q)+' = '+num(-c)+'.'),
      P2(a,-p,1,q,'Check the last term: '+num(-p)+' × '+num(q)+' = '+num(-c)+'.') ];
    return { topic:'ax² + bx + c', prompt:'Factor. '+eq(quad(a,b,c)), data:{}, check:function(v){ return !!v.s&&same(v.s,T); }, choices:out(right,cand),
      explain:'Check by multiplying: ('+bin(a,p)+')('+bin(1,q)+') = '+cx(a,'x²')+tcx(a*q,'x')+tcx(p,'x')+sgn(c)+' = '+quad(a,b,c)+'. '+ans(prod(a,p,1,q)) }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.html; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeQuad(PFX){
  /* ================= QUESTION GENERATOR: solving quadratics (2026-12-05, Kody's pick; TEKS A.8A, A.7A zeros) =================
     Zero product ((x − p)(x − q) = 0), square roots (x² = 49, x² − 36 = 0, x² + c = d, ax² = d, and x² = negative with no real
     solution), factor then solve, and the zeros read off a parabola. Answers are whole numbers. Every choice is a set of solutions,
     checked against the roots by plugging in. Wrong choices: signs flipped from the factors, only the positive root, half instead of the
     square root, forgetting to move the number first, the vertex or the y-intercept read as a zero. */
  var MINUS='−';
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function nz(a,b){ var v; do{ v=ri(a,b); }while(v===0); return v; }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function sgn(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function ans(h){ return '<span class="c-ans">'+h+'</span>'; }
  function cx(c,v){ return c===1? v : c===-1? MINUS+v : num(c)+v; }
  function tcx(c,v){ return c===0? '' : c>0? ' + '+(c===1?'':c)+v : ' '+MINUS+' '+(c===-1?'':-c)+v; }
  function fac(p){ return p===0? 'x' : '(x'+sgn(-p)+')'; }                            /* the factor that is 0 at x = p */
  var NOREAL='No real solution';
  function solTxt(list){ if(!list.length) return NOREAL; var u=list.slice().sort(function(a,b){ return a-b; });
    if(u.length===2&&u[0]===-u[1]) return 'x = ±'+u[1];
    return u.map(function(v){ return 'x = '+num(v); }).join(' or '); }
  function S(list,why){ var u=[]; list.forEach(function(v){ if(u.indexOf(v)<0) u.push(v); }); u.sort(function(a,b){ return a-b; });
    var h=solTxt(u); return {html:h,val:{r:u},why:why||'',key:h}; }
  /* the answer is right when every listed x solves it and none is missing; f is the left side of f(x) = 0 */
  function checker(f,count){ return function(v){ return !!v&&v.r.length===count&&v.r.every(function(x){ return Math.abs(f(x))<1e-9; }); }; }
  function out(right,cand){ var o=[right], seen={}; seen[right.key]=1; shuffle(cand).forEach(function(c){ if(c&&o.length<4&&!seen[c.key]){ seen[c.key]=1; o.push(c); } }); return o; }
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';
  function gridSVG(draw){ var Sz=380, u=Sz/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='';
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+Sz+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+Sz+'" y2="'+Y(i)+'" stroke="#2A3142" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+Sz+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+Sz+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'; });
    h+=draw(X,Y);
    return '<svg class="'+PFX+'-graph" width="'+Sz+'" height="'+Sz+'" viewBox="0 0 '+Sz+' '+Sz+'" role="img" aria-label="Parabola on a grid">'+h+'</svg>'; }
  var GEN={
  qdZero:function(){ var p=nz(-9,9), q=Math.random()<0.15? 0 : nz(-9,9); if(p===q||p===-q) return null;
    var f=function(x){ return (x-p)*(x-q); }, right=S([p,q]);
    return { topic:'Zero product', prompt:'Solve. '+eq((q===0? 'x'+fac(p) : fac(p)+fac(q))+' = 0'), data:{}, check:checker(f,2),
      choices:out(right,[ S([-p,-q],'Set each factor equal to 0. '+fac(p)+' = 0 gives x = '+num(p)+', so the sign flips.'),
        q!==0? S([p,-q],'Set '+fac(q)+' = 0: x = '+num(q)+'.') : S([p],'x = 0 makes the factor x zero too, so 0 is a solution.'),
        q!==0? S([-p,q],'Set '+fac(p)+' = 0: x = '+num(p)+'.') : S([-p,0],'Set '+fac(p)+' = 0: x = '+num(p)+'.'),
        q!==0&&Math.abs(p*q)<=81? S([p*q],'Don’t multiply. Set each factor equal to 0.') : S([-p],'x = 0 is a solution too, and '+fac(p)+' = 0 gives x = '+num(p)+'.') ]),
      explain:'If a product is 0, one factor is 0. '+fac(p)+' = 0 gives x = '+num(p)+(q===0?' and x = 0':'; '+fac(q)+' = 0 gives x = '+num(q))+'. '+ans(right.html) }; },
  qdRoot:function(){ var k=ri(2,12), kind=pick(['plain','plain','zero','plus','times','neg']), K=k*k, prompt, f, why0='That’s only half of it: '+num(-k)+' × '+num(-k)+' = '+K+' too.', cand, right=S([k,-k]);
    if(kind==='neg'){ var s=ri(2,9), c=s*s;
      return { topic:'Square roots', prompt:'Solve. '+eq('x² = '+num(-c)), data:{}, check:function(v){ return !!v&&v.r.length===0; },
        choices:out(S([]),[ S([s,-s],'Check: '+s+'² = '+c+', not '+num(-c)+'. A square is never negative.'),
          S([-s],'Check: ('+num(-s)+')² = '+c+', a positive number.'), S([s],'Check: '+s+'² = '+c+', not '+num(-c)+'.') ]),
        explain:'A number times itself is never negative, so x² = '+num(-c)+' has '+ans('no real solution')+'.' }; }
    if(kind==='plain'){ prompt='x² = '+K; f=function(x){ return x*x-K; };
      cand=[ S([k],why0), K%2===0&&K/2!==k? S([K/2,-K/2],'The square root isn’t half. What times itself makes '+K+'?') : null, S([K,-K],'Take the square root of '+K+': '+k+' × '+k+' = '+K+'.') ]; }
    else if(kind==='zero'){ prompt='x²'+sgn(-K)+' = 0'; f=function(x){ return x*x-K; };
      cand=[ S([k],why0), S([K,-K],'Move '+K+' over, then take the square root.'), K%2===0&&K/2!==k? S([K/2,-K/2],'The square root isn’t half. What times itself makes '+K+'?') : null ]; }
    else if(kind==='plus'){ var c2=ri(2,20); prompt='x² + '+c2+' = '+(K+c2); f=function(x){ return x*x+c2-K-c2; };
      var w=K+2*c2, sw=Math.round(Math.sqrt(w)); cand=[ S([k],why0), sw*sw===w&&sw!==k? S([sw,-sw],'Subtract '+c2+' from both sides first.') : null,
        S([K,-K],'After you subtract, take the square root of '+K+'.'), Math.round(Math.sqrt(K+c2))===Math.sqrt(K+c2)? S([Math.sqrt(K+c2),-Math.sqrt(K+c2)],'Subtract '+c2+' from both sides first.') : null ]; }
    else { var a=pick([2,3,4,5]); if(K*a>300) return null; prompt=a+'x² = '+(a*K); f=function(x){ return a*x*x-a*K; };
      var sa=Math.round(Math.sqrt(a*K)); cand=[ S([k],why0), sa*sa===a*K&&sa!==k? S([sa,-sa],'Divide by '+a+' first, then take the square root.') : null,
        S([K,-K],'After dividing by '+a+', take the square root of '+K+'.'), a*K%2===0&&(a*K/2)!==k? S([a*K/2,-a*K/2],'Divide by '+a+', then take the square root.') : null ]; }
    cand.push(S([k+1,-k-1],'Check: '+(k+1)+'² = '+((k+1)*(k+1))+', not '+K+'.'));
    return { topic:'Square roots', prompt:'Solve. '+eq(prompt), data:{}, check:checker(f,2), choices:out(right,cand),
      explain:'Get x² alone: x² = '+K+'. Both '+k+' and '+num(-k)+' square to '+K+', so '+ans(right.html)+'.' }; },
  qdFact:function(){ var r1=nz(-8,8), r2=nz(-8,8); if(r1===r2||r1===-r2) return null; var b=-(r1+r2), c=r1*r2; if(Math.abs(c)>48) return null;
    var f=function(x){ return x*x+b*x+c; }, right=S([r1,r2]);
    return { topic:'Factor and solve', prompt:'Solve. '+eq('x²'+tcx(b,'x')+sgn(c)+' = 0'), data:{}, check:checker(f,2),
      choices:out(right,[ S([-r1,-r2],'Those are the numbers in the factors '+fac(r1)+fac(r2)+'. Set each factor equal to 0: the signs flip.'),
        S([r1,-r2],'Check by plugging in: '+num(-r2)+' doesn’t make it 0.'), S([-r1,r2],'Check by plugging in: '+num(-r1)+' doesn’t make it 0.'),
        Math.abs(c)<=12&&c!==r1&&c!==r2? S([c,1],'Factor first: '+fac(r1)+fac(r2)+' = 0.') : null ]),
      explain:'Factor: '+fac(r1)+fac(r2)+' = 0. Set each factor equal to 0: '+ans(right.html)+'.' }; },
  qdGraph:function(){ var r1=ri(-4,2), r2=ri(r1+2,4); if(r1===0&&r2===0) return null; var a=pick([1,-1,0.5,-0.5]), h=(r1+r2)/2, k=a*(h-r1)*(h-r2), y0=a*r1*r2;
    if(Math.abs(k)>5.5||Math.abs(k)<1) return null;
    var f=function(x){ return a*(x-r1)*(x-r2); }, pts=[];
    for(var x=-6;x<=6.001;x+=0.1){ var y=f(x); if(y>=-6.3&&y<=6.3) pts.push([x,y]); }
    var vis=gridSVG(function(X,Y){ return '<polyline points="'+pts.map(function(p){ return X(p[0])+','+Y(p[1]); }).join(' ')+'" fill="none" stroke="#FF4B4B" stroke-width="6" stroke-linejoin="round"/>'; });
    var right=S([r1,r2]), cand=[ (r1!==-r2)? S([-r1,-r2],'Read the crossings as they are on the x-axis. No sign flip from a graph.') : null,
      h===Math.round(h)? S([h],'That’s the x of the vertex, the turning point. Solutions are where the graph crosses the x-axis.') : null,
      Math.round(y0)===y0&&y0!==0&&Math.abs(y0)<=6? S([y0],'That’s where it crosses the y-axis. Solutions are on the x-axis.') : null,
      S([r1],'It crosses the x-axis twice. Count both.'), S([r2],'It crosses the x-axis twice. Count both.') ];
    if(Math.round(k)===k) cand.push(S([Math.round(k)],'That’s the y of the vertex. Solutions are where the graph crosses the x-axis.'));
    return { topic:'From a graph', prompt:'Find the solutions (zeros) of the graph.', visual:vis, data:{}, check:checker(f,2), choices:out(right,cand),
      explain:'The solutions are where the graph crosses the x-axis: '+ans(right.html)+'.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeExpGD(PFX){
  /* ================= QUESTION GENERATOR: exponential growth and decay (2026-12-05, Kody; TEKS A.9B, A.9C) =================
     y = a·bˣ: growth or decay and the percent from b, b from a word problem, writing the function from a story, and spotting the
     multiplier in a table (with linear tables mixed in). Rates are whole percents, so b is a short decimal like 1.05 or 0.8.
     Every answer is checked against the numbers (growth when b > 1, the percent is |b − 1|, the table's ratio), not against the text.
     Wrong choices: growth and decay swapped, b read as the percent (0.85 → 85%), the rate used as b (1.3 for 3%), a and b swapped,
     subtracting the rate from 1 for growth, adding instead of multiplying in a table. */
  var MINUS='−';
  function ri(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function sup(h){ return '<sup>'+h+'</sup>'; }
  function ans(h){ return '<span class="c-ans">'+h+'</span>'; }
  function dec(v){ return String(Math.round(v*1000)/1000); }                       /* 1.05, 0.8, 1.5 */
  function big(n){ return n>=10000? String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',') : ''+n; }
  function fx(a,b){ return 'y = '+big(a)+'('+dec(b)+')'+sup('x'); }
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html.replace(/<[^>]+>/g,'')}; }
  function out(right,cand){ var o=[right], seen={}; seen[right.key]=1; shuffle(cand).forEach(function(c){ if(c&&o.length<4&&!seen[c.key]){ seen[c.key]=1; o.push(c); } }); return o; }
  var RATES=[2,3,4,5,6,8,10,12,15,20,25,30,40,50];
  var STARTS=[20,50,80,100,200,250,300,400,500,800,1000,1200,1500,2000,5000];
  var GROW=[['A town has {a} people. Its population grows {r}% each year.','the population'],['A savings account starts with ${a}. It earns {r}% interest each year.','the money'],
    ['A video has {a} views. Its views grow {r}% each day.','the views'],['A colony has {a} bacteria. It grows {r}% each hour.','the bacteria'],['A rare card is worth ${a}. Its value goes up {r}% each year.','the value']];
  var DECAY=[['A car is worth ${a}. It loses {r}% of its value each year.','the value'],['A pond has {a} fish. The number drops {r}% each year.','the fish'],
    ['A song gets {a} plays a day. The plays drop {r}% each week.','the plays'],['A town has {a} people. Its population shrinks {r}% each year.','the population'],['A medicine dose is {a} mg. The amount drops {r}% each hour.','the medicine']];
  function story(grow,a,r){ var s=pick(grow?GROW:DECAY); return s[0].replace('{a}',big(a)).replace('{r}',r); }
  var GD={ g:'Growth', d:'Decay' };
  function gd(kind,p){ return GD[kind]+', '+p+'%'; }
  var GEN={
  /* growth or decay, and by what percent, from y = a·bˣ */
  egEq:function(){ var grow=Math.random()<0.5, r=pick(RATES), b=grow? 1+r/100 : 1-r/100, a=pick(STARTS), B=Math.round(b*100);
    if(!grow&&r===50) return null;                                                     /* 0.5: 50% both ways, no distractor */
    var right=C(gd(grow?'g':'d',r),{g:grow,p:r});
    return { topic:'From the equation', prompt:'Growth or decay, and by what percent? '+eq(fx(a,b)), data:{},
      check:function(v){ return v.g===(b>1)&&Math.abs(v.p-Math.abs(b-1)*100)<1e-9; },
      choices:out(right,[ C(gd(grow?'d':'g',r),{g:!grow,p:r},'b = '+dec(b)+' is '+(grow?'more':'less')+' than 1, so it’s '+(grow?'growth':'decay')+'.'),
        C(gd(grow?'g':'d',B),{g:grow,p:B},'The percent is how far b is from 1: '+dec(b)+(grow?' − 1':' is 1 − ')+(grow?' = ':'')+dec(Math.abs(b-1))+', so '+r+'%.'),
        C(gd(grow?'d':'g',B),{g:!grow,p:B},'b = '+dec(b)+' is '+(grow?'more':'less')+' than 1, and the percent is how far b is from 1: '+r+'%.'),
        C(gd(grow?'d':'g',100-r),{g:!grow,p:100-r},'b = '+dec(b)+(grow?' is more than 1: growth by '+r+'%.':' is less than 1: decay by '+r+'%.')) ]),
      explain:'b = '+dec(b)+' is '+(grow?'more':'less')+' than 1, so it’s '+(grow?'growth':'decay')+'. It changes by '+dec(Math.abs(b-1))+' = '+r+'% each time. '+ans(right.html) }; },
  /* the growth or decay factor b from a word problem */
  egStory:function(){ var grow=Math.random()<0.5, r=pick(RATES), b=grow? 1+r/100 : 1-r/100, a=pick(STARTS);
    if(!grow&&r===50) return null;
    var right=C(dec(b),{b:b});
    return { topic:'Word problems', prompt:story(grow,a,r)+' In y = a·b'+sup('x')+', what is b?', data:{},
      check:function(v){ return Math.abs(v.b-b)<1e-9; },
      choices:out(right,[ C(dec(grow?1-r/100:1+r/100),{b:grow?1-r/100:1+r/100},(grow?'Grows':'Drops')+' means b is '+(grow?'more':'less')+' than 1: 1 '+(grow?'+':'−')+' '+dec(r/100)+'.'),
        C(dec(r/100),{b:r/100},'That’s only the rate. b = 1 '+(grow?'+':'−')+' '+dec(r/100)+'.'), C(''+r,{b:r},'Write the percent as a decimal and '+(grow?'add it to':'take it from')+' 1.'),
        C(big(a),{b:a},big(a)+' is the starting amount, a. b is what it multiplies by each time.'), grow&&r<10? C(dec(1+r/10),{b:1+r/10},r+'% is 0.0'+r+' as a decimal, so b = 1.0'+r+'.') : null ]),
      explain:(grow?'Grows':'Drops')+' '+r+'%: b = 1 '+(grow?'+':'−')+' '+dec(r/100)+' = '+ans(dec(b))+'.' }; },
  /* write y = a·bˣ from a story */
  egWrite:function(){ var grow=Math.random()<0.5, r=pick(RATES), b=grow? 1+r/100 : 1-r/100, a=pick(STARTS);
    if(!grow&&r===50) return null;
    function F(A,Bv,why){ return C(eq(fx(A,Bv)),{a:A,b:Bv},why); }
    var right=F(a,b);
    return { topic:'Write the function', prompt:story(grow,a,r)+' Which function models '+pick(['it','this'])+'?', data:{},
      check:function(v){ return v.a===a&&Math.abs(v.b-b)<1e-9; },
      choices:out(right,[ F(a,grow?1-r/100:1+r/100,(grow?'It grows':'It drops')+', so b is '+(grow?'more':'less')+' than 1: '+dec(b)+'.'),
        F(a,r/100,'b is 1 '+(grow?'+':'−')+' the rate, not the rate alone: '+dec(b)+'.'),
        grow? F(a,r,'Write '+r+'% as a decimal: 1 + '+dec(r/100)+' = '+dec(b)+'.') : F(a,r/100+1,'It drops, so take the rate away from 1: '+dec(b)+'.'),
        grow&&r<10? F(a,1+r/10,r+'% is '+dec(r/100)+', so b = '+dec(b)+'.') : null,
        C(eq('y = '+dec(b)+'('+big(a)+')'+sup('x')),{a:b,b:a},'a and b are swapped. The starting amount '+big(a)+' goes in front.') ]),
      explain:'Start at a = '+big(a)+'. '+(grow?'Grows':'Drops')+' '+r+'%, so b = '+dec(b)+'. '+ans(eq(fx(a,b))) }; },
  /* what y multiplies by each step in a table; linear tables mixed in */
  egTable:function(){ var kind=pick(['g','g','d','d','lin']), a, k, ys=[];
    if(kind==='g'){ a=pick([1,2,3,4,5]); k=pick([2,3,4]); for(var i=0;i<4;i++) ys.push(a*Math.pow(k,i)); }
    else if(kind==='d'){ k=pick([2,3,4]); a=Math.pow(k,3)*pick([1,2,3]); if(a>200) return null; for(i=0;i<4;i++) ys.push(a/Math.pow(k,i)); }
    else { a=ri(1,6); k=pick([2,3,4,5]); for(i=0;i<4;i++) ys.push(a+k*i); }
    if(ys.some(function(y){ return y>999||y!==Math.round(y); })) return null;
    var FONT=' font-family="Inter,sans-serif" font-weight="800"', tbl='<svg class="'+PFX+'-graph" width="380" height="380" viewBox="0 0 380 380" role="img" aria-label="Table of x and y values">';
    tbl+='<rect x="0" y="0" width="70" height="380" fill="#232838"/><text x="35" y="107" text-anchor="middle" font-size="34" fill="#F2F4F8"'+FONT+'>x</text><text x="35" y="297" text-anchor="middle" font-size="34" fill="#F2F4F8"'+FONT+'>y</text>';
    ys.forEach(function(y,i){ var cx=70+(i+0.5)*(310/4); tbl+='<text x="'+cx+'" y="107" text-anchor="middle" font-size="34" fill="#F2F4F8"'+FONT+'>'+i+'</text><text x="'+cx+'" y="297" text-anchor="middle" font-size="34" fill="#F2F4F8"'+FONT+'>'+y+'</text>'; });
    tbl+='<line x1="0" y1="190" x2="380" y2="190" stroke="#343B4D" stroke-width="3"/><line x1="70" y1="0" x2="70" y2="380" stroke="#343B4D" stroke-width="3"/></svg>';
    var ratio=ys[1]/ys[0], diff=ys[1]-ys[0];
    function L(t,val,why){ return C(t,val,why); }
    var right= kind==='g'? L('Growth: ×'+k+' each time',{t:'mul',v:k}) : kind==='d'? L('Decay: ×'+'<span class="'+PFX+'-fr"><span>1</span><span>'+k+'</span></span> each time',{t:'mul',v:1/k}) : L('Linear: +'+k+' each time',{t:'add',v:k});
    var cand=[];
    if(kind!=='lin'){ cand.push(L((diff>0?'Linear: +':'Linear: '+MINUS)+Math.abs(diff)+' each time',{t:'add',v:diff},'Check the next step: '+ys[1]+' to '+ys[2]+' isn’t '+(diff>0?'+':MINUS)+Math.abs(diff)+'. It multiplies by the same number each time.'));
      cand.push(kind==='g'? L('Decay: ×<span class="'+PFX+'-fr"><span>1</span><span>'+k+'</span></span> each time',{t:'mul',v:1/k},'y gets bigger, so it’s growth.') : L('Growth: ×'+k+' each time',{t:'mul',v:k},'y gets smaller, so it’s decay: it divides by '+k+'.'));
      cand.push(kind==='g'? L('Growth: ×'+(k+1)+' each time',{t:'mul',v:k+1},'Divide one y by the one before: '+ys[1]+' ÷ '+ys[0]+' = '+k+'.') : L('Decay: ×<span class="'+PFX+'-fr"><span>1</span><span>'+(k+1)+'</span></span> each time',{t:'mul',v:1/(k+1)},'Divide one y by the one before: '+ys[1]+' ÷ '+ys[0]+'.'));
      cand.push(L('Growth: ×'+(kind==='g'?2*k:k*k)+' each time',{t:'mul',v:kind==='g'?2*k:k*k},'Look at one step at a time: x goes up by 1.')); }
    else { cand.push(L('Growth: ×2 each time',{t:'mul',v:2},'Check the next step: it adds '+k+' each time, it doesn’t multiply.'));
      cand.push(L('Growth: ×'+k+' each time',{t:'mul',v:k},'It adds '+k+' each time, it doesn’t multiply by '+k+'.'));
      cand.push(L('Linear: +'+(k+1)+' each time',{t:'add',v:k+1},'Subtract: '+ys[1]+' − '+ys[0]+' = '+k+'.'));
      cand.push(L('Decay: ×<span class="'+PFX+'-fr"><span>1</span><span>'+k+'</span></span> each time',{t:'mul',v:1/k},'y gets bigger, and it adds the same amount each time.')); }
    return { topic:'From a table', prompt:'How does y change each time x goes up 1?', visual:tbl, data:{},
      check:function(v){ for(var i=1;i<4;i++){ var want= v.t==='mul'? ys[i-1]*v.v : ys[i-1]+v.v; if(Math.abs(want-ys[i])>1e-9) return false; } return true; },
      choices:out(right,cand),
      explain: kind==='lin'? 'It adds the same amount each time: '+ans('linear, +'+k)+'.' : 'Divide each y by the one before: it '+(kind==='g'?'multiplies by '+k:'divides by '+k)+' each time, so it’s '+ans(kind==='g'?'growth':'decay')+'.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function makeExpFeat(PFX){
  /* ================= QUESTION GENERATOR: features of exponential graphs (2026-12-05, Kody; TEKS A.9D) =================
     y = a·bˣ with a > 0: increasing or decreasing, the y-intercept (0, a), and the horizontal asymptote y = 0. Half from the equation,
     half from a graph (a white grid like every other picture). Answers are checked on the function itself: f(1) vs f(0), f(0), and
     where f heads far to the left or right. Wrong choices: b read the wrong way, (0, b) or (a, 0) for the intercept, x = 0 or y = a
     for the asymptote. */
  var MINUS='−';
  function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function num(n){ return n<0? MINUS+(-n) : ''+n; }
  function eq(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; }
  function sup(h){ return '<sup>'+h+'</sup>'; }
  function ans(h){ return '<span class="c-ans">'+h+'</span>'; }
  function frac(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; }
  function C(html,val,why){ return {html:html,val:val,why:why||'',key:html.replace(/<[^>]+>/g,'')}; }
  function out(right,cand){ var o=[right], seen={}; seen[right.key]=1; shuffle(cand).forEach(function(c){ if(c&&o.length<4&&!seen[c.key]){ seen[c.key]=1; o.push(c); } }); return o; }
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';
  /* bases: growth 2, 3, 1.5; decay ½, ⅓, 0.5, 0.8 shown as fractions or decimals */
  var BASES=[{v:2,h:'2'},{v:3,h:'3'},{v:1.5,h:'1.5'},{v:4,h:'4'},{v:0.5,h:'0.5'},{v:1/2,h:frac(1,2)},{v:1/3,h:frac(1,3)},{v:0.25,h:'0.25'},{v:1/4,h:frac(1,4)}];
  function fn(){ var B=pick(BASES), a=pick(B.v>1?[1,1,2,3,4,5]:[2,3,4,5,6,8]);
    return { a:a, b:B.v, bh:B.h, f:function(x){ return a*Math.pow(B.v,x); }, html:'y = '+(a===1?'':a+'(')+B.h+(a===1?'':')')+sup('x') }; }
  /* f must cross the grid near the middle so the y-intercept and the flat side both show */
  function gSVG(F){ var S=380, u=S/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='', pts=[];
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+S+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+S+'" y2="'+Y(i)+'" stroke="#2A3142" stroke-width="2"/>'; }
    h+='<line x1="0" y1="'+Y(0)+'" x2="'+S+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+S+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#9BA5B8"'+FONT+'>'+num(n)+'</text>'; });
    for(var t=-600;t<=600;t+=5){ var x=t/100, y=F.f(x); if(y<=6.4) pts.push(X(x)+','+Y(y)); }
    h+='<polyline points="'+pts.join(' ')+'" fill="none" stroke="#FF4B4B" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>';
    h+='<circle cx="'+X(0)+'" cy="'+Y(F.a)+'" r="7" fill="#FF4B4B"/>';
    return '<svg class="'+PFX+'-graph" width="'+S+'" height="'+S+'" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Graph of an exponential function">'+h+'</svg>'; }
  function setup(){ var F=fn(), graph=Math.random()<0.5;
    if(graph&&(F.a>5||F.b===4&&F.a>1)) return null;
    return { F:F, graph:graph, about: graph? 'the graph' : eq(F.html), vis: graph? gSVG(F) : '' }; }
  var GEN={
  efInc:function(){ var S=setup(); if(!S) return null; var F=S.F, up=F.b>1;
    var right=C(up?'Increasing':'Decreasing',{d:up?1:-1});
    return { topic:'Increasing or decreasing', prompt:'Is '+S.about+' increasing or decreasing?', visual:S.vis, data:{},
      check:function(v){ return v.d===(F.f(1)>F.f(0)?1:-1); },
      choices:out(right,[ C(up?'Decreasing':'Increasing',{d:up?-1:1}, S.graph? 'Read it left to right: the graph goes '+(up?'up':'down')+'.' : 'b = '+(F.bh)+' is '+(up?'more':'less')+' than 1, so y '+(up?'grows':'shrinks')+'.'),
        C('Increasing, then decreasing',{d:2},'An exponential graph never turns around. It goes '+(up?'up':'down')+' the whole way.'),
        C('Neither: it stays the same',{d:0},'It would stay the same only if b were 1. Here b = '+F.bh+'.'),
        C('Decreasing, then increasing',{d:-2},'An exponential graph never turns around. It goes '+(up?'up':'down')+' the whole way.') ]),
      explain:(S.graph? 'Left to right the graph goes '+(up?'up':'down')+'. ' : '')+'b = '+F.bh+' is '+(up?'more':'less')+' than 1, so it’s '+ans(up?'increasing':'decreasing')+'.' }; },
  efYint:function(){ var S=setup(); if(!S) return null; var F=S.F;
    function P(x,y,h,why){ return C(h||'('+num(x)+', '+num(y)+')',{x:x,y:y},why); }
    var bTxt=F.b===Math.round(F.b)||String(F.b).length<5? String(F.b) : null;
    var right=P(0,F.a);
    return { topic:'y-intercept', prompt:'What is the y-intercept of '+S.about+'?', visual:S.vis, data:{},
      check:function(v){ return v.x===0&&Math.abs(v.y-F.f(0))<1e-9; },
      choices:out(right,[ P(F.a,0,null,'That’s on the x-axis. The y-intercept has x = 0.'), F.a!==1? P(0,1,null,'b'+sup('0')+' = 1, so y = '+F.a+' × 1 = '+F.a+'.') : P(0,0,null,'An exponential graph never touches 0. At x = 0, y = 1.'),
        bTxt? P(0,F.b,'(0, '+bTxt+')','At x = 0, b'+sup('0')+' = 1, so y = a = '+F.a+'.') : null, F.a*F.b===Math.round(F.a*F.b)&&F.a*F.b!==F.a? P(0,F.a*F.b,null,'That’s the point at x = 1. The y-intercept is at x = 0.') : null,
        P(0,0,null,'An exponential graph never crosses y = 0. At x = 0, y = '+F.a+'.') ]),
      explain:(S.graph? 'The graph crosses the y-axis at ' : 'At x = 0, b'+sup('0')+' = 1, so y = '+F.a+': ')+ans('(0, '+F.a+')')+'.' }; },
  efAsym:function(){ var S=setup(); if(!S) return null; var F=S.F, up=F.b>1;
    function A(h,val,why){ return C(h,val,why); }
    var right=A('y = 0',{t:'y',v:0});
    return { topic:'Asymptote', prompt:'What is the asymptote of '+S.about+'?', visual:S.vis, data:{},
      check:function(v){ var far=F.f(up?-60:60); return v.t==='y'&&Math.abs(v.v-far)<1e-6; },
      choices:out(right,[ A('x = 0',{t:'x',v:0},'The graph gets close to the x-axis, a flat line: y = 0, not x = 0.'),
        F.a!==1? A('y = '+F.a,{t:'y',v:F.a},F.a+' is the y-intercept. The asymptote is the flat line the graph gets close to: y = 0.') : A('y = 1',{t:'y',v:1},'1 is the y-intercept. The asymptote is the flat line the graph gets close to: y = 0.'),
        A('x = '+F.a,{t:'x',v:F.a},'An asymptote of y = a·b'+sup('x')+' is a flat line: y = 0.'),
        A('There isn’t one',{t:'none'},'Far to the '+(up?'left':'right')+' the graph gets closer and closer to y = 0 without touching it.') ]),
      explain:'Far to the '+(up?'left':'right')+', y gets closer and closer to 0 but never reaches it, so the asymptote is '+ans('y = 0')+'.' }; }
  };
  function build(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }
  return { build:build }; }

function algKit(PFX){
  /* Shared helpers for the Algebra 1 sets added 2026-12-13 (parab, qshift, ineq, seq, poly, lit). Older generators keep their own copies. */
  var MINUS='−', K={ MINUS:MINUS };
  K.ri=function(a,b){ return a+Math.floor(Math.random()*(b-a+1)); };
  K.nz=function(a,b){ var v; do{ v=K.ri(a,b); }while(v===0); return v; };
  K.pick=function(a){ return a[Math.floor(Math.random()*a.length)]; };
  K.shuffle=function(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; };
  K.num=function(n){ return n<0? MINUS+(-n) : ''+n; };
  K.sgn=function(v){ return v>0? ' + '+v : v<0? ' '+MINUS+' '+(-v) : ''; };
  K.eq=function(h){ return '<span class="'+PFX+'-eq">'+h+'</span>'; };
  K.sup=function(h){ return '<sup>'+h+'</sup>'; };
  K.ans=function(h){ return '<span class="c-ans">'+h+'</span>'; };
  K.frac=function(n,d){ return '<span class="'+PFX+'-fr"><span>'+n+'</span><span>'+d+'</span></span>'; };
  K.pt=function(x,y){ return '('+K.num(x)+', '+K.num(y)+')'; };
  K.C=function(html,val,why){ return {html:html,val:val,why:why||'',key:html.replace(/<span class="[^"]*-fr"><span>([^<]*)<\/span><span>([^<]*)<\/span><\/span>/g,'$1/$2').replace(/<[^>]+>/g,'')}; };
  K.out=function(right,cand){ var o=[right], seen={}; seen[right.key]=1; K.shuffle(cand.slice()).forEach(function(c){ if(c&&o.length<4&&!seen[c.key]){ seen[c.key]=1; o.push(c); } }); return o; };
  /* polynomial from coefficients, highest power first: [3,-4,5] → 3x² − 4x + 5 */
  var POW=['','x','x²','x³','x⁴'];
  K.poly=function(cs,v){ var deg=cs.length-1, s=''; cs.forEach(function(c,i){ var p=deg-i; if(!c) return; var w=p===0?'':p===1?(v||'x'):(v||'x')+POW[p].slice(1), a=Math.abs(c), body=(a===1&&p>0?'':a)+w;
      s+= !s? (c<0?MINUS:'')+body : (c<0?' '+MINUS+' ':' + ')+body; }); return s||'0'; };
  /* a slope or a stretch as text: 1 → '', −1 → '−', ½ → fraction */
  K.coef=function(m,d){ if(d&&d!==1) return (m<0?MINUS:'')+K.frac(Math.abs(m),d); return m===1?'':m===-1?MINUS:K.num(m); };
  /* a white-ready 12 × 12 grid (light() in this file turns it white); draw(X, Y) adds the lines */
  var FONT=' font-family="Inter,sans-serif" font-weight="800"';
  K.grid=function(draw,label){ var Sz=380, u=Sz/12, X=function(x){ return ((x+6)*u).toFixed(1); }, Y=function(y){ return ((6-y)*u).toFixed(1); }, h='';
    for(var i=-6;i<=6;i++){ h+='<line x1="'+X(i)+'" y1="0" x2="'+X(i)+'" y2="'+Sz+'" stroke="#2A3142" stroke-width="2"/><line x1="0" y1="'+Y(i)+'" x2="'+Sz+'" y2="'+Y(i)+'" stroke="#2A3142" stroke-width="2"/>'; }
    var under=draw.under? draw.under(X,Y) : '';
    h+=under+'<line x1="0" y1="'+Y(0)+'" x2="'+Sz+'" y2="'+Y(0)+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+X(0)+'" y1="0" x2="'+X(0)+'" y2="'+Sz+'" stroke="#C9D1E0" stroke-width="3"/>';
    [-4,-2,2,4].forEach(function(n){ h+='<text x="'+X(n)+'" y="'+(+Y(0)+24)+'" text-anchor="middle" font-size="21" fill="#9BA5B8"'+FONT+'>'+K.num(n)+'</text>'+
      '<text x="'+(+X(0)-8)+'" y="'+(+Y(n)+7)+'" text-anchor="end" font-size="21" fill="#9BA5B8"'+FONT+'>'+K.num(n)+'</text>'; });
    h+=(draw.top||draw)(X,Y);
    return '<svg class="'+PFX+'-graph" width="'+Sz+'" height="'+Sz+'" viewBox="0 0 '+Sz+' '+Sz+'" role="img" aria-label="'+(label||'Graph on a grid')+'">'+h+'</svg>'; };
  /* a curve y = f(x) clipped to the grid */
  K.curve=function(f,X,Y,attrs){ var segs=[], cur=[];
    for(var x=-6;x<=6.0001;x+=0.05){ var y=f(x); if(y>=-6.4&&y<=6.4) cur.push(X(x)+','+Y(y)); else if(cur.length){ segs.push(cur); cur=[]; } }
    if(cur.length) segs.push(cur);
    return segs.map(function(s){ return '<polyline points="'+s.join(' ')+'" fill="none" '+(attrs||'stroke="#FF4B4B" stroke-width="6"')+' stroke-linejoin="round" stroke-linecap="round"/>'; }).join(''); };
  /* every question: 4 different choices, the first one right by its check, no wrong one passing it, a reason on every wrong one */
  K.builder=function(GEN){ return function(type){ for(var tries=0;tries<400;tries++){ var q=GEN[type](); if(!q||q.choices.length!==4) continue;
      if(new Set(q.choices.map(function(c){ return c.key; })).size!==4) continue;
      if(!q.check(q.choices[0].val)) continue;
      if(q.choices.slice(1).some(function(c){ return q.check(c.val); })) continue;
      if(q.choices.slice(1).some(function(c){ return !c.why; })) continue;
      q.type=type; q.choices.forEach(function(c,i){ c.ok=i===0; });
      K.shuffle(q.choices); q.visual=q.visual||''; delete q.check; return q; } throw new Error('generator failed: '+type); }; };
  return K; }

function makeParab(PFX){
  /* ================= QUESTION GENERATOR: parabola features (2026-12-13, TEKS A.7A, A.6A) =================
     y = a(x − h)² + k shown as a white graph or in standard form y = ax² + bx + c: the vertex, the axis of symmetry, the maximum or minimum,
     the y-intercept, and the domain and range. Answers are checked on the function itself (the vertex is where f is symmetric, the
     y-intercept is f(0), the max or min is f at the vertex). Wrong choices: signs of the vertex flipped, x and y swapped, c read as the
     vertex's y, x = and y = mixed up, max and min mixed up, the x of the vertex given as the max or min, the range inequality backwards. */
  var K=algKit(PFX), num=K.num, eq=K.eq, ans=K.ans, C=K.C, pt=K.pt, pick=K.pick, ri=K.ri;
  function make(topic){ var graph=Math.random()<0.5, a, h, k;
    if(graph){ a=pick([1,-1,0.5,-0.5]); h=ri(-4,4); k=a>0? ri(-5,2) : ri(-2,5); if(a*a===0.25&&h%2) h=h>0?h-1:h+1; }
    else { a=pick([1,1,-1,-1,2,-2]); h=ri(-5,5); k=ri(-9,9); }
    var f=function(x){ return a*(x-h)*(x-h)+k; }, b=-2*a*h, c=a*h*h+k;
    if(graph&&topic==='yint'&&(Math.abs(c)>6||c!==Math.round(c))) return null;
    if(!graph&&(Math.abs(b)>20||Math.abs(c)>30)) return null;
    var vis= graph? K.grid(function(X,Y){ return K.curve(f,X,Y); },'Parabola on a grid') : '';
    return { a:a, h:h, k:k, b:b, c:c, f:f, graph:graph, vis:vis, std:eq('y = '+K.poly([a,b,c])), about: graph? 'the graph' : eq('y = '+K.poly([a,b,c])) }; }
  function P(x,y,why){ return C(pt(x,y),{x:x,y:y},why); }
  var GEN={
  pbVertex:function(){ var F=make('vertex'); if(!F) return null; var h=F.h, k=F.k;
    var right=P(h,k);
    return { topic:'Vertex', prompt:F.graph? 'What is the vertex of the graph?' : 'What is the vertex of '+F.about+'?', visual:F.vis, data:{},
      check:function(v){ return Math.abs(F.f(v.x+1)-F.f(v.x-1))<1e-9&&Math.abs(F.f(v.x)-v.y)<1e-9; },
      choices:K.out(right,[ h!==0? P(-h,k,'Check the sign of x. The vertex is at x = '+num(h)+'.') : null, h!==k? P(k,h,'x comes first in a point: (x, y).') : null,
        k!==0? P(h,-k,'Check the sign of y. At x = '+num(h)+', y = '+num(k)+'.') : null,
        !F.graph&&F.c!==k? P(h,F.c,num(F.c)+' is c, the y-intercept. Plug x = '+num(h)+' in to get the vertex’s y.') : null,
        F.graph&&F.c!==k&&F.c===Math.round(F.c)&&Math.abs(F.c)<=6? P(0,F.c,'That’s where it crosses the y-axis. The vertex is the turning point.') : null,
        !F.graph&&F.b!==0&&F.b!==h? P(F.b,k,'x = '+K.MINUS+'b ÷ 2a, not b.') : null ]),
      explain:(F.graph? 'The vertex is the turning point of the parabola: ' : 'x = '+K.MINUS+'b ÷ 2a = '+num(h)+', and y at x = '+num(h)+' is '+num(k)+'. Vertex: ')+ans(pt(h,k))+'.' }; },
  pbAxis:function(){ var F=make('axis'); if(!F) return null; var h=F.h, k=F.k;
    function A(t,v,why){ return C(t+' = '+num(v),{t:t,v:v},why); }
    var right=A('x',h);
    return { topic:'Axis of symmetry', prompt:F.graph? 'What is the axis of symmetry?' : 'What is the axis of symmetry of '+F.about+'?', visual:F.vis, data:{},
      check:function(v){ return v.t==='x'&&Math.abs(F.f(v.v+1)-F.f(v.v-1))<1e-9&&Math.abs(F.f(v.v+2.5)-F.f(v.v-2.5))<1e-9; },
      choices:K.out(right,[ A('y',h,'The axis of symmetry is a vertical line through the vertex, so it’s x = something.'), h!==0? A('x',-h,'Check the sign. The vertex is at x = '+num(h)+'.') : null,
        h!==k? A('x',k,num(k)+' is the y of the vertex. The axis uses the x.') : null, A('y',k,'The axis of symmetry is a vertical line through the vertex: x = '+num(h)+'.'),
        !F.graph&&F.b!==0&&Math.abs(F.b)!==Math.abs(h)? A('x',-F.b,'Divide by 2a too: x = '+K.MINUS+'b ÷ 2a.') : null ]),
      explain:(F.graph? 'The parabola folds onto itself along the vertical line through its vertex: ' : 'x = '+K.MINUS+'b ÷ 2a = '+num(-F.b)+' ÷ '+(F.a<0?'('+num(2*F.a)+')':num(2*F.a))+': ')+ans('x = '+num(h))+'.' }; },
  pbMax:function(){ var F=make('max'); if(!F) return null; var h=F.h, k=F.k, mn=F.a>0;
    function M(isMin,v,why){ return C((isMin?'Minimum: ':'Maximum: ')+num(v),{m:isMin,v:v},why); }
    var right=M(mn,k);
    return { topic:'Maximum or minimum', prompt:F.graph? 'Maximum or minimum? What is it?' : 'Does '+F.about+' have a maximum or a minimum? What is it?', visual:F.vis, data:{},
      check:function(v){ var lo=F.f(h-3)>F.f(h); return v.m===lo&&Math.abs(v.v-F.f(h))<1e-9; },
      choices:K.out(right,[ M(!mn,k,F.graph? 'It opens '+(mn?'up':'down')+', so the vertex is the '+(mn?'lowest':'highest')+' point: a '+(mn?'minimum':'maximum')+'.' : 'a = '+num(F.a)+' is '+(mn?'positive':'negative')+', so it opens '+(mn?'up':'down')+': a '+(mn?'minimum':'maximum')+'.'),
        h!==k? M(mn,h,'The max or min is a y-value. '+num(h)+' is the x of the vertex.') : null, h!==k? M(!mn,h,'The max or min is the vertex’s y-value, and it opens '+(mn?'up':'down')+'.') : null,
        F.c!==k&&F.c===Math.round(F.c)&&Math.abs(F.c)<=(F.graph?6:30)? M(mn,F.c,num(F.c)+' is the y-intercept. The '+(mn?'minimum':'maximum')+' is at the vertex.') : null ]),
      explain:'It opens '+(mn?'up':'down')+', so the vertex '+pt(h,k)+' is the '+(mn?'lowest':'highest')+' point: '+ans((mn?'minimum ':'maximum ')+num(k))+'.' }; },
  pbYint:function(){ var F=make('yint'); if(!F) return null; var c=F.c;
    var right=P(0,c);
    return { topic:'y-intercept', prompt:F.graph? 'What is the y-intercept of the graph?' : 'What is the y-intercept of '+F.about+'?', visual:F.vis, data:{},
      check:function(v){ return v.x===0&&Math.abs(v.y-F.f(0))<1e-9; },
      choices:K.out(right,[ c!==0? P(c,0,'The y-intercept is on the y-axis, where x = 0.') : null, F.k!==c? P(0,F.k,num(F.k)+' is the y of the vertex. Plug in x = 0.') : null,
        P(F.h,F.k,'That’s the vertex. The y-intercept is where x = 0.'), !F.graph&&F.b!==c? P(0,F.b,'Plug in x = 0: every x term is 0, so y = c = '+num(c)+'.') : null,
        !F.graph&&F.a!==c? P(0,F.a,'Plug in x = 0: y = c = '+num(c)+'.') : null, c!==0? P(0,-c,'Check the sign: at x = 0, y = '+num(c)+'.') : null ]),
      explain:(F.graph? 'The graph crosses the y-axis at ' : 'At x = 0 every x term is 0, so y = c: ')+ans(pt(0,c))+'.' }; },
  pbRange:function(){ var F=make('dr'); if(!F) return null; var h=F.h, k=F.k, up=F.a>0, dom=Math.random()<0.25;
    var ALL='All real numbers';
    function R(t,op,v,why){ return C(t==='all'? ALL : t+' '+op+' '+num(v),{t:t,op:op,v:v},why); }
    if(dom){ var rd=R('all');
      return { topic:'Domain & range', prompt:F.graph? 'What is the domain of the graph?' : 'What is the domain of '+F.about+'?', visual:F.vis, data:{},
        check:function(v){ return v.t==='all'; },
        choices:K.out(rd,[ R('y',up?'≥':'≤',k,'That’s the range (the y-values). The domain is the x-values, and any x works.'), R('x',up?'≥':'≤',h,'The parabola keeps going left and right forever, so any x works.'),
          R('x',up?'≤':'≥',h,'The parabola keeps going left and right forever, so any x works.'), h!==k? R('x',up?'≥':'≤',k,'The parabola keeps going left and right forever, so any x works.') : null ]),
        explain:'A parabola keeps going left and right forever, so the domain is '+ans('all real numbers')+'.' }; }
    var right=R('y',up?'≥':'≤',k);
    return { topic:'Domain & range', prompt:F.graph? 'What is the range of the graph?' : 'What is the range of '+F.about+'?', visual:F.vis, data:{},
      check:function(v){ var ext=F.f(h), lo=F.f(h+2)>ext; return v.t==='y'&&v.op===(lo?'≥':'≤')&&Math.abs(v.v-ext)<1e-9; },
      choices:K.out(right,[ R('y',up?'≤':'≥',k,'It opens '+(up?'up':'down')+', so y goes '+(up?'up from':'down from')+' '+num(k)+'.'), R('x',up?'≥':'≤',h,'The range is about y-values, starting at the vertex’s y.'),
        R('all',null,null,'It opens '+(up?'up':'down')+', so y never goes '+(up?'below':'above')+' '+num(k)+'.'), h!==k? R('y',up?'≥':'≤',h,num(h)+' is the x of the vertex. The range starts at its y: '+num(k)+'.') : null ]),
      explain:'It opens '+(up?'up':'down')+' from the vertex '+pt(h,k)+', so y is '+(up?'at least ':'at most ')+num(k)+': '+ans('y '+(up?'≥':'≤')+' '+num(k))+'.' }; }
  };
  return { build:K.builder(GEN) }; }

function makeQShift(PFX){
  /* ================= QUESTION GENERATOR: quadratic transformations (2026-12-13, TEKS A.7C) =================
     How y = a(x − h)² + k moves, stretches or flips compared with y = x²: up and down, left and right, stretches and flips, writing the new
     equation from words, and reading the move off a graph (the parent y = x² dashed, the new graph red). Answers are checked by comparing
     the functions at several x. Wrong choices: (x − 3) read as left 3, up and down swapped, left/right and up/down swapped, a > 1 read as
     wider, a negative a not read as a flip. */
  var K=algKit(PFX), num=K.num, eq=K.eq, ans=K.ans, C=K.C, pick=K.pick, ri=K.ri, nz=K.nz, MINUS=K.MINUS;
  var XS=[-2,-1,0,1,2,3];
  function same(f,g){ return XS.every(function(x){ return Math.abs(f(x)-g(x))<1e-9; }); }
  function inner(h){ return h===0? 'x²' : '(x'+K.sgn(-h)+')²'; }
  function form(a,ad,h,k){ return 'y = '+K.coef(a,ad)+inner(h)+K.sgn(k); }
  function mv(dx,dy){ var p=[]; if(dx) p.push((dx>0?'right ':'left ')+Math.abs(dx)); if(dy) p.push((dy>0?'up ':'down ')+Math.abs(dy)); var s=p.join(', ')||'no move'; return s.charAt(0).toUpperCase()+s.slice(1); }
  function M(dx,dy,why){ return C(mv(dx,dy),{dx:dx,dy:dy},why); }
  function shiftCheck(g){ return function(v){ return same(g,function(x){ return (x-v.dx)*(x-v.dx)+v.dy; }); }; }
  var GEN={
  qsVert:function(){ var k=nz(-9,9), g=function(x){ return x*x+k; };
    return { topic:'Up and down', prompt:'Compared with '+eq('y = x²')+', how does '+eq(form(1,1,0,k))+' move?', data:{}, check:shiftCheck(g),
      choices:K.out(M(0,k),[ M(0,-k,(k>0?'Adding ':'Subtracting ')+Math.abs(k)+' outside the square moves it '+(k>0?'up':'down')+'.'),
        M(-k,0,'A number added outside the square moves it up or down, not sideways.'), M(k,0,'A number added outside the square moves it up or down, not sideways.') ]),
      explain:(k>0?'Adding ':'Subtracting ')+Math.abs(k)+' outside the square moves every point '+(k>0?'up':'down')+': '+ans(mv(0,k))+'.' }; },
  qsHoriz:function(){ var h=nz(-9,9), g=function(x){ return (x-h)*(x-h); };
    return { topic:'Left and right', prompt:'Compared with '+eq('y = x²')+', how does '+eq(form(1,1,h,0))+' move?', data:{}, check:shiftCheck(g),
      choices:K.out(M(h,0),[ M(-h,0,'Inside the parentheses it works backwards: '+inner(h).replace('²','')+' is 0 at x = '+num(h)+', so it moves '+(h>0?'right':'left')+'.'),
        M(0,h,'A number inside the parentheses moves it left or right.'), M(0,-h,'A number inside the parentheses moves it left or right.') ]),
      explain:'The vertex moves to where '+inner(h).replace('²','')+' = 0: x = '+num(h)+'. '+ans(mv(h,0))+'.' }; },
  qsStretch:function(){ var A=pick([[2,1],[3,1],[4,1],[1,2],[1,3],[1,4],[-1,1],[-2,1],[-3,1],[-1,2],[-1,3]]), a=A[0]/A[1], flip=a<0, w=Math.abs(a)>1?'n':Math.abs(a)<1?'w':'s';
    var LAB={ n:'narrower', w:'wider', s:'' };
    function S(f,ww,why){ var t= f? 'Opens down'+(ww==='s'?'':', '+LAB[ww]) : (ww==='s'? 'No change' : LAB[ww].charAt(0).toUpperCase()+LAB[ww].slice(1)); return C(t,{f:f,w:ww},why); }
    var why1='|a| '+(w==='n'?'> 1 pulls it up: narrower':w==='w'?'&lt; 1 squashes it: wider':'= 1 keeps the same width')+'.', why2=flip? 'a is negative, so it opens down.' : 'a is positive, so it still opens up.';
    return { topic:'Stretches & flips', prompt:'Compared with '+eq('y = x²')+', how is '+eq('y = '+K.coef(A[0],A[1])+'x²')+' different?', data:{},
      check:function(v){ var f2=function(x){ return a*x*x; }; return v.f===(f2(1)<0)&&v.w===(Math.abs(f2(1))>1?'n':Math.abs(f2(1))<1?'w':'s'); },
      choices:K.out(S(flip,w),[ S(!flip,w,why2), w!=='s'? S(flip,w==='n'?'w':'n',why1) : S(flip,'n',why1), w!=='s'? S(!flip,w==='n'?'w':'n',why2+' And '+why1) : S(!flip,'w',why2),
        w!=='s'? S(flip,'s',why1) : null ]),
      explain:(flip?'a is negative, so it opens down. ':'')+(w==='n'?'|a| > 1: narrower.':w==='w'?'|a| &lt; 1: wider.':'|a| = 1: same width.')+' '+ans(S(flip,w).html)+'.' }; },
  qsWrite:function(){ var dx=Math.random()<0.8? nz(-7,7) : 0, dy=Math.random()<0.8||dx===0? nz(-9,9) : 0;
    var g=function(x){ return (x-dx)*(x-dx)+dy; };
    function F(h,k,why){ return C(eq(form(1,1,h,k)),{h:h,k:k},why); }
    var words=mv(dx,dy).toLowerCase().replace(', ',' and ');
    return { topic:'Write the equation', prompt:eq('y = x²')+' moves '+words+'. What is the new equation?', data:{},
      check:function(v){ return same(g,function(x){ return (x-v.h)*(x-v.h)+v.k; }); },
      choices:K.out(F(dx,dy),[ dx? F(-dx,dy,(dx>0?'Right':'Left')+' '+Math.abs(dx)+' is '+inner(dx).replace('²','')+': the sign inside is backwards.') : null, dy? F(dx,-dy,(dy>0?'Up':'Down')+' '+Math.abs(dy)+' is '+(dy>0?'+ ':MINUS+' ')+Math.abs(dy)+' outside.') : null,
        dx&&dy? F(-dx,-dy,'Left and right go inside the parentheses with the sign backwards. Up and down go outside as is.') : null,
        dx!==dy&&dy!==-dx? F(dy,dx,'Left and right go inside the parentheses. Up and down go outside.') : null, !dx? F(dy,0,'Up and down go outside the square, not inside.') : null,
        !dy? F(0,dx,'Left and right go inside the parentheses.') : null ]),
      explain:(dx?(dx>0?'Right ':'Left ')+Math.abs(dx)+' goes inside: '+inner(dx).replace('²','')+'. ':'')+(dy?(dy>0?'Up ':'Down ')+Math.abs(dy)+' goes outside. ':'')+ans(eq(form(1,1,dx,dy))) }; },
  qsGraph:function(){ var dx=ri(-4,4), dy=ri(-4,3); if(!dx&&!dy) return null; var g=function(x){ return (x-dx)*(x-dx)+dy; };
    var vis=K.grid(function(X,Y){ return K.curve(function(x){ return x*x; },X,Y,'stroke="#9BA5B8" stroke-width="4" stroke-dasharray="10 9"')+K.curve(g,X,Y); },'Dashed parabola y = x squared and a moved red parabola');
    return { topic:'From a graph', prompt:'Dashed: y = x². How did it move to red?', visual:vis, data:{}, check:shiftCheck(g),
      choices:K.out(M(dx,dy),[ dx? M(-dx,dy,'Follow the vertex: it went from (0, 0) to ('+num(dx)+', '+num(dy)+').') : null, dy? M(dx,-dy,'Follow the vertex: it went from (0, 0) to ('+num(dx)+', '+num(dy)+').') : null,
        dx&&dy? M(-dx,-dy,'Follow the vertex: it went from (0, 0) to ('+num(dx)+', '+num(dy)+').') : null, dx!==dy? M(dy,dx,'x moves are left and right, y moves are up and down.') : null,
        !dx? M(dy,0,'The vertex stayed on the y-axis, so it only moved up or down.') : null, !dy? M(0,dx,'The vertex stayed on the x-axis, so it only moved left or right.') : null ]),
      explain:'The vertex moved from (0, 0) to ('+num(dx)+', '+num(dy)+'): '+ans(mv(dx,dy))+'.' }; }
  };
  return { build:K.builder(GEN) }; }

function makeIneq(PFX){
  /* ================= QUESTION GENERATOR: linear inequalities (2026-12-13, TEKS A.5B, A.2H, A.3D) =================
     Solve ax + b < c (a > 0), solve when you divide by a negative, write an inequality from a story, name the inequality a white graph
     shows (dashed or solid line, shaded above or below), and pick the point that is a solution. Solved answers are checked by testing
     many x values against the original; graphs by testing points; points by plugging in. Wrong choices: the sign not flipped (or flipped
     when it shouldn't be), < and ≤ mixed up, a step done the wrong way, dashed and solid mixed up, shaded side read backwards, a point on a
     dashed line. */
  var K=algKit(PFX), num=K.num, eq=K.eq, ans=K.ans, C=K.C, pick=K.pick, ri=K.ri, nz=K.nz, MINUS=K.MINUS;
  var LT='&lt;', OPS=[LT,'>','≤','≥'], FLIP={'&lt;':'>','>':LT,'≤':'≥','≥':'≤'}, STRICT={'&lt;':'≤','>':'≥','≤':LT,'≥':'>'};   /* < is written &lt; in HTML */
  function test(op,l,r){ return op===LT? l<r-1e-9 : op==='>'? l>r+1e-9 : op==='≤'? l<=r+1e-9 : l>=r-1e-9; }
  function X(op,v,why){ return C('x '+op+' '+num(v),{op:op,v:v},why); }
  function solveCheck(a,b,op,c){ return function(v){ for(var t=-30;t<=30;t+=0.5) if(test(op,a*t+b,c)!==test(v.op,t,v.v)) return false; return true; }; }
  function lhs(a,b){ return Math.random()<0.75||!b? K.coef(a)+'x'+K.sgn(b) : num(b)+(a<0?' '+MINUS+' '+(a===-1?'':-a):' + '+(a===1?'':a))+'x'; }
  function lin(m,d,b){ return 'y '+'{op}'+' '+K.coef(m,d)+'x'+K.sgn(b); }
  var GEN={
  inSolve:function(){ var a=ri(2,9), s=ri(-9,9), b=nz(-15,15), c=a*s+b, op=pick(OPS);
    var right=X(op,s), alt=(c+b)/a, flip=Math.random()<0.5, op2=flip? FLIP[op] : STRICT[op];
    var whyOp=flip? 'You divided by '+a+', a positive number, so the sign stays '+op+'.' : op+' and '+op2+' are different: keep the same sign the problem has.';
    var w= alt===Math.round(alt)&&alt!==s? [alt,(b>0?'Subtract ':'Add ')+Math.abs(b)+' on both sides first: '+num(c)+(b>0?' − ':' + ')+Math.abs(b)+' = '+num(c-b)+'.'] :
      s!==0&&Math.random()<0.6? [-s,'Check the sign: '+num(c-b)+' ÷ '+a+' = '+num(s)+'.'] : [s+pick([1,-1]),num(c-b)+' ÷ '+a+' = '+num(s)+'.'];
    return { topic:'Solve', prompt:'Solve. '+eq(K.coef(a)+'x'+K.sgn(b)+' '+op+' '+num(c)), data:{}, check:solveCheck(a,b,op,c),
      choices:[ right, X(op2,s,whyOp), X(op,w[0],w[1]), X(op2,w[0],w[1]+' '+whyOp) ],   /* two signs × two numbers, so the choices themselves don't point at the answer */
      explain:(b>0?'Subtract ':'Add ')+Math.abs(b)+': '+a+'x '+op+' '+num(c-b)+'. Divide by '+a+' (positive, so the sign stays): '+ans('x '+op+' '+num(s))+'.' }; },
  inFlip:function(){ var a=-ri(1,9), s=ri(-9,9), b=nz(-15,15), c=a*s+b, op=pick(OPS); if(a===-1&&Math.random()<0.5) a=-ri(2,9), c=a*s+b;
    var right=X(FLIP[op],s), L=lhs(a,b);
    return { topic:'Flip the sign', prompt:'Solve. '+eq(L+' '+op+' '+num(c)), data:{}, check:solveCheck(a,b,op,c),
      choices:K.out(right,[ X(op,s,'You divided by '+num(a)+', a negative number, so flip the sign: '+op+' becomes '+FLIP[op]+'.'), s!==0? X(FLIP[op],-s,'Check the sign: '+num(c-b)+' ÷ '+num(a)+' = '+num(s)+'.') : null,
        s!==0? X(op,-s,'Dividing by a negative flips the sign: '+op+' becomes '+FLIP[op]+'. And '+num(c-b)+' ÷ '+num(a)+' = '+num(s)+'.') : null, X(STRICT[FLIP[op]],s,'Flip '+op+' to '+FLIP[op]+', not '+STRICT[FLIP[op]]+'.') ]),
      explain:(b>0?'Subtract ':'Add ')+Math.abs(b)+': '+(a===-1?MINUS:num(a))+'x '+op+' '+num(c-b)+'. Divide by '+num(a)+'. It’s negative, so flip the sign: '+ans('x '+FLIP[op]+' '+num(s))+'.' }; },
  inStory:function(){ var T=pick([
      ['Tickets cost ${A} each. You have ${C}. Which shows how many tickets, t, you can buy?','t','≤',0],
      ['A box can hold at most {C} pounds. Each book weighs {A} pounds. Which shows how many books, b, fit?','b','≤',0],
      ['You need at least {C} points. Each level gives {A} points. Which shows how many levels, n, you need?','n','≥',0],
      ['You have ${B} saved and add ${A} each week. You want at least ${C}. Which shows the weeks, w?','w','≥',1],
      ['A phone plan costs ${B} plus ${A} per gig. You can spend at most ${C}. Which shows the gigs, g?','g','≤',1],
      ['You have {B} points and earn {A} more per round. You need more than {C}. Which shows the rounds, r?','r','>',1] ]);
    var A=ri(3,9), B=T[3]? ri(2,6)*5 : 0, n0=ri(4,12), C0=B+A*n0, v=T[1], op=T[2];   /* the total comes out exactly, so ≥ and > (or ≤ and <) give different answers */
    if(B&&(op==='≥'?Math.ceil((C0-A)/B):Math.floor((C0-A)/B))===n0) return null;   /* the swapped choice would work for the same whole numbers */
    function S(a,o,b,c,why){ var h=(b? b+' + '+a+v : a+v)+' '+o+' '+c; return C(eq(h),{a:a,o:o,b:b,c:c},why); }
    var words=op==='≤'?'at most':op==='≥'?'at least':'more than';
    return { topic:'Word problems', prompt:T[0].replace('{A}',A).replace('{B}',B).replace('{C}',C0), data:{},
      check:function(x){ return x.a===A&&x.o===op&&x.b===B&&x.c===C0; },
      choices:K.out(S(A,op,B,C0),[ S(A,FLIP[op],B,C0,'It has to be '+words+' '+C0+', and “'+words+'” is '+op+'.'), S(A,STRICT[op],B,C0,'It has to be '+words+' '+C0+', and “'+words+'” is '+op+'.'),
        B? S(B,op,A,C0,'The amount that repeats ('+A+' each time) goes with '+v+'. The '+B+' is added once.') : S(C0,op,0,A,'Each '+v+' is '+A+', so '+A+v+' is the total. It has to be '+words+' '+C0+'.'),
        B? S(A,op,0,C0,'Don’t forget the '+B+' you start with.') : null ]),
      explain:'Each one adds '+A+', so the total is '+(B?B+' + ':'')+A+v+'. “'+words+'” means '+op+': '+ans(eq((B?B+' + ':'')+A+v+' '+op+' '+C0)) }; },
  inGraph:function(){ var Ms=[[1,1],[-1,1],[2,1],[-2,1],[3,1],[-3,1],[1,2],[-1,2]], M=pick(Ms), m=M[0]/M[1], b=ri(-3,3), op=pick(OPS);
    var f=function(x){ return m*x+b; }, strict=op===LT||op==='>', above=op==='>'||op==='≥';
    function L(o,mm,why){ return C(lin(mm[0],mm[1],b).replace('{op}',o),{op:o,m:mm[0]/mm[1],b:b},why); }
    var vis=K.grid({ under:function(X,Y){ var pts=[], x0=-6, x1=6, edge=above?6.5:-6.5;
        /* bend the edge where the line really leaves the grid (y = -6.5 or 6.5); clamping only the two ends tilted the shading off the line */
        var xs=[x0,(-6.5-b)/m,(6.5-b)/m,x1].filter(function(x){ return x>=x0&&x<=x1; }).sort(function(p,q){ return p-q; });
        xs.forEach(function(x){ pts.push(X(x)+','+Y(Math.max(-6.5,Math.min(6.5,f(x))))); });
        pts.push(X(x1)+','+Y(edge)); pts.push(X(x0)+','+Y(edge));
        return '<polygon points="'+pts.join(' ')+'" fill="#3DE0FF" fill-opacity="0.28"/>'; },
      top:function(X,Y){ return K.curve(f,X,Y,'stroke="#FF4B4B" stroke-width="6"'+(strict?' stroke-dasharray="14 12"':'')); } },'Shaded inequality graph');
    return { topic:'From a graph', prompt:'Which inequality does the graph show?', visual:vis, data:{},
      check:function(v){ if(Math.abs(v.m-m)>1e-9||v.b!==b) return false; for(var x=-3;x<=3;x++) for(var d=-2;d<=2;d++){ var y=f(x)+d; if(test(v.op,y,v.m*x+v.b)!==test(op,y,f(x))) return false; } return true; },
      choices:Math.random()<0.5? [L(op,M), L(FLIP[op],M,'The shading is '+(above?'above':'below')+' the line, so y is '+(above?'greater':'less')+'.'), L(op,[-M[0],M[1]],'Check the slope: the line goes '+(m>0?'up':'down')+' from left to right.'),
          L(FLIP[op],[-M[0],M[1]],'Check the slope: the line goes '+(m>0?'up':'down')+' from left to right. And it is shaded '+(above?'above':'below')+' the line.')] :
        K.out(L(op,M),[ L(STRICT[op],M,strict?'The line is dashed, so points on it don’t count: '+op+', not '+STRICT[op]+'.':'The line is solid, so points on it count: '+op+', not '+STRICT[op]+'.'),
        L(FLIP[op],M,'The shading is '+(above?'above':'below')+' the line, so y is '+(above?'greater':'less')+'.'), L(STRICT[FLIP[op]],M,'Shaded '+(above?'above':'below')+' with a '+(strict?'dashed':'solid')+' line: '+op+'.') ]),
      explain:(strict?'Dashed line: &lt; or >. ':'Solid line: ≤ or ≥. ')+'Shaded '+(above?'above':'below')+': y is '+(above?'greater':'less')+'. '+ans(L(op,M).html) }; },
  inPoint:function(){ var m=nz(-3,3), b=ri(-4,4), op=pick(OPS), f=function(x){ return m*x+b; }, strict=op===LT||op==='>';
    var ok=function(p){ return test(op,p[1],f(p[0])); }, good=null, bad=[], on=null, tries=0;
    while((!good||bad.length<3)&&tries++<200){ var p=[ri(-5,5),ri(-6,6)]; if(Math.abs(p[1]-f(p[0]))<1e-9){ if(strict&&!on) on=p; else if(!strict&&!good) good=p; continue; }
      if(ok(p)){ if(!good) good=p; } else if(bad.length<3&&!bad.some(function(q){ return q[0]===p[0]&&q[1]===p[1]; })) bad.push(p); }
    if(!good||bad.length<3) return null;
    function P(p,why){ return C(K.pt(p[0],p[1]),{x:p[0],y:p[1]},why); }
    function why(p){ return 'Plug it in: '+num(p[1])+' '+op+' '+num(f(p[0]))+' is false.'; }
    var cand=bad.map(function(p){ return P(p,why(p)); }); if(on) cand[0]=P(on,'It’s on the line: '+num(on[1])+' = '+num(f(on[0]))+', and '+op+' doesn’t count equal.');
    return { topic:'Solution points', prompt:'Which point is a solution of '+eq(lin(m,1,b).replace('{op}',op))+'?', data:{},
      check:function(v){ return test(op,v.y,f(v.x)); },
      choices:K.out(P(good),cand),
      explain:'Plug in '+K.pt(good[0],good[1])+': '+num(good[1])+' '+op+' '+num(f(good[0]))+' is true. '+ans(K.pt(good[0],good[1])) }; }
  };
  return { build:K.builder(GEN) }; }

function makeSeq(PFX){
  /* ================= QUESTION GENERATOR: arithmetic and geometric sequences (2026-12-13, TEKS A.12C, A.12D) =================
     What comes next, the rule (add or multiply), a term from f(n) = a + d(n − 1) or f(n) = a·r⁽ⁿ⁻¹⁾, and the formula that fits a list.
     Every answer is checked against the terms. Wrong choices: adding when it multiplies, a step too far, n used instead of n − 1, the first
     term and the step swapped. */
  var K=algKit(PFX), num=K.num, eq=K.eq, ans=K.ans, C=K.C, pick=K.pick, ri=K.ri, nz=K.nz, MINUS=K.MINUS, sup=K.sup;
  function seq(){ var geo=Math.random()<0.4, a, d, t=[];
    if(geo){ var r=pick([2,2,3,-2,0.5]); a= r===0.5? pick([16,32,48,64,80,96]) : pick([1,2,3,4,5]); for(var i=0;i<5;i++) t.push(a*Math.pow(r,i)); d=r; }
    else { a=ri(-10,20); d=nz(-9,9); if(Math.abs(d)===1) d*=ri(2,9); for(i=0;i<5;i++) t.push(a+d*i); }
    return { geo:geo, a:a, d:d, t:t, list:t.slice(0,4).map(num).join(', ')+', …' }; }
  function ruleTxt(geo,d){ return geo? (d===0.5? 'Divide by 2' : 'Multiply by '+num(d)) : (d>0? 'Add '+d : 'Subtract '+(-d)); }
  function fTxt(geo,a,d){ return geo? 'f(n) = '+num(a)+'('+(d===0.5?K.frac(1,2):num(d))+')'+sup('n − 1') : 'f(n) = '+num(a)+K.sgn(d)+'(n − 1)'; }
  var GEN={
  sqNext:function(){ var S=seq(), t=S.t, nx=t[4], last=t[3], step=t[3]-t[2];
    function V(v,why){ return C(num(v),{v:v},why); }
    return { topic:'What comes next', prompt:'What comes next? '+eq(S.list), data:{}, check:function(v){ return v.v===nx; },
      choices:K.out(V(nx),[ S.geo? V(last+step,'It doesn’t add the same amount. It '+(S.d===0.5?'divides by 2':'multiplies by '+num(S.d))+' each time.') : V(last+2*S.d,'That skips a term. '+(S.d>0?'Add '+S.d:'Subtract '+(-S.d))+' once.'),
        S.geo? V(nx*S.d,'That’s two steps. '+(S.d===0.5?'Divide by 2':'Multiply by '+num(S.d))+' once.') : V(last+3*S.d,'That adds the whole jump from the first term. Take one step: '+(S.d>0?'add '+S.d:'subtract '+(-S.d))+'.'),
        V(nx+(nx>0?1:-1)*pick([1,2]),'Find the step from one term to the next, then use it once more.'), !S.geo? V(last+S.d+(S.d>0?1:-1),'Each step is '+num(S.d)+': '+num(last)+K.sgn(S.d)+' = '+num(nx)+'.') : V(-nx,'Check the sign of the next term.') ]),
      explain:(S.geo? (S.d===0.5?'Each term is half the one before':'Each term is '+num(S.d)+' times the one before') : 'Each term '+(S.d>0?'adds '+S.d:'subtracts '+(-S.d)))+': '+ans(num(nx))+'.' }; },
  sqRule:function(){ var S=seq(), t=S.t;
    function R(geo,d,why){ return C(ruleTxt(geo,d),{g:geo,d:d},why); }
    var diff=t[1]-t[0];
    return { topic:'Find the rule', prompt:'What is the rule? '+eq(S.list), data:{},
      check:function(v){ for(var i=1;i<4;i++){ var w=v.g? t[i-1]*v.d : t[i-1]+v.d; if(Math.abs(w-t[i])>1e-9) return false; } return true; },
      choices:K.out(R(S.geo,S.d),[ S.geo? R(false,diff,'Check the next step: '+num(t[1])+' to '+num(t[2])+' isn’t '+(diff>0?'+':MINUS)+Math.abs(diff)+'. It multiplies.') : R(true,2,'It adds the same amount each time. It doesn’t multiply.'),
        S.geo? R(true,S.d===0.5?2:S.d===-2?2:S.d+1,'Divide a term by the one before it: '+num(t[1])+' ÷ '+num(t[0])+'.') : R(false,-S.d,'Check the direction: the terms '+(S.d>0?'go up':'go down')+'.'),
        S.geo? R(false,t[2]-t[1],'Check every step: it doesn’t add the same amount.') : R(false,S.d+(S.d>0?1:-1),'Subtract a term from the next one: '+num(t[1])+' − '+(t[0]<0?'('+num(t[0])+')':num(t[0]))+' = '+num(S.d)+'.'),
        !S.geo&&Math.abs(S.d)<=4? R(true,Math.abs(S.d),'Check: '+num(t[0])+' × '+Math.abs(S.d)+' isn’t '+num(t[1])+'. It adds.') : null ]),
      explain:'The same step takes each term to the next: '+num(t[0])+' to '+num(t[1])+', then '+num(t[1])+' to '+num(t[2])+'. '+ans(ruleTxt(S.geo,S.d)) }; },
  sqTerm:function(){ var geo=Math.random()<0.35, a, d, n, f;
    if(geo){ a=ri(1,5); d=pick([2,3]); n=ri(3,5); f=function(k){ return a*Math.pow(d,k-1); }; }
    else { a=nz(-10,20); d=nz(-9,9); n=ri(6,20); if(Math.abs(d)<2) return null; f=function(k){ return a+d*(k-1); }; }
    var right=f(n); function V(v,why){ return C(num(v),{v:v},why); }
    var cand= geo? [ V(a*Math.pow(d,n),'Use n − 1 = '+(n-1)+' as the exponent, not '+n+'.'), V(Math.pow(a*d,n-1),'Do the power first: '+d+sup(n-1)+', then multiply by '+a+'.'), V(a*d*(n-1),'(n − 1) is an exponent here, not something to multiply by.'), V(a*Math.pow(d,n-2),'One step short: the exponent is n − 1 = '+(n-1)+'.'), V(a+Math.pow(d,n-1),'Multiply '+a+' by '+d+sup(n-1)+'. Don’t add.') ]
      : [ V(a+d*n,'Use n − 1 = '+(n-1)+', not n.'), V(d+a*(n-1),'a = '+num(a)+' is the first term. d = '+num(d)+' multiplies (n − 1).'), V((a+d)*(n-1),'Multiply d by (n − 1) first, then add a.'), V(a-d*(n-1),'Check the sign of d.') ];
    return { topic:'Find a term', prompt:eq(fTxt(geo,a,d))+'. What is '+eq('f('+n+')')+'?', data:{}, check:function(v){ return v.v===right; },
      choices:K.out(V(right),cand),
      explain:geo? 'f('+n+') = '+a+'('+d+')'+sup(n-1)+' = '+a+' × '+Math.pow(d,n-1)+' = '+ans(num(right))+'.' : 'f('+n+') = '+num(a)+K.sgn(d)+'('+(n-1)+') = '+num(a)+K.sgn(d*(n-1))+' = '+ans(num(right))+'.' }; },
  sqWrite:function(){ var S=seq(); if(!S.a||S.geo&&S.d===0.5&&Math.random()<0.5) return null;   /* a first term of 0 makes 0 + 9(n − 1) and 9(n − 1) both right */
    var t=S.t, a=S.a, d=S.d;
    function F(geo,A,D,lin2,why){ var h= lin2? 'f(n) = '+num(A)+K.sgn(D)+'n' : fTxt(geo,A,D); return C(eq(h),{g:geo,a:A,d:D,l:!!lin2},why); }
    function val(v,n){ return v.g? v.a*Math.pow(v.d,n-1) : v.l? v.a+v.d*n : v.a+v.d*(n-1); }
    return { topic:'Write the formula', prompt:'Which formula fits '+eq(S.list)+'?', data:{},
      check:function(v){ for(var n=1;n<=4;n++) if(Math.abs(val(v,n)-t[n-1])>1e-9) return false; return true; },
      choices:K.out(F(S.geo,a,d),[ S.geo? F(false,a,d===0.5?t[1]-t[0]:d,0,'It multiplies each time, so it’s geometric: a·r'+sup('n − 1')+'.') : F(true,a,Math.abs(d)<=3?Math.abs(d)+1:2,0,'It adds the same amount each time, so it’s arithmetic: a + d(n − 1).'),
        S.geo? (d===0.5? F(true,a,2,0,'Each term is half the one before: r = ½.') : a!==d&&a!==1? F(true,d,a,0,'The first term is '+num(a)+'. It multiplies by '+num(d)+'.') : F(true,a,d===3?2:3,0,'Divide a term by the one before it: '+num(t[1])+' ÷ '+num(t[0])+' = '+num(d)+'.')) : (a!==d? F(false,d,a,0,'The first term is '+num(a)+'. It '+(d>0?'adds '+d:'subtracts '+(-d))+' each time.') : null),
        S.geo? F(true,a*d,d,0,'At n = 1 this gives '+num(a*d)+'. The first term is '+num(a)+'.') : F(false,a,d,1,'At n = 1 this gives '+num(a+d)+'. Use (n − 1) so n = 1 gives '+num(a)+'.'),
        !S.geo&&a+d!==0? F(false,a+d,d,0,'At n = 1 this gives '+num(a+d)+'. The first term is '+num(a)+'.') : null, !S.geo? F(false,a,-d,0,'Check the direction: it '+(d>0?'goes up':'goes down')+'.') : null ]),
      explain:(S.geo? 'It multiplies by '+(d===0.5?'½':num(d))+' each time, starting at '+num(a)+': ' : 'It '+(d>0?'adds ':'subtracts ')+Math.abs(d)+' each time, starting at '+num(a)+': ')+ans(eq(fTxt(S.geo,a,d))) }; }
  };
  return { build:K.builder(GEN) }; }

function makePoly(PFX){
  /* ================= QUESTION GENERATOR: adding, subtracting and multiplying polynomials (2026-12-13, TEKS A.10A, A.10B) =================
     Add two trinomials, subtract them, multiply a monomial by a polynomial, and multiply two binomials (with squares of a binomial mixed in).
     Every choice is a polynomial checked by its value at x = 2, 3 and 5. Wrong choices: a sign kept when subtracting, only the first term
     subtracted or multiplied, the middle term left out, x² and x combined, (x + p)² = x² + p². */
  var K=algKit(PFX), eq=K.eq, ans=K.ans, C=K.C, pick=K.pick, ri=K.ri, nz=K.nz;
  function ev(cs,x){ return cs.reduce(function(s,c){ return s*x+c; },0); }
  function P(cs,why){ var h=K.poly(cs); return C(eq(h),{cs:cs},why); }
  function checker(right){ return function(v){ return [2,3,5,-1].every(function(x){ return Math.abs(ev(v.cs,x)-ev(right,x))<1e-9; }); }; }
  function tri(){ return [nz(-6,6),nz(-9,9),nz(-9,9)]; }
  function par(cs){ return '('+K.poly(cs)+')'; }
  function plus(a,b){ return a+' + '+(b.charAt(0)===K.MINUS?'('+b+')':b); }          /* "8 + (−5)" */
  function minus(a,b){ return a+' − '+(b.charAt(0)===K.MINUS?'('+b+')':b); }
  var GEN={
  pyAdd:function(){ var p=tri(), q=tri(), s=[p[0]+q[0],p[1]+q[1],p[2]+q[2]]; if(!s[0]) return null;
    return { topic:'Adding', prompt:'Simplify. '+eq(par(p)+' + '+par(q)), data:{}, check:checker(s),
      choices:K.out(P(s),[ P([s[0],p[1]-q[1],s[2]],'Add the x terms with their signs: '+plus(K.poly([p[1],0]),K.poly([q[1],0]))+' = '+K.poly([s[1],0])+'.'),
        P([s[0],s[1],p[2]-q[2]],'Add the numbers with their signs: '+plus(K.num(p[2]),K.num(q[2]))+' = '+K.num(s[2])+'.'), P([s[0]+s[1],0,s[2]],'x² and x are not like terms. Only add x² with x² and x with x.'),
        P([s[1],s[0],s[2]],'Line up like terms: x² with x², x with x.') ]),
      explain:'Add like terms: x² with x², x with x, numbers with numbers. '+ans(eq(K.poly(s))) }; },
  pySub:function(){ var p=tri(), q=tri(), s=[p[0]-q[0],p[1]-q[1],p[2]-q[2]]; if(!s[0]) return null;
    return { topic:'Subtracting', prompt:'Simplify. '+eq(par(p)+' − '+par(q)), data:{}, check:checker(s),
      choices:K.out(P(s),[ P([p[0]+q[0],p[1]+q[1],p[2]+q[2]],'Subtracting changes the sign of every term in the second polynomial.'),
        P([s[0],p[1]+q[1],p[2]+q[2]],'The minus goes to every term in the parentheses, not just the first.'), P([-s[0],-s[1],-s[2]],'Order matters: it’s the first minus the second.'),
        P([s[0],s[1],p[2]+q[2]],'The minus goes to the last term too: '+minus(K.num(p[2]),K.num(q[2]))+' = '+K.num(s[2])+'.') ]),
      explain:'Change every sign in the second polynomial, then add like terms: '+ans(eq(K.poly(s))) }; },
  pyMono:function(){ var k=nz(-6,6), big=Math.random()<0.35, q= big? tri() : [nz(-9,9),nz(-9,9)], deg=q.length, r=q.map(function(c){ return k*c; }).concat([0]);
    if(Math.abs(k)===1) return null; var mono=K.poly([k,0]);
    var firstOnly=[k*q[0]].concat(q.slice(1)).concat([0]); firstOnly=q.length===2? [k*q[0],0,q[1]] : [k*q[0],0,q[1],q[2]];
    var sg=r.map(function(c,i){ return i===deg-1? -c : c; }), ad=[k+q[0]].concat(r.slice(1)), wS='Check the signs: '+mono+' times each term.', wA='Multiply the numbers in front: '+K.num(k)+' × '+(q[0]<0?'('+K.num(q[0])+')':q[0])+' = '+K.num(k*q[0])+'.';
    return { topic:'Monomial × polynomial', prompt:'Multiply. '+eq(mono+par(q)), data:{}, check:checker(r),
      choices:k+q[0]!==0&&k+q[0]!==k*q[0]&&Math.random()<0.6? [ P(r), P(sg,wS), P(ad,wA), P([ad[0]].concat(sg.slice(1)),wA+' '+wS) ] : K.out(P(r),[ P(firstOnly,'Multiply '+mono+' by every term in the parentheses.'), P(q.map(function(c){ return k*c; }),'x times x is x². Every power goes up by one.'),
        P(r.map(function(c,i){ return i===deg-1? -c : c; }),'Check the signs: '+mono+' times each term.'), P([k+q[0]].concat(r.slice(1)),'Multiply the numbers in front: '+K.num(k)+' × '+(q[0]<0?'('+K.num(q[0])+')':q[0])+' = '+K.num(k*q[0])+'.') ]),
      explain:'Multiply '+mono+' by every term: '+ans(eq(K.poly(r))) }; },
  pyBinom:function(){ var sq=Math.random()<0.2, a=!sq&&Math.random()<0.3? pick([2,3]) : 1, p=nz(-9,9), q=sq? p : nz(-9,9);
    var r=[a,a*q+p,p*q], lhs= sq? '(x'+K.sgn(p)+')²' : '('+(a===1?'':a)+'x'+K.sgn(p)+')(x'+K.sgn(q)+')';
    var cand= sq? [ P([1,0,p*p],'(x'+K.sgn(p)+')² means (x'+K.sgn(p)+')(x'+K.sgn(p)+'). Don’t forget the middle term '+K.poly([2*p,0])+'.'), P([1,p,p*p],'The middle term comes twice: '+plus(K.poly([p,0]),K.poly([p,0]))+' = '+K.poly([2*p,0])+'.'),
        P([1,2*p,-p*p],'A number times itself is positive: '+K.num(p)+' × '+(p<0?'('+K.num(p)+')':p)+' = '+p*p+'.'), P([1,0,2*p],'(x'+K.sgn(p)+')² means (x'+K.sgn(p)+')(x'+K.sgn(p)+'). Multiply it out.') ]
      : [ P([a,0,p*q],'Use FOIL: the outside and inside terms make the middle term.'), P([a,-(a*q+p),p*q],'Check the middle term: '+plus(K.poly([a*q,0]),K.poly([p,0]))+' = '+K.poly([a*q+p,0])+'.'),
        P([a,a*q+p,-p*q],'Check the sign of the last term: '+K.num(p)+' × '+(q<0?'('+K.num(q)+')':q)+' = '+K.num(p*q)+'.'), a===1? P([a,p*q,a*q+p],'Swapped: multiply '+K.num(p)+' and '+K.num(q)+' for the last term, add them for the middle.') : null,
        a>1? P([a,q+p,p*q],'The outside term is '+a+'x × '+K.num(q)+' = '+K.poly([a*q,0])+'.') : null ];
    return { topic:'Multiplying binomials', prompt:'Multiply. '+eq(lhs), data:{}, check:checker(r), choices:K.out(P(r),cand),
      explain:'Multiply every term by every term, then add like terms: '+ans(eq(K.poly(r))) }; }
  };
  return { build:K.builder(GEN) }; }

function makeLit(PFX){
  /* ================= QUESTION GENERATOR: literal equations (2026-12-13, TEKS A.12E) =================
     Solve a formula for one letter: one step (d = rt, A = lw, I = Prt, ...), two steps (P = 2l + 2w, y = mx + b, v = u + at, A = ½bh), and
     standard form to y = (Ax + By = C with numbers). Each choice is checked by plugging random numbers back into the formula. Wrong choices:
     multiplying instead of dividing, the fraction upside down, subtracting instead of dividing, undoing the steps in the wrong order, the
     sign not changed when a term moves across. */
  var K=algKit(PFX), eq=K.eq, ans=K.ans, C=K.C, pick=K.pick, ri=K.ri, nz=K.nz, num=K.num, fr=K.frac, MINUS=K.MINUS;
  function L(target,html,fn,why){ return C(eq(target+' = '+html),{fn:fn},why); }
  /* a choice is right when, for random values of the other letters, the target it gives makes the formula true */
  function litCheck(holds,vars,target){ return function(v){ for(var i=0;i<4;i++){ var s={}; vars.forEach(function(k){ s[k]=ri(2,9)+ri(1,9)/10; }); s[target]=v.fn(s);
      if(!isFinite(s[target])||!holds(s)) return false; } return true; }; }
  var ONE=[
    { f:'d = rt', t:'t', vars:['d','r'], holds:function(s){ return Math.abs(s.d-s.r*s.t)<1e-6; }, right:[fr('d','r'),function(s){ return s.d/s.r; }],
      wrong:[['dr',function(s){ return s.d*s.r; },'r multiplies t, so divide by r.'],[fr('r','d'),function(s){ return s.r/s.d; },'The fraction is upside down: d goes on top.'],['d − r',function(s){ return s.d-s.r; },'r multiplies t, so undo it by dividing, not subtracting.']] },
    { f:'A = LW', t:'W', vars:['A','L'], holds:function(s){ return Math.abs(s.A-s.L*s.W)<1e-6; }, right:[fr('A','L'),function(s){ return s.A/s.L; }],
      wrong:[['AL',function(s){ return s.A*s.L; },'L multiplies W, so divide by L.'],[fr('L','A'),function(s){ return s.L/s.A; },'The fraction is upside down: A goes on top.'],['A − L',function(s){ return s.A-s.L; },'L multiplies W, so divide, don’t subtract.']] },
    { f:'I = Prt', t:'P', vars:['I','r','t'], holds:function(s){ return Math.abs(s.I-s.P*s.r*s.t)<1e-6; }, right:[fr('I','rt'),function(s){ return s.I/(s.r*s.t); }],
      wrong:[['Irt',function(s){ return s.I*s.r*s.t; },'r and t multiply P, so divide by both.'],[fr('rt','I'),function(s){ return s.r*s.t/s.I; },'The fraction is upside down: I goes on top.'],['I − rt',function(s){ return s.I-s.r*s.t; },'rt multiplies P, so divide, don’t subtract.'],[fr('Ir','t'),function(s){ return s.I*s.r/s.t; },'Divide by both r and t.']] },
    { f:'P = 4s', t:'s', vars:['P'], holds:function(s){ return Math.abs(s.P-4*s.s)<1e-6; }, right:[fr('P','4'),function(s){ return s.P/4; }],
      wrong:[['4P',function(s){ return 4*s.P; },'4 multiplies s, so divide by 4.'],[fr('4','P'),function(s){ return 4/s.P; },'The fraction is upside down: P goes on top.'],['P − 4',function(s){ return s.P-4; },'4 multiplies s, so divide, don’t subtract.']] },
    { f:'y = x + b', t:'b', vars:['y','x'], holds:function(s){ return Math.abs(s.y-s.x-s.b)<1e-6; }, right:['y − x',function(s){ return s.y-s.x; }],
      wrong:[['y + x',function(s){ return s.y+s.x; },'x is added to b, so subtract it from both sides.'],['x − y',function(s){ return s.x-s.y; },'Subtract x from y: y − x.'],[fr('y','x'),function(s){ return s.y/s.x; },'x is added, not multiplied. Subtract it.']] },
    { f:'V = Bh', t:'h', vars:['V','B'], holds:function(s){ return Math.abs(s.V-s.B*s.h)<1e-6; }, right:[fr('V','B'),function(s){ return s.V/s.B; }],
      wrong:[['VB',function(s){ return s.V*s.B; },'B multiplies h, so divide by B.'],[fr('B','V'),function(s){ return s.B/s.V; },'The fraction is upside down: V goes on top.'],['V − B',function(s){ return s.V-s.B; },'B multiplies h, so divide, don’t subtract.']] },
    { f:'C = 2πr', t:'r', vars:['C'], holds:function(s){ return Math.abs(s.C-2*Math.PI*s.r)<1e-6; }, right:[fr('C','2π'),function(s){ return s.C/(2*Math.PI); }],
      wrong:[['2πC',function(s){ return 2*Math.PI*s.C; },'2π multiplies r, so divide by 2π.'],[fr('2π','C'),function(s){ return 2*Math.PI/s.C; },'The fraction is upside down: C goes on top.'],['C − 2π',function(s){ return s.C-2*Math.PI; },'2π multiplies r, so divide, don’t subtract.']] } ];
  var TWO=[
    { f:'P = 2L + 2W', t:'L', vars:['P','W'], holds:function(s){ return Math.abs(s.P-2*s.L-2*s.W)<1e-6; }, right:[fr('P − 2W','2'),function(s){ return (s.P-2*s.W)/2; }],
      wrong:[['P − 2W',function(s){ return s.P-2*s.W; },'That’s 2L. Divide by 2 too.'],[fr('P + 2W','2'),function(s){ return (s.P+2*s.W)/2; },'Subtract 2W to move it across.'],[fr('P','2')+' − 2W',function(s){ return s.P/2-2*s.W; },'Divide every term by 2: the 2W becomes W.'],[fr('P − W','2'),function(s){ return (s.P-s.W)/2; },'Subtract all of 2W, not just W.']] },
    { f:'y = mx + b', t:'x', vars:['y','m','b'], holds:function(s){ return Math.abs(s.y-s.m*s.x-s.b)<1e-6; }, right:[fr('y − b','m'),function(s){ return (s.y-s.b)/s.m; }],
      wrong:[[fr('y + b','m'),function(s){ return (s.y+s.b)/s.m; },'Subtract b to move it across.'],[fr('y','m')+' − b',function(s){ return s.y/s.m-s.b; },'Subtract b first, then divide all of y − b by m.'],['m(y − b)',function(s){ return s.m*(s.y-s.b); },'m multiplies x, so divide by m.'],[fr('m','y − b'),function(s){ return s.m/(s.y-s.b); },'The fraction is upside down.']] },
    { f:'y = mx + b', t:'m', vars:['y','x','b'], holds:function(s){ return Math.abs(s.y-s.m*s.x-s.b)<1e-6; }, right:[fr('y − b','x'),function(s){ return (s.y-s.b)/s.x; }],
      wrong:[[fr('y + b','x'),function(s){ return (s.y+s.b)/s.x; },'Subtract b to move it across.'],[fr('y','x')+' − b',function(s){ return s.y/s.x-s.b; },'Subtract b first, then divide all of y − b by x.'],['x(y − b)',function(s){ return s.x*(s.y-s.b); },'x multiplies m, so divide by x.']] },
    { f:'v = u + at', t:'a', vars:['v','u','t'], holds:function(s){ return Math.abs(s.v-s.u-s.a*s.t)<1e-6; }, right:[fr('v − u','t'),function(s){ return (s.v-s.u)/s.t; }],
      wrong:[[fr('v + u','t'),function(s){ return (s.v+s.u)/s.t; },'Subtract u to move it across.'],[fr('v','t')+' − u',function(s){ return s.v/s.t-s.u; },'Subtract u first, then divide all of v − u by t.'],['t(v − u)',function(s){ return s.t*(s.v-s.u); },'t multiplies a, so divide by t.']] },
    { f:'A = '+fr('1','2')+'bh', t:'h', vars:['A','b'], holds:function(s){ return Math.abs(s.A-0.5*s.b*s.h)<1e-6; }, right:[fr('2A','b'),function(s){ return 2*s.A/s.b; }],
      wrong:[[fr('A','2b'),function(s){ return s.A/(2*s.b); },'Undo ½ by multiplying by 2, not dividing.'],[fr('A','b'),function(s){ return s.A/s.b; },'Don’t forget the ½: multiply A by 2.'],['2Ab',function(s){ return 2*s.A*s.b; },'b multiplies h, so divide by b.']] },
    { f:'y = mx + b', t:'b', vars:['y','m','x'], holds:function(s){ return Math.abs(s.y-s.m*s.x-s.b)<1e-6; }, right:['y − mx',function(s){ return s.y-s.m*s.x; }],
      wrong:[['y + mx',function(s){ return s.y+s.m*s.x; },'mx is added to b, so subtract it.'],['mx − y',function(s){ return s.m*s.x-s.y; },'Subtract mx from y: y − mx.'],[fr('y','mx'),function(s){ return s.y/(s.m*s.x); },'mx is added, not multiplied. Subtract it.']] } ];
  function fromBank(bank,topic){ var F=pick(bank), right=L(F.t,F.right[0],F.right[1]);
    return { topic:topic, prompt:'Solve for '+F.t+'. '+eq(F.f), data:{}, check:litCheck(F.holds,F.vars,F.t),
      choices:K.out(right,F.wrong.map(function(w){ return L(F.t,w[0],w[1],w[2]); })),
      explain:'Undo what is done to '+F.t+', in reverse order: '+ans(right.html) }; }
  function line(m,k){ return 'y = '+(m===1?'':m===-1?MINUS:num(m))+'x'+K.sgn(k); }
  var GEN={
  ltOne:function(){ return fromBank(ONE,'One step'); },
  ltTwo:function(){ return fromBank(TWO,'Two steps'); },
  ltStd:function(){ var B=nz(-5,5), m=nz(-4,4), k=ri(-6,6); if(B===1&&Math.random()<0.6) B=pick([2,3,4,-2,-3]); var A=-m*B, Cc=k*B; if(!A) return null;
    function Y(mm,kk,why){ return C(eq(line(mm,kk)),{m:mm,k:kk},why); }
    var lhs=K.poly([A,0]).replace(' + 0','')+(B>0?' + ':' '+MINUS+' ')+(Math.abs(B)===1?'':Math.abs(B))+'y';
    return { topic:'Solve for y', prompt:'Solve for y. '+eq(lhs+' = '+num(Cc)), data:{},
      check:function(v){ return [0,1,2,-3].every(function(x){ return Math.abs(A*x+B*(v.m*x+v.k)-Cc)<1e-9; }); },
      choices:K.out(Y(m,k),[ Y(-m,k,'Moving '+K.poly([A,0]).replace(' + 0','')+' across changes its sign.'), Math.abs(B)!==1? Y(-A,k,'Divide every term by '+num(B)+', the x term too.') : Y(m,-k,'Check the sign: '+num(Cc)+' ÷ '+num(B)+' = '+num(k)+'.'),
        Math.abs(B)!==1&&Cc!==k? Y(m,Cc,'Divide every term by '+num(B)+', the number too.') : Y(-m,-k,'Move the x term across, then divide everything by '+num(B)+'.'), k? Y(m,-k,'Check the sign: '+num(Cc)+' ÷ '+num(B)+' = '+num(k)+'.') : null ]),
      explain:'Move the x term across, then divide every term by '+num(B)+': '+ans(eq(line(m,k))) }; }
  };
  return { build:K.builder(GEN) }; }

function g8Kit(PFX){
  /* Shared picture helpers for the 8th grade sets added 2026-12-13 (pyth, vol, real, angle). Pictures are drawn white (data-light). */
  var K=algKit(PFX), FONT=' font-family="Inter,sans-serif" font-weight="800"';
  K.card=function(body,label){ return '<svg class="'+PFX+'-graph" width="380" height="380" viewBox="0 0 380 380" data-light="1" role="img" aria-label="'+label+'"><rect x="0" y="0" width="380" height="380" rx="14" fill="#FFFFFF"/>'+body+'</svg>'; };
  K.txt=function(x,y,s,size,fill,anchor){ return '<text x="'+(+x).toFixed(1)+'" y="'+(+y).toFixed(1)+'" text-anchor="'+(anchor||'middle')+'" font-size="'+(size||28)+'" fill="'+(fill||'#1C2130')+'"'+FONT+'>'+s+'</text>'; };
  K.ln=function(a,b,stroke,w,dash){ return '<line x1="'+a[0].toFixed(1)+'" y1="'+a[1].toFixed(1)+'" x2="'+b[0].toFixed(1)+'" y2="'+b[1].toFixed(1)+'" stroke="'+(stroke||'#1C2130')+'" stroke-width="'+(w||4)+'"'+(dash?' stroke-dasharray="10 8"':'')+' stroke-linecap="round"/>'; };
  K.poly2=function(pts,fill,stroke){ return '<polygon points="'+pts.map(function(p){ return p[0].toFixed(1)+','+p[1].toFixed(1); }).join(' ')+'" fill="'+(fill||'#DCEBFF')+'" stroke="'+(stroke||'#1C2130')+'" stroke-width="4" stroke-linejoin="round"/>'; };
  K.unit=function(v){ var l=Math.hypot(v[0],v[1])||1; return [v[0]/l,v[1]/l]; };
  K.deg=function(n){ return n+'°'; };
  return K; }

function makePyth(PFX){
/* ================= QUESTION GENERATOR: the Pythagorean theorem (2026-12-13, TEKS 8.7C, 8.7D, 8.6C) =================
Find the hypotenuse, find a leg, pick the side lengths that make a right triangle, and the distance between two points on a grid.
Wrong choices: adding the legs, stopping at c² (no square root), adding when it should subtract, a miscounted leg. */
var K=g8Kit(PFX), C=K.C, pick=K.pick, ri=K.ri, sup=K.sup, ans=K.ans;
var TRIPLES=[[3,4,5],[6,8,10],[5,12,13],[8,15,17],[9,12,15],[7,24,25],[12,16,20],[15,20,25],[10,24,26],[20,21,29],[12,35,37],[9,40,41]];
function V(n,why){ return C(''+n,{n:n},why); }
/* right triangle picture: right angle bottom left, labels on each side */
function tri(h,v,labH,labV,labC){ var s=Math.min(270/h,250/v), W=h*s, H=v*s, x0=(380-W)/2+10, y0=(380+H)/2;
  var A=[x0,y0], B=[x0+W,y0], Cc=[x0,y0-H], b='';
  b+=K.poly2([A,B,Cc]);
  b+='<path d="M'+(x0+20)+' '+y0+' V'+(y0-20)+' H'+x0+'" fill="none" stroke="#1C2130" stroke-width="3"/>';
  b+=K.txt(x0+W/2,y0+34,labH,28);
  b+=K.txt(x0-12,y0-H/2+10,labV,28,null,'end');
  var n=K.unit([H,-W]); b+=K.txt(x0+W/2+n[0]*22,y0-H/2+n[1]*22+10,labC,28,'#C81E1E','start');
  return K.card(b,'Right triangle with legs '+labH+' and '+labV+' and hypotenuse '+labC); }
function sides(){ var t=pick(TRIPLES), flip=Math.random()<0.5; return { a:flip?t[1]:t[0], b:flip?t[0]:t[1], c:t[2] }; }
function sqrtTxt(n){ var r=Math.round(Math.sqrt(n)); return r*r===n? ''+r : '√'+n; }
var GEN={
pyHyp:function(){ var T=sides(), a=T.a, b=T.b, c=T.c;
  return { topic:'Find the hypotenuse', prompt:'Find the hypotenuse.', visual:tri(a,b,''+a,''+b,'x'), data:{}, check:function(v){ return v.n===c; },
    choices:K.out(V(c),[ V(a+b,'Don’t add the legs. Square them: '+a+sup(2)+' + '+b+sup(2)+' = '+(c*c)+', then √'+(c*c)+' = '+c+'.'),
      V(c*c,'That’s x'+sup(2)+'. Take the square root: √'+(c*c)+' = '+c+'.'),
      V(Math.abs(b-a)||c+1,'The hypotenuse is the longest side: '+a+sup(2)+' + '+b+sup(2)+' = '+(c*c)+'.'),
      V(c+1,'Check: '+a+sup(2)+' + '+b+sup(2)+' = '+(c*c)+', and √'+(c*c)+' = '+c+'.') ]),
    explain:a+sup(2)+' + '+b+sup(2)+' = '+(a*a)+' + '+(b*b)+' = '+(c*c)+', so x = √'+(c*c)+' = '+ans(''+c)+'.' }; },
pyLeg:function(){ var T=sides(), a=T.a, b=T.b, c=T.c, plusRoot=Math.round(Math.sqrt(c*c+a*a));
  return { topic:'Find a leg', prompt:'Find the missing leg.', visual:tri(a,b,''+a,'x',''+c), data:{}, check:function(v){ return v.n===b; },
    choices:K.out(V(b),[ V(c-a,'Don’t subtract the sides. Subtract the squares: '+c+sup(2)+' − '+a+sup(2)+' = '+(b*b)+'.'),
      V(b*b,'That’s x'+sup(2)+'. Take the square root: √'+(b*b)+' = '+b+'.'),
      V(plusRoot,'The hypotenuse is the longest side, so subtract: '+c+sup(2)+' − '+a+sup(2)+' = '+(b*b)+'.'),
      V(c+a,'The leg is shorter than the hypotenuse: '+c+sup(2)+' − '+a+sup(2)+' = '+(b*b)+'.') ]),
    explain:c+sup(2)+' − '+a+sup(2)+' = '+(c*c)+' − '+(a*a)+' = '+(b*b)+', so x = √'+(b*b)+' = '+ans(''+b)+'.' }; },
pyRight:function(){ var t=pick(TRIPLES), a=t[0], b=t[1], c=t[2];
  function S(x,y,z,why){ return C(x+', '+y+', '+z,{s:[x,y,z]},why); }
  function chk(x,y,z){ return x+sup(2)+' + '+y+sup(2)+' = '+(x*x+y*y)+', but '+z+sup(2)+' = '+(z*z)+'.'; }
  var u=pick(TRIPLES.filter(function(q){ return q!==t; }));
  return { topic:'Is it a right triangle?', prompt:'Which side lengths make a right triangle?', data:{},
    check:function(v){ var s=v.s; return s[0]*s[0]+s[1]*s[1]===s[2]*s[2]; },
    choices:K.out(S(a,b,c),[ S(a,b,c+1,chk(a,b,c+1)), S(a,b,a+b,'Add the squares, not the sides: '+chk(a,b,a+b)), S(u[0]+1,u[1],u[2],chk(u[0]+1,u[1],u[2])),
      S(u[0],u[1]+1,u[2]+1,chk(u[0],u[1]+1,u[2]+1)) ]),
    explain:'Check a'+sup(2)+' + b'+sup(2)+' = c'+sup(2)+' with the longest side as c: '+a+sup(2)+' + '+b+sup(2)+' = '+(c*c)+' = '+c+sup(2)+'. '+ans(a+', '+b+', '+c) }; },
pyDist:function(){ var dx, dy;
  if(Math.random()<0.5){ var t=pick([[3,4],[4,3],[6,8],[8,6]]); dx=t[0]; dy=t[1]; } else { dx=ri(1,7); dy=ri(1,7); if(dx===dy) return null; }
  if(dx>10||dy>10) return null;
  var x1=ri(-6,6-dx), y1=ri(-6,6-dy), sx=Math.random()<0.5, x2=x1+dx, y2=y1+dy; if(sx){ var tmp=y1; y1=y2; y2=tmp; }
  var d2=dx*dx+dy*dy;
  function D(txt,sq,why){ return C(txt,{d2:sq},why); }
  var vis=K.grid(function(X,Y){ var h='<line x1="'+X(x1)+'" y1="'+Y(y1)+'" x2="'+X(x2)+'" y2="'+Y(y1)+'" stroke="#9BA5B8" stroke-width="3" stroke-dasharray="8 6"/>'+
      '<line x1="'+X(x2)+'" y1="'+Y(y1)+'" x2="'+X(x2)+'" y2="'+Y(y2)+'" stroke="#9BA5B8" stroke-width="3" stroke-dasharray="8 6"/>'+
      '<line x1="'+X(x1)+'" y1="'+Y(y1)+'" x2="'+X(x2)+'" y2="'+Y(y2)+'" stroke="#FF4B4B" stroke-width="5"/>';
    [[x1,y1],[x2,y2]].forEach(function(p){ h+='<circle cx="'+X(p[0])+'" cy="'+Y(p[1])+'" r="9" fill="#FF4B4B" stroke="#fff" stroke-width="3"/>'; });
    return h; },'Two points on a grid joined by a red segment');
  return { topic:'Distance on a grid', prompt:'How long is the red segment?', visual:vis, data:{}, check:function(v){ return v.d2===d2; },
    choices:K.out(D(sqrtTxt(d2),d2),[ D(''+(dx+dy),(dx+dy)*(dx+dy),'Use a'+sup(2)+' + b'+sup(2)+' = c'+sup(2)+': '+dx+sup(2)+' + '+dy+sup(2)+' = '+d2+'.'),
      D(''+d2,d2*d2,'That’s c'+sup(2)+'. Take the square root of '+d2+'.'),
      D(sqrtTxt((dx+1)*(dx+1)+dy*dy),(dx+1)*(dx+1)+dy*dy,'Count the squares again: the legs are '+dx+' and '+dy+'.'),
      D(sqrtTxt(Math.abs(dx*dx-dy*dy)),Math.abs(dx*dx-dy*dy),'Add the squares, don’t subtract: '+dx+sup(2)+' + '+dy+sup(2)+' = '+d2+'.') ]),
    explain:'The legs are '+dx+' and '+dy+': '+dx+sup(2)+' + '+dy+sup(2)+' = '+d2+', so the length is '+ans(sqrtTxt(d2))+'.' }; }
};
return { build:K.builder(GEN) }; }

function makeVol(PFX){
/* ================= QUESTION GENERATOR: volume of cylinders, cones and spheres (2026-12-13, TEKS 8.6A, 8.6B, 8.7A) =================
Answers stay in terms of π. Wrong choices: 2r instead of r², forgetting the ⅓ for a cone, using 4 instead of 4/3, squaring instead of cubing,
using the diameter as the radius. */
var K=g8Kit(PFX), C=K.C, pick=K.pick, ri=K.ri, sup=K.sup, ans=K.ans, frac=K.frac;
function P(n,why){ return n>0&&n===Math.round(n)? C(n+'π',{n:n},why) : null; }
var BLUE='#DCEBFF', INK='#1C2130';
function lbl(r,useD){ return useD? 'd = '+(2*r) : 'r = '+r; }
function cylPic(r,h,useD){ var w=Math.min(90,36+r*10), H=Math.min(220,60+h*16), cx=160, top=190-H/2, bot=190+H/2, ry=w*0.32, b='';
  b+='<path d="M'+(cx-w)+' '+top+' V'+bot+' A'+w+' '+ry+' 0 0 0 '+(cx+w)+' '+bot+' V'+top+'" fill="'+BLUE+'" stroke="'+INK+'" stroke-width="4"/>';
  b+='<ellipse cx="'+cx+'" cy="'+top+'" rx="'+w+'" ry="'+ry+'" fill="#EEF5FF" stroke="'+INK+'" stroke-width="4"/>';
  b+='<path d="M'+(cx-w)+' '+bot+' A'+w+' '+ry+' 0 0 1 '+(cx+w)+' '+bot+'" fill="none" stroke="'+INK+'" stroke-width="3" stroke-dasharray="8 7"/>';
  b+=useD? K.ln([cx-w,top],[cx+w,top],'#C81E1E',4) : K.ln([cx,top],[cx+w,top],'#C81E1E',4);
  b+=K.txt(useD?cx:cx+w/2,top-ry-10,lbl(r,useD),26,'#C81E1E');
  b+=K.ln([cx+w+22,top],[cx+w+22,bot],'#3B4252',3)+K.txt(cx+w+30,190+9,'h = '+h,26,null,'start');
  return K.card(b,'Cylinder with '+lbl(r,useD)+' and height '+h); }
function conePic(r,h,useD){ var w=Math.min(120,44+r*12), H=Math.min(230,70+h*14), cx=170, apex=190-H/2, bot=190+H/2, ry=w*0.3, b='';
  b+='<path d="M'+(cx-w)+' '+bot+' L'+cx+' '+apex+' L'+(cx+w)+' '+bot+' A'+w+' '+ry+' 0 0 1 '+(cx-w)+' '+bot+'" fill="'+BLUE+'" stroke="'+INK+'" stroke-width="4" stroke-linejoin="round"/>';
  b+='<path d="M'+(cx-w)+' '+bot+' A'+w+' '+ry+' 0 0 1 '+(cx+w)+' '+bot+'" fill="none" stroke="'+INK+'" stroke-width="3" stroke-dasharray="8 7"/>';
  b+=K.ln([cx,apex],[cx,bot],'#3B4252',3,true)+'<path d="M'+cx+' '+(bot-16)+' H'+(cx+16)+' V'+bot+'" fill="none" stroke="#3B4252" stroke-width="2"/>';
  b+=useD? K.ln([cx-w,bot],[cx+w,bot],'#C81E1E',4) : K.ln([cx,bot],[cx+w,bot],'#C81E1E',4);
  b+=K.txt(useD?cx:cx+w/2,bot+ry+32,lbl(r,useD),26,'#C81E1E');
  b+=K.txt(cx+w*0.55+14,190-10,'h = '+h,26,null,'start');
  return K.card(b,'Cone with '+lbl(r,useD)+' and height '+h); }
function spherePic(r,useD){ var R=120, cx=190, cy=190, b='';
  b+='<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="'+BLUE+'" stroke="'+INK+'" stroke-width="4"/>';
  b+='<path d="M'+(cx-R)+' '+cy+' A'+R+' '+(R*0.28)+' 0 0 0 '+(cx+R)+' '+cy+'" fill="none" stroke="'+INK+'" stroke-width="3"/>';
  b+='<path d="M'+(cx-R)+' '+cy+' A'+R+' '+(R*0.28)+' 0 0 1 '+(cx+R)+' '+cy+'" fill="none" stroke="'+INK+'" stroke-width="3" stroke-dasharray="8 7"/>';
  b+=useD? K.ln([cx-R,cy],[cx+R,cy],'#C81E1E',4) : K.ln([cx,cy],[cx+R,cy],'#C81E1E',4);
  b+='<circle cx="'+cx+'" cy="'+cy+'" r="5" fill="'+INK+'"/>'+K.txt(useD?cx:cx+R/2,cy-46,lbl(r,useD),26,'#C81E1E');
  return K.card(b,'Sphere with '+lbl(r,useD)); }
var PROMPT='Find the volume. Leave π in it.';
function cyl(useD){ var r=ri(2,6), h=ri(2,10), v=r*r*h;
  var cand=[ P(2*r*h,'r'+sup(2)+' means r × r, not 2 × r: '+r+' × '+r+' = '+(r*r)+'.'), P(r*h,'Square the radius: V = πr'+sup(2)+'h.'),
    P(v/3,'That’s a cone. A cylinder is V = πr'+sup(2)+'h, with no ⅓.'), P(r*h*h,'Square r, not h: V = πr'+sup(2)+'h.') ];
  if(useD) cand.push(P(4*v,'Use the radius: half of '+(2*r)+' is '+r+'.'));
  return { topic:'Cylinders', prompt:PROMPT, visual:cylPic(r,h,useD), data:{}, check:function(o){ return o.n===v; }, choices:K.out(P(v),cand),
    explain:(useD?'r = '+(2*r)+' ÷ 2 = '+r+'. ':'')+'V = πr'+sup(2)+'h = π × '+(r*r)+' × '+h+' = '+ans(v+'π') }; }
function cone(useD){ var r=ri(2,6), h=ri(2,12); if((r*r*h)%3) return null; var v=r*r*h/3;
  var cand=[ P(r*r*h,'A cone is ⅓ of a cylinder: V = ⅓πr'+sup(2)+'h.'), P(r*h/3,'Square the radius: '+r+' × '+r+' = '+(r*r)+'.'),
    P(2*r*h/3,'r'+sup(2)+' means r × r, not 2 × r.'), P(r*r*h/2,'Use ⅓, not ½: V = ⅓πr'+sup(2)+'h.'), P(r*h*h/3,'Square r, not h.') ];
  if(useD) cand.push(P(4*v,'Use the radius: half of '+(2*r)+' is '+r+'.'));
  return { topic:'Cones', prompt:PROMPT, visual:conePic(r,h,useD), data:{}, check:function(o){ return o.n===v; }, choices:K.out(P(v),cand),
    explain:(useD?'r = '+(2*r)+' ÷ 2 = '+r+'. ':'')+'V = ⅓πr'+sup(2)+'h = ⅓ × '+(r*r)+' × '+h+' × π = '+ans(v+'π') }; }
function sphere(useD){ var r=pick([3,6,9]); if(useD&&r===9) return null; var v=4*r*r*r/3;
  var cand=[ P(4*r*r*r,'Multiply by 4/3, not 4: V = (4/3)πr'+sup(3)+'.'), P(4*r*r/3,'Cube the radius: '+r+sup(3)+' = '+(r*r*r)+'.'),
    P(r*r*r,'Don’t forget the 4/3: V = (4/3)πr'+sup(3)+'.'), P(4*r*r,'That’s the surface area. Volume is (4/3)πr'+sup(3)+'.') ];
  if(useD) cand.push(P(4*8*r*r*r/3,'Use the radius: half of '+(2*r)+' is '+r+'.'));
  return { topic:'Spheres', prompt:PROMPT, visual:spherePic(r,useD), data:{}, check:function(o){ return o.n===v; }, choices:K.out(P(v),cand),
    explain:(useD?'r = '+(2*r)+' ÷ 2 = '+r+'. ':'')+'V = (4/3)πr'+sup(3)+' = (4/3) × '+(r*r*r)+' × π = '+ans(v+'π') }; }
var GEN={
  vlCyl:function(){ return cyl(false); },
  vlCone:function(){ return cone(false); },
  vlSphere:function(){ return sphere(false); },
  vlDiam:function(){ var q=pick([cyl,cone,sphere])(true); if(q) q.topic='Given the diameter'; return q; }
};
return { build:K.builder(GEN) }; }

function makeReal(PFX){
/* ================= QUESTION GENERATOR: real numbers and scientific notation (2026-12-13, TEKS 8.2A, 8.2B, 8.2C, 8.2D) =================
Pick the irrational (or rational) number, order three numbers, write a number in scientific notation and back to standard form.
Wrong choices: a repeating decimal called irrational, √ of a perfect square called irrational, a first number of 10 or more,
the exponent off by one, the wrong sign on the exponent. */
var K=g8Kit(PFX), C=K.C, pick=K.pick, ri=K.ri, sup=K.sup, ans=K.ans, frac=K.frac, num=K.num, shuffle=K.shuffle, MINUS=K.MINUS;
function nonSquare(lo,hi){ var n; do{ n=ri(lo,hi); }while(Math.round(Math.sqrt(n))*Math.round(Math.sqrt(n))===n); return n; }
var RAT=[
  function(){ var r=ri(2,12); return { h:'√'+(r*r), why:'√'+(r*r)+' = '+r+', a whole number, so it’s rational.' }; },
  function(){ var q=pick([3,4,5,8]), p=ri(1,q-1); return { h:frac(p,q), why:'A fraction of two integers is rational.' }; },
  function(){ return { h:pick(['0.25','0.6','1.75','3.2']), why:'A decimal that ends is rational.' }; },
  function(){ var d=pick(['1','3','6']); return { h:'0.'+d+d+d+'…', why:'A repeating decimal is rational.' }; },
  function(){ return { h:MINUS+ri(2,15), why:'Integers are rational.' }; } ];
var IRR=[
  function(){ var n=nonSquare(2,99); return { h:'√'+n, why:n+' isn’t a perfect square, so √'+n+' is irrational.' }; },
  function(){ return { h:'π', why:'π never ends or repeats, so it’s irrational.' }; } ];
/* order: digits for one decimal place */
function fmt1(x){ return (Math.round(x*10)/10).toFixed(1); }
/* scientific notation: value = D × 10^s with D an integer of 1 or 2 digits */
function sciTxt(m,e){ return m+' × 10'+sup(num(e)); }
function stdTxt(D,s){ var d=''+D;
  if(s>=0){ d=d+new Array(s+1).join('0'); return d.replace(/\B(?=(\d{3})+(?!\d))/g,','); }
  var k=d.length+s; return k>0? d.slice(0,k)+'.'+d.slice(k) : '0.'+new Array(-k+1).join('0')+d; }
function mant(D){ var d=''+D; return d.length>1? d[0]+'.'+d.slice(1) : d; }
function pickNum(){ var D= Math.random()<0.3? ri(2,9) : ri(1,9)*10+ri(1,9), big=Math.random()<0.55, e= big? ri(3,7) : -ri(2,5);
  return { D:D, len:(''+D).length, e:e, s:e-(''+D).length+1 }; }
var GEN={
rlIrr:function(){ var irr=Math.random()<0.6, R=[], seen={};
  var right= irr? pick(IRR)() : pick(RAT)(), pool= irr? RAT : IRR;
  var cands=[]; for(var i=0;i<8;i++){ var o=pool[i%pool.length](); cands.push(C(o.h,{irr:!irr},irr? o.why : o.why)); }
  var rc=C(right.h,{irr:irr},'');
  return { topic:'Rational or irrational', prompt:irr? 'Which number is irrational?' : 'Which number is rational?', data:{}, check:function(v){ return v.irr===irr; },
    choices:K.out(rc,cands), explain:right.why+' '+ans(right.h) }; },
rlOrder:function(){ var n=ri(2,9), m=nonSquare(n*n+1,(n+1)*(n+1)-1), q=pick([2,3,4,5]), p=n*q+ri(1,q-1), dec=n+ri(1,9)/10;
  var items=[ {h:'√'+m, v:Math.sqrt(m), w:'√'+m+' ≈ '+Math.sqrt(m).toFixed(2)}, {h:frac(p,q), v:p/q, w:p+'/'+q+' ≈ '+(p/q).toFixed(2)}, {h:fmt1(dec), v:dec, w:fmt1(dec)} ];
  if(n===3&&Math.random()<0.5) items[2]={h:'π', v:Math.PI, w:'π ≈ 3.14'};
  for(var i=0;i<3;i++) for(var j=i+1;j<3;j++) if(Math.abs(items[i].v-items[j].v)<0.04) return null;
  var sorted=items.slice().sort(function(a,b){ return a.v-b.v; }), est='Estimate each: '+items.map(function(o){ return o.w; }).join(', ')+'.';
  function O(arr,why){ return C(arr.map(function(o){ return o.h; }).join(', '),{o:arr.map(function(o){ return o.v; })},why); }
  var perms=[[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].map(function(p){ return O(p.map(function(k){ return sorted[k]; }),est); });
  return { topic:'Order numbers', prompt:'Order from least to greatest.', data:{},
    check:function(v){ return v.o[0]<v.o[1]&&v.o[1]<v.o[2]; }, choices:K.out(O(sorted),perms),
    explain:est+' '+ans(sorted.map(function(o){ return o.h; }).join(', ')) }; },
rlSci:function(){ var N=pickNum(), m=mant(N.D), e=N.e, std=stdTxt(N.D,N.s);
  function S(mm,ee,DD,ok,why){ return C(sciTxt(mm,ee),{k:DD+'|'+ee+'|'+ok},why); }
  var right=N.D+'|'+e+'|1', move=Math.abs(e);
  var cand=[ S(m,e>0?e-1:e+1,N.D,1,'Count the places the decimal point moves: '+move+'.'), S(m,-e,N.D,1,e>0?'A big number has a positive exponent.':'A small number has a negative exponent.'),
    S(m,e>0?e+1:e-1,N.D,1,'Count the places the decimal point moves: '+move+'.') ];
  if(N.len>1) cand.push(S(''+N.D,e-1,N.D,0,'The first number must be at least 1 and less than 10: '+m+'.'));
  return { topic:'Scientific notation', prompt:'Write '+std+' in scientific notation.', data:{}, check:function(v){ return v.k===right; },
    choices:K.out(S(m,e,N.D,1),cand), explain:'Move the decimal point '+move+' place'+(move>1?'s':'')+(e>0?' left':' right')+' to get '+m+': '+ans(sciTxt(m,e)) }; },
rlStd:function(){ var N=pickNum(), m=mant(N.D), e=N.e, move=Math.abs(e);
  function S(s,why){ return C(stdTxt(N.D,s),{s:s},why); }
  return { topic:'Standard form', prompt:'Write '+sciTxt(m,e)+' in standard form.', data:{}, check:function(v){ return v.s===N.s; },
    choices:K.out(S(N.s),[ S(N.s-1,'Move the decimal point '+move+' places, not '+Math.abs(e-1)+'.'), S(N.s+1,'Move the decimal point '+move+' places, not '+Math.abs(e+1)+'.'),
      S(-N.s-2*(N.len-1),e>0?'A positive exponent makes a big number. Move the point right.':'A negative exponent makes a small number. Move the point left.') ]),
    explain:'Move the decimal point '+move+' place'+(move>1?'s':'')+(e>0?' right':' left')+': '+ans(stdTxt(N.D,N.s)) }; }
};
return { build:K.builder(GEN) }; }

function makeAngle(PFX){
/* ================= QUESTION GENERATOR: angle relationships (2026-12-13, TEKS 8.8D) =================
Triangle sum, exterior angle of a triangle, parallel lines cut by a transversal (find the angle, name the pair).
Pictures are drawn to scale on a white card. Wrong choices: 360° instead of 180°, the adjacent interior angle, equal when it's supplementary. */
var K=g8Kit(PFX), C=K.C, pick=K.pick, ri=K.ri, ans=K.ans, deg=K.deg;
function V(n,why){ return n>0&&n<360? C(deg(n),{n:n},why) : null; }
/* triangle with base angles A (left) and B (right), scaled into the card */
function triPts(A,B){ var ta=Math.tan(A*Math.PI/180), tb=Math.tan(B*Math.PI/180), hx=tb/(ta+tb), hy=ta*tb/(ta+tb);
  var p=[[0,0],[1,0],[hx,hy]], xs=p.map(function(q){ return q[0]; }), ys=p.map(function(q){ return q[1]; }),
    minx=Math.min.apply(0,xs), maxx=Math.max.apply(0,xs), maxy=Math.max.apply(0,ys), s=Math.min(260/(maxx-minx),240/maxy), ox=190-(minx+maxx)/2*s, oy=190+maxy*s/2+10;
  return p.map(function(q){ return [ox+q[0]*s, oy-q[1]*s]; }); }
function far(u,v,cap){ var a=Math.acos(Math.max(-1,Math.min(1,u[0]*v[0]+u[1]*v[1]))); return Math.max(40,Math.min(cap||90,34/Math.sin(a/2)+6)); }
function inLabel(P,Q,R,s,col){ var u=K.unit([Q[0]-P[0],Q[1]-P[1]]), v=K.unit([R[0]-P[0],R[1]-P[1]]), b=K.unit([u[0]+v[0],u[1]+v[1]]), d=far(u,v);
  return K.txt(P[0]+b[0]*d,P[1]+b[1]*d+9,s,26,col||'#1C2130'); }
function arc(P,Q,R,r){ var a1=Math.atan2(Q[1]-P[1],Q[0]-P[0]), a2=Math.atan2(R[1]-P[1],R[0]-P[0]), d=a2-a1; while(d<=-Math.PI) d+=2*Math.PI; while(d>Math.PI) d-=2*Math.PI;
  var s=[P[0]+r*Math.cos(a1),P[1]+r*Math.sin(a1)], e=[P[0]+r*Math.cos(a2),P[1]+r*Math.sin(a2)];
  return '<path d="M'+s[0].toFixed(1)+' '+s[1].toFixed(1)+' A'+r+' '+r+' 0 0 '+(d>0?1:0)+' '+e[0].toFixed(1)+' '+e[1].toFixed(1)+'" fill="none" stroke="#3B4252" stroke-width="3"/>'; }
/* parallel lines: angle t (degrees, acute) between the transversal and the lines; lean right or left */
function parPic(t,lean,marks){ var yT=135, yB=255, dx=(yB-yT)/Math.tan(t*Math.PI/180)*(lean?1:-1), xT=190+dx/2, xB=190-dx/2, b='';
  b+=K.ln([24,yT],[356,yT],'#1C2130',4)+K.ln([24,yB],[356,yB],'#1C2130',4);
  b+='<path d="M330 '+(yT-9)+' l12 9 l-12 9 M330 '+(yB-9)+' l12 9 l-12 9" fill="none" stroke="#1C2130" stroke-width="3"/>';
  var up=K.unit([xT-xB,yT-yB]), ext=110;
  b+=K.ln([xB-up[0]*ext,yB-up[1]*ext],[xT+up[0]*ext,yT+up[1]*ext],'#2F6FE0',4);
  /* angle k: 1 above-left, 2 above-right, 3 below-left, 4 below-right at the top; 5-8 the same at the bottom */
  Object.keys(marks).forEach(function(k){ var n=+k, P= n<=4? [xT,yT] : [xB,yB], i=(n-1)%4, h= i%2? [1,0] : [-1,0], v= i<2? up : [-up[0],-up[1]],
    bis=K.unit([h[0]+v[0],h[1]+v[1]]), d=Math.max(far(h,v,62),marks[k].length>2?52:40);
    b+=K.txt(P[0]+bis[0]*d,P[1]+bis[1]*d+9,marks[k],marks[k].length>2?26:24,marks[k]==='x'?'#C81E1E':'#1C2130'); });
  return K.card(b,'Two parallel lines cut by a transversal'); }
/* acute angles: with a right lean, 2 3 6 7 are acute */
function isAcute(n,lean){ var i=(n-1)%4; return lean? (i===1||i===2) : (i===0||i===3); }
var PAIRS={ corr:{name:'Corresponding',l:[[1,5],[2,6],[3,7],[4,8]],eq:true}, ai:{name:'Alt. interior',l:[[3,6],[4,5]],eq:true}, ae:{name:'Alt. exterior',l:[[1,8],[2,7]],eq:true},
  vert:{name:'Vertical',l:[[1,4],[2,3],[5,8],[6,7]],eq:true}, ss:{name:'Same-side int.',l:[[3,5],[4,6]],eq:false}, lin:{name:'Linear pair',l:[[1,2],[3,4],[5,6],[7,8],[1,3],[2,4],[5,7],[6,8]],eq:false} };
/* Triangle sum wrong answers. Two slips, each going either way: one angle used twice (180 - 2A and 180 - 2B sit on opposite
   sides of x) or a slip in the ones, and a subtraction that is off by ten. The answer, each slip and both slips together make
   four numbers with no pattern that points at the right one. Some questions trade one for a bigger or smaller classic mistake.
   up(): most x are near 60, so the slips lean toward 60 or "pick the one nearest 60" would win.
   Half the questions use the ones slip: 180 - 2A is always even, so on its own it would give away every odd x. */
function triChoices(A,B,X){ var up=function(){ return (X<60)===(Math.random()<0.7); }, t=up()? 10 : -10, high=up(),
    twice= high? Math.min(A,B) : Math.max(A,B), d=180-2*twice-X,
    both='Subtract both angles: 180° − '+A+'° − '+B+'°.', check='Check the subtraction: 180° − '+(A+B)+'°.', dbl='That uses '+twice+'° twice. '+both;
  if(!d||Math.abs(d)===10||Math.random()<0.5){ d=pick(X%2? [2,4,6] : [1,3,5])*(high? 1 : -1); dbl=check; }
  if(X+d+t<10) t=10;
  var w=K.shuffle([ V(X+t,check), V(X+d,dbl), V(X+d+t,check) ]);
  if(Math.random()<0.4){ var big=pick([true,false]), c= big? pick([ V(A+B,'The three angles add to 180°, so subtract: 180° − '+(A+B)+'°.'), V(180-A,both), V(180-B,both) ])
      : pick([ V(90-A,'A triangle’s angles add to 180°, not 90°.'), V(90-B,'A triangle’s angles add to 180°, not 90°.'), V(Math.abs(A-B),'Add the two angles, then subtract from 180°: 180° − '+(A+B)+'°.') ]);
    if(c&&c.val.n>=10&&(big? c.val.n>X : c.val.n<X)&&!w.some(function(o){ return o&&o.key===c.key; })) w[0]=c; }
  return [V(X)].concat(w); }
var GEN={
agTri:function(){ var A=ri(40,80), B=ri(40,85), X=180-A-B; if(X<40) return null;
  var p=triPts(A,B), order=[[0,1,2,A],[1,0,2,B],[2,0,1,X]], b=K.poly2(p);
  b+=inLabel(p[0],p[1],p[2],deg(A))+inLabel(p[1],p[0],p[2],deg(B))+inLabel(p[2],p[0],p[1],'x','#C81E1E');
  return { topic:'Triangle sum', prompt:'Find x.', visual:K.card(b,'Triangle with angles '+A+'°, '+B+'° and x'), data:{}, check:function(v){ return v.n===X; },
    choices:triChoices(A,B,X),
    explain:'The angles of a triangle add to 180°: 180° − '+A+'° − '+B+'° = '+ans(deg(X)) }; },
agExt:function(){ var A=ri(35,75), B=ri(45,100), Cc=180-A-B; if(Cc<35) return null; var E=180-B, back=Math.random()<0.4;
  var p=triPts(A,B), b=K.poly2(p), xe=[p[1][0]+90,p[1][1]];
  b+=K.ln(p[1],xe,'#1C2130',4)+arc(p[1],xe,p[2],30);
  var u=K.unit([p[2][0]-p[1][0],p[2][1]-p[1][1]]), bis=K.unit([u[0]+1,u[1]]);
  var extLab= back? deg(E) : 'x', cLab= back? 'x' : deg(Cc);
  b+=K.txt(p[1][0]+bis[0]*52,p[1][1]+bis[1]*52+9,extLab,26,back?'#1C2130':'#C81E1E');
  b+=inLabel(p[0],p[1],p[2],deg(A))+inLabel(p[2],p[0],p[1],cLab,back?'#C81E1E':'#1C2130');
  var vis=K.card(b,'Triangle with one side extended to make an exterior angle');
  if(!back) return { topic:'Exterior angles', prompt:'Find the exterior angle x.', visual:vis, data:{}, check:function(v){ return v.n===E; },
    choices:K.out(V(E),[ V(B,'That’s the inside angle next to x. The exterior angle equals the two far angles added.'), V(Math.abs(A-Cc),'Add the two far angles: '+A+'° + '+Cc+'°.'),
      V(180-A,'Use both far angles: '+A+'° + '+Cc+'°.'), V(360-E,'The exterior angle equals the two far angles added: '+A+'° + '+Cc+'°.') ]),
    explain:'An exterior angle equals the two far inside angles added: '+A+'° + '+Cc+'° = '+ans(deg(E)) };
  return { topic:'Exterior angles', prompt:'Find x.', visual:vis, data:{}, check:function(v){ return v.n===Cc; },
    choices:K.out(V(Cc),[ V(E+A,'The exterior angle is the sum: '+E+'° = '+A+'° + x, so subtract.'), V(180-E,'That’s the inside angle next to the exterior angle.'), V(180-A,'Use the exterior angle: '+E+'° − '+A+'°.'), V(180-E-A,'The exterior angle '+E+'° equals '+A+'° + x.') ]),
    explain:'The exterior angle equals the two far inside angles added: '+E+'° − '+A+'° = '+ans(deg(Cc)) }; },
agPar:function(){ var t=ri(9,16)*5, lean=Math.random()<0.5, g=ri(1,8), m; do{ m=ri(1,8); }while(m===g);
  var gv= isAcute(g,lean)? t : 180-t, xv= isAcute(m,lean)? t : 180-t, same= gv===xv, marks={}; marks[g]=deg(gv); marks[m]='x';
  var kind=null; Object.keys(PAIRS).forEach(function(k){ PAIRS[k].l.forEach(function(pr){ if((pr[0]===g&&pr[1]===m)||(pr[0]===m&&pr[1]===g)) kind=PAIRS[k].name; }); });
  if(!kind) kind= same? 'equal angles' : 'angles that add to 180°';
  var why= same? 'These angles are equal ('+kind.toLowerCase()+').' : 'These angles add to 180°, so subtract: 180° − '+gv+'°.';
  return { topic:'Parallel lines', prompt:'The black lines are parallel. Find x.', visual:parPic(t,lean,marks), data:{}, check:function(v){ return v.n===xv; },
    choices:K.out(V(xv),[ V(same?180-gv:gv,why), V(360-gv,'Angles on a straight line add to 180°, not 360°.'), V(Math.abs(90-gv),why), V(same?gv+10:180-gv+10,why) ]),
    explain:(same? 'x matches '+gv+'° ('+kind.toLowerCase()+').' : 'x and '+gv+'° add to 180°.')+' x = '+ans(deg(xv)) }; },
agName:function(){ var keys=['corr','ai','ae','vert','ss'], k=pick(keys), pr=pick(PAIRS[k].l), t=ri(10,15)*5, lean=Math.random()<0.5, marks={}; for(var n=1;n<=8;n++) marks[n]=''+n;
  var HINT={ corr:'Corresponding angles sit in the same spot at each crossing.', ai:'Alternate interior angles are between the lines, on opposite sides of the transversal.',
    ae:'Alternate exterior angles are outside the lines, on opposite sides of the transversal.', vert:'Vertical angles are across from each other at the same crossing.', ss:'Same-side interior angles are between the lines, on the same side of the transversal.' };
  var FULL={ corr:'corresponding', ai:'alternate interior', ae:'alternate exterior', vert:'vertical', ss:'same-side interior' };
  function N(kk){ return C(PAIRS[kk].name,{k:kk},HINT[k]+' Angles '+pr[0]+' and '+pr[1]+' are '+FULL[k]+'.'); }
  return { topic:'Name the angle pair', prompt:'Angles '+pr[0]+' and '+pr[1]+' are…', visual:parPic(t,lean,marks), data:{}, check:function(v){ return v.k===k; },
    choices:K.out(N(k),keys.filter(function(kk){ return kk!==k; }).map(N)), explain:HINT[k]+' '+ans(PAIRS[k].name) }; }
};
return { build:K.builder(GEN) }; }

var SETS={
  /* whole: one mixed set of facts 0–12; links can't pick single fact groups (Kody, 2026-10-30). The groups stay so the end screen shows which tables need work */
  mult:{ name:'Multiplication facts', make:makeMult, big:true, whole:true, topics:[['f03','Facts 0–3',['Facts 0–3'],1],['f46','Facts 4–6',['Facts 4–6'],2],['f79','Facts 7–9',['Facts 7–9'],3],['f1012','Facts 10–12',['Facts 10–12'],2]] },
  /* 'yint' was its own topic until 2026-10-19, when Kody merged it into 'slope'; alias keeps old links and saves working */
  slope:{ name:'Slope-intercept form', make:makeLinear, alias:{yint:'slope'}, topics:[['write','Write the equation',['siBuild']],['slope','Find slope or y-intercept',['siSlope','siYInt']],['graph','Read a graph',['graphSlope','graphYInt','graphXInt']]] },
  point:{ name:'Point-slope form', make:makeLinear, topics:[['write','Write the equation',['psWrite']],['point','Find the point',['psPoint']],['slope','Find the slope',['psSlope']]] },
  hoy:{ name:'HOY & VUX', make:makeLinear, topics:[['describe','Describe the line',['hvType']],['graph','Match the graph',['hvGraph']],['slope','Find the slope',['slopeHV']]] },
  shift:{ name:'Linear transformations', make:makeShift, topics:[['vs','Vertical shifts',['vDescribe','vWrite','newYInt']],['hs','Horizontal shifts',['hDescribe','hWrite']],['gr','Graphs',['graphEq','graphHow','graphH']],['ne','New equations',['eqV','eqH','eqCompare','slopeStays']],['st','Stretches & compressions',['stDescribe','stWrite','stGraph']],['fl','Reflections',['flDescribe','flGraph','flStmt']],['af','All together: a·f(x) + d',['adStmt','adNew','adWrite','adGraph']]] },
  func:{ name:'Functions', make:makeFunc, topics:[['points','Ordered pairs',['fnPoints']],['table','Tables',['fnTable']],['map','Mapping diagrams',['fnMap']],['graph','Graphs',['fnGraph']]] },
  int:{ name:'Integers', make:makeInt, big:true, topics:[['add','Adding',['intAdd']],['sub','Subtracting',['intSub']],['mult','Multiplying',['intMul']]] },
  sq:{ name:'Squares & roots', make:makeSq, big:true, topics:[['square','Squaring',['sqSquare']],['root','Square roots',['sqRoot']],['neg','Negatives',['sqNeg']],['est','Estimating roots',['sqEst']]] },
  plot0:{ name:'Graphing y = mx', make:makePlot0, topics:[['match','Pick the line',['plotMatch']],['eq','Write the equation',['plotEq']]] },
  plot:{ name:'Graphing y = mx + b', make:makePlotB, topics:[['match','Pick the line',['plotMatch']],['eq','Write the equation',['plotEq']]] },
  fam:{ name:'Function families', make:makeFam, topics:[['eq','From the equation',['famEq']],['graph','From the graph',['famGraph']]] },
  fslope:{ name:'Finding slope', make:makeFindSlope, topics:[['pts','From two points',['fsPoints']],['graph','From a graph',['fsGraph']],['table','From a table',['fsTable']],['eq','From an equation',['fsEq']]] },
  stdform:{ name:'Standard form', make:makeStdForm, topics:[['x','x-intercept',['sfX']],['y','y-intercept',['sfY']]] },
  slide:{ name:'Slide and Slice', make:makeSlideSlice, topics:[['slide','Slide',['ssSlide']],['slice','Slice',['ssSlice']],['both','Both steps',['ssBoth']],['slope','Find the slope',['ssSlope']]] },
  perp:{ name:'Parallel & perpendicular', make:makeParPerp, topics:[['par','Parallel slopes',['ppPar']],['perp','Perpendicular slopes',['ppPerp']],['pair','Spot the pair',['ppPair']]] },
  solve:{ name:'Solving equations', make:makeSolve, topics:[['two','Two-step',['slTwo']],['dist','Distributing',['slDist']],['both','Both sides',['slBoth']],['comb','Combine like terms',['slCombine']]] },
  evalf:{ name:'Evaluating functions', make:makeEvalF, topics:[['eq','From an equation',['efLin']],['sq','With x²',['efSq']],['graph','From a graph',['efGraph']],['table','From a table',['efTable']]] },
  /* added 2026-11-17 (Kody's overnight pick) */
  dr:{ name:'Domain & range', make:makeDomRng, topics:[['pts','Pairs and tables',['drPairs','drTable','drMap']],['graph','From a graph',['drSeg','drDots']],['story','Word problems',['drStory']],['ends','Open & closed ends',['drEnds'],2],['stop','Graphs that stop',['drStop'],2]] },
  rate:{ name:'Rate of change', make:makeRoc, topics:[['table','From a table',['rcTable']],['graph','From a graph',['rcGraph']],['story','Word problems',['rcStory']],['compare','Compare rates',['rcCompare']]] },
  icpt:{ name:'Intercepts', make:makeIcpt, topics:[['graph','From a graph',['icGraph']],['table','From a table',['icTable']],['eq','From y = mx + b',['icEq']],['mean','What it means',['icMean']]] },
  /* added 2026-11-30 (Kody): read the point where two lines cross, and how many solutions from a graph or from two y = mx + b equations */
  sys:{ name:'Systems of equations', make:makeSys, topics:[['point','Point of intersection',['sysPoint'],2],['graph','Solutions from a graph',['sysGraph']],['eq','Solutions from equations',['sysEq']],['std','Standard form first',['sysStd'],2],['write','Write the system',['sysWrite'],2]] },
  /* added 2026-12-04 (Kody): Grade 8 skills practice. Transformations on the coordinate plane, with the (x, y) → rules as their own topic */
  xform:{ name:'Transformations', make:makeXform, topics:[['trans','Translations',['xfTrans']],['refl','Reflections',['xfRefl']],['rot','Rotations',['xfRot']],['dil','Dilations',['xfDil']],['rule','Transformation rules',['xfRule','xfName','xfPic'],2]] },
  /* proportional (y = kx) or not, from tables, graphs, equations and word problems */
  prop:{ name:'Proportional or not', make:makeProp, topics:[['table','From a table',['prTable']],['graph','From a graph',['prLine','prPick']],['eq','From an equation',['prEq']],['story','Word problems',['prStory']]] },
  /* added 2026-12-04 (Kody): division facts, one mixed set like multiplication; the groups (by the number you divide by) feed the end-screen table */
  div:{ name:'Division facts', make:makeDiv, big:true, whole:true, topics:[['d13','Divide by 1–3',['Divide by 1–3'],1],['d46','Divide by 4–6',['Divide by 4–6'],2],['d79','Divide by 7–9',['Divide by 7–9'],3],['d1012','Divide by 10–12',['Divide by 10–12'],2]] },
  /* added 2026-12-05 (Kody): Find b, first built for Saturday School's Knockout room. Write y = mx + b through a point */
  fb:{ name:'Find b', make:makeFindB, topics:[['point','Slope and a point',['fbPoint']],['table','From a table',['fbTable']],['par','Parallel through a point',['fbPar']],['perp','Perpendicular through a point',['fbPerp']]] },
  /* added 2026-12-05 (Kody's picks from the Algebra 1 TEKS): exponent rules (A.11B), factoring (A.10E/F), solving quadratics (A.8A) */
  expo:{ name:'Exponent rules', make:makeExpo, topics:[['prod','Multiplying powers',['exProd']],['quot','Dividing powers',['exQuot']],['pow','Power of a power',['exPow']],['zero','Zero & negative exponents',['exZero']]] },
  factor:{ name:'Factoring', make:makeFactor, topics:[['tri','x² + bx + c',['fcTri'],2],['gcf','Greatest common factor',['fcGcf']],['dos','Difference of squares',['fcDos']],['lead','ax² + bx + c',['fcLead']]] },
  quad:{ name:'Solving quadratics', make:makeQuad, topics:[['zero','Zero product',['qdZero']],['root','Square roots',['qdRoot']],['fact','Factor and solve',['qdFact']],['graph','From a graph',['qdGraph']]] },
  /* added 2026-12-05 (Kody): exponential growth and decay (A.9B, A.9C), then the features of exponential graphs (A.9D) */
  expgd:{ name:'Exponential growth & decay', make:makeExpGD, topics:[['eq','From the equation',['egEq']],['story','Word problems',['egStory']],['write','Write the function',['egWrite']],['table','From a table',['egTable']]] },
  expft:{ name:'Exponential features', make:makeExpFeat, topics:[['inc','Increasing or decreasing',['efInc']],['yint','y-intercept',['efYint']],['asym','Asymptote',['efAsym']]] },
  /* added 2026-12-13 (the rest of the Algebra 1 TEKS gap list): parabola features (A.7A, A.6A), quadratic transformations (A.7C),
     linear inequalities (A.5B, A.2H, A.3D), sequences (A.12C/D), polynomials (A.10A/B), literal equations (A.12E) */
  parab:{ name:'Parabola features', make:makeParab, topics:[['vertex','Vertex',['pbVertex']],['axis','Axis of symmetry',['pbAxis']],['max','Maximum or minimum',['pbMax']],['yint','y-intercept',['pbYint']],['dr','Domain & range',['pbRange']]] },
  qshift:{ name:'Quadratic transformations', make:makeQShift, topics:[['vs','Up and down',['qsVert']],['hs','Left and right',['qsHoriz']],['st','Stretches & flips',['qsStretch']],['write','Write the equation',['qsWrite']],['graph','From a graph',['qsGraph']]] },
  ineq:{ name:'Linear inequalities', make:makeIneq, topics:[['solve','Solve',['inSolve']],['flip','Flip the sign',['inFlip']],['story','Word problems',['inStory']],['graph','From a graph',['inGraph']],['point','Solution points',['inPoint']]] },
  seq:{ name:'Sequences', make:makeSeq, topics:[['next','What comes next',['sqNext']],['rule','Find the rule',['sqRule']],['term','Find a term',['sqTerm']],['write','Write the formula',['sqWrite']]] },
  poly:{ name:'Polynomials', make:makePoly, topics:[['add','Adding',['pyAdd']],['sub','Subtracting',['pySub']],['mono','Monomial × polynomial',['pyMono']],['binom','Multiplying binomials',['pyBinom']]] },
  lit:{ name:'Literal equations', make:makeLit, topics:[['one','One step',['ltOne']],['two','Two steps',['ltTwo']],['std','Solve for y',['ltStd']]] },
  pyth:{ name:'Pythagorean theorem', make:makePyth, topics:[['hyp','Find the hypotenuse',['pyHyp']],['leg','Find a leg',['pyLeg']],['right','Is it a right triangle?',['pyRight']],['dist','Distance on a grid',['pyDist']]] },
  vol:{ name:'Volume', make:makeVol, topics:[['cyl','Cylinders',['vlCyl']],['cone','Cones',['vlCone']],['sphere','Spheres',['vlSphere']],['diam','Given the diameter',['vlDiam']]] },
  real:{ name:'Real numbers', make:makeReal, topics:[['irr','Rational or irrational',['rlIrr']],['order','Order numbers',['rlOrder']],['sci','Scientific notation',['rlSci']],['std','Standard form',['rlStd']]] },
  angle:{ name:'Angle relationships', make:makeAngle, topics:[['tri','Triangle sum',['agTri']],['ext','Exterior angles',['agExt']],['par','Parallel lines',['agPar']],['name','Name the angle pair',['agName']]] }
};

/* Teacher settings: Mr. Spitz changes these on topics.html (the teacher control panel), which saves data/topics.json in the repo.
   hidden: sets students can't pick. off: topics turned off, by set. assign: the lock; while it lists sets a game only plays those sets
   and topics (no topics = every topic that is on). suggest: the hub's "Suggested by Mr. Spitz" sets, and the note under them.
   bonus: score bonus percent for suggested runs (scorecode.js), 0 = off. Read once, before the game reads its link, so the game, its save
   slot and its score code all agree. The last copy that loaded stays in this browser; DEF (no limits) is used when neither is there.
   Shared with scorecode.js as window.SpitzTopics; index.html reads the same file. */
var TOPICS=window.SpitzTopics=window.SpitzTopics||(function(){
  var DEF={ hidden:[], off:{}, assign:[], suggest:{ sets:[], note:'' }, bonus:25 }, t=null, K='spitz_topics';
  /* a copy fetched in the last minute is used as is (switching games on slow Wi-Fi doesn't wait on the site again; 2026-10-24) */
  try{ if(Date.now()-(+localStorage.getItem(K+'_at')||0)<60e3) t=JSON.parse(localStorage.getItem(K)); }catch(e){ t=null; }
  if(!t||typeof t!=='object') try{ var x=new XMLHttpRequest(), src=document.currentScript&&document.currentScript.src||location.href;
    x.open('GET',new URL('../../data/topics.json',src).href+'?v='+Math.floor(Date.now()/60000),false); x.send();
    if(x.status===200){ t=JSON.parse(x.responseText); try{ localStorage.setItem(K,x.responseText); localStorage.setItem(K+'_at',String(Date.now())); }catch(e){} } }catch(e){ t=null; }
  if(!t||typeof t!=='object') try{ t=JSON.parse(localStorage.getItem(K)); }catch(e){ t=null; }
  if(!t||typeof t!=='object') t=DEF;
  function ids(a){ return Array.isArray(a)?a.filter(function(v){ return typeof v==='string'; }):[]; }
  function list(a){ return Array.isArray(a)?a.filter(function(k){ return k&&typeof k.id==='string'; }).map(function(k){ return { id:k.id, topics:ids(k.topics) }; }):[]; }
  var off={}; if(t.off&&typeof t.off==='object') Object.keys(t.off).forEach(function(s){ off[s]=ids(t.off[s]); });
  var sg=t.suggest&&typeof t.suggest==='object'?t.suggest:{};
  return { hidden:ids(t.hidden), off:off, assign:list(t.assign), suggest:{ sets:list(sg.sets), note:typeof sg.note==='string'?sg.note:'' },
    bonus:typeof t.bonus==='number'&&t.bonus>=0?Math.min(100,Math.round(t.bonus)):DEF.bonus, updated:t.updated||'' };
})();
var HIDDEN=TOPICS.hidden, OFF=TOPICS.off, ASSIGN=TOPICS.assign.filter(function(k){ return SETS[k.id]; });
/* where a link with a hidden set, or with no set at all (most games' own questions are multiplication facts), goes */
var FALLBACK=ASSIGN.length?ASSIGN[0].id:HIDDEN.indexOf('slope')<0?'slope':Object.keys(SETS).filter(function(s){ return HIDDEN.indexOf(s)<0; })[0]||'slope';
(function(){ var qs=params(), id=qs.set, k=null;
  if(ASSIGN.length){ k=ASSIGN.filter(function(a){ return a.id===id; })[0]||ASSIGN[0]; id=k.id; }
  else if(!hasSet(id)||HIDDEN.indexOf(id)>=0) id=FALLBACK;
  var set=SETS[id], all=set.topics.map(function(t){ return t[0]; }), on=all.filter(function(t){ return (OFF[id]||[]).indexOf(t)<0; });
  if(!on.length) on=all;
  var ok=k&&k.topics.length?on.filter(function(t){ return k.topics.indexOf(t)>=0; }):on; if(!ok.length) ok=on;
  if(id===qs.set&&!qs.topics&&ok.length===all.length) return;   /* the whole set, as before */
  var want=(id===qs.set&&!set.whole?(qs.topics||'').split(','):[]).map(function(t){ return set.alias&&set.alias[t]||t; }).filter(function(t,i,a){ return ok.indexOf(t)>=0&&a.indexOf(t)===i; });
  if(!want.length) want=ok;
  if(id===qs.set&&want.join(',')===(qs.topics||'')) return;
  try{ history.replaceState(history.state,'',location.pathname+'?set='+id+'&topics='+want.join(',')+location.hash); }catch(e){} })();

/* only the sets in SETS count: ?set=__proto__ or ?set=constructor used to reach Object.prototype and throw (2026-11-28) */
function hasSet(id){ return typeof id==='string'&&Object.prototype.hasOwnProperty.call(SETS,id); }
/* A miss shows the choice's "why" and then the explanation. Some generators repeat a sentence in both (Integers: "Check the sign. Same signs
   give a positive." then "Same signs give a positive. ..."), so drop any "why" sentence the explanation already says (2026-11-28). No lookbehind in the regex: older Safari can't parse it. */
function dedupe(q){ try{ q.visual=light(q.visual); }catch(e){} try{ var ex=' '+plain(q.explain||'').replace(/\s+/g,' ')+' ';
    q.choices.forEach(function(c){ if(!c.why) return; var keep=String(c.why).replace(/([.!?])\s+/g,'$1\u0001').split('\u0001').filter(function(h){ var t=plain(h).replace(/\s+/g,' ').trim(); return !(t.length>8&&ex.indexOf(' '+t+' ')>=0); }); c.why=keep.join(' '); }); }catch(e){} return q; }
/* White graphs (Kody, 2026-11-30): every picture is drawn for a dark card, so it is recolored here, in one place, to a white card that reads
   well on the bright game cards. Grid light gray, axes and numbers dark, table/mapping text dark, line colors deepened so they stand out on
   white. Yellow dots stay bright (they have a dark outline); yellow arrows and labels turn amber. Systems of equations draws white already. */
var LIGHT=[['fill="#FFF04D" stroke="#0E1016"','fill="#FFC400" stroke="#0E1016"'],['fill="#0E1016"','fill="#FFFFFF"'],
  ['#2A3142','#A9B3C3'],['#343B4D','#B9C1CE'],['#C9D1E0','#3B4252'],['#9BA5B8','#3B4252'],['#F2F4F8','#1C2130'],['"#232838"','"#E9EDF3"'],['"#1C2130"','"#F1F4F8"'],
  ['#FF4B4B','#E0262B'],['#FFF04D','#B36A00'],['#3DE0FF','#0A84C2'],['#FF8BD8','#C2187A'],['#FF3DB4','#D0157E'],['#FFE14D','#FFC400'],['#2DE2C8','#0E9F8C']];
function light(svg){ if(!svg||svg.indexOf('<svg')<0||svg.indexOf('data-light')>=0) return svg;
  var s=svg.replace(/#[0-9A-Fa-f]{6}/g,function(c){ return c.toUpperCase(); });
  /* one pass over the string, so a color mapped once is never mapped again */
  var keys=LIGHT.map(function(p){ return p[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); });
  s=s.replace(new RegExp(keys.join('|'),'g'),function(m){ for(var i=0;i<LIGHT.length;i++) if(LIGHT[i][0]===m) return LIGHT[i][1]; return m; });
  return s.replace(/(<svg\b[^>]*>)/,'$1<rect x="0" y="0" width="100%" height="100%" rx="14" fill="#FFFFFF"/>').replace('<svg ','<svg data-light="1" '); }
function plain(h){ return String(h).replace(/<span class="[a-z]+-fr"><span>(.*?)<\/span><span>(.*?)<\/span><\/span>/g,'$1/$2').replace(/<[^>]+>/g,''); }
function params(){ var qs={}; try{ (location.search||'').replace(/^\?/,'').split('&').forEach(function(kv){ var p=kv.split('='); if(p[0]) qs[decodeURIComponent(p[0])]=decodeURIComponent(p[1]||''); }); }catch(e){} return qs; }

/* Returns null when the link names no set, so a game opened on its own plays exactly as it always has. */
var live=null;
function forGame(PFX){
  var qs=params(), id=qs.set; if(!hasSet(id)) return null;
  var set=SETS[id], want=(qs.topics||'').split(',').map(function(t){ return set.alias&&set.alias[t]||t; }), picked=set.topics.filter(function(t){ return want.indexOf(t[0])>=0; });
  if(!picked.length) picked=set.topics;
  /* sentence-length prompts: the facts games set their prompt at 104px on one line, so give it room to wrap (big sets keep the one-line prompt) */
  if(!set.big){ try{ var st=document.createElement('style'); st.textContent='.'+PFX+'-prompt{ font:700 36px/1.3 var(--body) !important; height:auto !important; min-height:96px; white-space:normal !important; overflow:visible !important; text-align:left !important; }'; document.head.appendChild(st); }catch(e){} }
  var Q=set.make(PFX), bag=[]; picked.forEach(function(t){ for(var i=0;i<(t[3]||1);i++) bag.push(t); });
  var topicBag=[], lastType='';
  /* Missed questions come back (Kody, 2026-10-30): scorecode.js sees each answer in the game's save and calls SpitzQ.missed(q) on a miss.
     That question returns about 3 to 5 questions later (choices reshuffled unless the set sorts them), at most twice a run. */
  var asked=[], again=[], count=0, wasAgain=false, shown=[];
  /* what a student calls the same question: the same words, picture and right answer, whatever the wrong answers are. For facts the two
     numbers count, so 7 × 8 and 8 × 7 are the same. At least three others come in between, whether it is new or a missed one that
     returns (2026-12-25: a missed 7 × 8 could come back right after a new one) */
  function look(q){ if(set.whole) return Math.min(q.data.a,q.data.b)+'x'+Math.max(q.data.a,q.data.b);
    var ok=q.choices.filter(function(c){ return c.ok; })[0]; return q.prompt+'|'+(q.visual||'')+'|'+(ok.key||ok.html); }
  function keep(q,n){ var l=look(q); shown.push(l); if(shown.length>3) shown.shift();
    try{ asked.push({ k:q.prompt+'|'+q.type, j:JSON.stringify(q), n:n, l:l }); if(asked.length>12) asked.shift(); }catch(e){} return q; }
  function missed(q){ if(!q) return; var k=q.prompt+'|'+q.type, a=null;
    for(var i=asked.length-1;i>=0;i--) if(asked[i].k===k){ a=asked[i]; break; }
    if(!a||a.n>=2||again.some(function(r){ return r.k===k; })) return;
    again.push({ k:k, j:a.j, n:a.n+1, l:a.l, at:count+4+Math.floor(Math.random()*3) }); }
  function next(){ count++;
    if(wasAgain){ wasAgain=false; return keep(fresh(),0); }   /* never two repeats in a row, so a rough run still gets new questions */
    for(var i=0;i<again.length;i++) if(again[i].at<=count&&shown.indexOf(again[i].l)<0){ wasAgain=true; var r=again.splice(i,1)[0], q=JSON.parse(r.j);
      if(!set.big) for(var j=q.choices.length-1;j>0;j--){ var x=Math.floor(Math.random()*(j+1)), c=q.choices[j]; q.choices[j]=q.choices[x]; q.choices[x]=c; }
      return keep(q,r.n); }
    return keep(fresh(),0); }
  /* no repeats back to back (Kody, 2026-11-30): a question that matches one of the last few, picture and choices included, is drawn again,
     and when the link has more than one kind of question the same kind doesn't come twice in a row (it would look like the same question) */
  var recent=[], seenKind={}; picked.forEach(function(t){ t[2].forEach(function(k){ seenKind[k]=1; }); }); var kinds=Object.keys(seenKind).length;
  function sig(q){ return q.prompt+'|'+(q.visual||'')+'|'+q.choices.map(function(c){ return c.key||c.html; }).sort().join('/'); }
  function fresh(){ var q; for(var n=0;n<20;n++){ if(!topicBag.length) topicBag=bag.slice().sort(function(){ return Math.random()-0.5; });
      var t=topicBag.pop(), list=t[2], type; do{ type=list[Math.floor(Math.random()*list.length)]; }while(type===lastType&&list.length>1);
      if(type===lastType&&kinds>1&&!set.whole&&n<10){ topicBag.unshift(t); continue; }   /* put it back for later, so topic weights stay the same */
      q=dedupe(Q.build(type)); q.topic=t[1];
      /* a link with only a few different questions (volume of a sphere has three) lets go of the last eight first, then of the last three;
         the very last one always counts */
      var s=sig(q); if(n<8&&recent.indexOf(s)>=0||n<19&&shown.slice(n<13?-3:-1).indexOf(look(q))>=0){ topicBag.unshift(t); continue; }
      lastType=type; recent.push(s); if(recent.length>8) recent.shift();   /* only a question that is handed out counts as asked */
      return q; }
    return q; }
  /* bonus waves print the answers on small targets: no pictures, short labels */
  function fits(q,max){ return !q.visual&&q.choices.every(function(c){ return plain(c.html).length<=max; }); }
  function short(max){ var q; for(var n=0;n<60;n++){ q=fresh(); if(fits(q,max)) return keep(q,0); }
    /* the picked topics are all pictures (a graphs-only link): borrow a picture-free question from the same set */
    var all=[]; set.topics.forEach(function(t){ all=all.concat(t[2]); });
    for(n=0;n<60;n++){ var b=dedupe(Q.build(all[Math.floor(Math.random()*all.length)])); if(fits(b,max)){ b.topic=picked[0][1]; return b; } }
    return q; }
  var api={ set:id, name:set.name, custom:true, suffix:'_'+id+'_'+picked.map(function(t){ return t[0]; }).join('-'),
    topicTable:function(){ var o={}; picked.forEach(function(t){ o[t[1]]=[0,0]; }); return o; },
    next:next, short:short, missed:missed };
  live=api; return api;
}

window.SpitzQ={ party:{ light:light, dedupe:dedupe },  sets:SETS, forGame:forGame, missed:function(q){ if(live) live.missed(q); } };
})();
