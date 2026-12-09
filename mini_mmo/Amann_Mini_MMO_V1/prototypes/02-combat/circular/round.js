'use strict';
// Mode policy on the existing R15 physics authority. No second physics loop.
const {randomUUID}=require('node:crypto');
const {CLASSES}=require('../sim');
const RULES=Object.freeze({version:1,unloadSeconds:60,exitSeconds:2,ascentSeconds:12,windowSeconds:1200,dockRange:110,mineRange:220,mineHalfAngle:Math.PI/4,mineRate:16,drain:0.5});
const uid=(r,id)=>r.id+':ship:'+id;
function begin(sim,players,policy='sequential',rules={}){
 const r={id:randomUUID(),rules:{...RULES,...rules},policy,players:{},ships:{},crystals:{},beams:[],done:false,notices:{}};
 sim.hazards=[];sim.T.wreckCrystals=false;
 // Existing fighter and carrier silhouettes are retained; Rook is a role/loadout.
 for(let i=0;i<players.length;i++){
  const p=players[i],carrier=sim.units[i];carrier.cls='carrier';
  // Rebuild the pre-created fighter slot to correctly initialize carrier guns/parts.
  const fresh=sim._spawn('carrier',p.seat&1,carrier.x,carrier.y,carrier.heading);sim.units.pop();fresh.id=i;fresh.owner=p.seat;sim.units[i]=fresh;
  r.players[p.seat]={actor:p.actor,seat:p.seat,carrier:i,departed:false,market:false};
  r.ships[i]={role:'dropship',stage:'surface',passengers:[],nextRelease:0,auto:false,mining:false};
 }
 for(const p of players){const player=r.players[p.seat],carrier=sim.units[player.carrier];
  for(let j=0;j<p.rooks;j++){const u=sim._spawn('fighter',p.seat&1,carrier.x,carrier.y,carrier.heading);u.owner=p.seat;u.state='docked';
   r.ships[u.id]={role:'rook',stage:'aboard',parent:carrier.id,mining:false};r.ships[carrier.id].passengers.push(u.id);
  }
  for(let j=0;j<5;j++){const a=carrier.heading+(j-2)*.32,dist=130+j*38,stock=100;
   r.crystals['natural:'+p.seat+':'+j]={x:carrier.x+Math.cos(a)*dist,y:carrier.y+Math.sin(a)*dist,stock,initial:stock,source:'natural'};}
 }
 sim.circular=r;return {op:'begin',id:r.id+':begin',round:r.id,crystals:r.crystals,players:players.map(p=>({actor:p.actor,carrier:uid(r,r.players[p.seat].carrier),rooks:r.ships[r.players[p.seat].carrier].passengers.map(id=>uid(r,id))}))};
}
function release(sim,r,carrier,effects){
 const c=r.ships[carrier.id];if(!c.passengers.length||sim.tick< c.nextRelease||c.stage!=='surface'||carrier.state!=='alive')return;
 const id=c.passengers.shift(),u=sim.units[id],s=r.ships[id];s.stage='unloading';s.parent=carrier.id;s.exitAt=sim.tick+Math.round(r.rules.exitSeconds/sim.dt);
 u.state='alive';u.x=carrier.x-Math.cos(carrier.heading)*26;u.y=carrier.y-Math.sin(carrier.heading)*26;u.heading=carrier.heading;u.gunAngle=u.heading;u.goal=u.heading;
 c.nextRelease=sim.tick+Math.round((r.policy==='timed'?r.rules.unloadSeconds:r.rules.exitSeconds)/sim.dt);
 effects.push({type:'state',hold:uid(r,id),status:'surface'});
}
function command(sim,seat,c,effects){
 const r=sim.circular,p=r.players[seat];if(!p)throw Error('No pilot in this round');
 if(c.action==='abandon'){for(const u of sim.units)if(u.owner===seat&&['alive','docked'].includes(u.state))sim._kill(u);p.departed=true;p.market=true;return;}
 if(p.departed)throw Error('You have left this sortie');
 const u=sim.units[c.unit],s=r.ships[c.unit];if(!u||u.owner!==seat||!s)throw Error('Select one of your ships');
 if(c.action==='destruct'){if(!['alive','docked'].includes(u.state))throw Error('Ship unavailable');sim._kill(u);return;}
 if(u.state!=='alive')throw Error('Ship is not on the surface');
 if(c.action==='unload'){if(s.role!=='dropship')throw Error('Select your dropship');s.auto=true;release(sim,r,u,effects);}
 else if(c.action==='mine'){if(s.role!=='rook'||s.stage!=='surface')throw Error('Select a released Rook');s.mining=!s.mining;}
 else if(c.action==='dock'){
  const carrier=sim.units[p.carrier],cs=r.ships[p.carrier];
  if(s.role!=='rook'||s.stage!=='surface'||carrier.state!=='alive'||cs.stage!=='surface')throw Error('Own surface dropship required');
  if(Math.hypot(u.x-carrier.x,u.y-carrier.y)>r.rules.dockRange)throw Error('Fly within 110 units of your dropship');
  s.stage='aboard';s.parent=carrier.id;s.mining=false;u.state='docked';u.vx=u.vy=0;u.held=false;sim.held=sim.held.map(x=>x===u.id?-1:x);cs.passengers.push(u.id);cs.auto=false;
  effects.push({type:'transfer',hold:uid(r,u.id),to:uid(r,carrier.id)},{type:'state',hold:uid(r,u.id),status:'aboard'});
 } else if(c.action==='extract'){
  if(s.role!=='dropship'||s.stage!=='surface')throw Error('Ascent-capable dropship required');
  if(!windowState(sim).open)throw Error('Gateway closed; wait for the next window');
  s.stage='ascending';s.extractAt=sim.tick+Math.round(r.rules.ascentSeconds/sim.dt);s.auto=false;p.market=true;
 } else if(c.action==='abort'){if(s.stage!=='ascending')throw Error('Ship is not ascending');s.stage='surface';delete s.extractAt;}
 else throw Error('Unknown Circular Drop action');
}
function windowState(sim){const sec=sim.tick*sim.dt,span=sim.circular.rules.windowSeconds,cycle=sec%(2*span);return {open:cycle<span,remaining:Math.ceil(span-(cycle%span))};}
function step(sim,effects){
 const r=sim.circular;r.beams=[];
 for(const u of sim.units){const s=r.ships[u.id];if(!s)continue;
  if(u.state==='alive'){
   // Test slice starts in one matched field: no unapproved field composition.
   u.energy=Math.max(0,u.energy-r.rules.drain*sim.dt);if(u.energy<=0)sim._kill(u);
   if(s.stage==='unloading'&&sim.tick>=s.exitAt)s.stage='surface';
   if(s.role==='dropship'&&s.auto)release(sim,r,u,effects);
   if(s.stage==='ascending'){
    if(!windowState(sim).open){s.stage='surface';r.notices[u.owner]='Window closed: return to surface';}
    else if(sim.tick>=s.extractAt){
     const ids=[u.id,...s.passengers];for(const id of ids){const v=sim.units[id];r.ships[id].stage='orbit';v.state='extracted';v.held=false;v.vx=v.vy=0;effects.push({type:'extract',hold:uid(r,id)});}
     sim.held=sim.held.map(id=>ids.includes(id)?-1:id);s.passengers=[];
    }
   }
   if(s.role==='rook'&&s.mining&&s.stage==='surface'){
    const h=r.cargo?.holds[uid(r,u.id)];if(h&&h.minerals>=h.capacity){s.mining=false;continue;}
    let best=null,score=Infinity;
    for(const [id,c] of Object.entries(r.crystals)){if(c.stock<=0)continue;const dx=c.x-u.x,dy=c.y-u.y,d=Math.hypot(dx,dy),a=Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-u.heading),Math.cos(Math.atan2(dy,dx)-u.heading)));
     if(d<r.rules.mineRange&&a<r.rules.mineHalfAngle&&d<score){score=d;best={id,c,a};}}
    if(best){const amount=r.rules.mineRate*sim.dt*(1-.75*best.a/r.rules.mineHalfAngle);effects.push({type:'mine',hold:uid(r,u.id),crystal:best.id,amount});r.beams.push({unit:u.id,x:best.c.x,y:best.c.y});}
   }
  }
  if(['crystallizing','crystallized'].includes(u.state)&&!s.loss){
   s.loss=true;s.stage='lost';s.mining=false;
   // A destroyed carrier destroys EVERY still-aboard passenger at the same boundary.
   if(s.role==='dropship')for(const id of s.passengers){const v=sim.units[id];v.x=u.x;v.y=u.y;sim._kill(v);} 
  }
  if(u.state==='crystallized'&&!s.crystal){s.crystal=true;effects.push({type:'loss',hold:uid(r,u.id),crystal:'wreck:'+u.id,x:u.x,y:u.y,material:s.role==='dropship'?400:100});}
 }
 for(const p of Object.values(r.players)){
  const active=sim.units.some(u=>u.owner===p.seat&&['alive','docked','crystallizing'].includes(u.state));
  if(!active){p.departed=true;p.market=true;}
 }
 r.done=Object.values(r.players).every(p=>p.departed)&&sim.units.every(u=>u.state!=='crystallizing');
}
function accept(sim,cargo){const r=sim.circular;r.cargo=cargo;r.crystals=cargo.crystals;}
function view(sim){const r=sim.circular;return {id:r.id,policy:r.policy,players:r.players,ships:r.ships,crystals:r.crystals,beams:r.beams,window:windowState(sim),done:r.done,notices:r.notices,holds:r.cargo?.holds||{}};}
module.exports={begin,command,step,accept,view,uid,RULES,windowState};
