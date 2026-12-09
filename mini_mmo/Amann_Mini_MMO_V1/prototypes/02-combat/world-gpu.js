/* Batched WebGL2 world overlays. Presentation only. Canvas is used once to
 * rasterize a glyph atlas; no Canvas drawing is performed per world frame.
 * Implements only the path/transform/text operations used by drawWorld. */
(function(root){
'use strict';
const TAU=Math.PI*2;
function makeRenderer(){
 const canvas=document.createElement('canvas');canvas.id='worldGpu';
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,depth:false,stencil:false});
 if(!gl)return null;
 const vs=`#version 300 es
 precision highp float;
 layout(location=0) in vec4 aGeom;
 layout(location=1) in vec4 aStyle;
 layout(location=2) in vec4 aColor;
 layout(location=3) in vec4 aExtra;
 uniform vec2 uSize;
 out vec2 vLocal;out vec2 vUV;
 flat out vec4 vStyle;flat out vec4 vColor;flat out vec4 vExtra;flat out vec2 vRadius;
 void main(){
  int i=gl_VertexID;vec2 q=vec2((i==0||i==3||i==5)?-1.:1.,(i==0||i==1||i==3)?-1.:1.);
  vec2 p;int kind=int(aStyle.x+.5);vStyle=aStyle;vColor=aColor;vExtra=aExtra;vRadius=aGeom.zw;vUV=q*.5+.5;
  if(kind==3){p=i==0?aGeom.xy:(i==1?aGeom.zw:(i==2?aExtra.xy:aGeom.xy));vLocal=vec2(0.);}
  else {vec2 size=aGeom.zw;if(kind==0)size+=vec2(aStyle.w*.5+1.5);vLocal=q*size;
   if(kind==1){float c=cos(aStyle.y),s=sin(aStyle.y);p=aGeom.xy+vec2(c*vLocal.x-s*vLocal.y,s*vLocal.x+c*vLocal.y);}
   else p=aGeom.xy+vLocal;
  }
  gl_Position=vec4(p/uSize*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 }`;
 const fs=`#version 300 es
 precision highp float;
 in vec2 vLocal;in vec2 vUV;
 flat in vec4 vStyle;flat in vec4 vColor;flat in vec4 vExtra;flat in vec2 vRadius;
 uniform sampler2D uGlyphs;out vec4 frag;
 void main(){
  int kind=int(vStyle.x+.5);float alpha=1.;
  if(kind==0){float radius=vRadius.x,d=length(vLocal),aa=max(fwidth(d),.35);
   if(vStyle.w>0.)alpha=1.-smoothstep(vStyle.w*.5-aa*.5,vStyle.w*.5+aa*.5,abs(d-radius));
   else alpha=1.-smoothstep(radius-aa*.5,radius+aa*.5,d);
   float a=mod(atan(vLocal.y,vLocal.x)-vStyle.y+6.28318530718,6.28318530718);
   if(vStyle.z<6.2831&&a>vStyle.z)discard;
   if(vStyle.w>0.&&vExtra.y>0.&&mod(a*radius,vExtra.y)>vExtra.x)discard;
  }else if(kind==1){float aa=max(fwidth(vLocal.y),.35);alpha=1.-smoothstep(vRadius.y-aa,vRadius.y,abs(vLocal.y));
   if(vExtra.y>0.&&mod(vLocal.x+vRadius.x,vExtra.y)>vExtra.x)discard;
  }else if(kind==2){alpha=texture(uGlyphs,vExtra.zw+vUV/vec2(16.,8.)).a;}
  if(alpha<=.001)discard;frag=vec4(vColor.rgb,vColor.a*alpha);
 }`;
 let program;
 try{program=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s);gl.deleteShader(s);}gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));}
 catch(e){console.warn('GPU world overlays unavailable:',e);return null;}
 const atlas=document.createElement('canvas');atlas.width=768;atlas.height=384;
 const ag=atlas.getContext('2d'),advance=[];ag.font='bold 32px system-ui';ag.fillStyle='white';ag.textBaseline='alphabetic';
 for(let code=32;code<128;code++){ag.fillText(String.fromCharCode(code),(code%16)*48+4,Math.floor(code/16)*48+36);advance[code]=ag.measureText(String.fromCharCode(code)).width;}
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const vao=gl.createVertexArray(),buffer=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(i,1);}
 const uSize=gl.getUniformLocation(program,'uSize');let data=new Float32Array(16*8192),count=0,capacity=0,W=1,H=1,start=0;
 const stats={instances:0,drawCalls:0,ms:0};const colors=new Map();
 function color(value){if(colors.has(value))return colors.get(value);let c;
  if(value[0]==='#'){let h=value.slice(1);if(h.length===3)h=h.split('').map(x=>x+x).join('');c=[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255,1];}
  else if(value.startsWith('hsl')){const p=value.match(/[-\d.]+/g).map(Number),h=((p[0]%360)+360)%360/60,s=p[1]/100,l=p[2]/100,a=p[3]??1,ch=(1-Math.abs(2*l-1))*s,x=ch*(1-Math.abs(h%2-1)),m=l-ch/2;c=([ [ch,x,0],[x,ch,0],[0,ch,x],[0,x,ch],[x,0,ch],[ch,0,x] ][Math.floor(h)]).map(v=>v+m);c.push(a);}
  else if(value.startsWith('rgb')){c=value.match(/[-\d.]+/g).map(Number);c=[c[0]/255,c[1]/255,c[2]/255,c[3]??1];}
  else c=value==='white'?[1,1,1,1]:[0,0,0,1];
  if(colors.size>2048)colors.clear();colors.set(value,c);return c;
 }
 let state,stack,path;
 const defaults=()=>({m:[1,0,0,1,0,0],fillStyle:'#000',strokeStyle:'#000',lineWidth:1,globalAlpha:1,dash:[],font:'10px system-ui',textAlign:'start',textBaseline:'alphabetic',lineJoin:'miter'});
 function point(x,y){const m=state.m;return [m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];}
 function scale(){return Math.hypot(state.m[0],state.m[1]);}
 function emit(g,style,c,extra=[0,0,0,0]){if(count*16+16>data.length){const next=new Float32Array(data.length*2);next.set(data);data=next;}const at=count++*16;data.set(g,at);data.set(style,at+4);data.set([c[0],c[1],c[2],c[3]*state.globalAlpha],at+8);data.set(extra,at+12);}
 function visible(x,y,r){return x+r>=0&&y+r>=0&&x-r<=W&&y-r<=H;}
 function circle(a,fill){if(a.span<=0||!visible(a.x,a.y,a.r+state.lineWidth*scale()))return;const width=fill?0:state.lineWidth*scale(),dash=state.dash.map(v=>v*scale());emit([a.x,a.y,a.r,a.r],[0,a.start,a.span,width],color(fill?state.fillStyle:state.strokeStyle),[dash[0]||0,dash.reduce((s,v)=>s+v,0),0,0]);}
 function line(a,b){const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<.001)return;const width=state.lineWidth*scale(),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;if(Math.max(a[0],b[0])+width<0||Math.min(a[0],b[0])-width>W||Math.max(a[1],b[1])+width<0||Math.min(a[1],b[1])-width>H)return;const dash=state.dash.map(v=>v*scale());emit([x,y,len/2,width/2+0.5],[1,Math.atan2(dy,dx),0,width],color(state.strokeStyle),[dash[0]||0,dash.reduce((s,v)=>s+v,0),0,0]);}
 function polygon(points){points=points.filter((p,i)=>!i||Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])>.00001);if(points.length>1&&Math.hypot(points[0][0]-points.at(-1)[0],points[0][1]-points.at(-1)[1])<.00001)points.pop();if(points.length<3)return;const minx=Math.min(...points.map(p=>p[0])),maxx=Math.max(...points.map(p=>p[0])),miny=Math.min(...points.map(p=>p[1])),maxy=Math.max(...points.map(p=>p[1]));if(maxx<0||maxy<0||minx>W||miny>H)return;
  // Ear clipping keeps concave crystal silhouettes intact.
  let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a[0]*b[1]-a[1]*b[0];}const sign=area>=0?1:-1,ids=points.map((_,i)=>i),c=color(state.fillStyle),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let guard=points.length*points.length;
  while(ids.length>=3&&guard-->0){let found=false;for(let j=0;j<ids.length;j++){const ia=ids[(j+ids.length-1)%ids.length],ib=ids[j],ic=ids[(j+1)%ids.length],a=points[ia],b=points[ib],d=points[ic];if(cross(a,b,d)*sign<=.000001)continue;
   if(ids.some(k=>k!==ia&&k!==ib&&k!==ic&&cross(a,b,points[k])*sign>=0&&cross(b,d,points[k])*sign>=0&&cross(d,a,points[k])*sign>=0))continue;
   emit([a[0],a[1],b[0],b[1]],[3,0,0,0],c,[d[0],d[1],0,0]);ids.splice(j,1);found=true;break;
  }if(!found)break;}
 }
 function paint(fill){const arcs=path.filter(p=>p.type==='arc'),moves=path.filter(p=>p.type==='move');
  if(arcs.length===1&&path.every(p=>['arc','move','close'].includes(p.type))&&moves.length<=1){const a=arcs[0];circle(a,fill);if(!fill&&moves.length&&path.some(p=>p.type==='close')){line(moves[0].p,[a.x+Math.cos(a.start)*a.r,a.y+Math.sin(a.start)*a.r]);line([a.x+Math.cos(a.start+a.span)*a.r,a.y+Math.sin(a.start+a.span)*a.r],moves[0].p);}return;}
  let points=[];const finish=closed=>{if(fill)polygon(points);else{for(let i=1;i<points.length;i++)line(points[i-1],points[i]);if(closed&&points.length>1)line(points.at(-1),points[0]);}points=[];};
  for(const p of path){if(p.type==='move'){finish(false);points=[p.p];}else if(p.type==='line')points.push(p.p);else if(p.type==='close')finish(true);else if(p.type==='arc'){const n=Math.max(4,Math.ceil(p.span*12));for(let i=0;i<=n;i++)points.push([p.x+Math.cos(p.start+p.span*i/n)*p.r,p.y+Math.sin(p.start+p.span*i/n)*p.r]);}}finish(false);
 }
 const ctx={
  save(){stack.push({...state,m:state.m.slice(),dash:state.dash.slice()});},restore(){if(stack.length)state=stack.pop();},
  translate(x,y){const p=point(x,y);state.m[4]=p[0];state.m[5]=p[1];},
  scale(x,y){state.m[0]*=x;state.m[1]*=x;state.m[2]*=y;state.m[3]*=y;},
  rotate(a){const m=state.m,c=Math.cos(a),s=Math.sin(a),a0=m[0],a1=m[1],a2=m[2],a3=m[3];m[0]=a0*c+a2*s;m[1]=a1*c+a3*s;m[2]=a2*c-a0*s;m[3]=a3*c-a1*s;},
  beginPath(){path=[];},moveTo(x,y){path.push({type:'move',p:point(x,y)});},lineTo(x,y){path.push({type:'line',p:point(x,y)});},closePath(){path.push({type:'close'});},
  arc(x,y,r,start,end){const p=point(x,y);path.push({type:'arc',x:p[0],y:p[1],r:r*scale(),start:start+Math.atan2(state.m[1],state.m[0]),span:Math.min(TAU,Math.max(0,end-start))});},
  setLineDash(d){state.dash=d;},stroke(){paint(false);},fill(){paint(true);},
  fillText(text,x,y){text=String(text);const p=point(x,y),size=parseFloat(state.font.match(/[\d.]+px/)?.[0])||10,k=size*scale()/32,total=[...text].reduce((s,c)=>s+(advance[c.charCodeAt(0)]||advance[63]),0)*k;let left=p[0]-(state.textAlign==='center'?total/2:state.textAlign==='right'?total:0);const baseline=p[1]+(state.textBaseline==='middle'?size*scale()*.34:state.textBaseline==='top'?size*scale():0);for(const ch of text){const code=ch.charCodeAt(0)>=32&&ch.charCodeAt(0)<128?ch.charCodeAt(0):63;const cx=left+20*k,cy=baseline-12*k;if(visible(cx,cy,24*k))emit([cx,cy,24*k,24*k],[2,0,0,0],color(state.fillStyle),[0,0,(code%16)/16,Math.floor(code/16)/8]);left+=(advance[code]||16)*k;}},
 };
 for(const key of ['fillStyle','strokeStyle','lineWidth','globalAlpha','font','textAlign','textBaseline','lineJoin'])Object.defineProperty(ctx,key,{get:()=>state[key],set:v=>{state[key]=v;}});
 function begin(width,height){W=width;H=height;start=performance.now();count=0;state=defaults();stack=[];path=[];}
 function end(){const dpr=window.devicePixelRatio||1,w=Math.round(W*dpr),h=Math.round(H*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);if(data.byteLength>capacity){capacity=data.byteLength;gl.bufferData(gl.ARRAY_BUFFER,capacity,gl.DYNAMIC_DRAW);}if(count){gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,count*16));gl.uniform2f(uSize,W,H);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArraysInstanced(gl.TRIANGLES,0,6,count);}stats.instances=count;stats.drawCalls=count?1:0;stats.ms=performance.now()-start;}
 return {canvas,ctx,begin,end,stats};
}
root.AmannWorldGPU={makeRenderer};
})(typeof window!=='undefined'?window:globalThis);
