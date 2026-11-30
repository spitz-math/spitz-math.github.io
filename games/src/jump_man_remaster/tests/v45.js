// Super Jump Man v45: thorn walls from Ice Peaks up (no kick, knock + heart), rocks aimed at wall huggers, faster top-zone fog
// node v45.js <mult copy>
const {chromium}=require('playwright'); const F=process.argv[2]; let fails=0;
const ok=(c,m,v)=>{ if(!c) fails++; console.log(c?'  ok':'  FAIL',m,v===undefined?'':JSON.stringify(v)); };
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1366,height:620}}); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+F); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.waitForFunction(()=>window.__G45); await p.waitForTimeout(1500);
 ok(await p.evaluate(()=>{ for(let h=0;h<5000;h+=10) if(__G45.side(h)) return false; return true; }),'no thorn walls below Ice Peaks');
 const bands=await p.evaluate(()=>{ const out=[]; let last=0; for(let h=5000;h<16000;h+=5){ const s=__G45.side(h); if(s&&!last) out.push([h,s]); last=s; } return out; });
 ok(bands.length>=8&&bands.some(x=>x[1]===1)&&bands.some(x=>x[1]===-1),'thorn stretches come on both side walls',bands.slice(0,4));
 const gaps=bands.slice(1).map((x,i)=>x[0]-bands[i][0]); ok(gaps[gaps.length-1]<gaps[0],'thorns come closer together higher up',[gaps[0],gaps[gaps.length-1]]);
 await p.fill('#jm-nameinput','Test T'); await p.click('#jm-go'); await p.waitForFunction(()=>__G.state().started); await p.waitForTimeout(400);
 const r=await p.evaluate((h0)=>{ const S=__G.state(),P=__G.man(); S.nextWay=99999; S.mv.wall=1; S.hearts=3; P.on=null; P.h=h0+150; P.x=20; P.vx=-100; P.vy=200; P.wallT=__G.gt(); P.wallSide=1; P.kickSide=0;
   const k0=S.kicks||0; __G.jump(); __G.step(1/60); return {kicked:(S.kicks||0)>k0}; }, bands[0][1]===1?bands[0][0]:bands[1][0]);
 ok(!r.kicked,'a jump at a thorn wall is not a Wall Kick',r);
 await p.waitForTimeout(250);
 const r2=await p.evaluate(()=>({hearts:__G.state().hearts,vx:__G.man().vx}));
 ok(r2.hearts===2&&r2.vx>0,'touching thorns in the air knocks you away and costs a heart',r2);
 ok(await p.waitForFunction(()=>__G45.said(),null,{timeout:3000}).then(()=>true,()=>false),'the Thorn Walls banner shows the first time');
 const r3=await p.evaluate((h0)=>{ const S=__G.state(),P=__G.man(); S.hearts=1; P.on=null; P.h=h0+150; P.x=20; P.vx=-100; P.vy=100; __G.step(1/60); __G.step(1/60); return S.hearts; }, bands[0][1]===1?bands[0][0]:bands[1][0]);
 ok(r3===1,'thorns never take the last heart',r3);
 ok(errs.length===0,'no page errors',errs.slice(0,3)); console.log(fails?fails+' FAILED':'ALL PASS'); await b.close(); process.exit(fails?1:0); })();
