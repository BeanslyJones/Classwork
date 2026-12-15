// AMANN ASSAULT - build 82 (step 4C), virtual players. [OURS - gap-fill] Test harness only.
// PRC-015: every request, including each ship's join, enters on the client side of a real gateway.
// Admission's roster and the validator's post-write hook are observers, never client shortcuts.
'use strict';
const { createGateway } = require('../spine/gateway.js');
const { createMemoryTransport } = require('../spine/memory-transport.js');
const { createAdmission, JOINED_SUBJECT } = require('../spine/admission.js');
const { createValidator, ensureIngressStreams, deleteIngressStreams } = require('../spine/inputs.js');

const { Worker, parentPort, workerData } = require('node:worker_threads');

// [OURS - gap-fill] Validators get independent event loops so a gateway frame
// or a worker calculation cannot block the next validator's KV round trip.
// Only lifecycle signals use the parent port. The roster comes
// from admission announcements. Every input, verdict write and ack uses NATS.
async function validateInThread({ prefix, settings, source, cpu }) {
  const placement = require('./world.js').pin(cpu);
  const get = name => settings[name], registry = { get };
  const injector = require('./fault-injector.js').createFaultInjector({ get });
  const metrics = require('./metrics.js').createMetrics({ get });
  const conns = [], owners = new Map();
  const make = require('./world.js').busFactory({ prefix, registry, injector, metrics, conns });
  const bus = await make(source);
  bus.subscribe(JOINED_SUBJECT, ({ body }) => owners.set(body.ship, body.player));
  // Subscribe before taking the snapshot so late copies also see concurrent admissions.
  const snapshot = await bus.request('harness.roster', bus.envelope({ id: 'roster.' + source, body: {} }), get('test.estimateOverheadMs'));
  for (const [ship, player] of snapshot.body.entries) owners.set(ship, player);
  const service = createValidator({ bus, owns: (player, ship) => owners.get(ship) === player,
    hooks: { afterDownstream({ input, rejected }) {
      const { id, player, ship, kind, slot, clientSeq } = input;
      bus.publish('harness.validation', bus.envelope({ id: 'observed.' + id, body: {
        source, messages: metrics.messages(source), at: metrics.dispatch(input),
        env: { id }, input: { id, player, ship, kind, slot, clientSeq }, rejected } }));
    } } });
  await service.start();
  parentPort.once('message', async () => {
    await service.stop(); injector.stop();
    for (const c of conns) { await c.bus.close(); await c.raw.close(); }
    parentPort.close();
  });
  parentPort.postMessage(placement);
}
if (workerData?.build82Validator) validateInThread(workerData).catch(e => { throw e; });

function createPlayers({ make, get, prefix, settings, validatorCpus, count, mode, hooks = {}, metrics, auditor }) {
  if (!['static', 'scripted', 'bots'].includes(mode)) throw Error('Unknown player mode ' + mode);
  const players = [], gateways = [], transports = [], validators = [], admissions = [];
  const byId = new Map(), accounts = new Map(), decided = new Set();
  const shipCount = get('test.shipsPerPlayer'), runTicks = get('test.ticks');
  const busyCount = Math.round(count * get('test.pctInOneArea') / get('test.percentScale'));
  let observer, unsubscribe;

  // Independent streams keep scripts stable across different service scheduling and real ship id nonces.
  function newPlayer(index) {
    const id = 'p' + index;
    let state = (get('test.seed') + Math.imul(index, get('test.rngMult'))) >>> 0;
    const random = () => {
      state = (Math.imul(state, get('test.rngMult')) + get('test.rngInc')) >>> 0;
      return state / get('test.rngModulus');
    };
    const spread = get('test.ship.spawnSpread');
    const pos = () => (random() * 2 - 1) * spread;
    // One common spawn square. Other players occupy adjacent, non-overlapping squares.
    const offset = Math.max(0, index + 1 - busyCount) * spread * 2;
    const specs = Array.from({ length: shipCount }, () => ({ x: offset + pos(), y: pos(), heading: random() }));
    const script = mode === 'scripted' ? Array.from({ length: runTicks }, () =>
      ({ steer: random() * 2 - 1, throttle: random(), fire: true })) : null;
    const p = { id, index, specs, script, slot: null, ships: [], joins: new Map(), gateway: null, refused: null,
      sent: 0, accepted: 0, rejected: 0, reasons: {}, oneoffs: 0, frames: 0, lastFrameTick: -1, visible: [], target: null };
    accounts.set('token-' + id, id);
    byId.set(id, p);
    players.push(p);
    return p;
  }

  function afterDownstream(info) {
    const { input, rejected } = info;
    const p = byId.get(input.player);
    if (!p || decided.has(input.id)) return;
    decided.add(input.id);
    metrics?.verdict(info);
    if (rejected) {
      p.rejected++;
      p.reasons[rejected.reason] = (p.reasons[rejected.reason] || 0) + 1;
      return;
    }
    p.accepted++;
    const { ship, slot, clientSeq: seq } = input;
    if (input.kind === 'controls') auditor.inputAccepted({ ship, slot, seq });
    if (input.kind === 'dodge') auditor.oneoffAccepted({ ship, slot, id: 'oo.' + p.id + '.' + seq });
  }

  async function connect(p, destination) {
    const token = hooks.badToken?.(p.index) ? 'invalid' : 'token-' + p.id;
    for (let i = 0; i < (destination === undefined ? transports.length : 1); i++) {
      const client = transports[destination ?? (p.index + i) % transports.length].connect({ token });
      const reply = await new Promise(resolve => client.onReceive(msg => {
        client.received.length = 0; // stream frames, don't retain a second copy of the run
        if (msg.type === 'welcome' || msg.type === 'refused') resolve(msg);
        if (msg.type === 'frame') {
          p.frames++; p.lastFrameTick = msg.tick; p.visible = msg.ships;
        }
      }));
      if (reply.type === 'welcome') {
        p.client?.close();
        p.slot = reply.slot; p.gateway = reply.copy; p.client = client; p.refused = null;
        return;
      }
      p.refused = reply.reason;
      if (reply.reason !== 'full') return;
    }
  }

  function send(p, tick, kind, shipIndex, payload) {
    const ship = kind === 'join' ? undefined : p.ships[shipIndex];
    p.sent++;
    metrics?.sent(p.id);
    hooks.onSend?.({ player: p.id, shipIndex, tick, kind, payload });
    p.client.send({ type: 'input', kind, ship, payload });
  }

  async function launch(service, id) {
    if (service === 'validator') {
      const i = validators.length + 1;
      const source = 'validator#' + id;
      const thread = new Worker(__filename, { workerData: { build82Validator: true, prefix, settings, source, cpu: validatorCpus[i - 1] } });
      const exited = new Promise(resolve => thread.once('exit', resolve));
      let stopping = false;
      validators.push({ stop() {
        if (!stopping) { stopping = true; thread.postMessage('stop'); }
        return exited;
      } });
      await new Promise((resolve, reject) => {
        thread.on('error', err => { reject(err); console.error(source, err); });
        thread.once('message', placement => { metrics.validatorCopy(source, placement); resolve(); });
      });
      return validators[i - 1];
    }
    if (service === 'gateway') {
      const bus = await make('gateway#' + id), transport = createMemoryTransport();
      const gateway = createGateway({ bus, id, transport, accounts: { verify: token => accounts.get(token) },
        visibleTo: mode === 'bots' ? visibleTo : undefined });
      transports.push(transport); gateways.push(gateway); await gateway.start();
      return gateway;
    }
    throw Error('Unsupported placement ' + service);
  }

  const scaling = [], busy = { gateway: 0, validator: 0 };
  let changing, scaleError, previousSent = 0;
  async function grow(service, desired, tick, reason, load = {}) {
    const from = service === 'gateway' ? gateways.length : validators.length;
    const room = get('copies.globalCap') - gateways.length - validators.length - admissions.length;
    const want = Math.min(desired, get('placement.maxCopies'), from + room);
    if (want <= from) return 0;
    const body = { service, want, tick, reason, metrics: load };
    const reply = await observer.request('coord.request.service.' + service,
      observer.envelope({ id: 'grow.' + service + '.' + want, body }), get('test.estimateOverheadMs') * 2);
    if (reply.body.error) throw Error(reply.body.error);
    scaling.push({ ...body, from, to: want });
    if (service === 'gateway' && reason !== 'full' && from > 0) {
      // Migrate only after welcome, without another join or changing ship ownership.
      const active = players.filter(p => p.client);
      for (let i = 0; i < active.length; i++) {
        const dest = i % gateways.length;
        if (active[i].gateway !== gateways[dest].id) await connect(active[i], dest);
      }
    }
    return want;
  }
  // [OURS - gap-fill] Sample actual client traffic over each simulation tick.
  // Sustained pressure adds capacity. One burst never triggers a default scale-up.
  function monitor(tick) {
    const sent = players.reduce((sum, p) => sum + p.sent, 0);
    const rate = (sent - previousSent) * get('test.rateWindowMs') / get('tick.ms');
    previousSent = sent;
    if (changing || hooks.stallValidators) return;
    const queue = sent - decided.size;
    const frameMs = Math.max(...gateways.map(g => g.metrics().lastFrameMs || 0));
    const requests = [];
    for (const service of ['validator', 'gateway']) {
      const copies = service === 'gateway' ? gateways.length : validators.length;
      const share = get('service.loadLimit.tickShare');
      const limit = get('test.' + service + 'InputsPerSec') * share;
      const pressure = service === 'gateway' ? frameMs > get('tick.ms') * share : queue >= get('service.loadLimit.queueDepth');
      const reason = pressure ? (service === 'gateway' ? 'frame' : 'queue') : 'input rate';
      busy[service] = pressure || rate > copies * limit ? busy[service] + 1 : 0;
      if (busy[service] < get('service.loadSustainTicks')) continue;
      busy[service] = 0;
      const desired = Math.max(copies + 1, limit ? Math.ceil(rate / limit) : copies + 1);
      requests.push(() => grow(service, desired, tick, reason, { rate, limit, queue, frameMs }));
    }
    if (requests.length) changing = (async () => {
      for (const request of requests) await request();
    })().catch(e => { scaleError = e; }).finally(() => { changing = null; });
  }
  async function settled() { await changing; if (scaleError) throw scaleError; }

  async function start() {
    observer = await make('harness#players');
    await ensureIngressStreams(observer);
    observer.subscribe('harness.roster', (env, subject, ctx) => {
      const entries = players.flatMap(p => [...p.joins.values()].map(ship => [ship, p.id]));
      ctx.respond(observer.envelope({ id: 'snapshot.' + env.id, body: { entries } }));
    });
    observer.subscribe('harness.validation', env => afterDownstream(env.body));
    unsubscribe = observer.subscribe(JOINED_SUBJECT, ({ body }) => {
      const p = byId.get(body.player);
      if (p) p.joins.set(body.requestId, body.ship);
    });
    await observer.nc.flush();
    for (let i = 1; i <= get('test.admissionCopies'); i++) {
      const bus = await make('admission#' + i);
      const service = createAdmission({ bus, copyId: 'a' + i });
      admissions.push(service); await service.start();
    }
    for (const service of ['validator', 'gateway']) {
      const initial = get('test.' + service + 'Copies');
      if (await grow(service, initial, -1, 'startup') !== initial) throw Error('Initial copies exceed placement limits');
    }
    for (let i = 0; i < count; i++) {
      const p = newPlayer(i);
      await connect(p);
      if (p.refused === 'full' && await grow('gateway', gateways.length + 1, -1, 'full')) await connect(p);
    }
    const active = players.filter(p => p.client);
    // Each connected pilot sends at least one control per tick. Place predictable
    // demand before the first frame, then react to measured pressure during play.
    const rate = active.length * get('test.rateWindowMs') / get('tick.ms');
    for (const service of ['gateway', 'validator']) {
      const limit = get('test.' + service + 'InputsPerSec') * get('service.loadLimit.tickShare');
      if (limit) await grow(service, Math.ceil(rate / limit), -1, 'connected pilots', { rate, limit });
    }
    for (const p of active) p.specs.forEach((spec, i) => send(p, -1, 'join', i, spec));
    const end = Date.now() + get('test.estimateOverheadMs') +
      Math.ceil(active.length * shipCount * get('admission.rateWindowMs') / get('admission.maxJoinsPerSec'));
    while (active.some(p => p.joins.size < shipCount || p.accepted < shipCount)) {
      const missing = active.find(p => p.rejected || p.joins.size < shipCount || p.accepted < shipCount);
      if (missing.rejected || Date.now() >= end) throw Error('Incomplete admission for ' + missing.id +
        ': ' + missing.joins.size + '/' + shipCount + ' joined, rejects ' + JSON.stringify(missing.reasons));
      await new Promise(resolve => setTimeout(resolve, get('test.loadRetryMs')));
    }
    // Join replies can race. The suffix of svc.<player>.<clientSeq> preserves the original ship order.
    const seq = key => Number(key.slice(key.lastIndexOf('.') + 1));
    for (const p of active) p.ships = [...p.joins].sort(([a], [b]) => seq(a) - seq(b)).map(([, ship]) => ship);
    previousSent = players.reduce((sum, p) => sum + p.sent, 0);
    // Break test: halt actual consumption only AFTER admission. Raw messages continue arriving via the gateway.
    if (hooks.stallValidators) await Promise.all(validators.map(v => v.stop()));
  }

  // [OURS - gap-fill] Bound gateway fan-out. Deliver the player's fleet, the
  // current target and the nearest contact per visible shard. The bot still
  // decides from its received frame, including when the locked target moves.
  function visibleTo(player, slice) {
    const p = byId.get(player);
    if (!p) return [];
    const me = p.visible.find(s => s.id === p.ships[0]) || p.specs[0];
    const seen = [];
    let nearest, best = Infinity;
    for (const ship of slice.ships) {
      if (ship.player === player || ship.id === p.target) { seen.push(ship); continue; }
      const dx = ship.x - me.x, dy = ship.y - me.y, d = dx * dx + dy * dy;
      if (d < best) { nearest = ship; best = d; }
    }
    if (nearest) seen.push(nearest);
    return seen;
  }

  function bot(p, step) {
    const me = p.visible.find(s => s.id === p.ships[0]);
    if (!me) return { fire: true };
    let enemy = p.visible.find(s => s.id === p.target);
    if (!enemy || step % get('test.botRescanTicks') === 0) {
      let best = Infinity;
      for (const s of p.visible) {
        if (s.player === p.id || p.ships.includes(s.id)) continue;
        const distance = Math.hypot(s.x - me.x, s.y - me.y);
        if (distance < best) { enemy = s; best = distance; }
      }
      p.target = enemy?.id;
    }
    if (!enemy) return { fire: true };
    const delta = Math.atan2(enemy.y - me.y, enemy.x - me.x) - me.heading;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta)), rate = get('test.ship.turnRate');
    return { steer: rate ? Math.max(-1, Math.min(1, turn / rate)) : 0, throttle: 1, fire: true };
  }

  // [OURS - gap-fill] Independent clients do not all transmit at the exact
  // tick boundary. Give each a stable phase, still one control each per tick.
  // Flush an overdue phase before the next one, preserving script order.
  let timer, pending;
  function tick(n) {
    if (pending) pending(true);
    const step = n - get('test.warmupTicks');
    if (step < 0 || step >= runTicks) return;
    if (step > 0) monitor(n);
    const rate = get('test.oneoffsPerPlayerPerMin') * get('tick.ms') / get('test.msPerMinute');
    const start = performance.now(), period = get('tick.ms');
    let index = 0;
    function transmit(p) {
      if (!p.client) return;
      // One pilot per player, remaining ships autonomous (PLY-105). The stub runs the per-ship firing
      // cadence and target mix from test.shotsPerSecond and test.crossShardFireShare in every mode.
      const controls = mode === 'bots' ? bot(p, step) : mode === 'scripted' ? p.script[step] : { fire: true };
      send(p, n, 'controls', 0, controls);
      // Open with a one-off, then space commands by elapsed simulation time without rounding the period.
      while (p.oneoffs < Math.ceil((step + 1) * rate)) {
        send(p, n, 'dodge', p.oneoffs % p.ships.length, {});
        p.oneoffs++;
      }
    }
    pending = (flush = false) => {
      clearTimeout(timer);
      while (index < players.length) {
        const delay = start + index * period / players.length - performance.now();
        if (!flush && delay >= 1) { timer = setTimeout(pending, delay); return; }
        transmit(players[index++]);
      }
      pending = null;
    };
    pending();
  }

  async function stop() {
    clearTimeout(timer);
    await changing;
    unsubscribe?.();
    await Promise.allSettled([...gateways, ...validators, ...admissions].map(s => s.stop()));
    if (!observer) return;
    for (const bucket of [get('admission.joinsBucket'), get('admission.seqBucket')]) {
      if (await observer.kvExists(bucket)) await (await observer.kv(bucket, { bindOnly: true })).destroy();
    }
    await deleteIngressStreams(observer);
  }
  const stats = () => players.map(({ client, visible, joins, specs, script, ...record }) => ({ ...record, ships: [...record.ships], reasons: { ...record.reasons } }));
  return { start, tick, stop, launch, scaling, settled, players, stats, gateways, admissions, validators };
}

module.exports = { createPlayers };
