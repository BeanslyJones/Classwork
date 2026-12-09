'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const http=require('node:http');
const {createBus}=require('../../shared/bus');const {startGateway}=require('../server');
test('gateway answers recovery presence from connected sessions and removes departed seats',async t=>{
  const bus=createBus(),gateway=startGateway(bus,{});const clients=[];
  await new Promise(r=>gateway.server.listen(0,'127.0.0.1',r));
  t.after(async()=>{for(const req of clients)req.destroy();await new Promise(r=>gateway.server.close(r));});
  const connect=()=>new Promise((resolve,reject)=>{
    const req=http.get({host:'127.0.0.1',port:gateway.server.address().port,path:'/events'},res=>{
      let buffer='';res.on('data',chunk=>{buffer+=chunk;if(buffer.includes('event: hello'))resolve(req);});
    });req.on('error',reject);clients.push(req);
  });
  await connect();const second=await connect();
  assert.deepEqual(await bus.request('circular.seats.get',{}),{seats:[0,1]});
  second.destroy();
  for(let i=0;i<50&&gateway.clients.size!==1;i++)await new Promise(r=>setTimeout(r,5));
  assert.deepEqual(await bus.request('circular.seats.get',{}),{seats:[0]});
});
