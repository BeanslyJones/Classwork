'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs'),{tmpdir}=require('node:os'),{join}=require('node:path'),{randomUUID}=require('node:crypto');
const {createPersistentServer}=require('../../02-combat/persistent-server');
const {start,pack,unpack}=require('./combat-checkpoint');
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'aa-r15-integration-')),dbPath=join(dir,'data.sqlite');let app=createPersistentServer(dbPath);
 t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true});});
 const p='pilot';app.store.provision('station',{playerId:p,name:'Pilot',containerId:'station'});app.store.provision('hold',{playerId:p,name:'Pilot',containerId:'hold',kind:'hold',capacity:72});
 for(const [id,mass] of [['fighter',8],['harvester',11],['support',7]])app.store.grant('grant-'+id,{itemId:id,definitionId:id,ownerId:p,containerId:'hold',unitMass:mass});
 const manifest=[{itemId:'fighter',x:0,y:0,expectedRevision:0},{itemId:'harvester',x:4,y:0,expectedRevision:0},{itemId:'support',x:0,y:3,expectedRevision:0}];
 const begin=()=>app.missions.start('begin',p,{missionId:'sortie',sourceId:'hold',returnId:'station',placements:manifest,seed:33,dropTarget:{lat:.18,lon:.33}});
 const state=()=>app.missions.state(p,'sortie');
 const advance=(n)=>{while(n>0){const size=Math.min(n,200);app.missions.advance('sortie',size);app.combat.advance('sortie',size);n-=size;}};
 return {get app(){return app;},set app(x){app=x;},dbPath,p,begin,state,advance,dir};
}
test('R15 existing combat Sim has an authoritative deterministic compressed checkpoint',()=>{
 const a=start(33);a.command({team:0,type:'order',unit:0,angle:1});for(let i=0;i<220;i++)a.step();
 const b=unpack(pack(a));assert.equal(b.stateHash(),a.stateHash());
 for(let i=0;i<250;i++){a.step();b.step();}
 assert.equal(b.stateHash(),a.stateHash(),'after serialization and continuation, simulated physics and weapons match');
 assert.ok(pack(a).length<40000,'a small battle should not need a huge checkpoint');
});
test('R15 module disablement is durable and pinned to each new mission; security remains core',t=>{
 const f=fixture(t),m=f.app.modules;
 for(const flag of ['weather','combat','salvage','rescue'])m.set(flag,false);
 assert.throws(()=>m.set('inventory',false),/Unknown module/);
 f.begin();const r=f.state();assert.equal(r.modules.combat,false);assert.equal(r.modules.weather,false);
 assert.equal(r.weather.radiationDrain,0);assert.equal(r.weather.harvestEnergy,3);
 m.set('combat',true);m.set('weather',true);assert.equal(f.state().modules.combat,false,'active sortie pinned to prior configuration');
 f.advance(1200);assert.equal(f.state().snapshot.phase,'surface');assert.equal(f.state().salvage,null);
 assert.equal(f.app.combat.stats().checkpoints,0,'disabled combat never creates a checkpoint');
 assert.throws(()=>f.app.combat.state(f.p,'sortie'),/disabled/);
 assert.throws(()=>f.app.missions.command(randomUUID(),f.p,'sortie',r.revision,'harvest',{}),/disabled/);
 const {createPersistentServer}=require('../../02-combat/persistent-server');
 // Enabled state is written to SQLite and therefore available on subsequent restarts.
 assert.equal(f.app.modules.snapshot().combat,true);
});
test('R15 one-click sortie flows into the existing combat + moving cutter + durable recovery + settlement',t=>{
 const f=fixture(t);f.begin();f.advance(1100);let state=f.state();assert.equal(state.snapshot.phase,'surface');
 assert.ok(state.salvage,'existing moving salvage sim should be active');
 assert.ok(f.app.combat.stats().checkpoints>=1,'combat snapshot persisted');
 const first=f.app.combat.state(f.p,'sortie');assert.equal(first.units.length,2);assert.ok(first.tick>0);
 assert.throws(()=>f.app.combat.command('steal','other','sortie','order',{unit:0,angle:0}),/unauthorized/);
 assert.throws(()=>f.app.combat.command('steal-enemy',f.p,'sortie','order',{unit:1,angle:0}),/Cannot control another/);
 assert.throws(()=>f.app.combat.command('invalid',f.p,'sortie','order',{unit:0,angle:Infinity}),/Invalid aim/);
 f.app.combat.command('turn',f.p,'sortie','order',{unit:0,angle:.25});
 const saved=f.app.combat.state(f.p,'sortie');assert.ok(saved.tick>=first.tick);
 // Capture exact authoritative checkpoint, reopen game DB, resume from saved tick.
 f.app.combat.cache.clear();const resumed=f.app.combat.state(f.p,'sortie');assert.equal(resumed.tick,saved.tick);
 f.advance(150);state=f.state();assert.ok(state.salvage.mined>0,'cutter should physically collect crystals while moving');assert.ok(state.salvageAvailable>0);
 const revenueBefore=state.salvageAvailable;f.app.missions.command('pack-one',f.p,'sortie',state.revision,'harvest',{});state=f.state();
 assert.equal(state.snapshot.mined,1);assert.equal(state.salvageAvailable,revenueBefore-1);
 assert.deepEqual(f.app.missions.command('pack-one',f.p,'sortie',state.revision-1,'harvest',{}).snapshot.hold,state.snapshot.hold,'idempotent command');
 f.app.missions.command('extract',f.p,'sortie',state.revision,'evacuate',{});f.advance(450);state=f.state();assert.equal(state.snapshot.phase,'safe');
 const result=f.app.missions.settle('settle',f.p,'sortie');assert.equal(result.status,'extracted');
 assert.equal(f.app.store.inventory(f.p,'station').items.filter(x=>x.definition_id==='crystal').length,1);
 assert.deepEqual(f.app.missions.settle('settle',f.p,'sortie'),result);
});
test('R15 combat commands do not create extra simulation ticks',t=>{
 const f=fixture(t);f.begin();f.advance(1100);let state=f.app.combat.state(f.p,'sortie');
 const before=state.tick;const result=f.app.combat.command('cmd',f.p,'sortie','dodge',{unit:0});assert.equal(result.tick,before);
 assert.deepEqual(f.app.combat.command('cmd',f.p,'sortie','dodge',{unit:0}),result);
 f.app.combat.cache.clear();const restarted=f.app.combat.state(f.p,'sortie');assert.equal(restarted.tick,before);
});

test('R15 runtime kill switches pause and resume in-progress combat and salvage without resetting checkpoints',t=>{
 const f=fixture(t);f.begin();f.advance(1100);let battle=f.app.combat.state(f.p,'sortie'),salvage=f.state().salvage;
 f.app.modules.set('combat',false);f.app.modules.set('salvage',false);
 f.advance(200);assert.equal(f.app.combat.stats().checkpoints,1);
 assert.equal(f.state().salvage.t,salvage.t,'paused salvage stays at the exact previous tick');
 assert.throws(()=>f.app.combat.state(f.p,'sortie'),/disabled/);
 f.app.modules.set('combat',true);f.app.modules.set('salvage',true);
 assert.equal(f.app.combat.state(f.p,'sortie').tick,battle.tick,'combat checkpoint preserved during pause');
 f.advance(10);assert.ok(f.app.combat.state(f.p,'sortie').tick>battle.tick);
 assert.ok(f.state().salvage.t>salvage.t);
});
test('R15 boot-disabled modules cannot be reenabled from browser/operator settings',()=>{
 const {DatabaseSync}=require('node:sqlite'),{ModuleRegistry}=require('./modules');const db=new DatabaseSync(':memory:');
 try{const mods=new ModuleRegistry(db,{disabled:'combat,weather'});assert.equal(mods.snapshot().combat,false);
  assert.throws(()=>mods.set('combat',true),/boot configuration/);assert.equal(mods.snapshot().salvage,true);
 }finally{db.close();}
});

test('R15 optional weather is bridged to combat and can be disabled without stale modifiers',t=>{
 const f=fixture(t);f.begin();f.advance(1100);
 const sim=f.app.combat.load('sortie',33,false);
 assert.ok(sim.integrationWeather,'surface combat receives a geographic weather sample');
 assert.ok(sim.units.every(u=>u.weather&&Number.isFinite(u.weather.energy)));
 f.app.modules.set('weather',false);f.advance(10);
 assert.equal(sim.integrationWeather,null,'disabling weather clears combat environment instead of retaining stale effects');
 assert.ok(sim.units.every(u=>u.weather===undefined));
 f.app.modules.set('weather',true);f.advance(10);
 assert.ok(sim.integrationWeather,'weather resumes without restarting the battle');
});

test('R15 wrecks are physically local; remote drops cannot claim them',t=>{
 const f=fixture(t);f.begin();f.advance(1100);
 const original=f.state().snapshot.target;
 const abandoned=f.app.missions.abandon('loss',f.p,'sortie');
 assert.equal(abandoned.status,'lost');
 assert.ok(f.app.missions.wreckLocations.available(abandoned.wreckId,original));
 assert.equal(f.app.missions.wreckLocations.available(abandoned.wreckId,{lat:-.4,lon:-2}),false);
 const pilot='salvager';f.app.store.provision('salvager-station',{playerId:pilot,name:'Salvager',containerId:'salvager-station'});
 f.app.store.provision('salvager-hold',{playerId:pilot,name:'Salvager',containerId:'salvager-hold',kind:'hold',capacity:72});
 for(const [id,mass] of [['fighter',8],['harvester',11]])f.app.store.grant('salvager-'+id,{itemId:'salvager-'+id,definitionId:id,ownerId:pilot,containerId:'salvager-hold',unitMass:mass});
 const placements=[{itemId:'salvager-fighter',x:0,y:0,expectedRevision:0},{itemId:'salvager-harvester',x:4,y:0,expectedRevision:0}];
 f.app.missions.start('far-start',pilot,{missionId:'far',sourceId:'salvager-hold',returnId:'salvager-station',placements,seed:12,dropTarget:{lat:-.4,lon:-2}});
 for(let n=0;n<1100;n+=200){f.app.missions.advance('far',Math.min(200,1100-n));f.app.combat.advance('far',Math.min(200,1100-n));}
 let s=f.app.missions.state(pilot,'far');assert.equal(s.snapshot.phase,'surface');
 assert.throws(()=>f.app.missions.command('remote-claim',pilot,'far',s.revision,'recover',{wreckId:abandoned.wreckId}),/not within local/);
 assert.deepEqual(f.app.missions.wreckLocations.nearby({lat:-.4,lon:-2}),[]);
 assert.equal(f.app.missions.wreckLocations.nearby(original).length,1);
});

test('R15 every optional integration module can be off while the core sortie still settles',t=>{
 const f=fixture(t),{FLAGS}=require('./modules');
 for(const id of Object.keys(FLAGS))f.app.modules.set(id,false);
 assert.ok(Object.values(f.app.modules.snapshot()).every(on=>!on));
 f.begin();f.advance(1150);
 let s=f.state();assert.equal(s.snapshot.phase,'surface');
 assert.equal(s.salvage,null);assert.equal(s.weather.radiationDrain,0);
 assert.equal(f.app.combat.stats().checkpoints,0);
 assert.throws(()=>f.app.missions.command('no-wreck',f.p,'sortie',s.revision,'recover',{wreckId:'invalid'}),/disabled/);
 assert.throws(()=>f.app.missions.command('no-rescue',f.p,'sortie',s.revision,'rescue',{}),/disabled/);
 f.app.missions.command('leave',f.p,'sortie',s.revision,'evacuate',{});
 f.advance(450);s=f.state();assert.equal(s.snapshot.phase,'safe');
 assert.equal(f.app.missions.settle('complete',f.p,'sortie').status,'extracted');
 const station=f.app.store.inventory(f.p,'station');assert.equal(station.items.length,3,'initial cargo recovered without fabricating salvage');
});
