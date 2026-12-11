#!/usr/bin/env python3
"""v21 painted dirt bike for Monster Hill Climb (Sprite Drop task 22bce24c, all approved by Kody on spitz.dev), added to art/hc_play.js.
   python3 add_v21_bike.py <dir with the approved PNGs>
   bike 8b792013 (no wheels), wheel 893547c2, rider neutral e9c27678 / lean back 5700b05e / lean forward 0d3b0f85.
   Alpha cleaned (>=240 -> 255, <=24 -> 0), trimmed, stored at 2x draw size. HC_PLAY_META bk*/rd* = [x0, y0, w, h] in the bike's
   own frame in game px (y down, origin = the body centre, wheel hubs at (-57, 26.5) and (59, 26.5)); bkWheel = [diameter px].
   The hub mounts in the bike picture are at (220, 838) and (1309, 836). The riders are scaled 1.22 about the glove (985, 330) onto
   the grip (995, 330); the lean poses are raised 25 / 31 px so their boots sit on the peg like the neutral pose."""
import sys, json, re, base64, hashlib, io, os
from PIL import Image
def clean(im):   # same alpha clean as add_v21_art.py; trims to the art
    im = im.convert('RGBA'); px = im.load(); w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a >= 240: px[x, y] = (r, g, b, 255)
            elif a <= 24: px[x, y] = (0, 0, 0, 0)
    return im.crop(im.getchannel('A').getbbox())
def uri(im, q=88):
    bio = io.BytesIO(); im.save(bio, 'WEBP', quality=q, method=6); return 'data:image/webp;base64,' + base64.b64encode(bio.getvalue()).decode()
SRC = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); OVER = 2.0
K = 116 / (1309 - 220)                                   # game px per bike-picture px
def to_body(ix, iy): return ((ix - 220) * K - 57, (iy - 838) * K + 26.5)
def sprite(fn, sha):   # cleaned + trimmed art and its box in source px
    raw = open(os.path.join(SRC, fn), 'rb').read(); assert hashlib.sha256(raw).hexdigest().startswith(sha), fn
    full = Image.open(io.BytesIO(raw)).convert('RGBA'); im = clean(full)
    a = full.convert('RGBA'); a.putalpha(a.getchannel('A').point(lambda v: 255 if v > 24 else 0)); bb = a.getchannel('A').getbbox()
    return im, bb
js = open(os.path.join(HERE, 'hc_play.js')).read()
data = json.loads(re.search(r'window\.HC_PLAY=(\{.*?\});', js, re.S).group(1))
meta = json.loads(re.search(r'window\.HC_PLAY_META=(\{.*?\});', js, re.S).group(1))
for k in ('body', 'wheel'): data.pop(k, None); meta.pop(k, None)   # the old truck pictures, unused since v20
def put(key, im, x0, y0, w, h):
    px = (max(1, round(w * OVER)), max(1, round(h * OVER))); data[key] = uri(im.resize(px, Image.LANCZOS))
    meta[key] = [round(x0, 2), round(y0, 2), round(w, 2), round(h, 2)]; print(key, px, meta[key])
im, bb = sprite('bike.png', '1278d615e125')
x0, y0 = to_body(bb[0], bb[1]); put('bkBody', im, x0, y0, (bb[2] - bb[0]) * K, (bb[3] - bb[1]) * K)
im, bb = sprite('wheel.png', '7d6eefe77a8c')
d = 64 * OVER; data['bkWheel'] = uri(im.resize((round(d), round(d)), Image.LANCZOS)); meta['bkWheel'] = [64]; print('bkWheel', im.size)
for k in ('rdB', 'rdF'): data.pop(k, None); meta.pop(k, None)   # v21b: Kody found the 3 poses jumpy (size + snapping); the game bends rdN in code
for key, fn, sha, dy in (('rdN', 'rider_n.png', '4a9a865a54fd', 0),):
    im, bb = sprite(fn, sha); s = 1.22
    ix, iy = 995 + (bb[0] - 985) * s, 330 + (bb[1] + dy - 330) * s
    x0, y0 = to_body(ix, iy); put(key, im, x0, y0, (bb[2] - bb[0]) * s * K, (bb[3] - bb[1]) * s * K)
head = js[:js.index('window.HC_PLAY=')]
if 'bike 8b792013' not in head: head = head.rstrip().rstrip('*/').rstrip() + ', v21 bike 8b792013 + wheel 893547c2 + riders e9c27678/5700b05e/0d3b0f85 (add_v21_bike.py); old truck body/wheel removed. */\n'
open(os.path.join(HERE, 'hc_play.js'), 'w').write(head + 'window.HC_PLAY=' + json.dumps(data) + ';\nwindow.HC_PLAY_META=' + json.dumps(meta) + ';\n')
