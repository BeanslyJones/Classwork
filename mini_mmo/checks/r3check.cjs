process.env.AMANN_RECORDER=process.argv[3]||'on';process.env.AMANN_RECORDER_EVERY_TICKS='5';process.env.AMANN_FRAME_CHECK_EVERY='10';
const path=require('path'),fs=require('fs'),os=require('os');const assert=require('assert');
const circ=path.resolve(process.argv[2],'prototypes/02-combat/circular');
const {openCargoStore}=require(circ+'/cargo-store'),{openJournal}=require(circ+'/journal'),{createCoordinator}=require(circ+'/coordinator'),{createWorkerRuntime}=require(circ+'/worker-runtime');
const {openRecorder}=require(circ+'/recorder');const REC=require(circ+'/recorder-config');const {SHARDS}=require(circ+'/scale');
const settings={mode:'circular',seed:73,dropSeats:[0,1],radiation:'uniform-matched-v1',deployment:{version:1,rooksPerPilot:3,unload:'timed'},mining:{version:1}};
const S={role:'supervisor',senderId:'S',authorityEpoch:0};
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'r3-'));let store=openCargoStore(path.join(dir,'cargo.sqlite'));
const rec=openRecorder(path.join(dir,'recorder.sqlite'),{keep:3});
function make(){
 const journal=openJournal(path.join(dir,'journal.sqlite'));let epoch=1;
 const workers=SHARDS.map(shard=>createWorkerRuntime({shard}));
 const ctx=()=>({role:'conductor',senderId:'C',authorityEpoch:epoch});
 const cargo={bootstrap:f=>store.bootstrap(f,S),snapshot:q=>store.snapshot(q,ctx()),prepare:t=>store.prepare(t,ctx()),decide:d=>store.decide(d,ctx())};
 const requestWorker=async(s,m,p)=>{const r=workers[s][m](p);if(m==='calculate'){const c=r.ok&&r.result.checkpoint;if(c&&REC.isPoint(c.cursor.tick))rec.acceptSlice({roundId:c.cursor.roundId,tick:c.cursor.tick,shard:s,checkpoint:c});}return r;};
 const c=createCoordinator({directory:dir,journal,cargo,requestWorker,
  onCommitted:({p,commands})=>rec.acceptTick({v:1,roundId:p.roundId,tick:p.tick,commands:commands.map(x=>JSON.parse(x.record)),inputHashes:p.inputHashes,point:REC.isPoint(p.tick)?{hashes:p.checkpoints.map(x=>x.dataHash),settings:p.settings,state:{global:p.global,deferred:p.deferred}}:null},epoch),
  onEpochChange:async next=>{let cur=store.health(S).result.authority.epoch;for(let e=cur+1;e<=next;e++)assert.equal(store.activate({v:1,partitionId:'cargo-1',senderId:'C',previousEpoch:e-1,newEpoch:e},S).ok,true);epoch=next;}});
 return {c,journal};
}
const total=c=>{const a=c.current().economy.assets;return a.filter(x=>x.kind==='hold').reduce((n,h)=>n+h.quantity,0)+a.filter(x=>x.kind==='crystal').reduce((n,x)=>n+x.quantity,0);};
const mined=c=>c.current().economy.assets.filter(x=>x.kind==='hold').reduce((n,h)=>n+h.quantity,0);
(async()=>{
 let {c,journal}=make();await c.start(JSON.parse(JSON.stringify(settings)));
 let econTicks=0,ms=[];
 for(let i=0;i<32;i++){await c.step({seats:[0,1]});const m=c.lastStepMetrics();if(m.cargoPrepareMs!==undefined)econTicks++;ms.push(m.totalMs);}
 rec.flush();
 const tickBefore=c.currentTick(),minedBefore=mined(c);
 console.log('mode',REC.MODE,'ran to tick',tickBefore,'value ticks',econTicks,'of 32; mined so far',minedBefore,'total',total(c),'| recorder',JSON.stringify((({verified,failed,missing,restorePoint})=>({verified,failed,missing,point:restorePoint&&restorePoint.tick}))(rec.status())));
 assert.equal(total(c),600);
 // crash: conductor, journal and workers gone; cargo store reopened from disk
 c.close();journal.close();store.close();store=openCargoStore(path.join(dir,'cargo.sqlite'));
 ({c,journal}=make());const r=await c.start(JSON.parse(JSON.stringify(settings)));
 console.log('recovered to tick',r.tick,'(crash at',tickBefore+'); mined value after recovery',mined(c),'(before crash',minedBefore+'), total',total(c));
 assert.equal(total(c),600);assert.ok(mined(c)>=minedBefore,'value rolled back');
 for(let i=0;i<25;i++)await c.step({seats:[0,1]});rec.flush();
 const s=rec.status();console.log('after 25 more ticks: tick',c.currentTick(),'mined',mined(c),'total',total(c),'| recorder verified',s.verified,'failed',s.failed,'missing',s.missing,'point',s.restorePoint.tick,'epoch',s.epoch);
 assert.equal(total(c),600);assert.equal(s.failed,0);
 c.close();journal.close();store.close();rec.close();fs.rmSync(dir,{recursive:true,force:true});console.log('PASS');
})().catch(e=>{console.error('FAIL',e.code||e);process.exit(1);});
