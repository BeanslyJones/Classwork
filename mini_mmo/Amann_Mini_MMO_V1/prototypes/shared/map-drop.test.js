'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),g=require('./map-drop');
test('R14 map click maps flat planet coordinates and rejects off-map targets',()=>{
 assert.deepEqual(g.targetAt(.5,.5),{lat:0,lon:0});
 assert.ok(Math.abs(g.targetAt(.0,.0).lat-1.4)<1e-12);
 assert.ok(Math.abs(g.targetAt(1,1).lat+1.4)<1e-12);
 assert.ok(Math.abs(g.targetAt(.75,.5).lon-Math.PI/2)<1e-12);
 assert.deepEqual(g.mapClickToTarget(250,250,500,500),{lat:0,lon:0});
 for(const xy of [[-1,.5],[.5,1.1],[NaN,0]])assert.throws(()=>g.targetAt(...xy),/Outside/);
 assert.throws(()=>g.mapClickToTarget(1,2,0,100),/bounds/);
});
test('R14 descending camera starts 100x out, ends 1x in, monotone and bounded',()=>{
 const d={t:0,duration:30},start=g.camera(d),end=g.camera({...d,t:30});
 assert.equal(start.zoom,100);assert.equal(end.zoom,1);
 assert.equal(start.worldWidth,g.WIDTH);assert.ok(Math.abs(end.worldWidth-g.WIDTH/100)<1e-8);
 let last=Infinity;for(let i=0;i<=100;i++){
  const z=g.camera({t:i*.3,duration:30}).zoom;assert.ok(z<=last+1e-8);last=z;
 }
 assert.equal(g.camera({t:15,duration:30}).zoom,10);
 assert.equal(g.progress({t:30,duration:30},10),1);
 assert.equal(g.progress({t:0,duration:30},-10),0);
});
test('R14 target projection wraps longitude and clamps latitude',()=>{
 assert.ok(Math.abs(g.location({lat:0,lon:0}).x-g.WIDTH/2)<1e-8);
 assert.ok(Math.abs(g.location({lat:0,lon:0}).y-g.HEIGHT/2)<1e-8);
 assert.equal(g.location({lat:1.4,lon:0}).y,0);
 assert.equal(g.location({lat:-1.4,lon:0}).y,g.HEIGHT);
 assert.throws(()=>g.location({lat:0,lon:NaN}),/Invalid/);
});
