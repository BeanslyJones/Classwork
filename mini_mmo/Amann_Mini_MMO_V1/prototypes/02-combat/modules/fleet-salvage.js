/* AMANN ASSAULT — motion-first salvage prototype.
   Deterministic local tick model, no rendering/network dependency.
   Ships fly their collection orbit: nobody is permitted to park on the surface.
   Optional weather is sampled by whichever process owns this run. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./fleet-equipment.js'):root.AAFleetEquipment);if(typeof module==='object'&&module.exports)module.exports=api;else root.AAFleetSalvage=api;})(typeof self!=='undefined'?self:this,function(E){
 'use strict';
 const TAU=Math.PI*2;
 const MODES=Object.freeze({
  cutter:{label:'Cutter · orbit and shave',massPerHit:2,energyPerHit:2.1,interval:1.5,cargoMax:24,speed:76,radius:142},
  hauler:{label:'Hauler · grapple fragments',massPerHit:8,energyPerHit:5.6,interval:3.5,cargoMax:64,speed:54,radius:156},
  drone:{label:'Drone · deploy and recover',massPerHit:4,energyPerHit:1.3,interval:2.5,cargoMax:35,speed:67,radius:147}
 });
 class SalvageRun{
  constructor(mode='cutter',seed=1,{weatherAt,onCut}={}){if(!MODES[mode])throw Error('Unknown salvage mode');this.mode=mode;this.cfg=MODES[mode];this.seed=seed;this.weatherAt=weatherAt;this.onCut=onCut;this.reset();}
  reset(){this.t=0;this.theta=-1.3;this.x=0;this.y=0;this.radius=this.cfg.radius;this.speed=this.cfg.speed;this.energy=100;this.cargo=0;this.mined=0;this.crystals=72;this.timer=0;this.droneTimer=0;this.droneActive=false;this.damage=0;this.phase='salvage';this.events=[];this.distance=0;this.stillTime=0;this.altitude=45;this.equipment=null;this.cutProgress=0;this.scannerBattery=0;this.scanResult=null;this.updateXY();}
  updateXY(){this.x=Math.cos(this.theta)*this.radius;this.y=Math.sin(this.theta)*this.radius;}
  note(msg){this.events.unshift(msg);this.events.length=Math.min(5,this.events.length);}
  configureEquipment({zoneId='A',scannerId='survey',cutterId='precision',engineId='cruise',weaponId='kinetic',hasScanner=false,hasCutter=false,hasClamp=false,hasTurret=false,hasDrone=false}={}){
   if(!E)throw Error('Equipment module unavailable');
   if(!E.ZONES[zoneId]||!E.SCANNERS[scannerId]||!E.CUTTERS[cutterId]||!E.ENGINES[engineId]||!E.WEAPONS[weaponId])throw Error('Invalid equipment selection');
   const prior=this.equipment;this.equipment={zoneId,scannerId,cutterId,engineId,weaponId,hasScanner:!!hasScanner,hasCutter:!!hasCutter,hasClamp:!!hasClamp,hasTurret:!!hasTurret,hasDrone:!!hasDrone};
   if(!prior||prior.scannerId!==scannerId)this.scannerBattery=E.SCANNERS[scannerId].battery;
   if(!prior||prior.cutterId!==cutterId)this.cutProgress=0;
  }
  environment(){return this.weatherAt?.(this.x,this.y)||{zone:this.equipment?.zoneId,source:'manual'};}
  scan({hasScanner=false,target={size:'small',distance:82,signature:.72,contents:'Dense lattice'}}={}){
   if(!this.equipment||!this.equipment.hasScanner||!hasScanner)return{ok:false,reason:'Mount a scanner block on the ship first'};
   const weather=this.environment();
   const r=E.scan(this.equipment.scannerId,{zoneId:weather.zone,liveWeather:weather.source!=='manual',distance:target.distance,size:target.size,signature:target.signature,battery:this.scannerBattery,energy:this.energy});
   if(r.ok){this.energy-=r.cost;this.scannerBattery-=r.cost;this.scanResult=r.identified?target.contents:null;this.note(r.identified?'Scanner resolved inclusion: '+target.contents:'Scan inconclusive — change sensor, zone or distance');}
   else this.note(r.reason);return r;
  }
  fireTest({hasWeapon=false,targetZone='B',pathZones=null}={}){
   if(!this.equipment||!this.equipment.hasTurret||!hasWeapon)return{ok:false,reason:'Requires an installed turret block'};
   const r=E.weaponImpact(this.equipment.weaponId,{launchZone:this.environment().zone,targetZone,pathZones,energy:this.energy});
   if(r.ok){this.energy-=r.cost;this.note(`Test shot ${r.damage} dmg; ${r.transition||'no seam bonus'}`);}else this.note(r.reason);return r;
  }
  command(action){if(action==='extract'){
   if(this.phase!=='salvage')return false;this.phase='extracting';this.timer=0;this.note('Evac called. Return to dropship with cargo.');return true;
  }if(action==='drone'&&(!this.equipment||this.equipment.hasDrone)&&!this.droneActive&&this.phase==='salvage'&&this.energy>=8){this.energy-=8;this.droneActive=true;this.droneTimer=0;this.note('Mining drone launched on moving approach.');return true;}
   if(action==='slow'){this.speed=Math.max(0,this.speed-20);return true;}
   if(action==='fast'){this.speed=Math.min(100,this.speed+20);return true;}
   if(action==='restart'){this.reset();return true;}
   return false;
  }
  step(dt){dt=Math.max(0,Math.min(.1,+dt||0));if(!dt||this.phase==='extracted'||this.phase==='crystallized'||this.phase==='stranded')return;
   this.t+=dt;const moving=this.speed>8;this.stillTime=moving?0:this.stillTime+dt;
   if(this.stillTime>1.4||this.altitude<=0){this.phase='crystallized';this.note('CRAFT CRYSTALLIZED: stopped or touched the planetary layer.');return;}
   this.theta=(this.theta+this.speed*dt/this.radius)%TAU;this.updateXY();this.distance+=this.speed*dt;
   const zone=this.equipment&&this.environment().zone;
   const driveEff=this.equipment?E.efficiency(E.ENGINES[this.equipment.engineId],zone):1;
   this.energy=Math.max(0,this.energy-dt*(.11+.0025*this.speed)/driveEff);
   if(this.phase==='extracting'){this.timer+=dt;if(this.timer>4){this.phase='extracted';this.note(`Extraction confirmed. ${this.cargo}t crystals secured.`);}return;}
   if(this.energy<=0){this.phase='stranded';this.note('Energy depleted. Rescue contract required.');return;}
   // Mining has to be a moving pass; do not harvest while stationary.
   if(moving&&this.droneActive){this.droneTimer+=dt;if(this.droneTimer>=4.5){this.droneTimer=0;this.droneActive=false;if(this.harvest(4,2))this.note('Drone returned with chipped crystal.');}}
   if(moving&&this.mode!=='drone'&&this.crystals>0&&this.cargo<this.cfg.cargoMax && (!this.equipment||(this.mode==='cutter'?this.equipment.hasCutter:this.equipment.hasClamp))){
    if(this.equipment&&this.mode==='cutter'){
     const result=E.cutting(this.equipment.cutterId,{zoneId:zone,hardness:6.2,dt,progress:this.cutProgress,energy:this.energy});
     if(result.ok){this.cutProgress=result.progress;this.energy=Math.max(0,this.energy-result.cost);if(result.complete){if(this.harvest(this.cfg.massPerHit,0))this.onCut?.(this.x,this.y);this.note('Finished hard-crystal cut while moving');}}
     else if(this.t%3<dt)this.note(result.reason);
    }else{this.timer+=dt;if(this.timer>=this.cfg.interval){this.timer=0;this.harvest(this.cfg.massPerHit,this.cfg.energyPerHit);}}
   }
  }
  harvest(mass,energy){if(this.phase!=='salvage'||this.energy<energy||this.speed<=8)return false;const gained=Math.min(mass,this.cfg.cargoMax-this.cargo,this.crystals);if(gained<=0)return false;this.energy-=energy;this.cargo+=gained;this.mined+=gained;this.crystals-=gained;this.note(this.mode==='hauler'?`Grappled ${gained}t crystalline fragment`:`Recovered ${gained}t cut crystals`);return true;}
  snapshot(){return{mode:this.mode,phase:this.phase,t:this.t,x:this.x,y:this.y,theta:this.theta,speed:this.speed,energy:this.energy,cargo:this.cargo,cargoMax:this.cfg.cargoMax,crystals:this.crystals,mined:this.mined,altitude:this.altitude,droneActive:this.droneActive,scannerBattery:this.scannerBattery,scanResult:this.scanResult,cutProgress:this.cutProgress,cutWork:6.2*1.75,environment:this.environment(),equipment:this.equipment?{...this.equipment}:null,events:this.events.slice()};}
 }
 return{MODES,SalvageRun};
});
