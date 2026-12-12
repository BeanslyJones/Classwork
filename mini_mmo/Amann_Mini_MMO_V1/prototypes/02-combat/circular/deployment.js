'use strict';
// Physical ship lifecycle only. Cargo quantities and settlement remain owned by
// the cargo service; this module never grants minerals or writes its database.
const {CLASSES}=require('../sim');
const {shipOf}=require('../ship-store'); // build 73: ships are looked up by id in the ship store, not by array position
const P=require('./protocol');
const sortie=require('./sortie');
const {WORKER_COUNT}=require('./scale');
function config(value){
  P.exact(value,['version','rooksPerPilot','unload']);
  P.assert(value.version===1&&['sequential','timed'].includes(value.unload),'INVALID_DEPLOYMENT');
  P.integer(value.rooksPerPilot,1,8);
  return {...value};
}
function manifest(settings,roundId){
  if(!settings.deployment)return settings.dropSeats.map((owner,id)=>({id,owner,worker:id%WORKER_COUNT,role:'fighter',parentId:null,cls:'fighter'}));
  const c=config(settings.deployment),out=[];
  for(const [pilot,owner]of settings.dropSeats.entries()){
    const parentId=out.length;
    for(let slot=0;slot<=c.rooksPerPilot;slot++){
      const id=out.length;
      out.push({id,uid:roundId?`${roundId}:ship:${id}`:null,owner,worker:pilot%WORKER_COUNT,role:slot?'rook':'dropship',parentId:slot?parentId:null,cls:slot?'fighter':'capital'});
    }
  }
  return out;
}
const ownerFor=(settings,id)=>{
  const size=settings.deployment?settings.deployment.rooksPerPilot+1:1;
  return Number.isInteger(id)&&id>=0&&id<settings.dropSeats.length*size?Math.floor(id/size)%WORKER_COUNT:undefined;
};
function initialize(sim,settings,roundId){
  const c=config(settings.deployment),ships=manifest(settings,roundId),carriers={};
  P.assert(sim.units.length===0&&sim.tick===0,'DEPLOYMENT_ALREADY_STARTED');
  for(const m of ships){
    const pilot=settings.dropSeats.indexOf(m.owner),angle=2*Math.PI*pilot/settings.dropSeats.length;
    const u=sim._spawn(m.cls,sim.teamOfSeat(m.owner),sim.T.spawnDist*Math.cos(angle),sim.T.spawnDist*Math.sin(angle),angle+Math.PI);
    u.owner=m.owner;u.dropNoRecharge=true;
    if(m.parentId!==null){u.state='aboard';u.vx=u.vy=0;}
    else carriers[m.id]={queue:ships.filter(s=>s.parentId===m.id).map(s=>s.id),previous:null,nextReleaseTick:0};
  }
  sim.deployment={version:1,roundId,config:c,ships,carriers,commands:[],events:[]};
  return ships.map(s=>s.worker);
}
function validate(sim,settings,roundId){
  const d=sim.deployment,expected=manifest(settings,roundId);
  P.assert(d&&d.version===1&&d.roundId===roundId&&P.canonical(d.config)===P.canonical(config(settings.deployment))&&P.canonical(d.ships)===P.canonical(expected),'CHECKPOINT_MANIFEST_MISMATCH');
  const carriers=expected.filter(s=>s.role==='dropship').map(s=>s.id);
  P.assert(P.canonical(Object.keys(d.carriers).map(Number).sort((a,b)=>a-b))===P.canonical(carriers),'CHECKPOINT_MANIFEST_MISMATCH');
  for(const id of carriers){
    if(!sim.shardOwns(id))continue;
    const c=d.carriers[id],children=expected.filter(s=>s.parentId===id).map(s=>s.id);
    P.integer(c.nextReleaseTick);
    P.assert(c.previous===null||children.includes(c.previous),'CHECKPOINT_MANIFEST_MISMATCH');
    P.assert(Array.isArray(c.queue)&&P.canonical(c.queue)===P.canonical(children.filter(i=>shipOf(sim,i).state==='aboard'&&!sim.sortie?.carriers[id]?.docked.includes(i))),'CHECKPOINT_MANIFEST_MISMATCH');
    P.assert(shipOf(sim,id).state==='alive'||c.queue.length===0,'CHECKPOINT_MANIFEST_MISMATCH');
  }
  sortie.validate(sim);
  P.assert(Array.isArray(d.commands)&&d.commands.length===0&&Array.isArray(d.events)&&d.events.length===0,'CHECKPOINT_MANIFEST_MISMATCH');
}
function command(sim,c){
  if(!sim.deployment||c.type!=='dropDestruct')return false;
  const u=shipOf(sim,c.unit);
  if(u&&u.owner===c.ctl&&sim.shardOwns(u.id)&&['alive','aboard'].includes(u.state))sim.deployment.commands.push({type:c.type,unit:u.id});
  return true;
}
function losePassengers(sim,carrier,state){
  if(carrier.state==='alive'||carrier.state==='extracted')return;
  for(const id of [...state.queue,...(sim.sortie?.carriers[carrier.id]?.docked||[])]){
    const u=shipOf(sim,id);
    if(u.state!=='aboard')continue;
    u.x=carrier.x;u.y=carrier.y;u.energy=0;u.state='alive';sim._kill(u,'dropship-loss');
    sim.deployment.events.push({type:'dropPassengerLost',unit:id,carrier:carrier.id,tick:sim.tick});
  }
  state.queue=[];
}
function beforeStep(sim){
  const d=sim.deployment;if(!d)return;d.events=[];
  for(const c of d.commands){const u=shipOf(sim,c.unit);if(!['alive','aboard'].includes(u.state))continue;u.state='alive';u.energy=0;sim._kill(u,'self-destruct');}
  d.commands=[];
  for(const [key,state]of Object.entries(d.carriers)){
    const carrier=shipOf(sim,Number(key));if(!sim.shardOwns(carrier.id))continue;
    losePassengers(sim,carrier,state);
    state.queue=state.queue.filter(id=>shipOf(sim,id).state==='aboard');
    if(state.previous!==null){const prev=shipOf(sim,state.previous);if(prev?.state!=='alive'||Math.hypot(prev.x-carrier.x,prev.y-carrier.y)>=sim.T.unitRadius*(CLASSES.capital.size+CLASSES.fighter.size))state.previous=null;}
    if(carrier.state!=='alive'||['ascending','arriving'].includes(sim.sortie?.carriers[carrier.id]?.phase)||!state.queue.length||sim.tick<state.nextReleaseTick)continue;
    const previous=state.previous===null?null:shipOf(sim,state.previous);
    const clearRadius=sim.T.unitRadius*(CLASSES.capital.size+CLASSES.fighter.size);
    if(previous?.state==='alive'&&Math.hypot(previous.x-carrier.x,previous.y-carrier.y)<clearRadius)continue;
    const id=state.queue.shift(),u=shipOf(sim,id),heading=carrier.heading+Math.PI;
    // Start at the rear opening inside the hull envelope, then use ordinary
    // R15 motion to leave it. It is damageable from this very boundary.
    const offset=sim.T.unitRadius*CLASSES.capital.size*.65;
    u.x=carrier.x+Math.cos(heading)*offset;u.y=carrier.y+Math.sin(heading)*offset;
    u.heading=u.gunAngle=u.goal=heading;u.momentum=1;u.stallTimer=0;u.state='alive';
    u.vx=Math.cos(heading)*CLASSES.fighter.speed;u.vy=Math.sin(heading)*CLASSES.fighter.speed;
    const gap=d.config.unload==='timed'?Math.ceil(60/sim.dt):1,hangar=carrier.fit?.hangar; // ops: a better-run hangar launches faster (spacing / hangar, never under 1 tick; nobody there = slowest)
    state.previous=id;state.nextReleaseTick=sim.tick+(hangar===undefined?gap:Math.max(1,Math.ceil(gap/Math.max(hangar,0.25))));
    d.events.push({type:'dropReleased',unit:id,carrier:carrier.id,tick:sim.tick});
  }
}
function afterStep(sim){
  const d=sim.deployment;if(!d)return;
  for(const [key,state]of Object.entries(d.carriers)){
    const carrier=shipOf(sim,Number(key));if(!sim.shardOwns(carrier.id))continue;
    losePassengers(sim,carrier,state);
    for(const id of [...state.queue,...(sim.sortie?.carriers[carrier.id]?.docked||[])]){const u=shipOf(sim,id);if(u.state!=='aboard')continue;u.x=carrier.x;u.y=carrier.y;u.heading=carrier.heading;u.vx=u.vy=0;}
  }
  sim.events.push(...d.events);d.events=[];
}
function view(sim){
  const d=sim.deployment;if(!d)return null;
  return {version:1,unload:d.config.unload,...(sim.sortie?.skills&&Object.keys(sim.sortie.skills).length?{skills:sortie.skillsView(sim)}:{}),ships:d.ships.filter(s=>sim.shardOwns(s.id)).map(s=>{
    const u=shipOf(sim,s.id),c=d.carriers[s.id];
    return {...s,...(sim.sortie?{sortie:sortie.shipView(sim,s.id)}:{}),...(sim.sortie?.layouts?.[s.id]?{layout:sortie.layoutView(sim,s.id)}:{}),state:u.state,energy:Math.round(u.energy*10)/10,hull:u.weak.length?Math.round(100*u.weak.reduce((n,w)=>n+(w.out?0:Math.min(1,w.hp/sim.T.weakHp)),0)/u.weak.length):100,remaining:c?c.queue.length:0,nextReleaseTick:c?.nextReleaseTick??null};
  })};
}
module.exports={config,manifest,ownerFor,initialize,validate,command,beforeStep,afterStep,view};
