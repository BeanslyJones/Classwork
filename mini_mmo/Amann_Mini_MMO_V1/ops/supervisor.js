'use strict';
const {spawn}=require('child_process');
const net=require('net');
const http=require('http');
const {EventEmitter}=require('events');
const {catalog}=require('./catalog.js');
const checkPort=(port,host='127.0.0.1',timeout=650)=>new Promise(resolve=>{
  const sock=net.createConnection({port,host});let settled=false;
  function done(ok){if(settled)return;settled=true;sock.destroy();resolve(ok)}
  sock.setTimeout(timeout,()=>done(false));sock.once('connect',()=>done(true));sock.once('error',()=>done(false));
});
// A listening TCP port is not proof of a healthy NATS broker. Verify
// INFO/CONNECT/PING/PONG so a different process on 4222 cannot appear healthy.
// The broker port comes from BUS (the Mini MMO launcher uses 4423); 4222 is only the default when BUS is not set.
const natsPort=()=>{try{return +new URL(process.env.BUS||'nats://localhost:4222').port||4222}catch{return 4222}};
const checkNats=(port=natsPort(),timeout=850)=>new Promise(resolve=>{
  const sock=net.createConnection({port,host:'127.0.0.1'});let settled=false,ready=false,buffer='';
  function done(ok){if(settled)return;settled=true;sock.destroy();resolve(ok)}
  sock.setTimeout(timeout,()=>done(false));sock.once('error',()=>done(false));
  sock.on('data',buf=>{
    buffer+=String(buf);
    if(buffer.length>12000)return done(false);
    if(!ready&&buffer.includes('INFO ')){
      ready=true; sock.write('CONNECT {"verbose":false,"pedantic":false,"lang":"amann-ops","version":"1"}\r\nPING\r\n');
    }
    if(/(?:^|\r?\n)-ERR/.test(buffer))return done(false);
    if(/(?:^|\r?\n)PONG\r?\n/.test(buffer))done(true);
  });
});
const checkGateway=(timeout=750)=>new Promise(resolve=>{
  const req=http.get('http://127.0.0.1:'+(+process.env.GAME_PORT||8080)+'/',{timeout},res=>{res.resume();resolve(res.statusCode>=200&&res.statusCode<400)});
  req.once('error',()=>resolve(false));req.once('timeout',()=>{req.destroy();resolve(false)});
});
class Supervisor extends EventEmitter{
  constructor(services=catalog()){
    super();this.services=services;this.nodes=new Map();this.lines=[];this.closing=false;
    for(const id of Object.keys(services))this.nodes.set(id,{id,state:'stopped',pid:null,error:'',startedAt:null,exitCode:null,child:null});
  }
  log(id,level,message){
    const entry={at:new Date().toISOString(),id,level,message:String(message).slice(0,700)};
    this.lines.push(entry);if(this.lines.length>150)this.lines.shift();this.emit('log',entry);
  }
  async start(id){
    const service=this.services[id],node=this.nodes.get(id);
    if(!service)throw Error('Unknown service: '+id);
    if(node.child)return {state:node.state,id};
    if(service.exclusive){
      const other=[...this.nodes.values()].find(n=>n.id!==id&&n.child&&this.services[n.id].exclusive===service.exclusive);
      if(other)throw Error(`${service.label} cannot start while ${this.services[other.id].label} is running. Stop ${other.id} first.`);
    }
    // Another start may complete while the broker check is in flight.
    if(service.needsBus && !(await checkNats()))throw Error('Cannot connect to NATS at localhost:'+natsPort()+'. Start the broker before '+service.label+'.');
    if(id==='nats'&&await checkNats()){node.state='external';node.error='';return {state:'external',id}}
    if(service.port&&id!=='nats'&&await checkPort(service.port))throw Error(`Port ${service.port} is already in use. Stop the other service or choose another port.`);
    if(node.child)return {state:node.state,id};
    if(service.exclusive&&[...this.nodes.values()].some(n=>n.id!==id&&n.child&&this.services[n.id].exclusive===service.exclusive))
      throw Error('Another combat service started first');
    node.state='starting';node.error='';node.exitCode=null;node.weather=null;node.startedAt=Date.now();
    const child=spawn(service.cmd,service.args,{cwd:require('./catalog.js').root,env:{...process.env,BUS:process.env.BUS||'nats://localhost:4222',WEATHER:'external',AMANN_BIND:'127.0.0.1',...service.env},stdio:['ignore','pipe','pipe'],windowsHide:true});
    node.child=child;node.pid=child.pid||null;
    for(const [stream,level] of [['stdout','info'],['stderr','error']]){
      const readline=require('node:readline').createInterface({input:child[stream],crlfDelay:Infinity});
      readline.on('line',line=>{
          if(!line)return;
          if(line.startsWith('WX_STATUS ')){
            try{node.weather={...JSON.parse(line.slice(10)),at:Date.now()}}catch{}
            return;
          }
          this.log(id,level,line);
          if(/\b(ready|running|on port|listening)\b/i.test(line)&&node.state==='starting')node.state='running';
          if(/\b(ERROR|FAIL|SHARD FAULT|EADDRINUSE|ECONNREFUSED)\b/i.test(line))node.error=line.slice(0,700);
      });
    }
    child.once('error',e=>{node.error=e.message;node.state='failed';node.child=null;node.pid=null;this.log(id,'error',`Failed to launch ${service.cmd}: ${e.message}`)});
    child.once('exit',(code,signal)=>{
      node.exitCode=code;node.child=null;node.pid=null;
      const expected=node.state==='stopping'||this.closing;
      node.state=expected?'stopped':'failed';
      if(!expected){node.error ||= `Service exited unexpectedly (code ${code}, signal ${signal||'none'}). See log.`;this.log(id,'error',node.error)}
      else this.log(id,'info',`Stopped (${signal||code||0}).`);
    });
    this.log(id,'info',`Launching ${service.label}${node.pid?` (PID ${node.pid})`:''}`);
    return {state:node.state,id};
  }
  async stop(id){
    const node=this.nodes.get(id);if(!node)throw Error('Unknown service: '+id);
    if(!node.child){node.state='stopped';return {state:'stopped',id}}
    node.state='stopping';node.child.kill('SIGTERM');this.log(id,'info','Stop requested');return {state:'stopping',id};
  }
  async status(){
    const [broker,gateway]=await Promise.all([checkNats(),checkGateway()]);
    const services=Object.entries(this.services).map(([id,s])=>{
      const n=this.nodes.get(id);
      let state=n.state;
      if(id==='nats'&&!n.child&&broker)state='external';
      if(id==='nats'&&n.child)state=broker?'connected':state;
      if(id==='gateway'&&n.child&&gateway)state='connected';
      if(n.child&&s.needsBus&&!broker)state='disconnected';
      const weather=n.child&&n.weather&&Date.now()-n.weather.at<17000?n.weather:null;
      return {id,label:s.label,description:s.description,state,weather,pid:n.pid,error:n.error,startedAt:n.startedAt,exitCode:n.exitCode,optional:!!s.optional};
    });
    return {brokerConnected:broker,gatewayConnected:gateway,services,logs:this.lines.slice(-60),at:new Date().toISOString()};
  }
  async launchPreset(name){
    // Services start independently; a failure reports its exact source and stops
    // the sequence, leaving earlier successes visible for troubleshooting.
    const plan=name==='sharded'?['nats','gateway','shards']:name==='single'?['nats','gateway','simulation']:name==='weather'?['weather']:name==='weather-geo'?['wx-planet','wx-region','wx-local-1']:name==='rescue'?['rescue']:null;
    if(!plan)throw Error('Unknown launch preset: '+name);
    const started=[];
    for(const id of plan){
      const result=await this.start(id);
      started.push(result);
      if(id==='nats'){
        let ok=false;
        for(let i=0;i<20;i++){
          ok=await checkNats();if(ok)break;
          await new Promise(r=>setTimeout(r,150));
        }
        if(!ok)throw Error('NATS failed to become reachable on localhost:'+natsPort()+'. Check the NATS service logs; start remaining services manually after correcting it.');
      }
    }
    return {preset:name,started};
  }
  async stopAll(){const stopped=[];for(const id of [...this.nodes.keys()].reverse())if(this.nodes.get(id).child)stopped.push(await this.stop(id));return {stopped};}
  close(){this.closing=true;for(const n of this.nodes.values())if(n.child)n.child.kill('SIGTERM')}
}
module.exports={Supervisor,checkPort,checkNats,checkGateway};
