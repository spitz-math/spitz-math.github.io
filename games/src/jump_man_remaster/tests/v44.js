// Super Jump Man v44: moving ledges are drawn where they really are (arrows hug them); gems and Waystones never go faint behind the speed trail
// node v44.js <mult copy>
const {chromium}=require('playwright'); const F=process.argv[2]; let fails=0;
const ok=(c,m,v)=>{ if(!c) fails++; console.log(c?'  ok':'  FAIL',m,v===undefined?'':JSON.stringify(v)); };
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1366,height:620}}); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+F); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.waitForFunction(()=>window.__G44); await p.waitForTimeout(2000);
 await p.fill('#jm-nameinput','Test T'); await p.click('#jm-go'); await p.waitForFunction(()=>__G.state().started); await p.waitForTimeout(400);
 await p.evaluate(()=>{ const S=__G.state(); S.nextWay=999; const q=__G.plats()[12],P=__G.man(); P.on=q; P.h=q.h; P.x=q.cx; P.lastI=12; S.pi=12; });
 await p.waitForTimeout(600);
 const a=await p.evaluate(()=>{ const out=[]; for(const k in __G44.plat){ const q=__G.plats()[k]; out.push([+k,Math.round(__G44.plat[k]),Math.round(q.cx)]); } return out; });
 await p.waitForTimeout(700);
 const b2=await p.evaluate(()=>{ const out={}; for(const k in __G44.plat) out[k]=Math.round(__G44.plat[k]); return out; });
 const moved=a.filter(r=>b2[r[0]]!==undefined&&Math.abs(b2[r[0]]-r[1])>3).length;
 ok(a.length>0&&moved>0,'moving ledges are drawn at a new place as they move',{a,b2});
 ok(await p.evaluate(()=>{ const P=__G.man(); for(const k in __G44.plat){ const q=__G.plats()[k]; if(Math.abs(__G44.plat[k]-__G.cxAt(q))>40) return false; } return true; }),'each moving ledge is drawn where it stands for collisions');
 // run fast so the speed trail shows, then check the gems are drawn at full strength
 await p.evaluate(()=>{ const P=__G.man(); P.vx=__G.consts.VMAX; }); await p.keyboard.down('ArrowRight'); await p.waitForTimeout(350);
 const ga=await p.evaluate(()=>__G44.gemA); await p.keyboard.up('ArrowRight');
 ok(ga===1,'gems are drawn at full strength while the speed trail shows',ga);
 ok(errs.length===0,'no page errors',errs.slice(0,3)); console.log(fails?fails+' FAILED':'ALL PASS'); await b.close(); process.exit(fails?1:0); })();
