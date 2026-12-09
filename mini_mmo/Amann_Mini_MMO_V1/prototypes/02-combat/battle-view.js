/* R15 purely visual adapter for EXISTING server-owned 02-combat fleet combat.
 * No local hits or authority; sends only validated direction/ability requests.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AABattleView=api;})(typeof self!=='undefined'?self:this,function(){
 'use strict';
 function position(w,h,u){const scale=Math.min(w,h)/1050;return {x:w/2+u.x*scale,y:h/2+u.y*scale};}
 function pick(w,h,battle,x,y){let best=null,d=24;for(const u of battle?.units||[]){if(u.team!==0||u.state!=='alive')continue;const p=position(w,h,u),v=Math.hypot(x-p.x,y-p.y);if(v<d){best=u.id;d=v;}}return best;}
 function orderAngle(w,h,ship,x,y){const p=position(w,h,ship);return Math.atan2(y-p.y,x-p.x);}
 function draw(ctx,w,h,battle,selected){if(!battle)return;
  ctx.save();ctx.strokeStyle='rgba(190,223,235,.3)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(w/2,h/2,Math.min(w,h)*.48,Math.min(w,h)*.48,0,0,Math.PI*2);ctx.stroke();
  for(const p of battle.projectiles||[]){const pos=position(w,h,p);ctx.beginPath();ctx.arc(pos.x,pos.y,2.7,0,Math.PI*2);ctx.fillStyle=p.team===0?'#7de7ef':'#ffd18a';ctx.fill();}
  for(const u of battle.units||[]){const p=position(w,h,u),friendly=u.team===0,alive=u.state==='alive';ctx.save();ctx.translate(p.x,p.y);ctx.rotate(u.heading);
   ctx.globalAlpha=alive?1:.35;ctx.fillStyle=friendly?'#7be1ff':'#f98b72';ctx.strokeStyle='#061322';ctx.lineWidth=2;
   ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(-11,-8);ctx.lineTo(-5,0);ctx.lineTo(-11,8);ctx.closePath();ctx.fill();ctx.stroke();
   ctx.restore();if(u.id===selected&&alive){ctx.strokeStyle='#ffde8b';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,18,0,Math.PI*2);ctx.stroke();}
   ctx.fillStyle='#e1eaf2';ctx.textAlign='center';ctx.font='10px ui-monospace,Consolas,monospace';ctx.fillText(`${u.cls} ${Math.round(u.energy)}`,p.x,p.y-19);
  }
  ctx.fillStyle='#d8f4f8';ctx.font='12px ui-monospace,Consolas,monospace';ctx.textAlign='center';ctx.fillText('TAP YOUR SHIP · TAP DESTINATION TO TURN · DODGE / REFOCUS',w/2,h-16);
  ctx.restore();
 }
 return {draw,pick,orderAngle,position};
});
