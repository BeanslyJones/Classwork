// Proposed presentation-only connectivity; authoritative game rules are separate.
const EDGES=['N','E','S','W'];
export function rotateEdge(edge,rotation){if(!EDGES.includes(edge)||!Number.isInteger(rotation)||rotation%90!==0)throw Error('Invalid edge or rotation');return EDGES[(EDGES.indexOf(edge)+(rotation/90%4)+4)%4];}
export function opposite(edge){return rotateEdge(edge,180);}
export function rotatedPorts(asset,rotation=0){return (asset.tile?.ports||[]).map(p=>{const edge=rotateEdge(p.edge,rotation);return {...p,edge,center:({N:[64,0],E:[128,64],S:[64,128],W:[0,64]})[edge]}})}
export function rotatedRoutes(asset,rotation=0){return asset.tile?.flowRoutes?.map(pair=>pair.map(e=>rotateEdge(e,rotation)))??null}
export function compatible(a,b){return !!a&&!!b&&opposite(a.edge)===b.edge&&a.system===b.system&&a.gate!=='closed'&&b.gate!=='closed'&&(a.direction==='bidirectional'||b.direction==='bidirectional'||a.direction!==b.direction)}
export function connected(assetA,rotationA,edge,assetB,rotationB){return rotatedPorts(assetA,rotationA).filter(p=>p.edge===edge).some(a=>rotatedPorts(assetB,rotationB).some(b=>compatible(a,b)))}
