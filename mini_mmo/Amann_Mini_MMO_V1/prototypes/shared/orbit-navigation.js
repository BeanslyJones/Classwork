'use strict';
/* R13 orbital navigation. Pure readiness check plus bounded, server-authoritative
 * operations on the existing orbital Mission. No persistence or transport here.
 * The 0.26 rad window mirrors orbital-mission.js launchCorridor validation.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AAOrbitNavigation=api;})(typeof self!=='undefined'?self:this,function(){
 const STEP_SECONDS=1/30, LAUNCH_WINDOW_RAD=0.26, ALIGN_TARGET_RAD=0.15;
 const STEP_BATCH=300, MAX_ALIGN_STEPS=4500, MIN_INSERTION_ENERGY=8;
 function readiness(s){
   const a=Math.abs(s.alignment),degrees=a*180/Math.PI;
   return {offsetDegrees:degrees,windowDegrees:LAUNCH_WINDOW_RAD*180/Math.PI,
     aligned:Number.isFinite(a)&&a<=LAUNCH_WINDOW_RAD,
     energyReady:Number.isFinite(s.orbitalEnergy)&&s.orbitalEnergy>=MIN_INSERTION_ENERGY,
     ready:s.phase==='orbit'&&Number.isFinite(a)&&a<=LAUNCH_WINDOW_RAD&&s.orbitalEnergy>=MIN_INSERTION_ENERGY};
 }
 function ensureOrbit(m){if(m.phase!=='orbit')throw Error('Orbital navigation is available only in orbit');}
 function advance(m){ensureOrbit(m);for(let i=0;i<STEP_BATCH;i++)m.advance(STEP_SECONDS);m._note('Advanced orbit by 10 seconds.');return STEP_BATCH;}
 function align(m){
   ensureOrbit(m);let steps=0;
   while(Math.abs(m.alignment())>ALIGN_TARGET_RAD&&steps<MAX_ALIGN_STEPS){m.advance(STEP_SECONDS);steps++;}
   if(Math.abs(m.alignment())>LAUNCH_WINDOW_RAD)throw Error('No orbital launch window found');
   m._note('Aligned with drop window ('+(Math.abs(m.alignment())*180/Math.PI).toFixed(1)+'° offset).');
   return steps;
 }
 return {readiness,advance,align,STEP_BATCH,MAX_ALIGN_STEPS,LAUNCH_WINDOW_RAD,ALIGN_TARGET_RAD};
});
