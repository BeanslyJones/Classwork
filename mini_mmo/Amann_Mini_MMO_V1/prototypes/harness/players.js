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

  async function connect(p) {
    const token = hooks.badToken?.(p.index) ? 'invalid' : 'token-' + p.id;
    for (let i = 0; i < transports.length; i++) {
      const client = transports[(p.index + i) % transports.length].connect({ token });
      const reply = await new Promise(resolve => client.onReceive(msg => {
        client.received.length = 0; // stream frames, don't retain a second copy of the run
        if (msg.type === 'welcome' || msg.type === 'refused') resolve(msg);
        if (msg.type === 'frame') {
          p.frames++; p.lastFrameTick = msg.tick; p.visible = msg.ships;
        }
      }));
      if (reply.type === 'welcome') {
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

  async function start() {
    observer = await make('harness#players');
    await ensureIngressStreams(observer);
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
    for (let i = 1; i <= get('test.validatorCopies'); i++) {
      const source = 'validator#' + i;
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
    }
    for (let i = 1; i <= get('test.gatewayCopies'); i++) {
      const bus = await make('gateway#' + i), transport = createMemoryTransport();
      const gateway = createGateway({ bus, id: 'g' + i, transport, accounts: { verify: token => accounts.get(token) },
        visibleTo: mode === 'bots' ? visibleTo : undefined });
      transports.push(transport); gateways.push(gateway); await gateway.start();
    }
    for (let i = 0; i < count; i++) await connect(newPlayer(i));
    const active = players.filter(p => p.client);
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
    unsubscribe?.();
    await Promise.allSettled([...gateways, ...validators, ...admissions].map(s => s.stop()));
    if (!observer) return;
    for (const bucket of [get('admission.joinsBucket'), get('admission.seqBucket')]) {
      if (await observer.kvExists(bucket)) await (await observer.kv(bucket, { bindOnly: true })).destroy();
    }
    await deleteIngressStreams(observer);
  }
  const stats = () => players.map(({ client, visible, joins, specs, script, ...record }) => ({ ...record, ships: [...record.ships], reasons: { ...record.reasons } }));
  return { start, tick, stop, players, stats, gateways, admissions, validators };
}

module.exports = { createPlayers };
