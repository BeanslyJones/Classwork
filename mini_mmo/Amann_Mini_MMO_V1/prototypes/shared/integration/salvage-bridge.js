'use strict';
// Persistence adapter for the pre-existing fleet-salvage prototype.
const {SalvageRun}=require('../../02-combat/modules/fleet-salvage');
function restore(saved,weather){
 const run=new SalvageRun(saved?.mode||'cutter',saved?.seed||1,{weatherAt:()=>({zone:weather.zone||'A',source:weather.source||'manual'})});
 if(saved){const keys=['t','theta','x','y','radius','speed','energy','cargo','mined','crystals','timer','droneTimer','droneActive','damage','phase','events','distance','stillTime','altitude','equipment','cutProgress','scannerBattery','scanResult'];for(const k of keys)if(Object.hasOwn(saved,k))run[k]=saved[k];}
 return run;
}
function initial(m,weather){const run=restore({seed:m.seed,mode:'cutter'},weather);run.crystals=m.crystals;
 run.configureEquipment({zoneId:weather.zone||'A',cutterId:'thermal',hasScanner:m.hold.has('equipment'),hasCutter:m.hold.has('harvester'),hasDrone:m.hold.has('support')});return save(run);
}
function save(run){const data=run.snapshot();return {...data,seed:run.seed,theta:run.theta,radius:run.radius,timer:run.timer,droneTimer:run.droneTimer,damage:run.damage,crystals:run.crystals,distance:run.distance,stillTime:run.stillTime};}
function step(m,dt,weather){if(!m.salvageState)m.salvageState=initial(m,weather);const run=restore(m.salvageState,weather);if(m.phase==='surface')run.step(dt);m.salvageState=save(run);return m.salvageState;}
function drone(m,weather){if(!m.salvageState)throw Error('Moving salvage not ready');const run=restore(m.salvageState,weather);if(!run.equipment?.hasDrone)throw Error('No supported mining drone aboard');if(!run.command('drone'))throw Error('Drone is unavailable');m.salvageState=save(run);}
function available(m){return Math.max(0,(m.salvageState?.mined||0)-(m.salvageRecovered||0));}
module.exports={restore,initial,save,step,drone,available};
