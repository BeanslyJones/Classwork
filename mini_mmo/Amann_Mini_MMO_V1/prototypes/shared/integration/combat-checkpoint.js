'use strict';
// Authoritative local-preview checkpoint of the EXISTING combat Sim.
// No functions/DOM/visibility bypass are serialized. This is a single-process
// checkpoint implementation, not the distributed multi-worker MMO protocol.
const {Sim,mulberry32}=require('../../02-combat/sim');
const {deflateSync,inflateSync}=require('node:zlib');
const OMIT=new Set(['rng','units','projectiles','grid','gridNow','frame','shardClaims','_dr','_fires','_charges','_deaths','_gridLive']);
function pack(sim){
 const props={};for(const [k,v] of Object.entries(sim))if(!OMIT.has(k)&&typeof v!=='function')props[k]=v;
 const units=sim.units.map(u=>{
  const vals={};for(const [k,v] of Object.entries(u))if(k!=='rng'&&k!=='guns'&&typeof v!=='function')vals[k]=v;
  return {values:vals,rngState:u.rng.state(),guns:u.guns[0]===u?null:u.guns};
 });
 const data={version:1,props,rngState:sim.rng.state(),units,projectiles:sim.projectiles};
 return deflateSync(Buffer.from(JSON.stringify(data)),{level:1});
}
function unpack(blob){
 const data=JSON.parse(inflateSync(blob).toString());if(data.version!==1)throw Error('Unsupported combat checkpoint version');
 const p=data.props,sim=new Sim(p.seed,null,[],{mode:p.mode});
 Object.assign(sim,p);sim.units=[];
 for(const item of data.units){const v=item.values,u=sim._spawn(v.cls,v.team,v.x,v.y,v.heading);Object.assign(u,v);
  u.guns=item.guns?item.guns.map(g=>({...g})):[u];u.rng.setState(item.rngState);
 }
 sim.projectiles=data.projectiles;
 // _spawn above alters the creation counters; restore those from the checkpoint.
 sim._deal=p._deal;sim.rng.setState(data.rngState);sim.frame=[];
 return sim;
}
function start(seed,fighterCount=1){
 if(!Number.isInteger(fighterCount)||fighterCount<1||fighterCount>12)throw Error('Invalid deployed fighter count');
 const roster=[];
 for(let i=0;i<fighterCount;i++)roster.push({cls:'fighter',team:0});
 for(let i=0;i<fighterCount;i++)roster.push({cls:i%3===2?'bomber':'fighter',team:1});
 const sim=new Sim(seed,null,roster,{mode:'skirmish'});
 // Existing gunnery is server-owned, but no autonomous NPC maneuver planning.
 sim.benchmarkNoAutonomy=false;sim.human=[true,true];
 sim.units.forEach((u,i)=>{u.x=u.team?110+(i-fighterCount)*9:-110-i*9;
   u.y=((i%(fighterCount||1))-(fighterCount-1)/2)*34;
   u.heading=u.team?Math.PI:0;u.gunAngle=u.heading;u.cooldown=.02;
   u.guns.forEach(g=>{g.cooldown=.02;if(g!==u)g.gunAngle=u.heading+g.mount;});});
 return sim;
}
function summary(sim){
 const snap=sim.snapshot();
 return {tick:sim.tick,environment:sim.integrationWeather||null,units:sim.units.map(u=>({id:u.id,cls:u.cls,team:u.team,x:+u.x.toFixed(2),y:+u.y.toFixed(2),heading:+u.heading.toFixed(3),energy:+u.energy.toFixed(1),state:u.state})),
  projectiles:snap.proj.slice(0,100).map(p=>({x:p[0],y:p[1],team:p[6]})),
  wrecks:snap.wrecks,events:sim.events.slice(-12),alive:{friendly:sim.units.filter(u=>u.team===0&&u.state==='alive').length,hostile:sim.units.filter(u=>u.team===1&&u.state==='alive').length}};
}
module.exports={start,pack,unpack,summary};
