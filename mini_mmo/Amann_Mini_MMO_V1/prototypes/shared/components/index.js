// Node convenience loader: reads every *.pack.json in data/ (alphabetical order, so file names set layering) plus any extra packs.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const C=require('./catalogue.js');
function loadPacks(dir=path.join(__dirname,'data'),extra=[]){
  const files=fs.readdirSync(dir).filter(f=>f.endsWith('.pack.json')).sort();
  return [...files.map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))),...extra];
}
function loadCatalogue(options={}){
  let manifestIds;
  const root=options.assetsDir||path.join(__dirname,'../../../assets/components');
  try{manifestIds=new Set([...JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8')).components,...JSON.parse(fs.readFileSync(path.join(root,'ext/ext-manifest.json'),'utf8')).components].map(c=>c.id));}catch{}
  return C.createCatalogue(loadPacks(options.dir,options.extra),{manifestIds});
}
module.exports={loadCatalogue,loadPacks,...C,Scale:require('./scale.js'),Layout:require('./layout.js')};
