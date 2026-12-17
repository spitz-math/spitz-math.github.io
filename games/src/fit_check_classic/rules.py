import asyncio, json
from playwright.async_api import async_playwright
F='file://'+__import__('os').path.abspath('fc_rules.html')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); ctx=await b.new_context(viewport={'width':1366,'height':768}); pg=await ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    await pg.goto(F+'?set=slope'); await pg.wait_for_timeout(400); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(400)
    await pg.fill('#fc-nameinput','Levi S'); await pg.click('#fc-go'); await pg.wait_for_timeout(300)
    R={}
    # rules
    R['rules']=await pg.evaluate('''(()=>{ const s=__G.state(), o={}; s.gems=3; s.tab=1;
      const top=s.rack.top, iFull=top.findIndex(t=>t.full), iTop=top.findIndex(t=>!t.full&&!t.rare), iBot=s.rack.bottom.findIndex(t=>!t.rare);
      __G.wear('bottom',iBot); o.afterBottom=s.gems;                     // 3-2 = 1
      __G.wear('top',iTop); o.poorTop=s.fit.top;                          // can't afford: stays null
      s.gems=10; __G.wear('top',iTop); o.topOn=s.fit.top===iTop; o.gems1=s.gems;
      __G.wear('top',iTop); o.offFree=s.fit.top===null&&s.gems===o.gems1; // taking off: no refund, no cost
      __G.wear('top',iTop); o.rewearFree=s.gems===o.gems1;               // owned: free again
      o.walkBlocked=(__G.walk(), !s.walk);                                // 2 pieces only
      if(iFull>=0){ __G.wear('top',iFull); o.fullClearsBottom=s.fit.bottom===null; __G.wear('bottom',iBot); o.bottomClearsFull=s.fit.top===null; }
      return o; })()''')
    # best possible look per theme (enumerate every combination of the 5 racks), 20 racks per theme
    R['best']=await pg.evaluate('''(()=>{ const s=__G.state(), SL=['hair','top','bottom','shoes','extra'], out={}; const save={th:s.theme,rack:s.rack,fit:s.fit};
      var pick=[]; __G.THEMES.forEach((T,ti)=>{ let lo=99, slayable=0, cheap5=99; for(let rep=0;rep<3;rep++){ s.theme=ti; s.recent=[]; 
          const th={tags:T[1],cols:T[2]}; s.rack={}; SL.forEach(sl=>s.rack[sl]=__G.makeRack(sl,th)); __G.makeNotes(th);
          let best=0; const opts=SL.map(sl=>[null].concat(s.rack[sl].map((_,i)=>i)));
          (function rec(k){ if(k===5){ SL.forEach((sl,j)=>s.fit[sl]=pick[j]); const t=s.fit.top!=null&&s.rack.top[s.fit.top].full; if(t&&s.fit.bottom!=null) return; const r=__G.judge(); if(r.stars>best) best=r.stars; return; }
            for(const v of opts[k]){ pick[k]=v; rec(k+1); } })(0);
          lo=Math.min(lo,best); if(best===15) slayable++; }
        out[T[0]]={worstBest:lo, slayable:slayable+'/4'}; });
      s.theme=save.th; s.rack=save.rack; s.fit=save.fit; return out; })()''') 
    # spotlight doubles, walk scores once, reload mid-walk finishes it
    R['walk']=await pg.evaluate('''(()=>{ const s=__G.state(); __G.nextLook(); s.gems=50; ['hair','top','bottom'].forEach(sl=>__G.wear(sl,s.rack[sl].findIndex(t=>!t.full)));
      const j=__G.judge(); const sc=s.score; __G.walk(); return {stars:j.stars, scoredYet:s.score!==sc}; })()''')
    await pg.wait_for_timeout(1000); await pg.reload(); await pg.wait_for_timeout(600)
    R['afterReload']=await pg.evaluate('(()=>{const s=__G.state(); return {walk:!!s.walk, look:s.look, score:s.score, looks:s.looks}})()')
    # end during a walk still counts it
    R['endDuringWalk']=await pg.evaluate('''(()=>{ const s=__G.state(); s.gems=50; ['hair','top','bottom'].forEach(sl=>__G.wear(sl,s.rack[sl].findIndex(t=>!t.full))); const sc=s.score; __G.walk(); __G.end(); return {added:s.score-sc===s.walk.r.pts&&s.walk.r.pts>0, place:s.walk.r.place, over:s.over}; })()''')
    print(json.dumps(R,indent=1)); print('errors',errs)
    await b.close()
asyncio.run(main())
