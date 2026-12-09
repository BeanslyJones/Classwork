'use strict';
// Feature toggles are operator-only in this loopback preview. Gameplay security,
// authoritative mission state, persistence and settlement are never disableable.
const FLAGS=Object.freeze({
 combat:{label:'Tactical combat',description:'Run existing 02-combat simulation for surface sorties',default:true},
 salvage:{label:'Moving salvage',description:'Run motion-first cutter simulation and pack recovered material',default:true},
 weather:{label:'Radiation effects',description:'Apply deterministic geographic weather effects',default:true},
 wreckRecovery:{label:'Wreck recovery',description:'Claim local salvage from physically nearby wrecks',default:true},
 market:{label:'Station commodity market',description:'Permit test-credit sales at the station',default:true},
 rescue:{label:'Rescue drafting',description:'Allow stranded pilots to prepare recovery requests',default:true},
 mapVisuals:{label:'Map terrain',description:'Draw procedural terrain; cosmetic only',default:true},
 combatVisuals:{label:'Combat overlay',description:'Draw tactical ships; cosmetic only',default:true}
});
const valid=k=>typeof k==='string'&&Object.hasOwn(FLAGS,k);
class ModuleRegistry{
 constructor(db,{disabled=process.env.AMANN_DISABLE_MODULES||''}={}){
  this.db=db;const boot=disabled.split(',').map(s=>s.trim()).filter(Boolean);
  for(const k of boot)if(!valid(k))throw Error('Unknown boot-disabled module: '+k);
  this.forcedDisabled=new Set(boot);
  db.exec('CREATE TABLE IF NOT EXISTS feature_modules(module_id TEXT PRIMARY KEY,enabled INTEGER NOT NULL CHECK(enabled IN(0,1))) STRICT;');
  this.stored=new Map(db.prepare('SELECT * FROM feature_modules').all().map(r=>[r.module_id,!!r.enabled]));
 }
 enabled(k){return valid(k)&&(this.stored.has(k)?this.stored.get(k):FLAGS[k].default)&&!this.forcedDisabled.has(k);}
 getAll(){return Object.fromEntries(Object.entries(FLAGS).map(([k,v])=>[k,{id:k,label:v.label,description:v.description,enabled:this.enabled(k),default:v.default,forcedDisabled:this.forcedDisabled.has(k)}]));}
 snapshot(){return Object.fromEntries(Object.keys(FLAGS).map(k=>[k,this.enabled(k)]));}
 effective(mission,k){return this.enabled(k)&&mission?.integrationModules?.[k]!==false;}
 set(k,on){if(!valid(k)||typeof on!=='boolean')throw Error('Unknown module or invalid enabled state');if(this.forcedDisabled.has(k))throw Error('Module is disabled by boot configuration');
  this.db.prepare('INSERT INTO feature_modules(module_id,enabled) VALUES(?,?) ON CONFLICT(module_id) DO UPDATE SET enabled=excluded.enabled').run(k,Number(on));
  this.stored.set(k,on);return this.getAll();}
}
module.exports={ModuleRegistry,FLAGS};
