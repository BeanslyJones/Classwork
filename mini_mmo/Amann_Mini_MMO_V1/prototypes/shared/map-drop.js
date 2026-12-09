/* R14 map-to-descent camera math. Pure, deterministic; no DOM, persistence, or game authority. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AAMapDrop=api;})(typeof self!=='undefined'?self:this,function(){
 'use strict';
 const PI=Math.PI,MAX_LAT=1.4,WIDTH=2048,HEIGHT=1024,START_ZOOM=100;
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const wrapLon=lon=>((lon+PI)%(2*PI)+(2*PI))%(2*PI)-PI;
 function targetAt(nx,ny){
   if(!Number.isFinite(nx)||!Number.isFinite(ny)||nx<0||nx>1||ny<0||ny>1)throw Error('Outside deployment map');
   return {lat:MAX_LAT*(1-2*ny),lon:wrapLon((nx*2-1)*PI)};
 }
 function location(target){
   if(!target||!Number.isFinite(target.lat)||!Number.isFinite(target.lon))throw Error('Invalid map target');
   return {x:(wrapLon(target.lon)+PI)/(2*PI)*WIDTH,y:(1-clamp(target.lat,-MAX_LAT,MAX_LAT)/MAX_LAT)*HEIGHT/2};
 }
 function progress(descent,secondsSinceSample=0){
   if(!descent||!Number.isFinite(descent.t)||!Number.isFinite(descent.duration)||descent.duration<=0)return 0;
   return clamp((descent.t+clamp(secondsSinceSample,0,.55))/descent.duration,0,1);
 }
 const ease=t=>t*t*(3-2*t);
 // At t=0 the entire planetary strip fits on screen. At t=1 the camera is 100x closer.
 function camera(descent,secondsSinceSample=0){
   const t=progress(descent,secondsSinceSample),zoom=START_ZOOM**(1-ease(t));
   return {progress:t,zoom,scale:START_ZOOM/zoom,worldWidth:WIDTH*zoom/START_ZOOM,worldHeight:HEIGHT*zoom/START_ZOOM};
 }
 function mapClickToTarget(x,y,w,h){if(!(w>0&&h>0))throw Error('Invalid map bounds');return targetAt(x/w,y/h);}
 return {MAX_LAT,WIDTH,HEIGHT,START_ZOOM,clamp,targetAt,location,progress,camera,mapClickToTarget};
});
