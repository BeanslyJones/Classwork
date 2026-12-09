'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {isEconomic,createIntakeLimits}=require('./intake');
test('economic commands are classified; movement and combat are not',()=>{
  for(const t of ['buyPart','listPart','installPart','orbitSell','ascend','dockOwn'])assert.equal(isEconomic(t),true,t);
  for(const t of ['order','aim','dodge','launchHold','grab'])assert.equal(isEconomic(t),false,t);
});
test('burst then steady rate, per seat, with separate economic and movement budgets',()=>{
  let t=0;const l=createIntakeLimits({env:{AMANN_ECON_RATE:'2',AMANN_ECON_BURST:'4',AMANN_CMD_RATE:'10',AMANN_CMD_BURST:'20'},now:()=>t});
  let ok=0;for(let i=0;i<10;i++)if(l.allow(0,'buyPart').ok)ok++;assert.equal(ok,4,'economic burst of 4');
  assert.equal(l.allow(0,'order').ok,true,'movement has its own budget');
  assert.equal(l.allow(1,'buyPart').ok,true,'another seat is unaffected');
  t=500;assert.equal(l.allow(0,'buyPart').ok,true,'2/s refills one token in 500 ms');assert.equal(l.allow(0,'buyPart').ok,false);
  let m=0;for(let i=0;i<50;i++)if(l.allow(2,'order').ok)m++;assert.equal(m,20,'movement burst of 20');
  const s=l.stats();assert.ok(s.limitedEcon>0&&s.limitedMove>0);
});
test('the over-limit notice is sent at most once per second per seat',()=>{
  let t=0;const l=createIntakeLimits({env:{AMANN_ECON_RATE:'1',AMANN_ECON_BURST:'1'},now:()=>t});
  l.allow(0,'buyPart');const a=l.allow(0,'buyPart'),b=l.allow(0,'buyPart');
  assert.equal(a.ok,false);assert.equal(a.notify,true);assert.equal(b.notify,false);
  t=1100;assert.equal(l.allow(0,'buyPart').ok,true);assert.equal(l.allow(0,'buyPart').notify,true);
});
