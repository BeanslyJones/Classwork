'use strict';
// Builds docs/fleet-mockups/fleet_mockups.html: example ships for each size tier, laid out on the real hull outlines with the real catalogue,
// auto-placed, with their summed output. Designs are data (DESIGNS below); change them and run again.
// Usage: node tools/fleet-mockups.cjs [outfile]            (the five-tier fleet)
//        node tools/fleet-mockups.cjs [outfile] --small    (only the small strike craft, on square-cell grids, with the small-craft parts)
const fs=require('node:fs'),path=require('node:path');
const {loadCatalogue,Layout}=require('../prototypes/shared/components/index.js');
const cat=loadCatalogue();
const S=0,M=0.98,L=1.445,H=2.2,T=3.2; // part sizes: a part may be bigger or smaller than its hull's tier
// [type, size, count]. Order matters: earlier parts get the best cells. Role = what the ship is for.
const FLEET=[
 // ---- Small: strike craft ----
 {id:'skirmisher',hull:'fighter',tier:'Small',role:'Skirmisher',goal:'Fast, cheap, mobile. Wins by staying inside the enemy turn circle.',parts:[['pilot-cockpit',S],['drive-engine',S,2],['vector-thruster',S,2],['mass-driver',S,2],['battery',S],['capacitor',S],['radar',S]]},
 {id:'interceptor',hull:'interceptor',tier:'Small',role:'Interceptor',goal:'Hunts bombers and torpedo boats. Fastest thing in the sky, thin skin.',parts:[['pilot-cockpit',S],['sprint-drive',S,2],['boost-module',S],['dodge-module',S],['ion-scattergun',S,2],['battery',S],['radar',S]]},
 {id:'bomber',hull:'bomber',tier:'Small',role:'Bomber',goal:'Slow, armoured. Drops heavy ordnance on stationary targets and dropships.',parts:[['pilot-cockpit',S],['cruise-drive',S],['armor-plate',S,2],['bomb-launcher',S,2],['fuel-tank',S],['battery',S]]},
 {id:'torpedo',hull:'torpedo',tier:'Small',role:'Torpedo bomber',goal:'One run, one huge hit on a large target. Fragile after it fires.',parts:[['pilot-cockpit',S],['drive-engine',S],['torpedo-launcher',S,2],['capacitor',S],['battery',S],['iff-module',S]]},
 {id:'rook',hull:'fighter',tier:'Small',role:'Rook (miner)',goal:'Cuts crystals and hauls them home. Armed only enough to flee.',parts:[['pilot-cockpit',S],['drive-engine',S],['crystal-cutter',S],['cargo-pod',S],['thermal-shear',S],['battery',S],['mineral-scanner',S]]},
 {id:'flak',hull:'aaa',tier:'Small',role:'Flak escort',goal:'Point defence for a wing. Shoots missiles and torpedoes out of the air.',parts:[['pilot-cockpit',S],['drive-engine',S],['anti-air-battery',S,2],['capacitor',S],['radar',S],['battery',S]]},
 // ---- Medium: frigates (hull ~200 cells; parts mostly Small, one or two headline parts at Medium) ----
 {id:'dropship',hull:'capital',tier:'Medium',role:'Dropship (carrier-tender)',goal:'Gets the wing to the surface and home. Charges, repairs, stores and launches.',parts:[['large-hangar',0.6],['recharge-bay',0.4],['repair-bay',0.4],['command-station',S],['drive-engine',0.4,2],['battery',0.3,3],['cargo-bay',0.4],['turret-mount',S,2]]},
 {id:'pd-frigate',hull:'capital',tier:'Medium',role:'Point-defence frigate',goal:'Keeps the fleet alive: flak ring, radar, shield. Weak offence on purpose.',parts:[['shield-generator',0.5],['reactor',0.4],['command-station',S],['anti-air-battery',S,6],['radar',0.3],['drive-engine',0.4,2],['capacitor',S,3],['radiator',S,2]]},
 {id:'lancer',hull:'capital',tier:'Medium',role:'Spinal lancer',goal:'One long cannon down the keel. Sniper: huge range and damage, tiny arc.',parts:[['rail-cannon',0.9],['reactor',0.5],['command-station',S],['capacitor',0.3,2],['radiator',0.3,2],['drive-engine',0.4,2],['battery',0.3]]},
 {id:'rad-boat',hull:'capital',tier:'Medium',role:'Radiation boat',goal:'Projects, drags, stores and releases radiation to push fields and force reactions.',parts:[['field-projector',0.5,2],['radiation-vault',0.4],['radiation-core',0.4,2],['command-station',S],['flux-stabilizer',S,3],['drive-engine',0.4,2],['battery',0.3]]},
 {id:'tender',hull:'capital',tier:'Medium',role:'Miner tender',goal:'Mothers a mining wing: big hold, converts and separates crystals on site.',parts:[['heavy-grab-clamp',0.5],['cargo-bay',0.5,2],['crystal-converter',0.4],['crystal-separator',0.4],['repair-facility',0.4],['command-station',S],['drive-engine',0.4,2],['battery',0.3]]},
 // ---- Large: cruisers (hull ~380 cells) ----
 {id:'carrier',hull:'carrier',tier:'Large',role:'Carrier',goal:'Fleet multiplier. Little gun of its own; strength is the wings it launches.',parts:[['four-craft-hangar',0.7,3],['repair-bay',0.5],['recharge-bay',0.5],['reactor',0.6],['command-station',S],['drive-engine',0.5,2],['anti-air-battery',0.3,2],['shield-generator',0.5]]},
 {id:'missile-cruiser',hull:'carrier',tier:'Large',role:'Missile cruiser',goal:'Long-range salvos from behind the line. Needs escorts and point defence.',parts:[['capital-missile-system',0.8,2],['missile-launcher',0.4,4],['reactor',0.6],['command-station',S],['radar',0.4],['drive-engine',0.5,2],['radiator',0.4,2],['anti-air-battery',0.3,2]]},
 {id:'assault',hull:'carrier',tier:'Large',role:'Boarding assault ship',goal:'Closes, strips shields and lands crews to capture instead of destroy.',parts:[['armor-plate',0.6,3],['crew-accommodations',0.6,2],['docking-collar',0.4,4],['internal-security-system',0.3],['medical-bay',0.4],['reactor',0.6],['command-station',S],['drive-engine',0.5,2]]},
 // ---- Huge: battleships (hull ~1300 cells) ----
 {id:'battleship',hull:'battleship',tier:'Huge',role:'Battleship',goal:'Slugging line ship: armour, shield, broadside turrets and a ring of point defence.',parts:[['capital-beam',1.3,2],['shield-generator',1.2],['reactor',1.2,2],['reinforced-hull',1.2,3],['turret-mount',0.8,4],['anti-air-battery',0.5,6],['command-station',S],['drive-engine',1,2],['radiator',0.9,2]]},
 {id:'spinal-battleship',hull:'battleship',tier:'Huge',role:'Spinal-gun battleship',goal:'The hull is built around one gun. Glass cannon at range, helpless up close.',parts:[['rail-cannon',2.4],['reactor',1.2,3],['capacitor',0.9,4],['command-station',S],['radiator',0.9,3],['drive-engine',1,2],['anti-air-battery',0.5,4]]},
 // ---- Titan (hull ~3200 cells) ----
 {id:'titan',hull:'titan',tier:'Titan',role:'Titan (flagship)',goal:'A mobile base. Own hangars, own shield, own radiation field; the objective for the other side.',parts:[['capital-beam',2.4,2],['large-hangar',1.8,3],['reactor',2,2],['shield-generator',2],['field-projector',1.8],['repair-facility',1.5],['anti-air-battery',0.9,8],['command-station',S],['drive-engine',1.8,2],['radiator',1.6,2]]}
];
const SMALL=[
 {id:'s-jack',hull:'fighter',tier:'Small',role:'Jack skirmisher',goal:'All-rounder. A bank module carries speed through turns; a flight computer shortens every cooldown.',parts:[['pilot-cockpit',S],['twin-nozzle',S],['bank-module',S],['mass-driver',S,2],['battery',S],['capacitor',S],['flight-computer',S],['exterior-radiator',S]]},
 {id:'s-needle',hull:'interceptor',tier:'Small',role:'Needle interceptor',goal:'Burst speed: afterburner, boost and barrel roll, with a vent valve to dump the heat they make.',parts:[['pilot-cockpit',S],['sprint-drive',S],['afterburner-stack',S],['boost-module',S],['barrel-roll-module',S],['ion-scattergun',S,2],['flight-computer',S],['battery',S],['vent-valve',S],['heat-sink',S]]},
 {id:'s-anvil',hull:'heavy',tier:'Small',role:'Anvil gunship',goal:'Hot-running brawler: heavy drive and three guns, kept alive by a pump, a tank and a radiator on the edge.',parts:[['pilot-cockpit',S],['heavy-drive',S],['mass-driver',S,3],['armor-plate',S,2],['reactor',S],['heat-pump',S],['coolant-tank',S],['exterior-radiator',S]]},
 {id:'s-manta',hull:'bomber',tier:'Small',role:'Manta bomber',goal:'Slow and armoured. Side pods for lateral thrust, an air brake to stop over the target, pipes to move heat.',parts:[['pilot-cockpit',S],['cruise-drive',S],['side-pod',S,2],['bomb-launcher',S,2],['armor-plate',S,2],['air-brake',S],['fuel-tank',S],['heat-pipe',S,2]]},
 {id:'s-bulwark',hull:'aaa',tier:'Small',role:'Bulwark flak escort',goal:'Point defence that overcharges: a plasma capacitor beside the guns, flares for missiles, coolant to survive it.',parts:[['pilot-cockpit',S],['drive-engine',S],['anti-air-battery',S,2],['plasma-capacitor',S],['flare-dispenser',S],['radar',S],['flight-computer',S],['coolant-tank',S],['exterior-radiator',S]]},
 {id:'s-harpoon',hull:'torpedo',tier:'Small',role:'Harpoon torpedo bomber',goal:'One decisive run, then a loop or strafe to get out. Ring drive for the thrust, awkward to fit.',parts:[['pilot-cockpit',S],['ring-drive',S],['torpedo-launcher',S,2],['loop-module',S],['strafe-jets',S],['battery',S],['heat-sink',S]]},
 {id:'s-quiver',hull:'missileBoat',tier:'Small',role:'Quiver missile boat',goal:'Missiles from range with flares for cover. The flight computer is heat-sensitive, so it gets an auto-rebooter and a coolant tank.',parts:[['pilot-cockpit',S],['drive-engine',S,2],['missile-launcher',S,3],['flare-dispenser',S],['battery',S],['flight-computer',S],['auto-rebooter',S],['coolant-tank',S],['exterior-radiator',S]]}
];
const DESIGNS=process.argv.includes('--small')?SMALL:FLEET;
const CAT_COLOR={Structure:'#7d8a9a',Power:'#f2c14e',Propulsion:'#4fb3ff',Weapons:'#ef5b5b',Thermal:'#62d6c4',Mining:'#c58bff',Sensors:'#8be28b',Logistics:'#ff9e5e',Crew:'#e8d9b5',Support:'#6f8dff',Materials:'#aaa'};
const CACHE=new Map();
// Fast first-fit placer for big grids: a part fits if every cell is on the grid, inside the hull outline and free. (The game's own
// Layout.findPlacement does the same checks plus every rule, but re-evaluates the whole layout per try, which is too slow at titan size.)
function build(d){
  if(CACHE.has(d.id))return CACHE.get(d.id);
  const hull=cat.hull(d.hull),grid=cat.hullGrid(d.hull),placed=[],missing=[],used=new Set(),inside=new Map();
  const ok=(x,y)=>{if(x<0||y<0||x>=grid.w||y>=grid.h)return false;const k=y*grid.w+x;let v=inside.get(k);if(v===undefined){v=Layout.cellInside(grid,x,y);inside.set(k,v);}return v&&!used.has(k);};
  let n=0;
  for(const [type,size,count=1] of d.parts)for(let i=0;i<count;i++){
    const item={uid:type+'#'+(++n),type,rank:0,size};let at=null;
    if(grid.cell){ // small craft: put each part where its job wants it (engines at the tail, guns toward the nose, the rest near the middle)
      const cat0=cat.resolve(type,{rank:0,size}).category,tags=cat.resolve(type,{rank:0,size}).tags||[];
      const target=cat0==='Propulsion'||tags.includes('engine')?[0,grid.h/2]:cat0==='Weapons'?[grid.w*0.8,grid.h/2]:tags.includes('exterior')?[grid.w/2,grid.h/2]:[grid.w*0.45,grid.h/2];
      let best=1e9;
      for(let y=0;y<grid.h;y++)for(let x=0;x<grid.w;x++)for(const rotation of [0,90]){
        const ic=Layout.itemCells({grid},cat,{...item,x,y,rotation});
        if(!ic||!ic.cells.every(([cx,cy])=>ok(cx,cy)))continue;
        const cx=ic.cells.reduce((s,c)=>s+c[0],0)/ic.cells.length,cy=ic.cells.reduce((s,c)=>s+c[1],0)/ic.cells.length,exp=tags.includes('exterior')?-3*ic.cells.filter(([a,b])=>Layout.exposed(grid.outline?grid:{...grid},a,b)).length:0;
        const score=Math.hypot(cx-target[0],(cy-target[1])*0.6)+exp;
        if(score<best){best=score;at={x,y,rotation};}
      }
      if(at){for(const [cx,cy] of Layout.itemCells({grid},cat,{...item,...at}).cells)used.add(cy*grid.w+cx);placed.push({...item,...at});}else missing.push(type);
      continue;
    }
    search:for(let y=0;y<grid.h;y++)for(let x=0;x<grid.w;x++)for(const rotation of [0,90]){
      const ic=Layout.itemCells({grid},cat,{...item,x,y,rotation});if(!ic)break search;
      if(ic.cells.every(([cx,cy])=>ok(cx,cy))){at={x,y,rotation};for(const [cx,cy] of ic.cells)used.add(cy*grid.w+cx);break search;}
    }
    if(at)placed.push({...item,...at});else missing.push(type);
  }
  const layout={grid,items:placed},ev=Layout.evaluate(layout,cat),tot=Layout.totals(layout,cat);
  const r={hull,grid,placed,missing,tot,ev,issues:ev.issues||[]};CACHE.set(d.id,r);return r;
}
const outlineBox=o=>{let a=1e9,b=-1e9,c=1e9,e=-1e9;for(const p of o)for(const [x,y] of p){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);e=Math.max(e,y);}return {minX:a,maxX:b,minY:c,maxY:e};};
function svg(d,r){
  const g={...r.grid,outline:r.hull.outline},m=Layout.gridMap(g),u=r.grid.cell?26:8,W=g.w*u,Hh=g.h*u,
    px=x=>(x-m.ox)/m.sx*u,py=y=>(y-m.oy)/m.sy*u;
  const poly=g.outline.map(p=>'<polygon points="'+p.map(([x,y])=>px(x).toFixed(1)+','+py(y).toFixed(1)).join(' ')+'" class="hull"/>').join('');
  let grid='';if(r.grid.cell){for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++)if(Layout.cellInside(g,x,y))grid+='<rect x="'+x*u+'" y="'+y*u+'" width="'+u+'" height="'+u+'" class="gc"/>';}
  let cells='',labels='';
  for(const it of r.placed){
    const ic=Layout.itemCells({grid:g},cat,it),res=ic.resolved,list=ic.cells,col=CAT_COLOR[res.category]||'#999';
    for(const [x,y] of list)cells+='<rect x="'+x*u+'" y="'+y*u+'" width="'+u+'" height="'+u+'" fill="'+col+'" fill-opacity=".85" class="c"/>';
    if(r.grid.cell&&list.length>1){const x0=Math.min(...list.map(c=>c[0])),y0=Math.min(...list.map(c=>c[1]));labels+='<text x="'+(x0*u+3)+'" y="'+(y0*u+u-8)+'" class="lb">'+res.name.split(' ').map(w=>w[0]).join('')+'</text>';}
  }
  return '<svg viewBox="0 0 '+W+' '+Hh+'" role="img" aria-label="'+d.role+' layout">'+poly+grid+cells+labels+'</svg>';
}
const fmt=x=>x==null?'–':Math.abs(x)>=1000?Math.round(x).toLocaleString('en'):Math.round(x*10)/10;
const stat=(r,k)=>r.tot.stats?.[k]?.total;
// Derived figures over the evaluated items (after neighbour effects): damage per second, longest gun, and so on.
function derived(r){
  let dps=0,reach=0,intercept=0,shield=0,projection=0,cap=0,sensor=0,heat=0,cooling=0;const mods=[];
  for(const o of Object.values(r.ev.items)){const s=o.stats;
    if(o.resolved.category==='Weapons'){dps+=(s.damage||0)*(s.fireRate||0);reach=Math.max(reach,s.range||0);intercept+=s.intercept||0;}
    if((o.resolved.tags||[]).includes('maneuver')&&s.duration)mods.push(o.resolved.name+' '+(Math.round(s.duration*10)/10)+'s / '+Math.round(s.energyCost||0)+' energy / '+(Math.round(s.cooldown*10)/10)+'s cd');
    heat+=Math.max(0,s.heat||0);cooling+=s.cooling||0;
    shield+=s.shield||0;projection=Math.max(projection,s.projection||0);cap+=s.capacity||0;if(o.resolved.category==='Sensors')sensor=Math.max(sensor,s.range||0);}
  return {dps,reach,intercept,shield,projection,cap,sensor,heat,cooling,mods};
}
const cards=DESIGNS.map(d=>{
  const r=build(d),D=derived(r),hullName=r.hull.name,
    byCat=Object.entries(r.tot.byCategory||{}).map(([k,v])=>'<span style="--c:'+(CAT_COLOR[k]||'#999')+'">'+k+' '+v+'</span>').join('');
  const warn=[r.missing.length?'did not fit: '+[...new Set(r.missing)].join(', '):'',r.issues.filter(i=>i.level==='error').length?r.issues.filter(i=>i.level==='error').length+' overlaps':''].filter(Boolean).join(' · ');
  const thrust=stat(r,'thrust'),mass=stat(r,'mass');
  return '<article class="card"><header><span class="tier">'+d.tier+'</span><h3>'+d.role+'</h3><small>'+hullName+' hull · '+r.placed.length+' parts</small></header>'+svg(d,r)+'<p class="goal">'+d.goal+'</p>'+
   '<dl><div><dt>Damage / s</dt><dd>'+fmt(D.dps)+'</dd></div><div><dt>Longest gun</dt><dd>'+fmt(D.reach)+'</dd></div><div><dt>Structure</dt><dd>'+fmt(stat(r,'hp'))+'</dd></div><div><dt>Shield</dt><dd>'+fmt(D.shield)+'</dd></div><div><dt>Power net</dt><dd>'+fmt(stat(r,'power'))+'</dd></div><div><dt>Thrust / mass</dt><dd>'+(thrust&&mass?fmt(thrust/mass):'–')+'</dd></div><div><dt>Point defence</dt><dd>'+fmt(D.intercept)+'</dd></div><div><dt>Hold / hangar</dt><dd>'+fmt(D.cap)+'</dd></div></dl>'+
   (D.mods.length?'<p class="mods">'+D.mods.join('<br>')+'</p>':'')+'<p class="heatline">Heat made '+fmt(D.heat)+' · cooling '+fmt(D.cooling)+'</p><div class="cats">'+byCat+'</div>'+(warn?'<p class="warn">'+warn+'</p>':'')+'</article>';
}).join('\n');
const legend=Object.entries(CAT_COLOR).map(([k,c])=>'<span style="--c:'+c+'">'+k+'</span>').join('');
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+(process.argv.includes('--small')?'Small craft':'Fleet')+' mockups</title><style>'+
':root{color-scheme:dark;--bg:#0b1118;--panel:#121c27;--line:#25374a;--text:#e6eef7;--muted:#8fa3b8;--hull:#1c3a55}body{margin:0;background:var(--bg);color:var(--text);font:14px/1.45 system-ui,sans-serif;padding:24px 16px}'+
'h1{margin:0 0 4px}p.lead{color:var(--muted);max-width:70ch;margin:0 0 16px}.legend{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 20px}.legend span,.cats span{background:color-mix(in srgb,var(--c) 22%,transparent);border:1px solid var(--c);border-radius:4px;padding:1px 7px;font-size:12px}'+
'.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:14px}.card{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:12px}header{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px}header h3{margin:0;font-size:16px}header small{color:var(--muted)}.tier{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#7fd0ff}'+
'svg{width:100%;height:auto;background:#09131d;border-radius:6px;margin:8px 0;display:block}.hull{fill:var(--hull);fill-opacity:.55;stroke:#5cc8ff;stroke-width:1.4}.c{stroke:#0b1118;stroke-width:.6}.gc{fill:none;stroke:#5cc8ff;stroke-opacity:.18;stroke-width:.6}.lb{fill:#0b1118;font:700 9px system-ui}.goal{margin:0 0 8px;color:var(--text)}dl{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0 0 8px}dl div{background:#0e1721;border-radius:5px;padding:4px 6px}dt{font-size:11px;color:var(--muted)}dd{margin:0;font-variant-numeric:tabular-nums}.cats{display:flex;flex-wrap:wrap;gap:4px}.mods,.heatline{font-size:12px;color:#9fb4c6;margin:4px 0}.warn{color:#ffb86b;margin:6px 0 0;font-size:12px}'+
'</style></head><body><h1>'+(process.argv.includes('--small')?'Small strike craft':'Fleet')+' mockups</h1><p class="lead">'+(process.argv.includes('--small')?'The seven existing small strike craft on square-cell grids (every cell the same size on every hull), with the new small-craft parts. Parts go where their job wants them: engines at the tail, guns toward the nose. Auto-placed, Common rank, no hand tuning, so treat them as sketches. Heat made is the sum of every part\'s heat; cooling is what radiators, sinks and pumps remove, counting only exterior radiator tiles that touch the hull edge.':'Example ships on the real hull outlines, placed from the real component catalogue (auto-placed, rank Common, no hand tuning). Totals are the summed output after neighbour pros and cons. Every number is a placeholder for playtests. The Large cards use the existing HIVE hull (size 1.45), which sits between Medium and a true Large (2.0). Part size and hull size are independent: small parts on a big hull (point defence) and a huge part on a medium hull (a spinal gun) are the main design levers.')+'</p><div class="legend">'+legend+'</div><div class="grid">'+cards+'</div></body></html>';
const out=process.argv.find((a,i)=>i>1&&!a.startsWith('--'))||(process.argv.includes('--small')?'/home/user/Classwork/docs/fleet-mockups/small_craft_mockups.html':'/home/user/Classwork/docs/fleet-mockups/fleet_mockups.html');
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);
console.log('wrote',out);
for(const d of DESIGNS){const r=build(d);console.log(d.tier.padEnd(7),d.role.padEnd(26),'parts',String(r.placed.length).padStart(3),'missing',r.missing.join(',')||'-','dps',fmt(derived(r).dps),'reach',fmt(derived(r).reach),'pow',fmt(stat(r,'power')),'thr',fmt(stat(r,'thrust')),'mass',fmt(stat(r,'mass')));}
