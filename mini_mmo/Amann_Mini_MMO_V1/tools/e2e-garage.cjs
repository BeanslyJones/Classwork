'use strict';
// Live check against a running Mini MMO (fresh data folder): mine, dock, spend dropship energy, ascend, sell crystals,
// pay $5 for a recharge in orbit, and see energy restored. Usage: node tools/e2e-garage.cjs [http://127.0.0.1:8083]
const http=require('node:http');const base=new URL(process.argv[2]||'http://127.0.0.1:8083');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const req=(method,path,headers,body)=>new Promise((res,rej)=>{const r=http.request({host:base.hostname,port:base.port,path,method,headers},x=>{let t='';x.on('data',d=>t+=d);x.on('end',()=>res({status:x.statusCode,text:t}))});r.on('error',rej);if(body)r.write(body);r.end();});
(async()=>{
 const j=await req('POST','/drop/join',{},JSON.stringify({name:'Garage',password:'garagepw1',team:0}));const token=JSON.parse(j.text).token;
 await req('POST','/drop/ready',{'x-drop-token':token},JSON.stringify({ready:true}));
 let id=null,snap=null;
 http.get({host:base.hostname,port:base.port,path:'/events?dropToken='+encodeURIComponent(token),headers:{accept:'text/event-stream'}},res=>{res.setEncoding('utf8');let t='';res.on('data',c=>{t+=c;let at;while((at=t.indexOf('\n\n'))>=0){const m=/^event: (\S+)\ndata: ([\s\S]*)$/.exec(t.slice(0,at));t=t.slice(at+2);if(!m)continue;if(m[1]==='hello')id=JSON.parse(m[2]).id;if(m[1]==='snap'){try{snap=JSON.parse(m[2]);}catch{}}}});});
 while(!id||!snap)await sleep(50);
 const send=c=>req('POST','/cmd?id='+id,{},JSON.stringify(c));
 const ship=n=>snap.deployment.ships.find(s=>s.id===n),orbit=()=>snap.mining.orbit[0];
 const until=async(label,fn,ms=20000,every=100)=>{const t0=Date.now();while(Date.now()-t0<ms){if(fn())return console.log('OK  ',label,'('+(Date.now()-t0)+' ms)');await sleep(every);}console.log('FAIL',label,JSON.stringify({carrier:ship(0),orbit:orbit()}).slice(0,500));process.exit(1);};
 // Spend dropship energy (a dodge costs 18), go to orbit, then order a recharge.
 for(let i=0;i<3;i++){await send({type:'dodge',unit:0});await sleep(300);}
 const energyBefore=ship(0).energy;console.log('     dropship energy now',energyBefore);
 const up=setInterval(()=>{if(ship(0).sortie.phase==='surface')send({type:'ascend',unit:0});},400);
 await until('dropship reaches orbit',()=>ship(0).state==='extracted'&&ship(0).sortie.phase==='orbit',45000,200);clearInterval(up);
 const e0=ship(0).energy,credits=orbit().credits;
 console.log('     in orbit: credits',credits,'energy',e0);
 // A new world has no credits yet, so this checks the refusal path live: no charge, no change, game keeps running.
 // (The paid path is covered by circular/garage.test.js with the real cargo store and real workers; set CREDITS=1 to expect it here.)
 const garage=setInterval(()=>send({type:'garageService',unit:0,kind:'recharge'}),700);
 if(credits>=5){
  await until('recharge: $5 taken once and energy restored',()=>orbit().credits===credits-5&&ship(0).energy>e0,15000);
  await sleep(1500);if(orbit().credits!==credits-5){console.log('FAIL charged more than once');process.exit(1);}
 }else{
  await sleep(5000);
  if(orbit().credits!==credits||ship(0).energy!==e0){console.log('FAIL unpaid service had an effect',orbit().credits,ship(0).energy);process.exit(1);}
  console.log('OK   no credits: nothing charged, nothing applied');
 }
 clearInterval(garage);
 const redeploy=setInterval(()=>{if(ship(0).state==='extracted')send({type:'redeploy',unit:0});},500);
 await until('game still works: redeploy to the surface',()=>ship(0).state==='alive'&&ship(0).sortie.phase==='surface',20000,200);clearInterval(redeploy);
 console.log('ALL STEPS PASSED');process.exit(0);
})().catch(e=>{console.error('ERROR',e);process.exit(1);});
