'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const base='../../prototypes/02-combat/circular/';
const {openCargoStore}=require(base+'cargo-store');
const {fixture}=require(base+'mining');
const {contexts}=require(base+'fixtures');
const {rooksPerPilot}=require('./defaults.json');
test('a failure after asset insertion rolls back the entire enlarged grant, then retry succeeds',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amann-rollback-'));
  const file=path.join(dir,'trial.sqlite');
  const store=openCargoStore(file),db=new DatabaseSync(file);
  t.after(()=>{db.close();store.close();fs.rmSync(dir,{recursive:true,force:true});});
  const f=fixture({dropSeats:Array.from({length:15},(_,i)=>i),mining:{version:1},
    deployment:{version:1,rooksPerPilot,unload:'sequential'}},'rollback');
  db.exec("CREATE TRIGGER trial BEFORE INSERT ON cd_grant_members BEGIN SELECT RAISE(ABORT,'injected-grant-failure'); END");
  assert.throws(()=>store.bootstrap(f,contexts.supervisor),/injected-grant-failure/);
  for(const table of ['cd_assets','cd_grants','cd_grant_members','cd_lots','cd_component_history'])
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM '+table).get().n,0);
  db.exec('DROP TRIGGER trial');
  assert.equal(store.bootstrap(f,contexts.supervisor).status,'BOOTSTRAPPED');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM cd_assets').get().n,f.assets.length);
});
test('oversized input must exactly match the generated default mining inventory',()=>{
  const validate=require('./validate.cjs');
  const make=dropSeats=>fixture({dropSeats,mining:{version:1},
    deployment:{version:1,rooksPerPilot,unload:'sequential'}},'negative');
  const seats=Array.from({length:15},(_,i)=>i);
  const f=make(seats);
  validate(f);
  for(const mutate of [
    g=>g.assets.find(a=>a.kind==='crystal').quantity--,
    g=>g.assets.find(a=>a.kind==='wallet').quantity++,
    g=>g.lots=Array.from({length:129},()=>({})),
    g=>g.grants[0].holdIds.pop(),
    g=>g.assets.push(g.assets[0]),
    g=>g.assets[0]=null,
  ]) {
    const altered=structuredClone(f);
    mutate(altered);
    assert.throws(()=>validate(altered),/INVALID_SCHEMA/);
  }
  assert.throws(()=>validate(make([...seats,0])),/INVALID_SCHEMA/);
  assert.throws(()=>validate(make([...seats,Number(process.env.AMANN_MAX_SEATS)])),/INVALID_SCHEMA/);
});
for (const n of [15,250]) test('authorized bootstrap and durable replay for '+n+' pilots',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cargo-replay-'));
  const file=path.join(dir,'trial.sqlite');
  let store=openCargoStore(file);
  const db=new DatabaseSync(file,{readOnly:true});
  t.after(()=>{db.close();store.close();fs.rmSync(dir,{recursive:true,force:true});});
  const make=(n,round)=>fixture({dropSeats:Array.from({length:n},(_,i)=>i),mining:{version:1},
    deployment:{version:1,rooksPerPilot,unload:'sequential'}},round);
  const f=make(n,'trial');
  const save=g=>store.bootstrap(g,contexts.supervisor);
  const counts=()=>['cd_assets','cd_grants','cd_grant_members','cd_component_history'].map(table=>
    db.prepare('SELECT COUNT(*) AS n FROM '+table).get().n);
  assert.equal(store.bootstrap(f,contexts.gateway).error,'UNAUTHORIZED');
  assert.equal(save(make(251,'too-many')).error,'INVALID_SCHEMA');
  const duplicate=structuredClone(f);
  duplicate.assets[1]=duplicate.assets[0];
  assert.equal(save(duplicate).error,'INVALID_SCHEMA');
  assert.deepEqual(counts(),[0,0,0,0]);
  const first=save(f);
  assert.equal(first.status,'BOOTSTRAPPED');
  const snapshot=()=>db.prepare('SELECT * FROM cd_assets ORDER BY asset_id').all();
  const assets=snapshot();
  const expected=[f.assets.length,n,n*(rooksPerPilot+1),f.assets.filter(a=>a.kind==='crystal').length];
  assert.deepEqual(counts(),expected);
  assert.equal(db.prepare('SELECT COUNT(DISTINCT serial) AS n FROM cd_component_history').get().n,expected.at(-1));
  assert.deepEqual(save(f),first);
  store.close();store=openCargoStore(file);
  assert.deepEqual(save(f),first);
  assert.equal(save(make(n,'changed')).error,'ID_REUSE');
  assert.deepEqual(counts(),expected);
  assert.deepEqual(snapshot(),assets);
});
