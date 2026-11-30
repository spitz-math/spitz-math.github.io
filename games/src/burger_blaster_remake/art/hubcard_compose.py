"""Burger Blaster Deluxe hub card v31 (Kody 2026-11-29: "title in the middle, centered, then design and the characters around it").
Built in code from approved art only: game sprites (art/sprites.webp.b64), the rooftop strip of Kody's hub painting, the Deluxe logo.
Drawn at 2x (800x440) then shrunk to games/cards/burger_blaster.webp (400x220)."""
import base64, io, json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

H = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(H, 'deluxe')
W2, H2 = 800, 440
SP = Image.open(io.BytesIO(base64.b64decode(open(os.path.join(H, 'sprites.webp.b64')).read().strip()))).convert('RGBA')
SPRL = {"sling": [0, 0, 267, 465], "k0": [581, 0, 145, 180], "k3": [311, 467, 148, 174], "k1": [461, 467, 145, 173], "k5": [757, 467, 149, 172], "h3": [0, 649, 134, 172],
        "b3": [136, 649, 102, 143], "h0": [240, 649, 129, 142], "h1": [371, 649, 130, 142], "b2": [671, 649, 105, 140], "h2": [778, 649, 110, 136],
        "m3": [890, 649, 128, 127], "m0": [0, 823, 129, 110], "m2": [131, 823, 128, 109], "m4": [261, 823, 129, 107], "m1": [392, 823, 108, 105],
        "b0": [502, 823, 110, 105], "m7": [614, 823, 126, 105], "m5": [742, 823, 130, 104], "m6": [874, 823, 105, 102], "b1": [0, 935, 103, 98]}
def spr(k, h, rot=0, flip=False):
    x, y, w, hh = SPRL[k]; im = SP.crop((x, y, x + w, y + hh))
    im = im.resize((round(w * h / hh), h), Image.LANCZOS)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if rot: im = im.rotate(rot, resample=Image.BICUBIC, expand=True)
    return im
def put(c, im, cx, cy, shadow=True):
    x, y = round(cx - im.width / 2), round(cy - im.height / 2)
    if shadow:
        sh = Image.new('RGBA', im.size, (43, 27, 20, 0)); sh.putalpha(im.split()[3].point(lambda v: int(v * .35)))
        c.alpha_composite(sh, (x + 5, y + 6))
    c.alpha_composite(im, (x, y))

# sky + sun rays from behind the logo
c = Image.new('RGBA', (W2, H2), (106, 236, 200, 255))
yy, xx = np.mgrid[0:H2, 0:W2]; cx, cy = 400, 190
ang = (np.degrees(np.arctan2(yy - cy, xx - cx)) + 360) % 360
ray = (((ang // 10) % 2) == 0).astype(np.float32)
dist = np.hypot(xx - cx, yy - cy)
a = np.asarray(c).astype(np.float32)
glow = np.clip(1 - dist / 330, 0, 1) ** 1.5
a[..., :3] = a[..., :3] + (np.array([226, 255, 240.]) - a[..., :3]) * (ray * 0.38)[..., None]
a[..., :3] = a[..., :3] + (np.array([255, 248, 214.]) - a[..., :3]) * (glow * 0.55)[..., None]
vig = np.clip((dist - 260) / 360, 0, 1)
a[..., :3] = a[..., :3] * (1 - 0.22 * vig)[..., None]
c = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')

# rooftops: skyline from the plain right side of Kody's hub painting (mirrored to fill), ledge and bricks drawn in code
p = Image.open(os.path.join(D, 'hubcard_painting.png')).convert('RGBA')
sk = p.crop((1000, 800, 1536, 892)); sa = np.asarray(sk).astype(np.float32)
d = np.sqrt(((sa[..., :3] - np.array([106, 247, 207.])) ** 2).sum(-1)); sk.putalpha(Image.fromarray((np.clip((d - 18) / 20, 0, 1) * 255).astype(np.uint8)))
sk = sk.resize((round(sk.width * 0.62), round(sk.height * 0.62)), Image.LANCZOS)
LEDGE = H2 - 70
x = 0; fl = False
while x < W2:
    t = sk.transpose(Image.FLIP_LEFT_RIGHT) if fl else sk; c.alpha_composite(t, (x, LEDGE - t.height + 4)); x += t.width; fl = not fl
dr = ImageDraw.Draw(c); INK = (43, 27, 20, 255)
dr.rectangle((0, LEDGE + 18, W2, H2), fill=(222, 74, 60, 255))                      # brick wall
for r, yb in enumerate(range(LEDGE + 18, H2, 17)):
    dr.line((0, yb, W2, yb), fill=(150, 40, 34, 255), width=2)
    for xb in range(-40 + (r % 2) * 22, W2, 44): dr.line((xb, yb, xb, yb + 17), fill=(150, 40, 34, 255), width=2)
dr.rectangle((0, LEDGE, W2, LEDGE + 18), fill=(246, 222, 170, 255)); dr.line((0, LEDGE, W2, LEDGE), fill=INK, width=4); dr.line((0, LEDGE + 18, W2, LEDGE + 18), fill=INK, width=4)
ground = LEDGE + 2

# characters around the edges
put(c, spr('k3', 236), 688, ground - 112)                       # the King, right, cheering
put(c, spr('m3', 118, flip=True), 560, ground - 50)              # helmet Muncher beside him
put(c, spr('m0', 128), 110, ground - 56)                         # laughing Muncher, left
put(c, spr('m6', 96, rot=-8), 230, ground - 40)                  # surprised one next to it
put(c, spr('m4', 84, rot=-28), 738, 62)
put(c, spr('b1', 74), 400, ground - 34)                         # burger pile, centre                           # dizzy one tumbling, top right
# flying burger with speed streaks, top left
dr = ImageDraw.Draw(c)
for i, (y0, ln) in enumerate([(52, 70), (72, 96), (92, 64)]):
    dr.rounded_rectangle((10, y0 - 5, 10 + ln, y0 + 5), 5, fill=(255, 250, 230, 210))
put(c, spr('b0', 96, rot=12), 120, 72)

# logo, centred
logo = Image.open(os.path.join(D, 'logo_cut.png')).convert('RGBA')
lw = 470; lg = logo.resize((lw, round(lw * logo.height / logo.width)), Image.LANCZOS)
put(c, lg, 400, 176)

c = c.convert('RGB')
c.save(os.path.join(D, 'hubcard_compose_2x.png'))
small = c.resize((400, 220), Image.LANCZOS)
small.save(os.path.join(H, '../../../cards/burger_blaster.webp'), 'WEBP', quality=90, method=6); small.save(os.path.join(D, 'hubcard_cut.png'))
print('hub card', small.size)
