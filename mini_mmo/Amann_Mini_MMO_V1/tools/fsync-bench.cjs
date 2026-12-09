'use strict';
// Amann disk commit benchmark. Node 22+. Usage: node fsync-bench.cjs [folder-on-the-game-drive]
// Measures what one durable commit costs on THIS disk, so the persistence plan can be sized.
// Writes only to a new temp folder inside the folder you give, and deletes it at the end.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {DatabaseSync}=require('node:sqlite');
const base=path.resolve(process.argv[2]||process.cwd());
const dir=fs.mkdtempSync(path.join(base,'amann-bench-'));
const N=200, now=()=>Number(process.hrtime.bigint())/1e6;
const stat=a=>{a=[...a].sort((x,y)=>x-y);const q=p=>a[Math.min(a.length-1,Math.floor(p*(a.length-1)))];return `median ${q(.5).toFixed(2)} ms  p95 ${q(.95).toFixed(2)}  max ${a[a.length-1].toFixed(2)}`};
const rows=[];const report=(n,a)=>{rows.push(n);console.log(n.padEnd(58),stat(a))};
function db(name,sync){const d=new DatabaseSync(path.join(dir,name));d.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=${sync}; CREATE TABLE IF NOT EXISTS t(id INTEGER PRIMARY KEY, v TEXT)`);return d}
function bench(d,fn){const a=[];for(let i=0;i<N;i++){const s=now();fn(i);a.push(now()-s)}return a}
console.log('Folder:',dir,'\nNode',process.version,os.platform(),os.release(),'\n');
{const fd=fs.openSync(path.join(dir,'raw.bin'),'w');const b=Buffer.alloc(256,1);report('raw write + fsync, 256 bytes',bench(null,()=>{fs.writeSync(fd,b);fs.fsyncSync(fd)}));fs.closeSync(fd)}
for(const sync of ['FULL','NORMAL']){
  const d=db('tiny-'+sync+'.db',sync);
  report(`SQLite WAL synchronous=${sync}: tiny commit (1 row)`,bench(d,i=>d.prepare('INSERT INTO t(v) VALUES(?)').run('x'+i)));
  const g=db('group-'+sync+'.db',sync);
  const a=[];for(let i=0;i<N/5;i++){const s=now();g.exec('BEGIN');for(let k=0;k<5;k++)g.prepare('INSERT INTO t(v) VALUES(?)').run('x'+k);g.exec('COMMIT');a.push(now()-s)}
  report(`SQLite WAL synchronous=${sync}: 5 rows in ONE commit`,a);
  const big='x'.repeat(471000);const p=db('big-'+sync+'.db',sync);
  report(`SQLite WAL synchronous=${sync}: 471 KB row commit`,bench(p,i=>p.prepare('INSERT INTO t(v) VALUES(?)').run(big)));
  const m=db('mixed-'+sync+'.db',sync);let rid=0;
  report(`SQLite WAL synchronous=${sync}: 471 KB insert + delete oldest (ring of 5)`,bench(m,i=>{m.exec('BEGIN');rid=Number(m.prepare('INSERT INTO t(v) VALUES(?)').run(big).lastInsertRowid);if(rid>5)m.prepare('DELETE FROM t WHERE id<=?').run(rid-5);m.exec('COMMIT')}));
  d.close();g.close();p.close();m.close();
}
fs.rmSync(dir,{recursive:true,force:true});
console.log('\nReading it: a tiny FULL commit near 1-5 ms is a healthy SSD. 30+ ms points at the disk, a synced/cloud folder (OneDrive, Downloads), antivirus, an HDD or USB drive. Run it once in D:\\Downloads and once in a plain folder like C:\\amann-bench to compare.');
