'use strict';
// API/geometry smoke checks for browsers where headless WebGL is disabled.
// Deliberately does NOT claim to compile actual shaders or measure GPU timings.
const assert = require('assert');
const contexts=[];
function makeContext(){
  const c = new Proxy({draws:0, uploads:0,
    createShader:()=>({}),createProgram:()=>({}),createTexture:()=>({}),
    createVertexArray:()=>({}),createBuffer:()=>({}),
    getShaderParameter:()=>true,getProgramParameter:()=>true,
    getUniformLocation:()=>({}),
    drawArrays(){this.draws++},drawArraysInstanced(){this.draws++},
    texImage2D(){this.uploads++}
  },{get(t,k){if(k in t)return t[k];if(k===Symbol.toStringTag)return 'GLStub';
      if(/^[A-Z_0-9]+$/.test(String(k)))return 1;return ()=>{};}});
  contexts.push(c);return c;
}
global.window={devicePixelRatio:1};
global.document={createElement(){return {
  width:0,height:0,clientWidth:800,clientHeight:600,
  getContext(type){return type==='webgl2'?makeContext():null;}
}}};
global.performance=require('perf_hooks').performance;
require('./projectile-gpu.js');
const FX=window.AmannProjectileGPU.makeRenderer();
assert(FX,'GPU FX renderer constructed');
FX.draw([
  {active:true,x:1,y:2,vx:4,vy:5,kind:0,team:0,vsCap:0},
  {active:true,x:10,y:2,vx:4,vy:5,kind:3,team:1,arm:0,target:4},
  {active:false,x:0,y:0}
], [{x:3,y:4,r:30,age:.1,big:false}], {ox:100,oy:100,scale:1},0);
assert.strictEqual(FX.stats.projectiles,2);
assert.strictEqual(FX.stats.impacts,1);
assert.strictEqual(FX.stats.drawCalls,1);
assert.strictEqual(contexts[0].draws,1);
require('./ship-gpu.js');
const SH=window.AmannShipGPU.makeRenderer({fighter:[[1.4,0],[.2,.4],[-1,.4],[-1,0]]});
SH.draw([{state:'alive',id:0,team:0,owner:0,x:10,y:20,heading:0,cls:'fighter'}],
  {fighter:{size:1}}, {T:{unitRadius:10,crystallizeSec:1}},
  {ox:400,oy:300,scale:1},1,0,0,'skirmish',null);
assert.strictEqual(SH.stats.ships,1);
assert.strictEqual(SH.stats.drawCalls,1);
const GPU=require('../shared/wx/gpu.js');
const w=GPU.createRenderer({dim:.55,spacing:80,veil:true});
assert(w && w.veilCanvas,'foreground gas canvas created');
w.setVeilStrength(.16);
let fieldSamples=0;
const client={sampleLocal(x,y,out){fieldSamples++;for(let i=0;i<12;i++)out[i]=0;
  out[8]=.8;out[9]=.2;}};
const cam={W:800,H:600,x0:0,y0:0,upp:1,fitUpp:1};
w.draw(client,cam);
assert(w.stats.samples>0);
assert.strictEqual(fieldSamples,w.stats.samples,'gas sampled once, not once per layer');
assert.strictEqual(w.stats.veilDraws,1);
assert.strictEqual(contexts[2].uploads,1);
assert.strictEqual(contexts[3].uploads,1);
w.draw(client,cam);
assert.strictEqual(fieldSamples,w.stats.samples,'cached field reused on second frame');
assert.strictEqual(w.stats.veilDraws,2);
console.log('PASS: shader renderers instantiate, one instanced projectile draw, cached gas field reused by foreground, ship batch intact.');
