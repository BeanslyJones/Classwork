'use strict';

const { randomUUID } = require('node:crypto');
const { VERSION, ROOT, TILE_VALUES, clamp, location, vicinity, sampleTile } = require('./model.js');
const { batch, LEASE_MS, fingerprint, tileId } = require('./protocol.js');

const HEARTBEAT_MS = 1000;
const REQUEST_MS = 350;

function shipWeather(bus, world, {
  clock = Date.now, worker = randomUUID(), timer = true, simulationRate = 1,
  radius = 1, leadSeconds = 0.75,
} = {}) {
  const g = world.grid, ships = new Map(), refs = new Map(), cache = new Map();
  const needed = new Map(), bufferedEffects = new Map();
  let acknowledged = new Set(), flight, effectFlight, effectPacket, pumping = false;
  let seq = 0, effectSeq = 0, epoch, ready = false, stopped = false;
  let lastReport = -Infinity, lastContact = -Infinity, lastLease = -Infinity;
  let full = true, sent = 0, resyncs = 0, gaps = 0;

  function online() { return !stopped && clock() - lastReport < LEASE_MS; }
  function updateRef(id, delta) {
    const n = (refs.get(id) || 0) + delta;
    if (n > 0) refs.set(id, n);
    else {
      refs.delete(id);
      cache.delete(id);
      needed.delete(id);
    }
  }

  function observe(units, owns) {
    if (!online()) return;
    const seen = new Set();
    const maxLead = g.height / g.rows * 2;
    for (const ship of units) {
      if (ship.state !== 'alive' || !owns(ship.id)) continue;
      seen.add(ship.id);
      const center = location(g, ship.x, ship.y).id;
      const lead = leadSeconds * simulationRate;
      const dx = clamp(ship.vx * lead, -maxLead, maxLead);
      const dy = clamp(ship.vy * lead, -maxLead, maxLead);
      const projected = location(g, ship.x + dx, ship.y + dy).id;
      const middle = location(g, ship.x + dx * 0.5, ship.y + dy * 0.5).id;
      const prior = ships.get(ship.id);
      if (prior?.center === center && prior.projected === projected && prior.middle === middle) continue;
      const interest = vicinity(g, center, radius);
      for (const id of vicinity(g, projected, radius)) interest.add(id);
      for (const id of vicinity(g, middle, radius)) interest.add(id);
      for (const id of interest) if (!prior?.interest.has(id)) updateRef(id, 1);
      for (const id of prior?.interest || []) if (!interest.has(id)) updateRef(id, -1);
      ships.set(ship.id, { center, middle, projected, interest });
    }
    for (const [id, prior] of ships) {
      if (seen.has(id)) continue;
      for (const tile of prior.interest) updateRef(tile, -1);
      ships.delete(id);
    }
  }

  function acceptEntry([id, rev, base, data]) {
    if (!refs.has(id) || !Number.isSafeInteger(rev) || rev <= (cache.get(id)?.rev || 0)) return;
    if (base === 0 && Array.isArray(data) && data.length === TILE_VALUES) {
      if (rev < (needed.get(id) || 0)) return;
      cache.set(id, { rev, values: data });
      needed.delete(id);
      return;
    }
    const before = cache.get(id);
    if (!before || before.rev !== base || rev !== base + 1) {
      gaps++;
      cache.delete(id);
      needed.set(id, Math.max(rev, needed.get(id) || 0));
      return;
    }
    const values = before.values.slice();
    for (let i = 0; i < data.length; i += 2) values[data[i]] = data[i + 1];
    cache.set(id, { rev, values });
  }

  function reset(nextEpoch) {
    epoch = nextEpoch;
    ready = false;
    full = true;
    flight = undefined;
    acknowledged = new Set();
    cache.clear();
    needed.clear();
  }

  function onReport(report) {
    if (report?.v !== VERSION || report.world !== world.id) return;
    lastReport = clock();
    if (report.epoch !== epoch) reset(report.epoch);
    if (!report.ready) {
      ready = false;
      cache.clear();
    }
  }

  function onChanges(m) {
    if (!online() || m?.v !== VERSION || m.world !== world.id || !epoch || m.epoch !== epoch) return;
    for (const entry of m.updates) acceptEntry(entry);
  }

  async function contact(now) {
    const desired = new Set(refs.keys());
    const add = [...desired].filter(id => !acknowledged.has(id));
    const remove = [...acknowledged].filter(id => !desired.has(id));
    if (!flight && (full || add.length || remove.length || now - lastContact >= HEARTBEAT_MS)) {
      const change = full ? { full: [...desired] } : (add.length || remove.length) ? { add, remove } : {};
      if (full || add.length || remove.length) seq++;
      flight = { desired, change, seq };
    }
    if (!flight) return;
    const packet = flight, expectedEpoch = epoch, { digest } = fingerprint(packet.desired, cache);
    lastContact = now;
    sent += packet.change.full || packet.change.add ? 1 : 0;
    const response = await bus.request(ROOT + '.interest', {
      v: VERSION, world: world.id, worker, seq: packet.seq, digest, ...packet.change,
    }, REQUEST_MS).catch(() => null);
    if (!response || stopped || epoch !== expectedEpoch || flight !== packet || response.v !== VERSION
      || response.world !== world.id) return;
    if (response.reset || response.epoch !== epoch) {
      reset(response.epoch);
      return;
    }
    if (response.seq !== packet.seq) return;
    acknowledged = packet.desired;
    flight = undefined;
    full = false;
    ready = response.ready;
    lastLease = clock();
    if (!ready) {
      cache.clear();
      return;
    }
    for (const [id, rev] of response.versions || []) {
      if (!refs.has(id)) continue;
      if (!rev) {
        cache.delete(id);
        needed.delete(id);
      } else if ((cache.get(id)?.rev || 0) < rev) {
        cache.delete(id);
        needed.set(id, Math.max(rev, needed.get(id) || 0));
      }
    }
  }

  async function sync() {
    if (!ready || !needed.size) return;
    const size = batch(); // read once per pass so a live change cannot split a pass
    const pending = [...needed.keys()].filter(id => refs.has(id)).slice(0, size * 4);
    const expectedEpoch = epoch, requests = [];
    for (let i = 0; i < pending.length; i += size) {
      requests.push(bus.request(ROOT + '.snapshot', { v: VERSION, world: world.id, epoch, worker,
        ids: pending.slice(i, i + size) }, REQUEST_MS).catch(() => null));
    }
    for (const response of await Promise.all(requests)) {
      if (stopped || expectedEpoch !== epoch || response?.world !== world.id || response.epoch !== epoch) continue;
      for (const [id, rev, values] of response.samples) {
        acceptEntry([id, rev, 0, values]);
        resyncs++;
      }
    }
  }

  function disturb(x, y, amount) {
    if (!online()) return;
    const id = location(g, x, y).id;
    // The ship worker gets here from an authoritative simulation event.
    if (!tileId(g, id) || !Number.isFinite(amount) || amount <= 0) return;
    bufferedEffects.set(id, clamp((bufferedEffects.get(id) || 0) + amount, 0, 2));
  }

  async function sendEffects() {
    if (effectFlight) return;
    if (!effectPacket && bufferedEffects.size) {
      const effects = [...bufferedEffects].slice(0, batch());
      for (const [id] of effects) bufferedEffects.delete(id);
      effectPacket = { v: VERSION, world: world.id, worker, seq: ++effectSeq, effects };
    }
    if (!effectPacket) return;
    const packet = effectPacket;
    effectFlight = true;
    try {
      const response = await bus.request(ROOT + '.effect', packet, REQUEST_MS).catch(() => null);
      if (response?.v === VERSION && response.world === world.id && response.seq === packet.seq)
        effectPacket = undefined;
    } finally {
      effectFlight = false;
    }
  }

  async function pump() {
    if (!online() || pumping) return;
    pumping = true;
    try {
      await Promise.all([(async () => { await contact(clock()); await sync(); })(), sendEffects()]);
    } finally {
      pumping = false;
    }
  }

  const offs = [bus.subscribe(ROOT + '.region.status', onReport), bus.subscribe(ROOT + '.tile.' + worker, onChanges)];
  const tick = timer && setInterval(() => {
    pump().catch(err => console.error('Weather client:', err.message));
  }, 110);
  return {
    observe, disturb, pump,
    sample(x, y) {
      if (!online() || !ready || clock() - lastLease >= LEASE_MS) return null;
      const loc = location(g, x, y), entry = cache.get(loc.id);
      return entry ? sampleTile(entry.values, loc.u, loc.v) : null;
    },
    status: () => ({ worker, ready: online() && ready, occupiedShips: ships.size, interests: refs.size,
      cached: cache.size, updates: sent, gaps, resyncs }),
    stop() {
      if (online() && !flight && !full) {
        bus.request(ROOT + '.interest', { v: VERSION, world: world.id, worker, seq, depart: true }, REQUEST_MS)
          .catch(() => {});
      }
      stopped = true;
      clearInterval(tick);
      offs.forEach(off => off());
    },
  };
}

module.exports = { shipWeather };
