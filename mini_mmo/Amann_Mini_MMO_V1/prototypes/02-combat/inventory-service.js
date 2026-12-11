'use strict';
const {resolve}=require('node:path');
const AMC=require('../shared/constants.js');
const {InventoryStore}=require('../shared/inventory/store.js');
const {attachInventoryService}=require('../shared/inventory/service.js');
const {PersistentMissions}=require('../shared/inventory/mission.js');
const {connectBus}=require('../shared/bus-nats.js');
async function main(){
  const secret=process.env.INVENTORY_SERVICE_TOKEN;
  if(!secret||secret.length<32) throw Error('Set INVENTORY_SERVICE_TOKEN (at least 32 characters) for trusted internal callers only');
  const path=resolve(process.env.INVENTORY_DB||resolve(__dirname,'../../data/inventory.sqlite'));
  const store=new InventoryStore(path);
  let bus;
  try {bus=await connectBus(process.env.BUS||AMC.BUS_URL);}
  catch(e){store.close();throw e;}
  const missions=new PersistentMissions(store);
  const detach=attachInventoryService(bus,store,secret,missions);
  const timer=setInterval(()=>{
    const active=store.db.prepare("SELECT id,actor_id,state FROM deployments WHERE status='active'").all();
    for(const row of active){
      const phase=JSON.parse(row.state).phase;
      if(phase==='stranded'||phase==='safe') continue;
      try{missions.advance(row.id,8);}catch(e){console.error('Mission tick failed:',row.id,e.message);}
    }
  }, 8000/30);
  console.log('Inventory service ready; schema 2; internal API; database:',path);
  let stopping=false;
  const stop=async()=>{if(stopping)return;stopping=true;clearInterval(timer);detach();try{await bus.close();}finally{store.close();}};
  process.once('SIGINT',()=>stop().catch(e=>{console.error(e.message);process.exitCode=1;}));
  process.once('SIGTERM',()=>stop().catch(e=>{console.error(e.message);process.exitCode=1;}));
}
if(require.main===module)main().catch(e=>{console.error('Inventory startup failed:',e.message);process.exitCode=1;});
module.exports={main};
