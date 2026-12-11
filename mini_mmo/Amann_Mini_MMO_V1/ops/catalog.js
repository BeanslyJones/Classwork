'use strict';
const path=require('path');
const fs=require('fs');
const root=path.resolve(__dirname,'..');
const game=path.join(root,'prototypes','02-combat');
function geographic(label, description, ...args){
  return {label,description,cmd:process.execPath,
    args:[path.join(game,'geographic-weather-service.js'),...args],needsBus:true,optional:true};
}
function catalog(platform=process.platform){
  const binary=path.join(root,'nats-server.exe');
  const bundled=platform==='win32'&&fs.existsSync(binary);
  return {
    nats:{label:bundled?'NATS broker · bundled 2.11.8':'NATS broker',description:bundled?'Bundled Windows broker. Start/Stop controls this launcher’s process; an external broker is left alone.':'Message broker from PATH. An externally running broker is detected and left alone.',cmd:bundled?binary:'nats-server',args:['-a','127.0.0.1','-js','-sd',path.join(process.env.CIRCULAR_DATA_DIR||path.join(root,'.local','mini-mmo-v1'),'jetstream')],optional:true,port:4222},
    gateway:{label:'HTTP game gateway',description:'Browser, SSE, player commands and performance monitor on port 8080.',cmd:process.execPath,args:[path.join(game,'gateway.js')],needsBus:true,port:8080},
    simulation:{label:'Single simulation worker',description:'Original authoritative combat engine. Cannot run alongside shared-world mode.',cmd:process.execPath,args:[path.join(game,'sim-worker.js')],needsBus:true,exclusive:'combat'},
    shards:{label:'Two-shard conductor + workers',description:'Experimental shared-world APPLY/CALCULATE. Conductor launches two child simulation processes.',cmd:process.execPath,args:[path.join(game,'play-shard-conductor.js')],needsBus:true,exclusive:'combat'},
    weather:{label:'Weather service',description:'Compatibility keyframes and fallback sampling for either combat mode.',cmd:process.execPath,args:[path.join(game,'weather-service.js')],needsBus:true},
    'wx-planet':geographic('Planetary weather','Global circulation, seasons and moving fronts.','planet'),
    'wx-region':geographic('Regional weather','Coarse regional state, ship leases, tile routing and persistent disturbances.','region'),
    'wx-local-1':geographic('Local weather worker 1','Simulates the active tiles for its assigned regions.','local','0'),
    'wx-local-2':geographic('Local weather worker 2','Shares work by geographic region when enabled.','local','1'),
    'integrated-preview':{label:'R15 integrated sortie preview',description:'Independent local persisted map-drop, battle, salvage and station-preview host; disable via Stop. Does not require NATS.',cmd:process.execPath,args:[path.join(game,'persistent-server.js')],env:{PERSISTENT_PORT:'8095',INVENTORY_DB:path.join(root,'data','r15-ops-preview.sqlite')},port:8095,optional:true},
    rescue:{label:'Rescue contract board (prototype)',description:'NATS-backed rescue bids. Not yet connected to mission accounts or real player payouts.',cmd:process.execPath,args:[path.join(game,'rescue-service.js')],needsBus:true,optional:true}
  };
}
module.exports={catalog,root};
