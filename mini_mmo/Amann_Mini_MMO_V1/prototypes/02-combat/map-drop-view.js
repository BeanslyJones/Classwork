/* R14 browser-only top-down planet map and cinematic 100x-to-1x descent camera.
 * Terrain is PROCEDURAL PREVIEW artwork, NOT the authoritative planetary weather.
 * The snapshot is supplied by the persistent server; rendering never changes gameplay.
 */
(function(root,factory){const api=factory(root.AAMapDrop);if(typeof module==='object'&&module.exports)module.exports=api;else root.AAMapDropView=api;})(typeof self!=='undefined'?self:this,function(geo){
 'use strict';
 if(!geo)throw Error('Map-drop geometry missing');
 const TAU=Math.PI*2;
 const hash=(x,y,seed)=>{const n=Math.sin(x*127.1+y*311.7+seed*47.3)*43758.5453;return n-Math.floor(n);};
 function land(x,y,seed){
   const xx=x/geo.WIDTH,yy=y/geo.HEIGHT;
   const ridges=Math.sin(xx*TAU*3+Math.sin(yy*TAU*2.6)*1.5)*.36+
     Math.cos(yy*TAU*4-xx*13)*.24+Math.sin(xx*31+yy*11)*.12+
     (hash(Math.floor(x*.38),Math.floor(y*.38),seed)-.5)*.16;
   const zone=Math.max(0,Math.min(3,Math.floor((Math.sin(xx*TAU*2.5+yy*7.2)*.5+.5)*4)));
   return {height:ridges,zone};
 }
 function color(x,y,seed){
   const v=land(x,y,seed),z=v.zone,h=v.height;
   if(h<-.33)return '#173747';
   if(h<-.14)return '#28536a';
   if(h>.40)return '#7b888a';
   if(z===0)return h>.15?'#ae775c':'#6a514c';
   if(z===1)return h>.12?'#68896a':'#345c56';
   if(z===2)return h>.12?'#617f9a':'#294d6c';
   return h>.12?'#817494':'#514967';
 }
 function terrain(ctx,w,h,center,cam,seed){
   const spanX=cam.worldWidth,spanY=cam.worldHeight;
   // World-space texel samples: zoom reveals true finer-scale land detail.
   const col=Math.max(36,Math.min(86,Math.round(w/11))),rows=Math.max(24,Math.min(68,Math.round(h/11)));
   const stepX=w/col,stepY=h/rows;
   for(let j=0;j<rows;j++)for(let i=0;i<col;i++){
     const worldX=(center.x+(i+.5-col/2)*spanX/col+geo.WIDTH*8)%geo.WIDTH;
     const worldY=geo.clamp(center.y+(j+.5-rows/2)*spanY/rows,0,geo.HEIGHT);
     ctx.fillStyle=color(worldX,worldY,seed);ctx.fillRect(i*stepX,j*stepY,stepX+1,stepY+1);
   }
   // Coordinate grid stays attached to the terrain, rather than the camera.
   ctx.lineWidth=1;const spacing=cam.zoom>30?256:cam.zoom>5?32:4;
   ctx.strokeStyle='rgba(174,225,229,.19)';ctx.beginPath();
   for(let x=Math.floor((center.x-spanX/2)/spacing)*spacing;x<center.x+spanX/2;x+=spacing){
     const px=w/2+(x-center.x)/spanX*w;if(px>=0&&px<=w){ctx.moveTo(px,0);ctx.lineTo(px,h);}
   }
   for(let y=Math.floor((center.y-spanY/2)/spacing)*spacing;y<center.y+spanY/2;y+=spacing){
     const py=h/2+(y-center.y)/spanY*h;if(py>=0&&py<=h){ctx.moveTo(0,py);ctx.lineTo(w,py);}
   }
   ctx.stroke();
 }
 function ship(ctx,x,y,scale,heading=0){
   ctx.save();ctx.translate(x,y);ctx.rotate(heading);ctx.scale(scale,scale);
   ctx.shadowColor='#89d9f9';ctx.shadowBlur=13;ctx.fillStyle='#cae7ed';ctx.strokeStyle='#05243b';ctx.lineWidth=1.7;
   ctx.beginPath();ctx.moveTo(0,-27);ctx.lineTo(10,-9);ctx.lineTo(25,-2);ctx.lineTo(18,9);ctx.lineTo(7,9);ctx.lineTo(5,20);ctx.lineTo(-5,20);ctx.lineTo(-7,9);ctx.lineTo(-18,9);ctx.lineTo(-25,-2);ctx.lineTo(-10,-9);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.shadowBlur=0;ctx.fillStyle='#3680a7';ctx.fillRect(-4,-13,8,12);
   ctx.fillStyle='#eab879';ctx.fillRect(-14,6,4,9);ctx.fillRect(10,6,4,9);
   ctx.restore();
 }
 function marker(ctx,x,y,now){
   ctx.save();const pulse=1+Math.sin(now/210)*.14;
   ctx.strokeStyle='#ffe2a4';ctx.lineWidth=2.3;ctx.beginPath();ctx.arc(x,y,12*pulse,0,TAU);ctx.stroke();
   ctx.beginPath();ctx.moveTo(x-22,y);ctx.lineTo(x-15,y);ctx.moveTo(x+15,y);ctx.lineTo(x+22,y);ctx.moveTo(x,y-22);ctx.lineTo(x,y-15);ctx.moveTo(x,y+15);ctx.lineTo(x,y+22);ctx.stroke();ctx.restore();
 }
 function text(ctx,t,x,y,align='left',color='#c9edf9'){
   ctx.font='12px ui-monospace,Consolas,monospace';ctx.textAlign=align;ctx.fillStyle='#03101d';ctx.fillText(t,x+1,y+2);ctx.fillStyle=color;ctx.fillText(t,x,y);
 }
 function draw(ctx,w,h,s,{elapsed=0,now=0,skipTerrain=false,battleEnabled=false}={}){
   const phase=s?.phase||'pack',isFlight=phase==='descent',isPlanet=phase==='pack'||phase==='orbit';
   const cam=isFlight?geo.camera(s.descent,elapsed):phase==='surface'||phase==='evac'||phase==='safe'||phase==='stranded'?geo.camera({t:1,duration:1}):geo.camera(null);
   const anchor=isPlanet?{x:geo.WIDTH/2,y:geo.HEIGHT/2}:geo.location(s.target);
   if(skipTerrain){ctx.fillStyle='#091c2a';ctx.fillRect(0,0,w,h);}else terrain(ctx,w,h,anchor,cam,Number(s?.seed)||33);
   ctx.fillStyle='rgba(3,17,31,.12)';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#8dc6d8';ctx.font='12px ui-monospace,Consolas,monospace';ctx.textAlign='left';
   const zoomLabel=cam.zoom>=10?Math.round(cam.zoom).toString():cam.zoom.toFixed(1);
   text(ctx,`MAP SCALE · ${zoomLabel}× OUT`,16,26);
   if(isPlanet){
     const target=geo.location(s.target);
     if(phase==='orbit')marker(ctx,w/2+(target.x-anchor.x)/cam.worldWidth*w,h/2+(target.y-anchor.y)/cam.worldHeight*h,now);
     const label=phase==='pack'?'CLICK MAP TO START DESCENT':'CLICK A NEW DESTINATION TO DROP';
     text(ctx,label,w/2,h-28,'center','#f9dca0');
     text(ctx,'ONE CLICK · NO ORBITAL ALIGNMENT',w/2,h-11,'center','#d1e7ed');
   }else{
     const dx=s.descent?geo.clamp(s.descent.x-s.descent.guide,-155,155):0;
     const frac=cam.progress;
     if(!(battleEnabled&&phase==='surface'))marker(ctx,w/2,h/2,now);
     ctx.strokeStyle='rgba(222,240,250,.45)';ctx.lineWidth=1.5;
     ctx.setLineDash([5,6]);ctx.beginPath();ctx.moveTo(w/2,h/2);ctx.lineTo(w/2+dx*.82,h/2-h*.24*(1-frac));ctx.stroke();ctx.setLineDash([]);
     const visualScale=isFlight?.20+.80*(1-1/(1+cam.scale*.055)):.98;
     if(!(battleEnabled&&phase==='surface'))ship(ctx,w/2+dx*.82,h/2-h*.24*(1-frac),geo.clamp(visualScale,.15,1.15),dx*.003);
     if(isFlight){
       text(ctx,`DESCENT ${Math.round(frac*100)}%`,16,46,'left','#f8d08f');
       text(ctx,`ENERGY ${Math.round(s.descent.fuel)} · HULL ${Math.round(s.descent.hull)}`,16,66);
       text(ctx,'STEER A / D OR SLIDER · STAY ON COURSE',w/2,h-16,'center','#e9f5f3');
     }else{
       text(ctx,phase==='surface'?'LANDED · SURFACE OPERATIONS':phase.toUpperCase(),16,46,'left','#eac18e');
       text(ctx,`RECOVERED ${s.mined||0} CRYSTALS`,16,66);
     }
   }
 }
 return {draw,land,color};
});
