'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const net=require('node:net');
const {spawn}=require('node:child_process');
const {randomUUID}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const {connectBus}=require('../../shared/bus-nats');
const broker=process.env.CIRCULAR_NATS_SERVER;
const N=require('./scale').WORKER_COUNT; // build 73: the first test follows workers.count / AMANN_WORKERS (default 2); roster-caps.test.js runs it with 1 and 3
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,description,timeout=15000){const end=Date.now()+timeout;while(Date.now()<end){if(await fn())return;await sleep(25);}throw Error('Timed out: '+description);}
async function port(){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
async function stop(child){if(child.exitCode!==null||child.signalCode)return;child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),sleep(2000)]);if(child.exitCode===null&&!child.signalCode)child.kill('SIGKILL');}
function rows(filename,table){const db=new DatabaseSync(filename,{readOnly:true});try{return db.prepare('SELECT * FROM '+table).all();}finally{db.close();}}

test('existing conductor uses two real workers and cargo process; worker and conductor recovery continue committed ticks',{skip:!broker,timeout:45000},async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amann-distributed-'));
  const p=await port(),prefix='test.circular.'+randomUUID().replaceAll('-','');
  let brokerLog='',log='',child,bus,cargoPid;const frames=[],errors=[],workers=new Map(),ownedPids=new Set();
  const nats=spawn(broker,['-a','127.0.0.1','-p',String(p)],{stdio:['ignore','pipe','pipe']});
  nats.stderr.on('data',d=>brokerLog+=d);nats.stdout.on('data',d=>brokerLog+=d);
  t.after(async()=>{if(child)await stop(child);for(const pid of ownedPids){try{process.kill(pid,'SIGTERM');}catch{}}if(bus)await bus.close();await stop(nats);fs.rmSync(dir,{recursive:true,force:true});});
  await until(()=>brokerLog.includes('Server is ready'),'NATS broker');
  bus=await connectBus('nats://127.0.0.1:'+p,{prefix});
  bus.subscribe('state.full',f=>frames.push(f));bus.subscribe('circular.error',e=>errors.push(e));
  let presenceQueries=0,pauseDuringPresence=false,pauseReplySent=false,latestSettings;
  bus.subscribe('sim.settings',s=>{latestSettings=s;});
  bus.subscribe('circular.seats.get',(_m,_s,reply)=>{
    presenceQueries++;
    if(!reply)return;
    if(pauseDuringPresence){
      pauseDuringPresence=false;bus.publish('ctl',{type:'pause',value:true});
      setTimeout(()=>{bus.publish(reply,{seats:[0,1,2,3]});pauseReplySent=true;},100);
    }else bus.publish(reply,{seats:[0,1,2,3]});
  });
  bus.subscribe('play.shard.*.*.ready',m=>{if(m.durable){workers.set(m.shard,m.pid);ownedPids.add(m.pid);}});
  bus.subscribe('circular.v1.health.cargo.cargo-1',m=>{cargoPid=m.pid;ownedPids.add(m.pid);});
  const env={...process.env,BUS:'nats://127.0.0.1:'+p,NATS_PREFIX:prefix,CIRCULAR_DURABLE:'1',CIRCULAR_DROP:'1',CIRCULAR_RADIATION:'uniform-matched-v1',CIRCULAR_DATA_DIR:dir,PLAY_TICK_MS:'75'};
  const launch=()=>{child=spawn(process.execPath,[path.join(__dirname,'../play-shard-conductor.js')],{env,stdio:['ignore','pipe','pipe']});child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);return child;};
  launch();await until(()=>workers.size===N&&cargoPid,N+' workers and cargo');
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'combat-trust.json'),'utf8')).S,undefined,'combat verification file excludes supervisor secret');
  const initialCargo=cargoPid;process.kill(initialCargo,'SIGKILL');
  await sleep(100);
  assert.equal(fs.existsSync(path.join(dir,'coordinator.sqlite')),true);
  assert.equal(rows(path.join(dir,'coordinator.sqlite'),'world').length,0,'cargo fails before world creation');
  for(const seat of [0,1,2,3])bus.publish('seat.'+seat,{human:true});
  bus.publish('ctl',{type:'restart',mode:'circular',dropSeats:[0,1,2,3]});
  try{await until(()=>frames.length>=4,'committed frames');}catch(e){throw Error(e.message+'\n'+log+'\n'+JSON.stringify(errors));}
  assert.notEqual(cargoPid,initialCargo,'pre-world cargo failure is repaired');
  assert.equal(frames.at(-1).count,4);assert.equal(frames.at(-1).sharded,true);
  assert.equal(rows(path.join(dir,'cargo.sqlite'),'cd_transactions').length,0,'empty economic ticks do not call cargo prepare');
  const ticks=rows(path.join(dir,'journal.sqlite'),'cd_ticks').map(r=>JSON.parse(r.record));
  assert.ok(ticks.some(t=>t.decision==='COMMIT'&&t.checkpointHash&&t.input.dtMicros===33333));
  const victim=workers.get(N-1),before=frames.at(-1).tick;
  pauseDuringPresence=true;process.kill(victim,'SIGKILL');
  await until(()=>workers.get(N-1)!==victim&&pauseReplySent,'recovery seat response after pause');
  await sleep(250);
  assert.equal(latestSettings.paused,true,'recovery preserves a pause received during its awaits');
  const pausedFrames=frames.length;await sleep(250);assert.equal(frames.length,pausedFrames,'no tick publication while paused');
  bus.publish('ctl',{type:'pause',value:false});
  try{await until(()=>workers.get(N-1)!==victim&&frames.at(-1).tick>before+2,'worker replacement and resumed frames',20000);}catch(e){throw Error(e.message+'\n'+log+'\n'+JSON.stringify(errors));}
  assert.ok(frames.every(f=>f.count===4));
  const beforeRestart=frames.at(-1).tick;await stop(child);await sleep(150);
  assert.equal(fs.existsSync(path.join(dir,'conductor.lock')),false);
  workers.clear();launch();
  try{await until(()=>workers.size===N&&frames.at(-1).tick>beforeRestart+2,'conductor restart',15000);}catch(e){throw Error(e.message+'\n'+log+'\n'+JSON.stringify(errors));}
  assert.ok(presenceQueries>=2);assert.deepEqual(frames.at(-1).human,[true,true]);
  for(let i=1;i<frames.length;i++)assert.ok(frames[i].tick>frames[i-1].tick,'no republished or regressed tick');
  assert.equal(rows(path.join(dir,'cargo.sqlite'),'cd_transactions').length,0);
});

test('real combat workers and separate cargo commit an economic outcome once after receipt loss',{skip:!broker,timeout:45000},async t=>{
  const P=require('./protocol');const {openJournal}=require('./journal');const {createCoordinator}=require('./coordinator');const {makeFixture}=require('./fixtures');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amann-economic-')),p=await port();
  const prefix='test.economic.'+randomUUID().replaceAll('-',''),base='test.worker.'+randomUUID().replaceAll('-','');
  const trust={S:{role:'supervisor',token:'s'.repeat(64)},C:{role:'conductor',token:'c'.repeat(64)},G:{role:'gateway',token:'g'.repeat(64)}};
  const trustPath=path.join(dir,'trust.json');fs.writeFileSync(trustPath,JSON.stringify(trust),{mode:0o600});fs.writeFileSync(path.join(dir,'gateway-read.json'),JSON.stringify(trust.G),{mode:0o600});
  let brokerLog='',processLog='',bus,journal,coordinator,epoch=1,dropReceipt=true;
  const children=[],ready=new Set();
  const nats=spawn(broker,['-a','127.0.0.1','-p',String(p)],{stdio:['ignore','pipe','pipe']});nats.stderr.on('data',d=>brokerLog+=d);
  t.after(async()=>{coordinator?.close();journal?.close();for(const c of children)await stop(c);if(bus)await bus.close();await stop(nats);fs.rmSync(dir,{recursive:true,force:true});});
  await until(()=>brokerLog.includes('Server is ready'),'broker');bus=await connectBus('nats://127.0.0.1:'+p,{prefix});
  bus.subscribe(`${base}.ready`,m=>ready.add(m.shard));
  const env={...process.env,BUS:'nats://127.0.0.1:'+p,NATS_PREFIX:prefix,CIRCULAR_DURABLE:'1',CIRCULAR_DROP:'1',CIRCULAR_RADIATION:'uniform-matched-v1',CIRCULAR_DATA_DIR:dir,CIRCULAR_TRUST_PATH:trustPath,CIRCULAR_OWNER_EPOCH:'1',PLAY_SHARD_BASE:base};
  for(const [file,extra]of [['cargo-worker.js',{}],['../play-shard-worker.js',{SHARD_ID:'0'}],['../play-shard-worker.js',{SHARD_ID:'1'}]]){
    const child=spawn(process.execPath,[path.join(__dirname,file)],{env:{...env,...extra},stdio:['ignore','pipe','pipe']});children.push(child);child.stderr.on('data',d=>processLog+=d);
  }
  const call=(subject,payload,sender='C')=>P.send(bus,subject,{senderId:sender,token:trust[sender].token,authorityEpoch:epoch},payload,1000);
  const must=r=>{assert.equal(r.ok,true,JSON.stringify(r));return r.result;};
  const admin=(action,request)=>call('circular.v1.admin.cargo-1',{action,request},'S');
  await until(()=>ready.size===2,'real workers');
  await until(async()=>{try{return(await admin('health',{})).ok;}catch{return false;}},'cargo worker');
  let grantId;
  const onEpochChange=async next=>{
    const health=must(await admin('health',{}));
    for(let e=health.authority.epoch+1;e<=next;e++)must(await admin('activate',{v:1,partitionId:'cargo-1',senderId:'C',previousEpoch:e-1,newEpoch:e}));
    epoch=next;
  };
  const options=()=>({directory:dir,journal,epoch,onEpochChange,
    requestWorker:(shard,method,payload)=>call(`${base}.durable.${shard}.${method}`,payload),
    cargo:{prepare:txn=>call('circular.v1.cargo.prepare.cargo-1',txn),decide:async d=>{
      const r=await call('circular.v1.cargo.decide.cargo-1',d);
      if(dropReceipt&&d.decision==='COMMIT'){dropReceipt=false;throw Error('injected lost cargo reply');}return r;
    }},
    // Trusted fixture outcome, not a player-accessible mining action.
    effectProvider:(frames,key)=>key.tick===0?[{kind:'mine',workerId:'worker-0',effectId:P.hid('fx',[key.roundId,key.tick,key.attemptSeq,'worker-0',0]),order:{commandSeq:0,shipUid:'ship-A',ordinal:0},crystalId:'C',holdId:'H',grantId,requested:1,crystalRevision:0,holdRevision:0}]:[]});
  journal=openJournal(path.join(dir,'journal.sqlite'));coordinator=createCoordinator(options());
  const settings={seed:4242,mode:'circular',dropSeats:[0,1],overrides:{hazardCount:0},radiation:'uniform-matched-v1'};
  await coordinator.start(settings);
  const fixture=makeFixture({roundId:coordinator.current().roundId});grantId=fixture.grants[0].grantId;must(await admin('bootstrap',fixture));
  await assert.rejects(coordinator.step({seats:[0,1]}),/injected lost cargo reply/);
  assert.equal(journal.recover().result.pending.length,1);
  assert.equal(rows(path.join(dir,'cargo.sqlite'),'cd_transactions')[0].status,'COMMITTED');
  coordinator.close();journal.close();journal=openJournal(path.join(dir,'journal.sqlite'));coordinator=createCoordinator(options());
  await coordinator.recover();assert.equal(coordinator.current().tick,1);assert.equal(journal.recover().result.pending.length,0);
  const read=must(await call('circular.v1.cargo.read.cargo-1',{actorId:'A',assetIds:['H']},'G'));
  assert.equal(read.assets[0].quantity,1);assert.equal(read.lots.length,1);
  const frame=await coordinator.step({seats:[0,1]});assert.equal(frame.tick,2);
  assert.equal(rows(path.join(dir,'cargo.sqlite'),'cd_transactions').length,1);
  assert.equal(rows(path.join(dir,'cargo.sqlite'),'cd_events').length,1);
});

test('flag-off existing two-worker conductor keeps the original path without cargo',{skip:!broker,timeout:20000},async t=>{
  const p=await port(),prefix='test.legacy.'+randomUUID().replaceAll('-','');let log='',bus,child;
  const frames=[];let cargoHeartbeats=0;
  const nats=spawn(broker,['-a','127.0.0.1','-p',String(p)],{stdio:['ignore','pipe','pipe']});nats.stderr.on('data',d=>log+=d);
  t.after(async()=>{if(child)await stop(child);if(bus)await bus.close();await stop(nats);});
  await until(()=>log.includes('Server is ready'),'broker');bus=await connectBus('nats://127.0.0.1:'+p,{prefix});
  bus.subscribe('state.full',f=>frames.push(f));bus.subscribe('circular.v1.health.cargo.cargo-1',()=>cargoHeartbeats++);
  const env={...process.env,BUS:'nats://127.0.0.1:'+p,NATS_PREFIX:prefix};
  delete env.CIRCULAR_DURABLE;delete env.CIRCULAR_DROP;delete env.CIRCULAR_DATA_DIR;
  child=spawn(process.execPath,[path.join(__dirname,'../play-shard-conductor.js')],{env,stdio:['ignore','pipe','pipe']});child.stderr.on('data',d=>log+=d);
  try{await until(()=>frames.length>=3,'legacy frames');}catch(e){throw Error(e.message+'\n'+log);}
  assert.equal(frames.at(-1).sharded,true);assert.ok(frames.at(-1).count>4);assert.equal(cargoHeartbeats,0);
});
