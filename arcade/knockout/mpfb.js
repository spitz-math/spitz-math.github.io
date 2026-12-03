/* ================= SPITZ PARTY: Multiplayer Agent room API on Firebase (mpfb.js) =================
   The party's minigames started as Multiplayer Agent starter games (MIT). They talk to a room through a small API:
   MP.join({room}) -> { sessionId, state:{entities:{players}, shared}, me.set(k,v|obj), setShared(k,v), onState(fn), on(type,fn(data,from)),
   send(type,data), onJoin, onLeave, onDisconnect(fn), onReconnect(fn), leave() }.
   This file gives them the same API on the Arcade's own Firebase Realtime Database (the one Hoop Buds 1v1 proved on school Wi-Fi):
     rooms/<room>/p/<sessionId>   each player's own fields (removed when they disconnect)
     rooms/<room>/s/<key>         shared fields (the host writes these)
     rooms/<room>/m/<push id>     messages {t, d, f}, read by everyone, deleted by the sender after 15 s
   MP.auth(...).leaderboard(...) is a stand-in that does nothing (the party has no public leaderboard). */
(function(){
var CFG={ apiKey:"AIzaSyCqRoCp-ilnJUdJ4tz82ITmKAI7j5YthU8", authDomain:"spitz-arcade-live.firebaseapp.com", databaseURL:"https://spitz-arcade-live-default-rtdb.firebaseio.com", projectId:"spitz-arcade-live", storageBucket:"spitz-arcade-live.firebasestorage.app", messagingSenderId:"580350837817", appId:"1:580350837817:web:ca0b7634c5d8c537b9f9e8" };
function db(){ var FB=window.firebase, app=FB.apps.length?FB.app():FB.initializeApp(CFG); return app.database(); }
function clean(v){ return v===undefined? null : JSON.parse(JSON.stringify(v)); }
function newId(){ return 'u'+Math.random().toString(36).slice(2,10); }
function join(o){ return new Promise(function(ok,no){
  if(!window.firebase||!window.firebase.database){ no(new Error('no firebase')); return; }
  var d=db(), room=d.ref('rooms/'+o.room), id=newId(), t0=Date.now()-2000;
  var state={ entities:{ players:{} }, shared:{} }, subs=[], handlers={}, down=[], up=[], queued=false, conn=null, mine=[];
  state.entities.players[id]={};
  function emit(){ if(queued) return; queued=true; Promise.resolve().then(function(){ queued=false; subs.forEach(function(f){ try{ f(state); }catch(e){ console.error(e); } }); }); }
  var meRef=room.child('p/'+id); meRef.onDisconnect().remove();
  room.child('p').on('value',function(s){ var v=s.val()||{}; if(!v[id]) v[id]=state.entities.players[id]||{}; state.entities.players=v; emit(); });
  room.child('s').on('value',function(s){ state.shared=s.val()||{}; emit(); });
  room.child('m').orderByChild('at').startAt(t0).on('child_added',function(s){ var m=s.val(); if(!m||m.f===id) return; (handlers[m.t]||[]).forEach(function(f){ try{ f(m.d===undefined?null:m.d, m.f); }catch(e){ console.error(e); } }); });
  var first=true;
  d.ref('.info/connected').on('value',function(s){ var c=!!s.val(); if(first){ first=false; return; } (c?up:down).forEach(function(f){ try{ f(); }catch(e){} }); if(c){ meRef.onDisconnect().remove(); meRef.update(clean(state.entities.players[id]||{})); } });
  var api={ sessionId:id, state:state, offline:false,
    me:{ set:function(k,v){ var o; if(typeof k==='object'){ o=clean(k); } else { o={}; o[k]=clean(v); }
      var p=state.entities.players[id]=Object.assign({},state.entities.players[id],o); emit(); meRef.update(o); } },
    setShared:function(k,v){ state.shared[k]=v; emit(); room.child('s/'+k).set(clean(v)); },
    onState:function(f){ subs.push(f); f(state); },
    on:function(t,f){ (handlers[t]=handlers[t]||[]).push(f); },
    send:function(t,dd){ var r=room.child('m').push({t:t,d:clean(dd===undefined?null:dd),f:id,at:firebase.database.ServerValue.TIMESTAMP}); r.onDisconnect().remove(); setTimeout(function(){ r.remove(); },15000); },
    onJoin:function(){}, onLeave:function(){},
    onDisconnect:function(f){ down.push(f); }, onReconnect:function(f){ up.push(f); }, onLive:function(){}, live:null,
    leave:function(){ try{ meRef.remove(); room.child('p').off(); room.child('s').off(); room.child('m').off(); }catch(e){} return Promise.resolve(); } };
  /* ready once our own player is written */
  meRef.set({j:Date.now()}).then(function(){ ok(api); }, function(e){ no(e); });
}); }
var noop=new Proxy(function(){ return Promise.resolve([]); },{ get:function(){ return noop; }, apply:function(){ return Promise.resolve([]); } });
window.MP={ join:join, auth:function(){ return { leaderboard:function(){ return noop; } }; } };
})();
