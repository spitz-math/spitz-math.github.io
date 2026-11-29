"""Burger Blaster Deluxe art (Kody's ChatGPT sheets, 2026-11-29): logo cut from magenta, title painting cropped to 16:9,
hub card = painting + logo placed in code on the right. Writes logo.webp.b64, title_deluxe.webp.b64 and games/cards/burger_blaster.webp."""
import base64, io, os
import numpy as np
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(H, 'deluxe')
def b64(im, q=88, lossless=False):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, lossless=lossless, method=6); return base64.b64encode(b.getvalue()).decode()
# --- logo: key out magenta with a soft edge and pull the pink spill out of the outline ---
a = np.asarray(Image.open(os.path.join(D, 'logo_magenta.png')).convert('RGB')).astype(np.float32)
r, g, bl = a[..., 0], a[..., 1], a[..., 2]
mag = np.clip((np.minimum(r, bl) - g - 60) / 120.0, 0, 1)          # 1 = pure magenta background
alpha = 1 - mag
spill = np.clip(np.minimum(r, bl) - g, 0, None) * (1 - alpha) # remove pink cast on the soft edge
out = a.copy(); out[..., 0] -= spill * 0.9; out[..., 2] -= spill * 0.9
out = np.clip(out, 0, 255)
rgba = np.dstack([out, alpha * 255]).astype(np.uint8)
logo = Image.fromarray(rgba, 'RGBA')
al = logo.split()[3].filter(ImageFilter.MinFilter(3)); logo.putalpha(al)   # trim the 1 px pink halo
logo = logo.crop(logo.getbbox())
logo = logo.resize((1200, round(1200 * logo.height / logo.width)), Image.LANCZOS)
logo.save(os.path.join(D, 'logo_cut.png')); open(os.path.join(H, 'logo.webp.b64'), 'w').write(b64(logo, 92))
# --- title painting: 16:9, keep the King's crown and the rooftops ---
t = Image.open(os.path.join(D, 'title_painting.png')).convert('RGB').crop((0, 140, 1536, 1004)).resize((1920, 1080), Image.LANCZOS)
t.save(os.path.join(D, 'title_cut.jpg'), quality=90); open(os.path.join(H, 'title_deluxe.webp.b64'), 'w').write(b64(t, 86))
# --- hub card 400x220: painting with code sun rays in the sky (v29, Kody: "looks very empty"), logo on the right ---
a = np.asarray(Image.open(os.path.join(D, 'hubcard_painting.png')).convert('RGB')).astype(np.float32)
sky = np.array([106, 247, 207.])
m = (np.sqrt(((a - sky) ** 2).sum(-1)) < 40).astype(np.uint8) * 255                       # only the flat sky gets rays
m = np.asarray(Image.fromarray(m).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))) / 255.
yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]]; cx, cy = 470, 380                          # rays burst from the burger's hit
ray = (((np.degrees(np.arctan2(yy - cy, xx - cx)) % 360) // 8) % 2 == 0).astype(np.uint8) * 255
ray = np.asarray(Image.fromarray(ray).filter(ImageFilter.GaussianBlur(1.5))) / 255.
dist = np.hypot(xx - cx, yy - cy); fall = np.clip(dist / 200, 0, 1); vig = np.clip((dist - 500) / 1100, 0, 1)
out = a + (np.array([215, 255, 236.]) - a) * (ray * m * 0.42 * fall)[..., None]
out = out + (np.array([60, 205, 175.]) - out) * ((1 - ray) * m * (0.10 + 0.35 * vig))[..., None]
c = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).crop((0, 100, 1536, 945)).resize((400, 220), Image.LANCZOS).convert('RGBA')
lw = 205; lg = logo.resize((lw, round(lw * logo.height / logo.width)), Image.LANCZOS)
sh = Image.new('RGBA', lg.size, (43, 27, 20, 0)); sh.putalpha(lg.split()[3].point(lambda v: int(v * .5)))
c.alpha_composite(sh, (400 - lw - 3, 20)); c.alpha_composite(lg, (400 - lw - 6, 16))
c = c.convert('RGB'); c.save(os.path.join(H, '../../../cards/burger_blaster.webp'), 'WEBP', quality=88, method=6); c.save(os.path.join(D, 'hubcard_cut.png'))
print('logo', logo.size, 'title', t.size, 'card', c.size)
