'use strict';
const assert=require('node:assert/strict');
const {Sim}=require('./sim.js');
const sim=new Sim(42,null,null,{mode:'stress',count:500,stationaryTest:true});
assert.equal(sim.units.length,1000);
const before=sim.units.map(u=>[u.x,u.y,u.energy,u.state]);
for(let i=0;i<90;i++){sim.command({type:'dodge',unit:0});sim.step();}
assert.deepEqual(sim.units.map(u=>[u.x,u.y,u.energy,u.state]),before);
assert.equal(sim.tick,90);assert.equal(sim.projectiles.filter(p=>p.active).length,0);assert.equal(sim.wrecks.length,0);
assert.equal(sim.pending.length,0);assert.equal(sim.snapshot().stationaryTest,true);
const ordinary=new Sim(42,null,null,{mode:'stress',count:500});
assert.equal(ordinary.stationaryTest,false);ordinary.step();
assert.ok(ordinary.units.some((u,i)=>u.x!==before[i][0]||u.y!==before[i][1]));
console.log('PASS stationary 1000-ship fixture: fixed state, no weapons/wrecks, snapshots tagged, normal mode still moves');
