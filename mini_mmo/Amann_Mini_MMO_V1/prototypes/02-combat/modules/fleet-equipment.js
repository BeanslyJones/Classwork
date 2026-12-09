/* AMANN ASSAULT — data-driven environmental equipment interactions (experiment).
   Pure, deterministic, shared by browser/Node; NOT connected to authoritative combat.
   Zone ids map to the existing radiation field: A=Cinder, B=Bloom, C=Brine, D=Halo.
   No extra graphics layers; effects off in the planetary live simulation until integrated. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AAFleetEquipment=api;})(typeof self!=='undefined'?self:this,function(){
'use strict';
const ZONES=Object.freeze({A:{name:'Cinder',color:'#e28d64'},B:{name:'Bloom',color:'#8ad19b'},C:{name:'Brine',color:'#77b6db'},D:{name:'Halo',color:'#d5acd9'}});
const SCANNERS=Object.freeze({
 survey:{name:'Survey ping',range:180,resolution:.62,battery:50,energyPerScan:2.2,efficiency:.95,affinity:{A:1.05,B:.88,C:1.12,D:.98},description:'Wide, economical survey; classifies large silhouettes'},
 core:{name:'Core tomograph',range:120,resolution:1.18,battery:32,energyPerScan:4,efficiency:.78,affinity:{A:.68,B:1.28,C:1.16,D:.95},description:'Reveal small inclusions in favorable gas; expensive scans'},
 seam:{name:'Seam interferometer',range:148,resolution:1.03,battery:42,energyPerScan:3.2,efficiency:1.18,affinity:{A:1.2,B:1.04,C:.72,D:1.13},description:'Strong close to certain zone boundaries'}
});
const CUTTERS=Object.freeze({
 precision:{name:'Precision beam',rate:1.12,hardnessLimit:5.5,energyPerSecond:.67,efficiency:1.12,affinity:{A:1.2,B:.79,C:1.07,D:.9},description:'Efficient for small and medium deposits'},
 thermal:{name:'Thermal shear',rate:1.72,hardnessLimit:8,energyPerSecond:1.2,efficiency:.83,affinity:{A:1.31,B:.92,C:.67,D:1.06},description:'Fast against hard crystal; heavy power draw'},
 resonant:{name:'Resonance wedge',rate:1.39,hardnessLimit:9.5,energyPerSecond:1,efficiency:1.16,affinity:{A:.86,B:1.25,C:1.1,D:.94},description:'Handles very hard crusts; favored in Bloom and Brine'}
});
const WEAPONS=Object.freeze({
 kinetic:{name:'Mass driver',damage:16,energy:1.6,efficiency:1.2,launch:{A:1,B:1,C:1,D:1},impact:{A:1,B:1,C:1,D:1},cross:{},description:'Predictable damage in every environment'},
 ion:{name:'Ion scattergun',damage:13,energy:2.4,efficiency:.94,launch:{A:.9,B:1.19,C:1.05,D:.84},impact:{A:.89,B:1.11,C:1.25,D:.86},cross:{'B>C':1.15,'C>D':1.12},description:'Better in conductive weather and select transitions'},
 seam:{name:'Cross-seam lance',damage:11,energy:3.3,efficiency:.82,launch:{A:1.22,B:.95,C:.87,D:1.06},impact:{A:.95,B:1.22,C:1,D:.96},cross:{'A>B':1.42,'D>A':1.25},description:'Specializes in launching from Cinder and striking Bloom'}
});
const ENGINES=Object.freeze({
 cruise:{name:'Cruise drive',efficiency:1,affinity:{A:1,B:1,C:1,D:1}},
 sealed:{name:'Sealed drive',efficiency:1.1,affinity:{A:1.17,B:.94,C:1.13,D:1.02}},
 sprint:{name:'Sprint drive',efficiency:.83,affinity:{A:1,B:1.1,C:.94,D:1.12}}
});
function zone(id){if(!ZONES[id])throw Error('Unknown zone '+id);return id;}
function item(table,id){const v=table[id];if(!v)throw Error('Unknown equipment '+id);return v;}
const bound=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
function efficiency(gear,zoneId){zone(zoneId);return bound((gear.efficiency||1)*(gear.affinity?.[zoneId]||1),.25,1.8);}
function scannerRange(id,zoneId){const gear=item(SCANNERS,id);zone(zoneId);return gear.range*(.5+.5*gear.affinity[zoneId]);}
function scan(id,{zoneId='A',distance=80,size='small',signature=.6,battery=50,energy=100,liveWeather=false}={}){
 const gear=item(SCANNERS,id),eff=efficiency(gear,zoneId);const cost=gear.energyPerScan/eff;
 if(battery<cost||energy<cost)return{ok:false,reason:'Insufficient scanner or ship battery',cost,visible:size==='large',identified:false};
 const range=liveWeather?scannerRange(id,zoneId):gear.range;
 const signal=gear.resolution*(range/Math.max(20,distance))*eff*bound(signature,.1,1.5);
 const identified=distance<=range && (size==='large'?signal>=.25:signal>=.8);
 return{ok:true,cost:+cost.toFixed(3),signal:+signal.toFixed(3),visible:size==='large'||identified,identified,confidence:identified?bound(signal/1.5,0,1):0,quality:signal>=1.2?'precise':signal>=.8?'classified':'unknown',range};
}
// One cutting pass accumulates work across passes instead of instant large-crystal collection.
function cutting(id,{zoneId='A',hardness=5,dt=1,progress=0,energy=100}={}){
 const gear=item(CUTTERS,id),eff=efficiency(gear,zoneId),cost=gear.energyPerSecond*dt/eff;
 if(hardness>gear.hardnessLimit)return{ok:false,reason:'Crystal hardness exceeds cutter rating',progress,cost:0,complete:false};
 if(energy<cost)return{ok:false,reason:'Insufficient energy for cutter pass',progress,cost,complete:false};
 const work=hardness*1.75,advance=gear.rate*gear.affinity[zoneId]*dt;
 const next=progress+advance,complete=next>=work;
 return{ok:true,cost:+cost.toFixed(4),complete,progress:complete?next-work:next,work,advance:+advance.toFixed(4),fraction:bound(next/work,0,1),efficiency:eff};
}
function weaponImpact(id,{launchZone='A',targetZone='A',pathZones=null,energy=100}={}){
 const gear=item(WEAPONS,id);zone(launchZone);zone(targetZone);
 const path=pathZones==null?[launchZone,targetZone]:pathZones;
 if(!Array.isArray(path)||path.length<2||path.length>32||path[0]!==launchZone||path[path.length-1]!==targetZone)throw Error('Invalid weapon path endpoints');
 path.forEach(zone);
 // A seam bonus may trigger only when launch and target zones differ. No stacking
 // multiple crossings, no repeated-loop farming, and no effect from fake transitions.
 let crossing=1,transition=null;
 if(launchZone!==targetZone){for(let i=1;i<path.length;i++){
  if(path[i]===path[i-1])continue;const key=path[i-1]+'>'+path[i],value=gear.cross[key]||1;
  if(value>crossing){crossing=value;transition=key;}
 }}
 const launch=gear.launch[launchZone],impact=gear.impact[targetZone];
 const multiplier=bound(launch*impact*crossing,.45,2.1),cost=gear.energy/gear.efficiency;
 if(energy<cost)return{ok:false,reason:'Insufficient ship energy',cost,damage:0};
 return{ok:true,baseDamage:gear.damage,damage:+(gear.damage*multiplier).toFixed(2),multiplier:+multiplier.toFixed(3),launchModifier:launch,impactModifier:impact,crossingModifier:crossing,transition,cost:+cost.toFixed(3)};
}
return{ZONES,SCANNERS,CUTTERS,WEAPONS,ENGINES,efficiency,scannerRange,scan,cutting,weaponImpact};
});
