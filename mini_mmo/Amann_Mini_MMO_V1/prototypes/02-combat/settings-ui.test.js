'use strict'; const assert=require('node:assert/strict');const {groups,validate}=require('./settings-ui.js');
const meta={lockTimeFull:{min:0,max:2},dropBatteryMax:{min:100,max:5000},missileSpeed:{min:1,max:200}};
const g=groups(meta);assert.equal(g.flatMap(x=>x[1]).length,3);
assert.equal(g.find(x=>x[0]==='Dropship & extraction')[1][0],'dropBatteryMax');
assert.deepEqual(validate({format:'amann-assault-settings-v1',simulation:{lockTimeFull:1,invalid:33},camera:{snapZoom:3},visual:{gasStrength:0.16,aiEnabled:false}},meta,{snapZoom:{min:1,max:5}}),{sim:{lockTimeFull:1},camera:{snapZoom:3},visual:{gasStrength:0.16,aiEnabled:false}});
assert.throws(()=>validate({format:'amann-assault-settings-v1',simulation:{missileSpeed:1000}},meta,{}),/Invalid/);
console.log('Settings groups and export validation: PASS');
