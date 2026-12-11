'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { performance } = require('node:perf_hooks');
const {
  VERSION, ROOT, TILE_VALUES, EFFECT_LIFETIME, LOCAL_TICK, REGIONAL_TICK, validWeatherTiming, clamp, regionOf, effectAt, planetAt, interpolatePlanet, regionFrame, tileFields,
} = require('./model.js');
const { LEASE_MS, batch, token, tileId, fieldSignature, fingerprint, watchWorld } = require('./protocol.js');

const AmannSettings = require('../../setting-defaults.js');
// Build 70: the weather rates are named settings (weather.*); each clock reads its setting again every cycle, so a live
// change (registry bound with AmannSettings.bind) takes effect on the next cycle with no restart.
const planetMs = () => AmannSettings.get('weather.planetStepMs');
const cooldownMs = () => AmannSettings.get('weather.cooldownMs');
const LOCAL_SLOTS = 2;

function startPlanet(bus, { clock = Date.now, period, timer = true } = {}) { // period: fixed ms for tests; else weather.planetStepMs, read each cycle
  let world, influence = 0, state, revision = 0;
  function advance() {
    if (!world) return;
    const at = clock();
    const from = at, to = from + (period !== undefined ? period : AmannSettings.get('weather.blendWindowMs'));
    const climate = state?.world === world.id ? interpolatePlanet(state, at)
      : planetAt(world.seed, from - world.started, influence);
    state = { v: VERSION, world: world.id, rev: ++revision, at, from, to, climate,
      next: planetAt(world.seed, to - world.started, influence) };
    bus.publish(ROOT + '.planet.state', state);
  }
  const offs = [
    watchWorld(bus, next => {
      if (world?.id === next.id) return;
      world = next;
      influence = 0;
      advance();
    }),
    bus.subscribe(ROOT + '.planet.influence', m => {
      if (world?.id === m?.world && Number.isFinite(m.pressure)) influence = m.pressure;
    }),
    bus.subscribe(ROOT + '.planet.get', (_, _s, reply) => {
      if (reply) bus.publish(reply, state || null);
    }),
  ];
  let tick, stopped = false;
  function arm() { // setTimeout chain: the next delay is read when the timer re-arms
    if (!timer || stopped) return;
    tick = setTimeout(() => { advance(); arm(); }, period !== undefined ? period : planetMs());
  }
  arm();
  return { advance, stop() { stopped = true; clearTimeout(tick); offs.forEach(off => off()); } };
}

function openLedger(directory, world) {
  const filename = directory && path.join(directory, world + '.json');
  let effects = new Map(), receipts = new Map();
  if (filename && fs.existsSync(filename)) {
    const data = JSON.parse(fs.readFileSync(filename, 'utf8'));
    if (data.v !== VERSION) throw Error('Unsupported weather ledger version');
    effects = new Map(data.effects);
    receipts = new Map(data.receipts);
  }
  function save(nextEffects, nextReceipts) {
    if (filename) {
      fs.mkdirSync(directory, { recursive: true });
      const temporary = filename + '.' + process.pid + '.tmp';
      fs.writeFileSync(temporary, JSON.stringify({ v: VERSION, effects: [...nextEffects], receipts: [...nextReceipts] }));
      fs.renameSync(temporary, filename);
    }
    effects = nextEffects;
    receipts = nextReceipts;
  }
  return { get effects() { return effects; }, get receipts() { return receipts; }, save };
}

function makeTileChanges(previous, values) {
  const patch = [];
  for (let i = 0; i < values.length; i++) {
    if (previous[i] !== values[i]) patch.push(i, values[i]);
  }
  return patch;
}

function assignRegions(g, tiles, slots, previous) {
  const regions = new Map();
  for (const tile of tiles) {
    const region = regionOf(g, tile);
    if (!regions.has(region)) regions.set(region, []);
    regions.get(region).push(tile);
  }
  const assignments = new Map(slots.map(([slot]) => [slot, []]));
  const owners = new Map();
  for (const [region, ids] of [...regions].sort(([a, one], [b, two]) => two.length - one.length || a - b)) {
    const candidates = [...assignments].sort(([a, one], [b, two]) => one.length - two.length
      || Number(b === previous.get(region)) - Number(a === previous.get(region)) || a - b);
    const [slot, runningTiles] = candidates[0];
    owners.set(region, slot);
    runningTiles.push(...ids);
  }
  return { assignments, owners };
}

function startRegion(bus, {
  clock = Date.now, period: fixedPeriod, localPeriod: fixedLocal, lease = LEASE_MS, cooldown: fixedCooldown,
  directory, timer = true, localTimeout = 400,
} = {}) {
  // period, localPeriod, cooldown: fixed ms from the caller (env or a timing message); left out they follow the settings, read each cycle.
  const periodNow = () => fixedPeriod !== undefined ? fixedPeriod : AmannSettings.get('weather.regionStepMs');
  const localNow = () => fixedLocal !== undefined ? fixedLocal : AmannSettings.get('weather.localStepMs');
  const cooldownNow = () => fixedCooldown !== undefined ? fixedCooldown : cooldownMs();
  let world, planet, frame, ledger, error = '', generation = 0, running = false, stopped = false;
  const epoch = randomUUID();
  let localTick, regionalTick;
  const workers = new Map(), local = new Map(), tiles = new Map(), cache = new Map(), failed = new Set();
  let regionOwners = new Map();
  const rates = { deltas: 0, bytes: 0, resyncs: 0, computeMs: 0, failedBatches: 0, localPasses: 0, busySkips: 0 };
  let lastStatsAt = clock(), lastVisualAt = -Infinity, visualKey = '';

  function acceptPlanet(next) {
    if (next?.v !== VERSION || next.world !== world?.id || next.at < (planet?.at || 0)) return;
    planet = next;
  }

  function worldChanged(next) {
    if (world?.id === next.id || stopped) return;
    generation++;
    world = next;
    planet = frame = ledger = undefined;
    visualKey = '';
    tiles.clear();
    cache.clear();
    workers.clear();
    failed.clear();
    regionOwners.clear();
    try {
      ledger = openLedger(directory, world.id);
      error = '';
    } catch (err) {
      error = err.message;
    }
    bus.request(ROOT + '.planet.get', {}, 400).then(acceptPlanet, () => {});
  }

  function recordTouch(id, now) {
    if (!tiles.has(id)) tiles.set(id, { workers: new Set(), retireAt: now + cooldownNow(), rev: 0 });
    return tiles.get(id);
  }

  function replaceInterest(workerId, previous, next, now) {
    for (const id of previous) {
      if (next.has(id)) continue;
      const tile = tiles.get(id);
      tile.workers.delete(workerId);
      if (!tile.workers.size) tile.retireAt = now + cooldownNow();
    }
    for (const id of next) {
      if (!previous.has(id)) recordTouch(id, now).workers.add(workerId);
    }
  }

  function workerContact(m, reply) {
    if (!reply || !world || m?.v !== VERSION || m.world !== world.id || !token(m.worker)
      || !Number.isSafeInteger(m.seq) || m.seq < 0) return;
    const now = clock(), graph = world.grid;
    let worker = workers.get(m.worker);
    if (worker && worker.expires <= now) {
      replaceInterest(m.worker, worker.interest, new Set(), now);
      workers.delete(m.worker);
      worker = undefined;
    }
    if (m.full !== undefined) {
      if (!Array.isArray(m.full) || m.full.length > graph.cols * graph.rows
        || !m.full.every(id => tileId(graph, id))) return;
      if (!worker || m.seq > worker.seq) {
        const interest = new Set(m.full);
        replaceInterest(m.worker, worker?.interest || new Set(), interest, now);
        worker = { seq: m.seq, interest };
        workers.set(m.worker, worker);
      }
    } else if (worker && m.seq === worker.seq + 1 && m.add && m.remove) {
      if (![m.add, m.remove].every(ids => Array.isArray(ids) && ids.length <= graph.cols * graph.rows
        && ids.every(id => tileId(graph, id)))) return;
      const interest = new Set(worker.interest);
      for (const id of m.remove) interest.delete(id);
      for (const id of m.add) interest.add(id);
      replaceInterest(m.worker, worker.interest, interest, now);
      worker.seq = m.seq;
      worker.interest = interest;
    }
    if (!worker || m.seq !== worker.seq) {
      bus.publish(reply, { v: VERSION, epoch, world: world.id, reset: true });
      return;
    }
    if (m.depart === true) {
      replaceInterest(m.worker, worker.interest, new Set(), now);
      workers.delete(m.worker);
      bus.publish(reply, { v: VERSION, epoch, world: world.id, seq: m.seq });
      return;
    }
    worker.expires = now + lease;
    const { digest, versions } = fingerprint(worker.interest, cache);
    bus.publish(reply, { v: VERSION, epoch, world: world.id, seq: m.seq,
      ready: available(now), versions: digest === m.digest ? undefined : versions });
  }

  function available(now) {
    return !!(ledger && planet && now - planet.at < planetMs() * 3
      && [...local.values()].some(w => w.expires > now));
  }

  function snapshots(m, reply) {
    if (!reply || !world || m?.v !== VERSION || m.world !== world.id || m.epoch !== epoch
      || !Array.isArray(m.ids) || m.ids.length > batch()) return;
    const worker = workers.get(m.worker);
    if (!worker || worker.expires <= clock() || !available(clock())) return;
    const samples = [];
    for (const id of m.ids) {
      const entry = cache.get(id);
      if (worker.interest.has(id) && entry) samples.push([id, entry.rev, entry.values]);
    }
    rates.resyncs += samples.length;
    bus.publish(reply, { v: VERSION, world: world.id, epoch, samples });
  }

  function effectBatch(m, reply) {
    if (!reply || !ledger || m?.v !== VERSION || m.world !== world?.id || !token(m.worker)
      || !Number.isSafeInteger(m.seq) || m.seq <= 0 || !Array.isArray(m.effects) || m.effects.length > batch()) return;
    const last = ledger.receipts.get(m.worker) || 0;
    if (m.seq > last + 1) return;
    if (m.seq === last + 1) {
      const now = clock(), effects = new Map(ledger.effects), receipts = new Map(ledger.receipts);
      for (const [id, amount] of m.effects) {
        if (!tileId(world.grid, id) || !Number.isFinite(amount) || amount <= 0) return;
        effects.set(id, { amount: clamp(effectAt(effects.get(id), now) + amount, 0, 2),
          at: now, settleAt: now + cooldownNow() });
      }
      receipts.set(m.worker, m.seq);
      try {
        ledger.save(effects, receipts);
        error = '';
      } catch (err) {
        error = err.message;
        return;
      }
    }
    bus.publish(reply, { world: world.id, seq: m.seq, v: VERSION });
  }

  function receiveLocal(m) {
    if (m?.v !== VERSION || !Number.isInteger(m.slot) || m.slot < 0 || m.slot >= LOCAL_SLOTS || !token(m.id)) return;
    const now = clock(), prior = local.get(m.slot);
    if (!prior || prior.id === m.id || prior.expires <= now) {
      if (m.depart) local.delete(m.slot);
      else local.set(m.slot, { id: m.id, expires: now + lease });
    }
  }

  function publishChanges(changes) {
    const size = batch();
    for (const [worker, updates] of changes) {
      for (let i = 0; i < updates.length; i += size) {
        const message = { v: VERSION, epoch, world: world.id, updates: updates.slice(i, i + size) };
        rates.deltas += message.updates.length;
        rates.bytes += Buffer.byteLength(JSON.stringify(message));
        bus.publish(ROOT + '.tile.' + worker, message);
      }
    }
  }

  function commit(results) {
    const changes = new Map();
    for (const [id, values] of results) {
      const tile = tiles.get(id);
      if (!tile || !Array.isArray(values) || values.length !== TILE_VALUES
        || values.some(value => !Number.isInteger(value) || value < 0 || value > 64)) continue;
      failed.delete(id);
      const previous = cache.get(id);
      const patch = previous && makeTileChanges(previous.values, values);
      if (patch && !patch.length) continue;
      const rev = ++tile.rev;
      cache.set(id, { rev, values, signature: fieldSignature(values) });
      const delta = !patch || patch.length >= TILE_VALUES
        ? [id, rev, 0, values] : [id, rev, previous.rev, patch];
      for (const worker of tile.workers) {
        if (!changes.has(worker)) changes.set(worker, []);
        changes.get(worker).push(delta);
      }
    }
    publishChanges(changes);
  }

  function advanceRegion() {
    const now = clock();
    if (!world || !ledger || !planet || now - planet.at >= planetMs() * 3) return;
    if ([...ledger.effects.values()].some(effect => now - effect.at >= EFFECT_LIFETIME)) {
      ledger.save(new Map([...ledger.effects].filter(([, effect]) => effectAt(effect, now) > 0)), ledger.receipts);
    }
    frame = regionFrame(world.grid, interpolatePlanet(planet, now), now, ledger.effects);
    const nodes = frame.nodes.map(node => node.map(value => Math.round(value * 32) / 32));
    const key = JSON.stringify(nodes);
    if (key !== visualKey || now - lastVisualAt >= AmannSettings.get('weather.publishMinMs')) {
      visualKey = key;
      lastVisualAt = now;
      bus.publish(ROOT + '.visual', { world: world.id, grid: world.grid, width: frame.width,
        height: frame.height, now, nodes, validForMs: Math.max(AmannSettings.get('weather.viewFrameExpiryMs'), periodNow() + 2000) });
    }
    const pressure = frame.regionalPressure.reduce((sum, value) => sum + value, 0);
    bus.publish(ROOT + '.planet.influence', { world: world.id, pressure: Math.min(0.15, pressure * 0.002) });
  }

  async function advanceLocal() {
    if (stopped) return;
    if (running) { rates.busySkips++; return; }
    const now = clock();
    for (const [id, worker] of workers) {
      if (worker.expires > now) continue;
      replaceInterest(id, worker.interest, new Set(), now);
      workers.delete(id);
    }
    for (const [id, tile] of tiles) {
      if (tile.workers.size || tile.retireAt > now || ledger?.effects.get(id)?.settleAt > now) continue;
      tiles.delete(id);
      cache.delete(id);
      failed.delete(id);
    }
    if (!frame || now - planet.at >= planetMs() * 3) return;
    const slots = [...local.entries()].filter(([, w]) => w.expires > now).sort(([a], [b]) => a - b);
    if (!slots.length || !tiles.size) {
      regionOwners.clear();
      return;
    }
    const start = performance.now(), run = generation;
    const localFrame = { ...frame, now };
    const effects = [...ledger.effects].filter(([, effect]) => effectAt(effect, now) > 0);
    const { assignments, owners } = assignRegions(world.grid, tiles.keys(), slots, regionOwners);
    regionOwners = owners;
    running = true;
    try {
      const jobs = slots.filter(([slot]) => assignments.get(slot).length).map(async ([slot, owner]) => {
        const ids = assignments.get(slot), allowed = new Set(ids);
        const result = await bus.request(ROOT + '.local.' + slot, {
          v: VERSION, owner: owner.id, world: world.id, epoch, at: now, grid: world.grid,
          frame: localFrame, tiles: ids.map(id => [id, cache.get(id)?.signature || null]), effects,
        }, localTimeout).catch(() => null);
        const current = local.get(slot);
        if (stopped || generation !== run || current?.id !== owner.id || current.expires <= clock()) return [];
        if (!result || result.owner !== owner.id || result.epoch !== epoch || result.world !== world.id || result.at !== now
          || !Array.isArray(result.tiles)) {
          rates.failedBatches++;
          // Invalidate affected caches until the next healthy computation.
          for (const id of ids) {
            cache.delete(id);
            failed.add(id);
          }
          return [];
        }
        return result.tiles.filter(([id]) => allowed.delete(id));
      });
      const results = await Promise.all(jobs);
      if (!stopped && generation === run) commit(results.flat());
    } finally {
      rates.localPasses++;
      rates.computeMs = performance.now() - start;
      running = false;
    }
  }

  function status() {
    const now = clock(), elapsed = Math.max(0.001, (now - lastStatsAt) / 1000);
    const snapshots = [...tiles.values()];
    const activeSlots = [...local.values()].filter(w => w.expires > now).length;
    return { v: VERSION, epoch, world: world?.id, state: error ? 'ERROR' : (frame && now - planet?.at < planetMs() * 3 ? 'ACTIVE' : 'IDLE'),
      ready: available(now), regions: frame?.regionalPressure.length || 0,
      tiles: tiles.size, occupied: snapshots.filter(tile => tile.workers.size).length,
      subscriptions: snapshots.reduce((sum, tile) => sum + tile.workers.size, 0), workers: workers.size,
      localTickMs: localNow(), regionalTickMs: periodNow(), slots: activeSlots, cached: cache.size, effects: ledger?.effects.size || 0, failedTiles: failed.size,
      activeRegions: activeSlots ? regionOwners.size : 0,
      regionAssignments: activeSlots ? [...regionOwners].sort(([a], [b]) => a - b) : [],
      deltaRate: +(rates.deltas / elapsed).toFixed(1), bytesRate: +(rates.bytes / elapsed).toFixed(1),
      ...rates, completedLocalHz: +(rates.localPasses / elapsed).toFixed(2), error };
  }

  function report() {
    bus.publish(ROOT + '.region.status', status());
    rates.deltas = rates.bytes = rates.resyncs = rates.localPasses = rates.busySkips = 0;
    lastStatsAt = clock();
  }

  function runLocal() {
    advanceLocal().catch(err => { error = err.message; });
  }
  function scheduleLocal() { // setTimeout chain: the delay is read again at every re-arm
    clearTimeout(localTick);
    if (!timer || stopped) return;
    localTick = setTimeout(() => { runLocal(); scheduleLocal(); }, localNow());
  }
  function timing(message, reply) {
    if (!reply) return;
    if (!validWeatherTiming(message)) {
      bus.publish(reply, { ok: false });
      return;
    }
    if (message.localTickMs !== undefined && message.localTickMs !== localNow()) {
      fixedLocal = message.localTickMs;
      scheduleLocal();
    }
    if (message.regionalTickMs !== undefined && message.regionalTickMs !== periodNow()) {
      fixedPeriod = message.regionalTickMs;
      scheduleRegional();
      visualKey = '';
      runRegional();
    }
    bus.publish(reply, { ok: true, localTickMs: localNow(), regionalTickMs: periodNow() });
  }

  const offs = [
    watchWorld(bus, worldChanged),
    bus.subscribe(ROOT + '.timing', (m, _s, reply) => timing(m, reply)),
    bus.subscribe(ROOT + '.planet.state', acceptPlanet),
    bus.subscribe(ROOT + '.interest', (m, _s, reply) => workerContact(m, reply)),
    bus.subscribe(ROOT + '.snapshot', (m, _s, reply) => snapshots(m, reply)),
    bus.subscribe(ROOT + '.effect', (m, _s, reply) => effectBatch(m, reply)),
    bus.subscribe(ROOT + '.local.hello', receiveLocal),
  ];
  function runRegional() {
    try { advanceRegion(); } catch (err) { error = err.message; }
  }
  function scheduleRegional() {
    clearTimeout(regionalTick);
    if (!timer || stopped) return;
    regionalTick = setTimeout(() => { runRegional(); scheduleRegional(); }, periodNow());
  }
  scheduleRegional();
  scheduleLocal();
  const reporting = timer && setInterval(report, 1000);
  return { advance() { advanceRegion(); return advanceLocal(); }, status, report,
    tile: id => cache.get(id), frame: () => frame,
    stop() {
      stopped = true;
      clearTimeout(regionalTick);
      clearTimeout(localTick);
      clearInterval(reporting);
      offs.forEach(off => off());
    } };
}

function startLocal(bus, slot, { timer = true } = {}) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= LOCAL_SLOTS) throw Error('Invalid local weather slot');
  const id = randomUUID();
  let tiles = 0, computeMs = 0;
  function hello(depart = false) {
    bus.publish(ROOT + '.local.hello', { v: VERSION, slot, id, depart });
  }
  const off = bus.subscribe(ROOT + '.local.' + slot, (m, _s, reply) => {
    if (!reply || m?.v !== VERSION || m.owner !== id) return;
    const start = performance.now(), effects = new Map(m.effects);
    const result = [];
    for (const [tile, signature] of m.tiles) {
      const values = tileFields(m.grid, m.frame, tile, effects);
      if (!signature || fieldSignature(values) !== signature) result.push([tile, values]);
    }
    tiles = m.tiles.length;
    computeMs = performance.now() - start;
    bus.publish(reply, { v: VERSION, owner: id, world: m.world, epoch: m.epoch, at: m.at, tiles: result });
  });
  const tick = timer && setInterval(() => {
    hello();
    bus.publish(ROOT + '.local.status.' + slot, { state: tiles ? 'ACTIVE' : 'IDLE', tiles, computeMs });
    tiles = 0;
  }, 1000);
  hello();
  return { hello, stop() { clearInterval(tick); off(); hello(true); } };
}

// The old constants stay exported (as readers of the settings) so nothing that imported them breaks.
module.exports = { get PLANET_MS() { return planetMs(); }, get REGION_MS() { return AmannSettings.get('weather.regionStepMs'); }, LEASE_MS,
  get COOLDOWN_MS() { return cooldownMs(); }, get BATCH() { return batch(); }, startPlanet, startRegion, startLocal };
