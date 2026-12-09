(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AmannDeploymentHud=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
// Presentation only. State and permission checks remain authoritative on the server.
function model(snap,seat,selected){
 const ships=(snap?.deployment?.ships||[]).filter(s=>s.owner===seat),ship=ships.find(s=>s.id===selected&&s.state==='alive');
 const account=snap?.mining?.orbit?.find(a=>a.seat===seat),holds=account?.holds||[];
 const cargo=holds.find(h=>h.unit===ship?.id),miner=snap?.mining?.ships?.find(h=>h.unit===ship?.id);
 const children=ship?.role==='dropship'?ships.filter(s=>s.parentId===ship.id):[];
 return {ships,ship,cargo,miner,children,aboard:children.filter(s=>s.state==='aboard').length,holdTotal:children.reduce((n,s)=>n+(holds.find(h=>h.unit===s.id)?.quantity||0),cargo?.quantity||0)};
}
function mount(io){
 const e=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const style=e('style');style.textContent=`#am-deploy-hud{position:fixed;z-index:19;bottom:max(8px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);max-width:calc(100vw - 28px);width:max-content;display:grid;gap:4px;background:transparent;pointer-events:none;font:12px/1.25 system-ui;color:#e7f5fa;text-shadow:0 1px 2px #000}#am-deploy-hud[hidden],#am-deploy-hud [hidden]{display:none!important}#am-deploy-hud .am-hud-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#0c1e29e6;border:1px solid #4e7e8a;border-radius:7px;padding:6px 9px;box-shadow:0 2px 10px #0005}#am-deploy-hud strong{color:#f0c28c;white-space:nowrap}#am-deploy-hud button{pointer-events:auto;font:600 11px system-ui;padding:5px 8px;margin:0;min-height:27px;background:#1a3441;color:#e7f5fa;border:1px solid #4b7988;border-radius:4px;white-space:nowrap}#am-deploy-hud button:disabled{opacity:.45;cursor:default}#am-deploy-hud button[data-selected=true]{border-color:#e3b784;color:#ffd6a3}#am-deploy-hud .am-hud-bay-open{border-color:#71c8a5;color:#99efd0}#am-deploy-hud .am-hud-metrics{display:flex;gap:9px;flex-wrap:wrap}#am-deploy-hud .am-hud-roster{justify-content:center;padding:4px 7px}#am-deploy-hud .am-hud-roster button{font-size:10px;min-height:23px;padding:3px 6px}#am-deploy-hud .am-hud-actions{display:flex;gap:5px;flex-wrap:wrap}#am-deploy-hud .am-hud-dim{color:#abc5d2}@media(max-width:650px){#am-deploy-hud{font-size:11px;max-width:calc(100vw - 12px)}#am-deploy-hud .am-hud-row{gap:5px;padding:4px}#am-deploy-hud .am-hud-actions button{padding:4px 5px}}`;
 document.head.append(style);
 const hud=e('section');hud.id='am-deploy-hud';hud.hidden=true;hud.setAttribute('aria-label','Selected ship status');
 // Prevent a UI action from steering/firing the selected craft.
 for(const event of ['pointerdown','pointerup','pointermove','click','contextmenu','wheel','keydown','keyup'])hud.addEventListener(event,ev=>ev.stopPropagation());
 const status=e('div'),roster=e('div');status.className='am-hud-row';roster.className='am-hud-row am-hud-roster';hud.append(status,roster);document.body.append(hud);
 let latest,key='',disconnected=false,metrics;
 const btn=(label,fn,disabled=false)=>{const b=e('button',label);b.type='button';b.disabled=disabled;b.onclick=fn;return b;};
 function paint(){const seat=io.getSeat(),selected=io.getSelection(),m=model(latest,seat,selected),s=m.ship,live=!disconnected&&io.connected();
  hud.hidden=!live||seat<0||!m.ships.some(x=>x.state==='alive');if(hud.hidden)return;
  const phase=s?.sortie?.phase,open=!!s?.sortie?.bayOpen,windowOpen=(latest.tick/io.tickRate())%2400<1200;
  const next=JSON.stringify([selected,seat,m.ships.map(x=>[x.id,x.state,x.sortie?.bayOpen,x.sortie?.phase]),m.miner?.enabled,windowOpen]);
  if(next!==key){key=next;roster.replaceChildren(...m.ships.map(x=>{const b=btn(`${x.role==='dropship'?'Carrier':'Rook'} #${x.id} · ${x.state}`,()=>{io.select(x.id);paint();},x.state!=='alive');b.dataset.selected=String(selected===x.id);return b;}));
   status.hidden=!s;status.replaceChildren();if(s){
    status.append(e('strong',`${s.role==='dropship'?'DROPSHIP':'ROOK'} #${s.id}`));metrics=e('div');metrics.className='am-hud-metrics';status.append(metrics);
    const a=e('div');a.className='am-hud-actions';
    const send=type=>()=>io.send({type,unit:s.id});
    if(s.role==='dropship'&&latest.mining){
     const bay=btn(open?'Close bay':'Open bay',send(open?'bayClose':'bayOpen'),phase!=='surface');if(open)bay.className='am-hud-bay-open';a.append(bay);
     a.append(btn(['ascending','arriving'].includes(phase)?'Abort ascent':'Ascend to orbit',send(['ascending','arriving'].includes(phase)?'abortAscent':'ascend'),phase==='surface'&&!windowOpen));
    }else if(s.role==='rook'&&m.miner){a.append(btn(m.miner.enabled?'Mining on':'Mining off',()=>io.send({type:'mineToggle',unit:s.id,enabled:!m.miner.enabled})));}
    a.append(btn('Self-destruct',()=>{if(confirm('Destroy this selected ship? Passengers may also be lost.'))io.send({type:'dropDestruct',unit:s.id});}));status.append(a);
   }
  }
  if(s&&metrics){const u=io.getUnit(s.id),energy=u?`${Math.round(u.energy)}/${io.energyMax(u)??'?'}`:'—';const values=[`Energy ${energy}`,`Cargo ${m.cargo?m.cargo.quantity+'/'+m.cargo.capacity:'—'}`];if(s.role==='dropship'){values.push(`Bay ${open?'OPEN · approach rear':'CLOSED'}`,`Aboard ${m.aboard}/${m.children.length}`,`Cargo total ${m.holdTotal}`,phase==='surface'?`Window ${windowOpen?'OPEN':'CLOSED'}`:String(phase||'surface').toUpperCase());}else{const parent=m.ships.find(x=>x.id===s.parentId);values.push(`Carrier bay ${parent?.sortie?.bayOpen?'OPEN':'CLOSED'}`);}const text=values.join('  ·  ');if(metrics.textContent!==text)metrics.textContent=text;}
 }
 return {update(snap){latest=snap;disconnected=false;paint();},disconnect(){disconnected=true;hud.hidden=true;},destroy(){hud.remove();style.remove();}};
}
return {model,mount};});
