const { chromium } = require('playwright'); const fs=require('fs')
;(async()=>{ const b=await chromium.launch(); const p=await b.newPage()
const data=await p.evaluate(()=>{ const S=96, c0=document.createElement('canvas'); c0.width=c0.height=S; const c=c0.getContext('2d')
 const k=44/54, R=54*k, cx=S/2, cy=S/2, a=0.6
 let ax=[0.82,0.45,0.35]; const al=Math.hypot(...ax); ax=ax.map(v=>v/al)
 function rot(p,a){ const co=Math.cos(a), si=Math.sin(a), d=ax[0]*p[0]+ax[1]*p[1]+ax[2]*p[2], cr=[ax[1]*p[2]-ax[2]*p[1],ax[2]*p[0]-ax[0]*p[2],ax[0]*p[1]-ax[1]*p[0]]
  return [p[0]*co+cr[0]*si+ax[0]*d*(1-co), p[1]*co+cr[1]*si+ax[1]*d*(1-co), p[2]*co+cr[2]*si+ax[2]*d*(1-co)] }
 const seams=[s=>[0,Math.cos(s),Math.sin(s)], s=>[Math.cos(s),0,Math.sin(s)], s=>[0.7,0.714*Math.cos(s),0.714*Math.sin(s)], s=>[-0.7,0.714*Math.cos(s),0.714*Math.sin(s)]]
 c.save(); c.beginPath(); c.arc(cx,cy,R,0,Math.PI*2); c.clip()
 c.fillStyle='#D9601A'; c.fillRect(cx-R,cy-R,2*R,2*R)
 c.fillStyle='#FF8C1F'; c.beginPath(); c.arc(cx-R*0.16,cy-R*0.16,R*0.93,0,Math.PI*2); c.fill()
 c.strokeStyle='#1A0F0A'; c.lineWidth=6*k; c.lineCap='round'
 seams.forEach(fn=>{ let prev=null; for(let i=0;i<=72;i++){ const q3=rot(fn(i/72*Math.PI*2),a), q=[cx+q3[0]*R,cy-q3[1]*R], vis=q3[2]>-0.02
  if(prev&&vis&&prev.v){ c.beginPath(); c.moveTo(prev.x,prev.y); c.lineTo(q[0],q[1]); c.stroke() } prev={x:q[0],y:q[1],v:vis} } })
 c.restore()
 c.fillStyle='rgba(255,246,220,0.92)'; c.beginPath(); c.ellipse(cx-R*0.42,cy-R*0.46,R*0.2,R*0.11,-Math.PI/4,0,Math.PI*2); c.fill()
 c.strokeStyle='#141018'; c.lineWidth=9*k; c.beginPath(); c.arc(cx,cy,R,0,Math.PI*2); c.stroke()
 return c0.toDataURL('image/png') })
fs.writeFileSync('hoop_bud_ball_96.png', Buffer.from(data.split(',')[1],'base64')); await b.close() })()
