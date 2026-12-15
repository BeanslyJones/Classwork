'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {randomBytes}=require('node:crypto');
const P=require('./protocol');
const CP=require('../../shared/constants').CARGO_PARTITION;
const {openJournal}=require('./journal');
const {createCoordinator}=require('./coordinator');
const REC=require('./recorder-config');
const AMS=require('../../shared/setting-defaults.js');
const TICK=require('./tick-config');
const SETTLE=require('./settle-config');
const JOURNAL=require('./journal-config'); // build 66: AMANN_JOURNAL=process|inline
const {createJournalClient,HEALTH:JOURNAL_HEALTH}=require('./journal-service');
const {createServiceTable}=require('./service-beat'); // build 66: the service table (heartbeats of every process)
const {SHARDS}=require('./scale');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const value=r=>{P.assert(r?.ok===true,r?.error||'SERVICE_UNAVAILABLE');return r.result;};
function validateDurableConfig(env=process.env){
  TICK.validate(env); // M1: AMANN_TICK=clock needs the durable game and AMANN_RECORDER=on
  SETTLE.validate(env); // build 65: AMANN_SETTLE=point|tick
  JOURNAL.validate(env); // build 66: AMANN_JOURNAL=process|inline
  P.assert(env.CIRCULAR_DROP==='1'&&env.CIRCULAR_RADIATION==='uniform-matched-v1','INVALID_DURABLE_CONFIGURATION');
  P.assert(env.NATS_PREFIX&&env.NATS_PREFIX!=='amann.assault','ISOLATED_NATS_PREFIX_REQUIRED');
  P.assert(env.CIRCULAR_DATA_DIR,'CIRCULAR_DATA_DIR_REQUIRED');
  P.assert(!env.CIRCULAR_MINING||env.CIRCULAR_MINING==='rook-v1'&&env.CIRCULAR_DEPLOYMENT==='manifest-v1','INVALID_MINING');
  P.assert(!env.CIRCULAR_DEPLOYMENT||env.CIRCULAR_DEPLOYMENT==='manifest-v1','INVALID_DEPLOYMENT');
}
async function openDurableHost({bus,base,children}) {
  validateDurableConfig();
  const directory=path.resolve(process.env.CIRCULAR_DATA_DIR);fs.mkdirSync(directory,{recursive:true});
  // Exclusive local owner. SIGKILL leaves a lock; recovery requires confirmation
  // that its PID is dead before an operator removes it. No unsafe auto-election.
  const lock=path.join(directory,'conductor.lock');
  // A closed console window or a crash leaves the lock behind. If the process that wrote it is gone, the lock is
  // stale and is removed with a message; if that process is still running (or the file cannot be read), start is refused.
  for(let attempt=0;;attempt++){
    try{const fd=fs.openSync(lock,'wx',0o600);fs.writeFileSync(fd,JSON.stringify({pid:process.pid,base}));fs.closeSync(fd);break;}
    catch(e){
      if(e.code!=='EEXIST'||attempt>0)throw e;
      let owner=null;try{owner=JSON.parse(fs.readFileSync(lock,'utf8'));}catch{}
      const alive=pid=>{try{process.kill(pid,0);return true;}catch(err){return err.code==='EPERM';}};
      if(owner&&Number.isInteger(owner.pid)&&owner.pid!==process.pid&&!alive(owner.pid)){console.error('Removing stale conductor.lock left by process '+owner.pid+' (no longer running).');fs.unlinkSync(lock);continue;}
      throw Error(owner&&Number.isInteger(owner.pid)?'Another conductor is already running (process '+owner.pid+'). Close it first, or end that process.':'conductor.lock exists and cannot be read. If no game is running, delete '+lock+' and start again.');
    }
  }
  let released=false;
  const release=()=>{if(!released){released=true;try{const owner=JSON.parse(fs.readFileSync(lock,'utf8'));if(owner.pid===process.pid&&owner.base===base)fs.unlinkSync(lock);}catch{}}};
  process.once('exit',release);
  let journal,coordinator,cargoChild,journalChild=null,epoch=1,heartbeatAt=Date.now(),journalBeatAt=0,clock=null;
  const trustPath=path.join(directory,'service-trust.json');
  if(!fs.existsSync(trustPath))fs.writeFileSync(trustPath,JSON.stringify({S:{role:'supervisor',token:randomBytes(32).toString('hex')},C:{role:'conductor',token:randomBytes(32).toString('hex')}}),{flag:'wx',mode:0o600});
  const gatewayPath=path.join(directory,'gateway-read.json');
  if(!fs.existsSync(gatewayPath))fs.writeFileSync(gatewayPath,JSON.stringify({role:'gateway',token:randomBytes(32).toString('hex')}),{flag:'wx',mode:0o600});
  const trust=P.validateTrust(JSON.parse(fs.readFileSync(trustPath,'utf8')));
  P.assert(trust.S?.role==='supervisor'&&trust.C?.role==='conductor','INVALID_SERVICE_TRUST');
  // Verification-only inputs for combat hosts. This removes supervisor
  // credentials from their configured trust set; same-user OS compromise is
  // still outside this local fixture's security boundary.
  const workerTrustPath=path.join(directory,'combat-trust.json');
  fs.writeFileSync(workerTrustPath,JSON.stringify({C:trust.C}),{mode:0o600});
  const auth=senderId=>({senderId,token:trust[senderId].token,authorityEpoch:epoch});
  const request=(subject,payload,sender='C',timeout=5000)=>P.send(bus,subject,auth(sender),payload,timeout);
  const admin=(action,requestBody)=>request('circular.v1.admin.'+CP,{action,request:requestBody},'S',500);
  const offHeartbeat=bus.subscribe('circular.v1.health.cargo.'+CP,()=>{heartbeatAt=Date.now();});
  // Build 66 (section 9.1): with AMANN_JOURNAL=process the journal is its own process (journal-worker.js), started and restarted like the cargo store.
  const offJournalBeat=JOURNAL.PROCESS?bus.subscribe('circular.v1.health.journal.journal-1',()=>{journalBeatAt=Date.now();}):()=>{};
  function spawnJournal(){
    if(!JOURNAL.PROCESS||(journalChild&&journalChild.exitCode===null&&!journalChild.signalCode))return;
    journalChild=spawn(process.execPath,[path.join(__dirname,'journal-worker.js')],{env:{...process.env,CIRCULAR_TRUST_PATH:trustPath,CIRCULAR_DATA_DIR:directory},stdio:'inherit'});
    children.push(journalChild);journalBeatAt=Date.now();
  }
  async function journalHealth(){
    let error;const until=Date.now()+Number(process.env.CIRCULAR_HEALTH_WAIT_MS||30000);
    while(Date.now()<until){
      if(journalChild&&(journalChild.exitCode!==null||journalChild.signalCode))throw Error('The journal process exited during start (code '+journalChild.exitCode+'). Its error is printed above in this window.');
      try{return value(await request(JOURNAL_HEALTH,null,'C',500));}catch(e){error=e;await sleep(100);}
    }
    throw error;
  }
  // Build 66 (section 9.3): every process publishes a heartbeat; the conductor collects them into the service table (sim.perf.services).
  const services=createServiceTable({bus,expected:()=>[{role:'conductor',n:0},...SHARDS.map(n=>({role:'worker',n})),{role:'cargo',n:0},...(JOURNAL.PROCESS?[{role:'journal',n:0}]:[]),...(REC.ENABLED?[{role:'recorder',n:0}]:[])]});
  // Build R1: the recorder (docs/RECORDER_LEDGER_DESIGN_2026-12-07.md). Shadow mode: it runs beside the journal, and
  // nothing here waits for it or fails if it is down. Its status is shown in sim.perf as "recorder".
  let recorderChild=null,recorderStatus=null,recorderSpawnAt=0;const recorderSend={sent:0,refused:0,failed:0,respawns:0};
  const offRecorder=REC.ENABLED?bus.subscribe(REC.SUBJECTS.status,s=>{recorderStatus={...s,at:Date.now()};}):()=>{};
  function spawnRecorder(){
    if(!REC.ENABLED||(recorderChild&&recorderChild.exitCode===null&&!recorderChild.signalCode)||Date.now()-recorderSpawnAt<5000)return;
    if(recorderChild)recorderSend.respawns++;
    recorderSpawnAt=Date.now();
    recorderChild=spawn(process.execPath,[path.join(__dirname,'recorder-worker.js')],{env:{...process.env,CIRCULAR_TRUST_PATH:trustPath,CIRCULAR_DATA_DIR:directory},stdio:'inherit'});
    children.push(recorderChild);
  }
  function recordTick({p,commands}){
    spawnRecorder();
    const record={v:1,roundId:p.roundId,tick:p.tick,commands:commands.map(c=>JSON.parse(c.record)),inputHashes:p.inputHashes,
      point:REC.isPoint(p.tick)?{hashes:p.checkpoints.map(c=>c.dataHash),settings:p.settings,state:{global:p.global,deferred:p.deferred}}:null};
    recorderSend.sent++;
    request(REC.SUBJECTS.tick,record,'C',2000).then(r=>{if(!r||r.ok!==true)recorderSend.refused++;},()=>{recorderSend.failed++;});
  }
  function spawnCargo(){
    if(cargoChild&&cargoChild.exitCode===null&&!cargoChild.signalCode)return;
    cargoChild=spawn(process.execPath,[path.join(__dirname,'cargo-worker.js')],{env:{...process.env,CIRCULAR_TRUST_PATH:trustPath,CIRCULAR_DATA_DIR:directory},stdio:'inherit'});
    children.push(cargoChild);heartbeatAt=Date.now();
  }
  async function health(){
    // The cargo store is a separate process; its first start (Node, SQLite, antivirus scan) can take several seconds on a cold machine.
    // Wait up to HEALTH_WAIT_MS, but stop at once if the process died, and say so instead of reporting a bare 503.
    let error;const until=Date.now()+Number(process.env.CIRCULAR_HEALTH_WAIT_MS||30000);
    while(Date.now()<until){
      if(cargoChild&&(cargoChild.exitCode!==null||cargoChild.signalCode))throw Error('The cargo store process exited during start (code '+cargoChild.exitCode+'). Its error is printed above in this window.');
      try{return value(await admin('health',{}));}catch(e){error=e;await sleep(100);}
    }
    throw error;
  }
  async function changeEpoch(next){
    spawnCargo();const h=await health();P.assert(h.authority.epoch<=next,'AUTHORITY_AHEAD');
    for(let e=h.authority.epoch+1;e<=next;e++)value(await admin('activate',{v:1,partitionId:CP,senderId:'C',previousEpoch:e-1,newEpoch:e}));
    epoch=next;
    if(JOURNAL.PROCESS){spawnJournal();await journalHealth();} // the journal answers only the epoch it is told, so it starts after the epoch is set
  }
  try {
    spawnCargo();const h=await health();epoch=h.authority.epoch+1;await changeEpoch(epoch);
    journal=JOURNAL.PROCESS?createJournalClient({request:(subject,payload)=>request(subject,payload)}):openJournal(path.join(directory,'journal.sqlite'));
    spawnRecorder();
    // M1: with AMANN_TICK=clock the conductor only starts ticks and collects acknowledgements (circular/clock-conductor.js).
    if(TICK.MODE==='clock')clock=require('./clock-conductor').createClockConductor({bus,auth:()=>auth('C')});
    coordinator=createCoordinator({directory,journal,epoch,onEpochChange:changeEpoch,onCommitted:REC.ENABLED?recordTick:null,clock,
      requestWorker:(shard,method,payload)=>request(`${base}.durable.${shard}.${method}`,payload),
      cargo:{bootstrap:f=>admin('bootstrap',f),snapshot:q=>request('circular.v1.cargo.snapshot.'+CP,q),prepare:txn=>request('circular.v1.cargo.prepare.'+CP,txn),decide:d=>request('circular.v1.cargo.decide.'+CP,d)}});
    return {coordinator,trustPath:workerTrustPath,epoch:()=>epoch,
      recorder:()=>REC.ENABLED?{mode:REC.MODE,send:{...recorderSend},status:recorderStatus,statusAgeMs:recorderStatus?Date.now()-recorderStatus.at:null}:null,
      recoverServices:()=>changeEpoch(epoch+1),
      checkHealth(){
        P.assert(cargoChild?.exitCode===null&&!cargoChild?.signalCode&&Date.now()-heartbeatAt<AMS.get('heartbeat.staleMs.health'),'CARGO_UNAVAILABLE');
        P.assert(!JOURNAL.PROCESS||(journalChild?.exitCode===null&&!journalChild?.signalCode&&Date.now()-journalBeatAt<AMS.get('heartbeat.staleMs.health')),'JOURNAL_UNAVAILABLE');
      },
      journalMode:JOURNAL.MODE,services:()=>services.snapshot(),
      close(){offHeartbeat();offJournalBeat();offRecorder();services.close();clock?.close();coordinator.close();journal.close?.();release();}};
  } catch(e){offHeartbeat();offJournalBeat();offRecorder();services.close();clock?.close();coordinator?.close();journal?.close?.();cargoChild?.kill();journalChild?.kill();recorderChild?.kill();release();throw e;}
}
module.exports={openDurableHost,validateDurableConfig};
