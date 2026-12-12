// AMANN ASSAULT - build 82 (step 4C), virtual players. [OURS - gap-fill] Test harness only.
// PRC-015: every request, including each ship's join, enters on the client side of a real gateway.
// Admission's roster and the validator's post-write hook are observers, never client shortcuts.
'use strict';
const { createMemoryTransport } = require('../spine/memory-transport.js');
// [OURS - gap-fill] Only the world constructs spine services. Clients use lifecycle helpers and a transport.
const { launchGateway, launchAdmission, launchValidator, preparePlayerStreams, cleanupPlayerStreams, joinedSubject } = require('./world.js');

const PERCENT = Number('100'); // percent

function createPlayers({ make, get, prefix, settings, checkPlacement, validatorCpus, count, mode, hooks = {}, metrics, auditor }) {
  if (!['static', 'scripted', 'bots'].includes(mode)) throw Error('Unknown player mode ' + mode);
  const players = [], gateways = [], transports = [], validators = [], admissions = [];
  const byId = new Map(), accounts = new Map(), decided = new Set();
  const shipCount = get('test.shipsPerPlayer'), runTicks = get('test.ticks');
  const busyCount = Math.round(count * get('test.pctInOneArea') / PERCENT);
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
    const copy = validators.find(c => c.source === info.source);
    if (copy) copy.inputs++;
    if (rejected) {
      p.rejected++;
      p.reasons[rejected.reason] = (p.reasons[rejected.reason] || 0) + 1;
      return;
    }
    p.accepted++;
    hooks.onAccepted?.({ player: p.id, clientSeq: input.clientSeq, kind: input.kind,
      payload: input.payload, shipIndex: input.kind === 'join' ? undefined : p.ships.indexOf(input.ship) });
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
    gateways.find(c => c.id === p.gateway).inputs++;
    metrics?.sent(p.id);
    hooks.onSend?.({ player: p.id, shipIndex, tick, kind, payload });
    p.client.send({ type: 'input', kind, ship, payload });
  }

  const startup = {};
  async function launch(service, id) {
    const started = performance.now(), first = !Object.hasOwn(startup, service);
    if (first) startup[service] = null;
    let copy;
    if (service === 'validator') {
      const source = 'validator#' + id;
      const cpu = validatorCpus.find(cpu => !validators.some(c => c.cpu === cpu));
      copy = { id, source, cpu, inputs: 0 };
      validators.push(copy);
      const handle = await launchValidator({ prefix, settings, source, cpu, capture: !!hooks.onAccepted },
        placement => { checkPlacement(placement); metrics.validatorCopy(source, placement); });
      copy.stop = handle.stop;
    } else if (service === 'gateway') {
      const bus = await make('gateway#' + id), transport = createMemoryTransport();
      copy = await launchGateway({ bus, id, transport, accounts: { verify: token => accounts.get(token) },
        visibleTo: mode === 'bots' ? visibleTo : undefined });
      copy.inputs = 0;
      transports.push(transport); gateways.push(copy);
    } else throw Error('Unsupported placement ' + service);
    if (first) startup[service] = (performance.now() - started) / get('test.rateWindowMs');
    return copy;
  }

  // [OURS - gap-fill] Drain exactly the copy the coordinator selects, even if two started together.
  async function retire(service, id) {
    const group = service === 'gateway' ? gateways : validators;
    const index = group.findIndex(c => c.id === id);
    if (index < 0 || group.length <= 1) throw Error('Cannot retire ' + id);
    if (service === 'gateway') {
      const occupancy = gateways.map(c => players.filter(p => p.gateway === c.id).length);
      occupancy[index] = Infinity;
      for (const p of players) if (p.gateway === id) {
        const destination = occupancy.indexOf(Math.min(...occupancy));
        await connect(p, destination);
        if (p.gateway === id) throw Error('Drain failed for ' + p.id + ' on ' + id);
        occupancy[destination]++;
      }
      transports.splice(index, 1);
    }
    const [copy] = group.splice(index, 1);
    await copy.stop();
  }

  // ARC-096. [OURS - gap-fill] A placement request is fulfilled by the coordinator, not by
  // the monitor. Only report completed changes. Startup and optional prediction are pre-run events.
  const scaling = [], history = [], states = { gateway: {}, validator: {} };
  let changing, scaleError;
  async function resize(service, desired, tick, reason, load = {}) {
    const from = service === 'gateway' ? gateways.length : validators.length;
    const room = get('copies.globalCap') - gateways.length - validators.length - admissions.length;
    const want = Math.min(desired, get('placement.maxCopies'), get('scale.maxCopies'), from + room);
    if (want === from || want < 1 || (want < from && reason !== 'down')) return 0;
    const body = { service, want, tick, reason, metrics: load };
    const reply = await observer.request('coord.request.service.' + service,
      observer.envelope({ id: 'resize.' + service + '.' + want + '.' + tick, body }), get('test.estimateOverheadMs') * 2);
    if (reply.body.error) throw Error(reply.body.error);
    if (service === 'gateway' && reason !== 'full' && from > 0 && want > from) {
      // Migrate only after welcome, without another join or changing ship ownership.
      const active = players.filter(p => p.client);
      for (let i = 0; i < active.length; i++) {
        const dest = i % gateways.length;
        if (active[i].gateway !== gateways[dest].id) await connect(active[i], dest);
      }
    }
    scaling.push({ type: service, service, tick, reason, from, to: want, ...load });
    return want;
  }

  // [OURS - gap-fill] Measure elapsed seconds on the monotonic clock, starting after admission.
  // Keep two windows of counters to compare the current and previous rolling rates. Before
  // enough history exists use the observed duration and the initial zero-traffic baseline.
  function monitor(tick, step) {
    if (!get('test.scalingEnabled') || hooks.stallValidators) return;
    const now = performance.now() / get('test.rateWindowMs'), window = get('scale.rateWindowSec');
    const sent = players.reduce((sum, p) => sum + p.sent, 0);
    const totals = new Map([...gateways, ...validators].map(c => [c.id, c.inputs]));
    history.push({ now, sent, totals });
    while (history.length > 1 && history[1].now <= now - 2 * window) history.shift();
    if (!step || changing) return;
    // Track sustained demand on every tick. Only make placement decisions
    // at sample boundaries. A brief dip between samples resets the timer.
    const sample = step % get('test.scaleSampleTicks') === 0;
    const prior = history.findLast(s => s.now <= now - window) || history[0];
    const earlier = history.findLast(s => s.now <= prior.now - window) || history[0];
    const elapsed = now - prior.now;
    if (elapsed <= 0) return;
    // Both tiers receive the same offered demand. Do not hide a validator backlog by
    // substituting completed work for incoming rate. Check each copy's counters for downscale.
    const rate = (sent - prior.sent) / elapsed;
    const previous = prior === earlier ? 0 : (prior.sent - earlier.sent) / (prior.now - earlier.now);
    const fillRate = (rate - previous) / elapsed;
    const requests = [];
    for (const service of ['validator', 'gateway']) {
      const copies = service === 'gateway' ? gateways : validators, state = states[service];
      const perCopy = get('test.' + service + 'InputsPerSec'), capacity = perCopy * copies.length;
      const loadShare = rate / capacity, timeToFull = fillRate > 0 ? Math.max(0, capacity - rate) / fillRate : Infinity;
      const startSeconds = startup[service] ?? get('scale.startGuessSec');
      const leadSeconds = startSeconds * get('scale.safetyFactor');
      const load = { rate, fillRate, capacity, loadShare, timeToFull: Number.isFinite(timeToFull) ? timeToFull : 'infinite',
        startSeconds, leadSeconds };
      const need = loadShare >= get('scale.maxShare') ? 'share' : timeToFull < leadSeconds ? 'time-to-full' : null;
      const low = copies.every(c => (c.inputs - (prior.totals.get(c.id) || 0)) / elapsed < perCopy * get('scale.downShare'));
      state.busySince = need && loadShare >= get('scale.minShare') ? state.busySince ?? tick : null;
      state.idleSince = low ? state.idleSince ?? now : null;
      const grow = state.busySince != null && tick - state.busySince + 1 >= get('service.loadSustainTicks');
      const canDrain = service !== 'gateway' || players.filter(p => p.client).length <= (copies.length - 1) * get('gateway.maxPlayersPerCopy');
      const shrink = copies.length > 1 && canDrain && state.idleSince != null && now - state.idleSince >= get('scale.downSeconds');
      if (!sample || (!grow && !shrink)) continue;
      const target = copies.length + (grow ? 1 : -1);
      requests.push(async () => {
        if (await resize(service, target, tick, grow ? need : 'down', load)) {
          state.busySince = state.idleSince = null;
        }
      });
    }
    if (requests.length) changing = (async () => {
      for (const request of requests) await request();
    })().catch(e => { scaleError = e; }).finally(() => { changing = null; });
  }
  async function settled() { await changing; if (scaleError) throw scaleError; }

  async function start() {
    observer = await make('harness#players');
    await preparePlayerStreams(observer);
    observer.subscribe('harness.roster', (env, subject, ctx) => {
      const entries = players.flatMap(p => [...p.joins.values()].map(ship => [ship, p.id]));
      ctx.respond(observer.envelope({ id: 'snapshot.' + env.id, body: { entries } }));
    });
    observer.subscribe('harness.validation', env => afterDownstream(env.body));
    unsubscribe = observer.subscribe(joinedSubject, ({ body }) => {
      const p = byId.get(body.player);
      if (p) p.joins.set(body.requestId, body.ship);
    });
    await observer.nc.flush();
    for (let i = 1; i <= get('test.admissionCopies'); i++) {
      const bus = await make('admission#' + i);
      admissions.push(await launchAdmission({ bus, copyId: 'a' + i }));
    }
    for (const service of ['validator', 'gateway']) {
      const initial = get('test.' + service + 'Copies');
      if (await resize(service, initial, -1, 'startup') !== initial) throw Error('Initial copies exceed placement limits');
    }
    for (let i = 0; i < count; i++) {
      const p = newPlayer(i);
      await connect(p);
      if (get('test.preStartCopies') && p.refused === 'full' && await resize('gateway', gateways.length + 1, -1, 'full')) await connect(p);
    }
    const active = players.filter(p => p.client);
    // Each connected pilot sends at least one control per tick. Place predictable
    // demand before the first frame, then react to measured pressure during play.
    if (get('test.preStartCopies')) {
      const rate = active.length * get('test.rateWindowMs') / get('tick.ms');
      for (const service of ['gateway', 'validator']) {
        const limit = get('test.' + service + 'InputsPerSec') * get('service.loadLimit.tickShare');
        if (limit) await resize(service, Math.ceil(rate / limit), -1, 'connected pilots', { rate, limit });
      }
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
    monitor(n, step);
    // [OURS - gap-fill] Test 83.5 ramps real client traffic and then leaves connected pilots idle.
    const active = hooks.activeCount?.(step) ?? players.length;
    const rate = get('test.oneoffsPerPlayerPerMin') * get('tick.ms') / get('test.msPerMinute');
    const start = performance.now(), period = get('tick.ms');
    let index = 0;
    function transmit(p) {
      if (!p.client || p.index >= active) return;
      // One pilot per player, remaining ships autonomous (PLY-105). The stub runs the per-ship firing
      // cadence and target mix from test.shotsPerSecond and test.crossShardFireShare in every mode.
      const controls = mode === 'bots' ? bot(p, step) : mode === 'scripted' ? p.script[step] : { fire: true };
      send(p, n, 'controls', 0, controls);
      // [OURS - gap-fill] Distribute the first dodge over the available slack,
      // preserving each pilot's total and the full period between commands.
      const slack = runTicks * rate - Math.max(0, Math.ceil(runTicks * rate) - 1);
      const phase = slack * p.index / players.length;
      while (p.oneoffs < Math.ceil((step + 1) * rate - phase)) {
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
    await cleanupPlayerStreams(observer);
  }
  const stats = () => players.map(({ client, visible, joins, specs, script, ...record }) => ({ ...record, ships: [...record.ships], reasons: { ...record.reasons } }));
  return { start, tick, stop, launch, retire, scaling, settled, players, stats, gateways, admissions, validators };
}

module.exports = { createPlayers };
