// Presentation only. Never infer gameplay attributes, rarity or placement from asset filenames.
export const rarityColors = Object.freeze({Common:'#aebbc9',Uncommon:'#62db8a',Rare:'#489dff',Epic:'#b77bff',Legendary:'#ffbf45'});
const colorRE=/^#[0-9a-f]{6}$/i;
export function createComponentArt(manifest, id, {rarity='Common',tint,size=64,baseURL=new URL('./',import.meta.url)}={}) {
  const r=manifest.components.find(r=>r.id===id);
  if(!r) throw new Error('Unknown visual asset ID: '+id);
  const el=document.createElement('span');el.className='aa-component-art';el.setAttribute('role','img');el.setAttribute('aria-label',r.name);el.dataset.assetId=id;
  for(const [css,k] of [['--aa-base','base'],['--aa-mask','rarity-alpha'],['--aa-detail','detail']]) el.style.setProperty(css,`url("${new URL(r.paths[k],baseURL).href}")`);
  for(const cls of ['aa-base','aa-tint','aa-detail']){const p=document.createElement('span');p.className=cls;p.setAttribute('aria-hidden','true');el.append(p)}
  el.style.setProperty('--aa-size',`${Math.min(512,Math.max(16,Number(size)||64))}px`);
  setComponentTint(el,rarity,tint);return el;
}
export function setComponentTint(el,rarity='Common',tint) {
  el.style.setProperty('--aa-rarity',colorRE.test(tint||'')?tint:(rarityColors[rarity]||rarityColors.Common));
}
export function setComponentRotation(el,degrees=0){if(!Number.isInteger(degrees)||degrees%90!==0)throw new Error('Rotation must be a multiple of 90°');el.style.transform=`rotate(${degrees}deg)`;el.dataset.rotation=String((degrees%360+360)%360);}
