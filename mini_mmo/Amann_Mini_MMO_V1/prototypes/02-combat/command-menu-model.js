(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AmannMenuModel=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const tabs=Object.freeze(['Home','Hangar','Market','Manifest','Contracts','Fleet','Descent']);
function project(snap,seat,tickRate){
 const valid=Number.isInteger(seat)&&seat>=0, mining=snap?.mining, ships=valid?(snap?.deployment?.ships||[]).filter(s=>s.owner===seat):[];
 const account=valid?mining?.orbit?.find(a=>a.seat===seat):null, actor=valid?'pilot:'+seat:null;
 return {seat,valid,ready:!!snap?.deployment, mining:!!mining, tick:snap?.tick??null, windowOpen:tickRate>0&&Number.isFinite(snap?.tick)?(snap.tick/tickRate)%2400<1200:undefined,
  ships:ships.map(s=>({id:s.id,role:s.role,state:s.state,parentId:s.parentId,sortie:s.sortie})),
  account:account?{storage:account.storage,capacity:account.capacity,credits:account.credits,holds:(account.holds||[]).map(h=>({unit:h.unit,status:h.status,quantity:h.quantity,capacity:h.capacity}))}:null,
  parts:valid?(mining?.components||[]).filter(p=>p.owner===actor||p.state==='market').map(p=>({serial:p.serial,state:p.state,mine:p.owner===actor,container:p.container})):[],
  eligible:valid&&ships.some(s=>s.state==='extracted'),
  extracted:ships.filter(s=>s.state==='extracted').map(s=>s.id)};
}
function redeployReason(v,id){
 if(!v?.valid||!v.mining)return 'Waiting for confirmed economy and pilot state.';
 const carrier=v.ships.find(s=>s.id===id&&s.role==='dropship');
 if(!carrier||carrier.state!=='extracted')return 'Carrier is not in orbit.';
 if(carrier.sortie&&carrier.sortie.phase!=='orbit')return 'Carrier has not completed arrival.';
 if(v.windowOpen===false)return 'Orbital window is closed.';
 const family=v.ships.filter(s=>(s.id===id||s.parentId===id)&&s.state==='extracted');
 if(!v.account||family.some(s=>!v.account.holds.some(h=>h.unit===s.id&&h.status==='ORBIT')))return 'Waiting for orbital cargo settlement.';
 if(v.parts.some(p=>p.mine&&p.state==='market'))return 'Cancel or complete outstanding component listings in Market.';
 return null;
}
// UI permission checks are convenience only; authoritative checks remain on the existing server/bus.
function allowed(v,c){if(!v?.eligible||!v.mining||!c)return false;
 if(['crewTake','crewLeave','crewPolicy','crewGrant'].includes(c.type))return v.ships.some(s=>s.id===c.unit); // crew claims work in battle too; the server judges the rest (policy, skill, team)
 if(!v.extracted.includes(c.unit))return false;
 if(c.type==='redeploy')return redeployReason(v,c.unit)===null;
 if(['orbitUnload','orbitSell'].includes(c.type))return true;
 if(['placeTile','removeTile'].includes(c.type))return true; // corridors, doors and lockers: free, owner only, docked (judged on the server)
 if(c.type==='orbitSellStation')return v.ships.some(s=>s.id===c.unit&&s.role==='dropship');
 const p=v.parts.find(p=>p.serial===c.serial);if(!p)return false;
 return (c.type==='unlistPart'&&p.mine&&p.state==='market')||(c.type==='listPart'&&p.mine&&p.state==='orbit')||(c.type==='buyPart'&&!p.mine&&p.state==='market')||(c.type==='installPart'&&p.mine&&['storage','orbit'].includes(p.state))||(c.type==='uninstallPart'&&p.mine&&p.state==='installed');
}
return {tabs,project,allowed,redeployReason};
});
