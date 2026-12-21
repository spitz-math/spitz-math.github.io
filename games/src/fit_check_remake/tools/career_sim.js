// node career_sim.js: about 3 s per row.
// whole careers on the game's own scoring code: p right, tips-only or tip + one own best change
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
await Promise.all([[.7,0,0],[.7,1,0],[.9,1,0],[.5,0,0]].map(async([p,own])=>{const g=await b.newPage();await g.goto('http://localhost:8765/games/fit_check_private.html?set=mult');await g.waitForTimeout(5000);
const r=await g.evaluate(([p,own])=>{saveCareer=()=>{};const out=[];for(let c=0;c<12;c++){Object.assign(account,{stars:0,shows:0,count:0,best:0,issues:[]});fit=[0,0,2,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];bag=[];const themeN={},wins=[];const pts=[],tips={},firstGap=[];let show=0,noTip=0,looksN=0,last=0,combos=new Set(),dry=0,dryMax=0;
 while(account.stars<1080&&show<120){show++;showID='s'+c+'_'+show;if(bag.length<3)bag=shuffle(themes);schedule=bag.splice(0,3);totalsShow=[0,0,0,0];historyShow=[];looks=[];const tier0=steps32.filter(s=>s[0]<=account.stars).length;let t=0;
  for(round=0;round<3;round++){prep();looksN++;const th=themes.indexOf(schedule[round]);themeN[th]=(themeN[th]||0)+1;const R=()=>+(Math.random()<p);const a=R()+R(),bb=R()+R();
   if(a){const e=fitNote38(a===2);if(e){fit=e.v.slice()}else noTip++}
   if(own){const e=fitNote38(false);if(e)fit=e.v.slice()}
   correct=a+bb;const w=bb>0?.8:.6;let h=0;const fr=[0,1,2,3].map(()=>{const k=Math.random()<w;h+=k;return k});if(bb===2&&h<4)h++;
   const you={id:0,...tally(fit,h,correct,schedule[round],fr),correct,styled:styledGain()};for(const r of [you,...opponents])totalsShow[r.id]+=r.points;historyShow.push([you,...opponents]);t+=you.points;credit(you);combos.add(th+':'+fit.slice(0,3)+fit.slice(15,18))}
  pts.push(t);wins.push(totalsShow[0]===Math.max(...totalsShow));const n1=steps32.filter(s=>s[0]<=account.stars).length;if(n1>tier0){dry=0}else{dry++;dryMax=Math.max(dryMax,dry)}}
 const q=a=>Math.round(a.reduce((x,y)=>x+y,0)/a.length*10)/10,th=Math.floor(show/3);
 out.push({show,theme:q(Object.values(themeN)),pts:[q(pts.slice(0,th)),q(pts.slice(th,2*th)),q(pts.slice(2*th))],win:[wins.slice(0,th),wins.slice(th,2*th),wins.slice(2*th)].map(a=>Math.round(100*a.filter(Boolean).length/a.length)),distinct:Math.round(100*combos.size/looksN),dryMax,noTip:Math.round(100*noTip/looksN)})}
 const m=k=>out.map(o=>o[k]);const avg=a=>Math.round(a.reduce((x,y)=>x+y,0)/a.length*10)/10;
 return {shows:avg(m('show')),range:[Math.min(...m('show')),Math.max(...m('show'))],timesEachTheme:avg(m('theme')),pts3rds:[0,1,2].map(i=>avg(m('pts').map(x=>x[i]))),win3rds:[0,1,2].map(i=>avg(m('win').map(x=>x[i]))),distinctPct:avg(m('distinct')),dryMax:avg(m('dryMax'))}},[p,own]);console.log(p,own?'tip+own best change':'tips only',JSON.stringify(r))}));await b.close()})()
