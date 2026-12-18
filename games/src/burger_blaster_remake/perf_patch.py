# perf_patch.py (2026-12-18 maintenance pass, Sprite Drop f624b6c3): draw at screen size.
# The play canvas and the backdrop canvas were 1664x936 pixels, but a 1366x620 Chromebook window shows them at about
# 1102x620, so every frame filled and scaled ~2.3x more pixels than the screen has. Now both canvases are sized to what
# the screen shows (x devicePixelRatio, never above 1664x936, never below half), and the game still draws in its own
# 1664x936 world: one setTransform scale. Rules, physics, aim (cvPt uses W/r.width), timing and pictures are unchanged.
import sys
src, dst = sys.argv[1], sys.argv[2]
h = open(src).read()
def rep(a, b, n=1):
    global h
    c = h.count(a)
    if c != n: raise SystemExit('perf_patch: expected %d of %r, found %d' % (n, a[:80], c))
    h = h.replace(a, b)
rep("var cv=$('bl-canvas'), cx=cv.getContext('2d'), bg=$('bl-bgc'); var bx=bg.getContext('2d');",
    "var cv=$('bl-canvas'), cx=cv.getContext('2d'), bg=$('bl-bgc'); var bx=bg.getContext('2d');\n"
    "var BK=1, bbFitS=0;   /* perf: backing scale = screen pixels / world pixels (draws stay in the 1664x936 world) */\n"
    "function bbRes(){ if(!cv||!bbFitS) return; var k=Math.max(0.5,Math.min(1,Math.ceil(1920*bbFitS*(window.devicePixelRatio||1)/W*20)/20)); if(k===BK&&cv.width===Math.round(W*k)) return;\n"
    "  BK=k; cv.width=bg.width=Math.round(W*k); cv.height=bg.height=Math.round(H*k); drawBg(); dirty=true; }")
rep("function drawBg(){ var c=bx, r=rng(42), INK='#2B1B14';", "function drawBg(){ var c=bx, r=rng(42), INK='#2B1B14'; c.setTransform(BK,0,0,BK,0,0);")
rep("c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,W,H);", "c.setTransform(BK,0,0,BK,0,0); c.clearRect(0,0,W,H);")
rep("c.setTransform(1,0,0,1,shake*0.55*Math.sin(st*51)*Math.cos(st*17),shake*0.45*Math.sin(st*69+1.3));",
    "c.setTransform(BK,0,0,BK,BK*shake*0.55*Math.sin(st*51)*Math.cos(st*17),BK*shake*0.45*Math.sin(st*69+1.3));")
rep("\n  c.setTransform(1,0,0,1,0,0);\n", "\n  c.setTransform(BK,0,0,BK,0,0);\n")
rep("function fit(){ var s=Math.min(innerWidth/1920,innerHeight/1080), y=$('stage').style;",
    "function fit(){ var s=Math.min(innerWidth/1920,innerHeight/1080), y=$('stage').style; bbFitS=s; bbRes();")
open(dst, 'w').write(h); print('perf_patch ok', len(h))
