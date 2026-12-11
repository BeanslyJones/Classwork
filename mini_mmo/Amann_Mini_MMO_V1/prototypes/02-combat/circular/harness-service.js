'use strict';
const C=require('../../shared/constants');
// Bus adapters used by the isolated stores and opt-in durable test launcher.
const {serve, exact, assert, createAssembler} = require('./protocol');
function attachHarnessCargo(bus, store, trust, partitionId = C.CARGO_PARTITION) {
  assert(/^[a-zA-Z0-9_-]+$/.test(partitionId));
  const off=[];
  const bind=(subject,roles,handler)=>off.push(serve(bus,subject,trust,handler,roles));
  const assembler=createAssembler({authorize:ctx=>store.authorize(ctx),prepare:(p,c)=>store.prepare(p,c)});
  const root='circular.v1.';
  bind(root+'cargo.prepare.'+partitionId,['conductor'],(p,c)=>store.prepare(p,c));
  bind(root+'cargo.fragment.'+partitionId,['conductor'],(p,c)=>assembler.accept(p,c));
  bind(root+'cargo.decide.'+partitionId,['conductor'],(p,c)=>store.decide(p,c));
  bind(root+'cargo.snapshot.'+partitionId,['conductor'],(p,c)=>store.snapshot(p,c));
  bind(root+'cargo.provenance.'+partitionId,['gateway'],(p,c)=>store.provenance(p,c));
  bind(root+'cargo.read.'+partitionId,['gateway'],(p,c)=>store.read(p,c));
  bind(root+'events.get.'+partitionId,['consumer'],(p,c)=>store.eventsAfter(p,c));
  bind(root+'events.ack.'+partitionId,['consumer'],(p,c)=>store.ackEvents(p,c));
  bind(root+'events.cursor.'+partitionId,['consumer'],(p,c)=>store.cursor(p,c));
  bind(root+'admin.'+partitionId,['supervisor'],(p,c)=>{
    exact(p,['action','request']);
    assert(['bootstrap','activate','health'].includes(p.action));
    if(p.action==='health'){exact(p.request,[]);return store.health(c);}
    return store[p.action](p.request,c);
  });
  return ()=>{off.forEach(fn=>fn());assembler.clear();};
}
function attachHarnessJournal(bus,journal,trust) {
  const off=[
    serve(bus,'circular.v1.intent',trust,(p,c)=>journal.acceptIntent(p,c),['gateway']),
    serve(bus,'circular.v1.result.get',trust,(p,c)=>journal.getResult(p,c),['gateway'])
  ];
  return ()=>off.forEach(fn=>fn());
}
module.exports={attachHarnessCargo,attachHarnessJournal};
