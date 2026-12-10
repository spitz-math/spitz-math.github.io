#!/usr/bin/env python3
"""v21 title scene: Kody's ChatGPT-chat refine (dirt bike), sha 25ff13ccccc5, sent in thread 12-10. Crops rows 96-960, scales to
   1920x1080, writes title_scene_1920.webp + title: in hc_art.js, then rebuilds hub_card.webp (scene + logo_trim.webp).
   python3 set_title_v21.py <title png>"""
import sys, re, io, base64, hashlib, os
from PIL import Image
raw = open(sys.argv[1], 'rb').read(); assert hashlib.sha256(raw).hexdigest().startswith('25ff13ccccc5')
HERE = os.path.dirname(os.path.abspath(__file__))
im = Image.open(io.BytesIO(raw)).convert('RGB').crop((0, 96, 1536, 960)).resize((1920, 1080), Image.LANCZOS)
bio = io.BytesIO(); im.save(bio, 'WEBP', quality=80, method=6); data = bio.getvalue()
open(os.path.join(HERE, 'title_scene_1920.webp'), 'wb').write(data)
p = os.path.join(HERE, 'hc_art.js'); s = open(p).read()
s = re.sub(r"title:'data:image/webp;base64,[^']*'", "title:'data:image/webp;base64," + base64.b64encode(data).decode() + "'", s, count=1)
s = s.replace('title scene = asset c3a66387 cropped', 'title scene = Kody ChatGPT refine 25ff13cc (v21, dirt bike) cropped')
open(p, 'w').write(s)
card = im.resize((400, 225), Image.LANCZOS).crop((0, 2, 400, 222)).convert('RGBA')
logo = Image.open(os.path.join(HERE, 'logo_trim.webp')).convert('RGBA'); logo = logo.resize((205, round(logo.height * 205 / logo.width)), Image.LANCZOS)
card.alpha_composite(logo, (8, 14)); card.convert('RGB').save(os.path.join(HERE, 'hub_card.webp'), 'WEBP', quality=85, method=6)
print(len(data), card.size)
