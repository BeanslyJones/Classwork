/* AMANN ASSAULT — shared geometry renderer. STRICT three drawing passes (z=0,1,2).
   This file knows nothing about simulation or transport. Canvas-only vector geometry,
   with at most one path fill / stroke per solid module. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./fleet-blocks.js'):root.AAFleetBlocks);if(typeof module==='object'&&module.exports)module.exports=api;else root.AAFleetVector=api;})(typeof self!=='undefined'?self:this,function(F){
'use strict';
const {BLOCKS,MAX_STACK_LEVELS}=F;
function blockPath(ctx,b){const [w,h]=b.size;
 ctx.beginPath();switch(b.draw){
 case 'wedge':ctx.moveTo(-w/2,-h/2);ctx.lineTo(w/2,0);ctx.lineTo(-w/2,h/2);ctx.closePath();break;
 case 'wing':ctx.moveTo(-w/2,-h/2);ctx.lineTo(w/2,-h*.43);ctx.lineTo(w*.34,h/2);ctx.lineTo(-w/2,h*.24);ctx.closePath();break;
 case 'engine':ctx.moveTo(-w/2,-h*.42);ctx.lineTo(w*.25,-h/2);ctx.lineTo(w/2,-h*.27);ctx.lineTo(w/2,h*.27);ctx.lineTo(w*.25,h/2);ctx.lineTo(-w/2,h*.42);ctx.closePath();break;
 case 'turret':ctx.arc(0,0,Math.min(w,h)*.43,0,Math.PI*2);break;
 case 'circle':ctx.arc(0,0,Math.min(w,h)*.48,0,Math.PI*2);break;
 case 'clamp':ctx.moveTo(-w/2,-h/2);ctx.lineTo(w/2,-h*.35);ctx.lineTo(w*.27,-h*.12);ctx.lineTo(w*.27,h*.12);ctx.lineTo(w/2,h*.35);ctx.lineTo(-w/2,h/2);ctx.closePath();break;
 case 'hangar':ctx.roundRect(-w/2,-h/2,w,h,4);break;
 default:ctx.rect(-w/2,-h/2,w,h);
 }}
function paintPart(ctx,n,b,now){ctx.save();ctx.translate(n.x,n.y);blockPath(ctx,b);ctx.fillStyle=b.color;ctx.strokeStyle='#263c50';ctx.lineWidth=1.6;ctx.fill();ctx.stroke();
 if(b.category==='engine'){ctx.fillStyle='#5de9ff';ctx.globalAlpha=.55+.2*Math.sin(now*.009);ctx.fillRect(-b.size[0]*.48,-b.size[1]*.27,6,b.size[1]*.54);ctx.globalAlpha=1;}
 if(n.type==='hangar'){ctx.strokeStyle='#a6dfed';ctx.lineWidth=1.2;ctx.strokeRect(-19,-17,38,34);ctx.strokeRect(-12,-12,24,24);}
 if(b.category==='weapon'){ctx.strokeStyle='#fff4be';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(b.size[0]*.7,0);ctx.stroke();}
 ctx.restore();}
function drawShip(ctx,ship,x,y,angle=0,pixelsPerUnit=1,now=0,options={}){
 const valid=F.validate(ship);if(!valid.ok)throw Error('Refusing invalid assembly: '+valid.issues.join('; '));
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(pixelsPerUnit,pixelsPerUnit);
 // Exactly THREE possible ship geometry passes. No recursion / depth-based compositing.
 for(let z=0;z<MAX_STACK_LEVELS;z++)for(const n of ship.nodes){if(n.z!==z)continue;paintPart(ctx,n,BLOCKS[n.type],now);}
 if(options.sockets){for(const n of ship.nodes){const b=BLOCKS[n.type];for(const s of b.ports){const occupied=ship.nodes.some(child=>child.parent===n.id&&child.port===s.id);if(occupied)continue;ctx.beginPath();ctx.arc(n.x+s.x,n.y+s.y,3.5,0,Math.PI*2);ctx.strokeStyle='#fcde87';ctx.lineWidth=1.5;ctx.stroke();}}}
 ctx.restore();return {passes:MAX_STACK_LEVELS,parts:ship.nodes.length};
}
function drawMini(ctx,ship,x,y,scale=.38,now=0){return drawShip(ctx,ship,x,y,0,scale,now);}
return {drawShip,drawMini,blockPath};
});
