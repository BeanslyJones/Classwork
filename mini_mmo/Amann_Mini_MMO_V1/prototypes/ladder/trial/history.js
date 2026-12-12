// [OURS - gap-fill] Single-run Build 82 experiment. No other process or file is patched.
'use strict';
const {TICK_SUBJECT} = require('../../spine/conductor');
function history(view, diagnostics) {
  const ticks = new Map(), inferred = view.versionAt.bind(view);
  function record({tick,mapVersion}) {
    if (ticks.has(tick) && ticks.get(tick) !== mapVersion) {
      ticks.set(tick,null);
      diagnostics.errors.push('conflicting map announcement at tick '+tick);
    } else ticks.set(tick,mapVersion);
  }
  function versionAt(tick) {
    if (tick < 0) return inferred(tick); // initial world has no predecessor
    const version = ticks.get(tick);
    if (!version || !view.record(version)) {
      const reason = 'no announced map available at tick '+tick;
      diagnostics.errors.push(reason);
      throw Error(reason);
    }
    const guessed = inferred(tick);
    if (guessed !== version) diagnostics.corrections.push({tick,guessed,version});
    return version;
  }
  return {record,versionAt};
}
function installHistory() {
  const workers = require('../../harness/virtual-worker');
  const original = workers.createVirtualWorker;
  const diagnostics = {errors:[],corrections:[],pickups:[]};
  workers.createVirtualWorker = opts => {
    const bus = Object.create(opts.bus);
    let tracker;
    Object.defineProperty(bus,'subscribe',{value(subject,handle,...rest) {
      if (subject !== TICK_SUBJECT) return opts.bus.subscribe(subject,handle,...rest);
      return opts.bus.subscribe(subject,(env,...args)=>{
        tracker.record(env.body);
        return handle(env,...args);
      },...rest);
    }});
    const worker = original({...opts,bus,onEvent(type,data) {
      if (type === 'fresh' && data.tick > 0) diagnostics.errors.push({worker:opts.id,type,...data});
      if (type === 'picked-up') diagnostics.pickups.push({worker:opts.id,...data});
      opts.onEvent?.(type,data);
    }});
    tracker = history(worker.view,diagnostics);
    worker.view.versionAt = tracker.versionAt;
    return worker;
  };
  return diagnostics;
}
module.exports = {history,installHistory};
