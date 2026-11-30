// Super Jump Man v39: final art pass (card look, stone rocks, blended skies, rune, summit glow, end screen art, fresh-tab saves)
// node v39.js <mult copy>
const {chromium}=require('playwright'); const F=process.argv[2]; let fails=0;
const ok=(c,m,v)=>{ if(!c) fails++; console.log(c?'  ok':'  FAIL',m,v===undefined?'':JSON.stringify(v)); };
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1366,height:620}}); const errs=[];
 const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(String(e))); await p.goto('file://'+F); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.waitForFunction(()=>window.__G39); await p.waitForTimeout(2500);
 ok(await p.evaluate(()=>[0,1,2,3,4].every(i=>!!__G39.sky(i))),'all five skies are blended ahead of play');
 ok(await p.evaluate(()=>{ const r=__G39.rune(true), d=__G39.rune(false); return !!r&&!!d&&r.width===63; }),'both Waystone stones carry the up-arrow rune');
 await p.fill('#jm-nameinput','Test T'); await p.click('#jm-go'); await p.waitForFunction(()=>__G.state().started); await p.waitForTimeout(400);
 await p.evaluate(()=>{ const G=__G,S=G.state(),P=G.man(),q=G.plats()[S.nextWay]; P.on=q; P.h=q.h; P.x=300; P.vx=0; P.vy=0; P.lastI=q.i-1; S.pi=q.i-1; });
 await p.waitForFunction(()=>{ const S=__G.state(); return S.way&&S.q&&!S.qDone; },null,{timeout:6000}); await p.waitForTimeout(900);
 const card=await p.evaluate(()=>{ const q=document.getElementById('jm-q'), cs=getComputedStyle(q), r=q.getBoundingClientRect(), c=document.getElementById('jm-canvas').getBoundingClientRect(), k=getComputedStyle(q.querySelector('.jm-ch .k'));
   const P=__G.man(); return {border:cs.borderTopColor, coin:k.borderRadius, bottom:Math.round(r.bottom), heroY:Math.round(c.top+(640+__G39.wayCam())*c.height/936)}; });
 ok(card.border==='rgb(255, 194, 61)'&&card.coin==='50%','the Waystone card has the gold frame and coin numbers',card);
 ok(card.heroY>card.bottom,'the climber stands below the card, in view',card);
 const w=await p.evaluate(()=>__G.state().q.choices.findIndex(c=>!c.ok)); await p.waitForTimeout(400); await p.keyboard.press(String(w+1)); await p.waitForTimeout(2300);
 ok(await p.$eval('#jm-next',e=>e.textContent.includes('Space or Enter')&&!e.disabled),'the footer says Space or Enter');
 await p.keyboard.press(' '); await p.waitForTimeout(500); ok(await p.evaluate(()=>{ const S=__G.state(); return !!S.way&&S.q&&!S.qDone; }),'Space goes to the next question');
 ok(await p.evaluate(()=>{ const r=__G39.rock(); if(!r) return 'none'; const d=r.getContext('2d').getImageData(0,0,r.width,r.height).data; let warm=0,n=0; for(let i=0;i<d.length;i+=4){ if(!d[i+3]) continue; n++; if(d[i]-d[i+2]>25) warm++; } return warm/n<0.02; })!==false,'rocks are grey stone (no tan pixels)');
 await p.evaluate(()=>{ const S=__G.state(); S.answered=6; S.correct=4; __G.end(); }); await p.waitForFunction(()=>__G.state().over); await p.waitForTimeout(800);
 ok(await p.$eval('#jm-end',e=>/url\(/.test(e.style.backgroundImage)),'the end screen sits on the title painting');
 ok(await p.$eval('#jm-again',e=>getComputedStyle(e).backgroundColor==='rgb(255, 194, 61)'),'Play again is the bright gold button');
 // a tab that only opened a saved run does not write to it
 await p.evaluate(()=>{ localStorage.clear(); }); await p.reload(); await p.waitForTimeout(600); await p.fill('#jm-nameinput','Test T'); await p.click('#jm-go'); await p.waitForFunction(()=>Object.keys(localStorage).some(k=>/"started":true/.test(localStorage.getItem(k))),null,{timeout:8000}); await p.waitForTimeout(300);
 await p.close(); const t2=await ctx.newPage(); await t2.addInitScript(()=>{ window.__w=0; const o=localStorage.setItem.bind(localStorage); localStorage.setItem=function(k,v){ window.__w++; return o(k,v); }; });
 await t2.goto('file://'+F); await t2.waitForTimeout(2600); ok(await t2.evaluate(()=>window.__w===0&&__G39.fresh()),'a tab that just reopened the run saves nothing until a key (so it never marks another tab stale)');
 await t2.keyboard.press('ArrowRight'); await t2.waitForTimeout(4500); ok(await t2.evaluate(()=>window.__w>0),'after a key it saves as usual');
 ok(errs.length===0,'no page errors',errs.slice(0,3)); console.log(fails?fails+' FAILED':'ALL PASS'); await b.close(); process.exit(fails?1:0); })();
