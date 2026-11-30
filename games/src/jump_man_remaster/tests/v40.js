// Super Jump Man v40: sound pass (music Chromebook speakers can play, one sound per Waystone result, no checkpoint chime on a
// Waystone floor, own danger and answer sounds). node v40.js <mult copy>
const {chromium}=require('playwright'); const F=process.argv[2]; let fails=0;
const ok=(c,m,v)=>{ if(!c) fails++; console.log(c?'  ok':'  FAIL',m,v===undefined?'':JSON.stringify(v)); };
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage({viewport:{width:1366,height:620}}); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+F); await p.evaluate(()=>localStorage.clear()); await p.reload(); await p.waitForFunction(()=>window.__G40); await sleep(800);
 ok(await p.evaluate(()=>['learn','fogRise','rockWarn','bonk','crash','correct','miss'].every(k=>typeof __G40.snd[k]==='function')),'the new sounds exist');
 // the song: most of it is now above 250 Hz (was 94% below)
 const mus=await p.evaluate(async()=>{ async function run(type){ const c=new OfflineAudioContext(1,44100*7,44100), f=c.createBiquadFilter(); f.type=type; f.frequency.value=250; f.connect(c.destination);
     const out=c.createGain(); out.gain.value=0.1; out.connect(f); const act=c.createGain(); act.connect(out); const d=c.createDelay(1); const n=c.createBuffer(1,4410,44100), ch=n.getChannelData(0); for(let i=0;i<ch.length;i++) ch[i]=Math.random()*2-1;
     const g={out,act,echo:d,noise:n}; let t=0.05,i=0; while(t<6.6){ __G40.step(c,g,i+64,t,0.1); t+=0.1; i++; } const buf=await c.startRendering(), x=buf.getChannelData(0); let s=0; for(const v of x) s+=v*v; return s; }
   const lo=await run('lowpass'), hi=await run('highpass'); return hi/(lo+hi); });
 ok(mus>0.45,'at least 45% of the song is above 250 Hz, where Chromebook speakers play',Math.round(mus*100)/100);
 await p.fill('#jm-nameinput','Test T'); await p.click('#jm-go'); await p.waitForFunction(()=>__G.state().started); await sleep(600);
 // checkpoint chime: plays on its own, skipped when a Waystone opens at the same moment
 const g1=await p.evaluate(async()=>{ const s0=window.__snd||0; __G40.snd.gold(); await new Promise(r=>setTimeout(r,250)); const a=(window.__snd||0)-s0;
   const s1=window.__snd||0; __G40.snd.gold(); __G40.snd.way(); await new Promise(r=>setTimeout(r,250)); const w=(window.__snd||0)-s1;
   await new Promise(r=>setTimeout(r,400)); const s2=window.__snd||0; __G40.snd.way(); __G40.snd.gold(); await new Promise(r=>setTimeout(r,250)); return {alone:a, goldThenWay:w, wayThenGold:(window.__snd||0)-s2}; });
 ok(g1.alone>=1&&g1.goldThenWay===g1.wayThenGold&&g1.goldThenWay<=1,'the checkpoint chime is skipped when a Waystone opens with it',g1);
 // count the result sounds through a Waystone
 await p.evaluate(()=>{ window.__c={goal:0,learn:0,miss:0,correct:0,wayWon:0}; Object.keys(window.__c).forEach(k=>{ const f=__G40.snd[k]; __G40.snd[k]=function(){ window.__c[k]++; return f.apply(this,arguments); }; }); });
 async function way(right){ await p.evaluate(()=>{ const G=__G,S=G.state(),P=G.man(); G.gen(S.nextWay*200+3000); const q=G.plats()[S.nextWay]; P.on=q; P.h=q.h; P.x=300; P.vx=0; P.vy=0; P.lastI=q.i-1; S.pi=q.i-1; });
   for(let k=0;k<4;k++){ const st=await p.waitForFunction(()=>{ const S=__G.state(); return (S.way&&S.q&&!S.qDone)?'q':S.offer?'offer':null; },null,{timeout:8000}).then(h=>h.jsonValue());
     if(st==='offer') break; await sleep(500); const w=await p.evaluate(r=>__G.state().q.choices.findIndex(c=>r?c.ok:!c.ok),right); await p.keyboard.press(String(w+1)); await sleep(2300);
     if(await p.evaluate(()=>!!__G.state().offer)) break; await p.keyboard.press('Enter'); await sleep(500); }
   await sleep(1200); await p.evaluate(()=>{ if(__G.state().offer) __G.pick(); }); await sleep(500); return p.evaluate(()=>Object.assign({},window.__c)); }
 const lost=await way(false); ok(lost.miss===2&&lost.goal===0&&lost.learn===0&&lost.wayWon===0,'a lost Waystone: one dip per wrong answer, no extra thud, no jingle on the card',lost);
 await p.evaluate(()=>{ Object.keys(window.__c).forEach(k=>window.__c[k]=0); }); await sleep(300);
 const won=await way(true); ok(won.goal===0&&won.wayWon===1&&won.learn===1&&won.correct===2,'a won Waystone: two chimes, the Sky Climb sting once (v43), then a short learned sound',won);
 ok(errs.length===0,'no page errors',errs.slice(0,3)); console.log(fails?fails+' FAILED':'ALL PASS'); await b.close(); process.exit(fails?1:0); })();
