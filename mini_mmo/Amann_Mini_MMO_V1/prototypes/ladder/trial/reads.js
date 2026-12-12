// [OURS - gap-fill] Experiment for one planned pickup. Start a bounded batch
// of existing KV reads after decoding the section. Preserve worker intake order.
'use strict';
const {keyOf} = require('../../spine/inputs');
function batch(width) {
  if (!Number.isSafeInteger(width) || width < 1) throw Error('invalid recovery width');
  const plan = new Map(), pending = new Map();
  function prepare(slot,section) {
    const keys = Object.keys(section.ships).map(id=>keyOf(slot,id));
    for (let i=0;i<keys.length;i+=width) plan.set(keys[i],keys.slice(i,i+width));
  }
  async function read(key,get) {
    if (plan.has(key)) {
      for (const k of plan.get(key)) pending.set(k,Promise.resolve().then(()=>get(k))
        .then(value=>({value}),error=>({error})));
      plan.delete(key);
    }
    if (!pending.has(key)) return get(key);
    const item = await pending.get(key);
    pending.delete(key);
    if ('error' in item) throw item.error;
    return item.value;
  }
  return {prepare,read};
}
function installReads(width) {
  const workers = require('../../harness/virtual-worker');
  const original = workers.createVirtualWorker;
  workers.createVirtualWorker = opts => {
    const {prepare,read} = batch(width);
    const bus = Object.create(opts.bus);
    Object.defineProperty(bus,'kv',{value:async (name,...args)=>{
      const kv = await opts.bus.kv(name,...args);
      if (name !== opts.bus.setting('inputs.bucket')) return kv;
      return {...kv,get:key=>read(key,k=>kv.get(k))};
    }});
    if (opts.hooks?.dropShipAtLoad) throw Error('cannot combine with section fault injection');
    return original({...opts,bus,hooks:{...opts.hooks,dropShipAtLoad:prepare}});
  };
}
module.exports={batch,installReads};
