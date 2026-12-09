'use strict';
// Crystal storms: deterministic, off-by-default stirring, all four colours, unique drop ids.
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../shared/wx/global.js'),St=require('../shared/wx/storms.js');
const run=(sky,storm,steps)=>{const s=new G.Sim(42,sky),st=new St.Storms(s,storm),evs=[];for(let i=0;i<steps;i++){s.step();evs.push(...st.step());}return {s,st,evs};};
test('same seed and settings give the same storms and the same crystals',()=>{
 const a=run({spin:0.6,vortexCount:4},{relative:1},6000),b=run({spin:0.6,vortexCount:4},{relative:1},6000);
 assert.ok(a.evs.length>0);assert.deepEqual(a.evs,b.evs);assert.equal(a.s.stateHash(),b.s.stateHash());
});
test('stirring is off by default, so the existing sky is unchanged',()=>{
 const a=new G.Sim(7),b=new G.Sim(7,{spin:0,vortexCount:0,gust:0});for(let i=0;i<500;i++){a.step();b.step();}
 assert.equal(a.stateHash(),b.stateHash());
 const c=new G.Sim(7,{spin:0.6});for(let i=0;i<500;i++)c.step();assert.notEqual(a.stateHash(),c.stateHash(),'spin changes the sky');
});
test('with the sky stirred, all four colours drop and every seam kind storms',()=>{
 const {st,evs}=run({spin:0.6,vortexCount:4,gust:0.5},{relative:1},12000);
 assert.ok(st.dropped.every(n=>n>0),'every colour: '+st.dropped);
 assert.ok(evs.some(e=>e.kind==='opposite')&&evs.some(e=>e.kind==='neighbour'));
 const ids=evs.flatMap(e=>e.drops.map(d=>d.id));assert.equal(new Set(ids).size,ids.length,'drop ids are unique (restart cannot double them)');
});
test('handles: opposites off means no opposite storms; a high floor and threshold mean no storms; drops never exceed the cap',()=>{
 assert.ok(!run({spin:0.6,vortexCount:4},{opposites:0,relative:1},6000).evs.some(e=>e.kind==='opposite'));
 assert.equal(run({spin:0.6,vortexCount:4},{pushFloor:60,threshold:2000},6000).evs.length,0);
 assert.ok(run({spin:0.6,vortexCount:4},{relative:1,maxDrops:3},6000).evs.every(e=>e.drops.length<=3));
 assert.throws(()=>new St.Storms(new G.Sim(1),{nope:1}),/unknown storm tunable/);
});
test('a neighbour storm splits drops by winnerShare: 1 means only the winning colour',()=>{
 const {evs}=run({spin:0.6,vortexCount:4},{relative:1,winnerShare:1,opposites:0},8000),win={'cinder+bloom':'cinder','bloom+brine':'bloom','brine+halo':'brine','cinder+halo':'halo'};
 assert.ok(evs.length>0);for(const e of evs)for(const d of e.drops)assert.equal(d.colour,win[e.pair],e.pair);
});
test('planetary rotation: off by default, streams the sky east-west in bands, and stays deterministic',()=>{
 const off=new G.Sim(9),z=new G.Sim(9,{rotation:0});for(let i=0;i<400;i++){off.step();z.step();}assert.equal(off.stateHash(),z.stateHash());
 const a=new G.Sim(9,{rotation:30,differential:1.6}),b=new G.Sim(9,{rotation:30,differential:1.6});for(let i=0;i<400;i++){a.step();b.step();}
 assert.equal(a.stateHash(),b.stateHash());assert.notEqual(a.stateHash(),off.stateHash());
 // mean east-west motion follows the rotation direction
 const mean=s=>s.parcels.reduce((t,p)=>t+p.vx,0)/s.parcels.length;const neg=new G.Sim(9,{rotation:-30,differential:0});for(let i=0;i<400;i++)neg.step();
 const pos=new G.Sim(9,{rotation:30,differential:0});for(let i=0;i<400;i++)pos.step();assert.ok(mean(pos)>5&&mean(neg)<-5,mean(pos)+' '+mean(neg));
});
test('absorbed pockets are shelved: off by default',()=>{assert.equal(St.TUNABLES.pockets.value,0);});
test('Coriolis: off by default; with rotation on, north and south curl opposite ways and storms spin by hemisphere',()=>{
 assert.equal(G.TUNABLES.coriolis.value,0);
 const s=new G.Sim(42,{rotation:-25,coriolis:0.05,vortexCount:6});
 assert.ok(s.coriolisAt(100)*s.coriolisAt(900)<0,'opposite signs in the two hemispheres');assert.ok(Math.abs(s.coriolisAt(500))<1e-9,'zero at the equator');
 for(let i=0;i<10;i++)s.step();
 for(let v=0;v<6;v++){const c=s.vortexAt(v);assert.equal(c.dir,s.coriolisAt(c.y)>=0?1:-1,'storm spins with its hemisphere');}
 const n=new G.Sim(42,{rotation:-25,coriolis:0}),m=new G.Sim(42,{rotation:-25});for(let i=0;i<300;i++){n.step();m.step();}assert.equal(n.stateHash(),m.stateHash());
});
test('stable at the extremes: fastest rotation and strongest Coriolis never blow up, and the sky stays inside the world',()=>{
 for(const o of [{rotation:-80,coriolis:0.2,vortexCount:8},{rotation:80,coriolis:0.2,spin:3,differential:3,bands:8}]){
  const s=new G.Sim(42,o);let mx=0;for(let i=0;i<3000;i++){s.step();for(const p of s.parcels)mx=Math.max(mx,Math.hypot(p.vx,p.vy));}
  assert.ok(mx<400,'max speed '+mx);assert.ok(s.parcels.every(p=>p.x>=0&&p.x<s.T.worldSize&&p.y>=0&&p.y<s.T.worldSize));}
});
