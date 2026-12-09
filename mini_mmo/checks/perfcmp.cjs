const f=process.argv[2];const j=require(f);
const s=j.server;const med=a=>{a=a.filter(x=>typeof x==='number').sort((x,y)=>x-y);return a.length?+a[Math.floor(a.length/2)].toFixed(2):null};
const p95=a=>{a=a.filter(x=>typeof x==='number').sort((x,y)=>x-y);return a.length?+a[Math.floor(a.length*0.95)].toFixed(2):null};
console.log(f.slice(0,8),'samples',s.length,'mode',s[s.length-1].tickMode,'ships',med(s.map(x=>x.ships)));
for(const k of ['stepMs','stepMean','stepMax','ticksPerSec'])console.log(k,med(s.map(x=>x[k])),'p95',p95(s.map(x=>x[k])));
const keys={};for(const x of s){const st=x.stages||x.durableStages||{};for(const k in st)(keys[k]=keys[k]||[]).push(st[k]);}
const rows=Object.entries(keys).map(([k,v])=>[k,med(v),p95(v),v.length]).sort((a,b)=>b[1]-a[1]).slice(0,22);for(const r of rows)console.log(' ',r.join('  '));
console.log('client fps',med(j.client.map(c=>c.fps)),'snapshotHz',med(j.client.map(c=>c.snapshotHz)));
console.log('server keys sample',Object.keys(s[s.length-1]).join(','));
