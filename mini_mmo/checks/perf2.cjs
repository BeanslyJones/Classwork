const d=JSON.parse(require('fs').readFileSync(process.argv[2],'utf8'));const S=d.server;
console.log('samples',S.length,'notes',JSON.stringify(d.notes).slice(0,300));
const pick=i=>{const m=S[i],r=m.recorder||{},s=r.status||{};return {i,ships:m.ships,stepMs:m.stepMs,stepMean:m.stepMean,tps:m.ticksPerSec,tick:m.completedTicks,sent:r.send&&r.send.sent,refused:r.send&&r.send.refused,lost:r.send&&r.send.failed,respawns:r.send&&r.send.respawns,ticksIn:s.ticksIn,slicesIn:s.slicesIn,unmatched:s.slicesUnmatched,verified:s.verified,failed:s.failed,missing:s.missing,err:s.lastError,age:s.pointAgeTicks,points:s.points,verMax:s.verifyMsMax,flushMax:s.flushMsMax,pending:s.pendingTicks,statusAge:r.statusAgeMs};};
for(const i of [3,10,Math.floor(S.length/2),S.length-1])console.log(JSON.stringify(pick(i)));
const q=(a,p)=>{a=a.filter(Number.isFinite).sort((x,y)=>x-y);return a[Math.floor(p*(a.length-1))];};
const st=S.map(m=>m.stepMs),tp=S.map(m=>m.ticksPerSec),ag=S.map(m=>m.recorder&&m.recorder.status&&m.recorder.status.pointAgeTicks);
console.log('tick ms median',q(st,.5),'p95',q(st,.95),'ticks/s median',q(tp,.5),'point age median',q(ag,.5),'max',Math.max(...ag.filter(Number.isFinite)));
const k=S[S.length-1].durableStagesMean;console.log(JSON.stringify(Object.fromEntries(Object.entries(k||{}).filter(([a,v])=>a.endsWith('Ms')&&v>0.5).sort((a,b)=>b[1]-a[1]).slice(0,10))));
const dur=(S[S.length-1].completedTicks);console.log('duration ticks',dur);
