// Spray vs bubble metrics: spray = cells whose main gas has 2 or fewer of its 8 neighbours sharing it; bubbles = connected regions of one
// main gas that are NOT part of that gas's home band (pockets), with their sizes.
module.exports=function metrics(b){const NX=b.NX,NY=b.NY,N=NX*NY,dom=new Int8Array(N);
 for(let i=0;i<N;i++){let a=0;for(let g=1;g<4;g++)if(b.d[g][i]>b.d[a][i])a=g;dom[i]=a;}
 let spray=0;for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){let same=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const jj=j+dj;if(jj<0||jj>=NY)continue;if(dom[jj*NX+((i+di)%NX+NX)%NX]===dom[j*NX+i])same++;}if(same<=2)spray++;}
 const lab=new Int32Array(N).fill(-1),sizes=[];
 for(let s=0;s<N;s++){if(lab[s]>=0)continue;const g=dom[s],st=[s];lab[s]=s;let n=0,home=0;while(st.length){const k=st.pop();n++;if(b.homeGas(Math.floor(k/NX))===g)home++;const x=k%NX,y=Math.floor(k/NX);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const yy=y+dy;if(yy<0||yy>=NY)continue;const q=yy*NX+((x+dx)%NX+NX)%NX;if(lab[q]<0&&dom[q]===g){lab[q]=s;st.push(q);}}}
  if(home<n*0.5&&n>=4)sizes.push(n);}
 sizes.sort((a,b)=>b-a);const mean=sizes.length?sizes.reduce((a,x)=>a+x,0)/sizes.length:0;
 return {spray:spray/N,bubbles:sizes.length,meanBubble:mean,bigBubbles:sizes.filter(x=>x>=60).length,largest:sizes[0]||0};};
