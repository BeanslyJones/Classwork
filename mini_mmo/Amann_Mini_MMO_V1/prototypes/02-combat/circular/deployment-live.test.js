'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),net=require('node:net'),http=require('node:http');
const {spawn}=require('node:child_process'),{randomUUID}=require('node:crypto');
const {connectBus}=require('../../shared/bus-nats');
const broker=process.env.CIRCULAR_NATS_SERVER,sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label){const end=Date.now()+40000;while(Date.now()<end){if(await fn())return;await sleep(25);}throw Error('Timed out: '+label);}
async function port(){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
async function stop(child){if(child.exitCode!==null||child.signalCode)return;child.kill('SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),sleep(1500)]);if(child.exitCode===null&&!child.signalCode)child.kill('SIGKILL');}
for(const mining of [false,true])test('real HTTP lobby '+(mining?'mines with cargo restart':'deploys three fleets')+'; authority, passenger loss and worker recovery hold over NATS',{skip:!broker,timeout:75000},async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'deployment-live-')),p=await port(),web=await port();
  const children=[],streams=[],ownedPids=new Set(),workers=new Map(),frames=[],errors=[];let log='',bus,cargoPid;
  const env={...process.env,BUS:'nats://127.0.0.1:'+p,NATS_PREFIX:'test.deploy.'+randomUUID().replaceAll('-',''),CIRCULAR_DROP:'1',CIRCULAR_DURABLE:'1',CIRCULAR_DEPLOYMENT:'manifest-v1',CIRCULAR_MINING:mining?'rook-v1':'',CIRCULAR_RADIATION:'uniform-matched-v1',CIRCULAR_DATA_DIR:dir,PORT:String(web),AMANN_BIND:'127.0.0.1',PLAY_TICK_MS:'50'};
  function launch(file,args=[],extra={}){const c=spawn(file,args,{env:{...env,...extra},stdio:['ignore','pipe','pipe']});children.push(c);c.stdout.on('data',d=>log+=d);c.stderr.on('data',d=>log+=d);return c;}
  t.after(async()=>{for(const s of streams)s.destroy();for(const c of children.slice().reverse())await stop(c);for(const pid of ownedPids){try{process.kill(pid,'SIGTERM');}catch{}}if(bus)await bus.close();fs.rmSync(dir,{recursive:true,force:true});});
  launch(broker,['-a','127.0.0.1','-p',String(p)]);await until(()=>log.includes('Server is ready'),'broker');
  bus=await connectBus(env.BUS,{prefix:env.NATS_PREFIX});
  bus.subscribe('state.full',f=>frames.push(f));bus.subscribe('circular.error',e=>errors.push(e));
  bus.subscribe('play.shard.*.*.ready',m=>{if(m.durable){workers.set(m.shard,m.pid);ownedPids.add(m.pid);}});
  bus.subscribe('circular.v1.health.cargo.cargo-1',m=>{cargoPid=m.pid;ownedPids.add(m.pid);});
  launch(process.execPath,[path.join(__dirname,'../play-shard-conductor.js')]);
  launch(process.execPath,[path.join(__dirname,'../gateway.js')]);
  const base='http://127.0.0.1:'+web;
  try{await until(async()=>{try{return workers.size===2&&(await fetch(base)).ok;}catch{return false;}},'gateway and workers');}catch(e){throw Error(e.message+'\n'+log);}
  const post=async(op,token,data)=>{const r=await fetch(base+'/drop/'+op,{method:'POST',headers:{'x-drop-token':token},body:JSON.stringify(data)});assert.equal(r.status,200,await r.clone().text());return r.json();};
  const pilots=[];for(let i=0;i<3;i++)pilots.push(await post('join','',{name:'Pilot '+i,team:i%2}));
  await post('unload',pilots[0].token,{unload:'timed'});
  for(const pilot of pilots)await post('ready',pilot.token,{ready:true});
  const connect=pilot=>new Promise((resolve,reject)=>{
    const req=http.get(base+'/events?dropToken='+pilot.token,{headers:{'accept-encoding':'identity'}},res=>{
      let buf='',done=false;res.on('data',data=>{if(done)return;buf+=data;const m=/event: hello\ndata: ([^\n]+)\n/.exec(buf);if(m){done=true;resolve(JSON.parse(m[1]));}});
    });req.on('error',reject);streams.push(req);
  });
  const sessions=[];for(const pilot of pilots)sessions.push(await connect(pilot));
  try{await until(()=>frames.length>=3,'deployment frames');}catch(e){throw Error(e.message+'\n'+log+'\n'+JSON.stringify(errors));}
  const first=frames[0];assert.equal(first.count,12);assert.equal(first.deployment.unload,'timed');
  assert.equal(first.deployment.ships.filter(s=>s.state==='aboard').length,6);
  assert.equal(first.events.filter(e=>e.type==='dropReleased').length,3);
  const ids=first.deployment.ships.map(s=>s.uid);
  const command=async(i,body)=>{const r=await fetch(base+'/cmd?id='+sessions[i].id,{method:'POST',body:JSON.stringify(body)});assert.equal(r.status,204);};
  if(mining){
    await until(()=>frames.at(-1).mining?.ships.some(s=>s.quantity>0),'actual mining grants');
    const total=f=>f.mining.ships.reduce((n,s)=>n+s.quantity,0)+f.mining.crystals.reduce((n,c)=>n+c.quantity,0);
    assert.equal(total(frames.at(-1)),900);
    await command(0,{type:'mineToggle',unit:5,enabled:false,requested:999999});
    let n=frames.length;await until(()=>frames.length>n+2,'foreign mining toggle');
    assert.equal(frames.at(-1).mining.ships.find(s=>s.unit===5).enabled,true);
    await command(0,{type:'mineToggle',unit:1,enabled:false,requested:999999});
    await until(()=>frames.at(-1).mining.ships.find(s=>s.unit===1).enabled===false,'authorized toggle');
    const quantity=frames.at(-1).mining.ships.find(s=>s.unit===1).quantity;
    n=frames.length;await until(()=>frames.length>n+2,'stopped mining');assert.equal(frames.at(-1).mining.ships.find(s=>s.unit===1).quantity,quantity);
    const oldCargo=cargoPid,before=frames.at(-1).tick;process.kill(oldCargo,'SIGKILL');
    await until(()=>cargoPid!==oldCargo&&frames.at(-1).tick>before+2,'cargo restart resumes mining');
    assert.equal(total(frames.at(-1)),900,'restart does not create extra minerals');
  }
  let tick=frames.at(-1).tick;
  await command(0,{type:'dropDestruct',unit:4});await until(()=>frames.at(-1).tick>tick+2,'unauthorized command processed');
  assert.equal(frames.at(-1).deployment.ships[4].state,'alive','pilot zero cannot destroy pilot one');
  await command(1,{type:'grab',unit:4});await until(()=>frames.at(-1).held[sessions[1].seat]===4,'remote worker control indicator');
  await command(0,{type:'dropDestruct',unit:0});await until(()=>frames.at(-1).deployment.ships[0].state!=='alive','own dropship destruction');
  const loss=frames.at(-1).deployment.ships;
  assert.equal(loss[1].state,'alive');assert.equal(loss[2].state,'crystallizing');assert.equal(loss[3].state,'crystallizing');
  const victim=workers.get(1);tick=frames.at(-1).tick;process.kill(victim,'SIGKILL');
  await until(()=>workers.get(1)!==victim&&frames.at(-1).tick>tick+2,'replacement preserves deployment');
  assert.deepEqual(frames.at(-1).deployment.ships.map(s=>s.uid),ids);
  assert.equal(frames.at(-1).deployment.ships.filter(s=>s.state==='aboard').length,4);
  assert.equal(new Set(ids).size,12);
  if(mining){
    await until(()=>frames.at(-1).mining.crystals.some(c=>c.id.endsWith(':wreck:0')),'wreck economy');
    await until(()=>frames.at(-1).mining.crystals.some(c=>c.id.endsWith(':wreck:3')),'passenger wreck economy');
    const f=frames.at(-1),sum=f.mining.ships.reduce((n,s)=>n+s.quantity,0)+f.mining.crystals.reduce((n,c)=>n+c.quantity,0);
    assert.equal(sum,1200,'only one half-material conversion per lost ship');
    await command(0,{type:'ascend',unit:4});let boundary=frames.at(-1).tick;
    await until(()=>frames.at(-1).tick>boundary+2,'foreign ascent rejected');assert.equal(frames.at(-1).deployment.ships[4].sortie.phase,'surface');
    await command(1,{type:'ascend',unit:4});await until(()=>frames.at(-1).deployment.ships[4].sortie.phase==='ascending','ascent begins');
    assert.notEqual(frames.at(-1).mining.orbit.find(o=>o.seat===1).holds.find(h=>h.unit===4).status,'ORBIT');
    await until(()=>frames.at(-1).deployment.ships[4].state==='extracted','physical arrival commits');
    const arrived=frames.at(-1);assert.equal(arrived.deployment.ships[5].state,'alive');
    assert.ok(arrived.mining.orbit.find(o=>o.seat===1).holds.filter(h=>[4,6,7].includes(h.unit)).every(h=>h.status==='ORBIT'));
    const old=cargoPid;boundary=arrived.tick;process.kill(old,'SIGKILL');
    await until(()=>cargoPid!==old&&frames.at(-1).tick>boundary+2,'cargo restart preserves orbital arrival');
    assert.equal(frames.at(-1).deployment.ships[4].state,'extracted');
    await command(1,{type:'abortAscent',unit:4});boundary=frames.at(-1).tick;
    await until(()=>frames.at(-1).tick>boundary+2,'no reentry');assert.equal(frames.at(-1).deployment.ships[4].state,'extracted');
  }
  if(process.env.CIRCULAR_BROWSER&&!mining){
    const {chromium}=require('playwright');
    const browser=await chromium.launch({headless:true,executablePath:process.env.CIRCULAR_BROWSER,args:['--no-sandbox']});
    try{
      streams[1].destroy();await sleep(100);
      const context=await browser.newContext({viewport:{width:1360,height:900}});
      const page=await context.newPage(),pageErrors=[];page.on('pageerror',e=>pageErrors.push(e.message));
      await page.addInitScript(token=>sessionStorage.dropToken=token,pilots[1].token);
      await page.goto(base+'/combat.html?net=1&drop=1');
      await page.getByRole('region',{name:'Dropship manifest'}).waitFor();
      await page.getByRole('button',{name:'Dropship · alive',exact:true}).click();
      await page.getByRole('button',{name:'Self-destruct selected ship'}).waitFor();
      assert.equal(await page.getByRole('button',{name:'Rook · aboard',exact:true}).count(),2);
      assert.equal(await page.evaluate(()=>sim.units.length),12);
      assert.deepEqual(pageErrors,[]);
      if(process.env.CIRCULAR_SCREENSHOT)await page.screenshot({path:process.env.CIRCULAR_SCREENSHOT});
    }finally{await browser.close();}
  }
});
