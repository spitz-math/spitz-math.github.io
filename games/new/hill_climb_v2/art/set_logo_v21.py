#!/usr/bin/env python3
"""v21 logo: Kody-approved 67b620e0 (dirt bike wheel), sha 729f3785a5d0. Alpha to 0/255 at 128 (removes the background haze), trimmed,
   shrunk to 1018 wide like the old logo, written into hc_art.js and logo_trim.webp.  python3 set_logo_v21.py <logo png>"""
import sys, re, io, base64, hashlib, os
from PIL import Image
raw = open(sys.argv[1], 'rb').read(); assert hashlib.sha256(raw).hexdigest()[:12] in ('729f3785a5d0','a00e291c39e6')  # a00e291c = Kody's ChatGPT-chat refine, sent in thread 12-10
im = Image.open(io.BytesIO(raw)).convert('RGBA'); a = im.getchannel('A').point(lambda v: 255 if v >= 128 else 0)
im.putalpha(a); px = im.load()
for y in range(im.height):
    for x in range(im.width):
        if px[x, y][3] == 0: px[x, y] = (0, 0, 0, 0)
im = im.crop(a.getbbox()); im = im.resize((1018, round(im.height * 1018 / im.width)), Image.LANCZOS)
HERE = os.path.dirname(os.path.abspath(__file__)); im.save(os.path.join(HERE, 'logo_trim.webp'), 'WEBP', quality=90, method=6)
bio = io.BytesIO(); im.save(bio, 'WEBP', quality=90, method=6); u = 'data:image/webp;base64,' + base64.b64encode(bio.getvalue()).decode()
p = os.path.join(HERE, 'hc_art.js'); s = open(p).read()
s = re.sub(r'logo = asset [^,]*, alpha', 'logo = Kody ChatGPT refine a00e291c (v21, dirt bike wheel), alpha', s, count=1)
s = re.sub(r"logo:'data:image/webp;base64,[^']*'", "logo:'" + u + "'", s, count=1)
s = s.replace('logo = asset 54f0e2b7, alpha cleaned to 0/255, trimmed', 'logo = asset 67b620e0 (v21, dirt bike wheel), alpha cleaned to 0/255, trimmed (set_logo_v21.py)')
open(p, 'w').write(s); print(im.size)
