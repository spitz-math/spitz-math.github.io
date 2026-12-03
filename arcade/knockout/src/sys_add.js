  /* ===== added 2026-12-02 for Saturday School: standard form first ("Slide & Slice" to y = mx + b), and writing the system from a story =====
     A line in standard form is {A, B, C} for Ax + By = C, all whole numbers. Wrong choices: the x-coefficient used as the slope without
     moving it, a sign slip on b, forgetting to divide by B; parallel vs same line when the x-coefficients look alike. */
  function stdStr(A,B,C){ var h=(A===1?'':A===-1?MINUS:num(A))+'x'; h+=B>0? ' + '+(B===1?'':B)+'y' : ' '+MINUS+' '+(B===-1?'':-B)+'y'; return h+' = '+num(C); }
  function siW(m,b){ return 'y = '+(m===1?'':m===-1?MINUS:num(m))+'x'+sgn(b); }
  function stdLine(m,b,Bk){ var A=-m*Bk, C=b*Bk; if(A<0){ A=-A; Bk=-Bk; C=-C; } return {A:A,B:Bk,C:C}; }   /* x-term written first and positive */
  function kindStd(p,q){ var det=p.A*q.B-q.A*p.B; if(det!==0) return 'one'; return (p.A*q.C===q.A*p.C&&p.B*q.C===q.B*p.C)? 'inf' : 'none'; }
  function sysPair(e1,e2){ return eq(e1)+'<br>'+eq(e2); }
  GEN.sysStd=function(){ var m1=nz(-3,3), b1=nz(-6,6), B1=pick([1,1,2]), L=stdLine(m1,b1,B1);
    if(Math.random()<0.5){
      /* rewrite: which system in y = mx + b is it? the second equation is already in y = form */
      var m2=nz(-3,3), b2=ri(-6,6); if(m2===m1&&b2===b1) return null;
      var e2=siW(m2,b2), right=siW(m1,b1), slipM=L.A/L.B, cand=[];
      if(slipM===Math.round(slipM)&&slipM!==m1) cand.push(T(sysPair(siW(slipM,b1),e2),{m:slipM,b:b1},'Slide the x-term to the other side first. Its sign flips: the slope is '+num(m1)+', not '+num(slipM)+'.'));
      cand.push(T(sysPair(siW(m1,-b1),e2),{m:m1,b:-b1},'Only the x-term slides across. The number on the right keeps its sign after you slice.'));
      if(Math.abs(L.B)!==1) cand.push(T(sysPair(siW(m1*L.B,b1*L.B),e2),{m:m1*L.B,b:b1*L.B},'Slice: divide every term by '+num(L.B)+', not just the y-term.'));
      else cand.push(T(sysPair(siW(-m1,-b1),e2),{m:-m1,b:-b1},'Check the signs: slide −'+(L.A===1?'':L.A)+'x across, then divide by '+num(L.B)+'.'));
      cand.push(T(sysPair(siW(slipM===Math.round(slipM)?slipM:-m1,-b1),e2),{m:slipM===Math.round(slipM)?slipM:-m1,b:-b1},'Both signs flipped. Slide the x-term across, then slice by the y-coefficient.'));
      return { topic:'Standard form first', prompt:'Rewrite in y = mx + b. Which system do you get? '+eq(stdStr(L.A,L.B,L.C))+' and '+eq(e2), data:{m:m1,b:b1},
        check:function(v){ return !!v&&v.m!==undefined&&v.m*L.B===-L.A&&v.b*L.B===L.C; },
        choices:fill([T(sysPair(right,e2),{m:m1,b:b1})],cand),
        explain:'Slide: '+eq((L.B===1?'':num(L.B))+'y = '+num(-L.A)+'x'+sgn(L.C))+'. Slice by '+num(L.B)+': <span class="c-ans">'+right+'</span>.' }; }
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
        T(sysPair(x+' + '+y+' = '+t,lin(p,x,q,y,n)),{c:[1,1,t],m:[p,q,n]},'The totals are mixed up. '+x+' + '+y+' counts '+(S.money?'items':'baskets')+': '+n+'. The '+(S.money?'money':'points')+' add to '+t+'.'),
        T(sysPair(cnt,lin(p,x,q,y,n)),{c:[1,1,n],m:[p,q,n]},'Both equations can’t equal '+n+'. The '+(S.money?'money':'points')+' equation equals '+t+'.'),
        T(sysPair(x+' + '+y+' = '+t,lin(p,x,q,y,t)),{c:[1,1,t],m:[p,q,t]},x+' + '+y+' counts how many: '+n+', not '+t+'.')];
      return { topic:'Write the system', prompt:S.say(n,t,p,q)+' Let '+x+' = '+S.name[0]+' and '+y+' = '+S.name[1]+'. Which system fits?', data:{n:n,t:t},
        check:function(v){ return !!v&&!!v.c&&v.c[2]===A+Bn&&v.m[0]===p&&v.m[1]===q&&v.m[2]===p*A+q*Bn; },
        choices:fill([right],cand),
        explain:'One equation counts how many: '+eq(cnt)+'. The other adds up the '+(S.money?'money':'points')+': '+eq(mon)+'. <span class="c-ans">Answer: '+A+' '+S.name[0]+', '+Bn+' '+S.name[1]+'</span>.' }; }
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
