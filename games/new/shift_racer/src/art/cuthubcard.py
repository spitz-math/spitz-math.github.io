# Builds the hub card (games/cards/shift_racer.webp, 400x220) from the approved hub painting (sheet 17) with the approved logo (sheet 16) on the right.
import os, sys
from PIL import Image
from cutlib import load, cut, HERE
im=load('hubcard_1.b64').convert('RGBA'); W=im.width; H=round(W*220/400); y0=110
card=im.crop((0,y0,W,y0+H))
logo=cut('logo_1.b64',[['logo']])['logo']; lw=780; logo=logo.resize((lw,round(logo.height*lw/logo.width)),3)
card.alpha_composite(logo,(W-lw-24,96))
out=card.resize((400,220),Image.LANCZOS).convert('RGB')
dst=os.path.join(HERE,'..','..','..','..','cards','shift_racer.webp'); out.save(dst,'WEBP',quality=88,method=6)
card.resize((800,440),Image.LANCZOS).convert('RGB').save(sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'hubcard_preview.png'))
print(dst, os.path.getsize(dst)//1024,'KB')
