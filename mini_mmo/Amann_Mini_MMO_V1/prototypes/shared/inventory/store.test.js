'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {spawnSync}=require('node:child_process');
const {InventoryStore}=require('./store');
const {attachInventoryService}=require('./service');
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'aa-inventory-')),path=join(dir,'state.sqlite');
 const s=new InventoryStore(path);
 t.after(()=>{try{s.close();}catch{}rmSync(dir,{recursive:true,force:true});});
 s.provision('p1',{playerId:'p',name:'Pilot',containerId:'station'});
 s.provision('p2',{playerId:'p',name:'Pilot',containerId:'hold',kind:'hold',capacity:10});
 s.provision('p3',{playerId:'other',name:'Other',containerId:'other-hold'});
 s.grant('g1',{itemId:'ship',definitionId:'fighter',ownerId:'p',containerId:'station',unitMass:8});
 return {s,path};
}
const transfer={itemId:'ship',fromContainerId:'station',toContainerId:'hold',expectedRevision:0};
test('transfer and retry survive a new process',t=>{
 const {s,path}=fixture(t),result=s.transfer('move','p',transfer);
 s.close();
 const script=`const {InventoryStore}=require(${JSON.stringify(require.resolve('./store'))}); const s=new InventoryStore(process.argv[1]); console.log(JSON.stringify({result:s.transfer('move','p',${JSON.stringify(transfer)}),inventory:s.inventory('p','hold')})); s.close();`;
 const p=spawnSync(process.execPath,['-e',script,path],{encoding:'utf8'});
 assert.equal(p.status,0,p.stderr);const data=JSON.parse(p.stdout);
 assert.deepEqual(data.result,result);assert.equal(data.inventory.items.length,1);assert.equal(data.inventory.items[0].revision,1);
});
test('different request cannot reuse committed operation ID',t=>{
 const {s}=fixture(t);s.transfer('move','p',transfer);
 assert.throws(()=>s.transfer('move','p',{...transfer,expectedRevision:1}),/reused/);
});
test('foreign actor and foreign destination denied',t=>{
 const {s}=fixture(t);
 assert.throws(()=>s.transfer('bad','other',transfer),/not owned/);
 assert.throws(()=>s.transfer('bad2','p',{...transfer,toContainerId:'other-hold'}),/not owned/);
 assert.equal(s.inventory('p','station').items.length,1);
 assert.equal(s.db.prepare('SELECT COUNT(*) AS n FROM operations WHERE id LIKE ?').get('bad%').n,0);
});
test('capacity rejection preserves source and operation can retry after correction',t=>{
 const {s}=fixture(t);
 s.grant('g2',{itemId:'cargo',definitionId:'ore',ownerId:'p',containerId:'hold',unitMass:5});
 assert.throws(()=>s.transfer('move','p',transfer),/capacity/);
 assert.equal(s.inventory('p','station').items.length,1);
 s.transfer('unload','p',{itemId:'cargo',fromContainerId:'hold',toContainerId:'station',expectedRevision:0});
 s.transfer('move','p',transfer);assert.equal(s.inventory('p','hold').mass,8);
});
test('two connections cannot apply a stale transfer',t=>{
 const {s,path}=fixture(t),other=new InventoryStore(path);
 try{s.transfer('a','p',transfer);assert.throws(()=>other.transfer('b','p',transfer),/Stale/);}finally{other.close();}
 assert.equal(s.inventory('p','hold').items.length,1);
});
test('failure while writing audit event rolls back item and receipt',t=>{
 const {s}=fixture(t);
 s.db.exec("CREATE TRIGGER fail_event BEFORE INSERT ON events BEGIN SELECT RAISE(ABORT,'forced failure'); END;");
 assert.throws(()=>s.transfer('move','p',transfer),/forced failure/);
 assert.equal(s.inventory('p','station').items[0].revision,0);
 assert.equal(s.db.prepare('SELECT COUNT(*) AS n FROM operations WHERE id=?').get('move').n,0);
 s.db.exec('DROP TRIGGER fail_event');s.transfer('move','p',transfer);
});
test('abrupt process death rolls back an uncommitted change',t=>{
 const {s,path}=fixture(t);
 const script=`const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync(process.argv[1]);db.exec("BEGIN IMMEDIATE; UPDATE items SET container_id='hold',revision=1 WHERE id='ship';");process.kill(process.pid,'SIGKILL');`;
 const p=spawnSync(process.execPath,['-e',script,path],{encoding:'utf8'});
 assert.notEqual(p.status,0);assert.equal(s.inventory('p','station').items[0].revision,0);
});
test('internal API rejects missing token; exposes no item grant endpoint',t=>{
 const {s}=fixture(t),handlers=new Map(),replies=[];
 const bus={subscribe:(key,fn)=>{handlers.set(key,fn);return()=>handlers.delete(key);},publish:(_s,r)=>replies.push(r)};
 const secret='a'.repeat(32),detach=attachInventoryService(bus,s,secret);
 handlers.get('inventory.transfer')({actorId:'p',operationId:'move',transfer},'', 'reply');
 assert.equal(replies.pop().ok,false);
 handlers.get('inventory.transfer')({serviceToken:secret,actorId:'p',operationId:'move',transfer},'','reply');
 assert.equal(replies.pop().ok,true);assert.equal(handlers.has('inventory.grant'),false);
 detach();assert.equal(handlers.size,0);
});
