"""One-time art cleanup, 2026-12-21 (kept as the record of what changed; needs Pillow + numpy).
python3 tools/clean_art.py <original source dir> <out dir>
1. Drawings 3, 14, 22, 23: the sneakers had a brand-style swoosh. Repaint the side panels plain.
2. Drawings 14-17, 21-23: the paper was a little darker than the other drawings (pale boxes behind mixed outfits).
   14-17 used to be corrected at every startup (alignPaper, about 0.65 s on a slow Chromebook).
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, out = Path(sys.argv[1]), Path(sys.argv[2])
PAPER = np.array([253, 235, 212.])
K = 4                                             # supersampling for the painted panels
rng = np.random.default_rng(7)

def poly_mask(size, pts, blur=.45):
    m = Image.new('L', (size[0] * K, size[1] * K), 0)
    ImageDraw.Draw(m).polygon([(x * K, y * K) for x, y in pts], fill=255)
    return np.asarray(m.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur)), float)[..., None] / 255

def fill(a, box, pts, color, dark=.86):
    """Flat fabric fill: soft light from the top, pencil grain, a few sketch hatches."""
    x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0
    pts = [(x - x0, y - y0) for x, y in pts]
    ys = [y for _, y in pts]
    ramp = np.clip((np.arange(h) - min(ys)) / (max(ys) - min(ys)), 0, 1)[:, None, None]
    paint = np.array(color, float) * (1 - (1 - dark) * ramp)
    paint = np.broadcast_to(paint, (h, w, 3)) + rng.normal(0, 2.2, (h, w, 1))
    hatch = Image.new('L', (w * K, h * K), 0); d = ImageDraw.Draw(hatch)
    for x in range(-h, w + h, 9):
        x += rng.uniform(-3, 3); y = rng.uniform(.25, .7) * h
        d.line([(x * K, y * K), ((x - 5) * K, (y + rng.uniform(12, 26)) * K)], fill=60, width=3)
    paint = paint * (1 - np.asarray(hatch.resize((w, h), Image.LANCZOS), float)[..., None] / 255 * .5)
    m = poly_mask((w, h), pts)
    a[y0:y1, x0:x1] += m * (paint - a[y0:y1, x0:x1])

def ink(a, box, pts, color=(38, 27, 27), width=1.5):
    x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0
    m = Image.new('L', (w * K, h * K), 0)
    ImageDraw.Draw(m).line([((x - x0) * K, (y - y0) * K) for x, y in pts], fill=225, width=round(width * K), joint='curve')
    m = np.asarray(m.resize((w, h), Image.LANCZOS), float)[..., None] / 255
    a[y0:y1, x0:x1] += m * (np.array(color, float) - a[y0:y1, x0:x1])

def diffuse(a, box, pts):
    """Erase stitching: solve for a smooth patch from the leather around it, then add grain."""
    x0, y0, x1, y1 = box; r = a[y0:y1, x0:x1].copy()
    m = poly_mask((x1 - x0, y1 - y0), [(x - x0, y - y0) for x, y in pts], .01)[..., 0] > .02
    r[m] = np.median(r[~m], 0)
    for _ in range(3000):
        s = (np.roll(r, 1, 0) + np.roll(r, -1, 0) + np.roll(r, 1, 1) + np.roll(r, -1, 1)) / 4
        r[m] = s[m]
    r[m] += rng.normal(0, 4, (m.sum(), 1))
    soft = poly_mask((x1 - x0, y1 - y0), [(x - x0, y - y0) for x, y in pts], .8)
    a[y0:y1, x0:x1] += soft * (r - a[y0:y1, x0:x1])

L, R = (240, 1370, 312, 1480), (455, 1370, 560, 1480)
CREAM = (244, 224, 197)
panels = {   # drawing: (heel color, left panel, left heel, right panel, right heel)
 14: ((33, 54, 160),
      [(279, 1382), (268, 1396), (258, 1418), (264.5, 1432), (265.5, 1452), (279, 1448), (284, 1431), (288, 1416), (290, 1404), (287, 1392)],
      [(288, 1398), (299, 1399), (299, 1409), (292, 1424), (287, 1430), (285, 1431), (289, 1416)],
      [(507, 1382), (495, 1389), (485, 1402), (491, 1414), (497, 1430), (499, 1442), (521, 1449), (523, 1441), (528, 1430), (534, 1416), (527, 1411), (524, 1399), (516, 1394), (508, 1390)],
      [(471, 1389), (494, 1390), (485, 1402), (491, 1414), (497, 1430), (490, 1424), (480, 1408), (471, 1403)]),
 3: ((62, 58, 60),
      [(277, 1386), (266, 1402), (257, 1421), (264, 1437), (266, 1448), (278, 1446), (281, 1431), (285, 1416), (286, 1404)],
      [(284, 1398), (293, 1396), (294, 1412), (289, 1427), (283, 1441), (281, 1431), (285, 1416)],
      [(513, 1384), (501, 1394), (493, 1404), (492, 1415), (496, 1428), (499, 1438), (520, 1441), (526, 1427), (535, 1413), (519, 1394)],
      [(480, 1388), (503, 1392), (493, 1404), (492, 1415), (496, 1428), (488, 1420), (480, 1402)]),
 23: ((20, 88, 92),
      [(267, 1395), (260, 1406), (256, 1415), (261, 1430), (264, 1455), (274, 1450), (280, 1433), (283, 1414), (279, 1405), (274, 1397)],
      [(276, 1397), (291, 1395), (292.5, 1412), (288, 1430), (281, 1440), (280, 1433), (283, 1414), (279, 1405)],
      [(505, 1389), (496, 1398), (488, 1406), (491, 1418), (498, 1432), (502, 1442), (521, 1448), (524, 1437), (528, 1424), (531, 1415), (524, 1406), (514, 1397)],
      [(470, 1391), (500, 1393), (488, 1406), (491, 1418), (498, 1432), (490, 1426), (478, 1412), (470, 1404)]),
}
for i in (3, 14, 15, 16, 17, 21, 22, 23):
    name = f'drawing-{i:02d}.webp'
    a = np.asarray(Image.open(src / name).convert('RGB'), float).copy()
    if i in panels:
        heel, lp, lh, rp, rh = panels[i]
        for box, p, h in ((L, lp, lh), (R, rp, rh)):
            fill(a, box, h, heel, .8)
            fill(a, box, p, CREAM, .92)
            ink(a, box, p + p[:1])
    if i == 22:
        diffuse(a, (225, 1385, 304, 1445), [(265, 1402), (275, 1400), (281, 1409), (298, 1403), (298, 1413), (287, 1433), (277, 1440), (267, 1440), (264, 1422)])
        diffuse(a, (468, 1385, 545, 1445), [(474, 1396), (505, 1395), (518, 1396), (524, 1415), (522, 1436), (508, 1437), (492, 1426), (474, 1411)])
    if i != 3:
        paper = np.median(a[20:400, 20:160].reshape(-1, 3), 0)
        w = np.clip((a[..., 2] - 165) / (paper[2] - 168), 0, 1) * np.clip((a[..., 0] - 234) / 13, 0, 1)
        a += w[..., None] * (PAPER - paper)
    out.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.clip(a + .5, 0, 255).astype('uint8')).save(out / name, quality=93, method=6)
    print(name, (src / name).stat().st_size, '->', (out / name).stat().st_size)
