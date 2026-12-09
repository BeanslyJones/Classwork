// Battle weather time (build 56). Pure helper shared by combat.html and tests.
// In network mode sim.tick only changes when a snapshot arrives (~13 Hz), so the
// weather would step. This spreads the last tick step across the gap between
// snapshots, never going past the next expected tick.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.AAWeatherTime=factory();})(typeof self!=='undefined'?self:this,()=>{
'use strict';
// Returns the (fractional) battle tick to feed the weather: tick + progress * (tick - prevTick).
function weatherTick({tick,prevTick,now,sampleAt,gap,enabled,paused}){
  if(!enabled||paused)return tick;
  if(!(gap>0)||typeof prevTick!=='number'||!(tick>prevTick))return tick;
  const p=Math.min(1,Math.max(0,(now-sampleAt)/gap));
  return tick+p*(tick-prevTick);
}
return {weatherTick};
});
