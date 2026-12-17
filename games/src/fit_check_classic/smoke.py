import asyncio, sys
from playwright.async_api import async_playwright
F='file://'+__import__('os').path.abspath('fit_check_fonts.html')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); ctx=await b.new_context(viewport={'width':1920,'height':1080}); pg=await ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200])); pg.on('console',lambda m: errs.append('console:'+m.text[:200]) if m.type=='error' else None)
    await pg.goto(F+'?set=slope'); await pg.wait_for_timeout(500); await pg.screenshot(path='s_start.png')
    await pg.fill('#fc-nameinput','Levi S'); await pg.click('#fc-go'); await pg.wait_for_timeout(400)
    await pg.evaluate('(()=>{const s=__G.state(); s.gems=30;})()')
    # wear pieces: perfect ones
    await pg.evaluate('''(()=>{const s=__G.state(), th=__G.THEMES[s.theme]; ['hair','top','bottom','shoes','extra'].forEach(sl=>{ const r=s.rack[sl]; let i=r.findIndex(it=>th[1].includes(it.tag)&&th[2].includes(it.col)&&!it.full); if(i<0) i=0; __G.wear(sl,i); }); s.tab=1; })()''')
    await pg.wait_for_timeout(500); await pg.screenshot(path='s_dress.png')
    print(await pg.evaluate('JSON.stringify(__G.judge())'))
    await pg.keyboard.press('g'); await pg.wait_for_timeout(1500); await pg.screenshot(path='s_walk.png')
    await pg.wait_for_timeout(4200); await pg.screenshot(path='s_score.png')
    await pg.wait_for_timeout(2500); print(await pg.evaluate('JSON.stringify({score:__G.state().score,look:__G.state().look,walk:!!__G.state().walk})'))
    await pg.evaluate('(()=>{const s=__G.state(); s.gems=0; s.tab=4;})()'); await pg.wait_for_timeout(300); await pg.screenshot(path='s_empty.png')
    print(errs)
    await b.close()
asyncio.run(main())
