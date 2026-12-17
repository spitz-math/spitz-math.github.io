import asyncio
from playwright.async_api import async_playwright
F='file://'+__import__('os').path.abspath('fit_check_fonts.html')
OUTFITS=[[('waves','purple'),('gown','gold'),None,('heels','gold'),('crown','gold')],
 [('afro','black'),('hoodie','red'),('joggers','black'),('hightops','white'),('phones','teal')],
 [('pony','yellow'),('puffer','teal'),('snow','white'),('boots','brown'),('beanie','red')],
 [('mohawk','green'),('moto','black'),('leggings','purple'),('platform','black'),('cape','purple')],
 [('braids','brown'),('flannel','red'),('cargo','green'),('rain','yellow'),('pack','orange')],
 [('buns','pink'),('cloak','purple'),None,('slippers','pink'),('witch','black')],
 [('spiky','orange'),('hero','blue'),None,('skates','red'),('shades','gold')],
 [('bob','black'),('sundress','yellow'),None,('sandals','orange'),('bucket','yellow')],
 [('updo','brown'),('blazer','black'),('skirt','red'),('oxfords','black'),('scarf','gold')],
 [('crop','brown'),('tank','teal'),('tutu','pink'),('sneakers','blue'),('bow','pink')],
 [('puff','orange'),('sweater','green'),('pjs','blue'),('slippers','white'),('cap','blue')],
 [('crop','yellow'),('jersey','red'),('shorts','white'),('sneakers','red'),('cap','white')]]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); pg=await (await b.new_context(viewport={'width':1920,'height':1080})).new_page()
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
    await pg.goto(F+'?set=slope'); await pg.wait_for_timeout(400); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(400)
    await pg.fill('#fc-nameinput','Levi S'); await pg.click('#fc-go'); await pg.wait_for_timeout(300)
    for n,o in enumerate(OUTFITS):
      await pg.evaluate('''(o)=>{const s=__G.state(), SL=['hair','top','bottom','shoes','extra']; s.gems=99; s.skin=%d; s.own={};
        SL.forEach((sl,i)=>{ s.rack[sl]=[]; s.fit[sl]=null; if(o[i]){ const B=__G.BASES[sl].find(b=>b[0]===o[i][0]); s.rack[sl].push({s:sl,b:o[i][0],tag:B[2][0],col:o[i][1],full:B[3]?1:0,rare:i===4?1:0,cost:2}); s.fit[sl]=0; } }); __G.reset(); }'''%(n%6), o)
      await pg.wait_for_timeout(250)
      await pg.screenshot(path='m_%d.png'%n, clip={'x':860,'y':240,'width':440,'height':340})
    print(errs); await b.close()
asyncio.run(main())
