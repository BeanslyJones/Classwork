'use strict';const assert=require('node:assert/strict');const {catalog}=require('./catalog.js');const {Supervisor}=require('./supervisor.js');
(async()=>{const c=catalog();for(const id of ['nats','gateway','simulation','shards','weather','wx-planet','wx-region','wx-local-1','wx-local-2','rescue','integrated-preview'])assert(c[id],`missing service ${id}`);
const ops=new Supervisor(c);assert.equal((await ops.status()).services.length,Object.keys(c).length);
await assert.rejects(ops.start('unknown'),/Unknown service/);
await assert.rejects(ops.launchPreset('unknown'),/Unknown launch preset/);
const s=await ops.stopAll();assert.deepEqual(s.stopped,[]);
assert.equal(ops.nodes.get('simulation').state,'stopped');console.log('Operations catalog/status/preset validation: PASS');})().catch(e=>{console.error(e);process.exit(1)});
