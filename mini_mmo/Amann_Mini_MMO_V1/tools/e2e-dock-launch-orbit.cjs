'use strict';
// Live check against a running Mini MMO (fresh data folder, one pilot): dock a Rook, launch it again, ascend to orbit,
// redeploy back down. Prints each step. Usage: node tools/e2e-dock-launch-orbit.cjs [http://127.0.0.1:8083]
const http=require('node:http');
const base=new URL(process.argv[2]||'http://127.0.0.1:8083');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const req=(method,path,headers,body)=>new Promise((res,rej)=>{const r=http.request({host:base.hostname,port:base.port,path,method,headers},x=>{let t='';x.on('data',d=>t+=d);x.on('end',()=>res({status:x.statusCode,text:t}))});r.on('error',rej);if(body)r.write(body);r.end();});
(async()=>{
 const j=await req('POST','/drop/join',{},JSON.stringify({name:'E2E',password:'e2epass1',team:0}));const token=JSON.parse(j.text).token;
 await req('POST','/drop/ready',{'x-drop-token':token},JSON.stringify({ready:true}));
 let id=null,snap=null;
 http.get({host:base.hostname,port:base.port,path:'/events?dropToken='+encodeURIComponent(token),headers:{accept:'text/event-stream'}},res=>{res.setEncoding('utf8');let t='';res.on('data',c=>{t+=c;let at;while((at=t.indexOf('\n\n'))>=0){const m=/^event: (\S+)\ndata: ([\s\S]*)$/.exec(t.slice(0,at));t=t.slice(at+2);if(!m)continue;if(m[1]==='hello')id=JSON.parse(m[2]).id;if(m[1]==='snap'){try{snap=JSON.parse(m[2]);}catch{}}}});});
 while(!id||!snap)await sleep(50);
 const send=c=>req('POST','/cmd?id='+id,{},JSON.stringify(c));
 const ship=n=>snap.deployment.ships.find(s=>s.id===n);
 const until=async(label,fn,ms=20000,every=50)=>{const t0=Date.now();while(Date.now()-t0<ms){if(fn())return console.log('OK  ',label,'('+(Date.now()-t0)+' ms)');await sleep(every);}console.log('FAIL',label,JSON.stringify({rook:ship(1),carrier:ship(0)}).slice(0,400));process.exit(1);};
 await until('rook 1 released and flying',()=>ship(1)?.state==='alive');
 let docked=false;const spam=setInterval(()=>send({type:'dockOwn',unit:1}),30);
 await until('rook 1 docks (dockOwn)',()=>ship(1).state==='aboard');clearInterval(spam);
 console.log('     docked list:',JSON.stringify(ship(0).sortie.docked));
 // Launch needs the cargo doors open.
 await send({type:'launch',unit:1});await sleep(600);
 if(ship(1).state==='aboard')console.log('OK   launch refused while the cargo doors are closed');else{console.log('FAIL launched with doors closed');process.exit(1);}
 await send({type:'bayOpen',unit:0});await until('cargo doors open',()=>ship(0).sortie.bayOpen);
 await send({type:'launch',unit:1});
 await until('rook 1 launched again',()=>ship(1).state==='alive'&&!ship(0).sortie.docked.includes(1));
 await until('hold back to SURFACE (deploy effect)',()=>snap.mining.orbit[0].holds.find(h=>h.unit===1).status==='SURFACE',10000);
 await send({type:'bayClose',unit:0});await until('cargo doors closed',()=>!ship(0).sortie.bayOpen);
 // dock once more, then go up with it aboard
 const spam2=setInterval(()=>{ if(ship(1).state==='alive')send({type:'dockOwn',unit:1}); },30);
 await until('rook 1 docks again',()=>ship(1).state==='aboard');clearInterval(spam2);
 // Economic commands are limited to 3 per second per seat (burst 6), so retry gently instead of spamming.
 const ascendTimer=setInterval(()=>{if(ship(0).sortie.phase==='surface')send({type:'ascend',unit:0});},400);
 await until('dropship reaches orbit',()=>ship(0).state==='extracted'&&ship(0).sortie.phase==='orbit',40000,200);
 clearInterval(ascendTimer);
 console.log('     orbit holds:',JSON.stringify(snap.mining.orbit[0].holds));
 await sleep(1500);
 const redeployTimer=setInterval(()=>{if(ship(0).state==='extracted')send({type:'redeploy',unit:0});},500);
 await until('redeploy: dropship back on the surface',()=>ship(0).state==='alive'&&ship(0).sortie.phase==='surface',15000,200);
 clearInterval(redeployTimer);
 console.log('     sortie number:',ship(0).sortie.sortieNo,'rook 1:',ship(1).state);
 console.log('ALL STEPS PASSED');process.exit(0);
})().catch(e=>{console.error('ERROR',e);process.exit(1);});
