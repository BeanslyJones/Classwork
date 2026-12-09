'use strict';
// Gives hulls square grid cells of one uniform size. cell = hull units per cell, the same for every hull, so a bigger ship simply has more
// cells. Only hulls below maxSize are written (the small strike craft first); larger hulls keep their stretched grids until they are converted.
// Usage: node tools/square-hull-grids.cjs [cell=0.22] [maxSize=0.5]   Writes data/core-hulls2-square.pack.json (sorts after core-hulls).
const fs=require('node:fs'),path=require('node:path');
const {loadCatalogue}=require('../prototypes/shared/components/index.js');
const cell=Number(process.argv[2]||0.22),maxSize=Number(process.argv[3]||0.5);
const cat=loadCatalogue();
const hulls=[];
for(const h of cat.data.hulls){
  if(h.family!=='game-ship'||!h.outline||(h.size?.class??0)>=maxSize)continue;
  const pts=h.outline.flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const w=Math.ceil((Math.max(...xs)-Math.min(...xs))/cell),hh=Math.ceil((Math.max(...ys)-Math.min(...ys))/cell);
  hulls.push({id:h.id,$merge:true,grid:{w,h:hh,cell,front:h.grid?.front||'E'}});
  console.log(h.id.padEnd(12),(h.name||'').padEnd(10),w+' x '+hh);
}
const pack={id:'core-hulls-square',version:'0.1',notes:'Square, uniform grid cells for the small strike craft. cell is hull units per cell and is the same on every hull. Change it and rerun tools/square-hull-grids.cjs. Larger hulls are not converted yet.',hulls};
fs.writeFileSync(path.join(__dirname,'../prototypes/shared/components/data/core-hulls2-square.pack.json'),JSON.stringify(pack,null,1));
