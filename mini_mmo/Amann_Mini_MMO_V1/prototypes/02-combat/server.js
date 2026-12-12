// AMANN ASSAULT — LAN multiplayer server.
// Run on any computer on your Wi-Fi:   node server.js   (optional: PORT=8080)
// Then open the printed address on each phone/computer. No npm install needed.
//
// Two services that only talk over a message bus (bus.js, NATS-style subjects),
// so they can later run as separate processes/machines on real NATS:
//   GATEWAY  — HTTP + Server-Sent Events, seats, spectators. Turns browser POSTs
//              into  cmd.<seat>  (flying/building) and  ctl  (speed, restart…)
//              and forwards  state.*  /  lobby  /  hello.<client>  to browsers.
//   SIM      — owns the one true Sim, steps it at the fixed tick rate, applies
//              cmd.*, publishes  state.full  (or  state.player.<seat>  with
//              interest filtering: INTEREST_RADIUS=900 node server.js).
// Clients never step a sim, so different browsers' maths can't drift apart.
//
// Seats: first to join flies blue (team 0), second flies red (team 1), the rest
// spectate. An empty seat is flown by the AI, so one person can still play.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const zlib = require('zlib');
const COMPRESS = process.env.COMPRESS !== '0';
const DELTA = process.env.DELTA !== '0'; // dead reckoning: send only what changed (DELTA=0 = whole battle every update, to compare) // gzip each screen's live stream (COMPRESS=0 to compare without)
const { Sim, TUNABLES, SONGS } = require('./sim.js');
const { createBus } = require('../shared/bus.js');
const AmannSettings = require('../shared/setting-defaults.js');
const { createRegistry } = require('../shared/settings-registry.js'); // build 69 [OURS - gap-fill]
const Wx = require('../shared/wx/agents.js');
const { ROOT: GEO_ROOT, validWeatherTiming } = require('../shared/wx/geo/model.js');

const PORT = parseInt(process.env.PORT || '8080', 10);
// Delivery cadence can be increased without changing deterministic 30 Hz simulation.
// 60 Hz halves the *maximum gateway polling wait* (33.3 -> 16.7 ms), not total RTT.
const SNAP_HZ = Math.max(10, Math.min(60, parseInt(process.env.SNAP_HZ || '30', 10) || 30)); // battle snapshots per second to each screen
const ROOT = __dirname;
const JS = 'text/javascript; charset=utf-8';
const STATIC = {
  '/command-menu.css': ['command-menu.css', 'text/css; charset=utf-8'],
  '/command-menu-model.js': ['command-menu-model.js', JS],
  '/command-menu.js': ['command-menu.js', JS],
  '/deployment-hud.js': ['deployment-hud.js', JS],
  '/aa-combat-model.js': ['aa-combat-model.js', JS],
  '/aa-combat-hud.js': ['aa-combat-hud.js', JS],
  '/orbital-command.html': ['orbital-command.html', 'text/html; charset=utf-8'],
  '/aa-orbital-bridge.js': ['aa-orbital-bridge.js', JS],
  '/aa-planet.js': ['aa-planet.js', JS], '/shared/wx/bands.js': ['../shared/wx/bands.js', JS],
  '/shared/wx/bands-worker.js': ['../shared/wx/bands-worker.js', JS], '/shared/wx/front-danger.js': ['../shared/wx/front-danger.js', JS], '/shared/wx/planet-globe.js': ['../shared/wx/planet-globe.js', JS], '/shared/wx/rad-map.js': ['../shared/wx/rad-map.js', JS],
  '/components.html': ['components.html', 'text/html; charset=utf-8'],
  '/private-view.js': ['private-view.js', JS],
  '/aa-garage-editor.js': ['aa-garage-editor.js', JS],
  '/aa-combat.css': ['aa-combat.css', 'text/css; charset=utf-8'],
  '/combat.html': ['combat.html', 'text/html; charset=utf-8'], '/fleet-lab.html': ['fleet-lab.html', 'text/html; charset=utf-8'], '/fleet-lab.js': ['fleet-lab.js', JS], '/modules/fleet-blocks.js': ['modules/fleet-blocks.js', JS], '/modules/fleet-equipment.js': ['modules/fleet-equipment.js', JS], '/modules/fleet-salvage.js': ['modules/fleet-salvage.js', JS], '/modules/fleet-vector.js': ['modules/fleet-vector.js', JS], '/orbital-mission.html': ['orbital-mission.html', 'text/html; charset=utf-8'], '/settings-ui.js': ['settings-ui.js', JS], '/weather-time.js': ['weather-time.js', JS], '/orbital-mission.js': ['orbital-mission.js', JS], '/orbital-ui.js': ['orbital-ui.js', JS], '/06-descent/sim.js': ['../06-descent/sim.js', JS], '/perf.html': ['perf.html', 'text/html; charset=utf-8'], '/perf-history.html': ['perf-history.html', 'text/html; charset=utf-8'], '/world-gpu.js': ['world-gpu.js', JS], '/ship-gpu.js': ['ship-gpu.js', JS], '/projectile-gpu.js': ['projectile-gpu.js', JS], '/sim.js': ['sim.js', JS], '/data/combat-data.js': ['data/combat-data.js', JS], '/ship-store.js': ['ship-store.js', JS], '/sfx.js': ['sfx.js', JS],
  '/shared/bus.js': ['../shared/bus.js', JS], '/shared/constants.js': ['../shared/constants.js', JS], '/shared/setting-defaults.js': ['../shared/setting-defaults.js', JS], '/shared/wx/smooth-frames.js': ['../shared/wx/smooth-frames.js', JS], '/shared/wx/rng.js': ['../shared/wx/rng.js', JS],
  '/shared/wx/field.js': ['../shared/wx/field.js', JS], '/shared/wx/global.js': ['../shared/wx/global.js', JS],
  '/shared/wx/geo/model.js': ['../shared/wx/geo/model.js', JS],
  '/shared/wx/geo/view.js': ['../shared/wx/geo/view.js', JS],
  '/shared/wx/agents.js': ['../shared/wx/agents.js', JS], '/shared/wx/render.js': ['../shared/wx/render.js', JS], '/shared/wx/gpu.js': ['../shared/wx/gpu.js', JS],
};
const WX_LEAD = 2;     // keyframes the weather runs ahead; screens never get further ahead than this
const WX_PER_TICK = require('../shared/constants.js').WX_PER_TICK; // battle ticks per weather tick (30 Hz battle, 10 Hz weather)
// Events screens need for effects and sound (everything else stays server-side).
const FORWARD = new Set(['detonation', 'weakDown', 'fired', 'crystallizing', 'dodge', 'locked', 'built', 'salvage', 'victory', 'refocus', 'note', 'lane', 'launch', 'deployed']);
const MODES = ['skirmish', 'carrier', 'beat', 'stress', 'fleet'];
const FLY = new Set(['grab', 'aim', 'release', 'dodge', 'refocus', 'order', 'lane', 'launchHold', 'launchRelease', 'launchMode', 'nextShip']);
const {SEAT_LIMIT, TEAMS} = require('./circular/scale'); // build 60: AMANN_MAX_SEATS (default 8); build 73: TEAMS = roster.teams
const {teamOfSeat} = require('./ship-store.js'); // build 73: team = seat mod roster.teams (2 = the old seat & 1)
const TICK = require('./circular/tick-config'); // M1: AMANN_TICK=conductor|clock
const MAX_SEATS = Math.max(2, Math.min(SEAT_LIMIT, parseInt(process.env.SEATS || String(SEAT_LIMIT), 10))); // players; team = seat mod roster.teams (default 2: even blue, odd red)

// ---------------------------------------------------------------- SIM service
function startSimService(bus, opts) {
  let seed = (Math.random() * 0xFFFFFFFF) >>> 0;
  let overrides = {};
  let dropSeats;
  let mode = 'skirmish';
  let song = 'assault';
  let count = 150; // stress test: ships per side
  let sim = null;
  let aiEnabled = false;
  let speed = 0.5, paused = false, stationaryTest = false;
  const seated = new Array(MAX_SEATS).fill(false); // which player seats are taken (build 73: sized by the open-roster seat cap, was seats.max even when AMANN_MAX_SEATS differed)
  const humans = [false, false];
  const fleets = {}; // Fleet Battle drafts, by seat
  let pendingEvents = [];
  const interest = opts.interestRadius > 0 ? opts.interestRadius : 0;

  // Weather: the weather SERVICE (agent + keyframe log) runs separately — in
  // this process by default, or as its own program (weather-service.js) over
  // NATS. This sim only tells it when to reset (wx.ctl) and what time it is
  // (wx.clock), and is a weather client that samples every ship's zone each
  // loop (no effects yet).
  let wx = null, lastReset = null, wxStats = { published: 0, logSize: 0, active: false };
  let lastWeatherHello = 0;
  let needKeyframe = true;
  bus.subscribe('sim.keyframe', () => { needKeyframe = true; });
  // Gateways may attach after this worker has started. Re-publish the current
  // settings on request instead of relying on a one-time NATS Core message.
  bus.subscribe('sim.settings.get', () => publishSettings()); // a screen joined: send it everything next update
  const wxOut = new Float64Array(12), zoneCount = [0, 0, 0, 0];
  bus.subscribe('wx.stats', m => { if (m) wxStats = m; });
  bus.subscribe('wx.hello', () => {
    // NATS subscriptions and startup messages are asynchronous. Respond to repeated
    // weather discovery with the latest sky config; don't rely on one-shot hello.
    lastWeatherHello = Date.now();
    if (lastReset) bus.publish('wx.ctl', lastReset);
  }); // a weather service (re)started: tell it the current sky
  function newWeather() {
    if (wx) wx.client.stop();
    const sky = Wx.skyForArena(sim.T.arenaRadius);
    // Ship zones only need a coarse grid (cells ~16 units; local detail is +-24 anyway): 4x cheaper to bake.
    const client = Wx.createWeatherClient(bus, { res: 16 });
    wx = { client: client, half: sky.worldSize / 2 };
    lastReset = { type: 'reset', seed: (seed ^ 0x5EED5EED) >>> 0, sky: sky, kfEvery: 5, lead: WX_LEAD };
    bus.publish('wx.ctl', lastReset);
  }
  function newSim() {
    sim = new Sim(seed, overrides, null, { mode: mode, song: song, count: count, stationaryTest, dropSeats, seatLimit: MAX_SEATS, teams: TEAMS,
                                           fleets: Object.keys(fleets).filter(k => seated[k]).map(k => Object.assign({}, fleets[k], { ctl: +k })) });
    sim.human = humans.slice();
    sim.benchmarkNoAutonomy = !aiEnabled;
    sim.profile = true; sim.prof = {};
    sim.setControllers(seated.map((on, k) => (on ? k : -1)).filter(k => k >= 0));
    pendingEvents = [];
    newWeather();
  }
  newSim();
  const settings = () => ({ speed: speed, paused: paused, seed: seed, overrides: overrides, dropSeats, mode: mode, song: song, count: count,
                            stationaryTest, aiEnabled: aiEnabled, simWorkers: 1, drafted: Object.keys(fleets).filter(k => seated[k]).map(Number) });
  const publishSettings = () => bus.publish('sim.settings', settings());

  // Seats: the gateway tells us which sides a person is flying.
  bus.subscribe('seat.*', (msg, subject) => {
    const seat = +subject.split('.')[1], team = teamOfSeat(seat, TEAMS);
    seated[seat] = !!msg.human;
    humans[team] = seated.some((on, k) => on && teamOfSeat(k, TEAMS) === team);
    sim.setHuman(team, humans[team]);
    sim.setControllers(seated.map((on, k) => (on ? k : -1)).filter(k => k >= 0)); // re-deal the side's ships
  });
  // Flying and building: one subject per seat.
  bus.subscribe('cmd.*', (cmd, subject) => {
    const seat = +subject.split('.')[1], team = teamOfSeat(seat, TEAMS);
    if (!(seat >= 0 && seat < MAX_SEATS) || !cmd || typeof cmd.type !== 'string') return;
    if (FLY.has(cmd.type)) {
      sim.command({ type: cmd.type, unit: Number.isInteger(cmd.unit) ? cmd.unit : undefined, angle: +cmd.angle,
                    lane: typeof cmd.lane === 'string' ? cmd.lane : undefined, index: Number.isInteger(cmd.index) ? cmd.index : undefined,
                    team: team, ctl: seat });
    } else if (cmd.type === 'build' && typeof cmd.cls === 'string') {
      sim.command({ type: 'build', cls: cmd.cls, team: team });
    }
  });
  // Shared settings any player may change.
  bus.subscribe('ctl', cmd => {
    if (!cmd || typeof cmd.type !== 'string') return;
    switch (cmd.type) {
      case 'fleet': // a player's Fleet Battle draft (the gateway adds the seat)
        if (Number.isInteger(cmd.seat) && cmd.seat >= 0 && cmd.seat < MAX_SEATS && cmd.fleet && typeof cmd.fleet === 'object') fleets[cmd.seat] = cmd.fleet;
        return publishSettings();
      case 'speed':
        if (+cmd.value >= 0.1 && +cmd.value <= 2) speed = +cmd.value;
        return publishSettings();
      case 'ai':
        aiEnabled = cmd.enabled === true;
        sim.benchmarkNoAutonomy = !aiEnabled;
        return publishSettings();
      case 'pause':
        paused = !!cmd.value;
        return publishSettings();
      case 'restart':
        if (cmd.newSeed) seed = (Math.random() * 0xFFFFFFFF) >>> 0;
        if (cmd.mode === 'circular' && Array.isArray(cmd.dropSeats)) { mode = 'circular'; dropSeats = cmd.dropSeats; }
        else if (MODES.indexOf(cmd.mode) >= 0) mode = cmd.mode;
        stationaryTest=mode==='stress'&&cmd.stationaryTest===true;
        if (typeof cmd.song === 'string' && SONGS[cmd.song]) song = cmd.song;
        if (Number.isInteger(cmd.count) && cmd.count >= 10 && cmd.count <= 1000) count = cmd.count;
        newSim();
        publishSettings();
        return bus.publish('sim.restarted', settings());
      case 'tune': {
        if (!(cmd.key in TUNABLES)) return;
        const t = TUNABLES[cmd.key], v = +cmd.value;
        if (!(v >= t.min && v <= t.max)) return;
        overrides[cmd.key] = v;
        sim.T[cmd.key] = v; // structural ones (hazards, arena) apply on next restart
        return publishSettings();
      }
    }
  });

  // Performance, reported to every screen twice a second.
  const perf = { stepMs: 0, stepMax: 0, ticks: 0, wxMs: 0, snapMs: 0, loops: 0, behind: 0, lagMax: 0, since: Date.now() };
  const ms = t0 => Number(process.hrtime.bigint() - t0) / 1e6;
  const perfTimer = setInterval(() => {
    const L = Math.max(1, perf.loops), T = Math.max(1, perf.ticks);
    bus.publish('sim.perf', {
      ships: sim.units.length, alive: sim.units.filter(u => u.state === 'alive').length,
      stepMs: +(perf.stepMs / T).toFixed(2), stepMax: +perf.stepMax.toFixed(1), budgetMs: +(1000 / sim.T.tickRate).toFixed(1),
      ticksPerSec: perf.ticks * 2, wxMs: +(perf.wxMs / L).toFixed(2), snapMs: +(perf.snapMs / L).toFixed(2),
      snapHz: SNAP_HZ, behind: perf.behind, zones: zoneCount.slice(),
      wxKf: wxStats.published, wxLog: wxStats.logSize, wxActive: !!wxStats.active, wxReady: !!(wx && wx.client.cur.ready),
      wxReceived: wx ? wx.client.stats.received : 0, wxHelloAge: lastWeatherHello ? Date.now() - lastWeatherHello : -1,
      bus: bus.nats ? 'nats' : 'in-process', busPrefix: bus.prefix || '', mem: Math.round(process.memoryUsage().heapUsed / 1048576),
      // For the load page: total ms spent per part over this window (sim phases + server work).
      windowSec: (Date.now() - perf.since) / 1000, cpu: Object.assign({}, sim.prof, { weather: perf.wxMs, snapshot: perf.snapMs }),
      lagMax: Math.round(perf.lagMax), projectiles: sim.projectiles.filter(p => p.active).length, mode: mode, stationaryTest,
    });
    sim.prof = {};
    perf.stepMs = perf.stepMax = perf.ticks = perf.wxMs = perf.snapMs = perf.loops = perf.behind = perf.lagMax = 0; perf.since = Date.now();
  }, 500);

  // Fixed-tick loop, scaled by the shared game speed. State goes out every loop.
  let acc = 0, last = process.hrtime.bigint();
  const timer = setInterval(() => {
    const now = process.hrtime.bigint();
    const dt = Math.min(0.25, Number(now - last) / 1e9);
    perf.lagMax = Math.max(perf.lagMax, dt * 1000 - 1000 / SNAP_HZ); // how late this loop ran (event-loop lag)
    last = now;
    if (!paused) acc += dt * speed;
    const stepLen = 1 / sim.T.tickRate;
    let n = 0;
    while (acc >= stepLen && n < 8) {
      const t0 = process.hrtime.bigint();
      sim.step();
      const st = ms(t0);
      perf.stepMs += st; perf.stepMax = Math.max(perf.stepMax, st); perf.ticks++;
      for (const e of sim.events) if (FORWARD.has(e.type)) pendingEvents.push(e.type === 'fired' ? { type: 'fired', unit: e.unit } : e);
      acc -= stepLen; n++;
    }
    if (acc >= stepLen) { perf.behind++; acc = Math.min(acc, stepLen * 8); } // the sim couldn't keep up this loop
    // Weather: bring the sky up to now, then sample every ship's zone.
    const t1 = process.hrtime.bigint();
    const wt = sim.tick / WX_PER_TICK;
    bus.publish('wx.clock', { t: wt }); // the weather service keeps the sky 2 keyframes ahead of this
    if (wx.client.setTime(wt)) {
      zoneCount[0] = zoneCount[1] = zoneCount[2] = zoneCount[3] = 0;
      for (const u of sim.units) {
        if (u.state !== 'alive') continue;
        wx.client.sampleLocal(u.x + wx.half, u.y + wx.half, wxOut);
        u.zone = wxOut[0]; zoneCount[wxOut[0]]++;
      }
    }
    perf.wxMs += ms(t1);
    const t2 = process.hrtime.bigint();
    if (interest) {
      for (const team of [0, 1]) bus.publish('state.player.' + team, sim.snapshot(pendingEvents, { team: team, radius: interest }));
    }
    // Dead reckoning: usually only ships whose path changed; a full refresh every
    // second and whenever someone joins (sim.keyframe).
    const full = DELTA ? sim.snapshotDelta(pendingEvents, needKeyframe) : sim.snapshot(pendingEvents);
    needKeyframe = false;
    bus.publish('state.full', full); // spectators (and everyone when not filtering)
    perf.snapMs += ms(t2); perf.loops++;
    pendingEvents = [];
  }, 1000 / SNAP_HZ);

  publishSettings();
  return { get sim() { return sim; }, get weather() { return wx; }, settings: settings, stop() { clearInterval(timer); clearInterval(perfTimer); } };
}

// ------------------------------------------------------------ WEATHER service
// The global weather agent + keyframe log. Runs here by default, or on its own
// (node weather-service.js) over NATS. Listens: wx.ctl (reset to a new sky),
// wx.clock (battle time). Publishes: wx.global.kf (via the agent), answers
// wx.kf.get (via the log), wx.stats, and wx.hello on start.
function startWeatherService(bus) {
  let agent = null, log = null;
  let currentResetKey = null;
  bus.subscribe('wx.ctl', m => {
    if (!m || m.type !== 'reset') return;
    const resetKey = JSON.stringify([m.seed, m.sky, m.kfEvery, m.lead]);
    // Idempotent handshake: retries must not restart the weather clock.
    if (agent && currentResetKey === resetKey) return;
    currentResetKey = resetKey;
    if (log) log.stop();
    log = Wx.startKeyframeLog(bus);
    agent = Wx.startGlobalAgent(bus, { seed: m.seed >>> 0, overrides: m.sky, kfEvery: m.kfEvery || 5, lead: m.lead === undefined ? 2 : m.lead });
    agent.advanceTo(0); // the first keyframes go out at once
  });
  bus.subscribe('wx.clock', m => { if (agent && m && m.t >= 0) agent.advanceTo(m.t); });
  const timer = setInterval(() => {
    bus.publish('wx.stats', { published: agent ? agent.published : 0, logSize: log ? log.log.size : 0, active: !!agent });
    // Repeat discovery while waiting for a reset. Core NATS messages are not durable.
    if (!agent) bus.publish('wx.hello', {});
  }, 500);
  bus.publish('wx.hello', {});
  return { stop() { clearInterval(timer); } };
}

// ------------------------------------------------------------ GATEWAY service
function startGateway(bus, opts) {
  TICK.validate(); // M1: a bad AMANN_TICK, or clock without the durable game and AMANN_RECORDER=on, stops here with a clear message
  const drop = process.env.CIRCULAR_DROP === '1' ? require('./circular-lobby').createCircularLobby(bus,MAX_SEATS,{deployment:process.env.CIRCULAR_DURABLE==='1'&&process.env.CIRCULAR_DEPLOYMENT==='manifest-v1',mining:process.env.CIRCULAR_MINING==='rook-v1',passwords:process.env.AMANN_MINI_MMO==='1',...(process.env.AMANN_MINI_MMO==='1'?{storePath:path.join(process.env.CIRCULAR_DATA_DIR,'lobby-roster.json'),hasWorld:()=>{const file=path.join(process.env.CIRCULAR_DATA_DIR,'coordinator.sqlite');if(!fs.existsSync(file))return false;const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(file,{readOnly:true});try{return !!d.prepare('SELECT record FROM world WHERE id=1').get();}finally{d.close();}}}: {})}) : null;
  const clients = new Map(); // id -> { res, seat }
  const seats = new Array(MAX_SEATS).fill(null); // client id in each player seat, up to the open-roster seat cap (team = seat mod roster.teams)
  // Recovery reads presence from the gateway that still owns the SSE sessions.
  const offCircularSeats = bus.subscribe('circular.seats.get', (_m,_s,reply) => {
    if (reply) bus.publish(reply,{seats:seats.flatMap((clientId,seat)=>clientId===null?[]:[seat])});
  });
  let settings = {};
  const filtered = opts.interestRadius > 0;

  let bytesOut = 0;
  // Every message to a screen goes through here. With gzip, each write is flushed
  // straight away (sync flush) so nothing waits in the compressor; c.wire counts
  // the compressed bytes that actually cross the network.
  function write(c, text) {
    c.bytes += text.length; bytesOut += text.length;
    if (c.gz) { c.gz.write(text); c.gz.flush(zlib.constants.Z_SYNC_FLUSH); }
    else { c.res.write(text); c.wire += text.length; }
  }
  function send(c, type, data) { write(c, 'event: ' + type + '\ndata: ' + JSON.stringify(data) + '\n\n'); }
  function broadcast(type, data) { const text = 'event: ' + type + '\ndata: ' + JSON.stringify(data) + '\n\n'; for (const c of clients.values()) write(c, text); }
  function lobby() { return Object.assign({ seats: seats.map(s => s !== null), players: clients.size }, settings); }
  let geoWeather = null, geoAt = 0, geoStatus, geoStatusAt = 0;
  bus.subscribe(GEO_ROOT + '.region.status', status => {
    geoStatus = status;
    geoStatusAt = Date.now();
  });
  // The planet's band weather runs here from server start (shared/wx/planet-weather.js): every screen gets the same
  // rad maps, so every player sees the same planet. AMANN_PLANET_WEATHER=0 turns it off; AMANN_PLANET_SEED picks the sky.
  // Build 70: setting weather.model picks the path (restart scope). bandlab (default) starts these maps; blobSky, stormLab and geo keep their own
  // existing paths (the blob sky service, the Storm Lab page, geographic weather) and nothing is deleted. weather.stepMs paces the planet step.
  const weatherModel = AmannSettings.get('weather.model');
  if (weatherModel !== 'bandlab') console.log('Weather model ' + weatherModel + ': Band Lab planet maps are not started.');
  const planetWx = process.env.AMANN_PLANET_WEATHER === '0' || weatherModel !== 'bandlab' ? null : require('../shared/wx/planet-weather.js').startPlanetWeather({
    msPerStep: AmannSettings.get('weather.stepMs'),
    seed: (+process.env.AMANN_PLANET_SEED || 42/* setting name: planet.seed (planet shape; not the battle sim.seed) */) >>> 0, onMap: m => broadcast('wx-rad', m) });
  function hello(c, id) {
    send(c, 'hello', Object.assign({ id: id, seat: c.seat, admin: c.admin === true }, lobby()));
    if (planetWx) for (const m of planetWx.latest()) send(c, 'wx-rad', m);
    if (geoWeather && Date.now() - geoAt < Math.min(AmannSettings.get('weather.viewFrameExpiryMaxMs'), geoWeather.validForMs || AmannSettings.get('weather.viewFrameExpiryMs'))) send(c, 'wx-geo', geoWeather);
  }
  bus.subscribe(GEO_ROOT + '.visual', frame => {
    if (!frame?.grid || !Array.isArray(frame.nodes)) return;
    geoWeather = frame;
    geoAt = Date.now();
    broadcast('wx-geo', frame);
  });

  bus.subscribe('sim.settings', s => { settings = s; broadcast('lobby', lobby()); });
  // Request settings when the gateway first attaches; repeat while waiting.
  // Core NATS has no retained last-value semantics.
  const settingsDiscovery = setInterval(() => {
    if (!settings || settings.seed === undefined) bus.publish('sim.settings.get', {});
  }, 1000);
  bus.publish('sim.settings.get', {});
  bus.subscribe('sim.restarted', next => { if(next&&typeof next.mode==='string')settings=next;for (const [id, c] of clients) hello(c, id); });
  // Weather keyframes go to screens only up to "now + lead": a screen must
  // never hold far-future weather (that would be a perfect forecast).
  let simTick = 0, wxHeld = [], snapBytes = 0, gwMs = 0;
  const watchers = new Set(); // load-page viewers: perf numbers only, no seat
  const wxCap = kf => Math.floor(simTick / WX_PER_TICK / kf.every) + WX_LEAD;
  function flushWx() {
    if (!wxHeld.length) return;
    const keep = [];
    for (const kf of wxHeld) { if (kf.kf <= wxCap(kf)) broadcast('wx', kf); else keep.push(kf); }
    wxHeld = keep;
  }
  bus.subscribe('wx.global.kf', kf => {
    if (kf.kf === 0) wxHeld = []; // a new sky (restart): drop anything held from the old one
    wxHeld.push(kf); flushWx();
  });
  bus.subscribe('sim.restarted', () => { simTick = 0; });

  const PrivateView = require('./private-view');
  // The code every full frame goes through: from state.full (AMANN_TICK=conductor, and the in-process sim) or, in
  // AMANN_TICK=clock, from the frame this gateway merges out of the workers' slices (just below).
  function onFrame(snap) {
    const g0 = process.hrtime.bigint();
    simTick = snap.tick; flushWx();
    // Interiors are private to the captain: split them off the shared snapshot and send each seat only its own.
    const priv = PrivateView.split(snap);
    const text = 'event: snap\ndata: ' + JSON.stringify(snap) + '\n\n';
    snapBytes = text.length;
    for (const c of clients.values()) if (!filtered || c.seat < 0) write(c, text);
    for (const c of clients.values()) {
      const mine = c.seat >= 0 ? priv[c.seat] : null, body = mine ? JSON.stringify(mine) : '';
      if (body && body !== c.privSent) { c.privSent = body; write(c, 'event: priv\ndata: ' + body + '\n\n'); }
    }
    gwMs += Number(process.hrtime.bigint() - g0) / 1e6;
  }
  bus.subscribe('state.full', onFrame);
  // M1 (AMANN_TICK=clock): the conductor publishes no state.full. The gateway reads every worker's slice (combat.slice.<w>), merges
  // the slices of a tick with circular/slice-merge.js (the conductor's old merge) and feeds the result into onFrame, so a client cannot
  // tell the difference. Build 65: the conductor publishes the economy (combat.economy) only when it changed, so the gateway keeps
  // the latest one and builds frame.mining itself (mining.presentation) the moment a tick's slices are complete. It never waits for an
  // economy message: a tick uses the newest economy it has of tick+1 or older. Only the very first frames are held (no economy yet).
  let mergeMs = 0, mergeFrames = 0;
  if (TICK.CLOCK) {
    const {mergeFrame} = require('./circular/slice-merge'), {WORKER_COUNT, SHARDS} = require('./circular/scale'), S = TICK.SUBJECTS;
    const miningView = require('./circular/mining');
    const WAIT_SLICES_MS = 250, HOLD_FIRST_ECONOMY_MS = 2000;
    const entries = new Map(), economies = []; // slice tick -> {roundId, slices, firstAt, completeAt}; economies: ascending [{tick, roundId, economy}]
    let epochSeen = 0, flushTimer = null, flushSoon = null;
    const forget = () => { entries.clear(); economies.length = 0; };
    const timeline = m => { // slices and economy of an older authority epoch belong to a timeline that recovery has replaced
      if (!m || !Number.isInteger(m.epoch) || !Number.isInteger(m.tick)) return false;
      if (m.epoch < epochSeen) return false;
      if (m.epoch > epochSeen) { epochSeen = m.epoch; forget(); }
      return true;
    };
    // The newest economy that is not newer than `tick` (the economy a frame of slice tick T shows is the one of tick T+1).
    const economyAt = (tick, roundId) => { for (let i = economies.length - 1; i >= 0; i--) if (economies[i].tick <= tick) return economies[i].roundId === roundId ? economies[i] : null; return null; };
    // Run once, after the messages that are already waiting in this turn of the event loop (no timer, no wait).
    const flushNext = () => { if (!flushSoon) flushSoon = setImmediate(() => { flushSoon = null; flush(); }); };
    function flush() {
      clearTimeout(flushTimer); flushTimer = null;
      for (const tick of [...entries.keys()].sort((a, b) => a - b)) {
        const e = entries.get(tick);
        if (e.slices.size < WORKER_COUNT) { // a slice that never comes must not hold the newer ticks back for long
          if (Date.now() - e.firstAt > WAIT_SLICES_MS) { entries.delete(tick); continue; }
          flushTimer = flushTimer || setTimeout(flush, WAIT_SLICES_MS); break;
        }
        const econ = settings.mining ? economyAt(tick + 1, e.roundId) : null;
        if (settings.mining && !econ) { // no economy yet (the first frames after a start): held until the first economy message arrives
          if (Date.now() - e.completeAt > HOLD_FIRST_ECONOMY_MS) { entries.delete(tick); continue; }
          break;
        }
        entries.delete(tick);
        if (!Array.isArray(settings.dropSeats)) continue; // settings not here yet: cannot merge
        const m0 = process.hrtime.bigint(), slices = SHARDS.map(w => e.slices.get(w));
        const frame = mergeFrame(slices, settings);
        if (econ) frame.mining = miningView.presentation(settings, e.roundId, econ.economy, slices);
        mergeMs += Number(process.hrtime.bigint() - m0) / 1e6; mergeFrames++;
        onFrame(frame);
      }
      // Keep the newest economy at or before the oldest tick still waiting, and everything after it.
      const floor = entries.size ? Math.min(...entries.keys()) : Infinity;
      while (economies.length > 1 && economies[1].tick <= floor + 1) economies.shift();
    }
    bus.subscribe(S.slices, m => {
      if (!timeline(m) || !Number.isInteger(m.shard) || m.shard < 0 || m.shard >= WORKER_COUNT) return;
      let e = entries.get(m.tick);
      if (!e || e.roundId !== m.roundId) entries.set(m.tick, e = {roundId: m.roundId, slices: new Map(), firstAt: Date.now(), completeAt: 0});
      e.slices.set(m.shard, m);
      if (e.slices.size === WORKER_COUNT) { e.completeAt = Date.now(); flushNext(); }
    });
    bus.subscribe(S.economy, m => {
      if (!timeline(m) || !m.economy) return; // a message without `economy` (AMANN_SETTLE=tick sends the presentation every tick) changes nothing here
      const at = economies.findIndex(x => x.tick >= m.tick);
      if (at >= 0 && economies[at].tick === m.tick) economies[at] = {tick: m.tick, roundId: m.roundId, economy: m.economy};
      else economies.splice(at < 0 ? economies.length : at, 0, {tick: m.tick, roundId: m.roundId, economy: m.economy});
      flushNext();
    });
  }
  bus.subscribe('state.player.*', (snap, subject) => {
    const team = +subject.split('.')[2], text = 'event: snap\ndata: ' + JSON.stringify(snap) + '\n\n';
    for (const c of clients.values()) if (c.seat >= 0 && teamOfSeat(c.seat, TEAMS) === team) write(c, text);
  });
  // Performance: the sim's numbers plus what this gateway is sending.
  const systemProcs = new Map();
  bus.subscribe('sys.proc.*', (m) => { if (m && m.role) systemProcs.set(m.role, m); });
  let perfAt = Date.now();
  bus.subscribe('sim.perf', p => {
    const now = Date.now(), secs = Math.max(0.1, (now - perfAt) / 1000);
    perfAt = now;
    // What actually crosses the network (compressed) vs the text before compression.
    let maxWire = 0, maxRaw = 0, wireTotal = 0;
    for (const c of clients.values()) {
      maxWire = Math.max(maxWire, c.wire / secs); maxRaw = Math.max(maxRaw, c.bytes / secs);
      wireTotal += c.wire; c.bytes = 0; c.wire = 0;
    }
    const msg = Object.assign({ screens: clients.size, snapKB: +(snapBytes / 1024).toFixed(1), outKBs: Math.round(wireTotal / secs / 1024),
                                perScreenKBs: Math.round(maxWire / 1024), rawPerScreenKBs: Math.round(maxRaw / 1024), compressed: COMPRESS }, p);
    if (now - geoStatusAt < 3000) msg.geographicWeather = geoStatus;
    msg.cpu = Object.assign({}, p.cpu, { sending: gwMs });
    if (TICK.CLOCK) { msg.gatewayMergeMs = +(mergeMs / Math.max(1, mergeFrames)).toFixed(3); msg.cpu.merging = mergeMs; mergeMs = 0; mergeFrames = 0; }
    const recent = [...systemProcs.values()].filter(x => now - x.t < 4000);
    msg.system = { cores: recent[0]?.cores || [], processes: recent.map(x => ({role:x.role,pid:x.pid,cpuCorePercent:x.cpuCorePercent,rssMB:x.rssMB,bus:x.bus})) };
    gwMs = 0;
    broadcast('perf', msg);
    const text = 'event: perf\ndata: ' + JSON.stringify(msg) + '\n\n';
    for (const w of watchers) w.write(text);
    bytesOut = 0;
  });

  function takeSeat(id) {
    for (let t = 0; t < MAX_SEATS; t++) if (seats[t] === null) { seats[t] = id; bus.publish('seat.' + t, { human: true }); return t; }
    return -1;
  }
  function leave(id) {
    const c = clients.get(id);
    if (!c) return;
    clients.delete(id);
    if (c.seat >= 0 && seats[c.seat] === id) {
      if (drop) drop.detach(c.seat);
      seats[c.seat] = null;
      bus.publish('seat.' + c.seat, { human: false });
      // Hand the empty seat to a spectator if one is waiting.
      for (const [oid, oc] of clients) if (oc.seat < 0) {
        oc.seat = c.seat; seats[c.seat] = oid; bus.publish('seat.' + c.seat, { human: true }); hello(oc, oid); break;
      }
    }
    broadcast('lobby', lobby());
  }

  // First line of defence for the bus: the same per-seat limits as the conductor (AMANN_INTAKE_LIMITS=1), in drop mode only.
  const intakeLimits = drop && process.env.AMANN_INTAKE_LIMITS === '1' ? require('./circular/intake').createIntakeLimits() : null;
  // Admin-only server controls (restart, tune, speed, pause, ai). Setting AMANN_ADMIN:
  // 'local' (default: only the game host's own browser), 'token' (AMANN_ADMIN_TOKEN, sent as
  // ?admin= on /events or the X-Amann-Admin header), or 'open' (anyone; old behaviour).
  const ADMIN_CMDS = new Set(['restart', 'tune', 'speed', 'pause', 'ai']);
  // Build 69: the 'settings' admin command is answered by the gateway itself (it never reaches the sim or the conductor).
  //   { type:'settings', op:'get'|'set'|'reset'|'list', name, value, ref } -> one 'settings' event back to the sender.
  const registry = opts.registry || createRegistry({});
  function settingsCmd(c, cmd) {
    const reply = body => send(c, 'settings', Object.assign({ op: cmd.op, name: cmd.name, ref: cmd.ref }, body));
    const fail = e => reply({ ok: false, error: e.message, code: e.code || 'ERROR' });
    try {
      if (cmd.op === 'list') return reply({ ok: true, settings: registry.list() });
      if (cmd.op === 'get') return reply({ ok: true, value: registry.get(cmd.name), version: registry.version(cmd.name), scope: registry.scope(cmd.name) });
      if (cmd.op === 'set') return void registry.set(cmd.name, cmd.value, { admin: true, by: 'admin' }).then(r => reply(Object.assign({ ok: true }, r)), fail);
      if (cmd.op === 'reset') return void registry.reset(cmd.name, { admin: true, by: 'admin' }).then(r => reply(Object.assign({ ok: true }, r)), fail);
      reply({ ok: false, error: 'Unknown settings op', code: 'BAD_OP' });
    } catch (e) { fail(e); }
  }
  const ADMIN_MODE = ['local', 'token', 'open'].includes(process.env.AMANN_ADMIN) ? process.env.AMANN_ADMIN : 'local';
  const ADMIN_TOKEN = process.env.AMANN_ADMIN_TOKEN || '';
  function isAdmin(req, url) {
    if (ADMIN_MODE === 'open') return true;
    if (ADMIN_MODE === 'token') {
      const given = req.headers['x-amann-admin'] || url.searchParams.get('admin') || '';
      return ADMIN_TOKEN.length > 0 && given.length === ADMIN_TOKEN.length &&
        crypto.timingSafeEqual(Buffer.from(given), Buffer.from(ADMIN_TOKEN));
    }
    return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  }
  function route(c, cmd) {
    if (!cmd || typeof cmd.type !== 'string') return;
    if (intakeLimits && c.seat >= 0 && !intakeLimits.allow(c.seat, cmd.type).ok) return;
    if (cmd.type === 'settings') { if (c.admin) settingsCmd(c, cmd); return; } // build 69 [OURS - gap-fill]: same admin lock as 'tune'
    if(drop&&settings.mining&&['listPart','unlistPart','buyPart','installPart','uninstallPart'].includes(cmd.type)){
      if(c.seat>=0&&Number.isInteger(cmd.unit)&&Number.isSafeInteger(cmd.serial)&&cmd.serial>0)
        bus.publish('cmd.'+c.seat,{type:cmd.type,unit:cmd.unit,serial:cmd.serial,...(cmd.type==='listPart'&&Number.isSafeInteger(cmd.price)?{price:cmd.price}:{}),...(cmd.type==='installPart'&&Number.isInteger(cmd.x)&&Number.isInteger(cmd.y)?{x:cmd.x,y:cmd.y,rotation:Number.isInteger(cmd.rotation)?cmd.rotation:0}:{})});
      return;
    }
    if(drop&&settings.mining&&['launch','dockOwn','bayOpen','bayClose','redeploy','ascend','abortAscent','orbitUnload','orbitSell','orbitSellStation'].includes(cmd.type)){
      if(c.seat>=0&&Number.isInteger(cmd.unit))bus.publish('cmd.'+c.seat,{type:cmd.type,unit:cmd.unit});
      return;
    }
    if(drop&&settings.mining&&(cmd.type==='placeTile'||cmd.type==='removeTile')){ // corridors, doors, hatches, lockers (free tiles)
      if(c.seat>=0&&Number.isInteger(cmd.unit))bus.publish('cmd.'+c.seat,cmd.type==='placeTile'
        ?{type:'placeTile',unit:cmd.unit,tile:String(cmd.tile||'').slice(0,64),x:cmd.x|0,y:cmd.y|0,rotation:[0,90,180,270].includes(cmd.rotation)?cmd.rotation:0}
        :{type:'removeTile',unit:cmd.unit,uid:String(cmd.uid||'').slice(0,32)});
      return;
    }
    if(drop&&settings.mining&&['crewTake','crewLeave','crewPolicy','crewGrant'].includes(cmd.type)){ // crew claims (build 53); the owning worker judges them
      if(c.seat>=0&&Number.isInteger(cmd.unit)){
        const uid=String(cmd.uid||'').slice(0,32),on=cmd.on===true;
        if(cmd.type==='crewTake')bus.publish('cmd.'+c.seat,{type:'crewRelease',except:cmd.unit}); // one person, one station: leave a station on another section's ship first
        bus.publish('cmd.'+c.seat,cmd.type==='crewTake'?{type:'crewTake',unit:cmd.unit,uid}
          :cmd.type==='crewLeave'?{type:'crewLeave',unit:cmd.unit}
          :cmd.type==='crewPolicy'?{type:'crewPolicy',unit:cmd.unit,mode:String(cmd.mode||'').slice(0,8)}
          :{type:'crewGrant',unit:cmd.unit,seat:Number.isInteger(cmd.seat)?cmd.seat:String(cmd.seat||'').slice(0,16),...(cmd.uid!==undefined?{uid}:{}),on});
      }
      return;
    }
    if(drop&&settings.mining&&cmd.type==='garageService'){
      if(c.seat>=0&&Number.isInteger(cmd.unit)&&['recharge','repair','both'].includes(cmd.kind))bus.publish('cmd.'+c.seat,{type:'garageService',unit:cmd.unit,kind:cmd.kind,all:cmd.all===true});
      return;
    }
    if(drop&&settings.mining&&cmd.type==='serviceSet'){
      if(c.seat>=0&&Number.isInteger(cmd.unit)&&typeof cmd.enabled==='boolean')bus.publish('cmd.'+c.seat,{type:'serviceSet',unit:cmd.unit,enabled:cmd.enabled});
      return;
    }
    if(drop&&settings.mining&&cmd.type==='mineToggle'){
      if(c.seat>=0&&Number.isInteger(cmd.unit)&&typeof cmd.enabled==='boolean')bus.publish('cmd.'+c.seat,{type:'mineToggle',unit:cmd.unit,enabled:cmd.enabled});
      return;
    }
    if(drop&&settings.deployment&&cmd.type==='dropDestruct'){
      if(c.seat>=0&&Number.isInteger(cmd.unit))bus.publish('cmd.'+c.seat,{type:'dropDestruct',unit:cmd.unit});
      return;
    }
    if (drop && !FLY.has(cmd.type)) return;
    if (FLY.has(cmd.type) || cmd.type === 'build') {
      if (c.seat < 0) return; // spectators can't fly or build
      bus.publish('cmd.' + c.seat, cmd);
    } else if (cmd.type === 'fleet') {
      if (c.seat < 0) return;
      bus.publish('ctl', { type: 'fleet', seat: c.seat, fleet: cmd.fleet });
    } else if (ADMIN_CMDS.has(cmd.type) && c.admin) {
      bus.publish('ctl', cmd);
    }
  }

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if(drop && req.method==='GET' && url.pathname==='/component-history'){
      const pilot=clients.get(url.searchParams.get('id'));
      if(!pilot||pilot.seat<0){res.writeHead(403);return res.end();}
      const serial=Number(url.searchParams.get('serial')),after=Number(url.searchParams.get('after')??-1);
      if(!Number.isSafeInteger(serial)||serial<1||!Number.isSafeInteger(after)||after< -1){res.writeHead(400);return res.end();}
      try{
        const auth=JSON.parse(fs.readFileSync(path.join(process.env.CIRCULAR_DATA_DIR,'gateway-read.json'),'utf8'));
        require('./circular/protocol').send(bus,'circular.v1.cargo.provenance.'+require('../shared/constants.js').CARGO_PARTITION,{senderId:'G',authorityEpoch:0,token:auth.token},{actorId:'pilot:'+pilot.seat,serial,after},require('../shared/constants.js').RPC_TIMEOUT_MS)
        .then(r=>{res.writeHead(r.ok?200:403,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(r.result));})
        .catch(()=>{res.writeHead(503);res.end();});
      }catch{res.writeHead(503);res.end();}
      return;
    }
    if (drop && (url.pathname === '/' || url.pathname.startsWith('/drop/'))) return void drop.http(req,res,url);
    if (drop && req.method === 'POST' && url.pathname !== '/cmd') { res.writeHead(403); return res.end(); }
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(302, { Location: '/combat.html?net=1' }); res.end(); return;
    }
    // Component framework: art pack and shared code/data (read-only, no path escapes).
    if (req.method === 'GET' && (url.pathname.startsWith('/assets/components/') || url.pathname.startsWith('/shared/components/'))) {
      const assets = url.pathname.startsWith('/assets/components/');
      const base = assets ? path.resolve(ROOT, '../../assets/components') : path.resolve(ROOT, '../shared/components');
      const rel = decodeURIComponent(url.pathname.slice(assets ? '/assets/components/'.length : '/shared/components/'.length));
      const file = path.resolve(base, rel);
      const types = { '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.js': JS, '.mjs': JS, '.css': 'text/css; charset=utf-8', '.csv': 'text/csv', '.md': 'text/markdown; charset=utf-8' };
      const type = types[path.extname(file).toLowerCase()];
      if (!file.startsWith(base + path.sep) || !type || (!assets && /\.test\.js$/.test(file))) { res.writeHead(404); res.end(); return; }
      fs.readFile(file, (err, buf) => { if (err) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' }); res.end(buf); });
      return;
    }
    if (req.method === 'GET' && STATIC[url.pathname]) {
      const [file, type] = STATIC[url.pathname];
      fs.readFile(path.join(ROOT, file), (err, buf) => {
        if (err) { res.writeHead(500); res.end(); return; }
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
        res.end(buf);
      });
      return;
    }
    // Server load page: a perf-only stream (takes no seat) and a few stress-test controls.
    if (req.method === 'GET' && url.pathname === '/perf-events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
      res.write(': load page\n\n');
      watchers.add(res);
      req.on('close', () => watchers.delete(res));
      return;
    }
    if (req.method === 'POST' && url.pathname === '/perf-cmd') {
      if (!isAdmin(req, url)) { res.writeHead(403); res.end(); return; }
      let body = '';
      req.on('data', d => { body += d; if (body.length > 512) req.destroy(); });
      req.on('end', () => {
        try {
          const cmd = JSON.parse(body);
          if (cmd.type === 'restart' && ['stress', 'skirmish'].indexOf(cmd.mode) >= 0) bus.publish('ctl', { type: 'restart', newSeed: true, mode: cmd.mode, count: cmd.count | 0, stationaryTest:cmd.stationaryTest===true });
          else if (cmd.type === 'speed' || cmd.type === 'pause') bus.publish('ctl', cmd);
        } catch (e) { /* ignore malformed */ }
        res.writeHead(204); res.end();
      });
      return;
    }
    // Build 69: read-only list of every setting (no secrets exist here). Changing one needs the admin 'settings' command.
    // build 69 [OURS - gap-fill]: read-only settings list
    if (req.method === 'GET' && url.pathname === '/settings') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ backend: registry.backend, settings: registry.list().map(s => ({ name: s.name, value: s.value, default: s.default, scope: s.scope, version: s.version })) }));
      return;
    }
    // A screen that missed a weather keyframe fetches it from the log (never past the cap).
    if (req.method === 'GET' && url.pathname === '/wx') {
      const n = parseInt(url.searchParams.get('kf'), 10);
      if (!(n >= 0)) { res.writeHead(400); res.end(); return; }
      bus.request('wx.kf.get', { kf: n }, 1000).then(kf => {
        if (!kf || kf.kf > wxCap(kf)) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(kf));
      }, () => { res.writeHead(504); res.end(); });
      return;
    }
    if (req.method === 'GET' && url.pathname === '/events') {
      const assigned = drop ? drop.attach(url.searchParams.get('dropToken')) : -1;
      if (drop && assigned < 0) { res.writeHead(403); return res.end(); }
      const gzipOk = COMPRESS && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      res.writeHead(200, Object.assign({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store, no-transform', Connection: 'keep-alive' },
                                       gzipOk ? { 'Content-Encoding': 'gzip' } : {}));
      const id = crypto.randomBytes(8).toString('hex');
      const c = { res: res, seat: -1, bytes: 0, wire: 0, gz: null, admin: isAdmin(req, url) };
      if (gzipOk) {
        c.gz = zlib.createGzip({ level: 4 });
        c.gz.on('data', d => { c.wire += d.length; });
        c.gz.pipe(res);
        res.on('close', () => c.gz.destroy());
      }
      write(c, ': connected\n\n');
      clients.set(id, c);
      if (drop) { c.seat = assigned; seats[assigned] = id; bus.publish('seat.' + assigned,{human:true}); }
      else c.seat = takeSeat(id);
      hello(c, id);
      bus.publish('sim.keyframe', {}); // so it gets the whole battle on the next update
      broadcast('lobby', lobby());
      req.on('close', () => leave(id));
      return;
    }
    if (['GET', 'POST'].includes(req.method) && url.pathname === '/local-weather-timing') {
      const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
      const origin = req.headers.origin;
      const reply = (status, data) => {
        res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(data));
      };
      if (!local || (origin && origin !== 'http://' + req.headers.host)) {
        reply(403, { error: 'Weather timing is available from the game host.' });
        return;
      }
      if (!bus.nats) {
        reply(503, { error: 'Start geographic weather in Operations.' });
        return;
      }
      async function timing(message) {
        try {
          const answer = await bus.request(GEO_ROOT + '.timing', message, 500);
          if (!answer?.ok || !validWeatherTiming(answer) || answer.localTickMs === undefined) throw Error('Invalid timing reply');
          reply(200, answer);
        } catch {
          reply(503, { error: 'Regional weather coordinator unavailable.' });
        }
      }
      if (req.method === 'GET') {
        timing({});
        return;
      }
      let body = '';
      req.on('data', chunk => {
        body += chunk;
        if (body.length > 512) req.destroy();
      });
      req.on('end', () => {
        let message;
        try { message = JSON.parse(body); } catch { /* invalid JSON */ }
        if (!validWeatherTiming(message) ||
          (message.localTickMs === undefined && message.regionalTickMs === undefined)) {
          reply(400, { error: 'Use 16–4000 ms for local tiles or 350–4000 ms for regional weather.' });
          return;
        }
        timing({ localTickMs: message.localTickMs, regionalTickMs: message.regionalTickMs });
      });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/fleet-lab-live') {
      const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
      const origin = req.headers.origin;
      const reply = (status, data) => {
        res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(data));
      };
      if (!local || (origin && origin !== 'http://' + req.headers.host)) {
        reply(403, { error: 'Live salvage is available on the local gateway only' }); return;
      }
      if (!bus.nats || !settings.experimentalShards) {
        reply(503, { error: 'Start the two-worker game first' }); return;
      }
      let text = '';
      req.on('data', part => {
        text += part;
        if (text.length > 8192) req.destroy();
      });
      req.on('end', async () => {
        try {
          const m = JSON.parse(text);
          const slot = m.action === 'open' ? crypto.randomInt(2) : m.slot;
          if (![0, 1].includes(slot) || (m.action !== 'open' && typeof m.token !== 'string')) {
            reply(400, { error: 'Invalid salvage session' }); return;
          }
          const answer = await bus.request('fleet.lab.' + slot, m, 500);
          reply(answer.ok ? 200 : 400, { ...answer, slot });
        } catch (error) {
          reply(error instanceof SyntaxError ? 400 : 503, { error: 'Live ship worker unavailable' });
        }
      });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/cmd') {
      const c = clients.get(url.searchParams.get('id') || '');
      let body = '';
      req.on('data', d => { body += d; if (body.length > 4096) req.destroy(); });
      req.on('end', () => {
        if (!c) { res.writeHead(410); res.end(); return; }
        try { route(c, JSON.parse(body)); } catch (e) { /* ignore malformed */ }
        res.writeHead(204); res.end();
      });
      return;
    }
    res.writeHead(404); res.end();
  });
  // Keep idle SSE connections alive through phones' sleepy Wi-Fi.
  const ping = setInterval(() => { for (const c of clients.values()) write(c, ': ping\n\n'); }, 15000);
  server.on('close', () => { clearInterval(ping); clearInterval(settingsDiscovery); offCircularSeats(); planetWx?.stop(); });
  return { server: server, seats: seats, clients: clients };
}

// The services in one process, wired through a bus: the in-process one by
// default, or real NATS (opts.bus from connectBus). With opts.weatherExternal
// the weather service is left to its own program (weather-service.js).
function createServer(opts) {
  opts = Object.assign({ interestRadius: +(process.env.INTEREST_RADIUS || 0) }, opts || {});
  const bus = opts.bus || createBus();
  // Build 69: settings registry; in memory unless the caller (BUS set) hands in a loaded JetStream-backed one.
  const registry = opts.registry || createRegistry({});
  opts = Object.assign({}, opts, { registry: registry });
  const prevBound = AmannSettings.bind(registry); // AmannSettings.get() now asks the registry first
  const wxSvc = opts.weatherExternal ? null : startWeatherService(bus); // before the sim, so it hears the first reset
  const simSvc = startSimService(bus, opts);
  const gw = startGateway(bus, opts);
  gw.server.on('close', () => { simSvc.stop(); if (wxSvc) wxSvc.stop(); AmannSettings.bind(prevBound); });
  return { server: gw.server, get sim() { return simSvc.sim; }, seats: gw.seats, clients: gw.clients, bus: bus, registry: registry };
}

if (require.main === module) (async () => {
  // Optional: BUS=nats://localhost:4222 uses a real NATS server; WEATHER=external
  // leaves weather to `node weather-service.js` (on its own core).
  const bus = process.env.BUS ? await require('../shared/bus-nats.js').connectBus(process.env.BUS) : undefined;
  const weatherExternal = process.env.WEATHER === 'external';
  if (weatherExternal && !bus) console.warn('WEATHER=external needs BUS=nats://...; running weather in this process instead.');
  let registry; // build 69: BUS set = settings live in JetStream key-value (bucket amann_settings); otherwise in memory
  if (bus) { registry = createRegistry({ bus: bus }); await registry.load(); }
  const { server } = createServer({ bus: bus, registry: registry, weatherExternal: weatherExternal && !!bus });
  server.listen(PORT, '0.0.0.0', () => {
    console.log('Bus: ' + (bus ? 'NATS at ' + process.env.BUS + ' (namespace ' + (bus.prefix || '(none)') + ')' : 'in-process') + ' · weather: ' + (weatherExternal && bus ? 'separate program (weather-service.js)' : 'in this process'));
    console.log('Snapshot delivery: ' + SNAP_HZ + ' Hz; simulation: 30 Hz (unchanged).');
    console.log('Amann Assault LAN server running. Open one of these on each device:');
    const nets = os.networkInterfaces();
    for (const name in nets) for (const n of nets[name]) {
      if (n.family === 'IPv4' && !n.internal) console.log('  http://' + n.address + ':' + PORT + '/');
    }
    console.log('  http://localhost:' + PORT + '/   (this computer)');
    console.log('Players alternate blue / red (up to ' + MAX_SEATS + '); empty sides are flown by the AI.');
    console.log('Server load page: http://localhost:' + PORT + '/perf.html');
  });
})().catch(e => { console.error(e.message || e); process.exit(1); });

module.exports = { createServer, startWeatherService, startSimService, startGateway };
