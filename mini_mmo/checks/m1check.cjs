// M1 check (seconds, in-process, no NATS): node m1check.cjs <new tree root> <baseline tree root>
// (a) slice-merge output equals the old merge (copied below from the build 63 coordinator) for the recorded worker frames of every tick;
// (b) ~40 ticks of: baseline coordinator, new coordinator in conductor mode, new coordinator in clock mode (real clock-worker and
//     clock-conductor over the in-process bus) give identical frames and identical economy;
// (c) a clock tick that fails (a worker goes silent) is recovered from the recorder and the clock resumes with value conserved.
process.env.AMANN_RECORDER = 'on'; process.env.AMANN_RECORDER_EVERY_TICKS = process.env.AMANN_RECORDER_EVERY_TICKS || '5'; // (checkpoint.js insists on exactly two workers, so other worker counts run with no restore points) process.env.AMANN_FRAME_CHECK_EVERY = '10';
process.env.AMANN_ACK_TIMEOUT_MS = '400'; process.env.CIRCULAR_DURABLE = '1'; process.env.AMANN_TICK = 'clock'; // the gateway part (d) needs clock mode; the other parts do not read it
const path = require('path'), fs = require('fs'), os = require('os'), assert = require('assert');
const NEW = path.resolve(process.argv[2]), OLD = path.resolve(process.argv[3]);
const circ = r => path.join(r, 'prototypes/02-combat/circular');
const TICKS = +(process.env.M1_TICKS || 40);
const settings = {mode: 'circular', seed: 73, dropSeats: Array.from({length: +(process.env.M1_PILOTS || 2)}, (_, i) => i), radiation: 'uniform-matched-v1', deployment: {version: 1, rooksPerPilot: 3, unload: 'timed'}, mining: {version: 1}};
const ROUND = 'm1check-round-0001';
const S = {role: 'supervisor', senderId: 'S', authorityEpoch: 0};
// Wall-clock stamps the cargo store writes (createdAtMs and the like) differ between two worlds started at different moments.
const wire = v => JSON.parse(JSON.stringify(v, (k, x) => /AtMs$/.test(k) ? undefined : x));

// The build 63 merge, as it was written out in coordinator.js stepR3 (copied verbatim, only its inputs named).
function oldMerge(frames, world, mergeSkills, WORKER_COUNT) {
  const owners = frames.flatMap(f => f.owners).sort((a, b) => a.id - b.id);
  const units = Array(owners.length); for (const f of frames) for (const [id, arr] of f.units) units[id] = arr;
  const head = {...frames[0].head};
  if (world.settings.deployment) { head.held = head.held.map((held, seat) => { const pilot = world.settings.dropSeats.indexOf(seat); return pilot < 0 ? held : frames[pilot % WORKER_COUNT].head.held[seat]; }); }
  return {...head, ...(world.settings.deployment ? {deployment: {version: 1, unload: world.settings.deployment.unload, ...mergeSkills(frames), ships: frames.flatMap(f => f.deployment.ships).sort((a, b) => a.id - b.id)}} : {}), events: head.events.concat(frames.slice(1).flatMap(f => f.head.events.filter(e => e.unit !== undefined || e.type === 'detonation'))), units, proj: frames.flatMap(f => f.proj), projIdx: frames.flatMap(f => f.projIdx), count: owners.length, full: true, sharded: true};
}
const oldMergeSkills = frames => { let out = null; for (const f of frames) for (const [seat, roles] of Object.entries(f.deployment?.skills || {})) { out = out || {}; const r = out[seat] || (out[seat] = {}); for (const [role, l] of Object.entries(roles)) r[role] = Math.max(r[role] || 0, l); } return out ? {skills: out} : {}; };

// One world: its own data directory, cargo store, journal, recorder and coordinator, on the code of `root`.
function world(root, mode, inject = true) {
  const M = n => require(path.join(circ(root), n));
  const {openCargoStore} = M('cargo-store'), {openJournal} = M('journal'), {createCoordinator} = M('coordinator'), {createWorkerRuntime} = M('worker-runtime');
  const {openRecorder} = M('recorder'), REC = M('recorder-config'), {SHARDS, WORKER_COUNT} = M('scale'), P = M('protocol'), mining = M('mining');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'm1-' + mode + '-'));
  const store = openCargoStore(path.join(dir, 'cargo.sqlite')), rec = openRecorder(path.join(dir, 'recorder.sqlite'), {keep: 3});
  const journal = openJournal(path.join(dir, 'journal.sqlite'));
  let epoch = 1;
  const runtimes = SHARDS.map(shard => createWorkerRuntime({shard}));
  const ctx = () => ({role: 'conductor', senderId: 'C', authorityEpoch: epoch});
  // The scenario has no gunfire, so cross-worker hits would go untested. At two fixed ticks one worker's frame gets a damage claim
  // against a ship the last/first worker owns (the same in every mode); the target worker must apply it on the next tick.
  if (inject) for (const [from, to, tick] of [[0, WORKER_COUNT - 1, 10], [WORKER_COUNT - 1, 0, 30]]) if (from !== to) {
    const orig = runtimes[from].calculate;
    runtimes[from].calculate = m => { const r = orig(m); if (r.ok && m.key.tick === tick) r.result.frame.claims.push({kind: 'damage', tick, target: to * 4 + (settings.dropSeats.length > WORKER_COUNT ? 0 : 0), owner: from, projectile: 0, gen: 0, damage: 9}); return r; };
  }
  const cargo = {bootstrap: f => store.bootstrap(f, S), snapshot: q => store.snapshot(q, ctx()), prepare: t => store.prepare(t, ctx()), decide: d => store.decide(d, ctx())};
  const captured = [];                           // each tick's calculated worker frames (conductor mode)
  const offer = (s, r) => { const c = r && r.ok && r.result.checkpoint; if (c && REC.isPoint(c.cursor.tick)) rec.acceptSlice({roundId: c.cursor.roundId, tick: c.cursor.tick, shard: s, checkpoint: c}); };
  let bus = null, clock = null, workers = null, c = null, trust = null;
  let requestWorker;
  if (mode === 'clock') {
    const {createBus} = require(path.join(root, 'prototypes/shared/bus.js'));
    const {createClockWorker} = M('clock-worker'), {createClockConductor} = M('clock-conductor');
    bus = createBus();
    trust = {C: {role: 'conductor', token: 'c'.repeat(40)}};
    workers = SHARDS.map(shard => createClockWorker({bus, shard, runtime: runtimes[shard], trust, offerSlice: r => offer(shard, r)}));
    clock = createClockConductor({bus, auth: () => ({senderId: 'C', token: trust.C.token, authorityEpoch: epoch}), timeoutMs: 400});
    requestWorker = async (s, m, p) => workers[s].runtime[m](p);
  } else {
    requestWorker = async (s, m, p) => { const r = runtimes[s][m](p); if (m === 'calculate') { offer(s, r); if (r.ok) (captured[captured.length - 1] ||= []).push(r.result.frame); } return r; };
  }
  c = createCoordinator({directory: dir, journal, cargo, requestWorker, ...(clock ? {clock} : {}),
    onCommitted: ({p, commands}) => rec.acceptTick({v: 1, roundId: p.roundId, tick: p.tick, commands: commands.map(x => JSON.parse(x.record)), inputHashes: p.inputHashes, point: REC.isPoint(p.tick) ? {hashes: p.checkpoints.map(x => x.dataHash), settings: p.settings, state: {global: p.global, deferred: p.deferred}} : null}, epoch),
    onEpochChange: async next => { const cur = store.health(S).result.authority.epoch; for (let e = cur + 1; e <= next; e++) assert.equal(store.activate({v: 1, partitionId: 'cargo-1', senderId: 'C', previousEpoch: e - 1, newEpoch: e}, S).ok, true); epoch = next; }});
  // Fixed round id, so the three worlds are the same world (asset ids and ship uids contain it).
  const {DatabaseSync} = require('node:sqlite'); const d = new DatabaseSync(path.join(dir, 'coordinator.sqlite'));
  d.prepare('INSERT INTO world VALUES(1,?)').run(P.canonical({roundId: ROUND, settings: wire(settings), tick: 0, global: [], deferred: [], checkpoints: SHARDS.map(() => null)})); d.close();
  // The gateway, as server.js does it in clock mode: merge the slices of a tick, then attach the economy presentation of tick+1.
  const T = clock ? M('tick-config') : null, slices = new Map(), econ = new Map();
  const traffic = [];
  if (clock) {
    bus.subscribe(T.SUBJECTS.slices, m => traffic.push(['slice', m]));
    bus.subscribe(T.SUBJECTS.economy, m => traffic.push(['economy', m]));
    bus.subscribe(T.SUBJECTS.slices, m => { (slices.get(m.tick) || slices.set(m.tick, new Map()).get(m.tick)).set(m.shard, m); });
    bus.subscribe(T.SUBJECTS.economy, m => econ.set(m.tick, m));
  }
  const gatewayFrame = tick => { const {mergeFrame} = M('slice-merge'); const at = slices.get(tick); assert.equal(at.size, WORKER_COUNT); const f = mergeFrame(SHARDS.map(s => at.get(s)), settings); f.mining = econ.get(tick + 1).mining; return f; };
  return {c, dir, store, rec, journal, REC, captured, gatewayFrame, traffic, runtimes, workers, clock, bus, trust, offer,
    total: () => c.current().economy.assets.filter(x => x.kind === 'hold' || x.kind === 'crystal').reduce((n, x) => n + x.quantity, 0),
    close() { try { c.close(); journal.close(); store.close(); rec.close(); clock?.close(); workers?.forEach(w => w.close()); } catch {} fs.rmSync(dir, {recursive: true, force: true}); }};
}
async function drive(w, mode, n) {
  const out = [];
  await w.c.start(wire(settings));
  for (let i = 0; i < n; i++) {
    if (process.env.M1_ORDERS !== '0' && i % 4 === 0) settings.dropSeats.forEach(p => { try { w.c.enqueue({type: 'order', unit: p * 4 + 1 + (i / 4 % 3 | 0), angle: ((i * 7919 + p * 104729) % 6283) / 1000, ctl: p, team: p & 1}); } catch {} });
    settings.dropSeats.forEach(p => { if (i === 3 + p) w.c.enqueue({type: 'mineToggle', unit: p * 4 + 1, enabled: true, ctl: p, team: p & 1}); });
    if (mode !== 'clock') w.captured.push([]);
    const r = await w.c.step({seats: settings.dropSeats});
    const tick = w.c.currentTick();
    out.push({tick, frame: mode === 'clock' ? w.gatewayFrame(tick - 1) : r, economy: wire(w.c.current().economy), timing: w.c.lastStepMetrics()});
  }
  w.rec.flush();
  return out;
}
(async () => {
  const t0 = Date.now(), res = {};
  // control: the same conductor-mode world without the injected claims, to show the claims change the frames
  const ctl = world(NEW, 'conductor', false), c0 = await drive(ctl, 'conductor', TICKS);
  const sameWorkers = require(path.join(circ(OLD), 'scale')).WORKER_COUNT === 2; // the build 63 conductor tick hardcodes two workers
  const base = world(OLD, 'conductor'), neu = world(NEW, 'conductor'), clk = world(NEW, 'clock');
  const b = await drive(neu, 'conductor', TICKS), a = sameWorkers ? await drive(base, 'conductor', TICKS) : b, k = await drive(clk, 'clock', TICKS);
  // (a) the merge
  const newMerge = require(path.join(circ(NEW), 'slice-merge')), {WORKER_COUNT} = require(path.join(circ(NEW), 'scale'));
  let mergeChecked = 0;
  for (let i = 0; i < TICKS; i++) {
    const frames = neu.captured[i];                         // this tick's worker frames, as the conductor got them
    const wantOld = wire(oldMerge(frames, {settings}, oldMergeSkills, WORKER_COUNT)), gotNew = wire(newMerge.mergeFrame(frames, settings));
    assert.deepStrictEqual(gotNew, wantOld, 'slice-merge differs from the old merge at tick ' + (i + 1));
    const {mining, ...stepFrame} = wire(b[i].frame); assert.deepStrictEqual(stepFrame, wantOld, 'coordinator frame differs from the old merge at tick ' + (i + 1));
    mergeChecked++;
  }
  console.log(`(a) slice-merge == old merge for ${mergeChecked} ticks of recorded worker frames (mergeFrame, and the frame the new coordinator returns); skills in play: ${JSON.stringify(newMerge.mergeSkills(neu.captured[TICKS - 1]))}`);
  // (b) identical frames and economy
  const differs = c0.findIndex((x, i) => JSON.stringify(x.frame.units) !== JSON.stringify(b[i].frame.units)); assert.ok(differs >= 0, 'the injected claims changed nothing'); console.log(`    control: injected cross-worker damage claims change the frames from tick ${differs + 1} on (so the hit path is exercised)`);
  let valueTicks = 0, nonEmpty = 0, claimsSeen = neu.captured.reduce((n, fs) => n + fs.reduce((m, f) => m + f.claims.filter(c => Number.isInteger(c.target)).length, 0), 0);
  for (let i = 0; i < TICKS; i++) {
    assert.equal(a[i].tick, k[i].tick); assert.equal(b[i].tick, k[i].tick);
    assert.deepStrictEqual(wire(b[i].frame), wire(a[i].frame), 'new conductor-mode frame differs from the build 63 frame at tick ' + (i + 1));
    assert.deepStrictEqual(wire(k[i].frame), wire(a[i].frame), 'clock-mode frame differs from the conductor frame at tick ' + (i + 1));
    assert.deepStrictEqual(k[i].economy, a[i].economy, 'clock-mode economy differs at tick ' + (i + 1));
    if (a[i].timing.cargoPrepareMs !== undefined) valueTicks++;
    if (a[i].frame.events.length) nonEmpty++;
  }
  console.log(`(b) ${TICKS} ticks, ${WORKER_COUNT} workers, ${settings.dropSeats.length} pilots: ${sameWorkers ? 'build 63 coordinator' : '(build 63 coordinator skipped: it hardcodes two workers)'}, new coordinator (conductor), new coordinator (clock) give identical frames and economy; value ticks ${valueTicks}, ticks with events ${nonEmpty}, claims with a target ${claimsSeen}, ships ${a[TICKS - 1].frame.count}, projectiles ${a[TICKS - 1].frame.proj.length}`);
  const tm = k[TICKS - 1].timing, keys = ['clockApplyWaitMs', 'clockCalculateWaitMs', 'valueMs', 'recorderMs', 'worker0ApplyMs', 'worker0CalculateMs', 'worker0SliceWaitMs', 'worker1ApplyMs', 'worker1CalculateMs', 'worker1SliceWaitMs'];
  for (const key of keys) assert.ok(Number.isFinite(tm[key]), 'missing timing key ' + key);
  console.log('    clock timing keys present (last tick, ms): ' + keys.map(x => x + '=' + tm[x]).join(' '));
  // the recorder got the same timeline from both modes
  assert.deepStrictEqual(wire(neu.rec.status().restorePoint), wire(clk.rec.status().restorePoint)); assert.equal(clk.rec.status().failed, 0); assert.equal(clk.rec.status().missing, 0);
  console.log(`    recorder in clock mode: verified ${clk.rec.status().verified}, failed ${clk.rec.status().failed}, missing ${clk.rec.status().missing}, restore point tick ${clk.rec.status().restorePoint?.tick} (conductor mode: ${neu.rec.status().restorePoint?.tick}); sent hashes match`);
  // (d) the real gateway (server.js startGateway) in clock mode: replay the clock world's slice and economy messages from the bus into
  //     a gateway and compare the snapshots its clients receive with what a gateway gets from state.full in conductor mode.
  const replayed = await (async () => {
    const http = require('http'), {createBus} = require(path.join(NEW, 'prototypes/shared/bus.js'));
    const snaps = async (feed) => {
      const bus = createBus(), gw = require(path.join(NEW, 'prototypes/02-combat/server.js')).startGateway(bus, {interestRadius: 0});
      await new Promise(r => gw.server.listen(0, '127.0.0.1', r));
      const got = [], perf = []; let buf = '';
      await new Promise(resolve => {
        const req = http.get({host: '127.0.0.1', port: gw.server.address().port, path: '/events'}, res => {
          res.setEncoding('utf8');
          res.on('data', chunk => { buf += chunk; let i; while ((i = buf.indexOf('\n\n')) >= 0) { const block = buf.slice(0, i); buf = buf.slice(i + 2); const type = (block.match(/^event: (.*)$/m) || [])[1], data = (block.match(/^data: (.*)$/m) || [])[1]; if (type === 'hello') resolve(); if (type === 'snap') got.push(JSON.parse(data)); if (type === 'perf') perf.push(JSON.parse(data)); } });
        });
      });
      bus.publish('sim.settings', {...wire(settings), simWorkers: WORKER_COUNT});
      feed(bus);
      await new Promise(r => setTimeout(r, 100));
      bus.publish('sim.perf', {stepMs: 1}); await new Promise(r => setTimeout(r, 50));
      gw.server.closeAllConnections?.(); await new Promise(r => gw.server.close(r));
      return {got, perf};
    };
    const fromState = await snaps(bus => a.forEach(x => bus.publish('state.full', x.frame)));
    const fromSlices = await snaps(bus => { for (const [kind, m] of clk.traffic.slice()) bus.publish(kind === 'slice' ? 'combat.slice.' + m.shard : 'combat.economy', m); });
    return {fromState, fromSlices};
  })();
  const sl = replayed.fromSlices, st = replayed.fromState;
  assert.equal(sl.got.length, TICKS, 'gateway emitted ' + sl.got.length + ' snapshots from slices');
  for (let i = 0; i < sl.got.length; i++) assert.deepStrictEqual(wire(sl.got[i]), wire(st.got[i]), 'gateway snapshot from slices differs from the state.full one at tick ' + (i + 1));
  assert.ok(Number.isFinite(sl.perf[sl.perf.length - 1].gatewayMergeMs), 'gatewayMergeMs missing from the gateway perf message');
  console.log(`(d) real gateway in clock mode: ${sl.got.length} snapshots built from combat.slice.* + combat.economy equal the ${st.got.length} it gets from state.full (client-visible, after the private split); perf carries gatewayMergeMs=${sl.perf[sl.perf.length - 1].gatewayMergeMs}`);
  // (c) a failed clock tick: one worker goes silent -> CLOCK_ACK_TIMEOUT -> recovery from the recorder -> the clock carries on
  const before = clk.c.currentTick(), total = clk.total();
  const {createClockWorker} = require(path.join(circ(NEW), 'clock-worker'));
  clk.workers[1].close();                                          // worker 1 stops listening to the tick
  let failure = null; try { await clk.c.step({seats: settings.dropSeats}); } catch (e) { failure = e; }
  assert.ok(failure && failure.code === 'CLOCK_ACK_TIMEOUT', 'expected CLOCK_ACK_TIMEOUT, got ' + (failure && (failure.code || failure.message)));
  await assert.rejects(clk.c.step({seats: settings.dropSeats}), e => e.code === 'RECOVERY_REQUIRED' || /RECOVERY_REQUIRED/.test(e.message));
  clk.workers[1] = createClockWorker({bus: clk.bus, shard: 1, runtime: clk.runtimes[1], trust: clk.trust, offerSlice: r => clk.offer(1, r)}); // the respawned worker
  await clk.c.recover();
  const restoredTick = clk.c.currentTick();
  const more = 12, after = [], ref = [];
  for (let i = 0; i < more; i++) {
    const r = await clk.c.step({seats: settings.dropSeats}); const tick = clk.c.currentTick(); after.push({tick, frame: clk.gatewayFrame(tick - 1), economy: wire(clk.c.current().economy)});
  }
  // the conductor-mode world is at the same tick as the restore point only when the failure came right after a restore point; compare what overlaps
  assert.equal(clk.total(), total, 'value changed over the failure and recovery');
  assert.equal(clk.c.currentTick(), restoredTick + more);
  console.log(`(c) a silent worker failed the tick with CLOCK_ACK_TIMEOUT (tick ${before}), recovery restored the workers to tick ${restoredTick} from the recorder, ${more} more clock ticks ran to tick ${clk.c.currentTick()}; total value ${clk.total()} == ${total}`);
  if (restoredTick === before) {                                   // restore point == the tick before the failure: the conductor world is at the same place
    for (let i = 0; i < more; i++) { const r = await neu.c.step({seats: settings.dropSeats}); assert.deepStrictEqual(wire(after[i].frame), wire(r), 'frame after recovery differs at tick ' + after[i].tick); assert.deepStrictEqual(after[i].economy, wire(neu.c.current().economy)); }
    console.log(`    and those ${more} frames and the economy equal the conductor-mode world's (restore point was the failure tick)`);
  }
  [base, neu, clk, ctl].forEach(w => w.close());
  console.log('PASS in ' + (Date.now() - t0) + ' ms');
})().catch(e => { console.error('FAIL', e.message ? String(e.message).slice(0,1500) : e); process.exit(1); });
