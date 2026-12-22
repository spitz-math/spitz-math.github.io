// node menu_test.js [folder for pictures]: the main menu when its painted title is normal, missing, hanging, corrupt or late
// (needs --test and --standalone . games/fc_sa.html builds and a server on 8765). Every menu button must be visible and
// work by pointer and keyboard, and Back to Arcade must stay on top.
const {chromium}=require('playwright'),shots=process.argv[2];let bad=0
const t=(name,ok,x='')=>{console.log((ok?'PASS ':'FAIL ')+name,x);if(!ok)bad++}
;(async()=>{const b=await chromium.launch()
async function open(kind,page='fit_check_test.html'){
 const c=await b.newContext({viewport:{width:1366,height:620}}),p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message))
 p.free=()=>{};const wait=new Promise(f=>p.free=f)
 if(kind!=='normal')await p.route(/title_\w+\.webp/,async r=>{
  if(kind==='missing')return r.abort()
  if(kind==='404')return r.fulfill({status:404,body:'no'})
  if(kind==='corrupt')return r.fulfill({status:200,contentType:'image/webp',body:Buffer.from('RIFFxxxxWEBPnot a picture')})
  if(kind==='late'){await wait;return r.continue().catch(()=>{})}
  // hanging: never answered
 })
 const t0=Date.now();await p.goto('http://localhost:8765/games/'+page+'?set=mult',{waitUntil:'commit'});await p.waitForSelector('#fc-go',{timeout:20000});p.menuMs=Date.now()-t0
 return p
}
const look=p=>p.evaluate(()=>{const cover=document.querySelector('.cover35'),painted=main.classList.contains('painted44')
 const bs=[...cover.querySelectorAll('.nav35 button')].map(n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return {text:n.textContent,seen:s.color!=='rgba(0, 0, 0, 0)'&&parseFloat(s.fontSize)>=16,hit:n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),box:[r.x,r.y,r.width,r.height].map(Math.round).join()}})
 const a=cover.querySelector('.arcade35'),r=a.getBoundingClientRect();return {painted,bs,back:a.contains(document.elementFromPoint(r.x+9,r.y+9))}})
let boxes
for(const kind of ['normal','missing','404','corrupt','hanging','late']){
 const p=await open(kind)
 if(kind==='normal')await p.waitForFunction(()=>main.classList.contains('painted44'))
 const s=await look(p);if(kind==='normal')boxes=s.bs.map(x=>x.box).join('|')
 t(kind+': '+(kind==='normal'?'painted title':'plain labels readable'),kind==='normal'?s.painted:!s.painted&&s.bs.every(x=>x.seen),'menu '+p.menuMs+' ms')
 t(kind+': five buttons and Back can be clicked, same places',s.bs.length===5&&s.bs.every(x=>x.hit)&&s.back&&s.bs.map(x=>x.box).join('|')===boxes)
 if(shots)await p.screenshot({path:shots+'/menu_'+kind+'.png'})
 if(kind==='late'){p.free();await p.waitForFunction(()=>main.classList.contains('painted44'),null,{timeout:9000});const after=await look(p);t('late: painted title takes over',after.painted&&after.bs.every(x=>!x.seen));if(shots)await p.screenshot({path:shots+'/menu_late_after.png'})}
 await p.waitForFunction(()=>warm42,null,{timeout:30000})
 await p.getByRole('button',{name:/How to play/}).click();t(kind+': How to play by pointer',await p.evaluate(()=>document.querySelector('.cover35').dataset.page==='0'))
 if(shots&&kind==='missing')await p.screenshot({path:shots+'/help_missing.png'})
 await p.keyboard.press('Escape');for(const [k,to] of [['ArrowUp',/My magazines/],['ArrowUp',/My career/],['ArrowUp',/Play/]]){await p.keyboard.press(k);const f=await p.evaluate(()=>document.activeElement.textContent);if(!to.test(f))t(kind+': arrows',false,f)}
 await p.keyboard.press('Enter');t(kind+': Play by keyboard',await p.evaluate(()=>mode==='invite'&&!document.querySelector('.cover35')))
 // the menu again, from the lobby
 await p.click('.home35');const again=await look(p);t(kind+': menu reopened still usable',again.bs.every(x=>x.hit&&(again.painted||x.seen)))
 await p.click('#fc-go');t(kind+': Play by pointer',await p.evaluate(()=>!document.querySelector('.cover35')))
 t(kind+': no page errors',!p.errs.length,p.errs.join());await p.context().close()
}
{const p=await open('normal','fc_sa.html');await p.waitForFunction(()=>main.classList.contains('painted44')&&warm42,null,{timeout:20000});t('one-file copy: painted title',/data:image/.test(await p.evaluate(()=>getComputedStyle(document.querySelector('.cover35')).backgroundImage)));await p.context().close()}
// a closet picture that hangs once is asked for again
{const c=await b.newContext(),p=await c.newPage();let n=0;await p.clock.install();await p.route(/drawing-05/,r=>{if(n++)r.continue()});await p.goto('http://localhost:8765/games/fit_check_test.html?set=mult');await p.waitForSelector('#fc-go');await p.waitForTimeout(1500);await p.clock.runFor(31000);await p.waitForTimeout(500);await p.clock.runFor(2000);let ok=true;for(let i=0;i<40&&!(ok=await p.evaluate(()=>warm42));i++){await p.waitForTimeout(200);await p.clock.runFor(200)}t('closet picture that hangs is asked for again',ok,'tries '+n)}
await b.close();console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0)})()
