'use strict';
const C = require('../../shared/constants.js');
const { DatabaseSync } = require('node:sqlite');
const { canonical, hash, hid, id, integer, exact, assert, ProtocolError, ok, fail, validateTxn } = require('./protocol.js');
// Build 63 (R3): the journal records only ticks that move value, and after a restore from the recorder a world tick can
// come again. So in R3 a tick need not follow the last one. Attempt and economic sequence numbers still only grow.
const R3 = require('./recorder-config').R3;

// Single-process durable coordinator journal. Worker restoration is acknowledged by the conductor.
function openJournal(path, { economyId = 'circular-test-v1', planetId = 'planet-1', partitionId = C.CARGO_PARTITION } = {}) {
  [economyId, planetId, partitionId].forEach(id);
  assert(economyId === 'circular-test-v1', 'INVALID_ECONOMY');
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS cd_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS cd_commands (seq INTEGER PRIMARY KEY, actor TEXT NOT NULL, request TEXT NOT NULL, hash TEXT NOT NULL, record TEXT NOT NULL, UNIQUE(actor,request));
    CREATE TABLE IF NOT EXISTS cd_allocations (allocation_id TEXT PRIMARY KEY, hash TEXT NOT NULL, request_json TEXT NOT NULL, result_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS cd_ticks (attempt INTEGER PRIMARY KEY, round TEXT NOT NULL, tick INTEGER NOT NULL, record TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS cd_outbox (tx_id TEXT PRIMARY KEY, economic_seq INTEGER NOT NULL UNIQUE, record TEXT NOT NULL);`);
  const identity = canonical({ economyId, planetId, partitionId });
  const oldIdentity = db.prepare('SELECT value FROM cd_meta WHERE key=?').get('identity');
  if (oldIdentity && oldIdentity.value !== identity) { db.close(); throw new ProtocolError('ID_REUSE'); }
  db.prepare('INSERT OR IGNORE INTO cd_meta VALUES (?,?)').run('identity', identity);
  // The JSON record remains the source of truth. These derived indexes avoid
  // re-reading every historical tick during every phase of the current tick.
  const DECISION = "json_extract(record,'$.decision')";
  const ACK = "json_extract(record,'$.workersAck')";
  const DELIVERY = "json_extract(record,'$.delivery')";
  const RECEIPT = "json_extract(record,'$.receipt')";
  const ALLOCATION = "json_extract(record,'$.allocation.allocationId')";
  const TX = "json_extract(record,'$.allocation.txId')";
  const ECON = "json_extract(record,'$.allocation.economicSeq')";
  const UNSETTLED = `(${DECISION} IS NULL OR ${ACK} IS NOT 1 OR (${DELIVERY} IS NOT NULL AND ${RECEIPT} IS NULL))`;
  db.exec(`CREATE INDEX IF NOT EXISTS cd_ticks_allocation_idx ON cd_ticks(${ALLOCATION});
    CREATE INDEX IF NOT EXISTS cd_ticks_tx_idx ON cd_ticks(${TX}) WHERE ${TX} IS NOT NULL;
    CREATE INDEX IF NOT EXISTS cd_ticks_econ_idx ON cd_ticks(${ECON}) WHERE ${ECON} IS NOT NULL;
    CREATE INDEX IF NOT EXISTS cd_ticks_commit_idx ON cd_ticks(round,attempt DESC) WHERE ${DECISION}='COMMIT';
    CREATE INDEX IF NOT EXISTS cd_ticks_latest_commit_idx ON cd_ticks(attempt DESC) WHERE ${DECISION}='COMMIT';
    CREATE INDEX IF NOT EXISTS cd_ticks_unsettled_idx ON cd_ticks(attempt) WHERE ${UNSETTLED};`);
  const parse = r => r ? JSON.parse(r.record) : null;
  const byAllocation = db.prepare(`SELECT record FROM cd_ticks WHERE ${ALLOCATION}=?`);
  const byTx = db.prepare(`SELECT record FROM cd_ticks WHERE ${TX}=? AND ${TX} IS NOT NULL`);
  const byAttempt = db.prepare('SELECT record FROM cd_ticks WHERE attempt=? AND round=? AND tick=?');
  const unsettled = db.prepare(`SELECT 1 FROM cd_ticks WHERE ${UNSETTLED} LIMIT 1`);
  const latestRound = db.prepare(`SELECT tick FROM cd_ticks WHERE round=? AND ${DECISION}='COMMIT' ORDER BY attempt DESC LIMIT 1`);
  const latestAll = db.prepare(`SELECT record FROM cd_ticks WHERE ${DECISION}='COMMIT' ORDER BY attempt DESC LIMIT 1`);
  const lastAttempt = db.prepare('SELECT attempt FROM cd_ticks ORDER BY attempt DESC LIMIT 1');
  const lastEconomic = db.prepare(`SELECT ${ECON} AS seq FROM cd_ticks WHERE ${ECON} IS NOT NULL ORDER BY ${ECON} DESC LIMIT 1`);
  const nextEconomic = () => (lastEconomic.get()?.seq || 0)+1;
  const recoveryTicks = db.prepare(`SELECT record FROM cd_ticks WHERE ${UNSETTLED} ORDER BY attempt`);
  const saveTick = t => db.prepare('UPDATE cd_ticks SET record=? WHERE attempt=?').run(canonical(t), t.allocation.attemptSeq);
  const boundary = fn => (...args) => { try { return fn(...args); } catch (e) { if (e instanceof ProtocolError) return fail(e.code); throw e; } };
  const atomic = fn => { db.exec('BEGIN IMMEDIATE'); try { const out = fn(); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } };
  const auth = (ctx, role) => { assert(ctx && ctx.role === role, 'UNAUTHORIZED'); id(ctx.senderId); integer(ctx.authorityEpoch,1); };
  const command = seq => { const r = db.prepare('SELECT record FROM cd_commands WHERE seq=?').get(seq); assert(r, 'NOT_FOUND'); return JSON.parse(r.record); };
  const saveCommand = c => db.prepare('UPDATE cd_commands SET record=? WHERE seq=?').run(canonical(c), c.commandSeq);
  const tickFor = p => { id(p.roundId); integer(p.tick); integer(p.attemptSeq, 1); const t = parse(byAttempt.get(p.attemptSeq,p.roundId,p.tick)); assert(t, 'NOT_FOUND'); return t; };
  const publicCommand = c => ({ commandSeq:c.commandSeq,status:c.status,targetTick:c.targetTick,attemptSeq:c.attemptSeq,decision:c.decision,receipt:c.receipt });
  const resultFor = t => ({ roundId:t.allocation.roundId,tick:t.allocation.tick,attemptSeq:t.allocation.attemptSeq,decision:t.decision,delivery:t.delivery });
  const updateCommands = (t,status,receipt=null) => { for (const seq of t.commandSeqs) { const c=command(seq); Object.assign(c,{status,targetTick:t.allocation.tick,attemptSeq:t.allocation.attemptSeq,decision:t.decision,receipt}); saveCommand(c); } };
  return {
    acceptIntent: boundary((intent,ctx) => {
      auth(ctx,'gateway'); exact(intent,['v','requestId','actorId','sessionRevision','planetId','roundId','action','args']); assert(intent.v===1); ['requestId','actorId','planetId','roundId'].forEach(k=>id(intent[k])); integer(intent.sessionRevision); assert(intent.planetId===planetId); assert(['mineIntent','extractIntent','unload','sell'].includes(intent.action)); assert(intent.args && typeof intent.args==='object' && !Array.isArray(intent.args)); canonical(intent);
      if(ctx.actorId!==undefined) assert(ctx.actorId===intent.actorId,'UNAUTHORIZED');
      const keys={mineIntent:['crystalId','holdId','grantId','requested','crystalRevision','holdRevision'],extractIntent:['extractionId','carrierActorId','grantId','manifest'],unload:['actorId','holdId','stationId','lotId','requested','holdRevision','stationRevision'],sell:['actorId','assetId','lotId','walletId','requested','assetRevision','walletRevision']};
      exact(intent.args,keys[intent.action]);for(const [key,value] of Object.entries(intent.args)){if(key.endsWith('Id'))id(value);else if(key.endsWith('Revision'))integer(value);else if(key==='requested')integer(value,1);}
      if(intent.action==='extractIntent'){assert(Array.isArray(intent.args.manifest)&&intent.args.manifest.length>0&&intent.args.manifest.length<=16);const holds=new Set();for(const item of intent.args.manifest){exact(item,['holdId','revision']);id(item.holdId);integer(item.revision);assert(!holds.has(item.holdId));holds.add(item.holdId);}}
      if (intent.args.actorId !== undefined) assert(intent.args.actorId===intent.actorId,'UNAUTHORIZED');
      if (intent.args.carrierActorId !== undefined) assert(intent.args.carrierActorId===intent.actorId,'UNAUTHORIZED');
      return atomic(()=> { const fingerprint=hash(intent); const old=db.prepare('SELECT hash,record FROM cd_commands WHERE actor=? AND request=?').get(intent.actorId,intent.requestId); if(old){assert(old.hash===fingerprint,'ID_REUSE'); const c=JSON.parse(old.record); return ok(c.status,publicCommand(c));} const seq=Number(db.prepare('SELECT COALESCE(MAX(seq),0)+1 AS seq FROM cd_commands').get().seq); integer(seq,1); const c={commandSeq:seq,intent,acceptedAtMs:Date.now(),status:'ACCEPTED',targetTick:null,attemptSeq:null,decision:null,receipt:null}; db.prepare('INSERT INTO cd_commands VALUES (?,?,?,?,?)').run(seq,intent.actorId,intent.requestId,fingerprint,canonical(c)); return ok('ACCEPTED',publicCommand(c)); });
    }),
    getResult: boundary((p,ctx)=> { auth(ctx,'gateway'); exact(p,['v','actorId','requestId']); assert(p.v===1); id(p.actorId); id(p.requestId); if(ctx.actorId!==undefined)assert(ctx.actorId===p.actorId,'UNAUTHORIZED'); const row=db.prepare('SELECT record FROM cd_commands WHERE actor=? AND request=?').get(p.actorId,p.requestId); assert(row,'NOT_FOUND'); const c=JSON.parse(row.record); return ok(c.status,publicCommand(c)); }),
    allocateAttempt: boundary((p,ctx)=> { auth(ctx,'conductor'); exact(p,['v','allocationId','roundId','tick','commandSeqs','hasEconomy']); assert(p.v===1); id(p.allocationId); assert(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(p.allocationId)); id(p.roundId); integer(p.tick); assert(typeof p.hasEconomy==='boolean'); assert(Array.isArray(p.commandSeqs)&&p.commandSeqs.length<=128); p.commandSeqs.forEach((n,i)=>{integer(n,1); assert(i===0||n>p.commandSeqs[i-1]);}); return atomic(()=>{
      const fingerprint=hash(p), old=db.prepare('SELECT * FROM cd_allocations WHERE allocation_id=?').get(p.allocationId); if(old){assert(old.hash===fingerprint,'ID_REUSE');return ok('ALLOCATED',JSON.parse(old.result_json));}
      assert(!unsettled.get(),'BUSY'); const previous=latestRound.get(p.roundId); assert(R3||p.tick===(previous?previous.tick+1:0),'INVALID_TICK');
      for(const seq of p.commandSeqs){const c=command(seq);assert(c.status==='ACCEPTED'&&c.attemptSeq===null,'COMMAND_ASSIGNED');assert(c.intent.roundId===p.roundId,'INVALID_SCHEMA');}
      const attemptSeq=(lastAttempt.get()?.attempt||0)+1; const economicSeq=p.hasEconomy?nextEconomic():null; integer(attemptSeq,1);if(economicSeq!==null)integer(economicSeq,1);
      const allocation={allocationId:p.allocationId,roundId:p.roundId,tick:p.tick,attemptSeq,economicSeq,txId:economicSeq===null?null:hid('tx',[economyId,planetId,p.roundId,p.tick,attemptSeq,economicSeq]),originEpoch:ctx.authorityEpoch};
      const t={allocation,commandSeqs:p.commandSeqs,state:'ALLOCATED',prepareHash:null,input:null,txn:null,outcomeHash:null,checkpointHash:null,decision:null,decisionHash:null,delivery:null,result:null,receipt:null,workersAck:false}; db.prepare('INSERT INTO cd_allocations VALUES (?,?,?,?)').run(p.allocationId,fingerprint,canonical(p),canonical(allocation));db.prepare('INSERT INTO cd_ticks VALUES (?,?,?,?)').run(attemptSeq,p.roundId,p.tick,canonical(t)); for(const seq of p.commandSeqs){const c=command(seq);c.attemptSeq=attemptSeq;c.targetTick=p.tick;saveCommand(c);} return ok('ALLOCATED',allocation);
    }); }),
    prepareTick: boundary((p,ctx)=> { auth(ctx,'conductor');exact(p,['allocationId','input','txn']);id(p.allocationId); exact(p.input,['commandSeqs','dtMicros','weatherVersion','workerInputHashes']); integer(p.input.dtMicros,1,Number.MAX_SAFE_INTEGER); integer(p.input.weatherVersion); assert(p.input.workerInputHashes&&typeof p.input.workerInputHashes==='object'&&!Array.isArray(p.input.workerInputHashes)); for(const [worker,digest] of Object.entries(p.input.workerInputHashes)){id(worker);assert(typeof digest==='string'&&/^[a-f0-9]{64}$/.test(digest));} return atomic(()=>{
      const t=parse(byAllocation.get(p.allocationId));assert(t,'NOT_FOUND');const fingerprint=hash(p);if(t.prepareHash!==null){assert(t.prepareHash===fingerprint,'ID_REUSE');return ok('PREPARING',t.allocation);}assert(t.state==='ALLOCATED','DECISION_CONFLICT');assert(canonical(p.input.commandSeqs)===canonical(t.commandSeqs),'PREPARE_MISMATCH');if(t.allocation.economicSeq===null)assert(p.txn===null,'PREPARE_MISMATCH');else {validateTxn(p.txn);for(const key of ['roundId','tick','attemptSeq','economicSeq','txId','originEpoch'])assert(p.txn[key]===t.allocation[key],'PREPARE_MISMATCH');assert(p.txn.economyId===economyId&&p.txn.planetId===planetId&&p.txn.partitionId===partitionId,'PREPARE_MISMATCH');} Object.assign(t,{state:'PREPARING',prepareHash:fingerprint,input:p.input,txn:p.txn});saveTick(t);updateCommands(t,'EXECUTING');return ok('PREPARING',t.allocation);
    }); }),
    // The checkpoint digest references a proposal durably saved by the conductor.
    // Inputs are already frozen; economics are assigned only after worker calculation.
    attachOutcome: boundary((p,ctx)=> {
      auth(ctx,'conductor'); exact(p,['allocationId','effects','checkpointHash']); id(p.allocationId);
      assert(typeof p.checkpointHash==='string'&&/^[a-f0-9]{64}$/.test(p.checkpointHash));
      assert(Array.isArray(p.effects)&&p.effects.length<=128);
      return atomic(()=>{
        const t=parse(byAllocation.get(p.allocationId)); assert(t,'NOT_FOUND');
        const fingerprint=hash(p);
        const response=()=>ok('PREPARING',{allocation:t.allocation,txn:t.txn,checkpointHash:t.checkpointHash});
        if(t.outcomeHash){assert(t.outcomeHash===fingerprint,'ID_REUSE');return response();}
        assert(t.state==='PREPARING','PREPARE_REQUIRED');
        assert(t.allocation.economicSeq===null&&t.allocation.txId===null&&t.txn===null,'PREPARE_MISMATCH');
        const allocation={...t.allocation}; let txn=null;
        if(p.effects.length){
          allocation.economicSeq=nextEconomic();
          integer(allocation.economicSeq,1);
          allocation.txId=hid('tx',[economyId,planetId,allocation.roundId,allocation.tick,allocation.attemptSeq,allocation.economicSeq]);
          const {roundId,tick,attemptSeq,economicSeq,originEpoch,txId}=allocation;
          txn={v:1,economyId,planetId,partitionId,roundId,tick,attemptSeq,economicSeq,originEpoch,txId,effects:p.effects};
          validateTxn(txn);
        }
        Object.assign(t,{allocation,txn,outcomeHash:fingerprint,checkpointHash:p.checkpointHash});
        saveTick(t); return response();
      });
    }),
    decideTick: boundary((p,ctx)=> { auth(ctx,'conductor');exact(p,['roundId','tick','attemptSeq','decision','preparedHash','result']);assert(['COMMIT','ABORT'].includes(p.decision)); return atomic(()=>{const t=tickFor(p),fingerprint=hash(p);if(t.decision){assert(t.decision===p.decision,'DECISION_CONFLICT');assert(t.decisionHash===fingerprint,'ID_REUSE');return ok(t.decision==='COMMIT'?(t.receipt||t.delivery===null?'APPLIED':'PENDING'):'REJECTED',resultFor(t));}assert(t.state==='PREPARING'||p.decision==='ABORT','PREPARE_REQUIRED');
      if(t.allocation.economicSeq===null&&p.decision==='COMMIT')assert(p.result===null&&p.preparedHash===null,'PREPARE_MISMATCH');
      if(p.decision==='COMMIT'&&t.txn!==null){assert(p.result&&typeof p.result==='object','PREPARE_MISMATCH');const {preparedHash,...body}=p.result;assert(typeof preparedHash==='string'&&preparedHash===p.preparedHash&&hash(body)===preparedHash,'PREPARE_MISMATCH');assert(p.result.txId===t.allocation.txId&&p.result.economicSeq===t.allocation.economicSeq&&p.result.semanticHash===hash(t.txn),'PREPARE_MISMATCH');}else if(p.preparedHash!==null){assert(t.txn!==null&&p.result&&p.result.preparedHash===p.preparedHash,'PREPARE_MISMATCH');const {preparedHash,...body}=p.result;assert(hash(body)===preparedHash,'PREPARE_MISMATCH');assert(p.result.txId===t.allocation.txId&&p.result.semanticHash===hash(t.txn)&&p.result.economicSeq===t.allocation.economicSeq,'PREPARE_MISMATCH');}
      const delivery=t.allocation.economicSeq===null?null:{v:1,txId:t.allocation.txId,economicSeq:t.allocation.economicSeq,semanticHash:t.txn===null?null:hash(t.txn),decision:p.decision,preparedHash:p.preparedHash}; const terminalResult=t.state==='ALLOCATED'&&p.decision==='ABORT'&&p.result===null?fail('RECOVERY_ABORT'):p.result; Object.assign(t,{state:p.decision,decision:p.decision,decisionHash:fingerprint,result:terminalResult,delivery});saveTick(t);if(delivery)db.prepare('INSERT INTO cd_outbox VALUES (?,?,?)').run(delivery.txId,delivery.economicSeq,canonical({delivery,receipt:null,receiptHash:null})); const status=p.decision==='ABORT'?'REJECTED':delivery?'PENDING':'APPLIED';updateCommands(t,status,p.decision==='ABORT'?t.result:null);return ok(status,resultFor(t));}); }),
    ackDelivery: boundary((p,ctx)=> {auth(ctx,'conductor');exact(p,['txId','economicSeq','receiptHash','receipt']);id(p.txId);integer(p.economicSeq,1);return atomic(()=>{const t=parse(byTx.get(p.txId));assert(t&&t.delivery,'NOT_FOUND');assert(p.economicSeq===t.allocation.economicSeq&&hash(p.receipt)===p.receiptHash,'RECEIPT_MISMATCH');if(t.receipt){assert(hash(t.receipt)===p.receiptHash,'ID_REUSE');return ok(t.decision==='COMMIT'?'APPLIED':'REJECTED',resultFor(t));}const r=p.receipt;exact(r,['v','ok','status','operationId','revision','result','error']);assert(r.error===null,'RECEIPT_MISMATCH');assert(r&&r.v===1&&r.ok===true&&r.status===(t.decision==='COMMIT'?'COMMITTED':'ABORTED')&&r.result,'RECEIPT_MISMATCH');exact(r.result,['txId','economicSeq','semanticHash','preparedHash','decision','revision','effects','revisions']);assert(Array.isArray(r.result.effects)&&r.result.effects.length<=128,'RECEIPT_MISMATCH');assert(r.result.revisions&&typeof r.result.revisions==='object'&&!Array.isArray(r.result.revisions),'RECEIPT_MISMATCH');for(const key of ['txId','economicSeq','semanticHash','preparedHash','decision'])assert(r.result[key]===t.delivery[key],'RECEIPT_MISMATCH');integer(r.result.revision);assert(r.revision===r.result.revision,'RECEIPT_MISMATCH');if(t.decision==='COMMIT')assert(canonical(r.result.effects)===canonical(t.result.effects),'RECEIPT_MISMATCH');t.receipt=r;saveTick(t);db.prepare('UPDATE cd_outbox SET record=? WHERE tx_id=?').run(canonical({delivery:t.delivery,receipt:r,receiptHash:p.receiptHash}),p.txId);const status=t.decision==='COMMIT'?'APPLIED':'REJECTED';updateCommands(t,status,t.decision==='COMMIT'?r:t.result);return ok(status,resultFor(t));});}),
    acknowledgeWorkers: boundary((p,ctx)=>{auth(ctx,'conductor');exact(p,['roundId','tick','attemptSeq','phase']);return atomic(()=>{const t=tickFor(p);assert(t.decision,'DECISION_REQUIRED');assert(p.phase===(t.decision==='COMMIT'?'FINALIZE':'ROLLBACK'),'DECISION_CONFLICT');t.workersAck=true;saveTick(t);return ok('ACKNOWLEDGED',t.allocation);});}),
    latestCommitted: boundary(()=>{const t=parse(latestAll.get());return ok('COMMITTED',t?{...t.allocation,checkpointHash:t.checkpointHash??null,input:t.input,txn:t.txn,decision:t.decision,delivery:t.delivery,result:t.result,receipt:t.receipt}:null);}),
    recover: boundary(()=>{const ticks=recoveryTicks.all().map(parse);const view=t=>({...t.allocation,state:t.state,input:t.input,txn:t.txn,checkpointHash:t.checkpointHash??null,outcomeHash:t.outcomeHash??null,decision:t.decision,delivery:t.delivery,result:t.result});return ok('RECOVERED',{undecided:ticks.filter(t=>!t.decision).map(view),pending:ticks.filter(t=>t.delivery&&!t.receipt).map(view),awaitingWorkers:ticks.filter(t=>t.decision&&!t.workersAck).map(view)});}),
    close(){db.close();}
  };
}

module.exports = { openJournal };
