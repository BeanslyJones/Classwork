// Feeds the Orbital Command UI (orbital-command.html) from the game. Runs only when the page is embedded in the
// combat view (?embedded=1). The page is presentation: every number and name below comes from the server snapshot.
// No economy rule lives here; commands are forwarded to the existing game commands and the server decides.
(function(){'use strict';
const M=window.AmannMenuModel,P=window.AACommandPreview;
if(!M||!P||new URLSearchParams(location.search).get('embedded')!=='1')return;
let latest=null,catalogue=null;const listeners=new Set();const waiting=new Map();let seq=0;
const SUPPORTED=new Set(['layout.place','layout.remove','layout.tile','layout.untile','cargo.move','cargo.sell','market.list','market.cancel','market.buy','descent.launch','ship.repair','ship.recharge','ship.serviceAll','crew.take','crew.leave','crew.policy','crew.grant']);
const PRICE={recharge:5,repair:5}; // display only; the server charges and enforces (circular/sortie.js RULES.garage)
function build(msg){
 const v=M.project(msg.snap,msg.seat,msg.tickRate),a=v.account||{storage:0,capacity:0,credits:0,holds:[]};
 const tick=Number.isFinite(v.tick)?v.tick:0,pos=msg.tickRate>0?(tick/msg.tickRate)%2400:0,open=pos<1200,remaining=Math.ceil((open?1200:2400)-pos);
 const energy=msg.energy||{};
 const holdOf=id=>a.holds.find(h=>h.unit===id);
 const raw=id=>(msg.snap?.deployment?.ships||[]).find(x=>x.id===id)||{};
 const ships=v.ships.map(s=>{const h=holdOf(s.id),en=energy[s.id]||{},r=raw(s.id),e=Number.isFinite(r.energy)?r.energy:(en.energy??0),hull=Number.isFinite(r.hull)?r.hull:100,inOrbit=s.state==='extracted';
  const needRecharge=inOrbit&&(e<(en.max??0)-1e-6||(en.batteryMax>0&&(r.sortie?.battery??en.batteryMax)<en.batteryMax-1e-6)),needRepair=inOrbit&&hull<100;
  return {id:String(s.id),name:(s.role==='dropship'?'Dropship':'Rook')+' #'+s.id,hull:s.role==='dropship'?'Dropship':'Rook',role:s.role==='dropship'?'Carrier':'Fighter',condition:hull,energy:Math.round(e),maxEnergy:Math.round(en.max??0),capacity:h?h.capacity:0,cargo:h?h.quantity:0,rad:'I',state:s.state,owner:'pilot:'+v.seat,mass:0,repairCost:needRepair?PRICE.repair:0,rechargeCost:needRecharge?PRICE.recharge:0,doorOpen:s.role==='dropship'?!!s.sortie?.bayOpen:null,layout:{},external:{},minRank:'Pilot',availability:s.state};});
 const parts=v.parts;
 // Components: names, sizes and stats come from the component catalogue (data packs); where a part sits comes from the server.
 const carrierRaw=(msg.snap?.deployment?.ships||[]).find(s=>s.role==='dropship'&&s.owner===v.seat),layoutInfo=carrierRaw?.layout,sizeRank=layoutInfo?.size??0,GW=layoutInfo?.grid?.w||8;
 const info=(type,rank,size=sizeRank)=>{const r=catalogue&&type?catalogue.resolve(type,{rank:rank||0,size}):null;if(!r)return {name:type||'Component',type:'Component',w:1,h:1,mass:0,power:0,rarity:'Common',affixes:[]};
  const w=Math.max(...r.cells.map(c=>c[0]))+1,h=Math.max(...r.cells.map(c=>c[1]))+1;
  return {name:r.name,type:r.category,w,h,mass:Math.round(r.stats.mass||0),power:Math.round(r.stats.power||0),rarity:r.rankName,affixes:Object.entries(r.stats).filter(([k])=>!['hp','mass','power'].includes(k)).slice(0,3).map(([k,x])=>k+' '+(Math.round(x*100)/100))};};
 const mapState=s=>s==='orbit'||s==='storage'?'storage':s;
 const shipOfPart=p=>{const m=/:hold:(\d+)$/.exec(p.container||'');return m?Number(m[1]):null;};
 const ownParts=(msg.snap?.mining?.components||[]).filter(p=>p.owner==='pilot:'+v.seat);
 const components=[];const layoutMap={};
 for(const it of layoutInfo?.items||[]){const i=info(it.type,it.rank);components.push({id:'ST-'+it.uid,serial:0,typeId:it.type,rank:it.rank||0,name:i.name+' (built in)',type:i.type,rarity:i.rarity,affixes:i.affixes,width:i.w,height:i.h,mass:i.mass,power:i.power,state:'installed',owner:'pilot:'+v.seat,condition:100,rad:'I',compatible:false});layoutMap[it.y*GW+it.x]='ST-'+it.uid;}
 for(const p of ownParts){const i=info(p.type,p.rank);components.push({id:'CP-'+p.serial,serial:p.serial,typeId:p.type,rank:p.rank||0,name:i.name,type:i.type,rarity:i.rarity,affixes:i.affixes,width:i.w,height:i.h,mass:i.mass,power:i.power,state:mapState(p.state),owner:'pilot:'+v.seat,condition:100,rad:'I',compatible:true});if(p.state==='installed'&&Number.isInteger(p.x)&&shipOfPart(p)===carrierRaw?.id)layoutMap[p.y*GW+p.x]='CP-'+p.serial;}
 // Inside view data for every ship: its own hull, grid, built-in parts and the parts installed in it.
 for(const sh of ships){const r=raw(Number(sh.id));const L=r.layout;if(!L)continue;
  sh.hullId=L.hull;sh.grid=L.grid;sh.layoutSize=L.size??0;
  sh.crew={seat:'pilot:'+v.seat,owner:r.owner===v.seat,policy:L.crew?.policy||'grant',held:L.crew?.held||{},skills:msg.snap?.deployment?.skills?.['pilot:'+v.seat]||{}}; // build 53: access policy, holders and my skill levels
  sh.layoutItems=[...(L.items||[]).map(it=>(String(it.uid).startsWith('tile:')||window.AACatalogue?.structureTile?.(it.type))?{...it,fixed:false,tile:true}:{...it,fixed:true}),...ownParts.filter(p=>p.state==='installed'&&Number.isInteger(p.x)&&shipOfPart(p)===Number(sh.id)).map(p=>({uid:'part:'+p.serial,type:p.type,rank:p.rank||0,x:p.x,y:p.y,rotation:p.rotation||0,serial:p.serial,fixed:false}))];}
 const lay=ships.find(s=>s.hull==='Dropship');if(lay){lay.layout=layoutMap;lay.grid=layoutInfo?.grid||lay.grid||null;}
 const listings=parts.filter(p=>p.state==='market').map(p=>{const raw=(msg.snap?.mining?.components||[]).find(q=>q.serial===p.serial)||{},i=info(raw.type,raw.rank);return {id:'OF-'+p.serial,assetId:'CP-'+p.serial,name:i.name,category:'Components',type:i.type,rarity:i.rarity,affixes:i.affixes,seller:p.mine?'You':'Another pilot',price:Number.isSafeInteger(raw.price)?raw.price:1,condition:100,rad:'I',power:i.power,quantity:1,mine:p.mine};});
 const cargo=[];
 if(a.storage>0)cargo.push({id:'CG-STATION',name:'Crystals',type:'Crystals',qty:a.storage,volume:1,location:'Station storage',value:1,rad:'I',rarity:'Common',reserved:false,description:'Station storage as confirmed by the server.',history:[]});
 for(const h of a.holds)if(h.quantity>0)cargo.push({id:'CG-H'+h.unit,name:'Crystals',type:'Crystals',qty:h.quantity,volume:1,location:String(h.unit),value:1,rad:'I',rarity:'Common',reserved:false,description:'Ship hold ('+h.status+') as confirmed by the server.',history:[]});
 const carrier=v.ships.find(s=>s.role==='dropship');
 const phase=carrier&&carrier.state==='extracted'?'orbit':'surface';
 // Readiness is the server's own redeploy rule (same check the game applies); the page's Set ready button is not needed.
 const why=carrier?M.redeployReason(v,carrier.id):'No dropship';const gate=why===null;
 return {version:1,
  player:{id:'pilot:'+v.seat,name:msg.name||'Pilot '+(v.seat+1),credits:a.credits,rep:0,crew:1,crewCapacity:1,rank:'Pilot'},
  world:{id:'amann',tick,clock:msg.tickRate>0?tick/msg.tickRate:undefined,windowOpen:open,windowRemaining:remaining,rad:'I',weather:'Not connected',cellCount:0,sector:'—',online:msg.players||1},
  ships,components,listings,cargo,contracts:[],members:[],
  fleet:{name:'—',treasury:0,tax:0,storage:a.storage,capacity:a.capacity,memberLimit:1,permissions:'Rank-based',missions:[]},
  descent:{mode:'Circular Drop',carrier:carrier?String(carrier.id):'',zone:'—',ready:gate,pilots:[{id:'pilot:'+v.seat,name:msg.name||'Pilot '+(v.seat+1),ready:gate}],phase,reason:why},
  storage:{capacity:a.capacity,upgrade:0},news:[],tradeLog:[],operations:[],plans:[],loadouts:{}};
}
function translate(c){
 const p=c.payload||{},v=M.project(latest.snap,latest.seat,latest.tickRate),carrier=(v.ships.find(s=>s.role==='dropship'&&s.state==='extracted'))?.id;
 const num=x=>Number(String(x).replace(/\D+/g,''));
 switch(c.action){
  case 'cargo.move':if(/^CG-H\d+$/.test(p.itemId)&&p.destination==='Station storage')return {type:'orbitUnload',unit:num(p.itemId)};throw Error('Only unloading a ship hold into station storage is connected');
  case 'cargo.sell':if(/^CG-H\d+$/.test(p.itemId))return {type:'orbitSell',unit:num(p.itemId)};if(p.itemId==='CG-STATION'&&carrier!==undefined)return {type:'orbitSellStation',unit:carrier};throw Error('Nothing to sell');
  case 'layout.place':{const raw=(latest.snap?.deployment?.ships||[]).find(s=>s.id===num(p.shipId)),gw=raw?.layout?.grid?.w||8,cell=Number(p.cell),rot=Number(p.rotation||0);if(!Number.isInteger(cell)||cell<0||!/^CP-\d+$/.test(p.partId||''))throw Error('Select one of your parts and a cell on the hull');if(![0,90,180,270].includes(rot))throw Error('Rotate in quarter turns');return {type:'installPart',unit:num(p.shipId),serial:num(p.partId),x:cell%gw,y:Math.floor(cell/gw),rotation:rot};}
  case 'layout.tile':{const raw=(latest.snap?.deployment?.ships||[]).find(s=>s.id===num(p.shipId)),gw=raw?.layout?.grid?.w||8,cell=Number(p.cell),rot=Number(p.rotation||0);if(!Number.isInteger(cell)||cell<0||!/^[a-z0-9-]+$/.test(p.tile||''))throw Error('Pick a tile and a cell on the hull');if(![0,90,180,270].includes(rot))throw Error('Rotate in quarter turns');return {type:'placeTile',unit:num(p.shipId),tile:p.tile,x:cell%gw,y:Math.floor(cell/gw),rotation:rot};}
  case 'layout.untile':if(!/^[A-Za-z0-9:_-]{1,32}$/.test(p.uid||''))throw Error('Pick a corridor, door, hatch or locker tile');return {type:'removeTile',unit:num(p.shipId),uid:p.uid};
  case 'layout.remove':if(!/^CP-\d+$/.test(p.partId||''))throw Error('Only parts you installed can be removed');return {type:'uninstallPart',unit:num(p.shipId),serial:num(p.partId)};
  case 'market.list':{if(carrier===undefined)throw Error('Carrier is not in orbit');const price=Number(p.price);if(!Number.isSafeInteger(price)||price<1)throw Error('Enter a whole price of 1 credit or more');return {type:'listPart',unit:carrier,serial:num(p.partId),price};}
  case 'market.cancel':if(carrier===undefined)throw Error('Carrier is not in orbit');return {type:'unlistPart',unit:carrier,serial:num(p.listingId)};
  case 'market.buy':if(carrier===undefined)throw Error('Carrier is not in orbit');return {type:'buyPart',unit:carrier,serial:num(p.listingId)};
  case 'crew.take':if(!/^[A-Za-z0-9:_-]{1,32}$/.test(p.uid||''))throw Error('Pick a station');return {type:'crewTake',unit:num(p.shipId),uid:p.uid};
  case 'crew.leave':return {type:'crewLeave',unit:num(p.shipId)};
  case 'crew.policy':if(!['grant','team','invite'].includes(p.mode))throw Error('Pick grant, team or invite');return {type:'crewPolicy',unit:num(p.shipId),mode:p.mode};
  case 'crew.grant':if(!Number.isInteger(Number(p.seat))&&!/^pilot:\d+$/.test(p.seat||''))throw Error('Pick a pilot');return {type:'crewGrant',unit:num(p.shipId),seat:Number.isInteger(Number(p.seat))?Number(p.seat):p.seat,...(p.uid?{uid:p.uid}:{}),on:p.on!==false};
  case 'descent.launch':return {type:'redeploy',unit:num(p.shipId)};
  case 'ship.repair':return {type:'garageService',unit:num(p.shipId),kind:'repair'};
  case 'ship.recharge':return {type:'garageService',unit:num(p.shipId),kind:'recharge'};
  case 'ship.serviceAll':if(carrier===undefined)throw Error('Carrier is not in orbit');if(!['recharge','repair','both'].includes(p.kind))throw Error('Unknown service');return {type:'garageService',unit:carrier,kind:p.kind,all:true};
 }
 throw Error('This operation is unavailable from the current data provider');
}
const provider={mode:'external',
 subscribe(f){listeners.add(f);if(latest)f(build(latest));return()=>listeners.delete(f);},
 supports:action=>SUPPORTED.has(action),
 command(c){return new Promise((resolve,reject)=>{
  let cmd;try{cmd=translate(c);}catch(e){reject(e);return;}
  const id=++seq;const timer=setTimeout(()=>{waiting.delete(id);reject(Error('No answer from the game'));},6000);
  waiting.set(id,{resolve,reject,timer});parent.postMessage({type:'aa.cmd',id,cmd},location.origin);
 });}};
window.addEventListener('message',ev=>{
 if(ev.origin!==location.origin||ev.source!==parent)return;const m=ev.data||{};
 if(m.type==='aa.state'){latest=m;for(const f of listeners)try{f(build(m));}catch(e){console.warn('Orbital UI could not render the snapshot',e);}}
 if(m.type==='aa.wxrad'&&m.map)window.dispatchEvent(new CustomEvent('aa-wxrad',{detail:m.map})); // the server's planet weather, for aa-planet.js
 if(m.type==='aa.ack'){const w=waiting.get(m.id);if(!w)return;clearTimeout(w.timer);waiting.delete(m.id);if(m.ok)w.resolve({status:'submitted',message:m.message||'Request received by the game. The server confirms the result in the next snapshot.'});else w.reject(Error(m.message||'Rejected'));}
});
(async()=>{try{const idx=await (await fetch('/shared/components/data/index.json')).json(),packs=[];for(const f of idx.packs)packs.push(await (await fetch('/shared/components/data/'+f)).json());catalogue=AmannCatalogue.createCatalogue(packs);window.AACatalogue=catalogue;}catch(e){console.warn('Component catalogue unavailable; generic names are shown',e);}
 P.attachProvider(provider);parent.postMessage({type:'aa.ready'},location.origin);})();
})();
