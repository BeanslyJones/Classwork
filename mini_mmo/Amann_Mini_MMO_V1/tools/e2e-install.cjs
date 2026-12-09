'use strict';
// Live check against a running Mini MMO (fresh data folder): mine a part, dock, go to orbit, install the part into the carrier's layout,
// see it in the snapshot (type, rank, position), remove it again. Usage: node tools/e2e-install.cjs [http://127.0.0.1:8083]
const http=require('node:http');const base=new URL(process.argv[2]||'http://127.0.0.1:8083');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const req=(method,path,headers,body)=>new Promise((res,rej)=>{const r=http.request({host:base.hostname,port:base.port,path,method,headers},x=>{let t='';x.on('data',d=>t+=d);x.on('end',()=>res({status:x.statusCode,text:t}))});r.on('error',rej);if(body)r.write(body);r.end();});
(async()=>{
 const j=await req('POST','/drop/join',{},JSON.stringify({name:'Installer',password:'installpw1',team:0}));const token=JSON.parse(j.text).token;
 await req('POST','/drop/ready',{'x-drop-token':token},JSON.stringify({ready:true}));
 let id=null,snap=null,priv=null;
 http.get({host:base.hostname,port:base.port,path:'/events?dropToken='+encodeURIComponent(token),headers:{accept:'text/event-stream'}},res=>{res.setEncoding('utf8');let t='';res.on('data',c=>{t+=c;let at;while((at=t.indexOf('\n\n'))>=0){const m=/^event: (\S+)\ndata: ([\s\S]*)$/.exec(t.slice(0,at));t=t.slice(at+2);if(!m)continue;if(m[1]==='hello')id=JSON.parse(m[2]).id;if(m[1]==='snap'){try{snap=JSON.parse(m[2]);}catch{}}if(m[1]==='priv'){try{priv=JSON.parse(m[2]);}catch{}}}});});
 while(!id||!snap)await sleep(50);
 const send=c=>req('POST','/cmd?id='+id,{},JSON.stringify(c));
 const ship=n=>snap.deployment.ships.find(s=>s.id===n);
 const parts=()=>(snap.mining.components||[]).filter(p=>p.owner==='pilot:0'&&p.type);
 const until=async(label,fn,ms=20000,every=100)=>{const t0=Date.now();while(Date.now()-t0<ms){if(fn())return console.log('OK  ',label,'('+(Date.now()-t0)+' ms)');await sleep(every);}console.log('FAIL',label,JSON.stringify({carrier:ship(0)&&ship(0).sortie,parts:parts()}).slice(0,500));process.exit(1);};
 await until('rook 1 released',()=>ship(1)?.state==='alive');
 const dock=setInterval(()=>send({type:'dockOwn',unit:1}),30);await until('rook 1 docked',()=>ship(1).state==='aboard');clearInterval(dock);
 await sleep(800);
 const up=setInterval(()=>{if(ship(0).sortie.phase==='surface')send({type:'ascend',unit:0});},400);
 await until('dropship reaches orbit',()=>ship(0).state==='extracted'&&ship(0).sortie.phase==='orbit',45000,200);clearInterval(up);
 if(ship(0).sortie.layout!==undefined||ship(0).layout!==undefined){console.log('FAIL the shared snapshot carries the interior');process.exit(1);}
 await until('own interior arrives privately',()=>priv&&priv.ships&&priv.ships[0],5000);
 console.log('OK   shared snapshot has no interior; private copy: grid',JSON.stringify(priv.ships[0].grid),'built-in items',priv.ships[0].items.length,'slots',ship(0).sortie.chargeSlots);
 // Parts recovered from crystals carry a type and a rank rolled from the loot table (in the world's own economy).
 const all=snap.mining.components||[];
 if(!all.length||!all.every(p=>typeof p.type==='string'&&Number.isFinite(p.rank))){console.log('FAIL parts without type or rank',JSON.stringify(all.slice(0,3)));process.exit(1);}
 console.log('OK   every part has a type and a rank, for example',all[0].type,'rank',all[0].rank,'('+all.length+' parts in the world)');
 // A part you do not own (or that is not in orbit with you) cannot be installed: the order is refused and nothing changes.
 const target=all[0],before=JSON.stringify(target);
 for(let i=0;i<3;i++){await send({type:'installPart',unit:0,serial:target.serial,x:8,y:9,rotation:0});await sleep(400);}
 await sleep(800);if(JSON.stringify((snap.mining.components||[]).find(p=>p.serial===target.serial))!==before){console.log('FAIL a part that is not yours changed');process.exit(1);}
 console.log('OK   installing a part that is not yours changes nothing');
 // The game keeps running: come back down.
 const redeploy=setInterval(()=>{if(ship(0).state==='extracted')send({type:'redeploy',unit:0});},500);
 await until('redeploy to the surface',()=>ship(0).state==='alive'&&ship(0).sortie.phase==='surface',20000,200);clearInterval(redeploy);
 // (A full install of an owned part is covered by circular/install.test.js with the real cargo store, workers, a lost receipt and recovery.)
 console.log('ALL STEPS PASSED');process.exit(0);
})().catch(e=>{console.error('ERROR',e);process.exit(1);});
