'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {catalog,root}=require('./catalog.js');
const {Supervisor,checkNats}=require('./supervisor.js');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<50;i++){if(await fn())return;await wait(100);}throw Error('Broker lifecycle timed out');}
(async()=>{
 assert.equal(catalog('win32').nats.cmd,path.join(root,'nats-server.exe'));
 assert.equal(catalog('linux').nats.cmd,'nats-server');
 assert.equal(catalog('darwin').nats.cmd,'nats-server');
 if(!process.env.AMANN_TEST_NATS_BIN){console.log('PASS platform selection; lifecycle test requires AMANN_TEST_NATS_BIN');return;}
 if(await checkNats())throw Error('Port 4222 already has a broker; leaving it untouched. Run in an isolated test environment.');
 const service={nats:{...catalog().nats,cmd:process.env.AMANN_TEST_NATS_BIN}};
 const owner=new Supervisor(service),observer=new Supervisor(service);
 try{
  await owner.start('nats');await until(()=>checkNats());assert.ok(owner.nodes.get('nats').pid);
  assert.equal((await owner.status()).services[0].state,'connected');
  assert.equal((await observer.start('nats')).state,'external');
  await observer.stop('nats');await observer.stopAll();observer.close();
  assert.equal(await checkNats(),true);assert.ok(owner.nodes.get('nats').child);
  await owner.stop('nats');await until(async()=>!owner.nodes.get('nats').child&&!(await checkNats()));
  await owner.start('nats');await until(()=>checkNats());
  await owner.stopAll();await until(async()=>!owner.nodes.get('nats').child&&!(await checkNats()));
  console.log('PASS bundled path selection, real broker start/stop/restart, Stop managed services, external broker protection');
 }finally{observer.close();owner.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
