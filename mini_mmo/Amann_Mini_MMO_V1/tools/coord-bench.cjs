'use strict';
// Drives the real coordinator + two real in-process worker runtimes. Usage:
//   node coord-bench.cjs <circular-dir> <ticks> [dataDir]
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const circ=path.resolve(process.argv[2]),N=+process.argv[3]||300;
const dir=fs.mkdtempSync(path.join(process.argv[4]||os.tmpdir(),'cbench-'));
const {createCoordinator}=require(path.join(circ,'coordinator'));
const {openJournal}=require(path.join(circ,'journal'));
const {createWorkerRuntime}=require(path.join(circ,'worker-runtime'));
(async()=>{
  const journal=openJournal(path.join(dir,'journal.sqlite'));
  const rt=[0,1].map(shard=>createWorkerRuntime({shard}));
  const cargo={prepare:async()=>{throw Error('no cargo')},decide:async()=>{throw Error('no cargo')}};
  const c=createCoordinator({directory:dir,journal,requestWorker:async(s,m,p)=>rt[s][m](p),cargo});
  await c.start({mode:'circular',seed:4242,dropSeats:[0,1],radiation:'uniform-matched-v1',overrides:{tickRate:30}});
  const wall=[],M=[],maint=[];
  for(let i=0;i<N;i++){const t=process.hrtime.bigint();await c.step({seats:[0,1]});wall.push(Number(process.hrtime.bigint()-t)/1e6);M.push(c.lastStepMetrics?c.lastStepMetrics():null);if(c.maintenance){const m=c.maintenance();if(m)maint.push(m)}}
  const med=a=>{a=[...a].sort((x,y)=>x-y);return a[a.length>>1]};
  const seg=(a,i,j)=>med(a.slice(i,j)).toFixed(1);
  console.log('ticks',N,'| wall ms median by fifth:',[0,1,2,3,4].map(k=>seg(wall,k*N/5|0,(k+1)*N/5|0)).join(' / '));
  const ms=M.filter(Boolean);if(ms.length){console.log('proposalBytes',med(ms.map(x=>x.proposalBytes)));
    for(const k of Object.keys(ms[0]).filter(k=>k.endsWith('Ms')))console.log('  '+k.padEnd(26),med(ms.map(x=>x[k])).toFixed(2),'(last fifth',med(ms.slice(-N/5|0).map(x=>x[k])).toFixed(2)+')')}
  else console.log('(no per-stage metrics in this build)');
  const p95=a=>{a=[...a].sort((x,y)=>x-y);return a[Math.floor(a.length*.95)]};if(ms.length)console.log('  p95 proposalWrite',p95(ms.map(x=>x.proposalWriteMs)).toFixed(2),'ringPrune',p95(ms.map(x=>x.ringPruneMs)).toFixed(2),'totalMs',p95(ms.map(x=>x.totalMs)).toFixed(2));
  if(maint.length){const by={};for(const m of maint)(by[m.task]=by[m.task]||[]).push(m.ms);for(const [k,v] of Object.entries(by)){v.sort((a,b)=>a-b);console.log('  maintenance',k.padEnd(6),'runs',v.length,'median',v[v.length>>1].toFixed(2),'p95',v[Math.floor(v.length*.95)].toFixed(2),'max',v[v.length-1].toFixed(2),'ms')}}const sz=f=>{try{return (fs.statSync(path.join(dir,f)).size/1048576).toFixed(1)}catch{return '0'}};console.log('disk MB after',N,'ticks: coordinator',sz('coordinator.sqlite'),'+wal',sz('coordinator.sqlite-wal'),'| journal',sz('journal.sqlite'),'+wal',sz('journal.sqlite-wal'));c.close();journal.close();fs.rmSync(dir,{recursive:true,force:true});
})().catch(e=>{console.error(e);process.exit(1)});
