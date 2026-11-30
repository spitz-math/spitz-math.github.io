// Super Jump Man v46: thorn look (zone themes, hit chips + flash, warning notch) and the zone plate stays inside its gold frame
// node v46.js <mult copy>
const {chromium}=require('playwright'); const F=process.argv[2]; let fails=0;
const ok=(c,m,v)=>{ if(!c) fails++; console.log(c?'  ok':'  FAIL',m,v===undefined?'':JSON.stringify(v)); };
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1366,height:620}}); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+F); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.waitForFunction(()=>window.__G46); await p.waitForTimeout(1500);
 ok(await p.evaluate(()=>{ const a=__G46.theme(5600), b=__G46.theme(9600), c=__G46.theme(14600); return a.b!==b.b&&b.b!==c.b; }),'Ice Peaks, Star Tower and Moon Base thorns look different');
 await p.fill('#jm-nameinput','Test T'); await p.click('#jm-go'); await p.waitForFunction(()=>__G.state().started); await p.waitForTimeout(600);
 const plate=await p.evaluate(()=>{ const g=document.getElementById('jmr-sr').getContext('2d'); const d=g.getImageData(0,80,352,1).data; const dark=[]; for(let x=20;x<340;x++){ if(d[x*4]===0x12&&d[x*4+1]===0x0C&&d[x*4+2]===0x2A) dark.push(x); } return [dark[0],dark[dark.length-1]]; });
 ok(plate[0]>=46&&plate[1]<=313,'the zone plate fill stays inside the gold frame (x 46-313)',plate);
 const r=await p.evaluate(()=>{ const S=__G.state(),P=__G.man(); S.nextWay=99999; S.fog=-1e9; let h=5000; while(__G45.side(h)!==1) h+=10;
   for(let k=0;k<30;k++){ const L=__G.plats(); const q0=L[L.length-3]; if(q0.h>h+1500) break; P.on=q0; P.h=q0.h; P.x=q0.cx; P.lastI=q0.i; S.pi=q0.i; __G.step(0.001); }
   S.hearts=3; P.on=null; P.h=h+150; P.x=20; P.vx=-100; P.vy=0; __G.step(1/60); return {chips:__G46.chips(), flash:!!__G46.flash()}; });
 ok(r.chips>=8&&r.flash,'a thorn hit throws chips and flashes the wall',r);
 ok(errs.length===0,'no page errors',errs.slice(0,3)); console.log(fails?fails+' FAILED':'ALL PASS'); await b.close(); process.exit(fails?1:0); })();
