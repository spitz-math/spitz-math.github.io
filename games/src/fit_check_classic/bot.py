# plays 25 s of the _mult copy with real inputs: number keys for answers, mouse clicks on rack cards and tabs, G to walk
import asyncio, json, random
from playwright.async_api import async_playwright
F='file://'+__import__('os').path.abspath('fit_check_mult.html')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); pg=await (await b.new_context(viewport={'width':1366,'height':768})).new_page()
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    await pg.goto(F); await pg.wait_for_timeout(500)
    info=await pg.evaluate('({url:location.search, fast:__G.fast, setname:document.querySelector(".sz-setname").textContent})')
    await pg.fill('#fc-nameinput','Bot B'); await pg.click('#fc-go'); await pg.wait_for_timeout(300)
    box=await pg.evaluate('(()=>{const r=document.getElementById("fc-canvas").getBoundingClientRect(); return [r.left,r.top,r.width/1054]})()')
    def at(x,y): return (box[0]+x*box[2], box[1]+y*box[2])
    for step in range(60):
      ok=await pg.evaluate('(()=>{const q=__G.state().q; return q&&!__G.state().qDone? q.choices.findIndex(c=>c.ok):-1})()')
      if ok>=0: await pg.keyboard.press(str(ok+1))
      await pg.wait_for_timeout(250)
      tab=random.randrange(5); x,y=at(478+tab*((1054-478-20-32)/5+8)+40,160); await pg.mouse.click(x,y)
      i=random.randrange(8); x,y=at(478+(i%2)*288+100,208+(i//2)*176+80); await pg.mouse.click(x,y)
      if step%6==5: await pg.keyboard.press('g'); await pg.wait_for_timeout(200)
    await pg.wait_for_timeout(7500)
    st=await pg.evaluate('(()=>{const s=__G.state(); return {score:s.score,looks:s.looks,gems:s.gems,correct:s.correct,answered:s.answered,look:s.look,best:s.bestStars}})()')
    print(json.dumps(info), json.dumps(st), errs); await b.close()
asyncio.run(main())
