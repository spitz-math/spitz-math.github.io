import asyncio, json
from playwright.async_api import async_playwright
F='file://'+__import__('os').path.abspath('fc_rules.html')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); pg=await (await b.new_context(viewport={'width':1920,'height':1080})).new_page()
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    await pg.goto(F+'?set=slope'); await pg.wait_for_timeout(400); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(400)
    await pg.fill('#fc-nameinput','Levi S'); await pg.click('#fc-go'); await pg.wait_for_timeout(300)
    await pg.evaluate('__G.state().cash=2000'); await pg.keyboard.press('b'); await pg.wait_for_timeout(200)
    wraps=[]
    for i in range(12):
      btns=await pg.query_selector_all('#fc-shop .fc-buy:not([disabled])')
      if not btns: break
      await btns[0].click(); await pg.wait_for_timeout(120)
      if i==1: await pg.screenshot(path='x_shop.png')
      wraps+=await pg.evaluate("[...document.querySelectorAll('#fc-shop .d, #fc-shop .n')].filter(e=>e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().height>60).map(e=>e.textContent)")
    st=await pg.evaluate('JSON.stringify({lv:__G.state().lv,buff:__G.state().buff,gems:__G.state().gems})')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300); await pg.screenshot(path='x_tip.png')
    await pg.evaluate('(()=>{const s=__G.state(); s.score=2340; s.looks=6; s.bestStars=15; s.correct=21; s.answered=24;})()'); await pg.evaluate('__G.end()'); await pg.wait_for_timeout(800)
    await pg.screenshot(path='x_end.png')
    await pg.set_viewport_size({'width':1366,'height':620}); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(300)
    await pg.fill('#fc-nameinput','Levi S'); await pg.click('#fc-go'); await pg.wait_for_timeout(600); await pg.screenshot(path='x_1366.png')
    print(st, 'wraps:', sorted(set(wraps)), errs); await b.close()
asyncio.run(main())
