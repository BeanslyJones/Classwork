'use strict';
// Rewrites prototypes/shared/components/data/index.json from the pack files in that folder, in the order the Node loader uses.
const fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../prototypes/shared/components/data');
const packs=fs.readdirSync(dir).filter(f=>f.endsWith('.pack.json')).sort();
fs.writeFileSync(path.join(dir,'index.json'),JSON.stringify({packs,note:'Loaded in this order (the same alphabetical order the Node loader uses); later packs override earlier ones. Regenerate with: node tools/write-pack-index.cjs. A test fails if this list and the folder disagree.'},null,1));
console.log(packs.join('\n'));
