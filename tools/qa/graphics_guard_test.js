/* The graphics guard in games/scorecode.js, rule by rule, on an empty page with one canvas and pretend events. node tools/qa/graphics_guard_test.js
   (exit code 1 when a rule is broken). A real restart in every game: see tools/qa/README.md, "When the browser restarts its graphics". */
const {chromium}=require('playwright'),http=require('http'),path=require('path');
(async()=>{let bad=0;const all=[],W=(p,ms)=>p.waitForTimeout(ms);
 const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html'});r.end('<canvas id=c width=300 height=200></canvas>')}).listen(0);await new Promise(r=>srv.on('listening',r));
 const base=`http://localhost:${srv.address().port}/`,url=base+'games/star_swarm.html',b=await chromium.launch(),G=path.resolve(process.argv[2]||path.join(__dirname,'../../games/scorecode.js'));
 /* went = how often the page set off (counted when it asks for itself, so a slow computer can't hide one), loads = how often it arrived, heads = how often it
    asked the site first; site = what the site answers then: 200, another number, or 0 for no answer */
 const page=async(at=url,twice)=>{const c=await b.newContext(),p=await c.newPage();Object.assign(p,{went:0,loads:0,heads:0,site:200});p.on('load',()=>p.loads++);
  await p.route('**/*',r=>{const q=r.request();if(!q.url().startsWith(base))return r.abort();if(q.method()==='HEAD'){p.heads++;return p.site?p.site===200?r.continue():r.fulfill({status:p.site}):r.abort()}if(q.isNavigationRequest())p.went++;return r.continue()});
  await p.addInitScript({path:G});if(twice)await p.addInitScript({path:G});await p.goto(at);return p};
 const fire=(p,e)=>p.evaluate(e=>document.getElementById('c').dispatchEvent(new Event(e)),e),count=p=>p.evaluate(()=>JSON.parse(sessionStorage.getItem('sz_gfx_reloads')||'[]').length).catch(()=>'the page is gone');
 const again=async(p,n)=>{const t=Date.now();while(p.loads<n&&Date.now()-t<25000)await W(p,100);await W(p,1200);return p.went}; // waits for load number n, then a little longer in case one more follows
 const rule=(name,run)=>all.push({name,run,lines:[]});

 rule('one reload, twice at most',async ok=>{const p=await page();await fire(p,'contextlost');await W(p,200);await fire(p,'contextrestored');ok('lost, then back: one reload',await again(p,2),2);
  await fire(p,'contextrestored');ok('a second restart: one more reload',await again(p,3),3);
  await fire(p,'contextrestored');await W(p,1200);await fire(p,'contextrestored');await W(p,1200);ok('a third and fourth: no reload, so no circle',p.went,3);
  await p.evaluate(()=>{const k='sz_gfx_reloads';sessionStorage.setItem(k,JSON.stringify(JSON.parse(sessionStorage.getItem(k)).map(t=>t-11*60000)))});await fire(p,'contextrestored');ok('ten minutes later it may reload again',await again(p,4),4)});
 rule('many canvases',async ok=>{const p=await page();for(let i=0;i<30;i++)await fire(p,'contextrestored');ok('thirty canvases come back at once: one reload',await again(p,2),2)});
 rule('never comes back',async ok=>{const p=await page();await fire(p,'contextlost');await W(p,2500);ok('lost and not back yet: waits',p.went,1);ok('never comes back: reloads after 4 s',await again(p,2),2)});
 rule('hidden tab',async ok=>{const p=await page();await p.evaluate(()=>{window.h=true;Object.defineProperty(document,'hidden',{get:()=>window.h})});await fire(p,'contextlost');await fire(p,'contextrestored');await W(p,5000);ok('hidden tab: no reload',p.went,1);
  await p.evaluate(()=>{window.h=false;document.dispatchEvent(new Event('visibilitychange'))});ok('seen again: one reload',await again(p,2),2)});
 for(const [how,sw] of [['offline',false],['offline, and a service worker that saved nothing',true]])rule(how,async ok=>{const p=await page();if(sw)await p.evaluate(()=>Object.defineProperty(navigator,'serviceWorker',{get:()=>({controller:{}})}));
  await p.context().setOffline(true);await fire(p,'contextrestored');await W(p,2500);ok(how+': waits, the page stays',[p.went,await count(p)],[1,0]);await p.context().setOffline(false);ok(how+', then online again: one reload',await again(p,2),2)});
 for(const [how,site] of [['the site does not answer',0],['the site answers with an error',503]])rule(how,async ok=>{const p=await page();p.site=site;await fire(p,'contextrestored');await W(p,2500);ok(how+': asks once, waits, the page stays',[p.went,p.heads],[1,1]);p.site=200;ok(how+', then it does: one reload',await again(p,2),2)});
 rule('page says not now',async ok=>{const p=await page();await p.evaluate(()=>{window.SZ_NO_GFX_RELOAD=()=>true});await fire(p,'contextrestored');await W(p,1500);ok('a match with a friend: no reload',p.went,1);await p.evaluate(()=>{window.SZ_NO_GFX_RELOAD=()=>false});ok('the match is over: one reload',await again(p,2),2)});
 rule('closing screen',async ok=>{const p=await page();await p.evaluate(()=>{document.body.insertAdjacentHTML('beforeend','<section id="xx-end">Final score 1,500</section>')});await fire(p,'contextrestored');await W(p,4000);ok('closing screen up: waits, the score stays',p.went,1);
  await p.evaluate(()=>{document.getElementById('xx-end').hidden=true});ok('closing screen gone: one reload',await again(p,2),2)});
 for(const html of ['<section id="end">Final score</section>','<div id="spitzRes">Final score</div>','<div class="spz-code">Score code</div>'])rule(html,async ok=>{const p=await page();await p.evaluate(h=>{document.body.insertAdjacentHTML('beforeend',h)},html);await fire(p,'contextrestored');await W(p,2500);ok('waits on '+html.slice(0,24),p.went,1)});
 for(const [how,css] of [['hidden','display:none'],['see-through','opacity:0'],['invisible','visibility:hidden']])rule(how,async ok=>{const p=await page();await p.evaluate(css=>{document.body.insertAdjacentHTML('beforeend','<div id="xx-end" style="'+css+'">Final score</div>')},css);await fire(p,'contextrestored');ok('closing screen there but '+how+': one reload',await again(p,2),2)});
 rule('damaged counter',async ok=>{const p=await page();await p.evaluate(()=>sessionStorage.setItem('sz_gfx_reloads','{"broken":1}'));await fire(p,'contextrestored');ok('damaged counter: still works',await again(p,2),2)});
 rule('nothing happens',async ok=>{const p=await page();await W(p,1500);ok('nothing happens: no reload, nothing asked',[p.went,p.heads],[1,0])});
 rule('old tab',async ok=>{const p=await page(),p2=await p.context().newPage();await p2.addInitScript({path:G});await p2.goto(url);await W(p,400);const cover=await p.evaluate(()=>!!document.getElementById('sz-tabnote'));await fire(p,'contextrestored');await W(p,2500);ok('the old tab is covered: no reload, the new tab keeps the run',[cover,p.went],[true,1])});
 rule('friends connected',async ok=>{const p=await page();await p.evaluate(()=>{window.firebase={apps:[1]}});await fire(p,'contextrestored');await W(p,2500);ok('friends mode has connected: no reload',p.went,1)});
 rule('friends not connected',async ok=>{const p=await page();await p.evaluate(()=>{window.firebase={apps:[]}});await fire(p,'contextrestored');ok('friends mode loaded but not connected: one reload',await again(p,2),2)});
 rule('not a game',async ok=>{const p=await page(base+'teacher.html');await fire(p,'contextrestored');await W(p,1500);ok('a page that is not a game: no reload',p.went,1)});
 rule('loaded twice',async ok=>{const p=await page(url,true);await fire(p,'contextrestored');ok('the file loaded twice: one reload, counted once',[await again(p,2),await count(p)],[2,1])});

 /* four at a time; the answers are printed in the order above */
 let next=0;await Promise.all([1,2,3,4].map(async()=>{while(next<all.length){const r=all[next++],ok=(n,x,want)=>{const y=JSON.stringify(x)===JSON.stringify(want);if(!y)bad++;r.lines.push((y?'ok   ':'FAIL ')+n+(y?'':'  got '+JSON.stringify(x)+' want '+JSON.stringify(want)))};
  await r.run(ok).catch(e=>{bad++;r.lines.push('FAIL '+r.name+'  '+String(e).split('\n')[0].slice(0,120))})}}));
 for(const r of all)for(const l of r.lines)console.log(l);
 await b.close();srv.close();process.exit(bad?1:0)})();
