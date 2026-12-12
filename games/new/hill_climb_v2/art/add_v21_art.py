#!/usr/bin/env python3
"""v21 painted art for Monster Hill Climb (approved on spitz.dev), added to art/hc_play.js.
   python3 add_v21_art.py <dir with the approved PNGs>
   Checks each file's sha256 against the approved asset, cleans alpha (>=240 -> 255, <=24 -> 0, RGB zeroed where clear),
   trims to the art, shrinks to about 1.5x its biggest draw size on the 1920 canvas and stores WebP data URIs.
   Flags: d756cb5a checkpoint flag, 1edab0fb finish flag."""
import sys, json, re, base64, hashlib, io, os
from PIL import Image
SRC = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
ART = {  # key: (file, sha256 prefix, target height px)
  'cpFlag':  ('cp_flag.png',  '68e908b62782', 300),
  'finFlag': ('fin_flag.png', '2d0e58dc325b', 560),
}
def clean(im):
    im = im.convert('RGBA'); px = im.load(); w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a >= 240: px[x, y] = (r, g, b, 255)
            elif a <= 24: px[x, y] = (0, 0, 0, 0)
    return im.crop(im.getchannel('A').getbbox())
def uri(im, q=88):
    bio = io.BytesIO(); im.save(bio, 'WEBP', quality=q, method=6); return 'data:image/webp;base64,' + base64.b64encode(bio.getvalue()).decode()
def shrink(im, hgt):
    k = hgt / im.height; return im.resize((max(1, round(im.width * k)), hgt), Image.LANCZOS)
def pole_x(im):  # centre of the opaque pixels in the bottom 3% rows, as a share of the width
    a = im.getchannel('A'); w, h = im.size; xs = [x for y in range(int(h * 0.97), h) for x in range(w) if a.getpixel((x, y)) > 128]
    return round((sum(xs) / len(xs)) / w, 4)
def greenify(im, top):  # the passed checkpoint: orange-red cloth -> green, only in the top share of the picture (the pole's red stripes stay)
    im = im.copy(); px = im.load(); w, h = im.size
    for y in range(int(h * top)):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a and r > 150 and r > g + 40 and r > b + 60:
                l = (r + g + b) / 3; px[x, y] = (int(l * 0.35), min(255, int(r * 0.85 + 30)), int(l * 0.5), a)
    return im
js = open(os.path.join(HERE, 'hc_play.js')).read()
data = json.loads(re.search(r'window\.HC_PLAY=(\{.*?\});', js, re.S).group(1))
meta = json.loads(re.search(r'window\.HC_PLAY_META=(\{.*?\});', js, re.S).group(1))
for key, (fn, sha, hgt) in ART.items():
    raw = open(os.path.join(SRC, fn), 'rb').read(); assert hashlib.sha256(raw).hexdigest().startswith(sha), fn
    im = shrink(clean(Image.open(io.BytesIO(raw))), hgt)
    data[key] = uri(im); meta[key] = [im.width, im.height, pole_x(im)]
    if key == 'cpFlag': on = greenify(im, 0.3); data['cpFlagOn'] = uri(on)
    print(key, im.size, meta[key])
head = js[:js.index('window.HC_PLAY=')]
if 'v21' not in head: head = head.rstrip().rstrip('*/').rstrip() + ', v21 flags d756cb5a + 1edab0fb (add_v21_art.py). */\n'
open(os.path.join(HERE, 'hc_play.js'), 'w').write(head + 'window.HC_PLAY=' + json.dumps(data) + ';\nwindow.HC_PLAY_META=' + json.dumps(meta) + ';\n')
