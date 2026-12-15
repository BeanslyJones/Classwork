'use strict';
// Live NATS contract-board protocol: rescue.open, rescue.bid, rescue.view,
// rescue.list, rescue.accept, rescue.finish. Pilot/accounts and payments not connected.
const {connectBus}=require('../shared/bus-nats.js');
const AMC=require('../shared/constants.js');
const {createRescueBoard}=require('../shared/mission/rescue-board.js');
(async()=>{
 const bus=await connectBus(process.env.BUS||AMC.BUS_URL);
 const board=createRescueBoard();
 const actions={open:m=>board.open(m),bid:m=>board.bid(m),view:m=>board.view(m),list:()=>board.list(),accept:m=>board.accept(m),finish:m=>board.finish(m)};
 for(const [action,handler] of Object.entries(actions))bus.subscribe('rescue.'+action,(msg,subject,reply)=>{
   if(!reply)return;
   try{bus.publish(reply,{ok:true,data:handler(msg||{})})}
   catch(e){bus.publish(reply,{ok:false,error:e.message});console.error(`rescue.${action}: ${e.message}`)}
 });
 console.log('Rescue contract board ready via NATS: request/bid/accept/finish (prototype, no escrow).');
 const stop=async()=>{await bus.close();process.exit(0)};process.once('SIGINT',stop);process.once('SIGTERM',stop);
})().catch(e=>{console.error('Rescue board startup failed:',e);process.exit(1)});
