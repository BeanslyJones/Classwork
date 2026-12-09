process.env.AMANN_RECORDER='shadow';process.env.AMANN_RECORDER_EVERY_TICKS='5';process.env.AMANN_MAX_SEATS='8';
const path=require('path'),fs=require('fs'),os=require('os');
const circ=path.resolve(process.argv[2],'prototypes/02-combat/circular');
const {createCoordinator}=require(circ+'/coordinator');const {openJournal}=require(circ+'/journal');
const {createWorkerRuntime}=require(circ+'/worker-runtime');const {SHARDS}=require(circ+'/scale');
const {openRecorder}=require(circ+'/recorder');const REC=require(circ+'/recorder-config');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'r1-'));const journal=openJournal(path.join(dir,'j.sqlite'));
 const rec=openRecorder(path.join(dir,'recorder.sqlite'),{keep:3});
 const rt=SHARDS.map(shard=>createWorkerRuntime({shard}));
 const requestWorker=async(s,m,p)=>{const r=rt[s][m](p);if(m==='calculate'){const c=r.ok&&r.result.checkpoint;if(c&&REC.isPoint(c.cursor.tick))rec.acceptSlice({roundId:c.cursor.roundId,tick:c.cursor.tick,shard:s,checkpoint:c});}return r;};
 const onCommitted=({p,commands})=>rec.acceptTick({v:1,roundId:p.roundId,tick:p.tick,commands:commands.map(c=>JSON.parse(c.record)),inputHashes:p.inputHashes,point:REC.isPoint(p.tick)?{hashes:p.checkpoints.map(c=>c.dataHash),settings:p.settings}:null},1);
 const c=createCoordinator({directory:dir,journal,requestWorker,cargo:{},onCommitted});
 const seats=[0,1,2,3];
 await c.start({mode:'circular',seed:4242,dropSeats:seats,radiation:'uniform-matched-v1',deployment:{version:1,rooksPerPilot:2,unload:'sequential'}});
 for(let i=0;i<23;i++){await c.step({seats});if(i%7===6)console.log('flush',JSON.stringify((({verified,failed,missing,restorePoint,points,pointAgeTicks,verifyMsLast,lastError})=>({verified,failed,missing,restorePoint:restorePoint&&restorePoint.tick,points,pointAgeTicks,verifyMsLast,lastError}))(rec.flush())));}
 const s=rec.flush();console.log('final verified',s.verified,'failed',s.failed,'missing',s.missing,'points kept',s.points,'restore tick',s.restorePoint.tick,'unmatched',s.slicesUnmatched);
 // tamper check: a slice whose hash does not match the conductor's record must fail
 const bad=openRecorder(path.join(dir,'bad.sqlite'));const w=c.current();
 bad.acceptTick({v:1,roundId:w.roundId,tick:5,commands:[],inputHashes:[],point:{hashes:['x'.repeat(64),'y'.repeat(64)],settings:w.settings}},1);
 bad.acceptSlice({roundId:w.roundId,tick:5,shard:0,checkpoint:{dataHash:'z'}});bad.acceptSlice({roundId:w.roundId,tick:5,shard:1,checkpoint:{dataHash:'z'}});
 const b=bad.flush();console.log('tamper: verified',b.verified,'failed',b.failed,b.lastError);
 try{bad.acceptTick({v:1,roundId:'r',tick:6,commands:[],inputHashes:[],point:null},2);bad.acceptTick({v:1,roundId:'r',tick:7,commands:[],inputHashes:[],point:null},1);console.log('fence: NOT refused');}catch(e){console.log('fence: old epoch refused',e.code);}
 c.close();journal.close();rec.close();bad.close();fs.rmSync(dir,{recursive:true,force:true});
})().catch(e=>{console.error('ERR',e);process.exit(1);});
