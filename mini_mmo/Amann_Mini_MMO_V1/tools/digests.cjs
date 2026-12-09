// Prints the sha256 digest of every stored proposal for a scripted game. Same script + same code => same digests.
const cr=require('node:crypto');let __n=0;cr.randomUUID=()=>'00000000-0000-4000-8000-'+String(++__n).padStart(12,'0');
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const circ=path.resolve(process.argv[2]),N=+process.argv[3]||300;process.env.AMANN_VERIFY_BEFORE=process.env.AMANN_VERIFY_BEFORE||'0';
const {createCoordinator}=require(path.join(circ,'coordinator')),{openJournal}=require(path.join(circ,'journal')),{createWorkerRuntime}=require(path.join(circ,'worker-runtime'));
const {DatabaseSync}=require('node:sqlite'),P=require(path.join(circ,'protocol')),v8=require('node:v8');
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
(async()=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'dg-'));const j=openJournal(path.join(d,'journal.sqlite'));const rt=[0,1].map(s=>createWorkerRuntime({shard:s}));
 const c=createCoordinator({directory:d,journal:j,requestWorker:async(s,m,p)=>rt[s][m](p),cargo:{prepare:async()=>{},decide:async()=>{}},proposalRing:0});
 await c.start({mode:'circular',seed:4242,dropSeats:[0,1],radiation:'uniform-matched-v1',overrides:{tickRate:30}});
 const r=mul(99);const frames=[];
 for(let t=0;t<N;t++){if(r()<.5){const ctl=r()<.5?0:1,x=r();c.enqueue(x<.5?{type:'order',ctl,unit:ctl,angle:r()*6.28}:x<.75?{type:'dodge',ctl,unit:ctl}:{type:'launchHold',ctl,unit:ctl})}
  const f=await c.step({seats:[0,1]});frames.push(cr.createHash('sha256').update(P.canonical({u:f.units,p:f.proj,e:f.events})).digest('hex').slice(0,12))}
 const w=c.current();const dec=w.checkpoints.map(k=>{const CK=require(path.join(circ,'checkpoint'));const o=v8.deserialize(CK.checkpointBytes?CK.checkpointBytes(k):Buffer.from(k.data,'base64'));return cr.createHash('sha256').update(v8.serialize(o.props)).update(v8.serialize(o.units)).update(v8.serialize(o.rngState)).digest('hex').slice(0,12)});c.close();j.close();const db=new DatabaseSync(path.join(d,'coordinator.sqlite'),{readOnly:true});
 const rows=db.prepare('SELECT hash FROM proposals ORDER BY rowid').all().map(x=>x.hash.slice(0,12));db.close();
 console.log('proposals',rows.length,'| decoded final state',dec.join('/'));console.log('frames-sha',cr.createHash('sha256').update(frames.join()).digest('hex').slice(0,16),'| world-tick',w.tick);
 fs.rmSync(d,{recursive:true,force:true});})();
