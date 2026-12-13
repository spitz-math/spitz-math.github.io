import sys
from PIL import Image; import numpy as np
src=np.array(Image.open(sys.argv[1]).convert('RGBA')).astype(float)
Y0=261  # crop rows 261..772 -> ball centre (255,517) lands at (255,256)
def cell(c): return src[Y0:Y0+512, c*512:(c+1)*512].copy()
def clean(a, lo=8, hi=240):
    a=a.copy(); a[a<=lo]=0; m=(a>lo)&(a<hi); a[a>=hi]=255
    a[m]=np.clip((a[m]-lo)/(hi-lo)*255,0,255); return a
base=cell(0); base[...,3]=clean(base[...,3])
seam=cell(1); seam[...,3]=clean(seam[...,3])
Yg,Xg=np.mgrid[0:512,0:512]; d=np.hypot(Xg-255,Yg-256)
inner=np.clip(212.5-d,0,1)          # 1px soft edge at the inner outline
seam[...,3]*=inner
seam[seam[...,3]==0]=0
# composite seam over base (straight alpha)
sa=seam[...,3:]/255; ba=base[...,3:]/255; oa=sa+ba*(1-sa)
rgb=np.where(oa>0,(seam[...,:3]*sa+base[...,:3]*ba*(1-sa))/np.maximum(oa,1e-6),0)
full=np.concatenate([rgb,oa*255],-1)
sheet=np.concatenate([base,seam,full],1)
Image.fromarray(np.round(sheet).astype(np.uint8),'RGBA').save(sys.argv[2])
