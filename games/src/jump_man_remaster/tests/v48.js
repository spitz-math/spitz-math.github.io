// Super Jump Man v48: the speed pass draws the same pixels as before.
// The game keeps the old drawing behind a test switch (__G48.old). At a paused, frozen moment this test draws the frame the new way,
// the old way and the new way again, and compares the tower canvas and both side panels pixel by pixel.
// node v48.js <mult copy>
const {chromium}=require('playwright'); const F=process.argv[2]; let fails=0;
const ok=(c,m,v)=>{ if(!c) fails++; console.log(c?'  ok':'  FAIL',m,v===undefined?'':JSON.stringify(v)); };
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1366,height:620}}); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+F); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.waitForFunction(()=>window.__G48&&window.__G45); await p.waitForTimeout(1500);
 await p.fill('#jm-nameinput','Test T'); await p.click('#jm-go'); await p.waitForFunction(()=>__G.state().started); await p.waitForTimeout(600);
 await p.evaluate(()=>{ window.__grab=()=>['jm-canvas','jmr-sl','jmr-sr'].map(id=>{ const c=document.getElementById(id); return c.getContext('2d').getImageData(0,0,c.width,c.height).data; });
   window.__diff=(A,B)=>A.map((a,k)=>{ const q=B[k]; let n=0,mx=0; for(let i=0;i<a.length;i++){ const d=Math.abs(a[i]-q[i]); if(d){ n++; if(d>mx) mx=d; } } return {n,mx}; });
   window.__frames=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>requestAnimationFrame(()=>r()),160)))); });
 /* stand the climber on a ledge near a height; side 1 = thorns on the left wall, -1 = right, 0 = none wanted */
 const goTo=(from,side)=>p.evaluate(([from,side])=>{ const S=__G.state(),P=__G.man(); S.nextWay=99999; S.fog=-1e9; S.hearts=5; let h=from; if(side) while(__G45.side(h)!==side) h+=10;
   for(let k=0;k<400;k++){ const L=__G.plats(); const q0=L[L.length-3]; if(q0.h>h+200) break; P.on=q0; P.h=q0.h; P.x=q0.cx; P.lastI=q0.i; S.pi=q0.i; __G.step(0.001); }
   const L=__G.plats(), q=L.filter(x=>!x.floor&&x.h>=h-120)[0]||L[L.length-3]; P.on=q; P.h=q.h; P.x=__G.cxAt(q); P.vx=0; P.vy=0; P.lastI=q.i; S.pi=q.i; return Math.round(q.h/20); },[from,side]);
 const scenes=[['low in the tower, no moves yet',300,0,{}],['Ice Peaks, thorns on the left wall, Wall Kick learned',5000,1,{wall:true,dbl:true}],['Ice Peaks, thorns on the right wall',5400,-1,{wall:true,dbl:true,glide:true}],
   ['Star Tower, long and short thorns',9000,1,{wall:true,dbl:true,glide:true,dash:true}],['Moon Base, electric thorns, every move',13200,-1,{wall:true,dbl:true,glide:true,dash:true,triple:true}]];
 for(const [name,from,side,mv] of scenes){
   await p.evaluate(mv=>{ Object.assign(__G.state().mv,mv); },mv); const m=await goTo(from,side);
   let worst={tower:0,left:0,right:0,stable:0,thornPics:0,paused:true};
   for(let round=0;round<7&&worst.stable<4;round++){
     await p.waitForTimeout(round?173:2700);                       /* pops and banners run on real time: let them finish; later rounds catch the thorn sway at other lengths */
     await p.evaluate(()=>{ const S=__G.state(); S.fog=-1e9; S.hearts=5; }); await p.keyboard.press('p'); await p.waitForTimeout(250);
     const r=await p.evaluate(async()=>{ if(!__G16.paused()) return {paused:false}; __G48.old(false); await __frames(); const a=__grab(); __G48.old(true); await __frames(); const o=__grab(); __G48.old(false); await __frames(); const c=__grab();
       return {paused:true, same:__diff(a,c), old:__diff(a,o), thornPics:__G48.thorns(), slots:__G48.slots(), skyFull:__G48.skyFull(__G.man().h/20)}; });
     await p.keyboard.press('p'); await p.waitForTimeout(120);
     if(!r.paused){ worst.paused=false; continue; }
     if(r.same.some(x=>x.n)) continue;                             /* a banner, pop or rock was still moving on real time: not a fair frame, try another */
     worst.stable++;
     worst.tower=Math.max(worst.tower,r.old[0].n); worst.left=Math.max(worst.left,r.old[1].mx); worst.right=Math.max(worst.right,r.old[2].mx); worst.leftN=Math.max(worst.leftN||0,r.old[1].n); worst.rightN=Math.max(worst.rightN||0,r.old[2].n); worst.thornPics=r.thornPics; worst.slots=r.slots; worst.skyFull=r.skyFull; }
   ok(worst.paused&&worst.stable>=3,name+' ('+m+' m): at least 3 paused frames held still, so the comparison is fair',{stillFrames:worst.stable});
   ok(worst.tower===0,name+': the tower canvas is pixel for pixel the same as the old drawing',{pixelsThatDiffer:worst.tower,thornPictures:worst.thornPics,skySkipped:worst.skyFull});
   ok(worst.left<=2&&worst.right<=2,name+': both side panels match the old drawing (a rounding step of 2 in 255 at most)',{left:[worst.leftN,worst.left],right:[worst.rightN,worst.right],slots:worst.slots}); }
 ok(await p.evaluate(()=>__G48.thorns()>0&&__G48.thorns()<=300&&__G48.slots()>10&&__G48.slots()<=141),'kept pictures stay bounded',await p.evaluate(()=>({thorns:__G48.thorns(),slots:__G48.slots()})));
 ok(errs.length===0,'no page errors',errs.slice(0,3)); console.log(fails?fails+' FAILED':'ALL PASS'); await b.close(); process.exit(fails?1:0); })();
