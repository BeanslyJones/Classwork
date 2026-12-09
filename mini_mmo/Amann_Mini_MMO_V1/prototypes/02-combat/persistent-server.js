'use strict';
// Loopback-only integration host. Cookie identifies a local test profile, not a public account system.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {randomBytes,randomUUID,createHash}=require('node:crypto');
const {InventoryStore}=require('../shared/inventory/store');
const {PersistentMissions}=require('../shared/inventory/mission');
const {ModuleRegistry}=require('../shared/integration/modules');
const {CombatService}=require('../shared/integration/combat-service');
function createPersistentServer(dbPath){
 const store=new InventoryStore(dbPath),modules=new ModuleRegistry(store.db),missions=new PersistentMissions(store,{moduleRegistry:modules}),combat=new CombatService(store,modules);
 store.db.exec('CREATE TABLE IF NOT EXISTS local_sessions(token_hash TEXT PRIMARY KEY,player_id TEXT NOT NULL REFERENCES players(id)) STRICT;');
 missions.combat=combat;
 const json=(res,code,data)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 function profile(req,res){
   const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('aa_local='))?.slice(9);
   if(token){const r=store.db.prepare('SELECT player_id FROM local_sessions WHERE token_hash=?').get(createHash('sha256').update(token).digest('hex'));if(r)return r.player_id;}
   const playerId=randomUUID(),secret=randomBytes(32).toString('hex');
   store.provision('profile-'+playerId,{playerId,name:'Local pilot',containerId:playerId+':station'});
   store.provision('hold-'+playerId,{playerId,name:'Local pilot',containerId:playerId+':hold',kind:'hold',capacity:72});
   for(const [type,mass] of [['fighter',8],['harvester',11],['energy',3]])store.grant('starter-'+playerId+':'+type,{itemId:playerId+':'+type,definitionId:type,ownerId:playerId,containerId:playerId+':hold',unitMass:mass});
   // New local test profiles can choose optional mitigation modules before launch.
   for(const [type,mass] of [['support',7],['equipment',4]])store.grant('starter-'+playerId+':'+type,{itemId:playerId+':'+type,definitionId:type,ownerId:playerId,containerId:playerId+':station',unitMass:mass});
   store.db.prepare('INSERT INTO local_sessions(token_hash,player_id) VALUES(?,?)').run(createHash('sha256').update(secret).digest('hex'),playerId);
   res.setHeader('Set-Cookie',`aa_local=${secret}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000`);return playerId;
 }
 function overview(playerId){
   const row=store.db.prepare("SELECT id FROM deployments WHERE actor_id=? AND status='active' ORDER BY rowid DESC LIMIT 1").get(playerId);
   const mission=row?missions.state(playerId,row.id):null;let battle=null;
   if(mission&&modules.effective({integrationModules:mission.modules},'combat')&&['surface','evac','safe','stranded'].includes(mission.snapshot.phase))battle=combat.state(playerId,row.id);
   const recoverable=mission&&missions.wreckLocations&&modules.effective({integrationModules:mission.modules},'wreckRecovery')&&mission.snapshot.phase==='surface'
    ?missions.wreckLocations.nearby(mission.snapshot.target):[];
   return {playerId,wallet:store.wallet(playerId),station:store.inventory(playerId,playerId+':station'),hold:store.inventory(playerId,playerId+':hold'),mission,battle,modules:modules.getAll(),combatStats:combat.stats(),wrecks:recoverable};
 }
 const server=http.createServer(async(req,res)=>{
   // No LAN/public exposure or cross-origin write access in this integration host.
   const host=req.headers.host||'';
   if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host))return json(res,403,{error:'Loopback host required'});
   if(req.headers.origin&&req.headers.origin!==`http://${host}`)return json(res,403,{error:'Cross-origin request rejected'});
   const url=new URL(req.url,'http://localhost');
   try{
     if(url.pathname.startsWith('/api/')){
       if(!['GET','POST'].includes(req.method))return json(res,405,{error:'Method not allowed'});
       const playerId=profile(req,res);
       if(req.method==='GET'&&url.pathname==='/api/state')return json(res,200,overview(playerId));
       if(req.method!=='POST')return json(res,404,{error:'Unknown endpoint'});
       let text='';for await(const part of req){text+=part;if(text.length>65536)throw Error('Request too large');}
       const body=JSON.parse(text||'{}'),op=body.operationId;
       let result;
       switch(url.pathname){
         case '/api/transfer': result=store.transfer(op,playerId,body.transfer);break;
         case '/api/sell': if(!modules.enabled('market'))throw Error('Station market module disabled');result=store.sell(op,playerId,{itemId:body.itemId,expectedRevision:body.expectedRevision});break;
         case '/api/start': result=missions.start(op,playerId,{missionId:body.missionId,sourceId:playerId+':hold',returnId:playerId+':station',placements:body.placements,seed:33});break;
         case '/api/start-drop': if(!body.target)throw Error('Invalid map target');result=missions.start(op,playerId,{missionId:body.missionId,sourceId:playerId+':hold',returnId:playerId+':station',placements:body.placements,seed:33,dropTarget:body.target});break;
         case '/api/command': result=missions.command(op,playerId,body.missionId,body.expectedRevision,body.action,body.args);break;
         case '/api/settle': result=missions.settle(op,playerId,body.missionId);break;
         case '/api/abandon': result=missions.abandon(op,playerId,body.missionId);break;
         case '/api/battle-command': result=combat.command(op,playerId,body.missionId,body.action,body.args);break;
         case '/api/modules': result=store.operation(op,'operator.module',{flag:body.flag,enabled:body.enabled},()=>modules.set(body.flag,body.enabled));break;
         default:return json(res,404,{error:'Unknown endpoint'});
       }
       return json(res,200,{result,...overview(playerId)});
     }
     const files={'/':'persistent.html','/persistent-ui.js':'persistent-ui.js','/map-drop-view.js':'map-drop-view.js','/map-drop.js':'../shared/map-drop.js','/persistent-orbit-controls.js':'persistent-orbit-controls.js','/orbit-navigation.js':'../shared/orbit-navigation.js','/orbital-mission.js':'orbital-mission.js','/descent.js':'../06-descent/sim.js','/wx-geo-model.js':'../shared/wx/geo/model.js','/battle-view.js':'battle-view.js'};
     const file=files[url.pathname];if(!file||req.method!=='GET')return json(res,404,{error:'Not found'});
     res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html':'application/javascript','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
     res.end(fs.readFileSync(path.join(__dirname,file)));
   }catch(e){json(res,400,{error:e.message});}
 });
 const timer=setInterval(()=>{
   for(const r of store.db.prepare("SELECT id,state FROM deployments WHERE status='active'").all()){
     if(['safe','stranded'].includes(JSON.parse(r.state).phase))continue;
     try{missions.advance(r.id,8);combat.advance(r.id,8);}catch(e){console.error('Integrated sortie tick failed:',r.id,e.message);}
   }
 },8000/30);
 return {server,store,missions,modules,combat,close:async()=>{clearInterval(timer);await new Promise(resolve=>server.close(resolve));store.close();}};
}
if(require.main===module){
 const app=createPersistentServer(path.resolve(process.env.INVENTORY_DB||path.join(__dirname,'../../data/r15-integrated-preview.sqlite')));
 const port=Number(process.env.PERSISTENT_PORT||8092);
 app.server.listen(port,'127.0.0.1',()=>console.log(`Persistent integration: http://127.0.0.1:${port} (local integration preview; combat and salvage enabled)`));
 let closing=false;const stop=()=>{if(!closing){closing=true;app.close().catch(e=>{console.error(e);process.exitCode=1;});}};
 process.once('SIGINT',stop);process.once('SIGTERM',stop);
}
module.exports={createPersistentServer};
