/* Amann Assault block system: data-only parts and bounded ship graph.
   Shared by browser and Node; independent of renderer, physics and NATS.
   Three PHYSICAL stack levels (0..2), max two attachment edges from root.
   Each part has explicit sockets, supported child mass, and costs. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AAFleetBlocks=api;})(typeof self!=='undefined'?self:this,function(){
 'use strict';
 const MAX_STACK_LEVELS=3, MAX_ATTACHMENT_DEPTH=2, MAX_CRAFT_PER_DROPSHIP=4;
 const s=(id,x,y,types,capacity)=>({id,x,y,types:types.split('|'),capacity});
 const BLOCKS=Object.freeze({
  core:{name:'Keel core',category:'hull',mass:12,hp:110,draw:'rect',size:[48,28],color:'#7895ae',ports:[s('nose',24,0,'frame|armor',35),s('aft',-24,0,'frame|engine',48),s('left',0,-14,'frame|weapon|utility|armor',36),s('right',0,14,'frame|weapon|utility|armor',36),s('top',0,0,'power|command|utility|hangar',80)]},
  beam:{name:'Structural beam',category:'hull',mass:5,hp:55,draw:'rect',size:[40,11],color:'#9baeba',ports:[s('fore',20,0,'frame|armor|weapon',28),s('aft',-20,0,'frame|engine|armor',28),s('edge',0,0,'utility|power|weapon|hangar',25)]},
  plate:{name:'Armor plate',category:'armor',mass:6,hp:80,draw:'rect',size:[38,16],color:'#6b8496',ports:[s('mount',0,0,'utility|weapon|armor',9)]},
  wedge:{name:'Nose wedge',category:'hull',mass:4,hp:35,draw:'wedge',size:[36,27],color:'#a6c5d6',ports:[s('tip',18,0,'weapon|utility',8)]},
  wing:{name:'Wing slab',category:'hull',mass:7,hp:42,draw:'wing',size:[39,23],color:'#6b99b7',ports:[s('outer',8,0,'weapon|armor|utility|engine',16)]},
  strut:{name:'Offset strut',category:'hull',mass:3,hp:28,draw:'rect',size:[13,35],color:'#708b9d',ports:[s('end',0,16,'weapon|utility|engine',12)]},
  engine:{name:'Drive engine',category:'engine',mass:8,hp:45,draw:'engine',size:[29,22],color:'#6687a2',ports:[s('end',-12,0,'utility|armor',6)]},
  thruster:{name:'Vector thruster',category:'engine',mass:3,hp:18,draw:'engine',size:[15,13],color:'#6396ae',ports:[]},
  battery:{name:'Power cell',category:'power',mass:6,hp:35,draw:'rect',size:[23,19],color:'#d0a960',ports:[s('aux',7,0,'utility',8)]},
  cockpit:{name:'Pilot cockpit',category:'command',mass:5,hp:22,draw:'wedge',size:[29,22],color:'#63c8df',ports:[]},
  turret:{name:'Turret mount',category:'weapon',mass:5,hp:28,draw:'turret',size:[22,17],color:'#cd8e63',ports:[]},
  cutter:{name:'Crystal cutter',category:'weapon',mass:4,hp:24,draw:'turret',size:[22,14],color:'#f0bb6e',ports:[]},
  clamp:{name:'Heavy grab clamp',category:'utility',mass:10,hp:60,draw:'clamp',size:[32,29],color:'#c4a07e',ports:[]},
  scoop:{name:'Fragment scoop',category:'utility',mass:5,hp:30,draw:'clamp',size:[25,18],color:'#94c6b0',ports:[]},
  drone:{name:'Mining drone bay',category:'utility',mass:7,hp:34,draw:'rect',size:[25,22],color:'#d6bb85',ports:[]},
  scanner:{name:'Mineral scanner',category:'utility',mass:3,hp:18,draw:'circle',size:[18,18],color:'#9bdde1',ports:[]},
  shield:{name:'Field projector',category:'utility',mass:7,hp:36,draw:'circle',size:[24,24],color:'#79a7ed',ports:[]},
  cargo:{name:'Cargo pod',category:'utility',mass:13,hp:54,draw:'rect',size:[37,32],color:'#849ba9',ports:[s('latch',0,0,'utility|armor',9)]},
  hangar:{name:'Four-craft hangar',category:'hangar',mass:24,hp:120,draw:'hangar',size:[64,53],color:'#7ca0ac',ports:[s('door',30,0,'utility|armor',10),s('service',-8,0,'power|command|utility',30)]},
  dock:{name:'Docking collar',category:'hangar',mass:9,hp:48,draw:'rect',size:[29,29],color:'#93afc0',ports:[]}
 });
 // Absolute positions are intentional: deterministic and cheap to render. Parent is node ID.
 const PRESETS=Object.freeze({
  fighter:{name:'THE JACK · fighter',role:'escort',hullClass:'small',scale:1,nodes:[['core','core',null,null,0,0,0],['nose','wedge','core','nose',40,0,0],['drive','engine','core','aft',-40,0,0],['left','wing','core','left',-5,-30,0],['right','wing','core','right',-5,30,0],['gun','turret','left','outer',13,-30,1]]},
  cutter:{name:'Needle · orbit cutter',role:'cut and scoop',hullClass:'small',scale:1,nodes:[['core','core',null,null,0,0,0],['nose','wedge','core','nose',40,0,0],['drive','engine','core','aft',-39,0,0],['l','wing','core','left',-9,-27,0],['r','wing','core','right',-9,27,0],['tool','cutter','l','outer',12,-27,1],['scoop','scoop','r','outer',13,27,1],['sensor','scanner','core','top',3,0,1],['dronebay','drone','nose','tip',58,0,1]]},
  hauler:{name:'Harpoon · grab hauler',role:'grab and carry',hullClass:'medium',scale:1.8,nodes:[['core','core',null,null,0,0,0],['nose','wedge','core','nose',37,0,0],['drive','engine','core','aft',-42,0,0],['cargo','cargo','core','top',3,0,1],['grab','clamp','core','left',17,-33,0],['grab2','clamp','core','right',17,33,0],['sensor','scanner','cargo','latch',11,1,2]]},
  dropship:{name:'GRAYZER · 4-craft dropship',role:'orbit / land / extract',hullClass:'capital',scale:3.4,hangarSlots:4,nodes:[['core','core',null,null,0,0,0],['bay','hangar','core','top',0,0,1],['nose','wedge','core','nose',49,0,0],['drive','engine','core','aft',-46,0,0],['left','wing','core','left',-16,-46,0],['right','wing','core','right',-16,46,0],['auxL','engine','left','outer',-20,-48,1],['auxR','engine','right','outer',-20,48,1],['power','battery','bay','service',12,4,2]]},
  carrier:{name:'Bulwark · fleet tender',role:'larger capital / repair',hullClass:'capital',scale:4.3,hangarSlots:4,nodes:[['core','core',null,null,0,0,0],['bay','hangar','core','top',-3,0,1],['nose','wedge','core','nose',47,0,0],['drive','engine','core','aft',-43,0,0],['left','wing','core','left',-16,-44,0],['right','wing','core','right',-16,44,0],['turretL','turret','left','outer',12,-47,1],['turretR','turret','right','outer',12,47,1],['shield','shield','bay','door',16,0,2]]}
 });
 function makeAssembly(preset='dropship') {const p=typeof preset==='string'?PRESETS[preset]:preset;if(!p)throw Error('Unknown ship preset');return {name:p.name,scale:p.scale,hangarSlots:p.hangarSlots||0,nodes:p.nodes.map(([id,type,parent,port,x,y,z])=>({id,type,parent,port,x,y,z}))};}
 function validate(ship){const issues=[],seen=new Map(),depth=new Map(),usedSockets=new Set();let mass=0;for(const n of ship.nodes){const b=BLOCKS[n.type];if(!b){issues.push(`${n.id}: unknown block ${n.type}`);continue}if(seen.has(n.id)){issues.push(`Duplicate node ${n.id}`);continue}if(!Number.isInteger(n.z)||n.z<0||n.z>=MAX_STACK_LEVELS)issues.push(`${n.id}: render stack ${n.z} exceeds 0..${MAX_STACK_LEVELS-1}`);seen.set(n.id,n);mass+=b.mass;
   if(n.parent==null){depth.set(n.id,0);if(n.type!=='core')issues.push('Root must be a keel core');continue;}
   const parent=seen.get(n.parent);if(!parent){issues.push(`${n.id}: parent missing or out of order`);continue}const d=(depth.get(n.parent)||0)+1;depth.set(n.id,d);if(d>MAX_ATTACHMENT_DEPTH)issues.push(`${n.id}: attachment chain exceeds ${MAX_ATTACHMENT_DEPTH}`);
   const pb=BLOCKS[parent.type],socket=pb?.ports.find(p=>p.id===n.port);if(!socket)issues.push(`${n.id}: socket ${n.port} missing`);
   else {const key=n.parent+'/'+n.port;if(usedSockets.has(key))issues.push(`${n.id}: socket ${key} already occupied`);usedSockets.add(key);
     if(!socket.types.includes(b.category)&&!(b.category==='hull'&&socket.types.includes('frame')))issues.push(`${n.id}: ${b.category} incompatible with socket ${n.port}`);
     if(socket.capacity<b.mass)issues.push(`${n.id}: ${b.mass}t exceeds socket ${n.port} limit ${socket.capacity}t`);}
 }
 // Compute complete subtree load, not just direct child; account for attachment mass.
 const branch=new Map([...seen.keys()].map(k=>[k,0]));for(const n of [...ship.nodes].reverse()){const b=BLOCKS[n.type];if(!b)continue;const total=b.mass+(branch.get(n.id)||0);if(n.parent)branch.set(n.parent,(branch.get(n.parent)||0)+total);}
 for(const n of ship.nodes){if(!n.parent||!seen.has(n.parent)||!BLOCKS[n.type])continue;const socket=BLOCKS[seen.get(n.parent).type]?.ports.find(p=>p.id===n.port);if(socket&&(BLOCKS[n.type].mass+(branch.get(n.id)||0))>socket.capacity)issues.push(`${n.id}: branch load exceeds ${socket.capacity}t socket rating`);}
 if(ship.nodes.filter(n=>n.parent==null).length!==1)issues.push('Exactly one root is required');
 if((ship.hangarSlots||0)>MAX_CRAFT_PER_DROPSHIP)issues.push('Four craft maximum per capital hangar');
 return {ok:issues.length===0,issues,mass,parts:ship.nodes.length,maxStack:Math.max(...ship.nodes.map(n=>n.z),0),maxDepth:Math.max(...depth.values(),0),hangarSlots:ship.hangarSlots||0};}
 function attach(ship,blockId,parentId,portId,{x,y,z=1}={}) {if(!BLOCKS[blockId])throw Error(`Unknown block ${blockId}`);const parent=ship.nodes.find(n=>n.id===parentId);if(!parent)throw Error(`Unknown parent ${parentId}`);const socket=BLOCKS[parent.type].ports.find(p=>p.id===portId);if(!socket)throw Error(`Unknown socket ${portId}`);const id=blockId+'-'+(ship.nodes.length+1),n={id,type:blockId,parent:parentId,port:portId,x:Number.isFinite(x)?x:parent.x+socket.x,y:Number.isFinite(y)?y:parent.y+socket.y,z};ship.nodes.push(n);const result=validate(ship);if(!result.ok){ship.nodes.pop();throw Error(result.issues.join('; '));}return n;}
 function detach(ship,nodeId){if(nodeId==='core')throw Error('Keel core cannot be detached');if(!ship.nodes.some(n=>n.id===nodeId))throw Error('Unknown part');const gone=new Set([nodeId]);let changed=true;while(changed){changed=false;for(const n of ship.nodes)if(n.parent&&gone.has(n.parent)&&!gone.has(n.id)){gone.add(n.id);changed=true;}}const parts=ship.nodes.filter(n=>gone.has(n.id));ship.nodes=ship.nodes.filter(n=>!gone.has(n.id));return parts;}
 function compatible(parentType,portId,blockType){const p=BLOCKS[parentType],b=BLOCKS[blockType];const sock=p?.ports.find(s=>s.id===portId);return !!(sock&&b&&sock.capacity>=b.mass&&(sock.types.includes(b.category)||(b.category==='hull'&&sock.types.includes('frame'))));}
 return {BLOCKS,PRESETS,makeAssembly,validate,attach,detach,compatible,MAX_STACK_LEVELS,MAX_ATTACHMENT_DEPTH,MAX_CRAFT_PER_DROPSHIP};
});
