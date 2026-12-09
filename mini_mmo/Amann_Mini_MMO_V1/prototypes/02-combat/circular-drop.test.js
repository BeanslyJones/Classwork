'use strict';
process.env.CIRCULAR_DROP = '1';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {once} = require('node:events');
const {createServer} = require('./server');

for (const count of [1,3,4,8]) test('HTTP lobby to R15 simulation with '+count+' pilots',async () => {
  const game = createServer();
  // This test verifies admission/spawn geometry, not elapsed-time movement.
  // Freeze before asynchronous HTTP work so slow CI cannot move the ships.
  game.bus.publish('ctl',{type:'pause',value:true});
  const clients = [];
  game.server.listen(0,'127.0.0.1');
  await once(game.server,'listening');
  const base = 'http://127.0.0.1:'+game.server.address().port;
  async function post(op, token, body) {
    return fetch(base+'/drop/'+op,{method:'POST',headers:{'x-drop-token':token||''},body:JSON.stringify(body)});
  }
  try {
    assert.match(await (await fetch(base)).text(),/Circular Drop/);
    const pilots=[];
    for(let i=0;i<count;i++) pilots.push(await (await post('join','',{name:'Pilot '+i,team:i%2})).json());
    for(let i=0;i<count;i++) {
      const state=await (await post('ready',pilots[i].token,{ready:true})).json();
      assert.equal(state.phase,i===count-1?'boarding':'open');
    }
    assert.equal((await post('join','',{name:'Late',team:0})).status,409);
    assert.equal((await fetch(base+'/events?dropToken=invalid')).status,403);
    for(const pilot of pilots) {
      const abort=new AbortController();clients.push(abort);
      const stream=await fetch(base+'/events?dropToken='+pilot.token,{signal:abort.signal,headers:{'accept-encoding':'identity'}});
      assert.equal(stream.status,200);
    }
    assert.equal(game.sim.mode,'circular');
    assert.equal(game.sim.units.length,count);
    assert.deepEqual(game.sim.units.map(u=>u.owner),pilots.map(p=>p.me));
    for(let i=0;i<count;i++) {
      const angle=2*Math.PI*i/count;
      const unit=game.sim.units[i];
      assert.equal(unit.team,i%2);
      assert(Math.hypot(unit.x-game.sim.T.spawnDist*Math.cos(angle),unit.y-game.sim.T.spawnDist*Math.sin(angle))<4);
    }
  } finally {
    for(const c of clients)c.abort();
    game.server.closeAllConnections();
    await new Promise(resolve=>game.server.close(resolve));
  }
});
