import asyncio
from playwright.async_api import async_playwright
F='file://'+__import__('os').path.abspath('fit_check_fonts.html')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); pg=await (await b.new_context(viewport={'width':1920,'height':1080})).new_page()
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    await pg.goto(F+'?set=slope'); await pg.wait_for_timeout(400); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(400)
    await pg.fill('#fc-nameinput','Levi S'); await pg.click('#fc-go'); await pg.wait_for_timeout(300)
    n=0
    for slot in ['hair','top','bottom','shoes','extra']:
      cnt=await pg.evaluate('(sl)=>__G.BASES[sl].length', slot)
      for k in range(0,cnt,8):
        await pg.evaluate('''([sl,k])=>{const s=__G.state(), B=__G.BASES[sl].slice(k,k+8), cols=['red','blue','black','white','yellow','green','pink','purple'];
          s.rack[sl]=B.map((b,i)=>({s:sl,b:b[0],tag:b[2][0],col:cols[i%8],full:b[3]?1:0,rare:i===1?1:0,cost:2}));
          s.tab=['hair','top','bottom','shoes','extra'].indexOf(sl); s.gems=99; s.cur=9; s.fit={hair:null,top:null,bottom:null,shoes:null,extra:null}; s.own={}; __G.reset();
          B.forEach((b,i)=>{ if(i===2) __G.wear(sl,i); }); }''', [slot,k])
        await pg.wait_for_timeout(1200); n+=1
        await pg.screenshot(path='g_%d.png'%n, clip={'x':838,'y':120,'width':1054,'height':940})
    print(n, errs)
    await b.close()
asyncio.run(main())
