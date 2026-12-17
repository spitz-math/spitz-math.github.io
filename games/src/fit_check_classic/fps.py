import asyncio
from playwright.async_api import async_playwright
F='file://'+__import__('os').path.abspath('fit_check_fonts.html')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); ctx=await b.new_context(viewport={'width':1366,'height':768}); pg=await ctx.new_page()
    cdp=await ctx.new_cdp_session(pg); await cdp.send('Emulation.setCPUThrottlingRate',{'rate':6})
    await pg.goto(F+'?set=slope'); await pg.wait_for_timeout(500); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(800)
    await pg.fill('#fc-nameinput','Test T'); await pg.click('#fc-go'); await pg.wait_for_timeout(800)
    m='new Promise(r=>{let n=0;const t0=performance.now();(function f(){n++;performance.now()-t0<3000?requestAnimationFrame(f):r(Math.round(n/3))})()})'
    a=await pg.evaluate(m); a2=await pg.evaluate(m)
    await pg.evaluate("(()=>{const s=__G.state(); s.gems=50; ['hair','top','bottom'].forEach(sl=>__G.wear(sl,1)); __G.walk();})()")
    w=await pg.evaluate(m)
    print('dress',a,a2,'runway',w); await b.close()
asyncio.run(main())
