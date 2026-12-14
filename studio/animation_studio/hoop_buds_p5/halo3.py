import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
im=np.array(Image.open('hoop_bud_hero_jump_shot_sheet.png')).astype(int)
al=im[...,3]; rgb=im[...,:3]; mn=rgb.min(2); mx=rgb.max(2)
light=(al>0)&(mn>170)&(mx-mn<50)
lab,n=ndimage.label(light,structure=np.ones((3,3)))
edt=ndimage.distance_transform_edt(light)
mxe=ndimage.maximum(edt,lab,index=np.arange(1,n+1)); sz=ndimage.sum(light,lab,index=np.arange(1,n+1))
coms=ndimage.center_of_mass(light,lab,np.arange(1,n+1))
viz=im.copy().astype(np.uint8)
big=[i for i in range(n) if not(mxe[i]<=1.5 or sz[i]<25)]
for i in big: viz[lab==i+1]=[0,200,255,255]
v=Image.fromarray(viz); bg=Image.new('RGBA',v.size,(20,22,40,255)); bg.alpha_composite(v); d=ImageDraw.Draw(bg)
for i in big:
  y,x=coms[i]; d.text((x-6,y-6),str(i+1),fill=(255,255,0,255))
for k,(x0,y0) in enumerate([(0,0),(0,400)]):
  bg.crop((0,y0,1440,y0+400)).save(f'ids{k}.png')
np.save('lab.npy',lab)
