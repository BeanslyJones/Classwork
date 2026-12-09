'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const http=require('node:http'),{once}=require('node:events');
const PV=require('./private-view');
const snap=()=>({tick:5,deployment:{ships:[
 {id:0,owner:0,role:'dropship',sortie:{phase:'orbit'},layout:{grid:{w:16,h:14},items:[{uid:'a',type:'recharge-bay',x:2,y:2}]}},
 {id:4,owner:1,role:'dropship',sortie:{phase:'orbit'},layout:{grid:{w:9,h:9},items:[{uid:'b',type:'battery',x:1,y:1}]}}]},
 mining:{components:[{serial:1,state:'installed',type:'battery',rank:1,x:9,y:9,rotation:90,owner:'pilot:0'},{serial:2,state:'installed',type:'radiator',rank:0,x:3,y:3,rotation:0,owner:'pilot:1'},{serial:3,state:'orbit',type:'capacitor',rank:2,owner:'pilot:0'}]}});

test('interiors are split off the shared snapshot and returned per seat',()=>{
 const s=snap(),priv=PV.split(s);
 assert.ok(s.deployment.ships.every(x=>x.layout===undefined),'no layout in the shared snapshot');
 assert.ok(s.mining.components.every(p=>p.x===undefined&&p.y===undefined&&p.rotation===undefined),'no positions in the shared snapshot');
 assert.equal(s.mining.components.length,3,'the parts themselves (type, rank, state) stay public');
 assert.deepEqual(Object.keys(priv).sort(),['0','1']);
 assert.equal(priv[0].ships[0].grid.w,16);assert.equal(priv[1].ships[4].grid.w,9);assert.equal(priv[0].ships[4],undefined,'seat 0 gets nothing of seat 1');
 assert.deepEqual(priv[0].parts[1],{x:9,y:9,rotation:90});assert.equal(priv[0].parts[2],undefined);assert.deepEqual(priv[1].parts[2],{x:3,y:3,rotation:0});
 assert.ok(!JSON.stringify(s).includes('recharge-bay')&&!JSON.stringify(s).includes('"x":9'));
});
test('the owner\'s screen merges only its own interior back in',()=>{
 const s=snap(),priv=PV.split(s),mine=PV.merge(JSON.parse(JSON.stringify(s)),priv[0]);
 assert.equal(mine.deployment.ships[0].layout.items[0].type,'recharge-bay');assert.equal(mine.deployment.ships[1].layout,undefined,'another captain\'s interior is not there');
 assert.equal(mine.mining.components[0].x,9);assert.equal(mine.mining.components[1].x,undefined);
 assert.deepEqual(PV.merge({deployment:{ships:[]}},null),{deployment:{ships:[]}},'no private data: nothing changes');
});
test('splitting twice changes nothing more; nothing to split is fine',()=>{
 const s=snap();PV.split(s);assert.deepEqual(PV.split(s),{});assert.deepEqual(PV.split({}),{});assert.deepEqual(PV.split(null),{});
});
test('gateway: every screen gets the shared snapshot without interiors; only the owning seat gets a priv event with its own',async()=>{
 process.env.CIRCULAR_DROP='';
 const {createServer}=require('./server');const game=createServer();game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
 const port=game.server.address().port,got=[[],[]];
 const open=(i)=>new Promise(res=>{http.get({host:'127.0.0.1',port,path:'/events',headers:{accept:'text/event-stream'}},r=>{r.setEncoding('utf8');let t='';r.on('data',c=>{t+=c;let at;while((at=t.indexOf('\n\n'))>=0){got[i].push(t.slice(0,at));t=t.slice(at+2);}});res(r);});});
 const r0=await open(0),r1=await open(1);await new Promise(r=>setTimeout(r,300));
 const hello=got.map(g=>JSON.parse((g.find(m=>m.startsWith('event: hello'))||'').split('data: ')[1]||'{}'));
 const seats=hello.map(h=>h.seat);
 game.bus.publish('state.full',snap());await new Promise(r=>setTimeout(r,300));
 try{
  for(const g of got){const sn=g.filter(m=>m.startsWith('event: snap'));assert.ok(sn.length>0);for(const m of sn){assert.ok(!m.includes('recharge-bay')&&!m.includes('"layout"'),'no interior in a shared snapshot');}}
  const priv=got.map(g=>g.filter(m=>m.startsWith('event: priv')).map(m=>JSON.parse(m.split('data: ')[1])));
  const owners=seats.map((s,i)=>[s,i]).filter(([s])=>s===0||s===1);
  for(const [seat,i] of owners){assert.equal(priv[i].length,1,'seat '+seat+' got its own interior once');assert.ok(priv[i][0].ships[seat===0?0:4],'its own ship');assert.equal(priv[i][0].ships[seat===0?4:0],undefined,'not the other captain\'s');}
  game.bus.publish('state.full',snap());await new Promise(r=>setTimeout(r,200));
  const again=got.map(g=>g.filter(m=>m.startsWith('event: priv')).length);for(const [,i] of owners)assert.equal(again[i],1,'unchanged interior is not sent again');
 }finally{r0.destroy();r1.destroy();game.server.close();game.bus?.close?.();}
});
