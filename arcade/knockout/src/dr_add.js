  /* ===== added 2026-12-02 for Saturday School: open and closed ends, rays, parabolas, and story graphs that stop before the grid does =====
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
  var STOP=[
    {say:function(p){ return 'A '+p.y0+'-gallon tank drains '+p.r+' gallons a minute until it’s empty.'; }, xl:'Minutes', yl:'Gallons', down:true, make:function(){ var r=pick([20,25,40,50]), t=pick([6,8,10,12]); return {r:r,y0:r*t,end:t}; }},
    {say:function(p){ return 'A '+p.y0+'-inch candle burns '+p.r+' inch'+(p.r>1?'es':'')+' an hour until it’s gone.'; }, xl:'Hours', yl:'Inches', down:true, make:function(){ var r=pick([1,2]), t=pick([5,6,8,9]); return {r:r,y0:r*t,end:t}; }},
    {say:function(p){ return 'A gift card has $'+p.y0+'. You spend $'+p.r+' a day until it runs out.'; }, xl:'Days', yl:'Dollars', down:true, make:function(){ var r=pick([5,10]), t=pick([4,5,6,8,10]); return {r:r,y0:r*t,end:t}; }},
    {say:function(p){ return 'A '+p.y0+' cm plant grows '+p.r+' cm a week for '+p.end+' weeks.'; }, xl:'Weeks', yl:'Height (cm)', down:false, make:function(){ var r=pick([2,3]), t=pick([5,6,7,8]), s=pick([2,4,5,6]); return {r:r,y0:s,end:t}; }},
    {say:function(p){ return 'A hiker starts at '+p.y0+' ft and climbs '+p.r+' ft an hour for '+p.end+' hours.'; }, xl:'Hours', yl:'Feet', down:false, make:function(){ var r=pick([100,200]), t=pick([3,4,5,6]), s=pick([100,200,300]); return {r:r,y0:s,end:t}; }}];
  function stopSVG(S,p,G,ymax){ var W0=380, H0=380, L=62, B=318, R=366, Tt=18, X=function(x){ return (L+(R-L)*x/G).toFixed(1); }, Y=function(y){ return (B-(B-Tt)*y/ymax).toFixed(1); }, h='', xs=G>10?2:1, ys=ymax/5;
    for(var i=0;i<=G;i++) h+='<line x1="'+X(i)+'" y1="'+Tt+'" x2="'+X(i)+'" y2="'+B+'" stroke="#2A3142" stroke-width="2"/>'+(i%xs?'':'<text x="'+X(i)+'" y="'+(B+24)+'" text-anchor="middle" font-size="18" fill="#9BA5B8"'+FONT+'>'+i+'</text>');
    for(var j=0;j<=ymax+0.001;j+=ys) h+='<line x1="'+L+'" y1="'+Y(j)+'" x2="'+R+'" y2="'+Y(j)+'" stroke="#2A3142" stroke-width="2"/><text x="'+(L-8)+'" y="'+(+Y(j)+6)+'" text-anchor="end" font-size="18" fill="#9BA5B8"'+FONT+'>'+Math.round(j)+'</text>';
    h+='<line x1="'+L+'" y1="'+B+'" x2="'+R+'" y2="'+B+'" stroke="#C9D1E0" stroke-width="3"/><line x1="'+L+'" y1="'+Tt+'" x2="'+L+'" y2="'+B+'" stroke="#C9D1E0" stroke-width="3"/>';
    h+='<text x="'+((L+R)/2)+'" y="'+(H0-6)+'" text-anchor="middle" font-size="18" fill="#C9D1E0"'+FONT+'>'+S.xl+'</text>';
    h+='<text x="16" y="'+((Tt+B)/2)+'" text-anchor="middle" font-size="18" fill="#C9D1E0" transform="rotate(-90 16 '+((Tt+B)/2)+')"'+FONT+'>'+S.yl+'</text>';
    var y1=S.down?0:p.y0+p.r*p.end;
    h+='<line x1="'+X(0)+'" y1="'+Y(p.y0)+'" x2="'+X(p.end)+'" y2="'+Y(y1)+'" stroke="#FF4B4B" stroke-width="6" stroke-linecap="round"/>';
    h+='<circle cx="'+X(0)+'" cy="'+Y(p.y0)+'" r="9" fill="#FFF04D" stroke="#0E1016" stroke-width="3"/><circle cx="'+X(p.end)+'" cy="'+Y(y1)+'" r="9" fill="#FFF04D" stroke="#0E1016" stroke-width="3"/>';
    return '<svg class="'+PFX+'-graph" width="'+W0+'" height="'+H0+'" viewBox="0 0 '+W0+' '+H0+'" role="img" aria-label="Graph of the story">'+h+'</svg>'; }
  GEN.drStop=function(){ var S=pick(STOP), p=S.make(), ask=Math.random()<0.7?'domain':'range';
    var top=S.down?p.y0:p.y0+p.r*p.end, bot=S.down?0:p.y0;
    var G=p.end+pick([2,4,6]); if(G%2) G++;
    var ymax=top*pick([1.25,1.5,2]); ymax=Math.ceil(ymax/5/ (top>=100?50:top>=20?5:1))*(top>=100?50:top>=20?5:1)*5; if(ymax<=top) return null;
    var vis=stopSVG(S,p,G,ymax);
    var T= ask==='domain'? {v:'x',lo:0,ls:false,hi:p.end,hs:false} : {v:'y',lo:bot,ls:false,hi:top,hs:false};
    var right=IQ(T.v,T.lo,false,T.hi,false), cand;
    if(ask==='domain') cand=[IQ('x',null,false,null,false,'Time can’t be negative, and the story ends. Only the x-values in the story count.'),
      IQ('x',0,false,G,false,'The grid keeps going, but the story stops at '+p.end+'. Use where the line ends, not the edge of the grid.'),
      IQ('x',bot,false,top,false,'Those are the '+S.yl.toLowerCase()+', the y-values. The domain is the x-values: '+S.xl.toLowerCase()+'.'),
      IQ('x',0,false,null,false,'The story stops at '+p.end+', so x doesn’t keep going.')];
    else cand=[IQ('y',null,false,null,false,'Only the y-values in the story count: the '+S.yl.toLowerCase()+' it really has.'),
      IQ('y',0,false,ymax,false,'The grid goes higher, but the line tops out at '+top+'. Use the line, not the grid.'),
      IQ('y',0,false,p.end,false,'Those are the '+S.xl.toLowerCase()+', the x-values. The range is the y-values.'),
      S.down? IQ('y',0,false,null,false,'It can’t go above where it started: '+top+'.') : IQ('y',0,false,top,false,'It starts at '+p.y0+', not 0. Read where the line starts.')];
    return { topic:'Graphs that stop', prompt:S.say(p)+' What is the '+W(ask)+'?', visual:vis, data:T,
      check:function(c){ return iqSame(c,T); }, choices:pickIQ(right,cand),
      explain:(ask==='domain'? 'The story runs from 0 to '+p.end+' '+S.xl.toLowerCase()+', then stops' : 'The '+S.yl.toLowerCase()+' go from '+bot+' to '+top)+': <span class="c-ans">'+right.html+'</span>.' }; };
