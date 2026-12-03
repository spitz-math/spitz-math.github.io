/* Spitz Party: loaded BEFORE each minigame's own script. Reads the link the party page builds (?room=&name=&boost=&seats=)
   and sets up window.Party, which the game's patched lines and party_post code call. */
(function(){
  var q=new URLSearchParams(location.search);
  var name=(q.get('name')||'').slice(0,16);
  try{ if(name) localStorage.setItem('mpa-name',name); }catch(e){}
  var P=window.Party={ name:name, boost:Math.max(0,Math.min(2,+q.get('boost')||0)), seats:+q.get('seats')||0, humans:+q.get('humans')||0,
    shields:0, forgives:0, fastUntil:0,
    /* a crowd boost or the math card's boost: each game turns it into its own edge */
    fx:function(kind){ if(kind==='boost'){ P.shields++; P.forgives++; P.fastUntil=performance.now()+5000; } },
    mul:function(){ return 1+0.08*P.boost+(performance.now()<P.fastUntil?0.25:0); },
    state:function(){ return { ready:false }; } };
  P.shields=P.boost; P.forgives=P.boost;
  window.partyFx=function(k){ P.fx(k); };
  var latched=null;   /* once the game says it's over, that result stands (some games start the next round a moment later) */
  window.partyState=function(){ if(latched) return latched; try{ var st=P.state(); if(st&&st.over) latched=st; return st; }catch(e){ return { ready:false, err:String(e) }; } };
  /* the party page gives the game the keyboard; arrow keys must not scroll the parent */
  addEventListener('keydown',function(e){ if([32,37,38,39,40].indexOf(e.keyCode)>=0) e.preventDefault(); },{passive:false});
})();
