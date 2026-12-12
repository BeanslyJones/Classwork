// Build 82 [OURS - gap-fill]. Format virtual slices only at the gateway boundary.
// Preserve the original sender and map version for the gateway's ownership checks.
'use strict';
const { SLICE_BASE } = require('../spine/gateway');

function gatewayBus(bus, view) {
  const adapter = Object.create(bus);
  Object.defineProperty(adapter, 'subscribe', { value(subject, handler, options) {
    if (!subject.startsWith(SLICE_BASE + '.')) return bus.subscribe(subject, handler, options);
    return bus.subscribe(subject, (env, source, ctx) => {
      const body = env.body;
      if (!body?.slots || body.shards) return handler(env, source, ctx);
      const shards = {};
      for (const [key, section] of Object.entries(body.slots)) {
        const slot = Number(key);
        const shard = view.shardOf(body.mapVersion, slot);
        // A partial shard would overwrite a complete frame. Discard the whole
        // update on a map miss so the gateway uses its normal missing-frame rule.
        if (!Number.isInteger(shard)) return;
        const group = shards[shard] ??= { ships: [] };
        for (const ship of section.ships) group.ships.push({ ...ship, slot });
      }
      return handler({ ...env, body: { ...body, shards } }, source, ctx);
    }, options);
  } });
  return adapter;
}
module.exports = { gatewayBus };

// Admission emits op + spec. Add the harness dialect to that same durable
// message so recovery and retries see a single id and a single apply tick.
function admissionBus(bus) {
  const adapter = Object.create(bus);
  Object.defineProperty(adapter, 'publishDurable', { value(subject, env, options) {
    const change = env.body?.change;
    if (change?.op !== 'add-ship') return bus.publishDurable(subject, env, options);
    const { x, y, heading } = change.spec || {};
    const translated = { ...change, kind: change.op, x, y, heading };
    return bus.publishDurable(subject, { ...env, body: { ...env.body, change: translated } }, options);
  } });
  return adapter;
}
module.exports.admissionBus = admissionBus;
