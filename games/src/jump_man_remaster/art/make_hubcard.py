#!/usr/bin/env python3
"""v39 hub card: the approved card abb2f21c with the climber's skin and hair matched to the in-game sprite (skin39.py).
Writes art/jump_man_multiplication.webp and games/cards/jump_man_multiplication.webp (lossless). Run with: python3 -I make_hubcard.py"""
import base64, io, os, sys, shutil
from PIL import Image
HERE = os.path.dirname(os.path.abspath(sys.argv[0])); sys.path.insert(0, HERE)
from skin39 import recolor
im = Image.open(io.BytesIO(base64.b64decode(open(os.path.join(HERE, 'hubcard_abb2f21c.b64')).read())))
im = recolor(im, (205, 55, 302, 165), (222, 56, 278, 102), lamp=(222, 100, 240, 130))
out = os.path.join(HERE, 'jump_man_multiplication.webp'); im.save(out, 'WEBP', lossless=True, quality=100, method=6)
shutil.copy(out, os.path.join(HERE, '..', '..', '..', 'cards', 'jump_man_multiplication.webp')); print('card', im.size, os.path.getsize(out))
