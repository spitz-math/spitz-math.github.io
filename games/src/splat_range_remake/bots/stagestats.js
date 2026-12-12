const out=require('./last_bots.json'); for(const pol of ['strong','typical','weak']){ const agg={}; out[pol].forEach(r=>(r.hist||[]).forEach(([id,g,n])=>{ (agg[id]=agg[id]||[]).push(g/n); }));
 console.log(pol, Object.entries(agg).map(([k,v])=>k+':'+(v.reduce((a,b)=>a+b,0)/v.length).toFixed(2)+'('+v.filter(x=>x>=1).length+'/'+v.length+')').join(' ')); }
