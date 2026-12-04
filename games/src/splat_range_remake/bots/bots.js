// Balance bots for the Splat Range remake. node bots.js [runsPerPolicy] [tune JSON]
const {chromium}=require('playwright');
const RUNS=+process.argv[2]||6, TUNE=process.argv[3]?JSON.parse(process.argv[3]):{};
const POL={
  strong:{acc:1,rate:2.6,react:0.3,sigma:18,lead:1},
  typical:{acc:0.7,rate:2.0,react:0.45,sigma:30,lead:0.75},
  weak:{acc:0.5,rate:1.5,react:0.6,sigma:42,lead:0.5},
  wrong_good:{acc:0,rate:2.6,react:0.3,sigma:18,lead:1},
  guess_good:{acc:'guess',rate:2.6,react:0.3,sigma:18,lead:1},
  typical_aim_all_right:{acc:1,rate:2.0,react:0.45,sigma:30,lead:0.75},
  spot:{acc:1,spot:1},
  idle:{acc:'idle',idle:1}
};
function botFn(){ /* runs in the page */
  window.runBot=function(P,tune,seed){ let rs=seed*9301+49297; let ms=seed*7+3; Math.random=()=>{ ms=(ms*48271)%2147483647; return (ms-1)/2147483646; }; const Math_random=()=>{ rs=(rs*16807)%2147483647; return (rs-1)/2147483646; }; Object.assign(__G.tune,tune||{}); const S0=__G.state(); let simT=0, cardT=0, cur=null, since=0, nextAt=0;
    function gauss(){ return (Math_random()+Math_random()+Math_random()-1.5)*1.15; }
    function answer(){ if(P.acc==='idle') return false; if(P.acc==='guess') return Math_random()<0.25; return Math_random()<P.acc; }
    function act(){ const G=__G.stage(); if(!G||G.phase!=='play') { cur=null; return; } since+=1/60; if(P.idle) return;
      const S=__G.state();
      if(P.spot){ if(since>=nextAt){ nextAt=since+0.1; __G.aim.x=960; __G.aim.y=600; __G.shoot(960,600); } return; }
      if(since<nextAt) return;
      let ts=__G.targets().filter(t=>!t.bud&&t.y>260&&t.y<1000&&t.x>40&&t.x<1880);
      if(G.id==='quick'&&G.qd===0){ if(Math_random()<0.002) { __G.shoot(960,600); nextAt=since+1/P.rate; } return; }
      if(G.id==='alley'){ if(G.aqWait>0||G.aqT<2.5) return; const q=S.q; const right=Math_random()<(P.acc==='guess'?0.25:P.acc); ts=ts.filter(t=>right?q.choices[t.ci].ok:!q.choices[t.ci].ok); if(!ts.length) return; }
      if(!ts.length) return;
      if(!cur||!ts.some(t=>t.id===cur.id)){ ts.sort((a,b)=>(b.gold-a.gold)||(Math.hypot(a.x-__G.aim.x,a.y-__G.aim.y)-Math.hypot(b.x-__G.aim.x,b.y-__G.aim.y))); cur=ts[0]; nextAt=since+P.react; return; }
      const t=ts.find(t=>t.id===cur.id); cur=t;
      const ft=0.12*P.lead; const w=__G.wind()*(P.lead>=1?1:P.lead);
      const x=t.x+t.vx*ft-w+gauss()*P.sigma, y=t.y+t.vy*ft+0.5*(t.ay||0)*ft*ft+gauss()*P.sigma;
      __G.aim.x=x; __G.aim.y=y; __G.shoot(x,y); nextAt=since+1/P.rate*(0.85+Math_random()*0.3);
      if(S.bombs>0&&ts.length>=4&&Math_random()<0.02) __G.bomb(); }
    let guard=0;
    while(!__G.state().over&&guard++<4000){ const r=__G.sim(1,act); simT+=1;
      if(__G.rk.busy()&&__G.state().card!==undefined){ let pat=''; const a1=answer(), a2=answer(); pat+=a1?'R':'W'; pat+=a2?'R':'W'; if(pat==='RW'||pat==='WR'){ pat+=answer()?'R':'W'; } __G.botCard(pat); cardT+=pat.length*7+2; } }
    const S=__G.state(); return {score:S.score,stage:S.stage,won:S.won,tickets:S.tickets,cleared:S.cleared,asked:S.answered,right:S.correct,min:+((simT+cardT)/60).toFixed(1),bestCombo:S.bestCombo,order:S.order.slice(1).join(' '),hist:S.hist}; };
}
(async()=>{const b=await chromium.launch(); const out={};
for(const [name,P] of Object.entries(POL)){ out[name]=[];
  for(let i=0;i<RUNS;i++){ const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto('http://localhost:8123/games/src/splat_range_remake/game.html?set=slope'); await p.waitForTimeout(300);
    await p.evaluate(i=>{ localStorage.clear(); localStorage.setItem('sr_test_seed',String(1000+i)); },i); await p.fill('#sr-nameinput','Bot'); await p.click('#sr-go'); await p.waitForTimeout(150);
    await p.evaluate(botFn); const r=await p.evaluate(([P,T,S])=>runBot(P,T,S),[P,TUNE,1000+i]); if(errs.length) r.errs=errs.slice(0,2); out[name].push(r); await p.close(); } }
for(const [n,rs] of Object.entries(out)){ const avg=k=>(rs.reduce((a,r)=>a+(+r[k]),0)/rs.length);
  console.log(n.padEnd(22),'score',Math.round(avg('score')).toString().padStart(7),' stage',avg('stage').toFixed(1),' wins',rs.filter(r=>r.won).length+'/'+rs.length,' asked',avg('asked').toFixed(1),' min',avg('min').toFixed(1), rs.some(r=>r.errs)?'ERR '+JSON.stringify(rs.find(r=>r.errs).errs):''); }
require('fs').writeFileSync('/home/user/sr_test/last_bots.json',JSON.stringify(out,null,1));
await b.close();})();
