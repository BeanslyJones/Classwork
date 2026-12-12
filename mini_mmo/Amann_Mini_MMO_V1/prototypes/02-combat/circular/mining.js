'use strict';
// The combat side proves beam contact. Only the cargo service grants minerals.
const P=require('./protocol'),D=require('./deployment');
const sortie=require('./sortie');
const {TUNABLES,CLASSES}=require('../sim');
const {shipOf}=require('../ship-store'); // build 73: ships are looked up by id in the ship store, not by array position
const RULES=Object.freeze({version:1,range:220,halfAngle:0.65,rate:16,holdCapacity:60,crystalStock:100});
const holdId=(round,id)=>`${round}:hold:${id}`;
const crystalId=(round,id)=>`${round}:crystal:${id}`;
function validate(settings){P.assert(settings.mining?.version===1&&settings.deployment,'INVALID_MINING');P.exact(settings.mining,['version']);}
function layout(settings,roundId){
  const out=[],radius=settings.overrides?.spawnDist??TUNABLES.spawnDist.value;
  for(const [pilot]of settings.dropSeats.entries()){
    const a=2*Math.PI*pilot/settings.dropSeats.length;
    for(let j=0;j<3;j++){const angle=a+(j-1)*.2,distance=120+j*60;
      out.push({id:crystalId(roundId,`natural:${pilot}:${j}`),x:radius*Math.cos(a)+distance*Math.cos(angle),y:radius*Math.sin(a)+distance*Math.sin(angle)});
    }
  }
  return out;
}
function fixture(settings,roundId){
  validate(settings);const ships=D.manifest(settings,roundId),assets=[],grants=[];
  for(const seat of settings.dropSeats){
    const members=ships.filter(s=>s.owner===seat),holdIds=members.map(s=>holdId(roundId,s.id)).sort();
    const grantId=P.hid('grant',['circular-test-v1',roundId,holdIds]);
    grants.push({v:1,grantId,economyId:'circular-test-v1',roundId,policy:'default-extractor-v1',holdIds,version:1});
    for(const kind of ['station','wallet'])assets.push({assetId:`${roundId}:${kind}:${seat}`,kind,actorId:`pilot:${seat}`,locationId:'orbit',capacity:kind==='station'?1000:1e9,quantity:0,status:'ORBIT',revision:0,metadata:{}});
    for(const s of members)assets.push({assetId:holdId(roundId,s.id),kind:'hold',actorId:`pilot:${seat}`,locationId:'surface',capacity:s.role==='rook'?RULES.holdCapacity:240,quantity:0,status:s.role==='rook'?'ABOARD':'SURFACE',revision:0,metadata:{unencumbered:true,shipUid:s.uid,grantId,roundId,...(s.parentId===null?{}:{carrierUid:members.find(m=>m.id===s.parentId).uid})}});
  }
  for(const c of layout(settings,roundId))assets.push({assetId:c.id,kind:'crystal',actorId:null,locationId:'surface',capacity:1e9,quantity:RULES.crystalStock,status:'LIVE',revision:0,metadata:{spawnId:c.id}});
  return {v:1,fixtureId:'cd-fixture-v1',economyId:'circular-test-v1',assets,lots:[],grants};
}
function initialize(sim,settings,roundId){
  validate(settings);sortie.initialize(sim,settings);
  sim.mining={version:1,roundId,sites:layout(settings,roundId),pilots:{},contacts:[],beams:[],serviceAcks:[],cargo:null};
  for(const s of sim.deployment.ships)if(s.role==='rook')sim.mining.pilots[s.id]={enabled:true,remainder:0,target:null};
}
function accept(sim,snapshot){
  P.assert(snapshot&&snapshot.roundId===sim.mining.roundId&&Array.isArray(snapshot.assets),'INVALID_CARGO_SNAPSHOT');
  sim.mining.cargo=structuredClone(snapshot);
}
function command(sim,c){
  if(c.type!=='mineToggle'||!sim.mining)return false;
  const u=shipOf(sim,c.unit),miner=sim.mining.pilots[c.unit];
  if(u&&miner&&u.owner===c.ctl&&sim.shardOwns(u.id)&&u.state==='alive'&&typeof c.enabled==='boolean'){
    miner.enabled=c.enabled;miner.remainder=0;miner.target=null;
  }
  return true;
}
function sites(state,assets,units){
  const positions=new Map(state.sites.map(c=>[c.id,c]));
  for(const u of units)if(u.state==='crystallized')positions.set(crystalId(state.roundId,`wreck:${u.id}`),{id:crystalId(state.roundId,`wreck:${u.id}`),x:u.x,y:u.y});
  return assets.filter(a=>a.kind==='crystal'&&a.quantity>0).flatMap(a=>{const c=positions.get(a.assetId);return c?[{...c,quantity:a.quantity,revision:a.revision}]:[];});
}
function step(sim){
  const m=sim.mining;if(!m)return;m.contacts=[];m.beams=[];m.serviceAcks=[];
  const assets=new Map(m.cargo.assets.map(a=>[a.assetId,a])),crystals=sites(m,m.cargo.assets,sim.units);
  applyServices(sim,assets);
  for(const [id,miner]of Object.entries(m.pilots)){
    const u=shipOf(sim,Number(id));if(!sim.shardOwns(u.id))continue;
    const hold=assets.get(holdId(m.roundId,u.id));P.assert(hold,'MISSING_HOLD');
    if(u.state!=='alive'){if(u.state!=='aboard')miner.enabled=false;miner.remainder=0;miner.target=null;continue;}
    if(!miner.enabled||hold.status==='ORBIT')continue;
    if(hold.quantity>=hold.capacity||hold.status==='LOST'){miner.enabled=false;miner.remainder=0;miner.target=null;continue;}
    let best=null;
    for(const c of crystals){
      const dx=c.x-u.x,dy=c.y-u.y,d=Math.hypot(dx,dy),angle=Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-u.heading),Math.cos(Math.atan2(dy,dx)-u.heading)));
      if(d>RULES.range||angle>RULES.halfAngle)continue;
      if(!best||d<best.distance||d===best.distance&&c.id<best.id)best={...c,distance:d,angle};
    }
    if(!best){miner.remainder=0;miner.target=null;continue;}
    if(miner.target!==best.id)miner.remainder=0;miner.target=best.id;
    const strength=1-.75*best.angle/RULES.halfAngle;
    const progress=miner.remainder+RULES.rate*strength*sim.dt,requested=Math.floor(progress+1e-9);
    miner.remainder=Math.max(0,progress-requested);
    m.beams.push({unit:u.id,crystalId:best.id,x:best.x,y:best.y,strength});
    if(requested)m.contacts.push({unit:u.id,crystalId:best.id,requested});
  }
}
// Orbital garage, worker side. A service is paid and marked on the ship's hold by the cargo store (effect 'service').
// The owning worker applies it here from the committed marker and reports an acknowledgement; the cargo store then clears the
// marker (effect 'serviceAck'). Applying sets a ship to full, so repeating it before the marker clears changes nothing:
// no marker means no service (never repaired unpaid), and a marker is never lost (never paid unrepaired).
function applyServices(sim,assets){
  for(const s of sim.deployment.ships){
    if(!sim.shardOwns(s.id))continue;
    const hold=assets.get(holdId(sim.mining.roundId,s.id)),owed=hold?.metadata?.serviceOwed,u=shipOf(sim,s.id);
    if(!owed||!['extracted','aboard','alive'].includes(u.state))continue;
    const cls=CLASSES[u.cls],dt=sim.dt,st=sim.sortie.carriers[s.role==='dropship'?s.id:s.parentId],G=sortie.RULES.garage;
    // It takes time, at a speed set by the carrier's bays (chargeRate, repairRate). Progress lives in the ship itself (energy, weak points),
    // so a restore from a checkpoint just carries on; repeating a step never overshoots because it only moves toward full.
    const rate=(st?.chargeRate??1)*sortie.RULES.service.orbit.rate*dt,repairStep=(sim.T.weakHp/G.repairSeconds)*(st?.repairRate??1)*dt;
    let done=true;
    if(owed.kind==='recharge'||owed.kind==='both'){
      u.energy=Math.min(cls.energyMax,u.energy+rate);if(u.energy<cls.energyMax-1e-9)done=false;
      if(cls.battery){const max=cls.battery.max*sim.T.batteryScale;u.battery=Math.min(max,u.battery+rate);if(u.battery<max-1e-9)done=false;}
    }
    if(owed.kind==='repair'||owed.kind==='both')for(const w of u.weak){
      if(w.hp<sim.T.weakHp-1e-9){w.hp=Math.min(sim.T.weakHp,w.hp+repairStep);done=false;}
      if(w.hp>=sim.T.weakHp-1e-9)w.out=false;
    }
    if(done)sim.mining.serviceAcks.push({unit:s.id,serviceId:owed.serviceId});
  }
}
function view(sim){
  if(!sim.mining)return null;const m=sim.mining;
  return {orders:sim.sortie?.orders||[],contacts:m.contacts,beams:m.beams,serviceAcks:m.serviceAcks||[],ships:Object.entries(m.pilots).filter(([id])=>sim.shardOwns(Number(id))).map(([id,s])=>({unit:Number(id),enabled:s.enabled}))};
}
function effects(frames,key,economy){
  const assets=new Map(economy.assets.map(a=>[a.assetId,a])),out=[];
  for(const f of frames){
    for(const ship of f.deployment.ships){
      const h=assets.get(holdId(key.roundId,ship.id));P.assert(h,'MISSING_HOLD');
      const base={workerId:`worker-${f.shard}`,order:{commandSeq:0,shipUid:ship.uid,ordinal:0},holdId:h.assetId,holdRevision:h.revision};
      if(h.status==='ORBIT'&&['alive','aboard','crystallizing','crystallized'].includes(ship.state))out.push({...base,kind:'redeploy',grantId:h.metadata.grantId,targetStatus:ship.state==='aboard'?'ABOARD':'SURFACE'});
      if(ship.state==='crystallized'&&h.status!=='LOST')out.push({...base,kind:'loss',crystalId:crystalId(key.roundId,`wreck:${ship.id}`),locationId:'surface',materialValue:ship.role==='rook'?100:400,lossId:`${ship.uid}:loss`});
      else if(h.status==='SURFACE'&&ship.state==='aboard')out.push({...base,kind:'dock',grantId:h.metadata.grantId});
      else if(h.status==='ABOARD'&&(ship.state==='alive'||ship.state==='crystallizing'&&f.head?.events.some(e=>e.type==='dropReleased'&&e.unit===ship.id)))out.push({...base,kind:'deploy',grantId:h.metadata.grantId});
    }
    for(const carrier of f.deployment.ships.filter(s=>s.role==='dropship'&&s.sortie?.phase==='orbit')){
      const holds=f.deployment.ships.filter(s=>s.state==='extracted'&&(s.id===carrier.id||s.parentId===carrier.id)).map(s=>assets.get(holdId(key.roundId,s.id))).filter(h=>h.status!=='ORBIT');
      if(holds.length)out.push({kind:'extract',workerId:`worker-${f.shard}`,order:{commandSeq:0,shipUid:carrier.uid,ordinal:0},extractionId:`${carrier.uid}:arrival:${carrier.sortie.sortieNo||0}`,carrierActorId:`pilot:${carrier.owner}`,grantId:holds[0].metadata.grantId,manifest:holds.map(h=>({holdId:h.assetId,revision:h.revision}))});
    }
    const processed=new Set();
    for(const order of f.mining.orders||[]){
      const ship=f.deployment.ships.find(s=>s.id===order.unit&&s.state==='extracted'&&`pilot:${s.owner}`===order.actorId);if(!ship)continue;
      if(['listPart','unlistPart','buyPart','installPart','uninstallPart'].includes(order.type)){
        out.push({kind:order.type==='installPart'&&Number.isInteger(order.x)?'placePart':order.type==='listPart'&&Number.isSafeInteger(order.price)?'listPartPriced':order.type,...(order.type==='listPart'&&Number.isSafeInteger(order.price)?{price:order.price}:{}),serial:order.serial,...(order.type==='installPart'&&Number.isInteger(order.x)?{x:order.x,y:order.y,rotation:order.rotation}:{}),actorId:order.actorId,holdId:holdId(key.roundId,ship.id),workerId:`worker-${f.shard}`,order:{commandSeq:0,shipUid:ship.uid,ordinal:0}});
        continue;
      }
      if(order.type==='garageService'){
        const hold=assets.get(holdId(key.roundId,ship.id)),wallet=assets.get(`${key.roundId}:wallet:${ship.owner}`);
        if(hold?.status!=='ORBIT'||hold.metadata.serviceOwed||!wallet||processed.has('svc:'+hold.assetId))continue;processed.add('svc:'+hold.assetId);
        P.assert(Number.isSafeInteger(order.price)&&order.price>0&&['recharge','repair','both'].includes(order.kind),'INVALID_GARAGE_ORDER');
        out.push({kind:'service',workerId:`worker-${f.shard}`,order:{commandSeq:0,shipUid:ship.uid,ordinal:0},actorId:order.actorId,holdId:hold.assetId,holdRevision:hold.revision,walletId:wallet.assetId,walletRevision:wallet.revision,serviceId:P.hid('svc',[key.roundId,ship.uid,key.tick,key.attemptSeq]),serviceKind:order.kind,price:order.price});
        continue;
      }
      const station=assets.get(`${key.roundId}:station:${ship.owner}`),wallet=assets.get(`${key.roundId}:wallet:${ship.owner}`);
      const source=order.type==='orbitSellStation'?station:assets.get(holdId(key.roundId,ship.id));
      if(source?.status!=='ORBIT'||processed.has(source.assetId))continue;processed.add(source.assetId);
      for(const lot of economy.lots||[]){
        if(lot.assetId!==source.assetId||lot.beneficiaryId!==order.actorId)continue;
        const base={workerId:`worker-${f.shard}`,order:{commandSeq:0,shipUid:ship.uid,ordinal:0},actorId:order.actorId,lotId:lot.lotId,requested:lot.quantity};
        if(order.type==='orbitUnload')out.push({...base,kind:'unload',holdId:source.assetId,holdRevision:source.revision,stationId:station.assetId,stationRevision:station.revision});
        else out.push({...base,kind:'sell',assetId:source.assetId,assetRevision:source.revision,walletId:wallet.assetId,walletRevision:wallet.revision});
      }
    }
    for(const ack of f.mining.serviceAcks||[]){
      const ship=f.deployment.ships.find(s=>s.id===ack.unit),hold=ship&&assets.get(holdId(key.roundId,ship.id));
      if(hold?.metadata?.serviceOwed?.serviceId===ack.serviceId)out.push({kind:'serviceAck',workerId:`worker-${f.shard}`,order:{commandSeq:0,shipUid:ship.uid,ordinal:0},holdId:hold.assetId,holdRevision:hold.revision,serviceId:ack.serviceId});
    }
    for(const c of f.mining.contacts){
      const h=assets.get(holdId(key.roundId,c.unit)),crystal=assets.get(c.crystalId),ship=f.deployment.ships.find(s=>s.id===c.unit);
      P.assert(ship?.role==='rook'&&ship.state==='alive'&&h&&crystal,'INVALID_MINING_CONTACT');
      out.push({kind:'mine',workerId:`worker-${f.shard}`,order:{commandSeq:0,shipUid:ship.uid,ordinal:0},crystalId:c.crystalId,holdId:h.assetId,grantId:h.metadata.grantId,requested:c.requested,crystalRevision:crystal.revision,holdRevision:h.revision});
    }
  }
  const priority={redeploy:-1,loss:0,deploy:1,dock:1,extract:2,mine:3,unload:4,sell:5,listPart:6,unlistPart:6,buyPart:7,installPart:8,placePart:8,listPartPriced:6,uninstallPart:8,serviceAck:1,service:9};out.sort((a,b)=>priority[a.kind]-priority[b.kind]||(a.order.shipUid<b.order.shipUid?-1:a.order.shipUid>b.order.shipUid?1:0));
  const ordinals={};for(const e of out){e.order.ordinal=ordinals[e.workerId]||0;ordinals[e.workerId]=e.order.ordinal+1;e.effectId=P.hid('fx',[key.roundId,key.tick,key.attemptSeq,e.workerId,e.order.ordinal]);}
  return out;
}
function committed(economy,prepared){
  if(!prepared)return economy;
  const assets=new Map(economy.assets.map(a=>[a.assetId,a]));for(const a of prepared.changedAssets)assets.set(a.assetId,a);
  const lots=new Map((economy.lots||[]).map(l=>[l.lotId,l]));for(const id of prepared.deletedLots)lots.delete(id);for(const l of prepared.changedLots)lots.set(l.lotId,l);
  return {...economy,assets:[...assets.values()],lots:[...lots.values()]};
}
function presentation(settings,roundId,economy,frames){
  const assets=new Map(economy.assets.map(a=>[a.assetId,a])),units=frames.flatMap(f=>f.owners);
  return {version:1,components:economy.assets.flatMap(a=>(a.metadata.components||[]).map(p=>({...p,container:a.assetId,owner:a.actorId}))),orbit:settings.dropSeats.map(seat=>({seat,storage:assets.get(`${roundId}:station:${seat}`)?.quantity||0,capacity:assets.get(`${roundId}:station:${seat}`)?.capacity||0,credits:assets.get(`${roundId}:wallet:${seat}`)?.quantity||0,holds:frames.flatMap(f=>f.deployment.ships).filter(s=>s.owner===seat).map(s=>{const h=assets.get(holdId(roundId,s.id));return {unit:s.id,status:h.status,quantity:h.quantity,capacity:h.capacity};})})),crystals:sites({sites:layout(settings,roundId),roundId},economy.assets,units),beams:frames.flatMap(f=>f.mining.beams).filter(b=>assets.get(b.crystalId)?.quantity>0),ships:frames.flatMap(f=>f.mining.ships).map(s=>{const h=assets.get(holdId(roundId,s.unit));return {...s,enabled:s.enabled&&h.quantity<h.capacity,quantity:h.quantity,capacity:h.capacity};})};
}
module.exports={RULES,holdId,crystalId,validate,layout,fixture,initialize,accept,command,step,view,effects,committed,presentation};
