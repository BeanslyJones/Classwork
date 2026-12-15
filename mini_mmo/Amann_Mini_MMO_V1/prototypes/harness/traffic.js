// AMANN ASSAULT - build 80 (step 4A): the hand-off harness, the TRAFFIC.  [OURS - gap-fill] A TEST TOOL: never shipped.
//
// What admission, the validator and helper services would send to the workers, in the shapes the step 3 spine defines, and what the auditor must be told:
//   add-ship / remove-ship / ammo   change packets on `changes` (subject change.<slot>), a unique id from the source event, applyAtTick = tick + test.admitLeadTicks
//                                   (publishChange of spine/changes.js; admission sends "add ship" the same way, HB 4.2 and 4.4)
//   level inputs                    the inputs store, key <slot>.<ship>, value { seq, controls, player }, the latest input wins (HB 4.2)
//   one-off commands                the stream inputs_oneoff, subject inputs.oneoff.<slot>, id from player and clientSeq (HB 4.2)
// The gateway, raw-inputs stream and validator in front of the inputs store are NOT here: they are build 82 (virtual players). The harness writes where the
// validator writes. After every write that succeeded it calls the auditor (packetSent, inputAccepted, oneoffAccepted).
// A player's ships share one slot: the slot comes from the real hash (maps.slotOf); the traffic searches for a player id that lands in the slot it wants.
'use strict';
const { createMaps } = require('../spine/maps.js');
const { publishChange } = require('../spine/changes.js');
const { openInputsStore, keyOf } = require('../spine/inputs.js');
const { subjectFor } = require('../spine/streams.js');
const { TICK_SUBJECT } = require('../spine/conductor.js');
const { createMapView } = require('./map-view.js');

function createTraffic(opts) {
  const bus = opts.bus, auditor = opts.auditor, g = bus.setting, settings = { get: g };
  const maps = opts.maps || createMaps({ bus }), view = createMapView({ bus, maps });
  const source = 'admission#1';
  let rngState = g('test.seed') >>> 0, running = false, tick = -1, shipSeq = 0, packetSeq = 0, clientSeq = 0, kv = null, stopSub = null, startedAt = -1;
  const rand = () => { rngState = (Math.imul(rngState, g('test.rngMult')) + g('test.rngInc')) >>> 0; return rngState / g('test.rngModulus'); };
  const pick = list => list[Math.floor(rand() * list.length)];
  const ships = new Map();       // id -> { slot, player, addTick, removed, seq }
  const playerOf = new Map();    // slot -> a player id whose hash lands in it
  const inflight = new Set();
  const stats = { admitted: 0, removed: 0, ammo: 0, inputs: 0, oneoffs: 0, errors: 0 };
  const track = p => { inflight.add(p); p.then(() => inflight.delete(p), e => { inflight.delete(p); stats.errors++; console.error('harness traffic error:', e); }); return p; };

  function playerForSlot(slot) {
    if (!playerOf.has(slot)) {
      const limit = g('test.playerSearchLimit');
      for (let k = 0; k < limit; k++) { const p = 'p' + k; const s = maps.slotOf(p); if (!playerOf.has(s)) playerOf.set(s, p); if (playerOf.has(slot)) break; }
      if (!playerOf.has(slot)) throw new Error('no player id lands in slot ' + slot + ' within test.playerSearchLimit');
    }
    return playerOf.get(slot);
  }
  async function sendChange(slot, ship, kind, change, applyAtTick, id) {
    await publishChange(bus, { id, source, seq: ++packetSeq, slot, ship, applyAtTick, tick, change: Object.assign({ kind }, change) });
    auditor.packetSent({ id, slot, ship, applyAtTick, kind });
  }
  const dueTick = () => tick + g('test.admitLeadTicks');
  function admit(slot, due) {
    const ship = 's' + (++shipSeq), player = playerForSlot(slot), spread = g('test.ship.spawnSpread');
    const rec = { slot, player, addTick: due === undefined ? dueTick() : due, removed: false, seq: 0, ship };
    ships.set(ship, rec); stats.admitted++;
    return track(sendChange(slot, ship, 'add-ship', { player, x: (rand() * 2 - 1) * spread, y: (rand() * 2 - 1) * spread, heading: rand() }, rec.addTick, 'add.' + ship));
  }
  const settled = () => Array.from(ships.values()).filter(s => !s.removed && s.addTick <= tick);
  function remove() {
    const list = settled(); if (list.length < g('test.keepMinShips')) return;
    return removeShip(pick(list), dueTick());
  }
  function removeShip(s, due) { s.removed = true; stats.removed++; return track(sendChange(s.slot, s.ship, 'remove-ship', {}, due, 'rm.' + s.ship)); }
  function ammo() { const list = settled(); if (!list.length) return; const s = pick(list); stats.ammo++; return track(sendChange(s.slot, s.ship, 'ammo', { rounds: g('test.ammoPacketRounds') }, dueTick(), 'ammo.' + (++packetSeq))); }
  function level(s) {
    const value = { seq: ++s.seq, controls: { steer: rand() * 2 - 1, throttle: rand() }, player: s.player };
    stats.inputs++;
    return track(kv.put(keyOf(s.slot, s.ship), value).then(() => auditor.inputAccepted({ slot: s.slot, ship: s.ship, seq: value.seq })));
  }
  function oneoff(s) {
    const seq = ++clientSeq, id = 'oo.' + s.player + '.' + seq;
    const env = bus.envelope({ id, source: 'validator#1', slot: s.slot, ship: s.ship, body: { player: s.player, kind: 'dodge', payload: {}, clientSeq: seq } });
    stats.oneoffs++;
    return track(bus.publishDurable(subjectFor('oneOffs', s.slot, settings), env, { msgId: id }).then(() => auditor.oneoffAccepted({ id, slot: s.slot, ship: s.ship })));
  }
  const every = (n, k) => k > 0 && (n - startedAt) % k === 0;
  function onTick(n) {
    tick = Math.max(tick, n);
    if (!running || n === startedAt) return;
    if (every(n, g('test.admitEveryTicks'))) admit(Math.floor(rand() * g('slots.count')));
    if (every(n, g('test.removeEveryTicks'))) remove();
    if (every(n, g('test.packetEveryTicks'))) ammo();
    if (every(n, g('test.oneoffEveryTicks'))) { const list = settled(); if (list.length) oneoff(pick(list)); }
    for (let i = 0; i < g('test.inputsPerTick'); i++) { const list = settled(); if (list.length) level(pick(list)); }
  }

  // Work that lands exactly on a hand-off (HB 10.4 check 4 "across moves"): for each slot, a change packet due the tick before, at and after `at`,
  // a one-off command and a level input, all for one settled ship of the slot. The scenarios call it right after they ask for a move.
  async function aroundTick(slots, at) {
    for (const slot of slots) {
      const s = settled().find(x => x.slot === slot); if (!s) continue;
      for (const d of [-1, 0, 1]) { stats.ammo++; track(sendChange(slot, s.ship, 'ammo', { rounds: g('test.ammoPacketRounds') }, at + d, 'ammo.' + (++packetSeq))); }
      oneoff(s); level(s);
    }
    await Promise.all(Array.from(inflight));
  }
  // Lasting effects due exactly at tick `at` (a fault scenario kills a worker in that tick): in each slot one ship joins (a journal entry) and one settled ship leaves (a custody move).
  async function effectsAt(slots, at) {
    for (const slot of slots) { admit(slot, at); const s = settled().find(x => x.slot === slot && x.addTick < at); if (s) removeShip(s, at); }
    await Promise.all(Array.from(inflight));
  }
  async function start(firstTick) {
    kv = await openInputsStore(bus); await view.start();
    stopSub = bus.subscribe(TICK_SUBJECT, env => { if (env.body && Number.isInteger(env.body.tick)) onTick(env.body.tick); });
    tick = firstTick; startedAt = firstTick;
    let slots = []; const place = g('test.shipPlacement'), all = g('slots.count');
    if (place === 'spread') for (let s = 0; s < all; s++) slots.push(s);
    else { await view.refresh(); const v = view.latestVersion(); slots = view.slotsOwnedBy(v, place); if (!slots.length) throw new Error('test.shipPlacement ' + place + ' owns no slot'); }
    for (let i = 0; i < g('test.ships'); i++) admit(slots[i % slots.length]);
    running = true;
    await Promise.all(Array.from(inflight));
  }
  async function stop() { running = false; if (stopSub) { stopSub(); stopSub = null; } await Promise.all(Array.from(inflight)).catch(() => {}); await view.stop(); }
  return { start, stop, aroundTick, effectsAt, stats: () => Object.assign({}, stats, { live: settled().length, total: ships.size }), ships };
}

module.exports = { createTraffic };
