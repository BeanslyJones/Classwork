'use strict';
// Server-owned adapter for the existing orbital prototype, not shared-world combat.
const {Mission,Hold,PARTS}=require('../../02-combat/orbital-mission');
const {Descent}=require('../../06-descent/sim');
const {sampleWeather}=require('./weather-preview');
const OrbitNavigation=require('../orbit-navigation');
const MapDrop=require('../map-drop');
const Salvage=require('../integration/salvage-bridge');
const {WreckLocations}=require('../integration/wreck-locations');
function encode(m){return JSON.stringify(m);}
function decode(json){
 const raw=JSON.parse(json),m=Object.assign(new Mission(raw.seed),raw);
 m.hold=new Hold(raw.hold.w,raw.hold.h,raw.hold.maxMass);
 m.hold.items=raw.hold.items; m.hold.next=1+Math.max(0,...m.hold.items.map(i=>i.id));
 if(raw.descent){
   const d=raw.descent,restored=new Descent(d.seed,d.eval,d.T);
   // Constructor consumes the five guide RNG draws; each completed tick uses one.
   for(let i=0;i<d.tick+(d.done?2:0);i++)restored.rng();
   m.descent=Object.assign(restored,d);
 }
 return m;
}
class PersistentMissions {
 constructor(store,{moduleRegistry=null}={}){this.store=store;this.moduleRegistry=moduleRegistry;this.wreckLocations=moduleRegistry?new WreckLocations(store.db):null;}
 row(actorId,missionId){
   const row=this.store.db.prepare('SELECT * FROM deployments WHERE id=?').get(missionId);
   if(!row||row.actor_id!==actorId)throw Error('Unknown or unauthorized mission');return row;
 }
 state(actorId,missionId){
   const r=this.row(actorId,missionId),m=decode(r.state);
   return {missionId,status:r.status,revision:m.commandRevision||0,snapshot:m.snapshot(),weather:this.weather(m),modules:m.integrationModules||null,salvage:m.salvageState||null,salvageAvailable:Salvage.available(m)};
 }
 weather(m){if((this.moduleRegistry&&!this.moduleRegistry.effective(m,'weather'))||m.integrationModules?.weather===false)return {zone:'A',name:'Effects off',pressure:0,radiationDrain:0,harvestEnergy:3,source:'module-disabled'};return sampleWeather(m.seed,m.tick,m.target,{
   support:m.hold.has('support'),equipment:m.hold.has('equipment')
 });}
 start(operationId,actorId,request){
   const {missionId,sourceId,returnId,placements,seed=4242,dropTarget}=request;
   if(dropTarget!==undefined){const {lat,lon}=dropTarget||{};if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>MapDrop.MAX_LAT||Math.abs(lon)>Math.PI)throw Error('Invalid map target');}
   if(typeof missionId!=='string'||!/^[a-zA-Z0-9_.:-]{1,96}$/.test(missionId)||!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid mission identity');
   if(!Array.isArray(placements)||placements.length<1||placements.length>50)throw Error('Invalid manifest');
   return this.store.operation(operationId,'mission.start',{actorId,request},()=>{
     const source=this.store.container(sourceId),target=this.store.container(returnId);
     if(source.owner_id!==actorId||target.owner_id!==actorId||source.kind!=='hold'||target.kind!=='station'||sourceId===returnId)throw Error('Owned hold and station required');
     this.store.assertAvailable(sourceId);this.store.assertAvailable(returnId);
     const m=new Mission(seed),manifest=[],seen=new Set();
     if(this.moduleRegistry)m.integrationModules=this.moduleRegistry.snapshot();
     m.hold.maxMass=Math.min(72,source.capacity);
     for(const p of placements){
       if(!p||seen.has(p.itemId)||![p.x,p.y,p.rotation||0,p.expectedRevision].every(Number.isInteger))throw Error('Invalid or duplicate placement');
       const item=this.store.db.prepare('SELECT * FROM items WHERE id=?').get(p.itemId);
       if(!item||item.owner_id!==actorId||item.container_id!==sourceId||item.revision!==p.expectedRevision)throw Error('Stale or unowned manifest item');
       const type=item.definition_id;
       if(!Object.hasOwn(PARTS,type)||item.quantity!==1||item.unit_mass!==PARTS[type].mass)throw Error('Item not compatible with orbital prototype catalogue');
       if(item.condition<=0)throw Error('Destroyed item cannot deploy');
       const packed=m.hold.place(type,p.x,p.y,p.rotation||0);
       manifest.push({itemId:item.id,packedId:packed.id,revision:item.revision});seen.add(item.id);
     }
     // Lock whole hold: every item must be represented in the manifest.
     if(this.store.inventory(actorId,sourceId).items.length!==seen.size)throw Error('Manifest must include every hold item');
     m.launch(!!dropTarget);
     if(dropTarget)m.launchMapDrop(dropTarget.lat,dropTarget.lon);
     this.store.db.prepare('INSERT INTO deployments(id,actor_id,source_id,return_id,status,state,manifest) VALUES(?,?,?,?,?,?,?)').run(missionId,actorId,sourceId,returnId,'active',encode(m),JSON.stringify(manifest));
     for(const item of manifest)this.store.db.prepare('INSERT INTO reserved_items(item_id,deployment_id) VALUES(?,?)').run(item.itemId,missionId);
     return this.state(actorId,missionId);
   });
 }
 command(operationId,actorId,missionId,expectedRevision,action,args={}){
   if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0)throw Error('Invalid mission revision');
   return this.store.operation(operationId,'mission.command',{actorId,missionId,expectedRevision,action,args},()=>{
     const r=this.row(actorId,missionId);
     if(r.status!=='active'||(JSON.parse(r.state).commandRevision||0)!==expectedRevision)throw Error('Stale or finished mission');
     const m=decode(r.state);
     switch(action){
       case 'choose': if(!Number.isFinite(args.lat)||!Number.isFinite(args.lon))throw Error('Invalid target'); m.choose(args.lat,args.lon);break;
       case 'map.drop': m.launchMapDrop(args.lat,args.lon);break;
       case 'orbit.advance': OrbitNavigation.advance(m);break;
       case 'orbit.align': OrbitNavigation.align(m);break;
       case 'orbit.launch': OrbitNavigation.align(m);m.launchCorridor();break;
       case 'drop': m.launchCorridor();break;
       case 'steer': if(!Number.isFinite(args.value)||Math.abs(args.value)>1)throw Error('Invalid steering');m.steer(args.value);break;
       case 'harvest': {
         if(m.integrationModules?.salvage===false||this.moduleRegistry&&!this.moduleRegistry.effective(m,'salvage'))throw Error('Moving salvage disabled for this sortie');
         if(m.integrationModules?.salvage===true&&Salvage.available(m)<1)throw Error('No crystal recovered by moving cutter yet');
         const weather=this.weather(m);
         if(m.surfaceEnergy<weather.harvestEnergy)throw Error('Insufficient energy in '+weather.name+' radiation for harvesting');
         m.harvest();if(m.integrationModules?.salvage===true)m.salvageRecovered=(m.salvageRecovered||0)+1;
         m.surfaceEnergy=Math.max(0,m.surfaceEnergy-(weather.harvestEnergy-3));
         m._note(weather.name+' radiation: harvest consumed '+weather.harvestEnergy.toFixed(2)+' energy.');
         break;
       }
       case 'salvage.drone': if(m.integrationModules?.salvage===false||this.moduleRegistry&&!this.moduleRegistry.effective(m,'salvage'))throw Error('Moving salvage disabled for this sortie');if(m.phase!=='surface')throw Error('Drone requires surface');Salvage.drone(m,this.weather(m));break;
       case 'evacuate': m.evacuate();break;
       case 'recover':
         if(m.integrationModules?.wreckRecovery===false||this.moduleRegistry&&!this.moduleRegistry.effective(m,'wreckRecovery'))throw Error('Wreck recovery module disabled');
         if(this.wreckLocations&&!this.wreckLocations.available(args.wreckId,m.target))throw Error('Wreck is not within local recovery range');
         if(m.phase!=='surface')throw Error('Recovery requires surface arrival');
         if(!this.store.db.prepare('SELECT id FROM wrecks WHERE id=? AND claimed_by IS NULL').get(args.wreckId))throw Error('Wreck unavailable');
         const cargo=this.store.db.prepare('SELECT i.* FROM items i JOIN wreck_items w ON i.id=w.item_id WHERE w.wreck_id=?').all(args.wreckId);
         const trial=new Hold(m.hold.w,m.hold.h,m.hold.maxMass);trial.items=m.hold.items.map(i=>({...i}));
         for(const item of cargo)for(let q=0;q<item.quantity;q++)if(!trial.firstFit(item.definition_id))throw Error('Wreck cargo does not fit in hold');
         m.pendingWreck=args.wreckId;break;
       case 'rescue': if(m.integrationModules?.rescue===false||this.moduleRegistry&&!this.moduleRegistry.effective(m,'rescue'))throw Error('Rescue module disabled for this sortie');m.requestRescue();break;
       default: throw Error('Unknown mission command');
     }
     m.commandRevision=(m.commandRevision||0)+1;this.save(r,m);return this.state(actorId,missionId);
   });
 }
 // Called by server scheduler, never exposed as a client command.
 advance(missionId,steps=8){
   if(!Number.isInteger(steps)||steps<1||steps>300)throw Error('Invalid tick batch');
   const r=this.store.db.prepare("SELECT * FROM deployments WHERE id=? AND status='active'").get(missionId);
   if(!r)return;
   return this.store.operation(`tick:${missionId}:${r.revision}`,'mission.tick',{missionId,revision:r.revision,steps},()=>{
     const m=decode(r.state);
     for(let i=0;i<steps&&!['safe','stranded'].includes(m.phase);i++){
       const phase=m.phase;
       m.advance(1/30);
       if(m.integrationModules?.salvage===true&&this.moduleRegistry?.effective(m,'salvage')&&m.phase==='surface')Salvage.step(m,1/30,this.weather(m));
       if(phase==='surface'||phase==='evac'){
         const weather=this.weather(m);
         m.surfaceEnergy=Math.max(0,m.surfaceEnergy-weather.radiationDrain/30);
         m.radiationExposure=(m.radiationExposure||0)+weather.radiationDrain/30;
       }
     }
     this.save(r,m);return this.state(r.actor_id,missionId);
   });
 }
 save(r,m){
   this.store.db.prepare('UPDATE deployments SET state=?,revision=revision+1 WHERE id=?').run(encode(m),r.id);
 }
 abandon(operationId,actorId,missionId){
   return this.store.operation(operationId,'mission.abandon',{actorId,missionId},()=>{
     const r=this.row(actorId,missionId);if(r.status!=='active')throw Error('Mission not active');
     const m=decode(r.state);if(!['surface','stranded'].includes(m.phase))throw Error('Only surface/stranded missions can be abandoned');
     const shipConditions=this.combat?.itemConditions(missionId)||new Map();
     const wreckId=r.id+':wreck',containerId=r.id+':wreck-hold';
     this.store.db.prepare('INSERT INTO containers(id,owner_id,kind,capacity) VALUES(?,?,?,?)').run(containerId,actorId,'hold',1000000);
     this.store.db.prepare('INSERT INTO wrecks(id,container_id) VALUES(?,?)').run(wreckId,containerId);
     this.wreckLocations?.track(wreckId,m.target);
     const manifest=JSON.parse(r.manifest),originalIds=new Set(manifest.map(x=>x.packedId));
     for(const link of manifest){
       this.store.db.prepare('UPDATE items SET container_id=?,condition=?,revision=revision+1 WHERE id=?').run(containerId,shipConditions.get(link.itemId)??this.store.db.prepare('SELECT condition FROM items WHERE id=?').get(link.itemId).condition,link.itemId);
       this.store.db.prepare('INSERT INTO wreck_items(item_id,wreck_id) VALUES(?,?)').run(link.itemId,wreckId);
     }
     for(const item of m.hold.items.filter(i=>!originalIds.has(i.id))){
       const itemId=r.id+':loot:'+item.id;
       this.store.db.prepare('INSERT INTO items(id,definition_id,owner_id,container_id,quantity,unit_mass,condition) VALUES(?,?,?,?,1,?,100)').run(itemId,item.type,actorId,containerId,PARTS[item.type].mass);
       this.store.db.prepare('INSERT INTO wreck_items(item_id,wreck_id) VALUES(?,?)').run(itemId,wreckId);
     }
     this.store.db.prepare('DELETE FROM reserved_items WHERE deployment_id=?').run(r.id);
     this.store.db.prepare("UPDATE deployments SET status='lost' WHERE id=?").run(r.id);
     return {missionId,status:'lost',wreckId};
   });
 }
 settle(operationId,actorId,missionId){
   return this.store.operation(operationId,'mission.settle',{actorId,missionId},()=>{
     const r=this.row(actorId,missionId);
     if(r.status==='extracted')return {missionId,status:'extracted'};
     const m=decode(r.state);
     if(m.phase!=='safe')throw Error('Successful extraction required');
     const target=this.store.container(r.return_id),manifest=JSON.parse(r.manifest);
     const shipConditions=this.combat?.itemConditions(missionId)||new Map();
     let mass=0;const originalIds=new Set(manifest.map(x=>x.packedId));
     for(const link of manifest){
       const item=this.store.db.prepare('SELECT * FROM items WHERE id=?').get(link.itemId);
       if(!item||item.container_id!==r.source_id||item.owner_id!==actorId||item.revision!==link.revision)throw Error('Manifest changed during deployment');
       mass+=item.quantity*item.unit_mass;
     }
     const loot=m.hold.items.filter(i=>!originalIds.has(i.id));
     const wreck=m.pendingWreck&&this.store.db.prepare('SELECT * FROM wrecks WHERE id=? AND claimed_by IS NULL').get(m.pendingWreck);
     const recovered=wreck?this.store.db.prepare('SELECT i.* FROM items i JOIN wreck_items w ON i.id=w.item_id WHERE w.wreck_id=?').all(wreck.id):[];
     const trial=new Hold(m.hold.w,m.hold.h,m.hold.maxMass);trial.items=m.hold.items.map(i=>({...i}));
     for(const item of recovered)for(let q=0;q<item.quantity;q++)if(!trial.firstFit(item.definition_id))throw Error('Wreck cargo does not fit in hold');
     mass+=recovered.reduce((sum,i)=>sum+i.quantity*i.unit_mass,0);
     if(loot.some(i=>i.type!=='crystal'))throw Error('Unexpected prototype loot');
     mass+=loot.length*PARTS.crystal.mass;
     if(this.store.mass(r.return_id)+mass>target.capacity)throw Error('Station capacity exceeded; extraction remains pending');
     for(const link of manifest)this.store.db.prepare('UPDATE items SET container_id=?,condition=?,revision=revision+1 WHERE id=?').run(r.return_id,shipConditions.get(link.itemId)??this.store.db.prepare('SELECT condition FROM items WHERE id=?').get(link.itemId).condition,link.itemId);
     for(const item of loot)this.store.db.prepare('INSERT INTO items(id,definition_id,owner_id,container_id,quantity,unit_mass,condition) VALUES(?,?,?,?,1,?,100)').run(`${r.id}:loot:${item.id}`,'crystal',actorId,r.return_id,PARTS.crystal.mass);
     for(const item of recovered)this.store.db.prepare('UPDATE items SET owner_id=?,container_id=?,revision=revision+1 WHERE id=?').run(actorId,r.return_id,item.id);
     if(wreck){this.store.db.prepare('DELETE FROM wreck_items WHERE wreck_id=?').run(wreck.id);this.store.db.prepare('UPDATE wrecks SET claimed_by=? WHERE id=?').run(actorId,wreck.id);}
     this.store.db.prepare('DELETE FROM reserved_items WHERE deployment_id=?').run(r.id);
     this.store.db.prepare("UPDATE deployments SET status='extracted' WHERE id=?").run(r.id);
     return {missionId,status:'extracted'};
   });
 }
}
module.exports={PersistentMissions,encode,decode};
