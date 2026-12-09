'use strict';
const assert=require('node:assert/strict');
const F=require('./fleet-blocks.js'),S=require('./fleet-salvage.js'),V=require('./fleet-vector.js');
for(const key of Object.keys(F.PRESETS)){
 const ship=F.makeAssembly(key);const r=F.validate(ship);
 assert.equal(r.ok,true,`${key}: ${r.issues.join('; ')}`);
 assert(r.maxStack<=2,`${key} exceeds three physical levels`);
 assert(r.maxDepth<=F.MAX_ATTACHMENT_DEPTH);
}
assert.equal(F.makeAssembly('dropship').hangarSlots,4);
assert.equal(F.MAX_STACK_LEVELS,3);
assert.equal(F.compatible('wing','outer','engine'),true);
assert.equal(F.compatible('wedge','tip','engine'),false);
const ship=F.makeAssembly('fighter');
assert.throws(()=>F.attach(ship,'engine','nose','tip'),/incompatible/);
assert.throws(()=>F.attach(ship,'turret','left','outer'),/occupied/);
assert.throws(()=>F.attach(ship,'scanner','gun','mount'),/Unknown socket/);
const hauler=F.makeAssembly('hauler');const detached=F.detach(hauler,'cargo');assert(detached.length===2,'detaching parent must remove children');assert(F.validate(hauler).ok);
const invalid=F.makeAssembly('cutter');invalid.nodes[0].z=3;assert(!F.validate(invalid).ok);
const tooMany=F.makeAssembly('dropship');tooMany.hangarSlots=5;assert(!F.validate(tooMany).ok);
const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{})});ctx.save=()=>{};ctx.restore=()=>{};ctx.scale=()=>{};ctx.translate=()=>{};ctx.rotate=()=>{};ctx.roundRect=()=>{};
const draw=V.drawShip(ctx,F.makeAssembly('dropship'),0,0,0,.5,0);assert.equal(draw.passes,3);
for(const mode of ['cutter','hauler']){const r=new S.SalvageRun(mode);for(let i=0;i<450;i++)r.step(1/30);assert(r.cargo>0,`${mode} must collect while moving`);assert(r.energy<100);assert(r.cargo<=r.cfg.cargoMax);}
const drone=new S.SalvageRun('cutter');assert(drone.command('drone'));for(let i=0;i<150;i++)drone.step(1/30);assert(!drone.droneActive);assert(drone.cargo>0);
const stop=new S.SalvageRun('cutter');stop.speed=0;for(let i=0;i<50;i++)stop.step(1/30);assert.equal(stop.phase,'crystallized');
const evac=new S.SalvageRun('hauler');assert(evac.command('extract'));for(let i=0;i<130;i++)evac.step(1/30);assert.equal(evac.phase,'extracted');
console.log('Fleet modules, max-three-layer renderer, salvage, drone, evacuation: PASS');
