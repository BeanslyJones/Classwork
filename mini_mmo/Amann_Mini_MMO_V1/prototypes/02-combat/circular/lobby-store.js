'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash,randomUUID}=require('node:crypto');
function createLobbyStore(file){
 const target=path.resolve(file);fs.mkdirSync(path.dirname(target),{recursive:true});
 return {key(raw){return typeof raw==='string'&&raw.length?createHash('sha256').update(raw).digest('hex'):'';},read(){if(!fs.existsSync(target))return null;const r=JSON.parse(fs.readFileSync(target,'utf8'));if(r.version!==1||!['boarding','active'].includes(r.phase)||!Array.isArray(r.members)||!Array.isArray(r.roster)||!r.members.length||r.members.some(([k,m])=>!/^[a-f0-9]{64}$/.test(k)||!m||typeof m.name!=='string'||!Number.isInteger(m.seat)||m.ready!==true)||new Set(r.members.map(([k])=>k)).size!==r.members.length||new Set(r.roster).size!==r.roster.length||JSON.stringify(r.members.map(([,m])=>m.seat).sort((a,b)=>a-b))!==JSON.stringify(r.roster))throw Error('Invalid persistent lobby file; preserve for recovery');return r;},write(record){const tmp=target+'.tmp-'+randomUUID();let fd;try{fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,JSON.stringify(record)+'\n');fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.renameSync(tmp,target);}finally{if(fd!==undefined)fs.closeSync(fd);if(fs.existsSync(tmp))fs.unlinkSync(tmp);}}};
}
module.exports={createLobbyStore};
