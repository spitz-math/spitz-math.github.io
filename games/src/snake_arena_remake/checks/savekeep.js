// solo save survives a friends match; decoded score code game id
const { chromium } = require('playwright');
const B='http://localhost:8766/games/snake_arena.html';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1366,height:620}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(B+'?set=mult');await p.waitForTimeout(600);await p.fill('#name','Tess T');await p.click('#sn-go');await p.waitForTimeout(3000);
await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await p.waitForTimeout(300);
const before=await p.evaluate(()=>{const o={};for(const k of Object.keys(localStorage))if(/^snake_arena/.test(k))o[k]=localStorage.getItem(k);return o;});
await p.goto(B+'?set=mult&fast=1&net=local&mp=host&room=SVKP&auto=1&name=Tess');await p.waitForTimeout(1500);
const g=await ctx.newPage();g.on('pageerror',e=>errs.push(String(e)));await g.goto(B+'?set=mult&fast=1&net=local&mp=join&room=SVKP&name=Gus');
for(let i=0;i<900;i++){let done=true;for(const q of [p,g]){const ph=await q.evaluate(()=>__G.phase());if(ph!=='end')done=false;
 if(ph==='card'){const qd=await q.evaluate(()=>__G.state().qDone);await q.keyboard.press(qd?'Space':'1');}else if(ph==='mutate')await q.keyboard.press('1');}
 if(done)break;await p.waitForTimeout(150);}
const after=await p.evaluate(()=>{const o={};for(const k of Object.keys(localStorage))if(/^snake_arena/.test(k))o[k]=localStorage.getItem(k);return o;});
const dec=await p.evaluate(()=>{try{return SpitzCode.read?JSON.stringify(SpitzCode.read('85PK-DLW7-73EG-V4AY','Tess T')):'no read'}catch(e){return String(e)}});
const A=JSON.parse(before.snake_arena_v1),Z=JSON.parse(after.snake_arena_v1||'{}');const dk=[...new Set([...Object.keys(A),...Object.keys(Z)])].filter(k=>JSON.stringify(A[k])!==JSON.stringify(Z[k])).map(k=>k+':'+String(JSON.stringify(A[k])).slice(0,80)+' -> '+String(JSON.stringify(Z[k])).slice(0,80));console.log(JSON.stringify({dk,beforeKeys:Object.keys(before),same:before.snake_arena_v1===after.snake_arena_v1,tSame:before.snake_arena_v1_t===after.snake_arena_v1_t,afterKeys:Object.keys(after),saveLen:(before.snake_arena_v1||'').length,dec,errs},null,1));await b.close();})();
