// node offline_test.js <site repo> [folder for pictures]   (needs the --test build; brings its own https server, openssl on the path)
// 1 one visit saves the page: it opens and plays with the site gone, straight to the game, via the Arcade page, after another
//   arcade game already started the offline worker, or on the visit after one that was cut short
// 2 the menu shows while school sign-in is still checking; a held Play opens the right career; a guest gets in after the wait
const {chromium}=require('playwright'),https=require('https'),fs=require('fs'),path=require('path'),os=require('os'),{execFileSync}=require('child_process')
const site=path.resolve(process.argv[2]),shots=process.argv[3],PORT=8771,HOST='https://localhost:'+PORT+'/',GAME=HOST+'games/fit_check_test.html?set=mult'
let bad=0,down=false;const t=(name,ok,x='')=>{console.log((ok?'PASS ':'FAIL ')+name,typeof x==='string'?x:JSON.stringify(x));if(!ok)bad++}
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.ttf':'font/ttf','.css':'text/css','.svg':'image/svg+xml'}
const d=fs.mkdtempSync(path.join(os.tmpdir(),'fc-cert-'))
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost','-keyout',d+'/k.pem','-out',d+'/c.pem'],{stdio:'ignore'})
const srv=https.createServer({key:fs.readFileSync(d+'/k.pem'),cert:fs.readFileSync(d+'/c.pem')},(q,r)=>{
 if(down)return q.socket.destroy()
 let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html'
 fs.readFile(path.join(site,path.normalize(p)),(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TYPES[path.extname(p)]||'application/octet-stream','Cache-Control':'max-age=600'});r.end(b)})
})
fs.rmSync(d,{recursive:true})
const drop=on=>{down=on;if(on)srv.closeAllConnections()}
const saved=p=>p.evaluate(async()=>{const c=await caches.open((await caches.keys()).find(k=>/^spitz-v/.test(k))||'none');const have=(await c.keys()).map(q=>new URL(q.url).pathname);return siteFiles44.concat('fit_check_test.html').filter(f=>!have.includes('/games/'+f))})
const args=['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost','--ignore-certificate-errors']
async function offline(from){
 const hub=from==='hub',name={hub:'via the Arcade page',direct:'straight to the game',game:'after another arcade game',cut:'after a visit cut short'}[from],b=await chromium.launch({args}),c=await b.newContext({viewport:{width:1366,height:620},ignoreHTTPSErrors:true});let p=await c.newPage();const errs=[];c.on('page',x=>x.on('pageerror',e=>errs.push(e.message)));p.on('pageerror',e=>errs.push(e.message))
 if(hub){await p.goto(HOST+'arcade/',{waitUntil:'load'});await p.waitForTimeout(1500)}
 if(from==='game'){await p.goto(HOST+'games/fit_check.html?set=mult');await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:15000});await p.waitForTimeout(500)}
 if(from==='cut'){await p.goto(GAME);await p.waitForFunction(()=>artState44==='ok');await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:15000});await p.evaluate(async()=>{const c=await caches.open((await caches.keys())[0]);for(const f of siteFiles44)if(/guide|panel|drawing-1/.test(f))await c.delete(new URL(f,location.href).href)})}   // as if the tab closed before these were saved
 await p.goto(GAME);await p.waitForFunction(()=>warm42,null,{timeout:30000})
 if(from==='game'||from==='cut')t(name+': the worker already runs',await p.evaluate(()=>!!navigator.serviceWorker.controller))
 let left=['?'];for(let i=0;i<40&&left.length;i++){await p.waitForTimeout(250);left=await saved(p)}
 t(name+': one visit saves the page and all its files',!left.length,left)
 await p.close();return {b,c,errs,name}
}
async function reopen({b,c,errs,name}){
 for(const wifi of ['Wi-Fi on but the site is gone','no Wi-Fi at all']){
  await c.setOffline(wifi[0]==='n');const p=await c.newPage(),t0=Date.now();await p.goto(GAME);await p.waitForSelector('#fc-go',{timeout:20000});const ms=Date.now()-t0
  await p.click('#fc-go');await p.waitForFunction(()=>mode==='invite'&&!document.querySelector('.cover35'),null,{timeout:30000});await p.keyboard.press('Enter')
  const ok=await p.waitForFunction(()=>mode==='style',null,{timeout:9000}).then(()=>true,()=>false)
  const q=await p.evaluate(()=>{const x=document.createElement('img');x.src=siteFiles44.find(f=>/guide/.test(f));return x.decode().then(()=>true,()=>false)}),song=await p.evaluate(()=>fetch(siteFiles44.find(f=>/title_.*ogg/.test(f))).then(r=>r.ok,()=>false))
  t(name+', '+wifi+': opens and reaches styling, help picture and music saved',ok&&q&&song,'menu '+ms+' ms')
  if(shots)await p.screenshot({path:shots+'/offline_'+(wifi[0]==='n'?'none':'gone')+'.png'});await p.close()
 }
 await c.setOffline(false);t(name+': no page errors',!errs.length,errs);await b.close()
}
async function signin(){
 const b=await chromium.launch({args})
 for(const [name,kind,press] of [['student, Play held','signed','Enter'],['student, My career held','signed','career'],['student, nothing pressed','signed',''],['guest, Play held','guest','Enter'],['sign-in fails, Play held','error','Enter']]){
  const c=await b.newContext({viewport:{width:1366,height:620},ignoreHTTPSErrors:true}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message))
  await p.addInitScript(kind=>{let real;Object.defineProperty(window,'fitCheckAccounts',{get:()=>real,set(v){real={...v,open:()=>new Promise((ok,no)=>window.answer=()=>kind==='error'?no(Error('x')):ok(kind==='guest'?null:{load:async()=>({careerVersion:2,stars:123,shows:4,count:0,best:200,issues:[],pieces:[]}),save:async()=>true}))}}})},kind)
  const t0=Date.now();await p.goto(GAME,{waitUntil:'commit'});await p.waitForSelector('#fc-go',{timeout:20000});const ms=Date.now()-t0
  await p.waitForFunction(()=>artState44==='ok');await p.waitForTimeout(400)
  if(press==='career')await p.getByRole('button',{name:/My career/}).click();else if(press)await p.keyboard.press(press);else await p.keyboard.press('ArrowDown')
  const during=await p.evaluate(()=>({mode,cover:!!document.querySelector('.cover35'),desk:!journal.hidden,note:document.querySelector('.wait42')?.textContent||'',warm42}))
  if(shots&&press==='Enter'&&kind==='signed')await p.screenshot({path:shots+'/checking.png'})
  await p.evaluate(()=>answer());await p.waitForFunction(()=>warm42,null,{timeout:9000});await p.waitForTimeout(300)
  const after=await p.evaluate(()=>({mode,stars:account.stars,cover:!!document.querySelector('.cover35'),desk:!journal.hidden,note:!!document.querySelector('.wait42'),row:$('careerRow').textContent,focus:document.activeElement.textContent.slice(0,9),themes:schedule.length,covers:document.querySelectorAll('.cover35').length}))
  const stars=kind==='signed'?123:0
  t(name+': menu first ('+ms+' ms), held while checking',during.cover&&!during.desk&&!during.warm42&&(!press||/Checking your school account/.test(during.note)),during)
  t(name+': then the right career',after.stars===stars&&after.row.includes(stars+' ★')&&!after.note&&after.themes===3&&(press==='Enter'?!after.cover:press==='career'?after.desk:after.covers===1&&/^01My care|^My career|^Play/.test(after.focus)),after)
  t(name+': no page errors',!errs.length,errs);await c.close()
 }
 await b.close()
}
srv.listen(PORT,async()=>{
 await signin();const runs=await Promise.all(['direct','hub','game','cut'].map(offline));drop(true);await Promise.all(runs.map(reopen))
 srv.close();srv.closeAllConnections();console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0)
})
