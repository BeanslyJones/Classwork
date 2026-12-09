// What a flood of commands costs per tick. Usage: node cmd-bench.cjs <circular-dir> <commands per tick> [ticks]
const path=require('path'),fs=require('fs'),os=require('os');
const circ=path.resolve(process.argv[2]),K=+process.argv[3]||0,T=+process.argv[4]||200;
const {createCoordinator}=require(path.join(circ,'coordinator')),{openJournal}=require(path.join(circ,'journal')),{createWorkerRuntime}=require(path.join(circ,'worker-runtime'));
(async()=>{const d=fs.mkdtempSync(path.join(process.argv[5]||os.tmpdir(),'cb-'));const j=openJournal(path.join(d,'journal.sqlite'));const rt=[0,1].map(s=>createWorkerRuntime({shard:s}));
 const c=createCoordinator({directory:d,journal:j,requestWorker:async(s,m,p)=>rt[s][m](p),cargo:{prepare:async()=>{},decide:async()=>{}},proposalRing:5});
 await c.start({mode:'circular',seed:4242,dropSeats:[0,1],radiation:'uniform-matched-v1',overrides:{tickRate:30}});
 const enq=[],stp=[];
 for(let t=0;t<T;t++){const a=process.hrtime.bigint();for(let i=0;i<K;i++)c.enqueue({type:'order',ctl:i&1,unit:i&1,angle:(i*0.37+t)%6.28});const b=process.hrtime.bigint();await c.step({seats:[0,1]});const e=process.hrtime.bigint();enq.push(Number(b-a)/1e6);stp.push(Number(e-b)/1e6)}
 const med=a=>{a=[...a].sort((x,y)=>x-y);return a[a.length>>1]};
 console.log(`${String(K).padStart(5)} cmds/tick: accepting them ${med(enq).toFixed(2).padStart(8)} ms, tick ${med(stp).toFixed(2).padStart(6)} ms, total ${(med(enq)+med(stp)).toFixed(2).padStart(8)} ms`);
 c.close();j.close();fs.rmSync(d,{recursive:true,force:true})})();
