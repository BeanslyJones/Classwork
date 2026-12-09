/* AMANN ASSAULT / ORBITAL DROP MISSION LAB
   Headless, deterministic state machine; shares the existing 06 descent flight
   physics and the existing 05 extraction economy constraints by design.
   Local prototype only: NO fabricated multiplayer or completed contract payouts.
*/
(function(root,factory){const v=factory(typeof module==='object'&&module.exports?require('../06-descent/sim.js'):root.DescentSim);if(typeof module==='object'&&module.exports)module.exports=v;else root.AAOrbital=v;})(typeof self!=='undefined'?self:this,function(DS){
'use strict';
const TAU=Math.PI*2, wrap=a=>((a+Math.PI)%TAU+TAU)%TAU-Math.PI, clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const PARTS={
  fighter:{label:'Fighter craft',shape:[[0,0],[1,0],[0,1],[1,1],[2,1]],mass:8,kind:'ship',color:'#75c7ff'},
  harvester:{label:'Mining craft',shape:[[0,0],[1,0],[1,1],[2,1]],mass:11,kind:'ship',color:'#d8b877'},
  support:{label:'Battery support',shape:[[0,0],[1,0],[0,1]],mass:7,kind:'ship',color:'#83d4ac'},
  energy:{label:'Energy cells',shape:[[0,0],[0,1]],mass:3,kind:'supply',color:'#e7ca61'},
  equipment:{label:'Mining tools',shape:[[0,0],[1,0],[2,0]],mass:4,kind:'supply',color:'#b0a2ee'},
  crystal:{label:'Crystal cargo',shape:[[0,0],[1,0]],mass:5,kind:'cargo',color:'#d6b9ee'},
  salvage:{label:'Salvage crate',shape:[[0,0],[0,1],[1,1]],mass:7,kind:'cargo',color:'#e8a878'}
};
function rotated(shape,r){return shape.map(([x,y])=>{let X=x,Y=y;for(let j=0;j<((r%4)+4)%4;j++){const z=X;X=-Y;Y=z;}return[X,Y]}).map((a,i,all)=>[a[0]-Math.min(...all.map(b=>b[0])),a[1]-Math.min(...all.map(b=>b[1]))]);}
class Hold{
  constructor(w=10,h=7,maxMass=72){this.w=w;this.h=h;this.maxMass=maxMass;this.items=[];this.next=1;}
  cells(item){return rotated(PARTS[item.type].shape,item.rotation).map(([x,y])=>[x+item.x,y+item.y]);}
  occupied(){const m=new Map();for(const it of this.items)for(const [x,y] of this.cells(it))m.set(x+','+y,it.id);return m;}
  mass(){return this.items.reduce((n,it)=>n+PARTS[it.type].mass,0);}
  place(type,x,y,rotation=0){if(!PARTS[type])throw Error('Unknown cargo type');const candidate={id:this.next,type,x,y,rotation};const taken=this.occupied();if(this.mass()+PARTS[type].mass>this.maxMass)throw Error('Hold mass rating exceeded');for(const [xx,yy] of this.cells(candidate)){if(xx<0||yy<0||xx>=this.w||yy>=this.h)throw Error('Part does not fit in hold');if(taken.has(xx+','+yy))throw Error('Part overlaps existing cargo');}this.next++;this.items.push(candidate);return candidate;}
  remove(x,y){const found=this.items.find(i=>this.cells(i).some(([xx,yy])=>xx===x&&yy===y));if(found){this.items.splice(this.items.indexOf(found),1);return found;}return null;}
  firstFit(type){for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++)for(let r=0;r<4;r++){try{return this.place(type,x,y,r)}catch(e){}}return null;}
  has(type){return this.items.some(i=>i.type===type);}
  toJSON(){return{w:this.w,h:this.h,maxMass:this.maxMass,items:this.items.map(i=>({...i})),mass:this.mass()};}
}
class Mission{
 constructor(seed=4242){this.seed=seed;this.phase='pack';this.hold=new Hold();this.target={lat:0.28,lon:0.38,name:'Freeport Basin'};this.shipAngle=-1.45;this.planetAngle=0;this.orbitalEnergy=100;this.tick=0;this.descent=null;this.shipX=0;this.shipY=0;this.surfaceEnergy=0;this.surfaceHull=100;this.dropshipHull=100;this.crystals=14;this.mined=0;this.threat=0;this.evacTimer=0;this.mining=0;this.rescue=null;this.log=['Prepare a loadout before entering orbit.'];}
 _note(s){this.log.push(s);if(this.log.length>12)this.log.shift()}
 choose(lat,lon,name){if(!['pack','orbit'].includes(this.phase))throw Error('Destination cannot be changed during descent');this.target={lat:clamp(lat,-1.4,1.4),lon:wrap(lon),name:name||'Custom target'};this._note('Destination set: '+this.target.name)}
 launch(direct=false){if(this.phase!=='pack')throw Error('Already launched');if(!this.hold.has('fighter')||!this.hold.has('harvester'))throw Error('Load at least one fighter and one mining craft');this.phase='orbit';this._note(direct?'Loadout committed for map deployment.':'Entered orbit. Choose destination and wait for launch window.');}
 alignment(){return wrap(this.target.lon+this.planetAngle-this.shipAngle)}
 advance(dt){this.tick++;if(this.phase==='orbit'){this.planetAngle=wrap(this.planetAngle+dt*0.055);this.shipAngle=wrap(this.shipAngle+dt*0.16);return;}
  if(this.phase==='descent'){this.descent.step();const frac=this.descent.t/this.descent.duration;if(this.descent.done){if(this.descent.result.crashed){this.phase='stranded';this.rescue={urgency:'red',reason:'Dropship lost during atmospheric entry',published:false};this._note('Dropship lost. Crew and deployed craft await rescue.');}else{this.phase='surface';this.surfaceEnergy=this.descent.fuel;this.surfaceHull=this.descent.hull;this._note('Cloud break: low-altitude fighter/base airspace. Begin harvest.');}}else if(frac>0.73)this.layer='low-airspace';else if(frac>0.45)this.layer='cloud';else this.layer='upper-air';return;}
  if(this.phase==='surface'){this.threat+=dt*.06;this.surfaceEnergy=Math.max(0,this.surfaceEnergy-dt*.055);if(this.threat>1)this.dropshipHull=Math.max(0,this.dropshipHull-dt*(this.threat-1)*.85);if(this.dropshipHull===0){this.phase='stranded';this.rescue={urgency:'red',reason:'Extraction dropship destroyed',published:false};this._note('Extraction dropship destroyed. Request another player for rescue.')}return;}
  if(this.phase==='evac'){this.evacTimer-=dt;this.surfaceEnergy=Math.max(0,this.surfaceEnergy-dt*.5);if(this.evacTimer<=0){this.phase=this.dropshipHull>0?'safe':'stranded';this._note(this.phase==='safe'?'Extraction complete: cargo and ships recovered.':'Dropship destroyed during ascent.');}}
 }
 // R14 direct map insertion uses the SAME energy cost and deterministic descent as the legacy corridor.
 _beginDescent(){if(this.orbitalEnergy<8)throw Error('Not enough insertion energy');this.orbitalEnergy-=8;const L=DS.defaultLoadout().evaluate();this.descent=new DS.Descent(this.seed+Math.round(this.target.lon*1000),L);this.layer='upper-air';this.phase='descent';this._note('Map drop initiated. Fly toward your selected landing zone; steering burns energy.');}
 launchMapDrop(lat,lon){if(this.phase!=='orbit')throw Error('Map drop requires a ready ship');if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>1.4||Math.abs(lon)>Math.PI)throw Error('Invalid deployment coordinates');this.choose(lat,lon,'Map landing site');this._beginDescent();}
 launchCorridor(){if(this.phase!=='orbit')throw Error('Not in orbit');if(Math.abs(this.alignment())>.26)throw Error('Outside launch window. Advance orbit until the target aligns.');this._beginDescent();}
 steer(v){if(this.phase!=='descent')return;this.descent.command({type:'steer',v:clamp(v,-1,1)});}
 harvest(dt=3){if(this.phase!=='surface')throw Error('Not in low-altitude mining zone');if(this.crystals<=0)throw Error('Crystal vein depleted');if(this.surfaceEnergy<3)throw Error('Insufficient energy for mining');const item=this.hold.firstFit('crystal');if(!item)throw Error('Hold is full or over mass limit: call for evacuation');this.surfaceEnergy=Math.max(0,this.surfaceEnergy-3);this.crystals--;this.mined++;this.threat+=0.07;this._note('Crystal secured ('+this.mined+' mined). Threat activity increasing.');return item;}
 evacuate(){if(this.phase!=='surface')throw Error('Evacuation requires surface deployment');if(this.surfaceEnergy<5)throw Error('Not enough energy to ascend; request rescue');if(this.dropshipHull<=0)throw Error('Dropship destroyed');this.phase='evac';this.evacTimer=8+this.mined*.35;this._note('Ascending with cargo: protect the dropship.');}
 requestRescue(){if(!['stranded','surface'].includes(this.phase))throw Error('Rescue only from surface or stranded state');this.rescue={urgency:this.dropshipHull<=0?'red':'yellow',reason:this.dropshipHull<=0?'Dropship destroyed':'Emergency evacuation',published:false,zone:this.target.name};this.phase='stranded';this._note('Rescue contract DRAFTED locally. NATS rescue board connection required to publish.');return this.rescue;}
 snapshot(){return{phase:this.phase,layer:this.layer,seed:this.seed,tick:this.tick,target:this.target,shipAngle:this.shipAngle,planetAngle:this.planetAngle,alignment:this.alignment(),hold:this.hold.toJSON(),orbitalEnergy:this.orbitalEnergy,descent:this.descent?{x:this.descent.x,vx:this.descent.vx,guide:this.descent.guideAt(this.descent.t),corridorHalf:this.descent.T.corridorHalf,fuel:this.descent.fuel,hull:this.descent.hull,t:this.descent.t,duration:this.descent.duration,scatter:this.descent.result?.scatter}:null,surfaceEnergy:this.surfaceEnergy,surfaceHull:this.surfaceHull,dropshipHull:this.dropshipHull,crystals:this.crystals,mined:this.mined,threat:this.threat,evacTimer:this.evacTimer,rescue:this.rescue,log:this.log.slice()}}
}
return {Mission,Hold,PARTS,rotated,wrap};
});
