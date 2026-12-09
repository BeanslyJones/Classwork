'use strict';
// A small, reversible adapter between the existing geographic weather preview
// and the existing combat Sim weather modifier hooks. No second physics engine.
// The preview uses mission target weather for this small local encounter;
// the eventual shared-world authority will provide per-ship tile caches.
const {sampleWeather}=require('../inventory/weather-preview');
const bound=(n,a,b)=>Math.max(a,Math.min(b,n));
function apply(sim,m,enabled){
 if(!enabled){for(const unit of sim.units)delete unit.weather;sim.integrationWeather=null;return null;}
 const w=sampleWeather(m.seed,m.tick,m.target,{support:m.hold.items.some(i=>i.type==='support'),equipment:m.hold.items.some(i=>i.type==='equipment')});
 const pressure=bound(w.pressure,0,2);
 const effects={speed:bound(1-.02*pressure,.9,1),energy:1+.05*pressure,range:bound(1-.025*pressure,.9,1),quality:bound(1-.02*pressure,.9,1)};
 for(const unit of sim.units)unit.weather={...effects};
 sim.integrationWeather={zone:w.zone,name:w.name,pressure:w.pressure,modifiers:effects};
 return sim.integrationWeather;
}
module.exports={apply};
