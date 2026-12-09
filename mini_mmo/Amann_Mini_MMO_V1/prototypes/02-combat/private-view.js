// Interior privacy. A ship's interior layout (and where its installed parts sit) is private to the captain: it never goes in the
// shared snapshot that every screen receives, so other players neither receive nor draw it. The gateway splits it off per seat and
// sends it only to that seat; the owner's screen merges it back in. Pure functions, used by the gateway and by the client.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AmannPrivateView=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const seatOf=actor=>{const m=/^pilot:(\d+)$/.exec(actor||'');return m?Number(m[1]):null;};
// Removes private fields from the snapshot (in place) and returns {seat: {ships:{id:layout}, parts:{serial:{x,y,rotation}}}}.
function split(snap){
  const priv={};const slot=seat=>priv[seat]||(priv[seat]={ships:{},parts:{}});
  for(const s of snap?.deployment?.ships||[]){
    if(s.layout){if(Number.isInteger(s.owner))slot(s.owner).ships[s.id]=s.layout;delete s.layout;}
  }
  for(const p of snap?.mining?.components||[]){
    if(Number.isInteger(p.x)||Number.isInteger(p.y)||p.rotation!==undefined){
      const seat=seatOf(p.owner);if(seat!==null)slot(seat).parts[p.serial]={x:p.x,y:p.y,rotation:p.rotation||0};
      delete p.x;delete p.y;delete p.rotation;
    }
  }
  return priv;
}
// Puts a seat's private data back into a (copy of a) snapshot on that seat's own screen.
function merge(snap,priv){
  if(!snap||!priv)return snap;
  for(const s of snap.deployment?.ships||[]){const l=priv.ships?.[s.id];if(l)s.layout=l;}
  for(const p of snap.mining?.components||[]){const q=priv.parts?.[p.serial];if(q){p.x=q.x;p.y=q.y;p.rotation=q.rotation;}}
  return snap;
}
return {split,merge,seatOf};
});
