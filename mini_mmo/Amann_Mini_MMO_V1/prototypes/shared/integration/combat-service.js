'use strict';
// Mission-attached combat owner for the local preview. Reuses the existing
// deterministic 02-combat Sim, with durable full checkpoints between tick batches.
// Deliberately NOT a distributed gateway or a public 8k-player authority.
const {start,pack,unpack,summary}=require('./combat-checkpoint');
const {CLASSES}=require('../../02-combat/sim');
const BattleWeather=require('./battle-weather');
class CombatService{
 constructor(store,modules=null){this.modules=modules;this.store=store;this.db=store.db;this.cache=new Map();
  this.db.exec(`CREATE TABLE IF NOT EXISTS integration_battles(
   deployment_id TEXT PRIMARY KEY REFERENCES deployments(id),
   tick INTEGER NOT NULL CHECK(tick>=0), snapshot BLOB NOT NULL,
   updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP) STRICT;`);
 }
 eligible(actorId,missionId){const r=this.db.prepare('SELECT * FROM deployments WHERE id=?').get(missionId);
  if(!r||r.actor_id!==actorId)throw Error('Unknown or unauthorized mission');
  const m=JSON.parse(r.state);if(!m.integrationModules?.combat||this.modules&&!this.modules.effective(m,'combat'))throw Error('Tactical combat disabled for this sortie');
  if(!['surface','evac','safe','stranded'].includes(m.phase))throw Error('Combat available after descent');return {r,m};
 }
 load(missionId,seed,create=true,mission=null){if(this.cache.has(missionId))return this.cache.get(missionId);
  const old=this.db.prepare('SELECT snapshot FROM integration_battles WHERE deployment_id=?').get(missionId);
  if(!old&&!create)return null;
  if(!old&&!create)return null;
  const cargo=(mission?.hold?.items||[]).filter(x=>x.type==='fighter');
  const sim=old?unpack(old.snapshot):start(seed,cargo.length||1);
  if(!old){const manifest=JSON.parse(this.db.prepare('SELECT manifest FROM deployments WHERE id=?').get(missionId).manifest);sim.integrationCargoIds=cargo.map(c=>manifest.find(link=>link.packedId===c.id)?.itemId);}
  if(!old)this.persist(missionId,sim);
  this.cache.set(missionId,sim);return sim;
 }
 persist(missionId,sim){this.db.prepare(`INSERT INTO integration_battles(deployment_id,tick,snapshot) VALUES(?,?,?)
  ON CONFLICT(deployment_id) DO UPDATE SET tick=excluded.tick,snapshot=excluded.snapshot,updated_at=CURRENT_TIMESTAMP`)
  .run(missionId,sim.tick,pack(sim));}
 state(actorId,missionId){const {m}=this.eligible(actorId,missionId);const sim=this.load(missionId,m.seed,['surface','evac'].includes(m.phase),m);return sim?summary(sim):null;}
 command(operationId,actorId,missionId,action,args={}){
  const {r,m}=this.eligible(actorId,missionId);if(!['surface','evac'].includes(m.phase))throw Error('Combat controls require an active battle');
  if(!['order','grab','aim','release','dodge','refocus'].includes(action))throw Error('Unknown combat command');
  if(args===null||typeof args!=='object'||Array.isArray(args))throw Error('Invalid combat arguments');
  if(['order','grab','dodge','refocus'].includes(action)&&(!Number.isSafeInteger(args.unit)||args.unit<0||args.unit>10000))throw Error('Invalid ship');
  if(['order','aim'].includes(action)&&(!Number.isFinite(args.angle)||Math.abs(args.angle)>1e9))throw Error('Invalid aim angle');
  return this.store.operation(operationId,'integration.combat.command',{actorId,missionId,action,args},()=>{
   const before=this.load(missionId,m.seed,true,m),sim=unpack(pack(before));
   if(args.unit!==undefined){const u=sim.units[args.unit];if(!u||u.team!==0||u.state!=='alive')throw Error('Cannot control another fleet or destroyed ship');}
   const cmd={type:action,team:0,ctl:0};if(args.unit!==undefined)cmd.unit=args.unit;if(args.angle!==undefined)cmd.angle=args.angle;
   sim.command(cmd);this.persist(missionId,sim);this.cache.set(missionId,sim);
   return {accepted:true,tick:sim.tick,combat:summary(sim)};
  });
 }
 advance(missionId,steps){
  if(!Number.isInteger(steps)||steps<1||steps>300)throw Error('Invalid combat tick count');
  const row=this.db.prepare("SELECT * FROM deployments WHERE id=? AND status='active'").get(missionId);
  if(!row)return null;const m=JSON.parse(row.state);
  if(!m.integrationModules?.combat||this.modules&&!this.modules.effective(m,'combat')||!['surface','evac'].includes(m.phase))return null;
  const sim=this.load(missionId,m.seed,true,m);
  const friendlyBefore=sim.units.filter(u=>u.team===0&&u.state==='alive').length;
  const hostileBefore=sim.units.filter(u=>u.team===1&&u.state==='alive').length;
  BattleWeather.apply(sim,m,!this.modules||this.modules.effective(m,'weather'));
  for(let n=0;n<steps;n++)sim.step();
  const friendlyAfter=sim.units.filter(u=>u.team===0&&u.state==='alive').length;
  const hostileAfter=sim.units.filter(u=>u.team===1&&u.state==='alive').length;
  this.db.exec('BEGIN IMMEDIATE');
  try{
   this.persist(missionId,sim);
   if(friendlyAfter<friendlyBefore||hostileAfter<hostileBefore){
    m.battleLosses=(m.battleLosses||0)+friendlyBefore-friendlyAfter;
    m.battleKills=(m.battleKills||0)+hostileBefore-hostileAfter;
    m.dropshipHull=Math.max(0,m.dropshipHull-12*(friendlyBefore-friendlyAfter));
    m.threat=Math.max(0,m.threat-.2*(hostileBefore-hostileAfter));
    if(m.dropshipHull===0){m.phase='stranded';m._battleStranded=true;}
    m.log.push(`Combat update: ${m.battleKills} hostile losses; ${m.battleLosses} friendly losses.`);
    m.log=m.log.slice(-12);
    this.db.prepare('UPDATE deployments SET state=?,revision=revision+1 WHERE id=?').run(JSON.stringify(m),missionId);
   }
   this.db.exec('COMMIT');
  }catch(e){this.db.exec('ROLLBACK');this.cache.delete(missionId);throw e;}
  return summary(sim);
 }
 itemConditions(missionId){const record=this.db.prepare('SELECT snapshot FROM integration_battles WHERE deployment_id=?').get(missionId);if(!record)return new Map();
  const sim=this.cache.get(missionId)||unpack(record.snapshot),out=new Map();
  (sim.integrationCargoIds||[]).forEach((id,i)=>{if(typeof id!=='string')return;const u=sim.units[i];if(!u||u.team!==0)return;
   out.set(id,u.state==='alive'?Math.max(0,Math.min(100,Math.floor(u.energy/CLASSES[u.cls].energyMax*100))):0);
  });return out;
 }
 stats(){return {activeSessions:this.cache.size,checkpoints:this.db.prepare('SELECT COUNT(*) AS n FROM integration_battles').get().n};}
}
module.exports={CombatService};
