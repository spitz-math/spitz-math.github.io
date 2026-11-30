# Builds ../extra.js (window.SREXTRA): sheet 15 (police from the front, Bronze/Silver/Gold medals) and the Shift Racer Turbo logo, from the approved pictures.
import os
from cutlib import cut, uri, HERE
s=cut('sheet15_1.b64',[['cop_f','copsuv_f'],['medal_b','medal_s','medal_g']])
s.update(cut('logo_1.b64',[['logo']]))
size={'cop_f':200,'copsuv_f':200,'medal_b':160,'medal_s':160,'medal_g':160,'logo':900}   # longest side in pixels
out={}
for k,im in s.items():
    r=size[k]/max(im.size); im=im.resize((round(im.width*r),round(im.height*r)),3); out[k]=uri(im,90); print(k,im.size)
import json
open(os.path.join(HERE,'..','extra.js'),'w').write('/* built by art/cutextra.py from approved sheets 15 and 16. Do not edit by hand. */\nwindow.SREXTRA='+json.dumps(out)+';\n')
print(os.path.getsize(os.path.join(HERE,'..','extra.js'))//1024,'KB')
