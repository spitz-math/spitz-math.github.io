import asyncio, json
from playwright.async_api import async_playwright
F='file://'+__import__('os').path.abspath('fc_rules.html')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); pg=await b.new_page()
    await pg.goto(F+'?set=slope'); await pg.wait_for_timeout(400); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(400)
    await pg.fill('#fc-nameinput','Levi S'); await pg.click('#fc-go'); await pg.wait_for_timeout(300)
    out=await pg.evaluate('''(()=>{ const s=__G.state(), SL=['hair','top','bottom','shoes','extra'], fails=[];
      for(let rep=0;rep<90&&fails.length<3;rep++){ const ti=rep%__G.THEMES.length, T=__G.THEMES[ti]; s.theme=ti; const th={tags:T[1],cols:T[2]}; s.rack={}; SL.forEach(sl=>s.rack[sl]=__G.makeRack(sl,th)); __G.makeNotes(th);
        let best=0, bj=null; const pick=[]; const opts=SL.map(sl=>[null].concat(s.rack[sl].map((_,i)=>i)));
        (function rec(k){ if(k===5){ SL.forEach((sl,j)=>s.fit[sl]=pick[j]); const t=s.fit.top!=null&&s.rack.top[s.fit.top].full; if(t&&s.fit.bottom!=null) return; const r=__G.judge(); if(r.stars>best){best=r.stars;bj=r.j;} return; } for(const v of opts[k]){ pick[k]=v; rec(k+1);} })(0);
        if(best<15) fails.push({theme:T[0], best, bj, notes:s.notes, rack:SL.map(sl=>sl+': '+s.rack[sl].map(i=>i.b+'/'+i.col+(i.rare?'*':'')).join(' '))}); }
      return fails; })()''')
    print(json.dumps(out,indent=0)[:3000]); await b.close()
asyncio.run(main())
