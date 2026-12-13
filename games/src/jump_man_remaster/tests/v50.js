// Super Jump Man v50: end screen fits every set, pinned help pops, heart needs 1 right, Waystones visited / NEXT move, low-climb ending.
// node v50.js <mult copy> [shot folder]
const {chromium}=require('playwright'); const F=process.argv[2], SH=process.argv[3]; let fails=0;
const ok=(c,m,v)=>{ if(!c) fails++; console.log(c?'  ok':'  FAIL',m,v===undefined?'':JSON.stringify(v)); };
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1366,height:620}}); const errs=[];
 const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(String(e))); await p.goto('file://'+F); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.waitForFunction(()=>window.__G50); await p.waitForTimeout(1200);
 await p.fill('#jm-nameinput','Test T'); await p.click('#jm-go'); await p.waitForFunction(()=>__G.state().started); await p.waitForTimeout(400);
 // 1 right + 2 wrong: +1 heart
 await p.evaluate(()=>{ const G=__G,S=G.state(),P=G.man(),q=G.plats()[S.nextWay]; S.hearts=1; P.on=q; P.h=q.h; P.x=300; P.vx=0; P.vy=0; P.lastI=q.i-1; S.pi=q.i-1; });
 await p.waitForFunction(()=>{ const S=__G.state(); return S.way&&S.q&&!S.qDone; },null,{timeout:6000});
 for(let k=0;k<3;k++){ if(!(await p.evaluate(()=>!!__G.state().way))) break; await p.waitForTimeout(450); const right=k===0; const i=await p.evaluate(o=>__G.state().q.choices.findIndex(c=>!!c.ok===o),right); await p.keyboard.press(String(i+1)); await p.waitForTimeout(right?400:2200); await p.keyboard.press('Enter'); await p.waitForTimeout(200); }
 await p.waitForFunction(()=>!!__G.state().offer,null,{timeout:4000});
 const one=await p.evaluate(()=>({h:__G.state().hearts, txt:document.getElementById('jmr-offer').textContent}));
 ok(one.h===2&&/\+1 heart/.test(one.txt),'lost Waystone with 1 right: +1 heart',one);
 await p.waitForTimeout(900); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
 // pinned big pop stays at one screen height while the camera moves
 await p.evaluate(()=>{ __G16.popQ().length=0; __G16.pop(0,__G.man().h+200,'PIN TEST','',  '#fff',true); });
 await p.waitForFunction(()=>__G16.pops().some(o=>o.txt==='PIN TEST'),null,{timeout:4000});
 const ys=await p.evaluate(()=>{ const P=__G.man(), o=__G16.pops().find(o=>o.txt==='PIN TEST'); const y0=Math.round(640-(o.h-(P.h))); P.h+=300; __G.step(1/30); return {pin:!!o.pin, py:o.py}; });
 ok(ys.pin&&ys.py===330,'big pop-ups are pinned to one spot on the screen',ys);
 // side panel: Waystones visited + NEXT
 const html=await p.content(); ok(html.includes("'Waystones visited'")&&!html.includes("'Waystones cleared'"),'side panel says Waystones visited');
 ok(html.includes("nx50?'NEXT':'?'"),'the next move to learn is marked NEXT');
 // zero-climb ending
 await p.evaluate(()=>{ const S=__G.state(); S.top=0; S.answered=0; S.correct=0; S.fogOut=true; __G.end(); }); await p.waitForFunction(()=>__G.state().over); await p.waitForTimeout(1000);
 const z=await p.evaluate(()=>({z:document.getElementById('jmr-endzone').textContent, tiles:[...document.querySelectorAll('#jm-endstats .jm-stat')].map(e=>e.textContent), pts:document.getElementById('jmr-endpts').textContent}));
 ok(/LET'S GET CLIMBING!/.test(z.z)&&/Sunset Cliffs at 100 m/.test(z.z),'0 m ending says LET\'S GET CLIMBING!',z.z);
 ok(z.tiles[3]==='Correct—'&&/Accuracy —/.test(z.pts),'no questions: Correct and Accuracy show a dash',z);
 if(SH) await p.screenshot({path:SH+'/v50_zero_end.png'});
 ok(!errs.length,'no page errors',errs);
 await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0); })();
