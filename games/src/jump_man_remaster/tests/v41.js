// Super Jump Man v41: feel pass (answer tile pop / nudge, heart rings), presentation only. node v41.js <mult copy> [shot dir]
const {chromium}=require('playwright'); const F=process.argv[2], SHOT=process.argv[3]; let fails=0;
const ok=(c,m,v)=>{ if(!c) fails++; console.log(c?'  ok':'  FAIL',m,v===undefined?'':JSON.stringify(v)); };
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(b,reduce){ const ctx=await b.newContext({viewport:{width:1366,height:620},reducedMotion:reduce?'reduce':'no-preference'}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('file://'+F); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.waitForFunction(()=>window.__G41); await sleep(600);
  await p.fill('#jm-nameinput','Test T'); await p.click('#jm-go'); await p.waitForFunction(()=>__G.state().started); await sleep(500);
  await p.evaluate(()=>{ const G=__G,S=G.state(),P=G.man(),q=G.plats()[S.nextWay]; P.on=q; P.h=q.h; P.x=300; P.vx=0; P.vy=0; P.lastI=q.i-1; S.pi=q.i-1; });
  await p.waitForFunction(()=>{ const S=__G.state(); return S.way&&S.q&&!S.qDone; },null,{timeout:6000}); await sleep(700);
  let w=await p.evaluate(()=>__G.state().q.choices.findIndex(c=>c.ok)); await p.keyboard.press(String(w+1)); await sleep(110);
  const right=await p.evaluate(i=>document.querySelectorAll('#jm-choices .jm-ch')[i].className,w); if(SHOT&&!reduce) await p.screenshot({path:SHOT+'/v41_right_pop.png'});
  await sleep(2600); if(await p.evaluate(()=>{ const S=__G.state(); return !(S.way&&S.q&&!S.qDone); })) await p.keyboard.press('Enter'); await sleep(500);
  w=await p.evaluate(()=>__G.state().q.choices.findIndex(c=>!c.ok)); await p.keyboard.press(String(w+1)); await sleep(110);
  const wrong=await p.evaluate(i=>document.querySelectorAll('#jm-choices .jm-ch')[i].className,w);
  await sleep(2500); await p.keyboard.press('Enter'); await sleep(1500); await p.evaluate(()=>{ if(__G.state().offer) __G.pick(); }); await sleep(700);
  await p.evaluate(()=>{ __G.state().hearts=Math.max(1,__G.state().hearts-1); }); await sleep(150);
  const ring=await p.evaluate(()=>{ const r=document.querySelector('.jmf-ring.lost'); if(!r) return null; const a=r.getBoundingClientRect(), c=document.getElementById('jmr-sl').getBoundingClientRect(); return {cls:r.className,inPanel:a.left+a.width/2>c.left&&a.left+a.width/2<c.right}; });
  if(SHOT&&!reduce) await p.screenshot({path:SHOT+'/v41_heart_lost.png'});
  await sleep(900); const gone=await p.evaluate(()=>document.querySelectorAll('.jmf-ring').length);
  await ctx.close(); return {right,wrong,ring,gone,errs}; }
(async()=>{ const b=await chromium.launch();
 const a=await run(b,false); ok(/jmf-pop/.test(a.right),'a right answer pops its tile',a.right); ok(/jmf-nudge/.test(a.wrong),'a wrong answer only nudges its tile',a.wrong);
 ok(a.ring&&a.ring.inPanel&&/shake/.test(a.ring.cls),'a lost heart rings in the left panel',a.ring); ok(a.gone===0,'the rings clean themselves up',a.gone);
 const r=await run(b,true); ok(!/jmf-/.test(r.right)&&!/jmf-/.test(r.wrong),'reduce motion: no tile pop or nudge',[r.right,r.wrong]); ok(r.ring&&!/shake/.test(r.ring.cls),'reduce motion: the heart ring stays, without the shake',r.ring);
 ok(a.errs.length===0&&r.errs.length===0,'no page errors',a.errs.concat(r.errs).slice(0,3)); console.log(fails?fails+' FAILED':'ALL PASS'); await b.close(); process.exit(fails?1:0); })();
