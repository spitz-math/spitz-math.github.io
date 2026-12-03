function makeFindB(PFX){
  /* ================= QUESTION GENERATOR: Find b (party only, 2026-12-02, Saturday School) =================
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
    var tbl='<svg class="'+PFX+'-graph" width="380" height="200" viewBox="0 0 380 200" role="img" aria-label="Table of x and y values"><rect x="0" y="0" width="380" height="200" rx="14" fill="#FFFFFF"/>';
    tbl+='<rect x="0" y="0" width="90" height="200" fill="#E9EDF3"/><text x="45" y="64" text-anchor="middle" font-size="32" fill="#1C2130" font-family="Inter,sans-serif" font-weight="800">x</text><text x="45" y="160" text-anchor="middle" font-size="32" fill="#1C2130" font-family="Inter,sans-serif" font-weight="800">y</text>';
    xs.forEach(function(x,i){ var cx=90+(i+0.5)*(290/3); tbl+='<text x="'+cx+'" y="64" text-anchor="middle" font-size="32" fill="#1C2130" font-family="Inter,sans-serif" font-weight="800">'+num(x)+'</text><text x="'+cx+'" y="160" text-anchor="middle" font-size="32" fill="#1C2130" font-family="Inter,sans-serif" font-weight="800">'+num(ys[i])+'</text>'; });
    tbl+='<line x1="0" y1="100" x2="380" y2="100" stroke="#B9C1CE" stroke-width="3"/><line x1="90" y1="0" x2="90" y2="200" stroke="#B9C1CE" stroke-width="3"/></svg>';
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
