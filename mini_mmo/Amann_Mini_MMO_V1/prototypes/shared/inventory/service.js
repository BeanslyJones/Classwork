'use strict';
const C=require('../constants.js');
const {timingSafeEqual}=require('node:crypto');
function authorized(value,secret) {
  if(typeof value!=='string') return false;
  const a=Buffer.from(value),b=Buffer.from(secret);
  return a.length===b.length && timingSafeEqual(a,b);
}
// Internal trusted-gateway protocol only. Token must never be shipped to browsers.
function attachInventoryService(bus,store,secret,missions) {
  if(typeof secret!=='string'||secret.length<C.TOKEN_MIN_BYTES) throw Error('INVENTORY_SERVICE_TOKEN must contain at least 32 characters');
  const actions={
    health:()=>store.health(),
    read:m=>store.inventory(m.actorId,m.containerId),
    transfer:m=>store.transfer(m.operationId,m.actorId,m.transfer)
  };
  if(missions) Object.assign(actions,{
    'mission.start':m=>missions.start(m.operationId,m.actorId,m.request),
    'mission.state':m=>missions.state(m.actorId,m.missionId),
    'mission.command':m=>missions.command(m.operationId,m.actorId,m.missionId,m.expectedRevision,m.action,m.args),
    'mission.abandon':m=>missions.abandon(m.operationId,m.actorId,m.missionId),
    'mission.settle':m=>missions.settle(m.operationId,m.actorId,m.missionId)
  });
  const off=Object.entries(actions).map(([action,handle])=>bus.subscribe('inventory.'+action,(m,_s,reply)=>{
    if(!reply) return;
    if(!m||!authorized(m.serviceToken,secret)) {bus.publish(reply,{ok:false,error:'Unauthorized service caller'});return;}
    try {bus.publish(reply,{ok:true,data:handle(m)});}
    catch(e) {bus.publish(reply,{ok:false,error:e.message});}
  }));
  return ()=>off.forEach(fn=>fn());
}
module.exports={attachInventoryService};
