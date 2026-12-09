// Cross-platform R15 test runner. The old spectator suite expects a two-seat fixture.
'use strict';
const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const inventories=fs.readdirSync(path.join(root,'prototypes/shared/inventory')).filter(x=>x.endsWith('.test.js')).map(x=>'prototypes/shared/inventory/'+x);
const suites=[
 ['combat','prototypes/02-combat/test.js'],
 ['server (two-seat fixture)','prototypes/02-combat/server.test.js'],
 ['weather','prototypes/08-weather/test.js'],
 ['orbital mission','prototypes/02-combat/orbital-mission.test.js'],
 ['inventory','--test',...inventories],
 ['orbit R13','--test','prototypes/shared/orbit-navigation.test.js','prototypes/shared/inventory/orbit-r13.test.js','prototypes/02-combat/persistent-orbit-http.test.js'],
 ['map R14','--test','prototypes/shared/map-drop.test.js','prototypes/shared/inventory/map-drop-r14.test.js','prototypes/02-combat/persistent-map-drop-http.test.js'],
 ['fleet','prototypes/02-combat/modules/fleet-modules.test.js'],
 ['equipment','prototypes/02-combat/modules/fleet-equipment.test.js'],
 ['geographic weather','--test','prototypes/shared/wx/geo/geo.test.js','prototypes/02-combat/fleet-lab-owner.test.js'],
 ['ops independent services','ops/ops.test.js'],
 ['R15 complete sortie and toggles','--test','prototypes/shared/integration/r15-integration.test.js','prototypes/02-combat/r15-http-integration.test.js']
];
let failed=0;
for(const [label,...args] of suites){
 console.log(`\n===== ${label} =====`);
 const r=spawnSync(process.execPath,args,{cwd:root,env:{...process.env,SEATS:'2'},stdio:'inherit'});
 if(r.status!==0){failed++;console.error('FAILED:',label,'exit',r.status||r.error?.message);}
}
console.log(`\nR15 regression: ${suites.length-failed}/${suites.length} suites passed.`);
if(failed)process.exitCode=1;
