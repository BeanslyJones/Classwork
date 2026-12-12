// AMANN ASSAULT - build 82 (step 4C), virtual players. [OURS - gap-fill] Test harness only.
// PRC-015: every request, including each ship's join, enters on the client side of a real gateway.
// Admission's roster and the validator's post-write hook are observers, never client shortcuts.
'use strict';
const { createGateway } = require('../spine/gateway.js');
const { createMemoryTransport } = require('../spine/memory-transport.js');
const { createAdmission, JOINED_SUBJECT } = require('../spine/admission.js');
const { createValidator, ensureIngressStreams, deleteIngressStreams } = require('../spine/inputs.js');

function createPlayers({ make, get, count, mode, hooks = {}, metrics, auditor }) {
  if (!['static', 'scripted', 'bots'].includes(mode)) throw Error('Unknown player mode ' + mode);
  const players = [], gateways = [], transports = [], validators = [], admissions = [];
  const byId = new Map(), accounts = new Map(), owners = new Map(), decided = new Set();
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
    unsubscribe = observer.subscribe(JOINED_SUBJECT, ({ body }) => {
      const p = byId.get(body.player);
      if (p) p.joins.set(body.requestId, body.ship);
    });
    await observer.nc.flush();
    for (let i = 1; i <= get('test.admissionCopies'); i++) {
      const bus = await make('admission#' + i);
      const service = createAdmission({ bus, copyId: 'a' + i, roster: { register: (player, ship) => owners.set(ship, player) } });
      admissions.push(service); await service.start();
    }
    for (let i = 1; i <= get('test.validatorCopies'); i++) {
      const bus = await make('validator#' + i);
      const service = createValidator({ bus, owns: (player, ship) => owners.get(ship) === player, hooks: { afterDownstream } });
      validators.push(service); await service.start();
    }
    for (let i = 1; i <= get('test.gatewayCopies'); i++) {
      const bus = await make('gateway#' + i), transport = createMemoryTransport();
      const gateway = createGateway({ bus, id: 'g' + i, transport, accounts: { verify: token => accounts.get(token) },
        nearby: mode === 'bots' ? () => true : undefined });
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

  function tick(n) {
    const step = n - get('test.warmupTicks');
    if (step < 0 || step >= runTicks) return;
    const rate = get('test.oneoffsPerPlayerPerMin') * get('tick.ms') / get('test.msPerMinute');
    for (const p of players) {
      if (!p.client) continue;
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
  }

  async function stop() {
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
