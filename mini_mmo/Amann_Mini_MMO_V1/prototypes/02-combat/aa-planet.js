// THE PLANET in Orbital Command (owner 2026-12-04: "we want the weather to play on the planet live in the background of
// all the other menus, since the planet is what the game is built around").
//
// 1. Background: the big planet behind every menu is the band weather, running live in a worker and turning slowly.
// 2. Descent: the storyboard from the owner's video. The ORBITAL GATEWAY stays fixed (held open by crystals) and the
//    planet turns under it. The dotted ring is the landing range: a ship can land inside it and get back to the
//    gateway before its fuel runs out. The + is the mission. It drifts left with the planet: the window opens when it
//    turns into range (20 minutes), and closes when it turns out (0). After that, anyone still on the ground can't
//    reach the gateway and has to call in supplies. The sequential rings are the descent path from the gateway down.
//
// The planet is drawn from the RAD MAP (shared/wx/rad-map.js): shapes that say which radiation is where. The same
// shapes answer "which rad is the target in", with the same whole-number rule the server uses, so what is drawn is what
// counts. The window timing (open, minutes left) comes from the server through the page state. The rad map comes from
// the SERVER (build 38: shared/wx/planet-weather.js runs the band weather from server start and sends every player the same
// maps, through the game page). Opened on its own, without the game, the page falls back to a LOCAL simulation (same
// model), labelled as a preview. Front danger (shared/wx/front-danger.js) is shown at the target and along the descent
// path. Display only: nothing here decides anything.
(function () {
  'use strict';
  const G = window.Wx && window.Wx.PlanetGlobe, RM = window.Wx && window.Wx.radMap, FD = window.Wx && window.Wx.frontDanger;
  if (!G || !RM || typeof Worker === 'undefined') return;
  const GAS = ['cinder', 'bloom', 'brine', 'halo'], GASCOL = ['#ff6a3d', '#7be06b', '#3fa9ff', '#e6d36a'];
  // Window rules match the server's (aa-orbital-bridge.js): a 40-minute cycle, open for the first 20.
  const WINDOW = 1200, CYCLE = 2400;
  const RANGE = 40;                  // landing range, degrees of arc around the point under the gateway
  const RATE = 2 * RANGE / WINDOW;   // planet turn, degrees per second: the mission crosses the range in one window
  const GW_LAT = 8, TILT = 22;       // gateway hangs over 8 degrees north; the camera looks down from 22 degrees north
  const STAGES = [20, 15, 10, 5, 0, -5];

  // ---------------------------------------------------------------- clock (server window, smoothed between updates)
  let sync = { key: '', sec: 0, at: performance.now() };
  function clock() {
    const w = window.AAWorld;
    if (w && Number.isFinite(+w.windowRemaining)) {
      const pos = w.windowOpen ? WINDOW - w.windowRemaining : CYCLE - w.windowRemaining;
      const sec = Number.isFinite(w.clock) ? w.clock : pos, key = w.windowOpen + '|' + w.windowRemaining + '|' + w.clock;
      if (key !== sync.key) sync = { key, sec, at: performance.now() };
    }
    const sec = sync.sec + (performance.now() - sync.at) / 1000, pos = ((sec % CYCLE) + CYCLE) % CYCLE, open = pos < WINDOW;
    const cycle = Math.floor(sec / CYCLE), lon0 = sec * RATE;
    const h = Math.imul(cycle + 977, 0x9e3779b1) >>> 0;
    return { sec, pos, open, remaining: open ? WINDOW - pos : CYCLE - pos, sinceClose: open ? 0 : pos - WINDOW, lon0,
      target: { lon: (sec - pos) * RATE + RANGE, lat: GW_LAT + (h % 13) - 6 } };
  }

  // ---------------------------------------------------------------- weather worker
  // Maps arrive ahead of time, each valid for whole-number weather ticks [tick0, swapTick). weatherTick() is the shared
  // clock: here the worker's (wall clock); when the server owns the weather, the tick from the server's snapshots.
  // The SHELL OBSERVATION (owner: "the outer planet's shell obscures the planet"): the planet seen from orbit is the rad
  // map painted into a flat picture, softened like haze, redrawn as the shapes move (at most 4 times a second) and
  // wrapped onto the globes. Only through the gateway (the lens on the Descent globe) are the shapes drawn sharp.
  let frame = null, worker = null, maps = [], clockRef = null, painted = -1, paintedAt = 0;
  const TW = 512, TH = 256, flat = document.createElement('canvas'), texCanvas = document.createElement('canvas'); flat.width = texCanvas.width = TW; flat.height = texCanvas.height = TH;
  const flatCtx = flat.getContext('2d'), texCtx = texCanvas.getContext('2d', { willReadFrequently: true });
  const weatherTick = () => clockRef ? Math.floor((Date.now() - clockRef.epoch) / clockRef.msPerTick) : 0;
  function senseAt(lon, lat) { // front danger at a place on the planet, from the same map and tick as the drawing
    const m = frame.map, x = ((lon % 360) + 360) % 360 / 360 * m.nx, y = (90 - lat) / 180 * m.ny;
    return FD.sense(m, Math.floor(x * RM.Q), Math.max(0, Math.min(m.ny * RM.Q - RM.Q, Math.floor(y * RM.Q))), frame.tick); }
  function current(tick) { // the map whose span holds this tick (a late map freezes at its end: rad-map clamps)
    while (maps.length > 1 && maps[1].tick0 <= tick) maps.shift(); return maps[0] || null;
  }
  function paint(m, tick) {
    flatCtx.clearRect(0, 0, TW, TH); RM.draw(flatCtx, m, TW / m.nx, TH / m.ny, GASCOL, '#3b3f47', tick);
    texCtx.clearRect(0, 0, TW, TH); texCtx.filter = 'blur(1.4px) saturate(0.7) brightness(0.92)'; texCtx.drawImage(flat, 0, 0); texCtx.filter = 'none';
    const img = texCtx.getImageData(0, 0, TW, TH); bg.setTexture(TW, TH, img.data); dg.setTexture(TW, TH, img.data);
  }
  function refresh(now) { // pick the map for this tick; repaint the shell if the shapes have moved and 250 ms have passed
    const tick = weatherTick(), m = current(tick); if (!m) return;
    frame = { map: m, tick, storms: m.storms || [], w: m.nx, h: m.ny }; window.AARadMap = m;
    const cap = document.querySelector('.aa-wx-caption'); if (cap && source === 'server' && !cap.dataset.server) { cap.dataset.server = '1'; cap.textContent = 'LIVE PLANET · WINDOW AND RAD MAP FROM SERVER'; }
    if (tick !== painted && now - paintedAt >= 250) { paint(m, tick); painted = tick; paintedAt = now; }
  }
  function seedOf(s) { let h = 0x811c9dc5; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  const bg = new G(400, TILT), dg = new G(300, TILT);
  // Server maps win: the first one stops the local stand-in. offset = server clock - this screen's clock.
  let source = 'local';
  window.addEventListener('aa-wxrad', ev => { const m = ev.detail; if (!m || !m.map) return;
    if (source !== 'server') { source = 'server'; maps = []; if (worker) { worker.terminate(); worker = null; } }
    const bin = atob(m.map), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    const map = RM.decode(buf.buffer); map.storms = m.storms; clockRef = { epoch: m.epoch - (m.offset || 0), msPerTick: m.msPerTick };
    maps = maps.filter(x => x.tick0 < map.tick0); maps.push(map); });
  try {
    worker = new Worker('/shared/wx/bands-worker.js');
    worker.onmessage = ev => { const m = ev.data; if (m.type !== 'map' || source === 'server') return; const map = RM.decode(m.map); map.storms = m.storms; clockRef = { epoch: m.epoch, msPerTick: m.msPerTick };
      maps = maps.filter(x => x.tick0 < map.tick0); maps.push(map); };
    worker.onerror = () => { worker = null; };
    worker.postMessage({ type: 'start', seed: seedOf((window.AAWorld && window.AAWorld.id) || 'amann'), warmup: 120 });
    document.addEventListener('visibilitychange', () => worker && worker.postMessage({ type: 'pause', paused: document.hidden }));
  } catch (e) { worker = null; }

  // ---------------------------------------------------------------- background planet (every menu)
  let bgCanvas = null;
  function mountBackground() {
    const host = document.querySelector('.space .planet'); if (!host || bgCanvas) return;
    bgCanvas = document.createElement('canvas'); bgCanvas.width = bgCanvas.height = 600; bgCanvas.className = 'planet-live';
    host.appendChild(bgCanvas);
  }
  function drawBackground(c) {
    if (!bgCanvas || !frame) return;
    const ctx = bgCanvas.getContext('2d'), W = bgCanvas.width; ctx.clearRect(0, 0, W, W);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(bg.render(c.lon0), 0, 0, W, W);
    bgCanvas.parentNode.classList.add('live');
  }

  // ---------------------------------------------------------------- Descent globe
  let dCanvas = null;
  function mountDescent() {
    const slot = document.querySelector('#page .aa-globe-slot'); if (!slot) return;
    if (!dCanvas) { dCanvas = document.createElement('canvas'); dCanvas.className = 'aa-globe'; dCanvas.setAttribute('aria-label', 'Planet, orbital gateway, landing range and mission marker'); }
    if (dCanvas.parentNode !== slot) slot.insertBefore(dCanvas, slot.firstChild);
    const w = slot.clientWidth, h = slot.clientHeight, k = 1.5;
    if (w && h && (dCanvas.width !== Math.round(w * k) || dCanvas.height !== Math.round(h * k))) { dCanvas.width = Math.round(w * k); dCanvas.height = Math.round(h * k); }
  }
  const mmss = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function slerp(a, b, t) { // between two planet points (degrees) along the great circle
    const D = Math.PI / 180, v = (lo, la) => [Math.cos(la * D) * Math.cos(lo * D), Math.cos(la * D) * Math.sin(lo * D), Math.sin(la * D)];
    const p = v(a[0], a[1]), q = v(b[0], b[1]), d = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
    if (d < 1e-6) return a; const s0 = Math.sin((1 - t) * d) / Math.sin(d), s1 = Math.sin(t * d) / Math.sin(d), r = [0, 1, 2].map(i => p[i] * s0 + q[i] * s1);
    return [Math.atan2(r[1], r[0]) / D, Math.asin(r[2]) / D];
  }
  function drawDescent(c, now) {
    if (!dCanvas || !dCanvas.isConnected || !dCanvas.width) return;
    const ctx = dCanvas.getContext('2d'), W = dCanvas.width, H = dCanvas.height, k = W / dCanvas.clientWidth || 1.5;
    ctx.clearRect(0, 0, W, H);
    const R = Math.min(H * 0.43, W * 0.3), cx = R + 26 * k, cy = H * 0.52, P = (lon, lat) => { const p = dg.project(lon, lat, c.lon0); return { x: cx + p.x * R, y: cy + p.y * R, z: p.z }; };
    // planet + atmosphere
    const glow = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.12); glow.addColorStop(0, '#5fd6ff40'); glow.addColorStop(1, '#5fd6ff00');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, R * 1.12, 0, 6.283); ctx.fill();
    if (frame) ctx.drawImage(dg.render(c.lon0), cx - R, cy - R, 2 * R, 2 * R);
    else { ctx.fillStyle = '#20303c'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.fill(); }
    // storms (white swirls)
    if (frame) { ctx.strokeStyle = '#ffffffb0'; ctx.lineWidth = 1.3 * k;
      for (const s of frame.storms) { const p = P(s[0] / frame.w * 360, 90 - s[1] / frame.h * 180); if (p.z < 0.08) continue; const a = now / 600; ctx.beginPath(); ctx.arc(p.x, p.y, 5 * k * p.z, a, a + 4.4); ctx.stroke(); } }
    // landing range (dotted)
    ctx.setLineDash([3 * k, 5 * k]); ctx.strokeStyle = '#d8f4ffcc'; ctx.lineWidth = 1.6 * k; ctx.beginPath(); let pen = false;
    for (let b = 0; b <= 360; b += 4) { const d = G.destination(c.lon0, GW_LAT, b, RANGE), p = P(d[0], d[1]); if (p.z > 0) { pen ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); pen = true; } else pen = false; }
    ctx.stroke(); ctx.setLineDash([]);
    // the live view through the gateway goes under the descent path and the marker
    const t = P(c.target.lon, c.target.lat), gw = P(c.lon0, GW_LAT), lr = 17 * k; lens(ctx, gw.x, gw.y, lr, cx, cy, R, c.lon0, now);
    // mission marker (+)
    const col = c.open ? (c.remaining > 300 ? '#73dcaa' : '#edbb58') : '#ff8c7d';
    // descent rings: sequential, smaller as the ship gets closer to the ground
    if (c.open && t.z > 0) {
      const N = 7; ctx.lineWidth = 1.4 * k;
      for (let i = 0; i < N; i++) { const f = i / (N - 1), q = slerp([c.lon0, GW_LAT], [c.target.lon, c.target.lat], f), p = P(q[0], q[1]), r = (16 - 12 * f) * k;
        ctx.strokeStyle = `rgba(95,214,255,${0.85 - 0.45 * f})`; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * (0.45 + 0.5 * p.z), 0, 0, 6.283); ctx.stroke(); }
      // front danger along the path: red where it crosses a front, amber where it runs along an edge
      if (frame && FD) for (let i = 0; i <= 40; i++) { const q = slerp([c.lon0, GW_LAT], [c.target.lon, c.target.lat], i / 40), d = senseAt(q[0], q[1]); if (!d.level) continue;
        const p = P(q[0], q[1]); if (p.z <= 0) continue; ctx.fillStyle = d.level === 2 ? '#ff5a4a' : '#edbb58'; ctx.beginPath(); ctx.arc(p.x, p.y, (d.level === 2 ? 2.6 : 1.8) * k, 0, 6.283); ctx.fill(); }
      const ft = (now % 5000) / 5000, q = slerp([c.lon0, GW_LAT], [c.target.lon, c.target.lat], ft), p = P(q[0], q[1]);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 4 * k); ctx.lineTo(p.x + 3 * k, p.y + 3 * k); ctx.lineTo(p.x - 3 * k, p.y + 3 * k); ctx.closePath(); ctx.fill();
    }
    if (t.z > 0) { ctx.strokeStyle = '#04080f'; ctx.lineWidth = 5 * k; const L = 8 * k;
      for (const [w, s] of [[5 * k, '#04080f'], [2.2 * k, col]]) { ctx.lineWidth = w; ctx.strokeStyle = s; ctx.beginPath(); ctx.moveTo(t.x - L, t.y); ctx.lineTo(t.x + L, t.y); ctx.moveTo(t.x, t.y - L); ctx.lineTo(t.x, t.y + L); ctx.stroke(); } }
    // orbital gateway (fixed): a ring held open by crystals; THROUGH it the rad map is drawn sharp (the live view)
    ctx.strokeStyle = '#5fd6ff'; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.arc(gw.x, gw.y, lr, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#bff1ff'; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + now / 4000, x = gw.x + Math.cos(a) * (lr + 4 * k), y = gw.y + Math.sin(a) * (lr + 4 * k), s = 3.2 * k;
      ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.6, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.6, y); ctx.closePath(); ctx.fill(); }
    ctx.font = `600 ${10 * k}px Barlow, Segoe UI, Arial`; ctx.textAlign = 'left'; const lx = 8 * k, ly = H - 9 * k;
    ctx.strokeStyle = '#bfe9f880'; ctx.lineWidth = 1 * k; ctx.beginPath(); ctx.moveTo(gw.x - 10 * k, gw.y + 9 * k); ctx.lineTo(lx + 40 * k, ly - 11 * k); ctx.stroke();
    ctx.fillStyle = '#bfe9f8'; ctx.fillText('GATEWAY · FIXED · LIVE VIEW', lx + 3 * k, ly);
    ctx.fillStyle = '#91a9bd'; ctx.fillText(source === 'server' ? 'SHELL OBSERVATION' : 'SHELL OBSERVATION · LOCAL PREVIEW', lx + 3 * k, 16 * k);
    if (t.z > 0) { ctx.fillStyle = col; ctx.fillText('MISSION', t.x + 11 * k, t.y + 14 * k); }

    // ---- window panel (right)
    const x0 = cx + R + 34 * k, x1 = W - 16 * k, mid = (x0 + x1) / 2; ctx.textAlign = 'left';
    ctx.fillStyle = '#91a9bd'; ctx.font = `600 ${11 * k}px Barlow, Segoe UI, Arial`; ctx.fillText('ORBITAL WINDOW', x0, 26 * k);
    ctx.fillStyle = col; ctx.font = `700 ${30 * k}px "Exo 2", Segoe UI, Arial`;
    ctx.fillText(c.open ? mmss(c.remaining) : '−' + mmss(c.sinceClose), x0, 60 * k);
    ctx.font = `600 ${12 * k}px Barlow, Segoe UI, Arial`; ctx.fillText(c.open ? (c.remaining > 300 ? 'OPEN · target in landing range' : 'CLOSING · target leaving range') : 'CLOSED · target out of range', x0, 80 * k);
    // stage track 20 15 10 5 0 -5 (minutes left)
    const ty = 104 * k, sx = m => x0 + (20 - m) / 25 * (x1 - x0), nowM = c.open ? c.remaining / 60 : -c.sinceClose / 60;
    ctx.lineWidth = 4 * k; for (const [a, b, s] of [[20, 10, '#73dcaa'], [10, 5, '#a9d982'], [5, 0, '#edbb58'], [0, -5, '#ff8c7d']]) { ctx.strokeStyle = s; ctx.beginPath(); ctx.moveTo(sx(a), ty); ctx.lineTo(sx(b), ty); ctx.stroke(); }
    ctx.font = `${10 * k}px Barlow, Segoe UI, Arial`; ctx.textAlign = 'center';
    for (const m of STAGES) { ctx.fillStyle = '#91a9bd'; ctx.fillRect(sx(m) - 0.5 * k, ty + 4 * k, 1 * k, 5 * k); ctx.fillText((m > 0 ? m : m === 0 ? '0' : '−5') + (m === 20 ? ' min' : ''), sx(m), ty + 19 * k); }
    const px = sx(Math.max(-5, Math.min(20, nowM))); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(px, ty - 4 * k); ctx.lineTo(px + 5 * k, ty - 11 * k); ctx.lineTo(px - 5 * k, ty - 11 * k); ctx.closePath(); ctx.fill();
    // target weather + what the window means
    ctx.textAlign = 'left'; let wx = 'Unknown';
    if (frame) { const m = frame.map, lon = ((c.target.lon % 360) + 360) % 360, g = RM.radAt(m, lon / 360 * m.nx, (90 - c.target.lat) / 180 * m.ny, frame.tick);
      wx = g < 0 ? 'mixed front (no rad leads)' : 'RC ' + GAS[g]; ctx.fillStyle = g < 0 ? '#9aa3ad' : GASCOL[g]; ctx.fillRect(x0, 132 * k, 8 * k, 8 * k);
      if (FD) { const d = senseAt(c.target.lon, c.target.lat); wx += d.level === 2 ? ' · FRONT: danger' : d.level === 1 ? ' · on an edge: danger' : ' · clear'; } }
    ctx.fillStyle = '#e7f3fc'; ctx.font = `${11.5 * k}px Barlow, Segoe UI, Arial`; ctx.fillText('Rad at target: ' + wx, x0 + 13 * k, 140 * k);
    ctx.fillStyle = '#91a9bd';
    ctx.fillText(c.open ? 'Dotted ring: land and get back to the gateway on one tank.' : 'Out of reach of the gateway: anyone still down there must call in supplies.', x0, 158 * k);
  }

  // The gate lens: every pixel inside the ring asks the rad map which rad is there (the same rule the server judges with,
  // at the same tick), so the live view is exact at any size. About 3,000 lookups, redone at most 5 times a second.
  let lensCv = null, lensAt = 0, lensKey = '';
  function lens(ctx, gx, gy, r, cx, cy, R, lon0, now) {
    if (!frame) return; const n = Math.ceil(2 * r), key = n + '|' + frame.tick + '|' + Math.round(gx) + '|' + Math.round(gy);
    if (!lensCv || lensCv.width !== n) { lensCv = document.createElement('canvas'); lensCv.width = lensCv.height = n; lensKey = ''; }
    if (key !== lensKey && now - lensAt >= 200) {
      const lc = lensCv.getContext('2d'), img = lc.createImageData(n, n), d = img.data, m = frame.map, rgb = GASCOL.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4, ox = i + 0.5 - n / 2, oy = j + 0.5 - n / 2; if (ox * ox + oy * oy > r * r) continue;
        const q = dg.unproject((gx - r + i + 0.5 - cx) / R, (gy - r + j + 0.5 - cy) / R, lon0); if (!q) continue;
        const lon = ((q[0] % 360) + 360) % 360, g = RM.radAt(m, lon / 360 * m.nx, (90 - q[1]) / 180 * m.ny, frame.tick), c = g < 0 ? [59, 63, 71] : rgb[g], s = 0.25 + 0.85 * q[2];
        d[o] = c[0] * s; d[o + 1] = c[1] * s; d[o + 2] = c[2] * s; d[o + 3] = 255; }
      lc.putImageData(img, 0, 0); lensKey = key; lensAt = now;
    }
    ctx.drawImage(lensCv, gx - n / 2, gy - n / 2);
  }

  // ---------------------------------------------------------------- one gentle loop for both
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const descent = !!(dCanvas && dCanvas.isConnected);
    if (document.hidden || now - last < (descent ? 40 : 70)) return; last = now;
    refresh(now); const c = clock(); drawBackground(c); if (descent) drawDescent(c, now);
  }
  function boot() {
    mountBackground(); mountDescent();
    const page = document.getElementById('page'); if (page) new MutationObserver(mountDescent).observe(page, { childList: true });
    requestAnimationFrame(loop);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.AAPlanet = { clock, weatherTick, get frame() { return frame; }, RANGE, RATE };
})();
