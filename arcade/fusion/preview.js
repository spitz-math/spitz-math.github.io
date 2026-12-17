/* LOCAL PREVIEW ONLY: Locker and student Sign in from the approved v4 sidebar design (ChatGPT, Kody 12-17).
   Students have no accounts yet, so these are design stand-ins: nothing is saved or sent anywhere.
   index.html loads this file only on localhost with ?preview=1. The site build never shows these buttons. */
(function(){
var signed=false, avatar=0;
var portraits=[
 ['Dash','#66ffe1','#0095a1',['..22222222..','.2111111112.','211111111112','211111111112','21........12','2..33..33..2','2..33..33..2','21........12','211111111112','.2111221112.','..222..222..']],
 ['Fang','#ff95db','#c73385',['2..........2','21........12','211222222112','211111111112','211111111112','21..1111..12','21.311113.12','21111..11112','.2121331212.','..21111112..','...222222...']],
 ['Bolt','#ffe05a','#f38423',['.....22.....','....212.....','...2112.....','..21112.....','.2111112222.','21111111112.','.222211112..','....21112...','....2112....','....212.....','....22......']],
 ['Nova','#aaafff','#6652e2',['..2......2..','...2....2...','..21111112..','.2111111112.','211..11..112','211.311.3112','211111111112','2.21111112.2','2.2......2.2','...22..22...','..22....22..']]
];
function sprite(i){ var p=portraits[i];
  return '<svg aria-hidden="true" class="face" viewBox="0 0 14 13" shape-rendering="crispEdges">'+p[3].map(function(r,y){ return Array.prototype.map.call(r,function(v,x){ return v==='.'?'':'<rect x="'+(x+1)+'" y="'+(y+1)+'" width="1" height="1" fill="'+[null,p[1],p[2],'white'][v]+'"/>'; }).join(''); }).join('')+'</svg>'; }
var guest='<svg viewBox="0 0 20 20" aria-hidden="true" class="guest"><path fill="currentColor" d="M6 1h8v2h1v6h-2v2H7V9H5V3h1zM5 12h10v1h2v2h2v4H1v-4h2v-2h2z"/></svg>';
function b(key,txt,cls){ return '<button type="button" data-pv="'+key+'" class="'+(cls||'')+'">'+txt+'</button>'; }
function locker(){
  openPanel('Locker','<p>Choose a player icon. '+(signed?'Try it on your sample profile.':'Preview it here or sign in to equip it.')+'</p><div class="closet">'+portraits.map(function(v,i){ return '<button type="button" data-pv="equip'+i+'" aria-pressed="'+(i===avatar)+'">'+sprite(i)+v[0]+'</button>'; }).join('')+'</div>'+
    b(signed?'close':'account',signed?'Done':'Sign in','confirm')+'<small>Preview only · No account or progress is saved.</small>');
}
function account(){
  openPanel(signed?'Player 1':'Sign in',signed?'<p>This is a sample profile.</p>'+b('locker','Open locker','option')+b('logout','Sign out','option'):
    '<p>Keep your locker when you switch Chromebooks. You can still play as a guest.</p>'+b('login','Try a sample profile','confirm')+b('close','Keep playing as a guest','option')+'<small>Preview only · No real sign-in or student data.</small>');
}
document.addEventListener('click',function(e){ var t=e.target.closest('[data-pv]'); if(!t) return; var k=t.dataset.pv;
  if(k==='close'){ panel.close(); return; }
  if(k==='locker'){ locker(); return; }
  if(k==='account'){ account(); return; }
  if(k.indexOf('equip')===0){ avatar=+k.slice(5); if(signed) render(); locker(); var f=panel.querySelector('[data-pv="'+k+'"]'); if(f) f.focus(); return; }
  if(k==='login'||k==='logout'){ signed=k==='login'; panelFrom=null; panel.close(); render(); var p=document.querySelector('header .player'); if(p) p.focus(); }
});
window.SpitzPreview={player:function(){ return signed?sprite(avatar)+'Player 1':guest+'Sign in'; },locker:locker,account:account};
})();
