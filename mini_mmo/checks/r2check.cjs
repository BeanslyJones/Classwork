process.env.AMANN_RECORDER=process.argv[3]||'on';process.env.AMANN_MAX_SEATS='8';process.env.AMANN_FRAME_CHECK_EVERY='10';
const path=require('path'),fs=require('fs'),os=require('os');
const circ=path.resolve(process.argv[2],'prototypes/02-combat/circular');
const {createCoordinator}=require(circ+'/coordinator');const {openJournal}=require(circ+'/journal');
const {createWorkerRuntime}=require(circ+'/worker-runtime');const {SHARDS}=require(circ+'/scale');
const {DatabaseSync}=require('node:sqlite');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'r2-'));const settings={mode:'circular',seed:4242,dropSeats:[0,1,2,3],radiation:'uniform-matched-v1',deployment:{version:1,rooksPerPilot:2,unload:'sequential'}};
 let journal=openJournal(path.join(dir,'j.sqlite'));let rt=SHARDS.map(shard=>createWorkerRuntime({shard}));
 let c=createCoordinator({directory:dir,journal,requestWorker:async(s,m,p)=>rt[s][m](p),cargo:{}});
 await c.start(JSON.parse(JSON.stringify(settings)));
 let sizes=[],vt=[];
 for(let i=0;i<30;i++){if(i%3===0)c.enqueue({type:'order',unit:i%12,angle:i/10,ctl:i%4,team:i%2});await c.step({seats:[0,1,2,3]});const m=c.lastStepMetrics();sizes.push(m.proposalBytes);vt.push(m.validateCheckpointsMs);}
 const before=c.current();
 const db=new DatabaseSync(path.join(dir,'coordinator.sqlite'));const st=db.prepare("SELECT status,COUNT(*) n FROM physics_commands GROUP BY status").all();db.close();
 console.log('mode',process.env.AMANN_RECORDER,'proposal bytes',sizes[29],'validate ms per tick',vt.map(v=>v>0.2?'V':'.').join(''),'commands',JSON.stringify(st));
 c.close();journal.close();
 // "crash": fresh coordinator, fresh workers, same folder
 journal=openJournal(path.join(dir,'j.sqlite'));rt=SHARDS.map(shard=>createWorkerRuntime({shard}));
 c=createCoordinator({directory:dir,journal,requestWorker:async(s,m,p)=>rt[s][m](p),cargo:{}});
 const r=await c.start(JSON.parse(JSON.stringify(settings)));
 console.log('recovered at tick',r.tick,'(was',before.tick+')','same state',(P=>P.canonical({g:r.global,d:r.deferred,c:r.checkpoints})===P.canonical({g:before.global,d:before.deferred,c:before.checkpoints}))(require(circ+'/protocol')));
 for(let i=0;i<5;i++)await c.step({seats:[0,1,2,3]});console.log('stepped on to tick',c.currentTick());
 c.close();journal.close();fs.rmSync(dir,{recursive:true,force:true});
})().catch(e=>{console.error('ERR',e.code||e);process.exit(1);});
