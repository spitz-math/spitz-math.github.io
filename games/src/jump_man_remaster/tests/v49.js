// Super Jump Man v49: ChatGPT play-test fixes (locked dash label, Double Jump first, banked fog push, visible wait bar,
// heart words, slow-climb help, kinder lost Waystone, climb-first end screen, higher pop-ups).
// node v49.js <mult copy> [shot folder]
const {chromium}=require('playwright'); const F=process.argv[2], SH=process.argv[3]; let fails=0;
const ok=(c,m,v)=>{ if(!c) fails++; console.log(c?'  ok':'  FAIL',m,v===undefined?'':JSON.stringify(v)); };
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1366,height:620}}); const errs=[];
 const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(String(e))); await p.goto('file://'+F); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.waitForFunction(()=>window.__G49); await p.waitForTimeout(1500);
 const lab=await p.evaluate(()=>[...document.querySelectorAll('#jm-start .sz-ctl .l')].map(e=>e.textContent));
 ok(lab.some(t=>/🔒\s*Air Dash/.test(t)),'start card shows Air Dash locked',lab);
 if(SH) await p.screenshot({path:SH+'/v49_start.png'});
 ok((await p.evaluate(()=>__G49.moves())).slice(0,2).join()==='dbl,wall','Double Jump is the first move, Wall Kick second');
 await p.fill('#jm-nameinput','Test T'); await p.click('#jm-go'); await p.waitForFunction(()=>__G.state().started); await p.waitForTimeout(400);
 // first Waystone right away (fog not started yet)
 await p.evaluate(()=>{ const G=__G,S=G.state(),P=G.man(),q=G.plats()[S.nextWay]; P.on=q; P.h=q.h; P.x=300; P.vx=0; P.vy=0; P.lastI=q.i-1; S.pi=q.i-1; });
 await p.waitForFunction(()=>{ const S=__G.state(); return S.way&&S.q&&!S.qDone; },null,{timeout:6000}); await p.waitForTimeout(500);
 const r1=await p.evaluate(()=>__G.state().q.choices.findIndex(c=>c.ok)); await p.keyboard.press(String(r1+1)); await p.waitForTimeout(300);
 const bank=await p.evaluate(()=>({bank:__G.state().fogBank||0, climbT:__G.state().climbT, ways:__G.state().ways}));
 ok(bank.bank>0&&bank.ways===0,'a right answer before the fog starts is saved',bank);
 await p.keyboard.press('Enter'); await p.waitForFunction(()=>{ const S=__G.state(); return S.way&&S.q&&!S.qDone; },null,{timeout:4000}); await p.waitForTimeout(500);
 const w1=await p.evaluate(()=>__G.state().q.choices.findIndex(c=>!c.ok)); await p.keyboard.press(String(w1+1)); await p.waitForTimeout(250);
 const nx=await p.evaluate(()=>{ const n=document.getElementById('jm-next'), cs=getComputedStyle(n), a=getComputedStyle(n,'::after'); return {wait:n.classList.contains('wait49'), dis:n.disabled, vis:cs.visibility, op:cs.opacity, bar:a.content}; });
 ok(nx.wait&&nx.dis&&nx.vis==='visible'&&nx.bar!=='none','after a wrong answer the footer shows at once, dimmed, with a fill bar',nx);
 if(SH) await p.screenshot({path:SH+'/v49_wrong_wait.png'});
 await p.waitForTimeout(2100); ok(await p.evaluate(()=>{ const n=document.getElementById('jm-next'); return !n.disabled&&!n.classList.contains('wait49'); }),'after 2 s the footer is live and the bar is gone');
 await p.keyboard.press('Enter'); await p.waitForFunction(()=>{ const S=__G.state(); return (S.way&&S.q&&!S.qDone)||S.offer; },null,{timeout:4000}); await p.waitForTimeout(500);
 if(await p.evaluate(()=>!!__G.state().way)){ const r2=await p.evaluate(()=>__G.state().q.choices.findIndex(c=>c.ok)); await p.keyboard.press(String(r2+1)); await p.waitForTimeout(300); await p.keyboard.press('Enter'); }
 await p.waitForFunction(()=>!!__G.state().offer,null,{timeout:4000}); await p.waitForTimeout(300);
 const off=await p.evaluate(()=>({txt:document.getElementById('jmr-offer').textContent, o:__G.state().offer}));
 ok(off.o[0]==='dbl'&&/hearts refilled|2 right/.test(off.txt)&&!/\+1 heart/.test(off.txt),'won Waystone: Double Jump card, no "+1 heart" wording',off.txt);
 if(SH) await p.screenshot({path:SH+'/v49_double_jump_card.png'});
 await p.waitForTimeout(900); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
 const fb=await p.evaluate(()=>{ for(let i=0;i<10;i++) __G.step(1/60); const S=__G.state(); return {bank:S.fogBank||0, drop:S.drop||0, mv:S.mv}; });
 ok(fb.bank===0&&fb.drop>0&&fb.mv.dbl===1,'the saved push comes off the fog once it starts; Double Jump learned',fb);
 // lost Waystone: +1 heart and the next one 20 ledges up
 await p.evaluate(()=>{ const G=__G,S=G.state(),P=G.man(); S.hearts=1; S.wayT=-99; const L=G.plats(); S.nextWay=Math.min(S.nextWay,Math.floor((L.length-4)/10)*10); const q=L[S.nextWay]; P.on=q; P.h=q.h; P.x=300; P.vx=0; P.vy=0; P.lastI=q.i-1; S.pi=q.i-1; });
 await p.waitForFunction(()=>{ const S=__G.state(); return S.way&&S.q&&!S.qDone; },null,{timeout:6000});
 const at=await p.evaluate(()=>__G.state().way.i);
 for(let k=0;k<3;k++){ if(!(await p.evaluate(()=>!!__G.state().way))) break; await p.waitForTimeout(450); const w=await p.evaluate(()=>__G.state().q.choices.findIndex(c=>!c.ok)); await p.keyboard.press(String(w+1)); await p.waitForTimeout(2200); await p.keyboard.press('Enter'); await p.waitForTimeout(200); }
 await p.waitForFunction(()=>!!__G.state().offer,null,{timeout:4000});
 const miss=await p.evaluate(()=>({h:__G.state().hearts, next:__G.state().nextWay, txt:document.getElementById('jmr-offer').textContent}));
 ok(miss.h===1&&miss.next===at+20&&!/\+1 heart/.test(miss.txt)&&/sooner/.test(miss.txt),'lost Waystone with 0 right: no heart (v50), next Waystone 20 ledges up',{at,...miss});
 if(SH) await p.screenshot({path:SH+'/v49_missed_card.png'});
 await p.waitForTimeout(900); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
 // slow-climb help
 await p.evaluate(()=>{ __G49.tune({win:1.5,gain:1e9}); __G.key('r',true); }); await p.waitForTimeout(2600); await p.evaluate(()=>__G.key('r',false));
 const sl=await p.evaluate(()=>({s:__G49.slow(), q:__G16.popQ().concat(__G16.pops()).map(o=>o.txt)}));
 ok(sl.s.help>0&&sl.q.includes('STEP BACK, THEN RUN!'),'a slow climb gets "STEP BACK, THEN RUN!" and boost jumps',sl);
 await p.evaluate(()=>__G49.tune({win:15,gain:500}));
 // pop-ups sit higher
 await p.waitForTimeout(2000); await p.evaluate(()=>{ __G16.popQ().length=0; __G16.pop(0,__G.man().h+150,'TEST POP','',  '#fff',false); });
 await p.waitForFunction(()=>__G16.pops().some(o=>o.txt==='TEST POP'),null,{timeout:4000});
 const ph=await p.evaluate(()=>{ const o=__G16.pops().find(o=>o.txt==='TEST POP'); return Math.round(o.h-__G.man().h); });
 ok(ph>=380,'routine pop-ups sit about 400 px above the climber (were 120-200)',ph);
 // end screen
 await p.evaluate(()=>{ const S=__G.state(); S.top=14300; S.answered=33; S.correct=17; S.mv={dbl:1,wall:1,glide:1,dash:1,triple:1}; S.rush={i:0,n:2}; __G.end(); });
 await p.waitForFunction(()=>__G.state().over); await p.waitForTimeout(1200);
 const end=await p.evaluate(()=>{ const z=document.getElementById('jmr-endzone'), box=document.querySelector('#jm-end .jm-box').getBoundingClientRect(); return {z:z&&z.textContent, tiles:[...document.querySelectorAll('#jm-endstats .jm-stat')].map(e=>e.textContent), pts:document.getElementById('jmr-endpts').textContent, top:Math.round(box.top), bottom:Math.round(box.bottom), vh:innerHeight}; });
 ok(/MOON BASE REACHED!/.test(end.z)&&/715 m climbed/.test(end.z),'end screen leads with the zone and metres',end.z);
 ok(end.tiles.join('|')==='Climbed715 m|Moves5 of 5|Summit lanterns2|Correct17 of 33','end tiles: Climbed, Moves, Summit lanterns, Correct',end.tiles);
 ok(/Accuracy 52%/.test(end.pts)&&/Height points 1,430/.test(end.pts),'accuracy and points stay on a small line',end.pts);
 ok(end.top>=0&&end.bottom<=end.vh,'the end box fits a 1366x620 Chromebook screen',end);
 if(SH) await p.screenshot({path:SH+'/v49_end_screen.png'});
 ok(!errs.length,'no page errors',errs);
 await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0); })();
