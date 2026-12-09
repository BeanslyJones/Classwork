'use strict';
// Dedicated cargo process for the opt-in distributed integration fixture.
const fs=require('node:fs');
const path=require('node:path');
const P=require('./protocol');
const {connectBus}=require('../../shared/bus-nats');
const {openCargoStore}=require('./cargo-store');
const {attachHarnessCargo}=require('./harness-service');
const {startHeartbeat}=require('./service-beat'); // build 66: the service table
(async()=>{
  P.assert(process.env.CIRCULAR_DURABLE==='1'&&process.env.CIRCULAR_DROP==='1','INVALID_DURABLE_CONFIGURATION');
  require('./runtime-host').validateDurableConfig();
  const trust=P.validateTrust(JSON.parse(fs.readFileSync(process.env.CIRCULAR_TRUST_PATH,'utf8')));
  trust.G=P.validateTrust({G:JSON.parse(fs.readFileSync(path.join(process.env.CIRCULAR_DATA_DIR,'gateway-read.json'),'utf8'))}).G;
  const bus=await connectBus(process.env.BUS||'nats://localhost:4222');
  const store=openCargoStore(path.join(process.env.CIRCULAR_DATA_DIR,'cargo.sqlite'));
  const off=attachHarnessCargo(bus,store,trust,'cargo-1');
  const heartbeat=()=>bus.publish('circular.v1.health.cargo.cargo-1',{role:'cargo',pid:process.pid});
  const timer=setInterval(heartbeat,1000);timer.unref();heartbeat();
  const stopBeat=startHeartbeat({bus,role:'cargo',n:0});
  async function stop(){clearInterval(timer);stopBeat();off();store.close();await bus.close();process.exit(0);}
  process.once('SIGINT',stop);process.once('SIGTERM',stop);
})().catch(e=>{console.error('Circular cargo worker failed:',e.code||e.message);process.exit(1);});
