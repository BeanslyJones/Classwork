/* R13 browser module: no simulation ownership or network transport.
 * The persistent UI supplies the command callback; the server validates it.
 */
(function(root,factory){const api=factory(root.AAOrbitNavigation);if(typeof module==='object'&&module.exports)module.exports=api;else root.AAOrbitControls=api;})(typeof self!=='undefined'?self:this,function(nav){
 'use strict';
 function init(mount,onCommand){
   if(!mount||typeof onCommand!=='function'||!nav)throw Error('Orbital controls initialization failed');
   const p=document.createElement('p');p.className='minor';p.setAttribute('aria-live','polite');
   const row=document.createElement('div');row.className='row';
   const make=(text,command)=>{const el=document.createElement('button');el.textContent=text;el.type='button';el.addEventListener('click',()=>onCommand(command));row.append(el);return el;};
   const step=make('Advance Orbit +10s','orbit.advance');
   const align=make('Align Automatically','orbit.align');
   const drop=make('Enter Drop Corridor','drop');
   const automatic=make('Auto-align & Launch','orbit.launch');automatic.classList.add('primary');
   mount.append(p,row);
   return {update(s,busy=false){
     const visible=!!s&&s.phase==='orbit';mount.hidden=!visible;if(!visible)return;
     const status=nav.readiness(s);
     p.textContent=`Selected: ${s.target?.name||'surface target'} · Window offset ${status.offsetDegrees.toFixed(1)}° (must be ≤ ${status.windowDegrees.toFixed(1)}°). `+
       (status.ready?'Launch window ready.':!status.aligned?'Advance orbit or align automatically before dropping.':'Not enough insertion energy.');
     step.disabled=align.disabled=!!busy;automatic.disabled=!!busy||!status.energyReady;
     drop.disabled=!!busy||!status.ready;
     drop.title=!status.aligned?'Outside the launch window':!status.energyReady?'Insufficient insertion energy':'Begin atmospheric insertion';
   }};
 }
 return {init};
});
