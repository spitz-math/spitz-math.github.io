const { chromium } = require('playwright');const [U,bot,seed]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(U+'?set=mult&bot='+bot+'&seed='+seed+'&fast=1');for(let i=0;i<600;i++){if(await p.evaluate(()=>__G.phase())==='end')break;await p.waitForTimeout(500);}
console.log(bot,JSON.stringify(await p.evaluate(()=>{const S=__G.state();return [S.score,S.answered,S.correct,S.place]})),errs.length);await b.close();})();
