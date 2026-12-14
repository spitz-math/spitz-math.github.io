#!/usr/bin/env python3
"""Pack the painted Go Fish art (art/*.png, approved on spitz.dev) into art.js as webp data URLs.
Run after changing art/: python3 make_art.py"""
import base64, io, os, json
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))
# name -> (file, max width in pixels, quality)
PLAN={'sky':('sky.png',835,82),'column':('column.png',887,80)}
for f in ['clementine','puffball','ray','jelly','sawtooth','squid','crownfin','boot','can','tire']:
    PLAN[f]=('fish_'+f+'.png',220,86)
PLAN['hook']=('hook.png',160,88)
for f in ['ghost','magnet','anchor','lure','bucket']:
    PLAN['t_'+f]=('t_'+f+'.png',120,86)
for f in ['darter','boxfish','eel','seahorse','hammer','octopus','koi']:
    PLAN['v_'+f]=('v_'+f+'.png',220,86)
for f,w in [('whale',700),('gate',320),('coral',300),('wreck',360),('school',360)]:
    PLAN['bg_'+f]=('bg_'+f+'.png',w,80)
for f in ['midnight','boat']:
    if os.path.exists(os.path.join(HERE,'art',f+'.png')): PLAN[f]=(f+'.png',{'midnight':620,'boat':420}[f],86)
PLAN['logo']=('logo.png',1000,86)
out={}; total=0
for k,(fn,mw,q) in PLAN.items():
    im=Image.open(os.path.join(HERE,'art',fn)); im=im.convert('RGBA' if im.mode in('RGBA','LA','P') else 'RGB')
    if im.width>mw: im=im.resize((mw,round(im.height*mw/im.width)),Image.LANCZOS)
    b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=6); d=b.getvalue(); total+=len(d)
    out[k]={'src':'data:image/webp;base64,'+base64.b64encode(d).decode(),'w':im.width,'h':im.height}
open(os.path.join(HERE,'art.js'),'w').write('/* painted art, made by make_art.py from art/*.png */\nvar ART='+json.dumps(out,separators=(',',':'))+';\n')
print(len(out),'pictures',round(total/1024),'KB')
