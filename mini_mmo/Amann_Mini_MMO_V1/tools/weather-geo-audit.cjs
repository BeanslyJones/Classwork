// Audit the spherical planet model's three levels: PLANET (storm centres on the sphere) -> REGIONAL (lattice over the globe)
// -> LOCAL (per-tile 3x3 fields, quantised). Agreement, tile-edge continuity, pole crossing, smoothness in time, cost.
const M=require(process.argv[2]+'/geo/model.js'),R=require(process.argv[2]+'/rng.js');
const g=M.topology(1000,{}),effects=new Map(),seed=4242;
const frameAt=t=>M.regionFrame(g,M.planetAt(seed,t),t,effects);
const f0=frameAt(600000),zoneOf=v=>{let z=0;for(let k=1;k<4;k++)if(v[k]>v[z])z=k;return 'ABCD'[z];};
const tiles=new Map(),tileVals=(f,id)=>{const key=f.now+':'+id;if(!tiles.has(key))tiles.set(key,M.tileFields(g,f,id,effects));return tiles.get(key);};
let n=0,agree=0,near=0;
for(let i=0;i<6000;i++){const gx=R.hash32(1,i,0,1)/4294967296*g.cols,gy=R.hash32(1,i,0,2)/4294967296*g.rows;const id=Math.floor(gy)*g.cols+Math.floor(gx);
  const local=M.sampleTile(tileVals(f0,id),gx-Math.floor(gx),gy-Math.floor(gy)).zone,reg=zoneOf(M.coarseSample(g,f0,gx,gy));n++;if(local===reg)agree++;else{const v=M.coarseSample(g,f0,gx,gy).slice(0,4).sort((a,b)=>b-a);if(v[0]-v[1]<0.06)near++;}}
// tile edges: east edge of a tile vs west edge of its neighbour, same point
let edges=0,edgeJump=0;for(let i=0;i<3000;i++){const tx=i%g.cols,ty=(i*7)%g.rows,v=(R.hash32(2,i,0,0)/4294967296);const A=ty*g.cols+tx,B=ty*g.cols+(tx+1)%g.cols;
  const a=M.sampleTile(tileVals(f0,A),1,v),b=M.sampleTile(tileVals(f0,B),0,v);edges++;if(a.zone!==b.zone||Math.abs(a.pressure-b.pressure)>0.04)edgeJump++;}
// poles: walking north over the pole lands half a turn round; normalize must agree from both sides
let poleOk=0;for(let x=0;x<g.cols;x++){const [ax,ay]=M.normalize(g,x+0.5,-0.25),[bx,by]=M.normalize(g,x+0.5+g.cols/2,0.25);if(Math.abs(ax-bx)<1e-9&&Math.abs(ay-by)<1e-9)poleOk++;}
// time: zone changes per second at fixed points over 10 minutes, and whether any point flickers back and forth within 2 seconds
let changes=0,flicker=0,pts=400,secs=600;for(let i=0;i<pts;i++){const gx=R.hash32(4,i,0,1)/4294967296*g.cols,gy=R.hash32(4,i,0,2)/4294967296*g.rows;let hist=[];
  for(let s=0;s<secs;s+=1){const z=zoneOf(M.coarseSample(g,frameAt(600000+s*1000),gx,gy));if(hist.length&&z!==hist[hist.length-1]){changes++;if(hist.length>=2&&z===hist[hist.length-2]&&hist.length>1)flicker++;}hist.push(z);}}
let t0=process.hrtime.bigint();for(let i=0;i<50;i++)frameAt(600000+i*750);const frameMs=Number(process.hrtime.bigint()-t0)/1e6/50;
t0=process.hrtime.bigint();for(let i=0;i<g.cols*g.rows;i++)M.tileFields(g,f0,i,effects);const allTilesMs=Number(process.hrtime.bigint()-t0)/1e6;
console.log(`planet grid ${g.cols} x ${g.rows} tiles, regions ${g.rx} x ${g.ry}`);
console.log(`local tile zone vs regional zone: ${(agree/n*100).toFixed(2)}% agree; of the rest ${near} of ${n-agree} are near-ties (two zones within 0.06)`);
console.log(`tile edges: ${edgeJump} jumps in ${edges} checks`);
console.log(`pole crossing consistent for ${poleOk} of ${g.cols} longitudes`);
console.log(`time: ${(changes/pts/secs*60).toFixed(2)} zone changes per point per minute; ${flicker} back-and-forth flickers`);
console.log(`cost: regional frame ${frameMs.toFixed(2)} ms; all ${g.cols*g.rows} tiles ${allTilesMs.toFixed(1)} ms`);
