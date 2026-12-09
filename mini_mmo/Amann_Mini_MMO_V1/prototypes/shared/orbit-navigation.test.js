'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const nav=require('./orbit-navigation');
const {Mission}=require('../02-combat/orbital-mission');

test('R13: old ten-second orbit step preserves canonical angle/tick changes',()=>{
 const m=new Mission(33);m.phase='orbit';const expected=new Mission(33);expected.phase='orbit';
 for(let i=0;i<300;i++)expected.advance(1/30);
 assert.equal(nav.advance(m),300);
 assert.equal(m.tick,expected.tick);assert.equal(m.planetAngle,expected.planetAngle);
 assert.equal(m.shipAngle,expected.shipAngle);
 assert.throws(()=>nav.advance(new Mission()),/only in orbit/);
});
test('R13: auto-alignment enters the original 0.26 rad launch window',()=>{
 for(const lon of [-Math.PI+0.02,-2,-1,0,1,2,Math.PI-0.02]){
  const m=new Mission(33);m.phase='orbit';m.choose(.4,lon);
  const steps=nav.align(m);
  assert.ok(steps<=nav.MAX_ALIGN_STEPS);
  assert.ok(nav.readiness(m.snapshot()).ready,`not aligned for longitude ${lon}`);
  m.launchCorridor();assert.equal(m.phase,'descent');
 }
});
test('R13: readiness requires both alignment and energy and actual orbit phase',()=>{
 const m=new Mission(33);m.phase='orbit';nav.align(m);
 assert.equal(nav.readiness(m.snapshot()).ready,true);
 m.orbitalEnergy=7.9;assert.equal(nav.readiness(m.snapshot()).ready,false);
 m.orbitalEnergy=100;m.phase='surface';assert.equal(nav.readiness(m.snapshot()).ready,false);
 assert.throws(()=>nav.align(m),/only in orbit/);
});
