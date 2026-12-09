// Open-ended scales for the component framework (rarity, ship size, anything else a pack adds).
// A scale is an ordered list of ANCHORS, each with a real-number `rank`. Anchors can be added at any rank (above, below
// or between existing ones) by any pack, and any rank in between resolves smoothly, so no limits are fixed in code.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AmannScale=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const clamp01=x=>Math.max(0,Math.min(1,x));
function hexToRgb(h){const s=String(h||'#888888').replace('#','');const v=s.length===3?s.split('').map(c=>c+c).join(''):s.padEnd(6,'0');return [0,2,4].map(i=>parseInt(v.slice(i,i+2),16)||0);}
function rgbToHex(c){return '#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');}
function mix(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t);}
function sortedAnchors(scale){return [...(scale.anchors||[])].sort((a,b)=>a.rank-b.rank);}
// Where a rank sits: between two anchors (t from 0 to 1), or beyond the ends (below / above, distance in rank units).
function locate(scale,rank){
  const a=sortedAnchors(scale);if(!a.length)return {kind:'empty'};
  if(rank<=a[0].rank)return rank===a[0].rank?{kind:'exact',anchor:a[0]}:{kind:'below',anchor:a[0],distance:a[0].rank-rank};
  const last=a[a.length-1];
  if(rank>=last.rank)return rank===last.rank?{kind:'exact',anchor:last}:{kind:'above',anchor:last,distance:rank-last.rank};
  for(let i=0;i<a.length-1;i++){
    if(rank===a[i].rank)return {kind:'exact',anchor:a[i]};
    if(rank<a[i+1].rank)return {kind:'between',lo:a[i],hi:a[i+1],t:(rank-a[i].rank)/(a[i+1].rank-a[i].rank)};
  }
  return {kind:'exact',anchor:last};
}
// Colour at any rank. Between anchors: blend. Beyond the ends: darken below, lighten above (rates are scale data, not code).
function colorAt(scale,rank){
  const loc=locate(scale,rank),ex=scale.extrapolate||{};
  if(loc.kind==='empty')return '#888888';
  if(loc.kind==='exact')return loc.anchor.color;
  if(loc.kind==='between')return rgbToHex(mix(hexToRgb(loc.lo.color),hexToRgb(loc.hi.color),loc.t));
  const base=hexToRgb(loc.anchor.color);
  if(loc.kind==='below')return rgbToHex(mix(base,[0,0,0],clamp01((ex.darkenPerRank??0.12)*loc.distance)));
  return rgbToHex(mix(base,[255,255,255],clamp01((ex.lightenPerRank??0.1)*loc.distance)));
}
function nameAt(scale,rank){
  const loc=locate(scale,rank),f=n=>(Math.round(n*100)/100).toString();
  if(loc.kind==='empty')return String(rank);
  if(loc.kind==='exact')return loc.anchor.name||loc.anchor.id;
  if(loc.kind==='between')return (loc.lo.name||loc.lo.id)+' +'+f(rank-loc.lo.rank);
  return (loc.anchor.name||loc.anchor.id)+(loc.kind==='above'?' +':' -')+f(loc.distance);
}
// The nearest named anchor at or below the rank (for grouping and filters).
function anchorAtOrBelow(scale,rank){const a=sortedAnchors(scale);let out=a[0];for(const x of a)if(x.rank<=rank)out=x;return out;}
// Size scale: each anchor can say how many times larger (in AREA) it is than the previous one (`factorFromPrev`), default from
// scale.step.default. Between anchors the factor is geometric, so every in-between size has a consistent multiplier.
function areaFactor(scale,rank){
  const a=sortedAnchors(scale),def=scale.step?.default??5;if(!a.length)return 1;
  const cum=[1];for(let i=1;i<a.length;i++)cum.push(cum[i-1]*(a[i].factorFromPrev??def));
  const loc=locate(scale,rank);
  if(loc.kind==='exact')return cum[a.indexOf(loc.anchor)];
  if(loc.kind==='between'){const i=a.indexOf(loc.lo);return cum[i]*Math.pow(a[i+1].factorFromPrev??def,loc.t);}
  const i=a.indexOf(loc.anchor);
  return loc.kind==='above'?cum[i]*Math.pow(def,loc.distance/(a.length>1?(a[i].rank-a[i-1].rank)||1:1)):cum[i]/Math.pow(def,loc.distance/(a.length>1?(a[1].rank-a[0].rank)||1:1));
}
const linearFactor=(scale,rank)=>Math.sqrt(areaFactor(scale,rank));
// Report, never enforce: which size steps fall outside the owner's stated 4 to 6 times range.
function stepWarnings(scale){
  const a=sortedAnchors(scale),def=scale.step?.default??5,[min,max]=scale.step?.range||[4,6],out=[];
  for(let i=1;i<a.length;i++){const f=a[i].factorFromPrev??def;if(f<min||f>max)out.push({anchor:a[i].id,factor:f,note:'outside the expected '+min+' to '+max+' range'});}
  return out;
}
return {hexToRgb,rgbToHex,locate,colorAt,nameAt,anchorAtOrBelow,areaFactor,linearFactor,stepWarnings,sortedAnchors};
});
