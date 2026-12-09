// micro-benchmarks of the proposed interior work, on a 12x9 small-craft grid and a 40x20 larger grid
function mk(w,h){const soak=new Float32Array(w*h).fill(0).map((_,i)=>1+(i*7%5)),cond=new Float32Array(w*h).fill(100);return {w,h,soak,cond};}
function trace(g,x0,y0,dx,dy,energy){ // grid line walk, energy loss per tile
  let x=x0,y=y0,steps=0;const n=Math.max(g.w,g.h)*2;
  for(let i=0;i<n&&energy>0;i++){const ix=x|0,iy=y|0;if(ix<0||iy<0||ix>=g.w||iy>=g.h)break;const k=iy*g.w+ix;const s=g.soak[k];g.cond[k]-=Math.min(energy,s*3)*0.1;energy-=s*3;x+=dx;y+=dy;steps++;}
  return steps;}
function heat(g,t,t2,k){ // one conduction step over all tiles
  const {w,h}=g;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let s=0,n=0;if(x>0){s+=t[i-1];n++}if(x<w-1){s+=t[i+1];n++}if(y>0){s+=t[i-w];n++}if(y<h-1){s+=t[i+w];n++}t2[i]=t[i]+k*(s/n-t[i]);}}
function time(label,f,N){f();const t=process.hrtime.bigint();for(let i=0;i<N;i++)f();const us=Number(process.hrtime.bigint()-t)/1000/N;console.log(label.padEnd(46),us.toFixed(2),'µs each');return us;}
for(const [w,h,name] of [[12,9,'small craft 12x9'],[40,20,'cruiser 40x20']]){
  const g=mk(w,h);const t=new Float32Array(w*h).fill(30),t2=new Float32Array(w*h);
  console.log('--',name,'(',w*h,'tiles )');
  const tr=time('ray trace through the grid (one penetrating hit)',()=>trace(g,0,h/2,1,0.2*Math.random()-0.1,200),200000);
  const he=time('heat conduction, one step, every tile',()=>heat(g,t,t2,0.2),50000);
  console.log('  100 penetrating hits per tick  ->',(tr*100/1000).toFixed(3),'ms');
  console.log('  heat at 10 steps/s, 30 awake ships ->',(he*30/1000).toFixed(3),'ms per step (one tick of ~75 ms)');
}
