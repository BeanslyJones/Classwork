'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const {createCircularLobby}=require('./circular-lobby');
const bus={publish(){},subscribe(){}};
const tmp=()=>path.join(fs.mkdtempSync(path.join(os.tmpdir(),'lobby-login-')),'lobby-roster.json');

test('password required when passwords are on; names are unique',()=>{
  const l=createCircularLobby(bus,8,{passwords:true});
  assert.throws(()=>l.action('join','',{name:'Ann',team:0}),/password/);
  assert.throws(()=>l.action('join','',{name:'Ann',password:'abc',team:0}),/password/);
  const a=l.action('join','',{name:'Ann',password:'secret1',team:0});
  assert.ok(a.token&&a.passwords===true);
  assert.throws(()=>l.action('join','',{name:'ann',password:'secret2',team:1}),/taken/);
});
test('no password needed when passwords are off (existing behaviour)',()=>{
  const l=createCircularLobby(bus,8,{});
  assert.ok(l.action('join','',{name:'Ann',team:0}).token);
});
test('password hash is stored, never the password; state does not expose it',()=>{
  const file=tmp();
  const l=createCircularLobby(bus,8,{passwords:true,storePath:file});
  const a=l.action('join','',{name:'Ann',password:'secret1',team:0});
  l.action('ready',a.token,{ready:true});
  const raw=fs.readFileSync(file,'utf8');
  assert.ok(!raw.includes('secret1'));assert.match(raw,/"pw":"[a-f0-9]{32}:[a-f0-9]{64}"/);
  assert.ok(!JSON.stringify(l.action('state',a.token)).includes('pw'));
});
test('login from a new browser after the roster is closed; survives restart; old token replaced',()=>{
  const file=tmp();
  let l=createCircularLobby(bus,8,{passwords:true,storePath:file});
  const a=l.action('join','',{name:'Ann',password:'secret1',team:0});
  l.action('ready',a.token,{ready:true});
  assert.throws(()=>l.action('join','',{name:'Bob',password:'secret1',team:1}),/closed/);
  assert.equal(l.action('state','').me,undefined);
  assert.throws(()=>l.action('login','',{name:'Ann',password:'wrong'}),/Wrong username or password/);
  const b=l.action('login','',{name:'ann',password:'secret1'});
  assert.equal(b.me,0);assert.notEqual(b.token,a.token);
  assert.equal(l.attach(b.token),0);
  assert.equal(l.action('state',a.token).me,undefined);
  l=createCircularLobby(bus,8,{passwords:true,storePath:file});
  const c=l.action('login','',{name:'Ann',password:'secret1'});
  assert.equal(c.me,0);
});
test('five wrong passwords lock the name for a while',()=>{
  const l=createCircularLobby(bus,8,{passwords:true});
  const a=l.action('join','',{name:'Ann',password:'secret1',team:0});
  for(let i=0;i<5;i++)assert.throws(()=>l.action('login','',{name:'Ann',password:'bad'+i}),/Wrong username/);
  assert.throws(()=>l.action('login','',{name:'Ann',password:'secret1'}),/Too many/);
});
