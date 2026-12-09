// Component art helper: builds a layered, rarity-tinted icon. Works with the SVG rarity masks of the V2 art pack and with
// alpha-PNG masks (preferred when a PNG exists). Any rarity rank, including in-between ones, gives a tint colour.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AmannComponentArt=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function urls(cat,id){
  const a=cat.data.art||{},L=a.layers||{},roots=a.roots||['/assets/components/'],ext=(a.extIds||[]).includes(id);
  const use=ext?roots.slice(0,1):roots.slice(-1),pick=(layer)=>use.map(r=>r+layer+id+'.svg');
  const png=a.pngAll||(a.pngIds||[]).includes(id);
  return {base:pick(L.base||'base/'),mask:pick(L.mask||'rarity-alpha/'),maskPng:png?use.map(r=>r+(L.maskPng||'rarity-alpha-png/')+id+'.png'):[],detail:pick(L.detail||'detail/'),icon:pick(L.icon||'icons/')};
}
// First URL that loads wins (extension art first, then the V2 pack).
function firstLoadable(list){return new Promise(res=>{let i=0;const next=()=>{if(i>=list.length)return res(null);const im=new Image();im.onload=()=>res(list[i]);im.onerror=()=>{i++;next();};im.src=list[i];};next();});}
async function createIcon(cat,id,{rank=0,rotation=0,size=64}={}){
  const u=urls(cat,id),color=cat.rarity.colorAt(rank),a=cat.data.art||{};
  const el=document.createElement('div');el.className='aa-comp-icon';el.dataset.component=id;el.dataset.rank=String(rank);
  el.style.cssText=`position:relative;width:${size}px;height:${size}px;transform:rotate(${rotation}deg)`;
  const [base,detail,png,svgMask]=await Promise.all([firstLoadable(u.base),firstLoadable(u.detail),a.preferPngMask===false||!u.maskPng.length?null:firstLoadable(u.maskPng),firstLoadable(u.mask)]);
  const layer=(src,extra='')=>{const d=document.createElement('div');d.style.cssText=`position:absolute;inset:0;background:center/contain no-repeat;${extra}`;if(src)d.style.backgroundImage=`url(${src})`;return d;};
  el.append(layer(base));
  const mask=png||svgMask;
  if(mask){const m=document.createElement('div');m.className='aa-comp-tint';m.style.cssText=`position:absolute;inset:0;background:${color};-webkit-mask:url(${mask}) center/contain no-repeat;mask:url(${mask}) center/contain no-repeat`;el.append(m);}
  el.append(layer(detail));
  el.title=cat.rarity.nameAt(rank);
  return el;
}
return {urls,createIcon,firstLoadable};
});
