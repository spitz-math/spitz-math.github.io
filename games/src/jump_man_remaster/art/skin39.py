"""v39 (Kody 2026-11-29): the title painting and hub card climber get the in-game sprite's darker skin and dark hair.
Only pixels inside the climber's box are touched: peach skin (with its shading) -> sprite skin, brown hair in the head box -> dark hair."""
import sys, colorsys
from PIL import Image
SKIN=(180,124,90); HAIR=(52,36,40)
def recolor(im, box, head, dbg=None, lamp=None):
    im=im.convert('RGB'); px=im.load(); m=Image.new('RGB',im.size,(0,0,0)) if dbg else None; mp=m.load() if m else None
    x0,y0,x1,y1=box
    for y in range(y0,y1):
        for x in range(x0,x1):
            r,g,b=px[x,y]; h,s,v=colorsys.rgb_to_hsv(r/255,g/255,b/255); h*=360
            if 17<=h<=35 and 0.38<=s<=(0.82 if h>=20 else 0.72) and v>=0.72 and not (lamp and lamp[0]<=x<lamp[2] and lamp[1]<=y<lamp[3]):      # peach skin (+ its shading)
                k=min(1.12,v/0.97); px[x,y]=tuple(min(255,round(c*k)) for c in SKIN); mp and mp.__setitem__((x,y),(255,0,0))
            elif head[0]<=x<head[2] and head[1]<=y<head[3] and (h<=30 or h>=350) and s>=0.35 and 0.16<=v<0.72:   # brown hair, head only
                k=v/0.5; px[x,y]=tuple(min(255,round(c*k)) for c in HAIR); mp and mp.__setitem__((x,y),(0,255,0))
    if dbg: m.crop(box).save(dbg)
    return im
