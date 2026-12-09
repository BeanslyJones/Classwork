'use strict';
// Runs increasing tick frequencies and stops at the first failing budget.
const {spawnSync}=require('child_process');const fs=require('fs'),path=require('path');
const stages=(process.env.TICK_LADDER||'400,300,200,150,100,75,50,33.333').split(',').map(Number);
if(stages.some(x=>!Number.isFinite(x)||x<16||x>2000))throw Error('Invalid TICK_LADDER');
const results=[];
for(const stage of stages){
 console.log(`\n=== MassDrift-style tick: ${stage} ms (${(1000/stage).toFixed(2)} Hz) ===`);
 const p=spawnSync(process.execPath,[path.join(__dirname,'massdrift-conductor.js')],{
   env:{...process.env,TICK_MS:String(stage)},encoding:'utf8',stdio:'inherit'});
 const dir=path.join(__dirname,'../../bench-reports');
 const files=fs.readdirSync(dir).filter(f=>f.startsWith(`amann-massdrift-${Math.round(stage)}ms-`)&&f.endsWith('.json')).sort();
 const report=files.length?path.join(dir,files.at(-1)):null;
 const summary=report?JSON.parse(fs.readFileSync(report,'utf8')).summary:null;
 const pass=p.status===0&&summary&&summary.underP95Budget&&summary.probeReachedDefender&&summary.workerFaults===0&&summary.duplicateClaims===0;
 results.push({stageMs:stage,pass:!!pass,summary,report});
 if(!pass){console.error(`STOP: ${stage} ms failed p95 budget or correctness`);break;}
}
const out=path.join(__dirname,'../../bench-reports',`amann-massdrift-ladder-${Date.now()}.json`);
fs.writeFileSync(out,JSON.stringify({format:'amann-massdrift-ladder-summary-v1',createdAt:new Date().toISOString(),results},null,2));
console.log('LADDER REPORT',out);
