'use strict';
// The rad map: which radiation is where, as shapes. Same for everyone, answered with whole-number maths, small to send.
const test=require('node:test'),assert=require('node:assert/strict');
const B=require('../shared/wx/bands.js'),R=require('../shared/wx/rad-map.js');
const sim=(()=>{const s=new B.Bands(42);for(let i=0;i<600;i++)s.step();return s;})();
test('everyone gets the same map: same weather gives the same bytes, and a decoded copy answers identically',()=>{
 const t=new B.Bands(42);for(let i=0;i<600;i++)t.step();
 const a=Buffer.from(R.encode(R.build(sim))),b=Buffer.from(R.encode(R.build(t)));assert.ok(a.equals(b),'same bytes');
 const m=R.build(sim),d=R.decode(R.encode(m));
 for(let k=0;k<20000;k++){const x=(k*7.31)%256,y=(k*3.17)%128;assert.equal(R.radAt(d,x,y),R.radAt(m,x,y));}
});
test('the answer depends only on the whole-number position: any two points in the same 1/16 cell agree; the date line wraps',()=>{
 const m=R.build(sim);
 for(let k=0;k<5000;k++){const qx=(k*37)%4096,qy=(k*13)%2032,x=qx/16,y=qy/16;
  assert.equal(R.radAt(m,x+0.001,y+0.001),R.radAt(m,x+0.06,y+0.06));assert.equal(R.radAt(m,x,y),R.radAt(m,x+256,y),'wraps east-west');}
});
test('the map matches the weather: where one radiation clearly leads, the map says that radiation',()=>{
 const m=R.build(sim);let clear=0,ok=0;
 for(let j=2;j<126;j++)for(let i=0;i<256;i++){const sh=sim.sample(i,j).shares,o=sh.map((v,g)=>[v,g]).sort((a,b)=>b[0]-a[0]);if(o[0][0]-o[1][0]<0.3)continue;clear++;if(R.radAt(m,i,j)===o[0][1])ok++;}
 assert.ok(ok/clear>0.95,'agreement '+(ok/clear*100).toFixed(1)+'%');
});
test('small and quick: under 12 KB a map, under 100 ms to build, a lookup well under a microsecond on average',()=>{
 let t=Date.now();const m=R.build(sim);const build=Date.now()-t;const bytes=R.encode(m).byteLength;
 t=process.hrtime.bigint();let s=0;for(let k=0;k<100000;k++)s+=R.radAt(m,(k*7.13)%256,(k*3.71)%128);const us=Number(process.hrtime.bigint()-t)/1e3/1e5;
 assert.ok(bytes<12288,'bytes '+bytes);assert.ok(build<100,'build ms '+build);assert.ok(us<1,'lookup us '+us.toFixed(3));
});
// ---- build 32: moving shapes
const moving=(()=>{const s=new B.Bands(42);for(let i=0;i<600;i++)s.step();const a=R.build(s,{tick0:160,swapTick:176});s.step();const b=R.build(s,{tick0:176,swapTick:192});return {a,b};})();
test('moving shapes: two clients at different frame rates get the same rad at every tick they both see; the server too',()=>{
 const {a}=moving,fast=R.decode(R.encode(a)),slow=R.decode(R.encode(a)),server=a;
 for(let t=160;t<176;t++){ // fast client asks every tick, slow client every 4th; the server judges every tick
  for(let k=0;k<3000;k++){const x=(k*7.31+t)%256,y=4+(k*3.17)%120,s=R.radAt(server,x,y,t);assert.equal(R.radAt(fast,x,y,t),s);if(t%4===0)assert.equal(R.radAt(slow,x,y,t),s);}}
 assert.ok(a.rings.some(r=>r.mv.some(v=>v!==0)),'the shapes do move');
 let moved=0;for(let k=0;k<20000;k++){const x=(k*7.31)%256,y=4+(k*3.17)%120;if(R.radAt(a,x,y,160)!==R.radAt(a,x,y,175))moved++;}assert.ok(moved>0,'edges glide within a map');
});
test('drawn = judged at a tick: the even-odd fill of the outline at that tick, in the same gas order, gives radAt',()=>{
 const {a}=moving;for(const t of [160,165,171,175]){const pos=R.at(a,t);
  for(let k=0;k<4000;k++){const px=(k*613)%4096,py=(k*389)%2032;
   // a stand-in for the canvas fill: even-odd crossing count per gas on the outline at tick t (sample at pixel centres, inside the map's grid)
   const odd=[0,0,0,0];a.rings.forEach((r,ri)=>{const p=pos[ri],n=p.length/2;let c=0;for(let i=0,j=n-1;i<n;j=i++){const x1=p[2*j],y1=p[2*j+1],x2=p[2*i],y2=p[2*i+1];if((y1>py)!==(y2>py)){const cr=(x2-x1)*(py-y1)-(px-x1)*(y2-y1);if((cr>0)===(y2>y1))c^=1;}}odd[r.gas]^=c;});
   let fill=-1;for(let g=3;g>=0;g--)if(odd[g])fill=g;assert.equal(R.radAtQ(a,px,py,t),fill);}}
});
test('swap jump: at the swap tick the moving map is closer to the next map than a still map would be',()=>{
 const {a,b}=moving,still2=R.decode(R.encode(a));for(const r of still2.rings)r.mv.fill(0);still2._t=-1; // a copy with no motion
 let jm=0,js=0,n=0;for(let k=0;k<40000;k++){const x=(k*7.31)%256,y=4+(k*3.17)%120,nb=R.radAt(b,x,y,176);n++;if(R.radAt(a,x,y,176)!==nb)jm++;if(R.radAt(still2,x,y,176)!==nb)js++;}
 assert.ok(jm<js*0.7,'moving '+(jm/n*100).toFixed(2)+'% vs still '+(js/n*100).toFixed(2)+'% of points flip at the swap');
 assert.ok(jm/n<0.035,'under 3.5% of points flip at a swap: '+(jm/n*100).toFixed(2)+'%');
});
test('ticks outside the span clamp: before tick0 reads as tick0, at or after swapTick as swapTick (a late map freezes)',()=>{
 const {a}=moving;for(let k=0;k<3000;k++){const x=(k*7.31)%256,y=4+(k*3.17)%120;assert.equal(R.radAt(a,x,y,100),R.radAt(a,x,y,160));assert.equal(R.radAt(a,x,y,500),R.radAt(a,x,y,176));}
});
test('wire format: RAD2 round trip keeps every point and move; a build 31 RAD1 map still reads (as still shapes); junk is refused',()=>{
 const {a}=moving,d=R.decode(R.encode(a));assert.equal(d.tick0,160);assert.equal(d.swapTick,176);
 a.rings.forEach((r,i)=>{assert.deepEqual([...d.rings[i].pts],[...r.pts]);assert.deepEqual([...d.rings[i].mv],[...r.mv]);});
 // hand-made RAD1: one square of bloom
 const buf=new ArrayBuffer(14+3+16),v=new DataView(buf);v.setUint32(0,0x52414431,true);v.setUint32(4,7,true);v.setUint16(8,256,true);v.setUint16(10,128,true);v.setUint16(12,1,true);v.setUint8(14,1);v.setUint16(15,4,true);
 [[160,160],[320,160],[320,320],[160,320]].forEach((p,i)=>{v.setInt16(17+i*4,p[0],true);v.setInt16(19+i*4,p[1],true);});
 const old=R.decode(buf);assert.equal(R.radAt(old,15,15,7),1);assert.equal(R.radAt(old,15,15,99),1);assert.equal(R.radAt(old,30,30,7),-1);
 assert.throws(()=>R.decode(new ArrayBuffer(20)),/not a rad map/);
});
