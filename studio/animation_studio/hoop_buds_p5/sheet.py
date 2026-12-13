from PIL import Image
import json
A=Image.open('hero_bobble.webp').convert('RGBA')
FR=[[0,0,273,329,0.502,0],[275,0,261,334,0.562,0],[538,0,264,335,0.516,0],[804,0,255,309,0.503,38],[1061,0,256,330,0.543,0],[1319,0,273,323,0.527,0],[0,337,259,307,0.525,32],[261,337,311,312,0.531,0],[574,337,224,334,0.496,0],[800,337,281,330,0.464,0],[1083,337,235,348,0.471,0],[1320,337,342,301,0.488,0],[0,687,212,332,0.54,0],[214,687,198,324,0.502,0],[414,687,227,333,0.417,0],[643,687,246,312,0.429,0],[891,687,243,328,0.51,0]]
BALL={0:[0.62,0.56],7:[0.40,0.86],8:[0.78,0.02],12:[0.86,0.45],13:[0.86,0.14]}
# cells: name, atlas pose
CELLS=[('ready',0),('dribble',7),('gather',12),('load',13),('release',8),('follow_through',14),('run1',1),('run2',2),('run3',3),('run4',4),('run5',5),('run6',6)]
CW,CH,COLS=360,400,4; FOOT=CH-14
S=Image.new('RGBA',(CW*COLS,CH*3),(0,0,0,0)); meta=[]
for i,(name,p) in enumerate(CELLS):
  x,y,w,h,cx,lift=FR[p]; im=A.crop((x,y,x+w,y+h))
  ox=(i%COLS)*CW, (i//COLS)*CH
  dx=round(CW/2-cx*w); dy=FOOT-lift-h
  S.alpha_composite(im,(ox[0]+dx,ox[1]+dy))
  m={'cell':i,'name':name,'pose':p,'box':[dx,dy,w,h]}
  if p in BALL: bx,by=BALL[p]; m['ball']=[round(dx+bx*w),round(dy+by*h)]
  meta.append(m)
S.save('hoop_bud_hero_jump_shot_sheet.png',optimize=True)
json.dump({'cw':CW,'ch':CH,'cols':COLS,'foot':FOOT,'cells':meta},open('sheet.json','w'),indent=1)
print(S.size); print(json.dumps(meta))
