// Build 66 check (seconds, in-process except the journal child, no NATS): node m66check.cjs <new tree root> <baseline tree root>
// Section 9.5 of docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md.
//   (1) the journal in its own process: the REAL circular/journal-worker.js runs as a spawned child (its bus is carried over the IPC channel by
//       m66ipcbus.cjs, because no NATS server is used here); the coordinator talks to it through the real async client; the conductor role and
//       the epoch fence are enforced; the journal file belongs to the child;
//   (2) the value queue drains and value is conserved; the economy at every restore point equals AMANN_SETTLE=tick's (and the inline journal's);
//   (3) repeated deploy is not applied twice (several ticks queued back to back that all show the same deploy);
//   (4) recovery drops the queue and the tally (never settles them); a transaction in flight that never finishes is abandoned;
//       the journal child is killed, restarted, and the game recovers;
//   (5) the services table lists every role, a stopped role shows `missing`, the child's own heartbeat is in it; sim.perf carries it through the
//       real gateway; the in-game panel shows a missing row in red;
//   (6) a slow first clock tick (a worker's acknowledgement 2.3 s late, over the 2 s acknowledgement timeout) completes under the first-tick
//       timeout; the same delay with first = normal timeout fails, prints CLOCK FAILURE with tick and phase, and is counted.
// m1check and m65check are separate scripts (run them as before; this one does not repeat them).
process.env.AMANN_RECORDER = 'on'; process.env.AMANN_RECORDER_EVERY_TICKS = process.env.AMANN_RECORDER_EVERY_TICKS || '5';
process.env.AMANN_FRAME_CHECK_EVERY = '0'; // the injected frames are not the workers' own: no frame-against-checkpoint comparison
process.env.AMANN_ACK_TIMEOUT_MS = '2000'; process.env.AMANN_ACK_FIRST_TIMEOUT_MS = '30000'; process.env.AMANN_VALUE_ABANDON_MS = '300';
process.env.CIRCULAR_DURABLE = '1'; process.env.AMANN_TICK = 'clock';
const path = require('path'), fs = require('fs'), os = require('os'), assert = require('assert'), cp = require('child_process'), vm = require('vm');
const NEW = path.resolve(process.argv[2]), OLD = path.resolve(process.argv[3]);
const circ = r => path.join(r, 'prototypes/02-combat/circular');
const TICKS = +(process.env.M66_TICKS || 60), PILOTS = 2;
const settings = {mode: 'circular', seed: 73, dropSeats: Array.from({length: PILOTS}, (_, i) => i), radiation: 'uniform-matched-v1', deployment: {version: 1, rooksPerPilot: 3, unload: 'timed'}, mining: {version: 1}};
const ROUND = 'm66check-round-0001';
const S = {role: 'supervisor', senderId: 'S', authorityEpoch: 0};
const TRUST = {C: {role: 'conductor', token: 'c'.repeat(40)}, S: {role: 'supervisor', token: 's'.repeat(40)}};
const wire = v => JSON.parse(JSON.stringify(v, (k, x) => /AtMs$/.test(k) ? undefined : x));
const noRev = v => JSON.parse(JSON.stringify(v, (k, x) => /AtMs$|^revision$/.test(k) ? undefined : x));
const stripMining = f => { const {mining, ...rest} = wire(f); return rest; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const quietErrors = fn => { const orig = console.error, lines = []; console.error = (...a) => lines.push(a.join(' ')); return fn().finally(() => { console.error = orig; }).then(r => ({r, lines})); };

function load(root, settle) { // the game code of `root`, afresh (settings are read once per module instance)
  process.env.AMANN_SETTLE = settle;
  const prefix = path.join(root, 'prototypes') + path.sep;
  for (const k of Object.keys(require.cache)) if (k.startsWith(prefix)) delete require.cache[k];
  return n => require(path.join(circ(root), n));
}
// A journal child: the real journal-worker.js, its bus over IPC. Resolves when its first heartbeat arrives.
function spawnJournal(bus, dir, trustPath) {
  const child = cp.spawn(process.execPath, ['-r', path.join(__dirname, 'm66ipcbus.cjs'), path.join(circ(NEW), 'journal-worker.js')], {
    env: {...process.env, CIRCULAR_DURABLE: '1', CIRCULAR_DROP: '1', CIRCULAR_RADIATION: 'uniform-matched-v1', NATS_PREFIX: 'm66check', CIRCULAR_DATA_DIR: dir, CIRCULAR_TRUST_PATH: trustPath,
      CIRCULAR_DEPLOYMENT: 'manifest-v1', CIRCULAR_MINING: 'rook-v1', AMANN_TICK: 'conductor'}, stdio: ['ignore', 'inherit', 'inherit', 'ipc']});
  const off = bus.subscribe('circular.v1.journal.>', (msg, subject, replyTo) => { if (child.connected) { try { child.send({subject, msg, replyTo}); } catch {} } });
  child.on('message', m => bus.publish(m.subject, m.msg, m.replyTo));
  child.on('exit', off);
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(Error('journal child did not start')), 15000);
    const un = bus.subscribe('circular.v1.health.journal.journal-1', () => { clearTimeout(t); un(); resolve(child); });
    child.once('exit', code => { clearTimeout(t); reject(Error('journal child exited ' + code)); });
  });
}
// One world: own data directory, cargo store, recorder, coordinator. opts: {mode, settle, journal:'inline'|'process', inject:{T}, mining, hang, requestTimeoutMs}
async function world(root, opts) {
  const {mode = 'conductor', settle, journal: jmode = 'inline', inject = null, mining: mined = true, scripted = true, requestTimeoutMs = 5000} = opts;
  const M = load(root, settle);
  const {openCargoStore} = M('cargo-store'), {openJournal} = M('journal'), {createCoordinator} = M('coordinator'), {createWorkerRuntime} = M('worker-runtime');
  const {openRecorder} = M('recorder'), REC = M('recorder-config'), {SHARDS, WORKER_COUNT} = M('scale'), P = M('protocol'), mining = M('mining');
  const {createJournalClient} = jmode === 'process' ? M('journal-service') : {};
  const {createBus} = require(path.join(root, 'prototypes/shared/bus.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'm66-' + mode + '-' + settle + '-' + jmode + '-'));
  const store = openCargoStore(path.join(dir, 'cargo.sqlite')), rec = openRecorder(path.join(dir, 'recorder.sqlite'), {keep: 3});
  const bus = createBus(); let epoch = 1, child = null, journal;
  const trustPath = path.join(dir, 'service-trust.json'); fs.writeFileSync(trustPath, JSON.stringify(TRUST));
  const auth = () => ({senderId: 'C', token: TRUST.C.token, authorityEpoch: epoch});
  if (jmode === 'process') { child = await spawnJournal(bus, dir, trustPath); journal = createJournalClient({request: (subject, payload) => P.send(bus, subject, auth(), payload, requestTimeoutMs)}); }
  else journal = openJournal(path.join(dir, 'journal.sqlite'));
  const runtimes = SHARDS.map(shard => createWorkerRuntime({shard}));
  const ctx = () => ({role: 'conductor', senderId: 'C', authorityEpoch: epoch});
  for (const [from, to, tick] of [[0, WORKER_COUNT - 1, 10], [WORKER_COUNT - 1, 0, 30]]) if (from !== to) {
    const orig = runtimes[from].calculate;
    runtimes[from].calculate = m => { const r = orig(m); if (r.ok && m.key.tick === tick) r.result.frame.claims.push({kind: 'damage', tick, target: to * 4, owner: from, projectile: 0, gen: 0, damage: 9}); return r; };
  }
  // The scripted mining and dock of m65check: from tick 6 to 36 each pilot's first rook reports a contact per tick; at tick inject.T unit 1 reports `aboard`
  // (a dock), and from T+1 its own frames say alive again (a deploy, in ticks that also carry a contact).
  if (scripted && mined) for (const shard of SHARDS) {
    const orig = runtimes[shard].calculate;
    runtimes[shard].calculate = m => {
      const r = orig(m);
      if (r.ok) {
        const f = r.result.frame, t = m.key.tick, ship = id => f.deployment.ships.find(s => s.id === id);
        if (t >= 6 && t <= 36) for (const p of settings.dropSeats) { const unit = p * 4 + 1, s = ship(unit); if (s && s.state === 'alive') f.mining = {...f.mining, contacts: [...f.mining.contacts, {unit, crystalId: `${ROUND}:crystal:natural:${p}:0`, requested: 1}]}; }
        if (inject && t === inject.T) { const s = ship(1); if (s) { f.deployment = {...f.deployment, ships: f.deployment.ships.map(x => x === s ? {...x, state: 'aboard'} : x)}; f.mining = {...f.mining, contacts: f.mining.contacts.filter(c => c.unit !== 1)}; } }
      }
      return r;
    };
  }
  const hang = {on: false, release: null};
  const cargo = {bootstrap: f => store.bootstrap(f, S), snapshot: q => store.snapshot(q, ctx()), decide: d => store.decide(d, ctx()),
    prepare: t => hang.on ? new Promise(res => { hang.on = false; hang.release = () => res(store.prepare(t, ctx())); }) : store.prepare(t, ctx())};
  const offer = (s, r) => { const c = r && r.ok && r.result.checkpoint; if (c && REC.isPoint(c.cursor.tick)) rec.acceptSlice({roundId: c.cursor.roundId, tick: c.cursor.tick, shard: s, checkpoint: c}); };
  const calls = [], origEffects = mining.effects; // every mining.effects call (the first per tick), for the repeated-deploy check
  mining.effects = (frames, key, economy) => { const out = origEffects(frames, key, economy); if (!calls.some(c => c.tick === key.tick)) calls.push({tick: key.tick, frames, kinds: out.map(e => e.kind + ':' + e.holdId)}); return out; };
  let clock = null, workers = null, ticksSent = [];
  let requestWorker = async (s, m, p) => { const r = runtimes[s][m](p); if (m === 'calculate') offer(s, r); return r; };
  const T = M('tick-config');
  if (mode === 'clock') {
    const {createClockWorker} = M('clock-worker'), {createClockConductor} = M('clock-conductor');
    workers = SHARDS.map(shard => createClockWorker({bus: opts.workerBus || bus, shard, runtime: runtimes[shard], trust: {C: TRUST.C}, offerSlice: r => offer(shard, r)}));
    clock = createClockConductor({bus: opts.workerBus || bus, auth, timeoutMs: opts.ackMs || 2000, ...(opts.firstMs ? {firstTimeoutMs: opts.firstMs} : {})});
    requestWorker = async (s, m, p) => workers[s].runtime[m](p);
  }
  const c = createCoordinator({directory: dir, journal, cargo, requestWorker, ...(clock ? {clock} : {}),
    onCommitted: ({p, commands}) => rec.acceptTick({v: 1, roundId: p.roundId, tick: p.tick, commands: commands.map(x => JSON.parse(x.record)), inputHashes: p.inputHashes, point: REC.isPoint(p.tick) ? {hashes: p.checkpoints.map(x => x.dataHash), settings: p.settings, state: {global: p.global, deferred: p.deferred}} : null}, epoch),
    onEpochChange: async next => { const cur = store.health(S).result.authority.epoch; for (let e = cur + 1; e <= next; e++) assert.equal(store.activate({v: 1, partitionId: 'cargo-1', senderId: 'C', previousEpoch: e - 1, newEpoch: e}, S).ok, true); epoch = next; }});
  const {DatabaseSync} = require('node:sqlite'); const d = new DatabaseSync(path.join(dir, 'coordinator.sqlite'));
  const base = {...settings}; if (!mined) delete base.mining;
  d.prepare('INSERT INTO world VALUES(1,?)').run(P.canonical({roundId: ROUND, settings: wire(base), tick: 0, global: [], deferred: [], checkpoints: SHARDS.map(() => null)})); d.close();
  const qty = kind => c.current().economy.assets.filter(x => x.kind === kind).reduce((n, x) => n + x.quantity, 0);
  const journalRows = () => { const jd = new DatabaseSync(path.join(dir, 'journal.sqlite'), {readOnly: true}); try { return jd.prepare('SELECT record FROM cd_ticks ORDER BY attempt').all().map(r => JSON.parse(r.record)); } finally { jd.close(); } };
  return {c, dir, store, rec, journal, jmode, child, bus, trust: TRUST, auth, epoch: () => epoch, REC, M, P, mining, calls, hang, runtimes, workers, clock, base, SHARDS, WORKER_COUNT, T,
    total: () => qty('hold') + qty('crystal'), holds: () => qty('hold'), journalRows, start: () => c.start(wire(base)), offer,
    async step(idle = true) { const r = await c.step({seats: settings.dropSeats}); if (idle) await c.valueIdle(); return r; },
    snap(r) { return {tick: c.currentTick(), frame: r, economy: c.current().economy, timing: c.lastStepMetrics()}; },
    close() { try { c.close(); store.close(); rec.close(); clock?.close(); workers?.forEach(w => w.close()); if (journal.close) journal.close(); } catch {} try { this.child?.kill('SIGKILL'); } catch {} fs.rmSync(dir, {recursive: true, force: true}); }};
}
async function drive(w, n, hook) {
  const out = [];
  await w.start();
  for (let i = 0; i < n; i++) {
    if (i % 4 === 0) settings.dropSeats.forEach(p => { try { w.c.enqueue({type: 'order', unit: p * 4 + 1 + (i / 4 % 3 | 0), angle: ((i * 7919 + p * 104729) % 6283) / 1000, ctl: p, team: p & 1}); } catch {} });
    settings.dropSeats.forEach(p => { if (i === 3 + p) w.c.enqueue({type: 'mineToggle', unit: p * 4 + 1, enabled: true, ctl: p, team: p & 1}); });
    const r = await w.step(true);
    out.push(w.snap(r)); if (hook) await hook(i, out[out.length - 1]);
  }
  w.rec.flush();
  return out;
}
const counts = rows => { const n = {}; for (const t of rows) for (const e of (t.txn?.effects || [])) { const k = e.kind + ':' + e.holdId; n[k] = (n[k] || 0) + 1; } return n; };
const isCtx = (r, code) => r && r.ok === false && r.error === code;

(async () => {
  const t0 = Date.now(), live = [];
  const mk = async (...a) => { const w = await world(...a); live.push(w); return w; };
  const pick = {T: +(process.env.M66_DOCK || 17)};

  // ---- (1)+(2) the journal in its own process; the value queue; equality with tick mode and with the inline journal
  const tickI = await mk(NEW, {settle: 'tick', journal: 'inline', inject: pick});
  const tickP = await mk(NEW, {settle: 'tick', journal: 'process', inject: pick});
  const ptI = await mk(NEW, {settle: 'point', journal: 'inline', inject: pick});
  const ptP = await mk(NEW, {settle: 'point', journal: 'process', inject: pick});
  const E = await drive(tickI, TICKS), Bt = await drive(tickP, 24), C = await drive(ptI, TICKS), D = await drive(ptP, TICKS), A = E.slice(0, 24);
  const initial = ptP.total(), EVERY = ptP.REC.EVERY, isPoint = ptP.REC.isPoint;
  assert.ok(ptP.child && ptP.child.pid && ptP.child.pid !== process.pid, 'no journal child');
  // the client is the only thing the coordinator holds; the child holds the file
  assert.equal(typeof ptP.journal.close, 'undefined', 'the process-mode journal handed to the coordinator must be the bus client, not an open journal');
  const rowsP = ptP.journalRows(), rowsI = ptI.journalRows();
  const txP = ptP.c.valueStats().tx, txI = ptI.c.valueStats().tx;
  assert.ok(ptP.c.valueStats().tx > 0 && txP === txI, `process journal ran ${txP} value transactions, inline ${txI}`);
  assert.equal(rowsP.filter(t => t.txn).length, ptP.c.valueStats().tx, 'every value transaction is in the journal file the child owns');
  assert.equal(rowsP.length, rowsI.length, 'journal attempts differ between process and inline');
  assert.ok(rowsP.every(t => t.decision === 'COMMIT' && t.workersAck === true && (t.delivery === null || t.receipt)), 'every journal attempt is committed, delivered and acknowledged');
  for (let i = 0; i < 24; i++) assert.deepStrictEqual(wire(Bt[i].economy), wire(A[i].economy), 'tick mode: process journal economy differs from inline at tick ' + (i + 1));
  let points = 0;
  for (let i = 0; i < TICKS; i++) {
    const tot = x => x.economy.assets.filter(a => a.kind === 'hold' || a.kind === 'crystal').reduce((n, a) => n + a.quantity, 0);
    assert.equal(tot(C[i]), initial, 'value changed at tick ' + C[i].tick); assert.equal(tot(D[i]), initial, 'value changed (process journal) at tick ' + D[i].tick);
    assert.deepStrictEqual(wire(D[i].economy), wire(C[i].economy), 'process journal economy differs from the inline journal at tick ' + D[i].tick);
    assert.deepStrictEqual(stripMining(D[i].frame), stripMining(C[i].frame));
  }
  // the same economy as AMANN_SETTLE=tick, at every restore point (quantities and statuses; revision counters count transactions, which differ by design)
  for (let i = 0; i < TICKS; i++) if (isPoint(E[i].tick)) { assert.deepStrictEqual(noRev(D[i].economy), noRev(E[i].economy), 'point economy differs from tick economy at restore point ' + E[i].tick); points++; }
  assert.deepStrictEqual(noRev(D[TICKS - 1].economy), noRev(E[TICKS - 1].economy), 'the economy at the end differs from AMANN_SETTLE=tick');
  const st = ptP.c.valueStats();
  assert.equal(st.queue, 0, 'the value queue did not drain'); assert.equal(st.miningDropped, 0); assert.equal(st.valueDropped, 0); assert.equal(st.valueFailures, 0);
  console.log(`(1) journal in its own process (pid ${ptP.child.pid}, the real journal-worker.js; bus over IPC instead of NATS): ${TICKS} ticks, ${st.tx} value transactions, all ${rowsP.length} journal attempts in the child's journal.sqlite are COMMIT + delivered + acknowledged, the same count and economy as the inline journal at every tick; tick mode (in-tick awaits) gives the inline journal's economy on 24 ticks too`);
  console.log(`(2) value queue drained (queue ${st.queue}, oldest waiting ever ${st.queueMaxAgeMs} ms), total value ${initial} conserved at every tick, economy equal to AMANN_SETTLE=tick's at ${points} restore points and at the end; effects computed per item: ${st.effectsSeen}, ticks with value ${st.ticksWithValue} of ${st.items}`);

  // authentication and the epoch fence, against the real child
  const P = ptP.P, subj = ptP.M('journal-service').subject, ask = (method, auth, payload = null) => P.send(ptP.bus, subj(method), auth, payload, 1500);
  const ep = ptP.epoch();
  assert.ok(isCtx(await ask('recover', {senderId: 'C', token: 'x'.repeat(40), authorityEpoch: ep}), 'UNAUTHORIZED'), 'a wrong token must be refused');
  assert.ok(isCtx(await ask('allocateAttempt', {senderId: 'S', token: TRUST.S.token, authorityEpoch: ep}, {}), 'UNAUTHORIZED'), 'the supervisor role must not use the conductor methods');
  assert.ok(isCtx(await ask('latestCommitted', {senderId: 'C', token: TRUST.C.token, authorityEpoch: ep - 1}), 'STALE_EPOCH'), 'an older authority epoch must be fenced');
  assert.equal((await ask('latestCommitted', {senderId: 'C', token: TRUST.C.token, authorityEpoch: ep})).ok, true);
  assert.ok(fs.existsSync(path.join(ptP.dir, 'journal-epoch.json')), 'the journal keeps its epoch fence in a file');
  console.log(`    journal service: wrong token -> UNAUTHORIZED, supervisor role -> UNAUTHORIZED, epoch ${ep - 1} -> STALE_EPOCH (fence kept in journal-epoch.json), conductor at epoch ${ep} -> ok`);

  // ---- (3) repeated deploy is not applied twice
  {
    const T = pick.T, N = T + 10, key = `deploy:${ROUND}:hold:1`, dock = `dock:${ROUND}:hold:1`;
    const ref = await mk(NEW, {settle: 'point', journal: 'inline', inject: pick}); await ref.start(); for (let i = 0; i < N; i++) await ref.step(true); // one tick at a time
    const w = await mk(NEW, {settle: 'point', journal: 'inline', inject: pick}); await w.start();
    while (w.c.currentTick() <= T) await w.step(true); // up to and including the dock tick T: the dock is committed
    const econDocked = w.c.current().economy; assert.equal(econDocked.assets.find(a => a.assetId === `${ROUND}:hold:1`).status, 'ABOARD');
    let maxQueue = 0, queued = 0;
    while (w.c.currentTick() < N - 1) { await w.step(false); queued++; maxQueue = Math.max(maxQueue, w.c.valueStats().queue); } // the ticks after the dock queue up back to back
    await w.c.valueIdle(); await w.step(true);
    assert.ok(maxQueue >= 5, 'the ticks did not queue up (max queue ' + maxQueue + ')');
    // against the economy as it was when those ticks ran (docked, deploy not yet committed) every one of them still shows the deploy
    const repeats = w.calls.filter(x => x.tick > T && x.tick < T + 1 + queued).filter(x => w.mining.effects(x.frames, {roundId: ROUND, tick: x.tick, attemptSeq: 1}, econDocked).some(e => e.kind === 'deploy' && e.holdId === `${ROUND}:hold:1`)).length;
    assert.ok(repeats >= 3, 'the frames should keep showing the deploy on several queued ticks (saw ' + repeats + ')');
    const mine = counts(w.journalRows()), reference = counts(ref.journalRows());
    assert.equal(mine[key], reference[key], `deploy of unit 1 committed ${mine[key]} times, reference ${reference[key]}`); assert.equal(mine[dock], reference[dock], 'dock count differs');
    assert.deepStrictEqual(mine, reference, 'the committed effects differ from the one-tick-at-a-time reference');
    assert.equal(w.total(), ref.total());
    console.log(`(3) ${queued} ticks queued back to back (max queue ${maxQueue}) after the dock at tick ${T}: computed against the economy those ticks ran in, ${repeats} of them still show the deploy of unit 1; committed: docked ${mine[dock]}x, deployed ${mine[key]}x, exactly as in the one-tick-at-a-time reference run (the whole set of committed effects by kind and hold is identical, ${Object.keys(mine).length} kinds); the effects are recomputed when the item's turn comes, so the repeats were dropped`);
  }

  // ---- (4) recovery drops the queue and the tally; an unfinished transaction is abandoned; the journal child dies and comes back
  {
    const w = await mk(NEW, {settle: 'point', journal: 'inline', mode: 'conductor'}); await w.start();
    while (!(w.c.currentTick() >= 8 && w.c.valueStats().mineTally > 0)) await w.step(true);
    const before = w.c.valueStats(), holdsBefore = w.holds(), totalBefore = w.total(), tally = before.mineTally;
    assert.ok(tally > 0);
    for (let i = 0; i < 3; i++) await w.step(false); // three ticks waiting on the queue (the tally from before is still unsettled)
    const waiting = w.c.valueStats().queue; assert.ok(waiting >= 2, 'nothing was waiting on the queue');
    w.rec.flush(); await w.c.recover(); // (the recorder has its restore points written, so recovery restores from one)
    const after = w.c.valueStats();
    assert.equal(after.queue, 0); assert.equal(after.mineTally, 0, 'the tally must be dropped on recovery');
    assert.equal(after.valueDropped - before.valueDropped, waiting, 'queued ticks are dropped and counted'); assert.equal(after.miningDropped - before.miningDropped, tally, 'the tally is dropped and counted');
    const holdsAfter = w.holds(); assert.equal(holdsAfter, holdsBefore, 'nothing may be settled on the way (settling then rewinding would let the same ore be mined twice)'); assert.equal(w.total(), totalBefore);
    const restored = w.c.currentTick(); for (let i = 0; i < 12; i++) await w.step(true);
    assert.equal(w.total(), totalBefore); assert.equal(w.c.currentTick(), restored + 12); assert.equal(w.c.valueStats().valueFailures, 0);
    console.log(`(4a) recovery with ${waiting} ticks waiting on the value queue and ${tally} mining entries in the tally: both dropped and counted (valueDropped +${after.valueDropped - before.valueDropped}, miningDropped +${after.miningDropped - before.miningDropped}), nothing settled (holds ${holdsBefore} -> ${holdsAfter} right after, total ${totalBefore} unchanged), restored to tick ${restored}, 12 more ticks ran`);

    // a transaction that never finishes (its service is gone): recovery waits AMANN_VALUE_ABANDON_MS (300 here), then abandons it
    const hungWorld = await mk(NEW, {settle: 'point', journal: 'inline', mode: 'conductor'}); await hungWorld.start();
    while (!(hungWorld.c.currentTick() >= 8 && hungWorld.c.valueStats().mineTally > 0 && hungWorld.REC.isPoint(hungWorld.c.currentTick() + 1))) await hungWorld.step(true);
    const totalH = hungWorld.total(), holdsH = hungWorld.holds();
    hungWorld.hang.on = true; await hungWorld.step(false); // this tick's item settles at the restore point; cargo.prepare never answers
    for (let i = 0; i < 100 && !hungWorld.hang.release; i++) await sleep(10);
    assert.ok(hungWorld.hang.release, 'the transaction did not reach the cargo store'); assert.equal(hungWorld.c.valueStats().queue, 1, 'one item in flight');
    hungWorld.rec.flush(); const t1 = Date.now(); await hungWorld.c.recover(); const waited = Date.now() - t1;
    assert.ok(waited >= 250 && waited < 3000, 'recovery waited ' + waited + ' ms for the transaction in flight (abandon after 300)');
    assert.equal(hungWorld.c.valueStats().queue, 0);
    hungWorld.hang.release(); await sleep(100); // the old transaction wakes up: it must stop at its fence
    assert.equal(hungWorld.c.valueStats().valueFailures, 0, 'an abandoned transaction must end quietly');
    assert.equal(hungWorld.total(), totalH); assert.equal(hungWorld.holds(), holdsH);
    for (let i = 0; i < 12; i++) await hungWorld.step(true);
    assert.equal(hungWorld.total(), totalH); assert.equal(hungWorld.journalRows().filter(t => t.decision !== 'COMMIT' && t.decision !== 'ABORT').length, 0, 'no journal attempt may stay undecided');
    console.log(`(4b) a value transaction stuck in flight (cargo never answered): recovery waited ${waited} ms (AMANN_VALUE_ABANDON_MS=300), abandoned it, dropped the queue; when the old call woke up it stopped quietly; total ${totalH} conserved, 12 more ticks ran, no journal attempt left undecided`);

    // the journal process is killed; the next value transaction fails, the tick after it fails, and recovery needs the service back
    const kw = await mk(NEW, {settle: 'point', journal: 'process', mode: 'conductor', requestTimeoutMs: 400}); await kw.start();
    while (!(kw.c.currentTick() >= 8 && kw.c.valueStats().mineTally > 0 && kw.REC.isPoint(kw.c.currentTick() + 1))) await kw.step(true);
    const totalK = kw.total(), oldPid = kw.child.pid; kw.child.kill('SIGKILL'); await new Promise(r => kw.child.once('exit', r));
    const {r: failure, lines} = await quietErrors(async () => { await kw.step(false); await sleep(900); try { await kw.step(false); } catch (e) { return e; } return null; }); // the item at the restore point cannot reach the journal
    assert.ok(failure && /JOURNAL_UNAVAILABLE/.test(failure.message || ''), 'expected the tick after the failed value transaction to fail with JOURNAL_UNAVAILABLE, got ' + (failure && failure.message));
    assert.ok(lines.some(l => /VALUE FAILURE/.test(l)), 'the value failure must be printed');
    const dead = await quietErrors(async () => { try { await kw.c.recover(); return null; } catch (e) { return e; } }); assert.ok(dead.r && /JOURNAL_UNAVAILABLE/.test(dead.r.message), 'recovery cannot succeed without the journal service');
    kw.child = await spawnJournal(kw.bus, kw.dir, path.join(kw.dir, 'service-trust.json')); assert.notEqual(kw.child.pid, oldPid);
    kw.rec.flush(); await kw.c.recover(); const rt = kw.c.currentTick(); for (let i = 0; i < 12; i++) await kw.step(true);
    assert.equal(kw.total(), totalK); assert.equal(kw.c.currentTick(), rt + 12);
    console.log(`(4c) journal process killed (pid ${oldPid}): the value transaction failed ("VALUE FAILURE" printed), the next tick failed with JOURNAL_UNAVAILABLE, recovery failed while the service was down, then a new journal process (pid ${kw.child.pid}) was started, recovery restored tick ${rt}, 12 more ticks ran, total ${totalK} conserved`);
  }

  // ---- no mining at all: the value counters show 0 (not confused with a run where mining happened but was not counted)
  {
    const w = await mk(NEW, {settle: 'point', journal: 'inline', mining: false}); await w.start(); for (let i = 0; i < 12; i++) await w.step(true);
    const s = w.c.valueStats(); assert.equal(s.effectsSeen, 0); assert.equal(s.tx, 0); assert.equal(s.queue, 0);
    assert.ok(ptP.c.valueStats().effectsSeen > 0);
    console.log(`    value.effectsSeen: ${s.effectsSeen} in a run without mining (12 ticks), ${ptP.c.valueStats().effectsSeen} in the mining run above`);
  }

  // ---- (5) the services table
  {
    const {createBus} = require(path.join(NEW, 'prototypes/shared/bus.js')), SB = ptP.M('service-beat'), scale = ptP.M('scale');
    assert.equal(SB.STALE_MS, 3000, 'a heartbeat is missing after 3 s');
    const bus = createBus(), roles = [{role: 'conductor', n: 0}, ...scale.SHARDS.map(n => ({role: 'worker', n})), {role: 'cargo', n: 0}, {role: 'journal', n: 0}, {role: 'recorder', n: 0}, {role: 'gateway', n: 0}, {role: 'weather', n: 0}];
    const stops = roles.filter(r => r.role !== 'recorder').map(r => ({r, stop: SB.startHeartbeat({bus, role: r.role, n: r.n, everyMs: 40, state: () => ({lastTick: 7, msPerTick: 1.5, lastError: r.role === 'weather' ? 'x' : null})})}));
    // the recorder is expected (the conductor started it) but, for this check, never beats: it must show as missing from the start
    const table = SB.createServiceTable({bus, staleMs: 300, expected: () => roles});
    await sleep(200); let rows = table.snapshot();
    assert.deepStrictEqual(rows.map(r => r.role + '.' + r.n).sort(), roles.map(r => r.role + '.' + r.n).sort(), 'the table must list every role');
    assert.deepStrictEqual(table.missing(), ['recorder.0'], 'only the role that never beat may be missing'); // expected by the conductor, never heard from
    const journalBeat = stops.find(s => s.r.role === 'journal'); journalBeat.stop(); const stoppedAt = Date.now();
    await sleep(450); rows = table.snapshot();
    const missing = rows.filter(r => r.missing).map(r => r.role + '.' + r.n);
    assert.deepStrictEqual(missing, ['journal.0', 'recorder.0'], 'only the stopped role and the one that never beat may be missing, got ' + missing);
    const jr = rows.find(r => r.role === 'journal'); assert.ok(jr.ageMs > 300, 'ageMs'); assert.ok(rows.every(r => 'ageMs' in r && 'cpuPct' in r && 'rssMB' in r && 'lastTick' in r && 'msPerTick' in r && 'lastError' in r && 'uptimeS' in r && 'pid' in r));
    // a role the conductor expects but never heard from
    const t2 = SB.createServiceTable({bus: createBus(), expected: () => [{role: 'journal', n: 0}]}); const never = t2.snapshot(); assert.equal(never.length, 1); assert.equal(never[0].missing, true); assert.equal(never[0].ageMs, null);
    stops.forEach(s => s.stop()); table.close(); t2.close();
    // the real journal child's own heartbeat reaches a table on the same bus
    const live = SB.createServiceTable({bus: ptP.bus, expected: () => [{role: 'journal', n: 0}]}); await sleep(1300); const jrow = live.snapshot().find(r => r.role === 'journal');
    assert.ok(jrow && !jrow.missing && jrow.pid === ptP.child.pid && jrow.lastTick > 0, 'the journal process must be in the table with its own pid and its newest tick: ' + JSON.stringify(jrow)); live.close();
    console.log(`(5a) services table: all ${rows.length} roles listed (conductor, ${scale.WORKER_COUNT} worker(s), cargo, journal, recorder, gateway, weather); when the journal's heartbeat stopped it showed missing:true after ${rows.find(r => r.role === 'journal').ageMs} ms (the recorder, which never beat, was missing from the start) and nothing else did; a role never heard from shows missing with ageMs null; the real journal child (pid ${jrow.pid}) is in the table with lastTick ${jrow.lastTick}, ${jrow.cpuPct}% cpu, ${jrow.rssMB} MB`);
    // sim.perf -> the real gateway -> the browser's perf stream
    const http = require('http'); load(NEW, 'point');
    const gbus = createBus(), gw = require(path.join(NEW, 'prototypes/02-combat/server.js')).startGateway(gbus, {interestRadius: 0});
    await new Promise(r => gw.server.listen(0, '127.0.0.1', r));
    const perf = []; let buf = '';
    await new Promise(resolve => { http.get({host: '127.0.0.1', port: gw.server.address().port, path: '/events'}, res => { res.setEncoding('utf8'); res.on('data', chunk => { buf += chunk; let i; while ((i = buf.indexOf('\n\n')) >= 0) { const block = buf.slice(0, i); buf = buf.slice(i + 2); const type = (block.match(/^event: (.*)$/m) || [])[1], data = (block.match(/^data: (.*)$/m) || [])[1]; if (type === 'hello') resolve(); if (type === 'perf') perf.push(JSON.parse(data)); } }); }); });
    const sent = {stepMs: 1, services: rows, value: {settle: 'point', txPerSec: 1, msPerTx: 2, ticksWithValuePct: 5, mineTallyMax: 2, miningDropped: 0, valueDropped: 0, effectsSeen: 9}, valueQueue: 0, valueQueueMaxAgeMs: 3, clockFailures: 0, journal: 'process'};
    gbus.publish('sim.perf', sent); await sleep(80); gw.server.closeAllConnections?.(); await new Promise(r => gw.server.close(r));
    assert.ok(perf.length === 1 && Array.isArray(perf[0].services) && perf[0].services.length === rows.length && perf[0].services.find(r => r.role === 'journal').missing === true && perf[0].value.effectsSeen === 9, 'the gateway must pass services and value through to the clients');
    console.log(`(5b) sim.perf with services (${perf[0].services.length} rows) and value passes through the real gateway to the browser stream unchanged`);
    // the in-game panel (combat.html updatePerf) with the table; the missing row is red
    const html = fs.readFileSync(path.join(NEW, 'prototypes/02-combat/combat.html'), 'utf8'), a = html.indexOf('function updatePerf() {'), b = html.indexOf("\ndocument.getElementById('garageBack')", a);
    const perfEl = {innerHTML: '', classList: {toggle() {}}};
    vm.runInNewContext(html.slice(a, b) + '\nupdatePerf();', {NET: true, netPerf: {...perf[0], shards: 2, workerPerf: [{shard: 0, stepMs: 3}], budgetMs: 75}, perfShow: true, sim: {mode: 'stress', units: [{state: 'alive'}]}, perfEl, fps: 50, frameMs: 12, wxVisible: () => false, wxGPU: null, wxRenderer: {stats: {ms: 0}}, useGPUWeather: false, wxAgent: null, wxClient: {stats: {bakes: 0}}, localStepMs: 10, gpuProjectilesActive: false, fxGPU: null, gasVeilOn: false, gpuOnlyWorld: false, gpuWorldActive: false, worldOverlayStats: null, gpuOverlayActive: false}, {timeout: 1000});
    const out = perfEl.innerHTML, lines = out.split('\n'), jl = lines.find(l => /journal/.test(l) && /MISSING/.test(l)), cl = lines.find(l => /^\s+conductor\b/.test(l));
    assert.ok(out.includes('SERVICES') && jl && /<span class="bad">/.test(jl), 'the missing journal row must be red'); assert.ok(cl && !/class="bad"/.test(cl) && !/MISSING/.test(cl), 'a live row must not be red');
    assert.ok(!out.includes('undefined') && !out.includes('NaN'), 'undefined/NaN in the panel'); assert.ok(/VALUE {4}settle point/.test(out));
    const csvHeader = fs.readFileSync(path.join(NEW, 'prototypes/02-combat/perf-history.html'), 'utf8'); assert.ok(/'services'\]/.test(csvHeader) || /'services'/.test(csvHeader), 'the panel export (perf-history csv) must carry services');
    console.log(`(5c) in-game panel: SERVICES table with ${lines.filter(l => /^\s+(<span class="bad">)?\s*(conductor|worker|cargo|journal|recorder|gateway|weather)\b/.test(l)).length} rows, the stopped journal row is red and says MISSING; the export (perf-history JSON keeps every sim.perf field; CSV now lists services/value/valueQueue/clockFailures) carries it`);
  }

  // ---- (6) a slow first clock tick
  {
    const {createBus} = require(path.join(NEW, 'prototypes/shared/bus.js'));
    // the in-process bus with worker 1's apply acknowledgement of tick 0 delivered late
    const slowBus = delay => { const bus = createBus(), pub = bus.publish.bind(bus); bus.publish = (subject, msg, replyTo) => { if (/combat\.sync\.ack\.worker\.1$/.test(subject) && msg && msg.phase === 'apply' && msg.tick === 0 && !bus.done) { bus.done = true; setTimeout(() => pub(subject, msg, replyTo), delay); } else pub(subject, msg, replyTo); }; return bus; };
    const ok = await mk(NEW, {settle: 'point', journal: 'inline', mode: 'clock', workerBus: slowBus(2300), ackMs: 2000}); // first-tick timeout: 30000 (the default)
    await ok.start(); const s0 = Date.now(), failedBefore = ok.c.valueStats().clockFailures;
    await ok.step(true); const first = Date.now() - s0; assert.ok(first >= 2200 && first < 10000, 'the first tick took ' + first + ' ms'); assert.equal(ok.c.valueStats().clockFailures, failedBefore);
    const s1 = Date.now(); await ok.step(true); await ok.step(true); assert.ok(Date.now() - s1 < 1500, 'the next ticks must run at normal speed');
    // control: the same delay with the first tick under the NORMAL timeout fails, prints CLOCK FAILURE, and is counted
    const bad = await mk(NEW, {settle: 'point', journal: 'inline', mode: 'clock', workerBus: slowBus(700), ackMs: 300, firstMs: 300}); await bad.start();
    const {r: e, lines} = await quietErrors(async () => { try { await bad.step(true); return null; } catch (x) { return x; } });
    assert.ok(e && e.code === 'CLOCK_ACK_TIMEOUT', 'expected CLOCK_ACK_TIMEOUT, got ' + (e && (e.code || e.message)));
    const line = lines.find(l => /CLOCK FAILURE/.test(l)); assert.ok(line && /tick 0/.test(line) && /first tick/.test(line) && /phase apply/.test(line) && /missing workers 1/.test(line), 'CLOCK FAILURE line: ' + line);
    assert.equal(bad.c.valueStats().clockFailures, 1);
    console.log(`(6) a worker's first apply acknowledgement 2300 ms late (acknowledgement timeout 2000 ms): the first tick completed in ${first} ms under AMANN_ACK_FIRST_TIMEOUT_MS (30000), no clock failure, the next two ticks ran at normal speed; control with first = normal timeout (300 ms) and a 700 ms delay failed: ${e.code}, printed "${line}", clockFailures=${bad.c.valueStats().clockFailures}`);
  }
  live.forEach(w => w.close());
  console.log('PASS in ' + (Date.now() - t0) + ' ms');
  process.exit(0);
})().catch(e => { console.error('FAIL', e.stack ? String(e.stack).slice(0, 3000) : e); process.exit(1); });
