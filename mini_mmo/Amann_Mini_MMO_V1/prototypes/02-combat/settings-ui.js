// Modular UI categorization + portable settings format for Amann Assault.
// This file never changes game simulation, only maps metadata and validates data.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.AASettings=factory();})(typeof self!=='undefined'?self:this,()=>{
'use strict';
const CATEGORY_ORDER=['Ship movement','Weapons & targeting','Bullets, missiles & torpedoes','World & crystals','Dropship & extraction','Harvesters','Battery vessel','Carrier & economy','Fleet & pacing','AI testing','Simulation & scaling'];
function category(key){
  if(/^(drop|climb)/.test(key))return 'Dropship & extraction';
  if(/^(harvest|deposit|mineral)/.test(key))return 'Harvesters';
  if(/^bat[A-Z]/.test(key))return 'Battery vessel';
  if(/^(missile|rocket|torpedo|lockIcon|lockCatch|projTtl)/.test(key))return 'Bullets, missiles & torpedoes';
  if(/^(hazard|wreckCrystals|crystallize|avoid|unitRadius|arenaRadius|spawnDist)/.test(key))return 'World & crystals';
  if(/^(dodge|turnRadius|heldTurn|momentum|driftNoise|minSpeed|edgeSteer)/.test(key))return 'Ship movement';
  if(/^(lock|cone|turret|lead|fireRate|autoFire|friendlyFire|weak|bridge|ventLeak|engineCripple)/.test(key))return 'Weapons & targeting';
  if(/^(income|startMoney|salvageFrac|wreckSec|maxShips|batteryScale|hangarCripple)/.test(key))return 'Carrier & economy';
  if(/^(fleet|beatSlice)/.test(key))return 'Fleet & pacing';
  if(/^ai[A-Z]/.test(key))return 'AI testing';
  return 'Simulation & scaling';
}
function groups(meta){const out=new Map(CATEGORY_ORDER.map(name=>[name,[]]));for(const key of Object.keys(meta))out.get(category(key)).push(key);return [...out].filter(([,keys])=>keys.length)}
function validate(data,metadata,cameraMeta){
  if(!data||data.format!=='amann-assault-settings-v1')throw Error('Not an Amann Assault v1 settings export');
  const sim={};for(const [key,value] of Object.entries(data.simulation||{})){
    if(!Object.prototype.hasOwnProperty.call(metadata,key))continue;
    if(typeof value!=='number'||!Number.isFinite(value)||value<metadata[key].min||value>metadata[key].max)throw Error('Invalid '+key+' value');
    sim[key]=value;
  }
  const camera={};for(const [key,value] of Object.entries(data.camera||{})){
    if(!Object.prototype.hasOwnProperty.call(cameraMeta,key))continue;
    if(typeof value!=='number'||!Number.isFinite(value)||value<cameraMeta[key].min||value>cameraMeta[key].max)throw Error('Invalid camera '+key);
    camera[key]=value;
  }
  const visual={};for(const [key,min,max] of [['gasStrength',0,0.4]]){
    const value=data.visual?.[key];if(value!==undefined){if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw Error('Invalid '+key);visual[key]=value}
  }
  for(const key of ['gpuProjectiles','gasVeil','aiEnabled','networkInterpolation','networkPrediction','weatherInterpolation']){
    const value=data.visual?.[key];if(value!==undefined){if(typeof value!=='boolean')throw Error('Invalid '+key);visual[key]=value}
  }
  return {sim,camera,visual};
}
return {category,groups,validate};
});
