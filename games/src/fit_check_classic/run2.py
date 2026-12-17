import asyncio, json
from playwright.async_api import async_playwright
F='file://'+__import__('os').path.abspath('fit_check_fonts.html')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); pg=await (await b.new_context(viewport={'width':1920,'height':1080})).new_page()
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    await pg.goto(F+'?set=slope'); await pg.wait_for_timeout(400); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(400)
    await pg.screenshot(path='n_start.png')
    await pg.fill('#fc-nameinput','Levi S'); await pg.click('#fc-go'); await pg.wait_for_timeout(300)
    await pg.evaluate('''(()=>{const s=__G.state(); s.gems=40; const th=__G.THEMES[s.theme]; ['hair','top','bottom','shoes','extra'].forEach(sl=>{ const r=s.rack[sl]; let i=r.findIndex(it=>it.rare); __G.wear(sl,i); }); s.tab=0; })()''')
    await pg.wait_for_timeout(600); await pg.screenshot(path='n_dress.png')
    await pg.keyboard.press('g')
    shots={1.2:'n_walk',2.25:'n_pose'}
    t=0
    dirs=await pg.evaluate('__G.state().walk.dirs')
    km={'l':'ArrowLeft','u':'ArrowUp','r':'ArrowRight','d':'ArrowDown'}
    for i,pt in enumerate([2.0,2.85,3.7,4.55]):
      # wait until the game clock reaches the prompt
      await pg.wait_for_function('__G.state().walk&&__G.state().walk.t>=%f'%(pt-0.05))
      if i==0: await pg.screenshot(path='n_pose.png')
      await pg.keyboard.press(km[dirs[i]]) if i<3 else None
      if i==1: await pg.wait_for_timeout(120); await pg.screenshot(path='n_hit.png')
    await pg.wait_for_function('__G.state().walk&&__G.state().walk.t>=6.0'); await pg.screenshot(path='n_judges.png')
    await pg.wait_for_function('__G.state().walk&&__G.state().walk.t>=8.0'); await pg.screenshot(path='n_podium.png')
    print(await pg.evaluate('JSON.stringify(__G.state().walk.r)'), await pg.evaluate('JSON.stringify(__G.state().walk.hits)'))
    await pg.wait_for_timeout(2500); print(await pg.evaluate('JSON.stringify({score:__G.state().score,look:__G.state().look,walk:!!__G.state().walk,wins:__G.state().wins})'))
    print(errs); await b.close()
asyncio.run(main())
