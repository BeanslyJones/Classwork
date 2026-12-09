const d=JSON.parse(require('fs').readFileSync(process.argv[2],'utf8'));const S=d.server;
const q=(a,p)=>{a=a.filter(Number.isFinite).sort((x,y)=>x-y);return a[Math.floor(p*(a.length-1))];};
// which stages are large on slow ticks vs normal
const slow=S.filter(m=>m.stepMs>100&&m.durableStages),fast=S.filter(m=>m.stepMs<=100&&m.durableStages);
console.log('samples',S.length,'slow(>100ms)',slow.length,'ships',S[S.length-1].ships,'maxStep',Math.max(...S.map(m=>m.stepMs)).toFixed(0));
const keys=Object.keys((slow[0]||fast[0]).durableStages).filter(k=>k.endsWith('Ms')&&k!=='totalMs');
const rows=keys.map(k=>[k,q(slow.map(m=>m.durableStages[k]),.5),q(fast.map(m=>m.durableStages[k]),.5)]).filter(r=>(r[1]||0)>1||(r[2]||0)>1).sort((a,b)=>(b[1]||0)-(a[1]||0));
for(const r of rows.slice(0,12))console.log(r[0].padEnd(28),'slow',r[1],'normal',r[2]);
console.log('maintenance',JSON.stringify(S[S.length-1].maintenance),'intake',JSON.stringify(S[S.length-1].intake));
