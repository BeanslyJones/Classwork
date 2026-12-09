const d=JSON.parse(require('fs').readFileSync(process.argv[2],'utf8'));
console.log('top keys',Object.keys(d));
const find=(o,k,path='',out=[])=>{if(o&&typeof o==='object'){for(const [kk,v] of Object.entries(o)){if(kk===k)out.push([path+'.'+kk,v]);if(out.length<3)find(v,k,path+'.'+kk,out);}}return out;};
const r=find(d,'recorder');console.log('recorder hits',r.length);for(const [p,v] of r.slice(0,3))console.log(p,JSON.stringify(v).slice(0,1500));
