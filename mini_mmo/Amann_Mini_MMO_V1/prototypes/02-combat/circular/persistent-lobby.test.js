'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createCircularLobby}=require('../circular-lobby');
test('fixed-roster mini MMO retains hashed admission tokens and restores without world restart',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mini-mmo-roster-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const storePath=path.join(dir,'lobby.json');
 const sent=[];const bus={publish:(...a)=>sent.push(a),subscribe(){}};const l=createCircularLobby(bus,8,{storePath,deployment:true,mining:true});
 const a=l.action('join','',{name:'Alpha',team:0}),b=l.action('join','',{name:'Beta',team:1});l.action('ready',a.token,{ready:true});l.action('ready',b.token,{ready:true});assert.equal(l.attach(a.token),0);assert.equal(l.attach(b.token),1);assert.equal(sent.length,1);
 const disk=fs.readFileSync(storePath,'utf8');assert.ok(!disk.includes(a.token)&&!disk.includes(b.token));
 const recovered=createCircularLobby(bus,8,{storePath,deployment:true,mining:true});assert.equal(recovered.action('state',a.token).me,0);assert.equal(recovered.attach(a.token),0);assert.equal(recovered.attach(a.token),-1);assert.equal(recovered.attach(b.token),1);assert.equal(sent.length,1);assert.throws(()=>recovered.action('join','',{name:'New',team:0}),/closed/);assert.equal(recovered.attach('wrong'),-1);
});
