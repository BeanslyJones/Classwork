'use strict';
// Simulated players for network-load testing. Node 22+, no dependencies.
//
//   node tools\sim-players.cjs --url http://127.0.0.1:8083 --pilots 4 --seconds 60
//
// Each simulated pilot joins the lobby the way the browser does (when the game runs the Circular Drop lobby), opens its live
// event stream (gzip, like a browser), and sends commands at a steady rate. The report shows, per pilot and in total:
// frames per second, wire and decoded KB/s, gaps between frames, command round-trip times, reconnects and errors.
//
// Options
//   --url URL          game gateway (default http://127.0.0.1:8083)
//   --pilots N         simulated pilots, 1-256; the game must allow that many seats (AMANN_MAX_SEATS, default 8)  [4]
//   --behaviour B      fight: steer and aim each command at the nearest enemy, read from the live frames (build 60)
//                      random: the old random order/aim/dodge commands                                          [fight]
//   --seconds S        how long to run after the streams are open                                         [60]
//   --cmd-rate R       commands per second per pilot                                                       [5]
//   --name PREFIX      pilot name prefix                                                                   [Sim]
//   --password PW      password every simulated pilot joins with (the lobby needs one since build 8)       [simpass1]
//   --json FILE        also write the full result as JSON
//   Slow-network proxy (the pilots connect through it; the game is unchanged):
//   --lag MS           added one-way delay in each direction                                               [0]
//   --jitter MS        random extra delay, 0..MS, order preserved                                          [0]
//   --kbps N           cap on bytes per second per direction per connection, in KB/s (0 = off)             [0]
//   --reset-every S    cut one random connection every S seconds to test reconnects (0 = off)              [0]
//
// Local simulation only. It talks to the same HTTP endpoints as the browser; it does not bypass any game check.
const http = require('node:http'), net = require('node:net'), zlib = require('node:zlib'), fs = require('node:fs');
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def; };
const URLBASE = new URL(arg('url', 'http://127.0.0.1:8083'));
const PILOTS = Math.max(1, Math.min(256, +arg('pilots', 4)));
const BEHAVIOUR = arg('behaviour', 'fight');
if (!['fight', 'random'].includes(BEHAVIOUR)) { console.error('--behaviour must be fight or random'); process.exit(2); }
const SECONDS = +arg('seconds', 60), CMD_RATE = +arg('cmd-rate', 5), PREFIX = arg('name', 'Sim');
const LAG = +arg('lag', 0), JITTER = +arg('jitter', 0), KBPS = +arg('kbps', 0), RESET_EVERY = +arg('reset-every', 0);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]; };
const fix = (n, d = 1) => (Number.isFinite(n) ? n : 0).toFixed(d);

// ---------- optional slow-network proxy ----------
let target = { host: URLBASE.hostname, port: +URLBASE.port || 80 };
const proxyConns = new Set();
function startProxy() {
  return new Promise(resolve => {
    const srv = net.createServer(client => {
      const up = net.connect(target.port, target.host);
      const pair = { client, up };
      proxyConns.add(pair);
      const done = () => { proxyConns.delete(pair); client.destroy(); up.destroy(); };
      client.on('error', done); up.on('error', done); client.on('close', done); up.on('close', done);
      const lane = dest => {
        let last = 0, freeAt = 0;
        return chunk => {
          const now = Date.now();
          let at = now + LAG + (JITTER ? Math.random() * JITTER : 0);
          at = Math.max(at, last);
          if (KBPS > 0) { at = Math.max(at, freeAt); freeAt = at + chunk.length / (KBPS * 1024) * 1000; }
          last = at;
          setTimeout(() => { if (!dest.destroyed) dest.write(chunk); }, Math.max(0, at - now));
        };
      };
      client.on('data', lane(up)); up.on('data', lane(client));
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv.address().port));
    if (RESET_EVERY > 0) setInterval(() => { const all = [...proxyConns]; if (all.length) { const p = all[Math.floor(Math.random() * all.length)]; p.client.destroy(); p.up.destroy(); stats.forcedResets++; } }, RESET_EVERY * 1000).unref();
  });
}
const stats = { forcedResets: 0 };

// ---------- lobby ----------
let endpoint = { host: URLBASE.hostname, port: +URLBASE.port || 80 };
function request(method, path, headers, body) {
  return new Promise((resolve, reject) => {
    const t0 = process.hrtime.bigint();
    const req = http.request({ ...endpoint, method, path, headers: { ...(headers || {}), ...(body ? { 'content-length': Buffer.byteLength(body) } : {}) } }, res => {
      let text = ''; res.setEncoding('utf8'); res.on('data', d => text += d);
      res.on('end', () => resolve({ status: res.statusCode, text, ms: Number(process.hrtime.bigint() - t0) / 1e6 }));
    });
    req.on('error', reject); req.setTimeout(5000, () => req.destroy(new Error('timeout'))); if (body) req.write(body); req.end();
  });
}
async function lobbyJoin(i) {
  const r = await request('POST', '/drop/join', { 'x-drop-token': '' }, JSON.stringify({ name: PREFIX + i, password: arg('password', 'simpass1'), team: i % 2 }));
  if (r.status === 404) return null;                        // not the Circular Drop lobby: open server, no tokens
  if (r.status !== 200) throw new Error('join failed: ' + r.status + ' ' + r.text.slice(0, 120));
  const j = JSON.parse(r.text); return { token: j.token, seat: Number.isInteger(j.me) ? j.me : null };
}
const lobbyReady = token => request('POST', '/drop/ready', { 'x-drop-token': token }, JSON.stringify({ ready: true }));

// ---------- one simulated pilot ----------
function makePilot(i, token, seat) {
  const p = { i, token, seat, lastSnap: null, frames: 0, wire: 0, decoded: 0, events: {}, gaps: [], cmdMs: [], cmdSent: 0, cmdFail: 0, reconnects: 0, errors: 0,
    lastFrame: 0, id: null, req: null, stopped: false, firstFrameAt: 0, windowFrames: 0 };
  p.connect = () => {
    const path = '/events' + (token ? '?dropToken=' + encodeURIComponent(token) : '');
    const req = http.get({ ...endpoint, path, headers: { 'accept-encoding': 'gzip', accept: 'text/event-stream' } }, res => {
      if (res.statusCode !== 200) { p.errors++; res.resume(); if (!p.stopped) setTimeout(p.connect, 1000); return; }
      let text = '';
      const parse = chunk => {
        p.decoded += chunk.length; text += chunk;
        let at; while ((at = text.indexOf('\n\n')) >= 0) {
          const msg = text.slice(0, at); text = text.slice(at + 2);
          const m = /^event: (\S+)\ndata: ([\s\S]*)$/.exec(msg); if (!m) continue;
          p.events[m[1]] = (p.events[m[1]] || 0) + 1;
          if (m[1] === 'hello') { try { p.id = JSON.parse(m[2]).id; } catch {} }
          if (m[1] === 'snap') { p.lastSnap = m[2]; const now = Date.now(); if (p.lastFrame) p.gaps.push(now - p.lastFrame); p.lastFrame = now; p.frames++; p.windowFrames++; if (!p.firstFrameAt) p.firstFrameAt = now; }
        }
      };
      res.on('data', d => p.wire += d.length);
      if (/gzip/.test(res.headers['content-encoding'] || '')) { const gz = zlib.createGunzip({ flush: zlib.constants.Z_SYNC_FLUSH, finishFlush: zlib.constants.Z_SYNC_FLUSH }); gz.setEncoding('utf8'); gz.on('data', parse); gz.on('error', () => {}); res.pipe(gz); }
      else { res.setEncoding('utf8'); res.on('data', parse); }
      res.on('close', () => { if (!p.stopped) { p.reconnects++; p.id = null; p.lastFrame = 0; setTimeout(p.connect, 500); } });
    });
    req.on('error', () => { p.errors++; if (!p.stopped) setTimeout(p.connect, 1000); });
    p.req = req;
  };
  p.sendCommand = async () => {
    if (!p.id || p.stopped) return;
    let cmd;
    if (BEHAVIOUR === 'fight') { cmd = p.fightCommand(); if (!cmd) { p.idle = (p.idle || 0) + 1; return; } }
    else { const types = [{ type: 'order', unit: i, angle: Math.random() * 6.283 }, { type: 'aim', angle: Math.random() * 6.283 }, { type: 'dodge', unit: i }]; cmd = types[Math.floor(Math.random() * 3)]; }
    try {
      const r = await request('POST', '/cmd?id=' + p.id, {}, JSON.stringify(cmd));
      p.cmdSent++; if (r.status === 204) p.cmdMs.push(r.ms); else p.cmdFail++;
    } catch { p.cmdFail++; }
  };
  // Fight: parse only the newest frame, and only when a command is due (keeps 100+ pilots cheap).
  // units[id] = [x, y, heading, gun, momentum, energy, state(0 = alive), held, ...]; team at index 16 (sim.js _unitArr).
  p.fightCommand = () => {
    if (!p.lastSnap || p.seat === null) return null;
    let f; try { f = JSON.parse(p.lastSnap); } catch { return null; }
    const units = f.units || [], ships = (f.deployment && f.deployment.ships) || [];
    const mine = ships.filter(s => s.owner === p.seat && units[s.id] && units[s.id][6] === 0).map(s => s.id);
    if (!mine.length) return null;
    const myTeam = p.seat & 1, unit = mine[(p.turn = (p.turn || 0) + 1) % mine.length], me = units[unit];
    let best = null, bestD = Infinity;
    for (let id = 0; id < units.length; id++) { const u = units[id]; if (!u || u[6] !== 0 || u[16] === myTeam) continue; const d = (u[0] - me[0]) ** 2 + (u[1] - me[1]) ** 2; if (d < bestD) { bestD = d; best = u; } }
    const angle = best ? Math.atan2(best[1] - me[1], best[0] - me[0]) : Math.atan2(-me[1], -me[0]); // no enemy seen: head for the centre
    return (p.turn & 1) ? { type: 'order', unit, angle: +angle.toFixed(3) } : { type: 'aim', angle: +angle.toFixed(3) };
  };
  return p;
}

// ---------- run ----------
(async () => {
  console.log(`Simulated players -> ${URLBASE.origin}: ${PILOTS} pilots, ${SECONDS}s, ${CMD_RATE} cmd/s each, behaviour ${BEHAVIOUR}` + (LAG || JITTER || KBPS || RESET_EVERY ? `, slow network: lag ${LAG}ms jitter ${JITTER}ms cap ${KBPS || 'off'} KB/s reset ${RESET_EVERY || 'off'}s` : ''));
  const tokens = [];
  for (let i = 0; i < PILOTS; i++) tokens.push(await lobbyJoin(i));
  const dropMode = tokens[0] !== null, seats = tokens.map(t => t && t.seat);
  for (let k = 0; k < tokens.length; k++) tokens[k] = tokens[k] && tokens[k].token;
  console.log(dropMode ? `Joined ${PILOTS} pilots in the Circular Drop lobby; readying...` : 'Open server (no lobby): connecting streams directly.');
  if (dropMode) for (const t of tokens) { const r = await lobbyReady(t); if (r.status !== 200) throw new Error('ready failed: ' + r.status + ' ' + r.text.slice(0, 120)); }
  if (LAG || JITTER || KBPS || RESET_EVERY) { const port = await startProxy(); endpoint = { host: '127.0.0.1', port }; }
  const pilots = tokens.map((t, i) => makePilot(i, t, seats[i]));
  pilots.forEach(p => p.connect());
  const t0 = Date.now();
  while (pilots.some(p => !p.id) && Date.now() - t0 < 15000) await sleep(100);
  console.log(`Streams open: ${pilots.filter(p => p.id).length}/${PILOTS}. Measuring for ${SECONDS}s.`);
  const start = Date.now(); pilots.forEach(p => { p.frames = 0; p.wire = 0; p.decoded = 0; p.gaps = []; p.windowFrames = 0; });
  const timers = pilots.map(p => setInterval(p.sendCommand, 1000 / Math.max(0.1, CMD_RATE)));
  let lastWire = 0;
  const tick = setInterval(() => {
    const sec = (Date.now() - start) / 1000, fr = pilots.reduce((a, p) => a + p.windowFrames, 0) / PILOTS / 5, wire = pilots.reduce((a, p) => a + p.wire, 0);
    pilots.forEach(p => p.windowFrames = 0);
    console.log(`  t=${fix(sec, 0).padStart(3)}s  frames/s per pilot ${fix(fr)}  wire ${fix((wire - lastWire) / 5 / 1024 / PILOTS)} KB/s per pilot  reconnects ${pilots.reduce((a, p) => a + p.reconnects, 0)}`);
    lastWire = wire;
  }, 5000);
  await sleep(SECONDS * 1000);
  clearInterval(tick); timers.forEach(clearInterval); pilots.forEach(p => { p.stopped = true; p.req && p.req.destroy(); });
  const sec = (Date.now() - start) / 1000;
  const rows = pilots.map(p => ({ pilot: p.i, frames: p.frames, framesPerSec: p.frames / sec, wireKBs: p.wire / 1024 / sec, decodedKBs: p.decoded / 1024 / sec,
    gapMsP50: pct(p.gaps, .5), gapMsP95: pct(p.gaps, .95), gapMsMax: Math.max(0, ...p.gaps), cmdSent: p.cmdSent, cmdFail: p.cmdFail,
    idleCommands: p.idle || 0, cmdMsP50: pct(p.cmdMs, .5), cmdMsP95: pct(p.cmdMs, .95), cmdMsMax: Math.max(0, ...p.cmdMs), reconnects: p.reconnects, errors: p.errors, events: p.events }));
  console.log('\npilot  frames/s  wire KB/s  decoded KB/s  gap p50/p95/max ms   cmd p50/p95/max ms   cmds(fail)  reconnects');
  for (const r of rows) console.log(`${String(r.pilot).padStart(5)}  ${fix(r.framesPerSec).padStart(8)}  ${fix(r.wireKBs).padStart(9)}  ${fix(r.decodedKBs).padStart(12)}  ${(fix(r.gapMsP50, 0) + '/' + fix(r.gapMsP95, 0) + '/' + fix(r.gapMsMax, 0)).padStart(18)}   ${(fix(r.cmdMsP50, 0) + '/' + fix(r.cmdMsP95, 0) + '/' + fix(r.cmdMsMax, 0)).padStart(18)}   ${(r.cmdSent + '(' + r.cmdFail + ')').padStart(10)}  ${String(r.reconnects).padStart(10)}`);
  const total = { seconds: sec, pilots: PILOTS, wireKBsTotal: rows.reduce((a, r) => a + r.wireKBs, 0), decodedKBsTotal: rows.reduce((a, r) => a + r.decodedKBs, 0), framesPerSecAvg: rows.reduce((a, r) => a + r.framesPerSec, 0) / PILOTS,
    gapMsP95Worst: Math.max(...rows.map(r => r.gapMsP95)), cmdMsP95Worst: Math.max(...rows.map(r => r.cmdMsP95)), reconnects: rows.reduce((a, r) => a + r.reconnects, 0), forcedResets: stats.forcedResets };
  console.log(`\nTOTAL  ${fix(total.wireKBsTotal)} KB/s on the wire (${fix(total.decodedKBsTotal)} KB/s decoded) for ${PILOTS} pilots; average ${fix(total.framesPerSecAvg)} frames/s per pilot; worst frame gap p95 ${fix(total.gapMsP95Worst, 0)} ms; worst command p95 ${fix(total.cmdMsP95Worst, 0)} ms; reconnects ${total.reconnects}` + (RESET_EVERY ? ` (forced resets ${total.forcedResets})` : ''));
  const jf = arg('json', ''); if (jf) fs.writeFileSync(jf, JSON.stringify({ args: process.argv.slice(2), total, rows }, null, 2));
  process.exit(0);
})().catch(e => { console.error('sim-players failed:', e.message); process.exit(1); });
