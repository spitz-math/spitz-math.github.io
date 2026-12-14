# Cleans background leftovers from the P5 sheet: white holes between arm and body (3 found by eye: labels 30, 104, 167 of
# halo3.py's labelling) and thin light slivers touching the transparent background (under the shoes, specks).
import numpy as np
from PIL import Image
from scipy import ndimage
src=Image.open('hoop_bud_hero_jump_shot_sheet.png'); im=np.array(src).astype(int)
al=im[...,3]; rgb=im[...,:3]; mn=rgb.min(2); mx=rgb.max(2)
light=(al>0)&(mn>170)&(mx-mn<50)
lab,n=ndimage.label(light,structure=np.ones((3,3)))
edt=ndimage.distance_transform_edt(light)
mxe=ndimage.maximum(edt,lab,index=np.arange(1,n+1)); sz=ndimage.sum(light,lab,index=np.arange(1,n+1))
near_t=ndimage.binary_dilation(al==0,structure=np.ones((3,3)),iterations=2)
kill=np.isin(lab,[30,104,167])
for i in range(n):
  m=lab==i+1
  if (mxe[i]<=1.5 or sz[i]<25) and (m&near_t).any(): kill|=m
# soft light edge pixels next to what we removed (anti-aliasing of the white)
lightish=(al>0)&(mn>110)&(mx-mn<60)
kill|=ndimage.binary_dilation(kill,structure=np.ones((3,3)))&lightish
# faint pale pixels hugging the transparent background
kill|=(al>0)&(al<200)&(mn>150)&near_t
out=im.copy(); out[kill]=0
Image.fromarray(out.astype(np.uint8)).save('hoop_bud_hero_jump_shot_sheet_v2.png',optimize=True)
print('removed',kill.sum())
o=Image.fromarray(out.astype(np.uint8)); bg=Image.new('RGBA',o.size,(20,22,40,255)); bg.alpha_composite(o)
bg.crop((0,0,720,400)).resize((1440,800),Image.NEAREST).save('clean_zoom.png')
