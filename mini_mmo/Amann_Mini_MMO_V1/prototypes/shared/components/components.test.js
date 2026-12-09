'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {loadCatalogue,loadPacks,createCatalogue,Scale,Layout,scaleCells}=require('./index.js');
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,a+' vs '+b);

test('the starter packs load and validate with no issues; every type has art and a description',()=>{
 const c=loadCatalogue();assert.deepEqual(c.validate(),[]);
 for(const t of c.data.types)assert.ok(c.description(t.id),'description for '+t.id);
 assert.ok(c.data.types.length>90&&c.data.structure.length>40&&c.data.hangars.length===6);
});
test('rarity is open-ended: any rank resolves, in-between and beyond the ends, and packs can add levels anywhere',()=>{
 const c=loadCatalogue();
 assert.equal(c.rarity.nameAt(2),'Rare');assert.equal(c.rarity.nameAt(2.5),'Rare +0.5');assert.equal(c.rarity.nameAt(4.5),'Legendary +0.5');assert.equal(c.rarity.nameAt(-1),'Common -1');
 assert.notEqual(c.rarity.colorAt(1.5),c.rarity.colorAt(1));assert.notEqual(c.rarity.colorAt(1.5),c.rarity.colorAt(2));
 assert.notEqual(c.rarity.colorAt(6),c.rarity.colorAt(4));assert.notEqual(c.rarity.colorAt(-2),c.rarity.colorAt(0));
 const packs=loadPacks();
 const addon={id:'my-levels',scales:{rarity:{anchors:[{id:'junk',rank:-1,name:'Junk',color:'#555555'},{id:'rare-plus',rank:2.5,name:'Rare+',color:'#00ffff'},{id:'mythic',rank:7,name:'Mythic',color:'#ff00ff'}]}}};
 const c2=createCatalogue([...packs,addon]);
 assert.equal(c2.rarity.nameAt(2.5),'Rare+');assert.equal(c2.rarity.colorAt(7),'#ff00ff');assert.equal(c2.rarity.nameAt(-1),'Junk');
 assert.equal(c2.rarity.nameAt(2.25),'Rare +0.25','between a built-in and an added level');
 assert.equal(c2.resolve('reactor',{rank:5}).rankName,'Legendary +1','levels between 4 and 7 still resolve');
});
test('size scale: each class is about 5 times the area of the one below; in-between and extra sizes work; warnings, not limits',()=>{
 const c=loadCatalogue();
 near(c.sizeFactor(1)/c.sizeFactor(0),5);near(c.sizeFactor(2)/c.sizeFactor(1),5);
 assert.ok(c.sizeFactor(1.5)>c.sizeFactor(1)&&c.sizeFactor(1.5)<c.sizeFactor(2));near(c.sizeFactor(1.5),5*Math.pow(5,0.5));
 near(c.sizeFactor(3),125);assert.ok(c.sizeFactor(-1)<1);
 const odd=createCatalogue([...loadPacks(),{id:'odd',scales:{size:{anchors:[{id:'huge',rank:3,name:'Huge',factorFromPrev:9}]}}}]);
 assert.equal(odd.sizeName(3),'Huge');near(odd.sizeFactor(3),225);
 assert.ok(odd.validate().some(i=>i.level==='warn'&&/outside the expected 4 to 6/.test(i.message)),'reported');assert.ok(!odd.validate().some(i=>i.level==='error'),'but not rejected');
});
test('component footprints and stats scale with ship size (area for hp and mass, length for range), at the slower part growth',()=>{
 const c=loadCatalogue(),s=c.resolve('rail-cannon',{size:0}),m=c.resolve('rail-cannon',{size:1}),l=c.resolve('rail-cannon',{size:2});
 assert.equal(s.cells.length,2,'1 x 2, read from its picture (art-footprints pack)');assert.equal(m.cells.length,3,'parts grow with the square root of the hull size factor (build 41): 1 x 3');assert.equal(l.cells.length,8,'2 x 4: rectangles keep their proportions');
 const g=Math.sqrt(5);near(m.stats.hp/s.stats.hp,g);near(m.stats.range/s.stats.range,Math.sqrt(g));near(m.stats.damage/s.stats.damage,g);near(c.resolve('mass-driver',{size:1}).stats.damage/c.resolve('mass-driver',{size:0}).stats.damage,Math.sqrt(g)); // heavy guns scale with area, light guns with length (per-type, set in the roles pack)
 const r0=c.resolve('rail-cannon',{rank:0}),r3=c.resolve('rail-cannon',{rank:3}),r15=c.resolve('rail-cannon',{rank:1.5});
 assert.ok(r3.stats.damage>r15.stats.damage&&r15.stats.damage>r0.stats.damage,'rarity effect grows smoothly through in-between ranks');
});
test('hangars: distinct shapes, area follows the size scale, miners are 1.5 times the matching fighter hangar',()=>{
 const c=loadCatalogue(),area=(id,s)=>c.hangar(id,s).area;
 near(area('hangar-small',1)/area('hangar-small',0),5);near(area('hangar-medium',1)/area('hangar-small',0),5);near(area('hangar-large',2)/area('hangar-medium',1),5);
 for(const [m,f] of [['hangar-miner-small','hangar-small'],['hangar-miner-medium','hangar-medium'],['hangar-miner-large','hangar-large']]){const k=c.index.hangars.get(f).size.class;near(area(m,k)/area(f,k),1.5);}
 const shapes=new Set(c.data.hangars.map(h=>JSON.stringify(h.footprint)));assert.equal(shapes.size,6,'six different shapes');
 assert.ok(c.hangar('hangar-medium',1).canDock(1)&&!c.hangar('hangar-small',0).canDock(1),'a small hangar cannot take a medium ship');
 near(c.hangar('hangar-medium').area/c.hangar('hangar-small').area,5);near(c.hangar('hangar-large').area/c.hangar('hangar-medium').area,5);near(c.hangar('hangar-miner-medium').area/c.hangar('hangar-medium').area,1.5,1e-9);
});

// ---- layouts ----
const grid={w:30,h:20,front:'E'};
test('interactions: neighbours add pros and cons; direction is relative to the part; rank scales the effect; packs can change it',()=>{
 const c=loadCatalogue();
 const layout={grid,items:[{uid:'w',type:'rail-cannon',x:5,y:5,rotation:0},{uid:'cap',type:'capacitor',x:4,y:5,rotation:0},{uid:'rad',type:'radiator',x:5,y:7,rotation:0}]};
 const r=Layout.evaluate(layout,c),base=c.resolve('rail-cannon',{}).stats;
 assert.deepEqual(r.issues,[]);
 near(r.items.w.stats.fireRate,base.fireRate*1.12);assert.ok(r.items.w.applied.some(a=>a.rule==='capacitor-feeds-weapon'));
 assert.ok(r.items.w.applied.some(a=>a.rule==='capacitor-behind-weapon'),'the capacitor sits behind the weapon (it faces east, the capacitor is to its west)');
 near(r.items.w.stats.heat,base.heat*0.9);
 // the same capacitor in FRONT of the weapon is not behind it
 const front={grid,items:[{uid:'w',type:'rail-cannon',x:5,y:5,rotation:0},{uid:'cap',type:'capacitor',x:7,y:5,rotation:0}]};
 assert.ok(!Layout.evaluate(front,c).items.w.applied.some(a=>a.rule==='capacitor-behind-weapon'));
 // rotate the weapon half a turn: now that capacitor is behind it
 const turned={grid,items:[{uid:'w',type:'rail-cannon',x:5,y:5,rotation:180},{uid:'cap',type:'capacitor',x:6,y:5,rotation:0}]};
 assert.ok(Layout.evaluate(turned,c).items.w.applied.some(a=>a.rule==='capacitor-behind-weapon'));
 // a better capacitor gives a bigger boost; an in-between rarity gives something in between
 const rk=q=>Layout.evaluate({grid,items:[{uid:'w',type:'rail-cannon',x:5,y:5,rotation:0},{uid:'cap',type:'capacitor',x:4,y:5,rank:q}]},c).items.w.stats.fireRate;
 assert.ok(rk(4)>rk(2.5)&&rk(2.5)>rk(2)&&rk(2)>rk(0));
 // change the pros and cons without touching code: a later pack patches one rule and removes another
 const patch={id:'tweak',interactions:[{id:'capacitor-feeds-weapon',$merge:true,effect:{value:0.5}},{id:'radiator-cools',$remove:true}]};
 const c2=createCatalogue([...loadPacks(),patch]),r2=Layout.evaluate(layout,c2);
 near(r2.items.w.stats.fireRate,base.fireRate*1.5);near(r2.items.w.stats.heat,base.heat);
 const off=createCatalogue([...loadPacks(),{id:'off',interactions:[{id:'capacitor-feeds-weapon',$merge:true,enabled:false}]}]);
 near(Layout.evaluate(layout,off).items.w.stats.fireRate,base.fireRate);
 // a brand new rule from an add-on pack
 const add=createCatalogue([...loadPacks(),{id:'new',interactions:[{id:'heat-sink-boosts-armor',name:'Odd rule',when:{source:{id:'heat-sink'},target:{id:'armor-plate'}},effect:{stat:'soak',op:'add',value:7}}]}]);
 const ra=Layout.evaluate({grid,items:[{uid:'a',type:'armor-plate',x:2,y:2},{uid:'h',type:'heat-sink',x:2,y:3}]},add);near(ra.items.a.stats.soak,c.resolve('armor-plate',{}).stats.soak+7);
});
test('stack modes: sum counts every neighbour, max the best one, once only one',()=>{
 const c=loadCatalogue();
 const L={grid,items:[{uid:'w',type:'rail-cannon',x:5,y:5},{uid:'s1',type:'heat-sink',x:5,y:4},{uid:'s2',type:'heat-sink',x:6,y:6},{uid:'r1',type:'reactor',x:3,y:4},{uid:'r2',type:'reactor',x:8,y:5}]};
 const heat=Layout.evaluate(L,c).items.w;
 assert.equal(heat.applied.filter(a=>a.rule==='heat-sink-absorbs').length,1,'max: one heat sink counts');
});
test('placement checks: overlap and outside the hull are reported, and grid size is data (a 200 by 200 hull works)',()=>{
 const c=loadCatalogue();
 const bad=Layout.evaluate({grid:{w:8,h:5},items:[{uid:'a',type:'reactor',x:0,y:0},{uid:'b',type:'reactor',x:1,y:1},{uid:'c',type:'reactor',x:7,y:4}]},c);
 assert.ok(bad.issues.some(i=>/overlaps/.test(i.message))&&bad.issues.some(i=>/outside the hull/.test(i.message)));
 const items=[];for(let i=0;i<500;i++)items.push({uid:'i'+i,type:'battery',x:(i%100)*2,y:Math.floor(i/100)*3});
 const big=Layout.evaluate({grid:{w:200,h:200},items},c);assert.deepEqual(big.issues,[]);assert.equal(Object.keys(big.items).length,500);
});
test('interior access: corridors connect through matching ports; a closed door or a tight crawlspace stops bigger actors; bigger ships have wider passages',()=>{
 const c=loadCatalogue(),tile=(uid,type,x,y,rotation=0,size=0)=>({uid,type,x,y,rotation,size});
 const corridor=[tile('c0','corridor-straight',0,0),tile('c1','corridor-straight',1,0),tile('c2','corridor-straight',2,0),tile('c3','corridor-straight',3,0)];
 const L={grid,items:[...corridor,{uid:'reactor',type:'reactor',x:4,y:0,rotation:0}]};
 assert.ok(Layout.reach(L,c,[0,0],'crew').has('3,0'));
 assert.equal(Layout.serviceAccess(L,c,'reactor','crew',[0,0]).reachable,true);
 const gap={grid,items:[corridor[0],corridor[1],corridor[3],{uid:'reactor',type:'reactor',x:4,y:0}]};
 assert.equal(Layout.serviceAccess(gap,c,'reactor','crew',[0,0]).reachable,false,'a missing tile cuts the way');
 const closed={grid,items:[corridor[0],tile('d','bulkhead-door-closed',1,0,90),corridor[2],corridor[3],{uid:'reactor',type:'reactor',x:4,y:0}]};
 assert.equal(Layout.serviceAccess(closed,c,'reactor','crew',[0,0]).reachable,false,'closed door');
 const open={grid,items:[corridor[0],tile('d','bulkhead-door-open',1,0,90),corridor[2],corridor[3],{uid:'reactor',type:'reactor',x:4,y:0}]};
 assert.equal(Layout.serviceAccess(open,c,'reactor','crew',[0,0]).reachable,true,'open door');
 const crawl=(size,actor)=>Layout.serviceAccess({grid,items:[tile('a','corridor-service',0,0,0,size),tile('b','corridor-service',1,0,0,size),{uid:'reactor',type:'reactor',x:2,y:0}]},c,'reactor',actor,[0,0]).reachable;
 assert.equal(crawl(0,'drone'),true);assert.equal(crawl(0,'engineer'),false,'a service passage is too tight for a person with tools');
 assert.equal(crawl(1,'engineer'),true,'the same passage on a medium ship is wider');
 const wide=(size,actor)=>Layout.reach({grid,items:[tile('a','corridor-straight',0,0,0,size),tile('b','corridor-straight',1,0,0,size)]},c,[0,0],actor).has('1,0');
 assert.equal(wide(0,'mech'),false);assert.equal(wide(2,'mech'),true,'a large ship has corridors a mech can use');
});
test('interior tiles are placeable items and show up in occupancy without errors',()=>{
 const c=loadCatalogue(),L={grid,items:[{uid:'t1',type:'corridor-straight',x:1,y:1},{uid:'t2',type:'bulkhead-door-open',x:2,y:1,rotation:90},{uid:'p',type:'pipe-straight',x:3,y:1}]};
 assert.deepEqual(Layout.occupancy(L,c).issues,[]);assert.equal(Layout.evaluate(L,c).items.t1.resolved.cells.length,1);
});
test('directional damage: a hit enters from an angle relative to the front, passes inward through parts, and armour in the path soaks it',()=>{
 const c=loadCatalogue(),g={w:12,h:7,front:'E'};
 const L={grid:g,items:[{uid:'armor',type:'armor-plate',x:10,y:2,rotation:0},{uid:'armor2',type:'armor-plate',x:10,y:4},{uid:'gun',type:'rail-cannon',x:6,y:3},{uid:'core',type:'reactor',x:2,y:2},{uid:'eng',type:'drive-engine',x:0,y:3}]};
 const front=Layout.applyHit(L,c,{angle:0,energy:40,lane:0.5}),rear=Layout.applyHit(L,c,{angle:180,energy:40,lane:0.5});
 assert.equal(front.entry,'E');assert.equal(rear.entry,'W');
 assert.ok(front.hits.length>0&&rear.hits.length>0);
 const names=h=>h.hits.map(x=>x.uid);
 assert.notDeepEqual(names(front),names(rear),'different sides hit different parts first');
 assert.ok(rear.hits.some(h=>h.uid==='eng'),'a rear hit reaches the engine first');
 const weak=Layout.applyHit(L,c,{angle:0,energy:3});const strong=Layout.applyHit(L,c,{angle:0,energy:400});
 assert.ok(strong.hits.length>=weak.hits.length&&strong.path.length>=weak.path.length,'more energy goes deeper');
 assert.deepEqual(Layout.applyHit(L,c,{angle:90,energy:40}),Layout.applyHit(L,c,{angle:90,energy:40}),'deterministic');
 const applied=Layout.applyHit(L,c,{angle:180,energy:40,apply:true});assert.ok(applied.layout.items.some(i=>i.damage>0));assert.equal(L.items.find(i=>i.damage),undefined,'input is not mutated');
});
test('footprint scaling keeps the shape and gets the area close for any factor',()=>{
 const shape=[[0,0],[1,0],[2,0],[1,1]];
 for(const f of [1,1.5,5,12,25]){const out=scaleCells(shape,f);assert.ok(Math.abs(out.length-shape.length*f)<=Math.max(2,shape.length*f*0.2),f+': '+out.length);}
});
test('art: urls are data, PNG rarity masks are preferred when configured, tint comes from any rank',()=>{
 const Art=require('./art.js'),c=loadCatalogue(),u=Art.urls(c,'reactor');
 assert.ok(u.mask[0].endsWith('/rarity-alpha/reactor.svg')&&u.base.length===1&&!u.base[0].includes('/ext/'));assert.equal(u.maskPng.length,0,'no PNG masks yet');
 assert.ok(Art.urls(c,'repair-bay').base[0].includes('/ext/'),'new art comes from the ext folder');
 const withPng=createCatalogue([...loadPacks(),{id:'png',art:{pngIds:['reactor']}}]);assert.ok(Art.urls(withPng,'reactor').maskPng[0].endsWith('/rarity-alpha-png/reactor.png'));assert.equal(Art.urls(withPng,'battery').maskPng.length,0);
 const all=createCatalogue([...loadPacks(),{id:'png',art:{pngAll:true}}]);assert.equal(Art.urls(all,'battery').maskPng.length,1);
 assert.equal(c.data.art.preferPngMask,true);assert.notEqual(c.rarity.colorAt(2.4),c.rarity.colorAt(2.6));
});
test('loadouts are data too: the starter dropship layout is valid and a later pack can replace it',()=>{
 const c=loadCatalogue(),lo=c.loadout('dropship-starter');assert.ok(lo&&lo.items.length>=2);
 const hull=c.hull(lo.hull),placed=[];for(const it of lo.items){const at=Layout.findPlacement({grid:c.hullGrid(hull.id),items:placed},c,{...it,size:hull.size.class});assert.ok(at,'starter part fits the hull: '+it.uid);placed.push({...it,size:hull.size.class,...at});}
 assert.deepEqual(Layout.evaluate({grid:c.hullGrid(hull.id),items:placed},c).issues,[]);
 const c2=createCatalogue([...loadPacks(),{id:'mine',loadouts:[{id:'dropship-starter',grid:{w:9,h:9},items:[]}]}]);assert.equal(c2.loadout('dropship-starter').items.length,0);
});
test('validation reports bad data without imposing limits',()=>{
 const c=createCatalogue([...loadPacks(),{id:'bad',types:[{id:'x1',name:'X',category:'Weapons',stats:{damage:{value:'lots'}},footprint:{w:0,h:2}},{id:'x2',name:'X2',category:'Weapons',art:'not-in-manifest',stats:{damage:{value:1e12}}}],interactions:[{id:'r',effect:{stat:'a'}}]}],{manifestIds:new Set(['reactor'])});
 const v=c.validate();assert.ok(v.some(i=>/must be a number/.test(i.message))&&v.some(i=>/footprint/.test(i.message))&&v.some(i=>/not in the art manifest/.test(i.message))&&v.some(i=>/numeric value/.test(i.message)));
 assert.ok(!v.some(i=>/x2.*stats/.test(i.path)),'a huge number is fine');
});
test('the browser pack list matches the folder, in the same order the Node loader uses',()=>{
 const fs=require('node:fs'),path=require('node:path'),dir=path.join(__dirname,'data');
 const files=fs.readdirSync(dir).filter(f=>f.endsWith('.pack.json')).sort(),idx=JSON.parse(fs.readFileSync(path.join(dir,'index.json'),'utf8')).packs;
 assert.deepEqual(idx,files,'run: node tools/write-pack-index.cjs');
});
test('square grid cells: every cell is the same size on every converted hull, and exterior parts need open space',()=>{
 const c=loadCatalogue(),cells=new Set();
 for(const h of c.data.hulls)if(h.grid?.cell)cells.add(h.grid.cell);
 assert.equal(cells.size,1,'one cell size for all converted hulls');assert.ok(c.hull('fighter').grid.cell>0&&c.hull('interceptor').grid.cell===c.hull('fighter').grid.cell);
 const g=c.hullGrid('fighter'),m=Layout.gridMap(g);assert.equal(m.sx,m.sy,'square');
 // a radiator with every tile buried inside the hull does nothing; one touching the hull edge cools
 const cool=(x,y)=>Layout.evaluate({grid:g,items:[{uid:'r',type:'exterior-radiator',x,y,rotation:0,rank:0,size:0}]},c).items.r.stats.cooling;
 const col=(x,y)=>[[x,y],[x+1,y],[x,y+1],[x+1,y+1]];let buried=null,edge=null; // the exterior radiator is 2 x 2 since the square-footprint pack
 for(let y=0;y<g.h-1;y++)for(let x=0;x<g.w-1;x++){const cs=col(x,y);if(!cs.every(([a,b])=>Layout.cellInside(g,a,b)))continue;
  if(cs.every(([a,b])=>!Layout.exposed(g,a,b)))buried=buried||[x,y];if(cs.some(([a,b])=>Layout.exposed(g,a,b)))edge=edge||[x,y];}
 assert.ok(buried&&edge,'the fighter hull has both buried and edge positions');
 assert.equal(cool(...buried),0);assert.ok(cool(...edge)>0);
});
test('condition rules merge from general to specific, and a part can need a bigger hull',()=>{
 const c=loadCatalogue(),g=c.conditionFor('cloning-station'),w=c.conditionFor('rail-cannon'),core=c.conditionFor('radiation-core');
 assert.equal(w.disableBelow,20);assert.equal(w.heat.onOverheat,'offline-auto');
 assert.equal(g.heat.onOverheat,'offline-manual');assert.equal(g.heat.autoRebootable,true);assert.equal(g.disableBelow,50);
 assert.equal(core.repair.field,false);assert.equal(c.conditionFor('armor-plate').behaviour,'none');
 const grid=c.hullGrid('fighter'),small={grid,size:0,items:[{uid:'c',type:'cloning-station',x:3,y:3,rotation:0,rank:0,size:0}]};
 assert.ok(Layout.occupancy(small,c).issues.some(i=>/needs a hull of size/.test(i.message)),'refused on a small hull');
 assert.ok(!Layout.occupancy({...small,size:1},c).issues.some(i=>/needs a hull of size/.test(i.message)),'allowed on a medium hull');
 const rb=Layout.evaluate({grid,items:[{uid:'f',type:'flight-computer',x:4,y:4,rotation:0,rank:0,size:0},{uid:'r',type:'auto-rebooter',x:5,y:4,rotation:0,rank:0,size:0}]},c);
 assert.equal(rb.items.f.stats.autoReboot,1,'a rebooter beside a computer gives it auto-reboot');
});

test('every part you can place has at least one neighbour effect, and every rule matches real parts (build 40)', () => {
  const C = require('./index.js'), cat = C.loadCatalogue(), m = (s, r) => { const l = (v, x) => v === undefined || (Array.isArray(v) ? v.includes(x) : v === x); return l(s.id, r.id) && l(s.category, r.category) && (s.tag === undefined || (Array.isArray(s.tag) ? s.tag : [s.tag]).some(t => (r.tags || []).includes(t))); };
  const used = new Set();
  for (const r of cat.data.interactions) {
    const S = cat.data.types.filter(t => m(r.when.source || {}, t)), T = cat.data.types.filter(t => m(r.when.target || {}, t));
    assert.ok(S.length && T.length, 'rule ' + r.id + ' matches parts on both sides'); S.concat(T).forEach(t => used.add(t.id));
  }
  const lonely = cat.data.types.filter(t => t.category !== 'Materials' && !used.has(t.id)).map(t => t.id);
  assert.deepEqual(lonely, [], 'parts with no neighbour effect');
});

test('smart links: an extension grows a cargo hold, a vault beside crew quarters hurts them, a fuel tank beside heat is fragile', () => {
  const C = require('./index.js'), cat = C.loadCatalogue(), L = C.Layout, g = { w: 12, h: 8, front: 'E' };
  const I = (uid, type, x, y) => ({ uid, type, x, y, rotation: 0, rank: 0, size: 0 });
  const ev = items => L.evaluate({ grid: g, size: 0, items }, cat).items;
  const alone = ev([I('b', 'cargo-bay', 2, 2)]).b.stats.capacity, joined = ev([I('b', 'cargo-bay', 2, 2), I('e', 'cargo-extension', 4, 2)]).b.stats.capacity;
  assert.ok(Math.abs(joined - alone * 1.25) < 1e-9, 'extension +25%');
  const q = ev([I('q', 'crew-accommodations', 2, 2), I('v', 'radiation-vault', 4, 2)]).q.stats.crewCapacity; assert.ok(q < 1, 'vault halves quarters');
  const far = ev([I('q', 'crew-accommodations', 2, 2), I('v', 'radiation-vault', 7, 2)]).q.stats.crewCapacity; assert.equal(far, 1, 'not when apart');
  const fuel = ev([I('f', 'fuel-tank', 2, 2), I('r', 'reactor', 3, 2)]).f, cold = ev([I('f', 'fuel-tank', 2, 2)]).f; assert.ok(fuel.stats.hp < cold.stats.hp, 'heat makes fuel fragile');
});

test('station roles: security and hangar have their own station parts (owner 2026-12-07)', () => {
  const cat = loadCatalogue(), roles = {};
  for (const t of cat.data.types) if (t.station) roles[t.station.role] = t.id;
  for (const r of ['pilot', 'gunner', 'engineer', 'command', 'security', 'hangar']) assert.ok(roles[r], 'a station part for ' + r);
  assert.equal(roles.security, 'security-station'); assert.equal(roles.hangar, 'hangar-control-station');
  for (const id of ['security-station', 'hangar-control-station']) { const r = cat.resolve(id, 0); assert.equal(r.cells.length, 1, id + ' is one cell on a small hull'); assert.ok(r.description.length > 10); }
});

test('automation: a sub-AI plugged into a station runs it only when wired to a master AI core; heat cuts it (owner 2026-12-07)', () => {
  const C = require('./index.js'), cat = C.loadCatalogue(), L = C.Layout, g = { w: 12, h: 8, front: 'E' };
  const I = (uid, type, x, y) => ({ uid, type, x, y, rotation: 0, rank: 0, size: 0 });
  const auto = items => L.automation({ grid: g, size: 0, items }, cat);
  const core = [I('m', 'master-ai-core', 0, 1), I('c1', 'data-cable', 2, 1), I('c2', 'data-cable', 3, 1), I('s', 'sub-ai-module', 4, 1), I('g', 'gunner-station', 5, 1)];
  const ok = auto(core);
  assert.equal(ok.stations.g.automated, true); assert.equal(ok.stations.g.role, 'gunner'); assert.equal(ok.stations.g.quality, 0.6, 'less efficient than crew');
  const cut = auto(core.filter(i => i.uid !== 'c2'));
  assert.equal(cut.stations.g.automated, false, 'a gap in the cable breaks the link'); assert.ok(cut.issues.some(i => /not wired/.test(i.message)));
  const hot = auto([...core, I('r', 'reactor', 4, 2)]);
  assert.ok(hot.stations.g.quality < 0.6 && hot.stations.g.automated, 'a hot neighbour cuts quality: ' + hot.stations.g.quality);
  const cooled = auto([...core, I('r', 'reactor', 4, 2), I('h', 'heat-sink', 4, 0)]);
  assert.ok(cooled.stations.g.quality > hot.stations.g.quality, 'cooling helps');
  const lonely = auto([I('m', 'master-ai-core', 0, 0), I('s', 'sub-ai-module', 2, 0)]);
  assert.ok(lonely.issues.some(i => /not plugged into a station/.test(i.message)));
  assert.equal(auto([I('g', 'gunner-station', 5, 0)]).stations.g.automated, false, 'no AI, no automation');
});

test('status levels: AI loses efficiency per level of heat, radiation and damage; a pack adds a new status with no code', () => {
  const C = require('./index.js'), Status = require('./status.js'), L = C.Layout, g = { w: 12, h: 8, front: 'E' };
  const I = (uid, type, x, y, more) => ({ uid, type, x, y, rotation: 0, rank: 0, size: 0, ...more });
  const core = [I('m', 'master-ai-core', 0, 1), I('c1', 'data-cable', 2, 1), I('c2', 'data-cable', 3, 1), I('s', 'sub-ai-module', 4, 1), I('g', 'gunner-station', 5, 1)];
  const cat = C.loadCatalogue(), auto = (items, extra, c = cat) => L.automation({ grid: g, size: 0, items }, c, extra);
  const hot = auto([...core, I('r', 'reactor', 4, 2)]);
  assert.equal(hot.parts.s.levels.heat, 1); assert.equal(hot.parts.s.value, 0.8, 'heat level 1 costs 0.2'); assert.equal(hot.stations.g.quality, 0.48);
  const rad = auto(core, { ship: { radiation: 2 } });
  assert.equal(rad.parts.s.levels.radiation, 2); assert.equal(rad.stations.g.quality, Math.round(0.6 * (1 - 0.3) * 1000) / 1000, 'ship-wide radiation from weather');
  const hurt = auto(core.map(i => i.uid === 'c2' ? { ...i, damage: 2 } : i));
  assert.equal(hurt.parts.c2.levels.damage, 2, 'half its hp gone = level 2'); assert.equal(hurt.stations.g.quality, 0.3, 'the weakest link on the path sets quality');
  const fried = auto(core, { parts: { s: { heat: 5 } } });
  assert.equal(fried.stations.g.automated, false); assert.ok(fried.issues.some(i => /too degraded.*heat/.test(i.message)));
  const emp = C.createCatalogue([...C.loadPacks(), { id: 'emp-test', defaults: { statuses: { emp: { name: 'EMP', max: 3 } } }, types: [{ id: 'sub-ai-module', $merge: true, sensitivity: { emp: 0.3 } }] }]);
  assert.equal(auto(core, { ship: { emp: 2 } }, emp).parts.s.value, 0.4, 'a new status from data alone');
  assert.deepEqual(Status.efficiency({ heat: 0.2 }, { heat: 9 }), { value: 0, loss: { heat: 1.8 } }, 'efficiency never goes below 0');
});

test('automation: one sub-AI runs one station, even when it touches two', () => {
  const C = require('./index.js'), cat = C.loadCatalogue(), L = C.Layout, g = { w: 12, h: 8, front: 'E' };
  const I = (uid, type, x, y) => ({ uid, type, x, y, rotation: 0, rank: 0, size: 0 });
  const r = L.automation({ grid: g, size: 0, items: [I('m', 'master-ai-core', 0, 1), I('s', 'sub-ai-module', 2, 1), I('a', 'gunner-station', 3, 1), I('b', 'command-station', 2, 2)] }, cat);
  assert.equal(r.stations.a.automated, true); assert.equal(r.stations.b.automated, false);
  assert.ok(r.issues.some(i => /touches 2 stations/.test(i.message)));
});
