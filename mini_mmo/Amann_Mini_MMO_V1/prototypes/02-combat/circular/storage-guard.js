'use strict';
const fs=require('node:fs');
// The live world retains complete authoritative commits. No automatic pruning.
function createStorageGuard(directory,reserveBytes,{stat=()=>fs.statfsSync(directory,{bigint:true}),now=()=>Date.now(),pollMs=1000,hysteresis=128*1024*1024}={}){
 if(!Number.isSafeInteger(reserveBytes)||reserveBytes<0)throw Error('Invalid storage reserve');
 let checkedAt=-Infinity,paused=false,freeBytes=null,error=null;
 return {check(){const at=now();if(at-checkedAt<pollMs)return {paused,freeBytes,error};checkedAt=at;try{const s=stat();freeBytes=Number(s.bavail*s.bsize);if(!Number.isFinite(freeBytes)||freeBytes<0)throw Error('Invalid free bytes');error=null;paused=freeBytes<reserveBytes+(paused?hysteresis:0);}catch(e){error=e.message;paused=true;freeBytes=null;}return {paused,freeBytes,error};}};
}
module.exports={createStorageGuard};
