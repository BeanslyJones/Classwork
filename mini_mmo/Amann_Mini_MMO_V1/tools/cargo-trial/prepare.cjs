// [OURS - gap-fill] Create a disposable code tree. Never target the source tree.
'use strict';
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const root=path.resolve(__dirname,'../..');
const dest=fs.mkdtempSync(path.join(os.tmpdir(),'amann-cargo-proof-'));
const relative='prototypes/02-combat/circular/cargo-store.js';
const original=fs.readFileSync(path.join(root,relative),'utf8');
const guard='for(const list of [f.assets,f.lots,f.grants])assert(Array.isArray(list)&&list.length<='+require('./defaults.json').legacyListLimit+');';
if(!original.includes(guard)||original.indexOf(guard)!==original.lastIndexOf(guard)) throw Error('Unexpected cargo validation source');
for(const name of ['tools','prototypes','assets','node_modules','package.json']){
  fs.cpSync(path.join(root,name),path.join(dest,name),{recursive:true,
    filter:source=>source!==path.join(root,relative)});
}
fs.writeFileSync(path.join(dest,relative),original.replace(guard,"require('../../../tools/cargo-trial/validate.cjs')(f);"),{flag:'wx'});
console.log(dest);
