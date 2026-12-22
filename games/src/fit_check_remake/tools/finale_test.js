// node finale_test.js [folder for pictures]: the career finale past 120 covers, played through credit() on the real page
// (needs the --test build and a server on 8765).
const {chromium}=require('playwright'),shots=process.argv[2];let bad=0
const t=(name,ok,x='')=>{console.log((ok?'PASS ':'FAIL ')+name,JSON.stringify(x));if(!ok)bad++}
;(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1366,height:620}}),errs=[];p.on('pageerror',e=>errs.push(e.message))
await p.goto('http://localhost:8765/games/fit_check_test.html?set=mult');await p.waitForFunction(()=>warm42)
for(const [name,o,want] of [
 ['best cover is the oldest of 121',{first:100},{top:[100,81,73],line:'best look',n:'100'}],
 ['tie at 81: the newer cover comes first',{first:81},{top:[81,81,73],line:'best look',n:'81'}],
 ['favourites fill the middle',{first:100,favs:60},{top:[100,81,73],line:'best look',n:'100'}],
 ['old career that already lost covers',{first:73,lost:9},{top:[81,73,73],line:'best on your shelf',n:'81'}]]){
 const r=await p.evaluate(async o=>{
  const v=fit.slice(),one=(k,points,fav)=>({uid:'x'+k,num:k,t:k%12,i:k%3,points,v:v.slice(),fav:!!fav,s:9}),lost=o.lost||0
  account=fresh();Object.assign(account,{stars:1079,shows:40,count:120+lost})
  for(let k=1;k<=120;k++)account.issues.unshift(one(k+lost,k===1?o.first:73,o.favs&&k>30&&k<=30+o.favs))
  account=window.fitCheckAccounts.normalize(JSON.parse(JSON.stringify(account)))   // saved and loaded again
  showID='t'+Math.random();schedule=themes.slice(0,3);round=2;totalsShow=[240,0,0,0]
  const row={id:0,outfit:v.slice(),points:81,styled:5,correct:4};historyShow=[[row],[row],[row]];credit(row);milestone44()
  await new Promise(f=>setTimeout(f,400))
  const top=account.issues.slice().sort((a,b)=>b.points-a.points).slice(0,3)
  return {stars:account.stars,shelf:account.issues.length,count:account.count,top:top.map(x=>x.points),newestFirst:top[0].num>=top[1].num||top[0].points>top[1].points,favs:account.issues.filter(x=>x.fav).length,covers:document.querySelectorAll('.proof44 canvas').length,stats:document.querySelector('.stats44').textContent,text:document.querySelector('.text44 p').textContent}
 },o)
 t(name,r.shelf===120&&r.top.join()===want.top.join()&&r.newestFirst&&r.covers===3&&r.favs===(o.favs||0)&&r.stats.includes(want.n+' '+want.line)&&(want.line==='best look')===r.text.includes('your best covers'),r)
 if(shots)await p.screenshot({path:shots+'/finale_'+(o.lost?'old':o.favs?'favs':o.first)+'.png'})
}
t('no page errors',!errs.length,errs);await b.close();process.exit(bad?1:0)})()
