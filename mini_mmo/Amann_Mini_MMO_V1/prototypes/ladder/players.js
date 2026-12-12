// Build 82 (4C) [OURS - gap-fill]. Ladder clients use the Build 78 public
// gateway protocol over memory transport. Account and roster fixtures live here.
'use strict';

const { setTimeout: delay } = require('node:timers/promises');
const { connectBus } = require('../shared/bus-nats');
const { createSpineBus } = require('../spine/bus');
const { createMemoryTransport } = require('../spine/memory-transport');
const { createGateway } = require('../spine/gateway');
const { createAdmission, JOINED_SUBJECT } = require('../spine/admission');
const { createValidator, ensureIngressStreams, deleteIngressStreams } = require('../spine/inputs');
const { URL } = require('../harness/world');
const { gatewayBus, admissionBus } = require('./gateway-adapter');

const MODES = ['static', 'scripted', 'bots'];
const FULL_TURN = Math.PI + Math.PI;

function createRoster() {
  const owners = new Map();
  return {
    register(player, ship) {
      const current = owners.get(ship);
      if (current !== undefined && current !== player) throw new Error('ship ' + ship + ' already belongs to ' + current);
      owners.set(ship, player);
    },
    owns(player, ship) { return owners.get(ship) === player; },
  };
}

function scripted(tick, playerIndex, shipIndex, controlMax, cadence) {
  const angle = (Math.floor(tick / cadence) + playerIndex + shipIndex) % FULL_TURN;
  return { throttle: controlMax, steer: Math.sin(angle) * controlMax };
}

function bot(frame, ship, ownership, controlMax) {
  const own = frame?.ships.find(candidate => candidate.id === ship);
  if (!own) return null;
  let target, distance = Infinity;
  for (const candidate of frame.ships) {
    if (ownership.has(candidate.id)) continue;
    const next = Math.hypot(candidate.x - own.x, candidate.y - own.y);
    if (next < distance || (next === distance && candidate.id < target?.id)) {
      target = candidate;
      distance = next;
    }
  }
  if (!target || !distance) return { throttle: controlMax, steer: controlMax };
  const angle = Math.atan2(target.y - own.y, target.x - own.x) - own.heading;
  return { throttle: controlMax, steer: Math.sin(angle) * controlMax };
}

async function createPlayers(world, config) {
  const { players, shipsPerPlayer, mode } = config;
  if (!MODES.includes(mode) || !Number.isSafeInteger(players) || players < 1 ||
      !Number.isSafeInteger(shipsPerPlayer) || shipsPerPlayer < 1) throw new Error('invalid ladder player configuration');

  const get = world.get;
  const gatewayCount = config.gatewayCopies ?? Math.max(get('placement.gateway.copies'), Math.ceil(players / get('gateway.maxPlayersPerCopy')));
  const validatorCount = config.validatorCopies ?? Math.max(1, get('placement.validator.copies'));
  const admissionCount = config.admissionCopies ?? Math.max(1, get('placement.admission.copies'));
  if (![gatewayCount, validatorCount, admissionCount].every(count => Number.isSafeInteger(count) && count >= 1) ||
      gatewayCount * get('gateway.maxPlayersPerCopy') < players) throw new Error('insufficient ladder service copies or gateway capacity');
  const expected = players * shipsPerPlayer;
  const clustered = Math.round(players * (config.inOneAreaShare ?? 1));
  const tickMs = get('tick.ms');
  const cadence = config.inputEveryTicks ?? Math.max(1, Math.ceil(get('validator.rateWindowMs') / get('validator.maxInputsPerSec') / tickMs));
  const frameCadence = Math.max(1, Math.round(get('gateway.frameWindowMs') / get('gateway.frameHz') / tickMs));
  const roster = createRoster();
  const identities = new Map(), clients = new Map(), connections = [], gateways = [], validators = [], admissions = [];
  const seenRequests = new Set();
  let welcomed = 0, joined = 0, inputsSent = 0, frameShipsSeen = 0, badClientMessages = 0;
  let active = false, stopped = false;
  let unsubscribeJoined;
  const admin = world.buses.admin;
  const joinWait = config.joinTimeoutMs ?? get('test.estimateOverheadMs') +
    Math.ceil(expected * get('admission.rateWindowMs') / get('admission.maxJoinsPerSec') / admissionCount);
  let random = get('test.seed') >>> 0;
  function rand() {
    random = (Math.imul(random, get('test.rngMult')) + get('test.rngInc')) >>> 0;
    return random / get('test.rngModulus');
  }

  async function bus(source) {
    const raw = await connectBus(URL, { prefix: 'harness-legacy' });
    const copyBus = createSpineBus({ bus: raw, prefix: world.prefix, registry: world.registry, source });
    connections.push({ raw, bus: copyBus });
    return world.injector.wrap(copyBus, source);
  }

  function accepted({ env, input, rejected }) {
    if (rejected) return;
    if (input.kind === 'controls') world.auditor.inputAccepted({ slot: env.slot, ship: input.ship, seq: input.clientSeq });
    if (input.kind === 'dodge') world.auditor.oneoffAccepted({ id: 'oo.' + input.player + '.' + input.clientSeq, slot: env.slot, ship: input.ship });
  }

  function announce(env) {
    const record = env.body;
    const client = clients.get(record?.player);
    if (!client || !roster.owns(record.player, record.ship) || seenRequests.has(record.requestId)) return;
    seenRequests.add(record.requestId);
    client.ships.set(record.ship, record.applyAtTick);
    joined++;
    world.auditor.packetSent({ id: 'add.' + record.requestId, slot: record.slot, ship: record.ship, applyAtTick: record.applyAtTick, kind: 'add-ship' });
  }

  const accounts = { verify: async token => identities.has(token) ? { player: identities.get(token) } : null };

  async function waitFor(done, description) {
    const until = Date.now() + joinWait;
    while (!done()) {
      if (badClientMessages || stopped || Date.now() >= until) throw new Error('ladder ' + description + ' incomplete (' + welcomed + '/' + players + ' welcomed; ' + joined + '/' + expected + ' admitted; ' + badClientMessages + ' client errors)');
      await delay(get('test.loadRetryMs'));
    }
  }

  async function join() {
    if (active || stopped) throw new Error('ladder ingress can only be started once');
    active = true;
    try {
      await ensureIngressStreams(admin);
      unsubscribeJoined = admin.subscribe(JOINED_SUBJECT, announce);
      await admin.nc.flush();
      for (let i = 0; i < validatorCount; i++) {
        const id = 'v' + i;
        const copyBus = await bus('validator#' + id);
        const service = createValidator({ bus: copyBus, id, owns: roster.owns, hooks: { afterDownstream: accepted } });
        validators.push({ id, service, bus: copyBus });
        await service.start();
      }
      for (let i = 0; i < admissionCount; i++) {
        const id = 'a' + i;
        const copyBus = await bus('admission#' + id);
        const service = createAdmission({ bus: admissionBus(copyBus), copyId: id, roster });
        admissions.push({ id, service, bus: copyBus });
        await service.start();
      }
      for (let i = 0; i < gatewayCount; i++) {
        const id = 'g' + i;
        const transport = createMemoryTransport();
        const copyBus = await bus('gateway#' + id);
        const service = createGateway({ bus: gatewayBus(copyBus, world.auditor.view), id, accounts, transport, manualFrames: true });
        gateways.push({ id, service, bus: copyBus, transport });
        await service.start();
      }
      for (let i = 0; i < players; i++) {
        const player = 'ladder-player-' + i;
        const token = 'ladder-token-' + i;
        identities.set(token, player);
        const conn = gateways[i % gateways.length].transport.connect({ token });
        const client = { index: i, conn, ships: new Map(), frame: null, nextInput: 0 };
        clients.set(player, client);
        conn.onReceive(message => {
          if (message.type === 'welcome' && message.player === player) welcomed++;
          else if (message.type === 'frame') {
            client.frame = message;
            if (!client.sawOwn && message.ships.some(ship => client.ships.has(ship.id))) client.sawOwn = true;
            frameShipsSeen += message.ships.length;
          } else badClientMessages++;
          // Memory transport exposes its receive log. Retain the live frame
          // on the client without archiving every frame at every ladder step.
          conn.received.length = 0;
        });
      }
      await waitFor(() => welcomed === players, 'authentication');
      const spread = get('test.ship.spawnSpread');
      for (const { conn, index } of clients.values()) {
        const inArea = index < clustered;
        for (let s = 0; s < shipsPerPlayer; s++) {
          const x = inArea ? 0 : (rand() + rand() - 1) * spread;
          const y = inArea ? 0 : (rand() + rand() - 1) * spread;
          conn.send({ type: 'input', kind: 'join', payload: { x, y, heading: rand() * FULL_TURN, bot: mode === 'bots' } });
        }
      }
      await waitFor(() => joined === expected, 'admission');
    } catch (error) {
      await stop();
      throw error;
    }
  }

  function tick(n) {
    if (joined !== expected || stopped) return;
    if (n % frameCadence === 0) for (const { service } of gateways) service.frameNow();
    if (mode === 'static') return;
    const max = get('validator.controlMax');
    for (const client of clients.values()) {
      if ((n + client.index) % cadence !== 0) continue;
      const ships = [...client.ships.keys()];
      const shipIndex = client.nextInput++ % ships.length;
      const ship = ships[shipIndex];
      if (n < client.ships.get(ship)) continue;
      const payload = mode === 'bots' ? bot(client.frame, ship, client.ships, max) : scripted(n, client.index, shipIndex, max, cadence);
      if (!payload) continue;
      const oneoffEvery = get('test.oneoffEveryTicks');
      const dodge = mode === 'scripted' && oneoffEvery > 0 && (client.nextInput + client.index) % oneoffEvery === 0;
      client.conn.send({ type: 'input', kind: dodge ? 'dodge' : 'controls', ship, payload: dodge ? {} : payload });
      client.sent = true;
      inputsSent++;
    }
  }

  function stats() {
    const copies = list => list.map(({ id, service, bus: copyBus }) => ({ id, ...service.metrics(), bus: copyBus.metrics() }));
    return { players, ships: expected, welcomed, joined, inputsSent, frameShipsSeen, badClientMessages,
      clientsSeeingOwnShip: [...clients.values()].filter(c => c.sawOwn).length,
      clientsSending: [...clients.values()].filter(c => c.sent).length,
      gateways: copies(gateways), validators: copies(validators), admissions: copies(admissions) };
  }

  async function stop() {
    if (stopped) return;
    stopped = true;
    if (unsubscribeJoined) unsubscribeJoined();
    for (const list of [gateways, validators, admissions]) await Promise.allSettled(list.map(({ service }) => service.stop()));
    if (active) {
      await deleteIngressStreams(admin).catch(() => {});
      for (const setting of ['admission.joinsBucket', 'admission.seqBucket']) {
        const name = get(setting);
        try { if (await admin.kvExists(name)) await (await admin.kv(name, { bindOnly: true })).destroy(); } catch (_) {}
      }
    }
    await Promise.allSettled(connections.map(async connection => {
      await connection.bus.close();
      await connection.raw.close();
    }));
  }

  return { join, tick, stats, stop };
}

module.exports = { createPlayers };
