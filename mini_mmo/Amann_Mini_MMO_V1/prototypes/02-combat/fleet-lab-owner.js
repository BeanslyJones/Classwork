'use strict';

const { randomUUID } = require('node:crypto');
const { validate, PRESETS, BLOCKS } = require('./modules/fleet-blocks.js');
const { MODES, SalvageRun } = require('./modules/fleet-salvage.js');
const Equipment = require('./modules/fleet-equipment.js');

const MAX_SESSIONS = 16;
const SESSION_LEASE_MS = 30000;
const SALVAGE_COMMANDS = new Set(['slow', 'fast', 'drone', 'extract', 'restart']);
const TARGET = { size: 'small', signature: 0.72, contents: 'dense mineral core and intact salvage' };

function equipment(m) {
  const modes = { hauler: 'hauler', cutter: 'cutter' };
  if (!Object.hasOwn(PRESETS, m.craft) || (modes[m.craft] || 'drone') !== m.mode || !Object.hasOwn(MODES, m.mode))
    throw Error('Unknown craft or salvage mode');
  const selections = [[Equipment.ZONES, m.zoneId], [Equipment.SCANNERS, m.scannerId],
    [Equipment.CUTTERS, m.cutterId], [Equipment.ENGINES, m.engineId], [Equipment.WEAPONS, m.weaponId]];
  if (!selections.every(([options, id]) => typeof id === 'string' && Object.hasOwn(options, id)))
    throw Error('Invalid salvage equipment selection');
  const nodes = m.blueprint?.nodes;
  if (!Array.isArray(nodes) || !nodes.length || nodes.length > 32 || !nodes.every(n => n && typeof n.id === 'string' && Object.hasOwn(BLOCKS, n.type))
    || !validate({ nodes, hangarSlots: PRESETS[m.craft].hangarSlots || 0 }).ok) throw Error('Invalid craft assembly');
  const has = type => nodes.some(node => node.type === type);
  return { zoneId: m.zoneId, scannerId: m.scannerId, cutterId: m.cutterId, engineId: m.engineId, weaponId: m.weaponId,
    hasScanner: has('scanner'), hasCutter: has('cutter'), hasClamp: has('clamp'), hasTurret: has('turret'), hasDrone: has('drone') };
}

function createFleetLabOwner(bus, shard, hooks, clock = Date.now) {
  const sessions = new Map();
  let nextId = -1, last = clock();
  const environment = {
    weatherAt: (x, y) => hooks()?.sample(x, y),
    onCut: (x, y) => hooks()?.disturb(x, y, 0.08),
  };

  function configure(session, request) {
    const gear = equipment(request);
    if (session.craft !== request.craft) {
      const run = new SalvageRun(request.mode, 1, environment);
      run.configureEquipment(gear);
      session.run = run;
      session.craft = request.craft;
    } else session.run.configureEquipment(gear);
  }

  function handle(request) {
    if (!request || !hooks()) throw Error('Start the two-worker game before opening live salvage');
    if (request.action === 'open') {
      if (sessions.size >= MAX_SESSIONS) throw Error('This ship worker has no open salvage sessions');
      const session = { id: nextId--, expires: clock() + SESSION_LEASE_MS };
      configure(session, request);
      const token = randomUUID();
      sessions.set(token, session);
      return { token, snapshot: session.run.snapshot() };
    }
    const session = sessions.get(request.token);
    if (!session || session.expires <= clock()) throw Error('Live salvage session expired');
    session.expires = clock() + SESSION_LEASE_MS;
    const run = session.run;
    let result;
    switch (request.action) {
      case 'state': session.paused = request.paused === true; break;
      case 'close': sessions.delete(request.token); return {};
      case 'configure': configure(session, request); break;
      case 'command':
        if (!SALVAGE_COMMANDS.has(request.command)) throw Error('Unknown salvage command');
        if (request.command === 'restart') {
          const gear = run.equipment;
          result = run.command(request.command);
          run.configureEquipment(gear);
        } else result = run.command(request.command);
        break;
      case 'scan':
        if (run.phase !== 'salvage') throw Error('Scans are available during salvage');
        result = run.scan({ hasScanner: true, target: { ...TARGET, distance: Math.hypot(run.x, run.y) } });
        break;
      case 'fire':
        if (run.phase !== 'salvage' || !Object.hasOwn(Equipment.ZONES, request.targetZone)) throw Error('Invalid test shot');
        result = run.fireTest({ hasWeapon: true, targetZone: request.targetZone });
        break;
      default: throw Error('Unknown salvage action');
    }
    return { snapshot: session.run.snapshot(), result };
  }

  const off = bus.subscribe('fleet.lab.' + shard, (request, _s, reply) => {
    if (!reply) return;
    try { bus.publish(reply, { ok: true, ...handle(request) }); }
    catch (error) { bus.publish(reply, { ok: false, error: error.message }); }
  });

  function active(session) {
    return !session.paused && (session.run.phase === 'salvage' || session.run.phase === 'extracting');
  }

  return {
    advance() {
      const now = clock(), dt = (now - last) / 1000;
      last = now;
      for (const [key, session] of sessions) {
        if (session.expires <= now) sessions.delete(key);
        else if (active(session)) session.run.step(dt);
      }
    },
    interests() {
      const ships = [];
      for (const session of sessions.values()) {
        if (!active(session)) continue;
        const run = session.run;
        ships.push({ id: session.id, x: run.x, y: run.y, state: 'alive',
          vx: -Math.sin(run.theta) * run.speed, vy: Math.cos(run.theta) * run.speed });
      }
      return ships;
    },
    stop() { off(); sessions.clear(); },
  };
}

module.exports = { createFleetLabOwner };
