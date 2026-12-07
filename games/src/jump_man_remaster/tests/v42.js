// Super Jump Man v42: balance check fixes (reload keeps a fall, idle sign, restart box Y off + Yes twice). node v42.js <mult copy>
const {chromium}=require('playwright'); const F=process.argv[2]; let fails=0;
const ok=(c,m,v)=>{ if(!c) fails++; console.log(c?'  ok':'  FAIL',m,v===undefined?'':JSON.stringify(v)); };
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1366,height:620}}); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+F); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.waitForFunction(()=>window.__G42); await sleep(500);
 ok(await p.$eval('#sz-askyes',e=>!/\(Y\)/.test(e.textContent)),'the restart box no longer offers Y');
 await p.fill('#jm-nameinput','Test T'); await p.click('#jm-go'); await p.waitForFunction(()=>__G.state().started); await sleep(400);
 // idle hint with no keys
 await sleep(6500); ok(await p.evaluate(()=>(__G.state().idleT||0)>6),'standing still 6 s raises the idle sign',await p.evaluate(()=>__G.state().idleT));
 // reload in mid-fall keeps the fall
 await p.evaluate(()=>{ const G=__G,S=G.state(),P=G.man(),q=G.plats()[6]; P.on=q; P.h=q.h; P.x=G.cxAt(q); P.lastI=q.i; S.pi=q.i; S.top=Math.max(S.top,q.h); });
 await p.keyboard.press('ArrowRight'); await sleep(900);
 const hi=await p.evaluate(()=>__G.man().h);
 await p.evaluate(()=>{ const G=__G,P=G.man(),q=G.plats()[6]; P.on=null; P.vy=-500; P.x=G.cxAt(q)>500?60:1000; }); await sleep(450);
 const mid=await p.evaluate(()=>__G.man().h); await p.reload(); await p.waitForFunction(()=>window.__G42); await sleep(800);
 const after=await p.evaluate(()=>({h:__G.man().h,pi:__G.state().pi}));
 ok(mid<hi-40&&after.h<=mid+1&&after.pi<6,'a reload in mid-fall lands you below, not back on the ledge you jumped from',{hi:Math.round(hi),mid:Math.round(mid),after});
 // restart box
 await p.keyboard.press('Escape'); await sleep(300); await p.keyboard.press('ArrowLeft'); await sleep(300);
 await p.keyboard.down('Shift'); await p.keyboard.press('R'); await p.keyboard.up('Shift'); await sleep(1300);
 await p.keyboard.press('y'); await sleep(400); ok(await p.evaluate(()=>__G.state().started&&!document.getElementById('sz-ask').hidden),'Y does nothing in the restart box');
 await p.click('#sz-askyes'); await sleep(700); const a1=await p.evaluate(()=>({started:__G.state().started,ask:__G42ask()}));   /* 0.7 s: the shared kit ignores a second press under 0.6 s (mash rule, 2026-11-30) */
 ok(a1.started&&a1.ask.armed===1&&/Tap again/.test(a1.ask.label),'one tap on Yes only arms it',a1);
 await p.click('#sz-askyes'); await sleep(1500); ok(await p.evaluate(()=>!__G.state().started),'a second tap starts a new game');
 ok(errs.length===0,'no page errors',errs.slice(0,3)); console.log(fails?fails+' FAILED':'ALL PASS'); await b.close(); process.exit(fails?1:0); })();
