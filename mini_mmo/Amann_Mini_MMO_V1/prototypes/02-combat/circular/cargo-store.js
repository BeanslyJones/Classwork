'use strict';
const C=require('../../shared/constants');
// Isolated harness storage. InventoryStore.operation is the only mutation transaction owner.
const {InventoryStore}=require('../../shared/inventory/store');
const {canonical,hash,hid,id,integer,exact,assert,ProtocolError,ok,fail,validateTxn,validateDecision}=require('./protocol');
const {validateGrant}=require('./contracts');
const clone=v=>JSON.parse(JSON.stringify(v));
const components=require('./components');
let lootCatalogue;function catalogueRoll(economy,serial){try{const F=require('../../shared/components');lootCatalogue=lootCatalogue||F.loadCatalogue();return lootCatalogue.rollLoot('surface-find',require('node:crypto').createHash('sha256').update(economy+':part:'+serial).digest('hex'));}catch{return null;}}
function openCargoStore(path,{economyId='circular-test-v1',planetId='planet-1',partitionId=C.CARGO_PARTITION}={}) {
  [economyId,planetId,partitionId].forEach(id);
  assert(economyId==='circular-test-v1');
  const inventory=new InventoryStore(path),db=inventory.db;
  db.exec(`CREATE TABLE IF NOT EXISTS cd_meta(key TEXT PRIMARY KEY,value TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS cd_assets(asset_id TEXT PRIMARY KEY,record_json TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS cd_lots(lot_id TEXT PRIMARY KEY,asset_id TEXT NOT NULL REFERENCES cd_assets(asset_id),record_json TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS cd_grants(grant_id TEXT PRIMARY KEY,record_json TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS cd_grant_members(economy_id TEXT,round_id TEXT,hold_id TEXT,grant_id TEXT NOT NULL REFERENCES cd_grants(grant_id),PRIMARY KEY(economy_id,round_id,hold_id)) STRICT;
    CREATE TABLE IF NOT EXISTS cd_transactions(tx_id TEXT PRIMARY KEY,economic_seq INTEGER NOT NULL UNIQUE,semantic_hash TEXT,txn_json TEXT,prepared_json TEXT,decision_json TEXT,receipt_json TEXT,status TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS cd_reservations(tx_id TEXT NOT NULL REFERENCES cd_transactions(tx_id),asset_id TEXT NOT NULL,expected_revision INTEGER NOT NULL,debit INTEGER NOT NULL,capacity_claim INTEGER NOT NULL,PRIMARY KEY(tx_id,asset_id)) STRICT;
    CREATE TABLE IF NOT EXISTS cd_component_history(
      serial INTEGER NOT NULL, event_seq INTEGER NOT NULL, committed_ms INTEGER NOT NULL,
      tick INTEGER NOT NULL, record_json TEXT NOT NULL, PRIMARY KEY(serial,event_seq)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS cd_events(event_seq INTEGER PRIMARY KEY,record_json TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS cd_consumer_deliveries(consumer_id TEXT PRIMARY KEY,highest_returned_seq INTEGER NOT NULL,acknowledged_seq INTEGER NOT NULL) STRICT;`);
  const recordPart=db.prepare('INSERT INTO cd_component_history VALUES(?,?,?,?,?)');
  function provenance(q,ctx){
    role(ctx,['gateway']);exact(q,['actorId','serial','after']);id(q.actorId);integer(q.serial,1);integer(q.after,-1);
    const asset=all('cd_assets').find(a=>components.parts(a).some(p=>p.serial===q.serial));
    const part=components.parts(asset).find(p=>p.serial===q.serial);
    assert(part&&(asset.actorId===q.actorId||part.state==='market'),'UNAUTHORIZED');
    const rows=db.prepare('SELECT * FROM cd_component_history WHERE serial=? AND event_seq>? ORDER BY event_seq LIMIT 100').all(q.serial,q.after);
    return ok('OK',rows.map(r=>({...JSON.parse(r.record_json),sequence:r.event_seq,time:r.committed_ms,tick:r.tick})),revision());
  }
  const getMeta=k=>{const row=db.prepare('SELECT value FROM cd_meta WHERE key=?').get(k);return row?JSON.parse(row.value):null;};
  const setMeta=(k,v)=>db.prepare('INSERT INTO cd_meta VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k,JSON.stringify(v));
  // Identity is a property of the file, not the caller's partition argument.
  // Never initialize over a populated file: a mistyped partition must not reset fences.
  const expectedIdentity={economyId,planetId,partitionId};
  try {
    const existingIdentity=getMeta('identity');
    if(existingIdentity!==null){
      assert(canonical(existingIdentity)===canonical(expectedIdentity),'IDENTITY_MISMATCH');
      assert(getMeta('schema')===1,'INVALID_SCHEMA');
      integer(getMeta('revision'));integer(getMeta('last_final_seq'));
      const authority=getMeta('authority');
      assert(authority&&typeof authority==='object','INVALID_STATE');integer(authority.epoch);
    } else {
      for(const table of ['cd_meta','cd_assets','cd_lots','cd_grants','cd_transactions','cd_events'])
        assert(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n===0,'INVALID_STATE');
      inventory.operation(hid('boot',['schema']),'circular.schema',expectedIdentity,()=>{
        setMeta('schema',1);setMeta('identity',expectedIdentity);setMeta('revision',0);
        setMeta('last_final_seq',0);setMeta('authority',{senderId:null,epoch:0});
        return ok('READY',null);
      });
    }
  } catch(error){inventory.close();throw error;}
  const revision=()=>getMeta('revision');
  function role(ctx,allowed){assert(ctx&&allowed.includes(ctx.role)&&typeof ctx.senderId==='string','UNAUTHORIZED');id(ctx.senderId);}
  function authorize(ctx){role(ctx,['conductor']);const a=getMeta('authority');assert(ctx.senderId===a.senderId&&ctx.authorityEpoch===a.epoch,'STALE_EPOCH');}
  const boundary=fn=>(...args)=>{try{return fn(...args);}catch(e){if(e instanceof ProtocolError)return fail(e.code);if(e.message==='Operation ID reused with different request')return fail('ID_REUSE');throw e;}};
  function op(opId,kind,payload,auth,fn){auth();return inventory.operation(opId,kind,payload,()=>{auth();try{return fn();}catch(e){if(e instanceof ProtocolError)return fail(e.code,null,opId);throw e;}});}
  const all=(table)=>db.prepare(`SELECT record_json FROM ${table}`).all().map(r=>JSON.parse(r.record_json));
  const row=tx=>db.prepare('SELECT * FROM cd_transactions WHERE tx_id=?').get(tx);
  function sequence(seq,txId){const last=getMeta('last_final_seq');assert(seq<=last+1,'SEQ_GAP');const occupied=db.prepare('SELECT tx_id FROM cd_transactions WHERE economic_seq=?').get(seq);assert(!occupied||occupied.tx_id===txId,'SEQ_REUSE');if(seq<=last)assert(occupied,'SEQ_REUSE');}
  function validateFixture(f){
    exact(f,['v','fixtureId','economyId','assets','lots','grants']);assert(f.v===1&&f.fixtureId==='cd-fixture-v1'&&f.economyId===economyId);
    for(const list of [f.assets,f.lots,f.grants])assert(Array.isArray(list)&&list.length<=128);
    const assets=new Map(),grants=new Map(),membership=new Set(),lotIds=new Set();
    for(const g of f.grants){validateGrant(g);assert(g.economyId===economyId&&!grants.has(g.grantId),'INVALID_GRANT');grants.set(g.grantId,g);for(const h of g.holdIds){const k=canonical([g.roundId,h]);assert(!membership.has(k),'INVALID_GRANT');membership.add(k);}}
    for(const a of f.assets){exact(a,['assetId','kind','actorId','locationId','capacity','quantity','status','revision','metadata']);id(a.assetId);assert(!assets.has(a.assetId));assert(['hold','station','wallet','crystal'].includes(a.kind));if(a.actorId!==null)id(a.actorId);if(a.locationId!==null)id(a.locationId);integer(a.capacity,1);integer(a.quantity);assert(a.quantity<=a.capacity&&a.revision===0);assert(a.metadata&&typeof a.metadata==='object'&&!Array.isArray(a.metadata)&&Buffer.byteLength(canonical(a.metadata))<=4096);assert(!/token|password|secret|credential/i.test(canonical(a.metadata)));
      if(a.kind==='hold'){assert(['SURFACE','ABOARD','ASCENDING','ORBIT','LOST'].includes(a.status));assert(a.actorId!==null);exact(a.metadata,['unencumbered','shipUid','grantId','roundId',...(a.metadata.carrierUid?['carrierUid']:[])]);assert(a.metadata.unencumbered===true,'INVALID_GRANT');id(a.metadata.shipUid);const g=grants.get(a.metadata.grantId);assert(g&&g.roundId===a.metadata.roundId&&g.holdIds.includes(a.assetId),'INVALID_GRANT');if(a.status==='LOST')assert(a.quantity===0);}
      else if(a.kind==='crystal'){exact(a.metadata,['spawnId']);id(a.metadata.spawnId);assert(a.status===(a.quantity?'LIVE':'DEPLETED'));}
      else {exact(a.metadata,[]);assert(a.status==='ORBIT'&&a.actorId!==null);}
      assets.set(a.assetId,a);
    }
    for(const g of f.grants)for(const h of g.holdIds){const a=assets.get(h);assert(a?.kind==='hold'&&a.metadata.grantId===g.grantId&&a.metadata.roundId===g.roundId,'INVALID_GRANT');}
    const sums=new Map();for(const l of f.lots){exact(l,['lotId','assetId','beneficiaryId','grantId','itemType','quantity','revision']);[l.lotId,l.assetId,l.beneficiaryId,l.grantId].forEach(id);assert(!lotIds.has(l.lotId));lotIds.add(l.lotId);integer(l.quantity,1);assert(l.itemType==='mineral'&&l.revision===0);const a=assets.get(l.assetId);assert(a&&['hold','station'].includes(a.kind)&&grants.has(l.grantId));if(a.kind==='hold')assert(a.metadata.grantId===l.grantId,'INVALID_GRANT');sums.set(l.assetId,(sums.get(l.assetId)||0)+l.quantity);}
    for(const a of assets.values())if(['hold','station'].includes(a.kind))assert(a.quantity===(sums.get(a.assetId)||0));
  }
  function bootstrap(f,ctx){role(ctx,['supervisor']);validateFixture(f);const oid=hid('boot',[economyId,f.fixtureId]);return op(oid,'circular.bootstrap',f,()=>role(ctx,['supervisor']),()=>{assert(all('cd_assets').length===0,'INVALID_STATE');let serial=0;
    for(const original of f.assets){
      const a=clone(original);
      if(a.kind==='crystal' && a.quantity>0){
        const createdAtMs=Date.now();
        const roll=catalogueRoll(economyId,serial+1);
        a.metadata.components=[{serial:++serial,state:'crystal',origin:a.assetId,createdAtMs,...(roll||{})}];
        recordPart.run(serial,0,createdAtMs,0,canonical({serial,state:'crystal',from:null,to:a.assetId,owner:null}));
      }
      db.prepare('INSERT INTO cd_assets VALUES(?,?)').run(a.assetId,canonical(a));
    }for(const g of f.grants){db.prepare('INSERT INTO cd_grants VALUES(?,?)').run(g.grantId,canonical(g));for(const h of g.holdIds)db.prepare('INSERT INTO cd_grant_members VALUES(?,?,?,?)').run(economyId,g.roundId,h,g.grantId);}for(const l of f.lots)db.prepare('INSERT INTO cd_lots VALUES(?,?,?)').run(l.lotId,l.assetId,canonical(l));return ok('BOOTSTRAPPED',{fixtureId:f.fixtureId},revision(),oid);});}
  function activate(a,ctx){role(ctx,['supervisor']);exact(a,['v','partitionId','senderId','previousEpoch','newEpoch']);assert(a.v===1&&a.partitionId===partitionId);id(a.senderId);integer(a.previousEpoch);integer(a.newEpoch,1);const oid=hid('dec',['activate',partitionId,a.newEpoch]);return op(oid,'circular.activate',a,()=>role(ctx,['supervisor']),()=>{assert(a.newEpoch===a.previousEpoch+1&&getMeta('authority').epoch===a.previousEpoch,'STALE_EPOCH');setMeta('authority',{senderId:a.senderId,epoch:a.newEpoch});return ok('ACTIVATED',a,revision(),oid);});}
  function staged(txn){
    const initialAssets=new Map(all('cd_assets').map(a=>[a.assetId,a])),initialLots=new Map(all('cd_lots').map(l=>[l.lotId,l]));
    const assets=new Map([...initialAssets].map(([k,v])=>[k,clone(v)])),lots=new Map([...initialLots].map(([k,v])=>[k,clone(v)]));
    const results=[],refs=[];
    function asset(k,kind,rev){const a=assets.get(k);assert(a&&a.kind===kind,'INVALID_STATE');if(rev!==undefined)assert(initialAssets.get(k)?.revision===rev,'REVISION_CONFLICT');return a;}
    function grant(gid,h){const r=db.prepare('SELECT record_json FROM cd_grants WHERE grant_id=?').get(gid);assert(r,'GRANT_UNAVAILABLE');const g=JSON.parse(r.record_json);validateGrant(g);assert(g.economyId===economyId&&g.roundId===txn.roundId&&g.holdIds.includes(h.assetId)&&h.metadata.unencumbered===true&&h.metadata.grantId===gid&&h.metadata.roundId===txn.roundId,'INVALID_GRANT');return g;}
    const mineral=(lotId,assetId,actorId)=>{const l=lots.get(lotId);assert(l&&l.assetId===assetId&&l.itemType==='mineral','INVALID_STATE');assert(l.beneficiaryId===actorId,'UNAUTHORIZED');return l;};
    for(const e of txn.effects){let r={effectId:e.effectId},touched=[],actors=[];
      if(e.kind==='deploy'){const h=asset(e.holdId,'hold',e.holdRevision);grant(e.grantId,h);assert(h.status==='ABOARD','INVALID_STATE');h.status='SURFACE';Object.assign(r,{holdStatus:'SURFACE'});touched=[h.assetId];actors=[h.actorId];}
      if(e.kind==='redeploy'){const h=asset(e.holdId,'hold',e.holdRevision);grant(e.grantId,h);assert(h.status==='ORBIT'&&['SURFACE','ABOARD'].includes(e.targetStatus),'INVALID_STATE');assert(!components.parts(h).some(p=>p.state==='market'),'LISTED_COMPONENT');h.status=e.targetStatus;Object.assign(r,{holdStatus:h.status});touched=[h.assetId];actors=[h.actorId];}
      if(e.kind==='dock'){const h=asset(e.holdId,'hold',e.holdRevision);grant(e.grantId,h);assert(h.status==='SURFACE','INVALID_STATE');h.status='ABOARD';Object.assign(r,{holdStatus:'ABOARD'});touched=[h.assetId];actors=[h.actorId];}
      if(e.kind==='mine'){const c=asset(e.crystalId,'crystal',e.crystalRevision),h=asset(e.holdId,'hold',e.holdRevision);assert(['LIVE','DEPLETED'].includes(c.status)&&h.status==='SURFACE','INVALID_STATE');grant(e.grantId,h);const n=Math.min(e.requested,c.quantity,h.capacity-h.quantity);if(n){c.quantity-=n;c.status=c.quantity?'LIVE':'DEPLETED';h.quantity+=n;const lid=hid('lot',[economyId,txn.roundId,h.assetId,e.grantId,'mineral']);let l=lots.get(lid);if(l)assert(l.assetId===h.assetId&&l.beneficiaryId===h.actorId&&l.grantId===e.grantId&&l.itemType==='mineral','INVALID_GRANT');else {l={lotId:lid,assetId:h.assetId,beneficiaryId:h.actorId,grantId:e.grantId,itemType:'mineral',quantity:0,revision:0};lots.set(lid,l);}l.quantity+=n;}Object.assign(r,{granted:n,crystalQuantity:c.quantity,holdQuantity:h.quantity});touched=[c.assetId,h.assetId];actors=[h.actorId];}
      if(e.kind==='extract'){const holds=[];for(const m of e.manifest){const h=asset(m.holdId,'hold',m.revision);assert(['SURFACE','ABOARD','ASCENDING'].includes(h.status),'INVALID_STATE');grant(e.grantId,h);h.status='ORBIT';for(const l of lots.values())if(l.assetId===h.assetId){assert(l.grantId===e.grantId,'INVALID_GRANT');l.beneficiaryId=e.carrierActorId;}holds.push({holdId:h.assetId,status:'ORBIT',revision:h.revision+1});touched.push(h.assetId);actors.push(h.actorId,e.carrierActorId);}Object.assign(r,{extractionId:e.extractionId,holds});}
      if(e.kind==='loss'){const h=asset(e.holdId,'hold',e.holdRevision);assert(!['ORBIT','LOST'].includes(h.status),'INVALID_STATE');assert(!assets.has(e.crystalId),'INVALID_STATE');const n=Math.floor(e.materialValue/2)+h.quantity;assert(n<=1e9,'ARITHMETIC_LIMIT');for(const [k,l]of lots)if(l.assetId===h.assetId)lots.delete(k);h.quantity=0;h.status='LOST';assets.set(e.crystalId,{assetId:e.crystalId,kind:'crystal',actorId:null,locationId:e.locationId,capacity:1e9,quantity:n,status:n?'LIVE':'DEPLETED',revision:0,metadata:{spawnId:e.lossId}});Object.assign(r,{crystalQuantity:n,holdStatus:'LOST'});touched=[h.assetId,e.crystalId];actors=[h.actorId];}
      if(e.kind==='unload'){const h=asset(e.holdId,'hold',e.holdRevision),s=asset(e.stationId,'station',e.stationRevision);assert(h.status==='ORBIT'&&s.status==='ORBIT','INVALID_STATE');assert(s.actorId===e.actorId,'UNAUTHORIZED');const l=mineral(e.lotId,h.assetId,e.actorId),n=Math.min(e.requested,l.quantity,s.capacity-s.quantity);if(n){h.quantity-=n;s.quantity+=n;l.quantity-=n;const lid=hid('lot',[e.lotId,s.assetId]);let dest=lots.get(lid);if(dest)assert(dest.assetId===s.assetId&&dest.beneficiaryId===l.beneficiaryId&&dest.grantId===l.grantId,'INVALID_GRANT');else{dest={...l,lotId:lid,assetId:s.assetId,quantity:0,revision:0};lots.set(lid,dest);}dest.quantity+=n;if(!l.quantity)lots.delete(l.lotId);}Object.assign(r,{granted:n,holdQuantity:h.quantity,stationQuantity:s.quantity});touched=[h.assetId,s.assetId];actors=[h.actorId,e.actorId];}
      if(e.kind==='sell'){const a=assets.get(e.assetId);assert(a&&['hold','station'].includes(a.kind)&&a.status==='ORBIT','INVALID_STATE');assert(initialAssets.get(a.assetId).revision===e.assetRevision,'REVISION_CONFLICT');const w=asset(e.walletId,'wallet',e.walletRevision);assert(w.actorId===e.actorId,'UNAUTHORIZED');const l=mineral(e.lotId,a.assetId,e.actorId),n=Math.min(e.requested,l.quantity);assert(w.quantity+n<=1e9,'ARITHMETIC_LIMIT');a.quantity-=n;w.quantity+=n;l.quantity-=n;if(!l.quantity)lots.delete(l.lotId);Object.assign(r,{sold:n,creditsAdded:n,assetQuantity:a.quantity,walletBalance:w.quantity});touched=[a.assetId,w.assetId];actors=[a.actorId,e.actorId];}
      if(e.kind==='service'){
        // Pay and mark owed in one commit. Never fails the whole transaction for lack of funds or an existing marker: it simply does not apply.
        const h=asset(e.holdId,'hold',e.holdRevision),w=asset(e.walletId,'wallet',e.walletRevision);
        assert(h.status==='ORBIT','INVALID_STATE');assert(h.actorId===e.actorId&&w.actorId===e.actorId,'UNAUTHORIZED');
        const apply=!h.metadata.serviceOwed&&w.quantity>=e.price;
        if(apply){w.quantity-=e.price;h.metadata={...h.metadata,serviceOwed:{serviceId:e.serviceId,kind:e.serviceKind}};}
        Object.assign(r,{applied:apply,charged:apply?e.price:0,walletBalance:w.quantity});touched=[h.assetId,w.assetId];actors=[h.actorId];
      }
      if(e.kind==='serviceAck'){
        const h=asset(e.holdId,'hold',e.holdRevision),owed=h.metadata.serviceOwed,clear=!!owed&&owed.serviceId===e.serviceId;
        if(clear){const {serviceOwed,...rest}=h.metadata;h.metadata=rest;}
        Object.assign(r,{cleared:clear});touched=[h.assetId];actors=[h.actorId];
      }
      components.physical(e,assets,r);
      if (['listPart','listPartPriced','unlistPart','buyPart','installPart','placePart','uninstallPart'].includes(e.kind)) {
        const changed = components.trade(e,assets,r);
        touched=changed.map(a=>a.assetId);actors=changed.map(a=>a.actorId);
        r.applied=changed.length>0;
      }
      results.push(r);refs.push({assetIds:[...new Set(touched)].sort(),actorIds:[...new Set(actors.filter(Boolean))].sort()});
    }
    const changedAssets=[],changedLots=[],deletedLots=[],revisions={};
    for(const [k,a]of assets)if(canonical(a)!==canonical(initialAssets.get(k)||null)){a.revision=(initialAssets.get(k)?.revision??-1)+1;changedAssets.push(a);revisions[k]=a.revision;}
    for(const [k,l]of lots)if(canonical(l)!==canonical(initialLots.get(k)||null)){l.revision=(initialLots.get(k)?.revision??-1)+1;changedLots.push(l);revisions[k]=l.revision;}
    for(const [k,l]of initialLots)if(!lots.has(k)){deletedLots.push(k);revisions[k]=l.revision+1;}
    for(let i=0;i<results.length;i++){const ids=new Set(refs[i].assetIds);results[i].revisions=Object.fromEntries(Object.entries(revisions).filter(([k])=>ids.has(k)||ids.has(lots.get(k)?.assetId)||ids.has(initialLots.get(k)?.assetId)));}
    return {changedAssets,changedLots,deletedLots,revisions,effects:results,refs,initialAssets};
  }
  function prepare(txn,ctx){authorize(ctx);validateTxn(txn);assert(txn.economyId===economyId&&txn.planetId===planetId&&txn.partitionId===partitionId);if(txn.economicSeq>getMeta('last_final_seq')+1)return fail('SEQ_GAP',{expectedSeq:getMeta('last_final_seq')+1});sequence(txn.economicSeq,txn.txId);const old=row(txn.txId),semanticHash=hash(txn),oid=hid('pre',[txn.txId]);if(old?.status==='ABORTED'&&!old.prepared_json)return JSON.parse(old.receipt_json);if(old)assert(old.semantic_hash===semanticHash,'ID_REUSE');return op(oid,'circular.prepare',txn,()=>authorize(ctx),()=>{
      let s;try{s=staged(txn);}catch(e){if(!(e instanceof ProtocolError))throw e;db.prepare('INSERT INTO cd_transactions(tx_id,economic_seq,semantic_hash,txn_json,status) VALUES(?,?,?,?,?)').run(txn.txId,txn.economicSeq,semanticHash,canonical(txn),'REJECTED');return fail(e.code,{txId:txn.txId,economicSeq:txn.economicSeq},oid);}const result={txId:txn.txId,semanticHash,economicSeq:txn.economicSeq,effects:s.effects,changedAssets:s.changedAssets,changedLots:s.changedLots,deletedLots:s.deletedLots};result.preparedHash=hash(result);
      db.prepare('INSERT INTO cd_transactions(tx_id,economic_seq,semantic_hash,txn_json,prepared_json,status) VALUES(?,?,?,?,?,?)').run(txn.txId,txn.economicSeq,semanticHash,canonical(txn),canonical({...result,refs:s.refs,revisions:s.revisions}),'PREPARED');
      for(const a of s.changedAssets){const before=s.initialAssets.get(a.assetId);db.prepare('INSERT INTO cd_reservations VALUES(?,?,?,?,?)').run(txn.txId,a.assetId,before?.revision??0,Math.max(0,(before?.quantity||0)-a.quantity),Math.max(0,a.quantity-(before?.quantity||0)));}
      return ok('PREPARED',result,revision(),oid);
    });}
  function decide(d,ctx){authorize(ctx);validateDecision(d);if(d.economicSeq>getMeta('last_final_seq')+1)return fail('SEQ_GAP',{expectedSeq:getMeta('last_final_seq')+1});sequence(d.economicSeq,d.txId);let prior=row(d.txId);if(prior?.decision_json){const previous=JSON.parse(prior.decision_json);assert(previous.decision===d.decision,'DECISION_CONFLICT');assert(canonical(previous)===canonical(d),'ID_REUSE');return JSON.parse(prior.receipt_json);}
    const oid=hid('dec',[d.txId]);return op(oid,'circular.decide',d,()=>authorize(ctx),()=>{prior=row(d.txId);const p=prior?.prepared_json?JSON.parse(prior.prepared_json):null;
      if(prior)assert(d.semanticHash===prior.semantic_hash,'PREPARE_MISMATCH');
      if(p){assert(d.semanticHash===p.semanticHash,'PREPARE_MISMATCH');assert(d.preparedHash===p.preparedHash||d.decision==='ABORT'&&d.preparedHash===null,'PREPARE_MISMATCH');}else {assert(d.decision==='ABORT'&&d.preparedHash===null,'PREPARE_MISMATCH');}
      let rev=revision();if(d.decision==='COMMIT'){rev++;for(const a of p.changedAssets)db.prepare('INSERT INTO cd_assets VALUES(?,?) ON CONFLICT(asset_id) DO UPDATE SET record_json=excluded.record_json').run(a.assetId,canonical(a));for(const k of p.deletedLots)db.prepare('DELETE FROM cd_lots WHERE lot_id=?').run(k);for(const l of p.changedLots)db.prepare('INSERT INTO cd_lots VALUES(?,?,?) ON CONFLICT(lot_id) DO UPDATE SET asset_id=excluded.asset_id,record_json=excluded.record_json').run(l.lotId,l.assetId,canonical(l));setMeta('revision',rev);const txn=JSON.parse(prior.txn_json);let seq=db.prepare('SELECT COALESCE(MAX(event_seq),0) AS n FROM cd_events').get().n;for(let i=0;i<txn.effects.length;i++){const event={v:1,eventSeq:++seq,economyId,planetId,partitionId,txId:d.txId,economicSeq:d.economicSeq,effectId:txn.effects[i].effectId,kind:txn.effects[i].kind,originEpoch:txn.originEpoch,tick:txn.tick,attemptSeq:txn.attemptSeq,revision:rev,...p.refs[i],result:p.effects[i],committedAtMs:Date.now()};db.prepare('INSERT INTO cd_events VALUES(?,?)').run(seq,canonical(event));
        for(const move of event.result.componentMoves||[])recordPart.run(move.serial,seq,event.committedAtMs,event.tick,canonical({...move,txId:event.txId}));}}
      const status=d.decision==='COMMIT'?'COMMITTED':'ABORTED';const result={txId:d.txId,economicSeq:d.economicSeq,semanticHash:d.semanticHash,preparedHash:d.preparedHash,decision:d.decision,revision:rev,effects:d.decision==='COMMIT'?p.effects:[],revisions:d.decision==='COMMIT'?p.revisions:{}};const receipt=ok(status,result,rev,oid);
      if(prior)db.prepare('UPDATE cd_transactions SET decision_json=?,receipt_json=?,status=? WHERE tx_id=?').run(canonical(d),canonical(receipt),status,d.txId);else db.prepare('INSERT INTO cd_transactions(tx_id,economic_seq,semantic_hash,decision_json,receipt_json,status) VALUES(?,?,?,?,?,?)').run(d.txId,d.economicSeq,d.semanticHash,canonical(d),canonical(receipt),status);
      db.prepare('DELETE FROM cd_reservations WHERE tx_id=?').run(d.txId);setMeta('last_final_seq',d.economicSeq);return receipt;
    });}
  function snapshot(q,ctx){authorize(ctx);exact(q,['roundId']);id(q.roundId);const holds=all('cd_assets').filter(a=>a.kind==='hold'&&a.metadata.roundId===q.roundId);assert(holds.length>0,'ROUND_MISMATCH');const assets=all('cd_assets').filter(a=>a.kind==='crystal'||holds.some(h=>h.assetId===a.assetId||(['station','wallet'].includes(a.kind)&&h.actorId===a.actorId)));const lots=all('cd_lots').filter(l=>assets.some(a=>a.assetId===l.assetId));return ok('OK',{roundId:q.roundId,assets,lots},revision());}
  function read(q,ctx){role(ctx,['gateway','conductor']);if(ctx.role==='conductor')authorize(ctx);exact(q,['actorId','assetIds']);id(q.actorId);if(ctx.actorId!==undefined)assert(ctx.actorId===q.actorId,'UNAUTHORIZED');assert(Array.isArray(q.assetIds)&&q.assetIds.length<=128&&new Set(q.assetIds).size===q.assetIds.length);q.assetIds.forEach(id);const assets=all('cd_assets'),lots=all('cd_lots'),out=[];for(const k of q.assetIds){const a=assets.find(a=>a.assetId===k);assert(a,'NOT_FOUND');const ownLots=lots.filter(l=>l.assetId===k&&l.beneficiaryId===q.actorId);assert(a.actorId===q.actorId||ownLots.length,'UNAUTHORIZED');if(a.actorId===q.actorId)out.push(a);else out.push({assetId:a.assetId,kind:a.kind,status:a.status,revision:a.revision});}return ok('OK',{assets:out,lots:lots.filter(l=>q.assetIds.includes(l.assetId)&&l.beneficiaryId===q.actorId)},revision());}
  function resolveDefaultGrant(q,ctx){role(ctx,['cargo']);exact(q,['economyId','roundId','holdIds']);assert(q.economyId===economyId);id(q.roundId);assert(Array.isArray(q.holdIds)&&q.holdIds.length>0&&q.holdIds.length<=16);q.holdIds.forEach(id);assert(new Set(q.holdIds).size===q.holdIds.length);const candidates=all('cd_grants').filter(g=>g.roundId===q.roundId&&q.holdIds.every(h=>g.holdIds.includes(h)));assert(candidates.length===1,'GRANT_UNAVAILABLE');return ok('OK',candidates[0],revision());}
  function consumer(q,ctx){role(ctx,['consumer']);id(q.consumerId);assert(q.consumerId===ctx.senderId,'UNAUTHORIZED');}
  const current=c=>db.prepare('SELECT highest_returned_seq,acknowledged_seq FROM cd_consumer_deliveries WHERE consumer_id=?').get(c)||{highest_returned_seq:0,acknowledged_seq:0};
  function eventsAfter(q,ctx){consumer(q,ctx);exact(q,['consumerId','afterSeq','limit','pageId']);integer(q.afterSeq);integer(q.limit,1,256);id(q.pageId);assert(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(q.pageId));const oid=hid('page',[partitionId,q.consumerId,q.afterSeq,q.limit,q.pageId]);return op(oid,'circular.events.page',q,()=>consumer(q,ctx),()=>{const c=current(q.consumerId);assert(q.afterSeq<=c.highest_returned_seq,'INVALID_CURSOR');const events=db.prepare('SELECT record_json FROM cd_events WHERE event_seq>? ORDER BY event_seq LIMIT ?').all(q.afterSeq,q.limit).map(r=>JSON.parse(r.record_json));const high=Math.max(c.highest_returned_seq,events.at(-1)?.eventSeq||0);db.prepare('INSERT INTO cd_consumer_deliveries VALUES(?,?,?) ON CONFLICT(consumer_id) DO UPDATE SET highest_returned_seq=excluded.highest_returned_seq').run(q.consumerId,high,c.acknowledged_seq);return ok('OK',{consumerId:q.consumerId,events},revision(),oid);});}
  function ackEvents(q,ctx){consumer(q,ctx);exact(q,['consumerId','throughSeq']);integer(q.throughSeq);const oid=hid('ack',[partitionId,q.consumerId,q.throughSeq]);return op(oid,'circular.events.ack',q,()=>consumer(q,ctx),()=>{const c=current(q.consumerId);assert(q.throughSeq<=c.highest_returned_seq,'INVALID_CURSOR');const ack=Math.max(c.acknowledged_seq,q.throughSeq);db.prepare('INSERT INTO cd_consumer_deliveries VALUES(?,?,?) ON CONFLICT(consumer_id) DO UPDATE SET acknowledged_seq=excluded.acknowledged_seq').run(q.consumerId,c.highest_returned_seq,ack);return ok('OK',{consumerId:q.consumerId,acknowledgedSeq:ack},revision(),oid);});}
  function cursor(q,ctx){consumer(q,ctx);exact(q,['consumerId']);const c=current(q.consumerId);return ok('OK',{acknowledgedSeq:c.acknowledged_seq,highestReturnedSeq:c.highest_returned_seq},revision());}
  function health(ctx){role(ctx,['supervisor']);return ok('READY',{economyId,planetId,partitionId,authority:getMeta('authority'),lastFinalSeq:getMeta('last_final_seq')},revision());}
  return {provenance:boundary(provenance),snapshot:boundary(snapshot),health:boundary(health),bootstrap:boundary(bootstrap),activate:boundary(activate),prepare:boundary(prepare),decide:boundary(decide),read:boundary(read),resolveDefaultGrant:boundary(resolveDefaultGrant),eventsAfter:boundary(eventsAfter),ackEvents:boundary(ackEvents),cursor:boundary(cursor),authorize,close:()=>inventory.close()};
}
module.exports={openCargoStore};
