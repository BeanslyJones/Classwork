'use strict';
// Jupiter-style bands: no resupply; mixing makes crystal; very low pressure spawns the rarest gas and a storm.
const test=require('node:test'),assert=require('node:assert/strict');
const B=require('../shared/wx/bands.js');
const run=(o,steps)=>{const b=new B.Bands(42,o),ev=[];for(let i=0;i<steps;i++){b.step();ev.push(...b.events);}return {b,ev};};
test('same seed and settings give the same planet',()=>{const a=run({},200),c=run({},200);assert.equal(a.b.stateHash(),c.b.stateHash());});
test('no resupply: with nothing stirring, the bands just flow and nothing is made or lost',()=>{
 const {b,ev}=run({eddyRate:0,jetWobble:0,rollCells:0},300);assert.equal(b.bandPurity(),1);assert.equal(ev.length,0);
 const s=b.totals?b.totals.reduce((a,x)=>a+x,0):0;assert.ok(Math.abs(s/(b.NX*b.NY)-1)<1e-3);});
test('mixing uses gas up into crystal, low pressure spawns the rarest gas with a storm, and the four stay balanced',()=>{
 const {b,ev}=run({},1200);
 assert.ok(ev.some(e=>e.kind==='crystal'),'crystals form');assert.ok(ev.some(e=>e.kind==='storm'),'storms are born');
 const spawn=ev.filter(e=>e.kind==='spawn');assert.ok(spawn.length>0);
 const s=b.totals.reduce((a,x)=>a+x,0);for(const x of b.totals)assert.ok(x/s>0.15&&x/s<0.35,'balanced shares '+b.totals.map(v=>(v/s).toFixed(2)));
 assert.ok(b.bandPurity()>0.6,'bands persist: '+b.bandPurity());assert.ok(b.merges>0,'eddies merge');
});
test('handles: zero reaction makes no crystals; unknown handle is refused',()=>{
 assert.equal(run({reactRate:0},400).ev.filter(e=>e.kind==='crystal').length,0);
 assert.throws(()=>new B.Bands(1,{nope:1}),/unknown band tunable/);
});
test('condensation never makes or loses gas: with reactions and spawns off the planet stays exactly full',()=>{
 const {b}=run({reactRate:0,lowPressure:0.01},200);let s=0;for(let g=0;g<4;g++)for(const v of b.d[g])s+=v;
 assert.ok(Math.abs(s/(b.NX*b.NY)-1)<1e-4,'total '+s/(b.NX*b.NY));for(let g=0;g<4;g++)for(const v of b.d[g])assert.ok(v>-1e-9);
});
test('exposed surface: a thin spray is used up faster than a round bubble of the same gas',()=>{
 const mk=shape=>{const b=new B.Bands(7,{eddyRate:0,jetSpeed:0,drift:0,jetWobble:0,cohesion:0,lowPressure:0.01,reactMix:0.05});
  const j0=Math.floor(b.NY/2),home=b.homeGas(j0),other=(home+2)%4;
  const cells=shape==='spray'?Array.from({length:40},(_,k)=>[10+k*3,j0]):Array.from({length:40},(_,k)=>[60+(k%7),j0-3+Math.floor(k/7)]);
  for(const [i,j] of cells){const idx=j*b.NX+i;for(let g=0;g<4;g++)b.d[g][idx]=g===other?0.7:(g===home?0.3:0);}
  const before=cells.reduce((a,[i,j])=>a+b.d[other][j*b.NX+i],0);b.step();b.step();const after=cells.reduce((a,[i,j])=>a+b.d[other][j*b.NX+i],0);return (before-after)/before;};
 const spray=mk('spray'),bubble=mk('bubble');assert.ok(spray>bubble*1.5,'spray lost '+spray.toFixed(4)+' vs bubble '+bubble.toFixed(4));
});
test('with both rules on, less of the planet is spray and the bands stay crisper',()=>{
 const off=run({exposure:0,cohesion:0,rollCells:0,eddyWander:0},900).b,on=run({rollCells:0,eddyWander:0},900).b,spray=b=>{let s=0;const NX=b.NX,NY=b.NY,dom=i=>{let a=0;for(let g=1;g<4;g++)if(b.d[g][i]>b.d[a][i])a=g;return a;};for(let j=1;j<NY-1;j++)for(let i=0;i<NX;i++){const me=dom(j*NX+i);let same=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;if(dom((j+dj)*NX+((i+di)%NX+NX)%NX)===me)same++;}if(same<=2)s++;}return s/(NX*NY);};
 assert.ok(spray(on)<spray(off),'spray '+spray(on)+' vs '+spray(off));assert.ok(on.bandPurity()>off.bandPurity());
});
test('vertical mixing: rolling cells and wandering storms carry gas across bands without making or losing any',()=>{
 const tot=b=>{let s=0;for(let g=0;g<4;g++)for(const v of b.d[g])s+=v;return s/(b.NX*b.NY);};
 const c=run({rollCells:6,rollStrength:3,reactRate:0,lowPressure:0.01},150).b;assert.ok(Math.abs(tot(c)-1)<1e-4,'total '+tot(c));
 const off=run({rollCells:0,eddyWander:0},900).b,on=run({},900).b;assert.ok(on.bandPurity()<off.bandPurity(),'more mixing across bands: '+on.bandPurity()+' vs '+off.bandPurity());
 assert.ok(on.bandPurity()>0.6,'but the bands persist: '+on.bandPurity());
});
test('zoom detail: deterministic, one layer per halving down to the 25 m floor, keeps the gas that is there',()=>{
 const a=new B.Bands(9),b=new B.Bands(9);for(let i=0;i<60;i++){a.step();b.step();}
 assert.ok(Math.abs(a.cellMeters()-19750)<5,'1,000-mile planet, 256 cells round: about 19.75 km a cell');
 assert.equal(a.detailLayers(16000),0);assert.ok(a.detailLayers(400)>a.detailLayers(1600));assert.ok(a.detailLayers(20)>a.detailLayers(400));
 assert.equal(a.detailLayers(1),a.detailLayers(5),'no layers finer than the 25 m floor');assert.ok(a.cellMeters()/Math.pow(2,a.detailLayers(1)-1)>=25);
 for(const m of [1600,400,20,1.5]){const p=a.sampleDetail(31.7,57.2,m),q=b.sampleDetail(31.7,57.2,m);assert.deepEqual(p,q,'same picture everywhere at '+m+' m/px');}
 // averaged over an area the detail view holds about what the simulation holds there
 let pure=0,det=0,n=0;for(let y=40;y<88;y+=0.37)for(let x=0;x<256;x+=0.53){const s=a.sample(x,y).shares,d=a.sampleDetail(x,y,20).shares;pure+=s[1];det+=d[1];n++;}
 assert.ok(Math.abs(det/n-pure/n)<0.06,'gas kept on average: '+(pure/n).toFixed(3)+' vs '+(det/n).toFixed(3));
});
