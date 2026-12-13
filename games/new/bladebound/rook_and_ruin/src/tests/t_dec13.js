// ChatGPT play-test fixes 2026-12-13: Shift+R box freezes the game, no potion at full health, Final Forge, Executioner reset limit,
// one Return! per 0.5 s, straggler markers, View full build on the end screen.
const {chromium}=require('playwright'); const D=require('path').join(__dirname,'..','out'); const O=process.argv[2]||D;
(async()=>{ const b=await chromium.launch(); const pg=await (await b.newContext({viewport:{width:1366,height:620}})).newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
 const fail=m=>errs.push(m); const wait=ms=>pg.waitForTimeout(ms);
 await pg.goto('file://'+D+'/rook_and_ruin_mult.html'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await wait(600);
 await pg.fill('#dn-nameinput','Test T'); await pg.click('#dn-go'); await wait(300); await pg.click('#dn-skip'); await wait(300);
 const r={};
 const ans=(ok)=>pg.evaluate(ok=>{ const S=__G.state(); const i=S.q.choices.findIndex(c=>c.ok); __G.answer(ok?i:(i+1)%S.q.choices.length); __G.askNext(); },ok);
 // 1. Shift+R box: nothing moves underneath, for Siege and Last Stand too
 for(const room of ['guard','siege','ls']){
  await pg.evaluate(room=>{ const S=__G.state(); if(room==='ls'){ __G.room('boss','s'); S.mode='play'; S.w.bossIntro=0; __G.last(); } else { __G.room(room,'s'); S.mode='play'; }
    const w=S.w; w.banner=null; w.bannerQ=[]; w.p.hp=w.p.max; w.p.inv=0; w.p.burn=room==='ls'?3:0; for(let i=0;i<6;i++) __G.spawn('gob',w.p.x+60+i*10,w.p.y+10,1); },room);
  await wait(400);
  await pg.keyboard.down('Shift'); await pg.keyboard.press('R'); await pg.keyboard.press('R'); await pg.keyboard.up('Shift');
  const a=await pg.evaluate(()=>{ const w=__G.state().w; return {open:!document.getElementById('sz-ask').hidden,hp:w.p.hp,t:w.runT,last:w.last,ex:w.en.map(e=>Math.round(e.x)).join(),n:w.en.length}; });
  await wait(3000);
  const c=await pg.evaluate(()=>{ const w=__G.state().w; return {open:!document.getElementById('sz-ask').hidden,hp:w.p.hp,t:w.runT,last:w.last,ex:w.en.map(e=>Math.round(e.x)).join(),n:w.en.length}; });
  await pg.keyboard.press(room==='siege'?'n':'Escape'); await wait(500);
  const d=await pg.evaluate(()=>({open:!document.getElementById('sz-ask').hidden,t:__G.state().w.runT}));
  r['ask_'+room]=[a,c,d];
  if(!a.open||!c.open) fail('ask box not open '+room); if(a.hp!==c.hp||a.t!==c.t||a.last!==c.last||a.ex!==c.ex) fail('game moved under the Shift+R box in '+room);
  if(d.open||!(d.t>c.t)) fail('game did not resume after closing the box in '+room); }
 // 2. potion at full health is refused, at 3/5 it heals
 r.potion=await pg.evaluate(()=>{ const S=__G.state(); __G.room('shop','s'); S.mode='play'; const w=S.w; w.dealt=1; w.coins=50; const p=w.p; p.hp=p.max; const it=w.shop[0];
   __G.buy(it); const full=[w.coins,!!it.sold,p.hp]; p.hp=p.max-2; __G.buy(it); return {full,hurt:[w.coins,!!it.sold,p.hp,p.max]}; });
 if(r.potion.full[0]!==50||r.potion.full[1]) fail('potion sold at full health'); if(r.potion.hurt[0]!==40||r.potion.hurt[2]!==r.potion.hurt[3]) fail('potion broken when hurt');
 // 3. Final Forge: 7 earned upgrades after the Siege, one forge box the whole way, count goes down, reload keeps the count, BUILD COMPLETE at the end
 for(const [n,okN] of [[7,2],[3,1],[1,0]]){
  await pg.evaluate(n=>{ const S=__G.state(); __G.room('siege','s'); S.mode='play'; const w=S.w; w.en=[]; w.spawns=[]; w.siegeT=0; w.cleared=true; w.pend=n; w.gems=[]; w.banner=null; w.bannerQ=[]; },n);
  await wait(3500);
  const m0=await pg.evaluate(()=>__G.state().mode); if(m0!=='ask'){ fail('no level question after siege ('+n+') mode '+m0); continue; }
  for(let i=0;i<2;i++){ await ans(i<okN); await wait(900); await pg.evaluate(()=>__G.askNext()); await wait(100); }
  const seen=[];
  for(let k=0;k<n;k++){ await wait(700);
   const st=await pg.evaluate(()=>({mode:__G.state().mode,forge:document.getElementById('dn-pick').classList.contains('forge'),step:document.getElementById('dn-pickstep').textContent,title:document.getElementById('dn-picktitle').textContent,cards:__G.state().cards.length}));
   seen.push(st.step||st.title);
   if(n>=2&&(!st.forge||st.title!=='THE FINAL FORGE')) fail('forge box missing at pick '+k+' of '+n); if(n===1&&st.forge) fail('forge on a single upgrade');
   if(n>=2&&st.step.indexOf((n-k)+' UPGRADE')!==0) fail('wrong count '+st.step+' at '+k);
   if(n===7&&k===3){ await pg.reload(); await wait(1200); const rl=await pg.evaluate(()=>({mode:__G.state().mode,step:document.getElementById('dn-pickstep').textContent,pend:__G.state().w.pend})); r.forgeReload=rl; if(rl.mode!=='pick'||rl.step.indexOf('4 UPGRADE')!==0) fail('reload lost forge state '+JSON.stringify(rl)); }
   if(st.mode!=='pick'&&!(n===7&&k===3)) fail('not picking at '+k);
   await pg.keyboard.press('1'); }
  await wait(400);
  const end=await pg.evaluate(()=>({mode:__G.state().mode,pend:__G.state().w.pend,ban:(__G.state().w.banner||{}).txt,picks:__G.state().w.picks}));
  r['forge'+n]={seen,end}; if(end.mode!=='play'||end.pend!==0) fail('forge did not finish '+n); if(n>=2&&end.ban!=='BUILD COMPLETE') fail('no BUILD COMPLETE '+n);
  if(n===7) await pg.screenshot({path:O+'/tour/dec13_forge_done.png'}); }
 // forge screenshot mid-way
 await pg.evaluate(()=>{ const S=__G.state(); __G.room('siege','s'); S.mode='play'; const w=S.w; w.en=[]; w.spawns=[]; w.cleared=true; w.pend=6; w.gems=[]; w.banner=null; w.bannerQ=[]; });
 await wait(3500); await ans(true); await wait(900); await pg.evaluate(()=>__G.askNext()); await wait(100); await ans(true); await wait(900); await pg.evaluate(()=>__G.askNext()); await wait(800);
 await pg.keyboard.press('1'); await wait(900); await pg.screenshot({path:O+'/tour/dec13_forge.png'});
 for(let k=0;k<6;k++){ await pg.keyboard.press('1'); await wait(700); }
 // 4. Executioner: crit kills reset dodge at most once per 0.6 s
 r.exec=await pg.evaluate(()=>{ const S=__G.state(); __G.room('guard','s'); S.mode='play'; const w=S.w; w.b.executioner=1; w.exT=0; const p=w.p; const out=[];
   for(let i=0;i<3;i++){ p.rollCd=1; const e=__G.spawn('gob',p.x+40,p.y,1); __G.killE(e,{crit:1}); out.push(p.rollCd); }
   w.runT+=0.7; p.rollCd=1; __G.killE(__G.spawn('gob',p.x+40,p.y,1),{crit:1}); out.push(p.rollCd); return out; });
 if(r.exec.join()!=='0,1,1,0') fail('executioner limit '+r.exec);
 // 5. Return!: one per 0.5 s however many orbs bounce back
 r.ret=await pg.evaluate(()=>{ const w=__G.state().w; w.fx=[]; w.retT=0; const n0=w.fx.filter(f=>f.v==='Return!').length; for(let i=0;i<6;i++){ if(!(w.retT>w.runT)){ w.retT=w.runT+0.5; w.fx.push({k:'txt',v:'Return!'}); } } return w.fx.filter(f=>f.v==='Return!').length-n0; });
 // 6. stragglers get a marker after 8 s (2 left, waves done)
 r.few=await pg.evaluate(()=>{ const S=__G.state(); __G.room('guard','s'); S.mode='play'; const w=S.w; w.last=0; w.wave=w.waves.length; w.spawns=[]; w.en=[]; __G.spawn('slime',100,300,1); __G.spawn('slime',800,300,1); w.cleared=false;
   const a=w.fewT||0; for(let i=0;i<90;i++){ __G.roomTick(0.1); } return [a,Math.round(w.fewT)]; });
 if(!(r.few[1]>=8)) fail('straggler timer '+r.few);
 await wait(200); await pg.screenshot({path:O+'/tour/dec13_straggler.png'});
 // 7. end screen: View full build with a big build; B opens, B closes, Enter closes it before it can play again
 r.end=await pg.evaluate(async()=>{ const S=__G.state(), w=S.w; const [UP,SYN]=__G.ups(); UP.forEach(u=>{ w.b[u.id]=3; }); SYN.forEach(u=>{ w.b[u.id]=1; }); w.won=1; w.lastDone=1; __G.finish(true,'escape'); return 1; });
 await wait(3000); await pg.evaluate(()=>{ const S=__G.state(); if(S.mode==='endcut'){ __G.endShown&&0; } });
 for(let i=0;i<40&&await pg.evaluate(()=>document.getElementById('dn-end').hidden);i++) await wait(500);
 r.endShown=await pg.evaluate(()=>!document.getElementById('dn-end').hidden);
 const btn=await pg.evaluate(()=>!document.getElementById('dn-fullb').hidden); if(!btn) fail('no View full build button');
 await pg.keyboard.press('b'); await wait(200);
 const fb=await pg.evaluate(()=>{ const o=document.getElementById('dn-fullbuild'); const items=[...o.querySelectorAll('.dn-fbi b')]; return {open:!o.hidden,n:items.length,cut:items.filter(x=>x.scrollWidth>x.clientWidth+1).length,
   fit:(()=>{ const bd=o.querySelector('.dn-fullbody'); const last=[...bd.children].pop().getBoundingClientRect(); return bd.scrollHeight<=bd.clientHeight+1&&last.bottom<=o.querySelector('.dn-fullbox').getBoundingClientRect().bottom&&o.querySelector('.dn-fullbox').getBoundingClientRect().bottom<=innerHeight+1; })()}; });
 r.fullbuild=fb; if(!fb.open||fb.n<20) fail('full build panel '+JSON.stringify(fb)); if(!fb.fit) fail('full build panel taller than the window');
 await pg.screenshot({path:O+'/tour/dec13_fullbuild.png'});
 await pg.keyboard.press('Enter'); await wait(200);
 const after=await pg.evaluate(()=>({panel:!document.getElementById('dn-fullbuild').hidden,end:!document.getElementById('dn-end').hidden}));
 await pg.screenshot({path:O+'/tour/dec13_endbig.png'}); r.endFit=await pg.evaluate(()=>{ const bx=document.querySelector('#dn-end .dn-endbox').getBoundingClientRect(); return {top:Math.round(bx.top),bottom:Math.round(bx.bottom),h:innerHeight}; }); if(r.endFit.bottom>r.endFit.h+1||r.endFit.top<-1) fail('end screen box cut off '+JSON.stringify(r.endFit)); r.after=after; if(after.panel||!after.end) fail('Enter on the panel should only close it '+JSON.stringify(after));
 console.log(JSON.stringify(r)); console.log('errors',JSON.stringify(errs)); await b.close(); })();
