// Audit: do the three weather levels agree? GLOBAL (exact, from the sky's keyframe) -> REGIONAL (baked grid, blended between keyframes)
// -> LOCAL (regional read at a nudged point). Checked on the calm default sky and on the stirred sky (rotation + Coriolis + storms).
const W=process.argv[2],G=require(W+'/global.js'),F=require(W+'/field.js'),R=require(W+'/rng.js');
function audit(label,over){
  const s=new G.Sim(42,over),S=s.T.worldSize,L=F.layout(S,4,32),KFEVERY=5;
  for(let i=0;i<1200;i++)s.step();
  const kfs=[];for(let k=0;k<6;k++){kfs.push(s.keyframe());for(let i=0;i<KFEVERY;i++)s.step();}
  const bake=kf=>{const m=new Map();return(rx,ry)=>{const key=rx+','+ry;if(!m.has(key))m.set(key,F.bakeRegion(kf,rx,ry,L));return m.get(key);};};
  const bakes=kfs.map(bake);
  const regionOf=(x,y)=>[Math.min(3,Math.floor(x/L.regionSize)),Math.min(3,Math.floor(y/L.regionSize))];
  const out=new Array(12).fill(0);
  let n=0,mis=0,misFar=0,border=0,borderJump=0,flips=0,flipsFar=0,steps=0;const seamDist=(kf,x,y)=>{const g=F.exactGas(kf,x,y);for(let r=1;r<=4;r++)for(let a=0;a<8;a++){const xx=x+Math.cos(a*0.785)*r*L.cell,yy=y+Math.sin(a*0.785)*r*L.cell;if(F.exactGas(kf,(xx+S)%S,(yy+S)%S)!==g)return r;}return 99;};
  // 1) regional vs global at keyframe times
  for(let k=0;k<5;k++)for(let i=0;i<4000;i++){
    const x=R.hash32(9,k,i,1)/4294967296*S,y=R.hash32(9,k,i,2)/4294967296*S,[rx,ry]=regionOf(x,y),gA=bakes[k](rx,ry);
    F.sampleRegion(gA,gA,0,L,rx,ry,x,y,out);n++;
    if(out[0]!==F.exactGas(kfs[k],x,y)){mis++;if(seamDist(kfs[k],x,y)>2)misFar++;}
  }
  // 2) continuity across region borders (a hair either side)
  for(let i=0;i<3000;i++){const b=(1+i%3)*L.regionSize,y=R.hash32(7,i,0,3)/4294967296*S,[r1]=regionOf(b-0.01,y),[r2]=regionOf(b+0.01,y),ry=regionOf(b,y)[1];
    F.sampleRegion(bakes[0](r1,ry),bakes[0](r1,ry),0,L,r1,ry,b-0.01,y,out);const a=out[0],pa=out[8];
    F.sampleRegion(bakes[0](r2,ry),bakes[0](r2,ry),0,L,r2,ry,b+0.01,y,out);border++;if(out[0]!==a||Math.abs(out[8]-pa)>0.02)borderJump++;}
  // 3) time: walk between two keyframes in 20 small steps; count gas flips away from seams
  for(let i=0;i<1500;i++){const x=R.hash32(5,i,0,1)/4294967296*S,y=R.hash32(5,i,0,2)/4294967296*S,[rx,ry]=regionOf(x,y);let prev=-1;
    for(let t=0;t<=20;t++){F.sampleRegion(bakes[1](rx,ry),bakes[2](rx,ry),t/20,L,rx,ry,x,y,out);if(prev>=0&&out[0]!==prev){flips++;if(Math.min(seamDist(kfs[1],x,y),seamDist(kfs[2],x,y))>2)flipsFar++;}prev=out[0];steps++;}}
  // 4) local: displacement never exceeds D, and how fast the sky moves per keyframe vs the grid cell
  const D=24;let maxd=0;const w=[0,0];for(let i=0;i<5000;i++){F.warp(11,R.hash32(3,i,0,1)/4294967296*S,R.hash32(3,i,0,2)/4294967296*S,i,D,90,600,w);maxd=Math.max(maxd,Math.hypot(w[0],w[1]));}
  let maxMove=0;for(let j=0;j<s.parcels.length;j++){const a=kfs[1].p.slice(j*6,j*6+6),b=kfs[2].p.slice(j*6,j*6+6);let dx=Math.abs(b[1]-a[1]),dy=Math.abs(b[2]-a[2]);dx=Math.min(dx,S-dx);dy=Math.min(dy,S-dy);maxMove=Math.max(maxMove,Math.hypot(dx,dy));}
  // 5) cost
  let t0=process.hrtime.bigint();for(let rx=0;rx<4;rx++)for(let ry=0;ry<4;ry++)F.bakeRegion(kfs[3],rx,ry,L);const bakeAll=Number(process.hrtime.bigint()-t0)/1e6;
  const gA=bakes[3](1,1);t0=process.hrtime.bigint();for(let i=0;i<200000;i++)F.sampleRegion(gA,gA,0.5,L,1,1,L.regionSize*1.5,L.regionSize*1.5,out);const us=Number(process.hrtime.bigint()-t0)/1e3/200000;
  console.log(`\n== ${label}`);
  console.log(`regional vs global: ${(mis/n*100).toFixed(2)}% differ; ${(misFar/n*100).toFixed(3)}% differ more than 2 cells from a seam`);
  console.log(`region borders: ${borderJump} jumps in ${border} checks`);
  console.log(`time between keyframes: ${(flips/steps*100).toFixed(2)}% of steps flip gas; ${flipsFar} flips away from seams`);
  console.log(`local nudge: max ${maxd.toFixed(1)} units (limit ${D}); fastest parcel moves ${maxMove.toFixed(1)} units per keyframe (cell ${L.cell.toFixed(1)})`);
  console.log(`cost: bake whole sky ${bakeAll.toFixed(1)} ms; one sample ${us.toFixed(3)} us`);
}
audit('calm default sky',{});
audit('stirred: rotation -25, Coriolis 0.05, 4 storms, bands',{rotation:-25,coriolis:0.05,vortexCount:4,differential:0.6,bands:2});
audit('fast: rotation -80, Coriolis 0.2, 8 storms',{rotation:-80,coriolis:0.2,vortexCount:8,differential:1.6,bands:3});
