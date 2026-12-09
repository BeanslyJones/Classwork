'use strict';
// One cargo/ledger owner per test world. Physics sends certified effects; browsers
// cannot call this service directly. This module is also an independent NATS host.
const {InventoryStore}=require('../../shared/inventory/store');
const {randomUUID}=require('node:crypto');
function startCargoService(bus, filename=':memory:') {
 const store=new InventoryStore(filename),db=store.db;
 db.exec('CREATE TABLE IF NOT EXISTS circular_state(id TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;');
 const read=()=>{const row=db.prepare("SELECT value FROM circular_state WHERE id='world'").get();return row?JSON.parse(row.value):{accounts:{},round:null,crystals:{},holds:{}};};
 function save(s){db.prepare("INSERT INTO circular_state VALUES ('world',?) ON CONFLICT(id) DO UPDATE SET value=excluded.value").run(JSON.stringify(s));}
 function account(s,id){if(!s.accounts[id])s.accounts[id]={minerals:0,credits:0,rooks:3,capacity:1000};return s.accounts[id];}
 function handle(m){
  if(m.op==='read')return read();
  if(!m.id || typeof m.id!=='string')throw Error('Operation ID required');
  return store.operation(m.id,'circular.'+m.op,m,()=>{
   const s=read();
   if(m.op==='provision'){account(s,m.actor);}
   else if(m.op==='market'){
    const a=account(s,m.actor);if(m.action==='sell'){const q=Math.min(a.minerals,100);if(!q)throw Error('No settled minerals to sell');a.minerals-=q;a.credits+=q;}
    else if(m.action==='build'){if(a.credits<40||a.rooks>=6)throw Error('Requires 40 test credits and an available bay (max 6)');a.credits-=40;a.rooks++;}
    else if(m.action==='buy'){if(a.credits<10||a.minerals+10>a.capacity)throw Error('Requires 10 credits and orbital storage');a.credits-=10;a.minerals+=10;}
    else if(m.action==='storage'){if(a.credits<50)throw Error('Requires 50 credits');a.credits-=50;a.capacity+=500;}
    else throw Error('Unknown market action');
   } else if(m.op==='begin'){
    if(s.round&&!s.round.complete)throw Error('Previous round still active');
    s.round={id:m.round,complete:false,checkpoint:null};s.crystals=m.crystals;s.holds={};
    for(const p of m.players){const a=account(s,p.actor);if(a.rooks<1)throw Error('Build a Rook before readying');
     s.holds[p.carrier]={actor:p.actor,capacity:240,minerals:0,status:'surface',role:'dropship'};
     for(const uid of p.rooks)s.holds[uid]={actor:p.actor,capacity:60,minerals:0,status:'aboard',role:'rook'};
     a.rooks-=p.rooks.length;
    }
   } else if(m.op==='commit'){
    if(s.round?.id!==m.round)throw Error('Wrong round');
    for(const e of m.effects){
     const h=s.holds[e.hold];
     if(e.type==='mine'){
      const c=s.crystals[e.crystal];
      if(h?.status!=='surface'||!c)continue;
      const q=Math.max(0,Math.min(e.amount,c.stock,h.capacity-h.minerals));c.stock-=q;h.minerals+=q;
     } else if(e.type==='state') {if(h&&h.status!=='lost'&&h.status!=='orbit')h.status=e.status;}
     else if(e.type==='transfer'){
      const to=s.holds[e.to];if(!h||!to||h.status!=='surface'||to.status!=='surface')continue;
      const q=Math.min(h.minerals,to.capacity-to.minerals);h.minerals-=q;to.minerals+=q;
     } else if(e.type==='loss'){
      if(!h||h.status==='lost'||h.status==='orbit')continue;
      // Hull conversion once; already-mined cargo is not halved a second time.
      const stock=Math.floor(e.material*.5)+h.minerals;h.minerals=0;h.status='lost';
      if(stock)s.crystals[e.crystal]={x:e.x,y:e.y,stock,initial:stock,source:'wreck',rule:'wreck-50-v1'};
     } else if(e.type==='extract'){
      if(!h||['lost','orbit'].includes(h.status))continue;
      // Only default/unencumbered test cargo is admitted by this mode.
      const a=account(s,h.actor);a.minerals+=h.minerals;h.minerals=0;h.status='orbit';
      if(h.role==='rook')a.rooks++;
     } else throw Error('Unknown cargo effect');
    }
    s.round.checkpoint=m.checkpoint;s.round.complete=!!m.complete;
   } else throw Error('Unknown cargo operation');
   save(s);return s;
  });
 }
 const off=bus.subscribe('circular.cargo.request',(m,_s,reply)=>{if(!reply)return;try{bus.publish(reply,{ok:true,state:handle(m)});}catch(e){bus.publish(reply,{ok:false,error:e.message});}});
 return {close(){off();db.close();},read};
}
async function cargoRequest(bus,m){const r=await bus.request('circular.cargo.request',m,2000);if(!r?.ok)throw Error(r?.error||'Cargo authority unavailable');return r.state;}
if(require.main===module)(async()=>{const bus=await require('../../shared/bus-nats').connectBus(process.env.BUS||'nats://localhost:4222');const svc=startCargoService(bus,process.env.CIRCULAR_DB||'data/circular-playtest.sqlite');console.log('Circular cargo authority ready (isolated test economy)');process.on('SIGINT',async()=>{svc.close();await bus.close();process.exit();});})().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={startCargoService,cargoRequest};
