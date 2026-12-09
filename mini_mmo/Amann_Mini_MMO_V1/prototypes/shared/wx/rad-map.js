// WEATHER — THE RAD MAP: which radiation is where, as shapes (vectors). Owner 2026-12-04: "a big game part is what rad
// you're in. It's important the map is the same for everyone. Important that the rad draws fast and consistently."
//
// The band simulation (bands.js) is a grid that only the server runs. Once per weather tick the server turns it into
// this map: for each radiation, the outlines of where it is the strongest gas. The map is the TRUTH for gameplay:
//   - everyone gets the same map (same bytes), tagged with its weather tick;
//   - "which rad am I in" is answered from the map with whole-number maths only (positions in 1/16 of a cell), so the
//     server and every client give the identical answer, on any machine;
//   - what is drawn is exactly what is judged: the fill uses the same outlines and the same even-odd rule.
// Where no radiation clearly leads (a churned front narrower than the outlines can show) the answer is -1, "mixed".
// Planet: longitude wraps; a region crossing the date line is two shapes meeting at x = 0 and x = NX.
//
// MOVING SHAPES (build 32): edges glide between maps instead of jumping. Each map is valid for whole-number ticks
// [tick0, swapTick) and every outline point carries how far it travels over that span (from the simulation's wind).
// Its position at tick t is p + floor(d * (t - tick0) / (swapTick - tick0)), clamped to the planet: whole numbers only,
// a pure function of (map, tick). So every client, at any frame rate, and the server get the same outline at the same
// tick, and the drawing and the judging always use that same outline. At swapTick the next map takes over.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.Wx = root.Wx || {}).radMap = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const Q = 16;            // map units per grid cell (positions are integers in these units)
  const SIMPLIFY = 0.35;   // cells: outline points closer than this to the straight line are dropped
  const MIN_AREA = 1.5;    // cells: specks smaller than this are left out (too small to fly into)
  const LEAD = 0.04;       // a gas must lead the next by this share to own a place (else: mixed)
  const MAGIC1 = 0x52414431, MAGIC2 = 0x52414432; // 'RAD1' (still shapes, read only), 'RAD2' (moving shapes)

  // ---------------------------------------------------------------- build (server)
  // field for gas g at grid point: lead of g over the strongest other gas, on lightly blurred shares (no speckle)
  function leads(sim) {
    const NX = sim.NX, NY = sim.NY, N = NX * NY, b = [0, 1, 2, 3].map(() => new Float32Array(N));
    for (let g = 0; g < 4; g++) { const d = sim.d[g], o = b[g];
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        let s = 0, n = 0; for (let dj = -1; dj <= 1; dj++) { const y = j + dj; if (y < 0 || y >= NY) continue;
          for (let di = -1; di <= 1; di++) { const x = (i + di + NX) % NX, w = (di === 0 && dj === 0) ? 4 : (di === 0 || dj === 0) ? 2 : 1; s += d[y * NX + x] * w; n += w; } }
        o[j * NX + i] = s / n; } }
    const L = [0, 1, 2, 3].map(() => new Float32Array(N));
    for (let k = 0; k < N; k++) for (let g = 0; g < 4; g++) { let m = -1e9; for (let h = 0; h < 4; h++) if (h !== g && b[h][k] > m) m = b[h][k]; L[g][k] = b[g][k] - m - LEAD; }
    return L;
  }
  // marching squares on a padded copy (outside = far below zero, so every outline closes), returns rings of [x, y] in cells
  function contours(f, NX, NY) {
    const W = NX + 3, H = NY + 2, P = new Float32Array(W * H).fill(-1000); // padded column c = grid x (c - 1); row r = grid y (r - 1)
    for (let r = 1; r <= NY; r++) for (let c = 1; c <= NX + 1; c++) P[r * W + c] = f[(r - 1) * NX + ((c - 1) % NX)];
    const pt = new Map(), link = new Map();
    const edgePoint = (id) => { if (pt.has(id)) return pt.get(id); const v = id >> 1, c = v % W, r = (v / W) | 0; let a, bb, x, y;
      if ((id & 1) === 0) { a = P[r * W + c]; bb = P[r * W + c + 1]; const t = a / (a - bb); x = c + t; y = r; } else { a = P[r * W + c]; bb = P[(r + 1) * W + c]; const t = a / (a - bb); x = c; y = r + t; }
      const p = [x - 1, y - 1]; pt.set(id, p); return p; };
    const add = (e1, e2) => { (link.get(e1) || link.set(e1, []).get(e1)).push(e2); (link.get(e2) || link.set(e2, []).get(e2)).push(e1); };
    for (let r = 0; r < H - 1; r++) for (let c = 0; c < W - 1; c++) {
      const a = P[r * W + c] > 0, b = P[r * W + c + 1] > 0, cc = P[(r + 1) * W + c + 1] > 0, d = P[(r + 1) * W + c] > 0, k = (a ? 8 : 0) | (b ? 4 : 0) | (cc ? 2 : 0) | (d ? 1 : 0);
      if (k === 0 || k === 15) continue;
      const T = 2 * (r * W + c), B = 2 * ((r + 1) * W + c), Lf = 2 * (r * W + c) + 1, R = 2 * (r * W + c + 1) + 1;
      const centre = (P[r * W + c] + P[r * W + c + 1] + P[(r + 1) * W + c + 1] + P[(r + 1) * W + c]) > 0;
      switch (k) {
        case 1: case 14: add(Lf, B); break; case 2: case 13: add(B, R); break; case 3: case 12: add(Lf, R); break;
        case 4: case 11: add(T, R); break; case 6: case 9: add(T, B); break; case 7: case 8: add(Lf, T); break;
        case 5: if (centre) { add(Lf, T); add(B, R); } else { add(Lf, B); add(T, R); } break;
        case 10: if (centre) { add(T, R); add(Lf, B); } else { add(Lf, T); add(B, R); } break;
      }
    }
    const rings = [], seen = new Set();
    for (const start of link.keys()) { if (seen.has(start)) continue; const ring = []; let prev = -1, cur = start;
      while (!seen.has(cur)) { seen.add(cur); ring.push(edgePoint(cur)); const nb = link.get(cur), nx = nb[0] !== prev && !seen.has(nb[0]) ? nb[0] : nb[1]; prev = cur; cur = nx; if (cur === undefined) break; }
      if (ring.length >= 3) rings.push(ring); }
    return rings;
  }
  function area(r) { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a) / 2; }
  function simplify(r, tol) { // Douglas-Peucker on a closed ring
    if (r.length < 8) return r; const keep = new Uint8Array(r.length); keep[0] = 1; let far = 0, fd = -1;
    for (let i = 1; i < r.length; i++) { const d = (r[i][0] - r[0][0]) ** 2 + (r[i][1] - r[0][1]) ** 2; if (d > fd) { fd = d; far = i; } } keep[far] = 1;
    const st = [[0, far], [far, r.length]];
    while (st.length) { const [a, b] = st.pop(); const A = r[a], B = r[b % r.length], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1e-9; let m = -1, md = tol;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((r[i][0] - A[0]) * dy - (r[i][1] - A[1]) * dx) / L; if (d > md) { md = d; m = i; } }
      if (m >= 0) { keep[m] = 1; st.push([a, m], [m, b]); } }
    return r.filter((_, i) => keep[i]);
  }
  // opts: tick0, swapTick (whole-number ticks this map is valid for; default sim.tick, sim.tick + 1); steps (simulation
  // steps the span covers; default 1). Each point travels with the wind at that point over the span. (Tried and dropped:
  // aiming points at the next state's edges from the server's look-ahead; it removed 37% of the swap jump, the wind 48%.)
  function build(sim, opts) {
    const o = opts || {}, tick0 = o.tick0 === undefined ? sim.tick : o.tick0, swapTick = o.swapTick === undefined ? tick0 + 1 : o.swapTick;
    if (!(swapTick > tick0)) throw new Error('rad map: swapTick must be after tick0');
    const span = sim.T.dt * (o.steps || 1), wind = typeof sim.windAt === 'function', NX = sim.NX, NY = sim.NY, L = leads(sim), rings = []; let clamped = 0;
    for (let g = 0; g < 4; g++) for (const r of contours(L[g], NX, NY)) {
      if (area(r) < MIN_AREA) continue; const s = simplify(r, SIMPLIFY); if (s.length < 3) continue;
      const pts = new Int16Array(s.length * 2), mv = new Int8Array(s.length * 2);
      for (let i = 0; i < s.length; i++) {
        const x = Math.round(Math.min(NX, Math.max(0, s[i][0])) * Q), y = Math.round(Math.min(NY - 1, Math.max(0, s[i][1])) * Q); pts[2 * i] = x; pts[2 * i + 1] = y;
        if (!wind) continue; const w = sim.windAt(x / Q, y / Q);
        // points on the date line stay on it (the shape meets its other half there); points on a pole edge stay on it
        let dx = (x === 0 || x === NX * Q) ? 0 : Math.round(w[0] * span * Q), dy = (y === 0 || y === (NY - 1) * Q) ? 0 : Math.round(w[1] * span * Q);
        if (dx > 127 || dx < -127 || dy > 127 || dy < -127) clamped++;
        mv[2 * i] = Math.max(-127, Math.min(127, dx)); mv[2 * i + 1] = Math.max(-127, Math.min(127, dy));
      }
      rings.push({ gas: g, pts, mv });
    }
    const m = index({ tick0, swapTick, nx: NX, ny: NY, rings }); m.clamped = clamped; return m;
  }

  // ---------------------------------------------------------------- wire format (everyone gets the same bytes)
  // RAD2 (little-endian): magic u32, tick0 u32, swapTick u32, nx u16, ny u16, ringCount u16; then per ring: gas u8,
  // count u16, then per point: x i16, y i16, dx i8, dy i8 (6 bytes a point).
  // RAD1 (build 31, read only): magic, tick u32, nx, ny, ringCount; per ring gas, count, x i16, y i16; read as still shapes.
  function encode(m) {
    let n = 18; for (const r of m.rings) n += 3 + r.pts.length * 3;
    const buf = new ArrayBuffer(n), v = new DataView(buf); let o = 0;
    v.setUint32(o, MAGIC2, true); o += 4; v.setUint32(o, m.tick0 >>> 0, true); o += 4; v.setUint32(o, m.swapTick >>> 0, true); o += 4;
    v.setUint16(o, m.nx, true); o += 2; v.setUint16(o, m.ny, true); o += 2; v.setUint16(o, m.rings.length, true); o += 2;
    for (const r of m.rings) { v.setUint8(o, r.gas); o += 1; v.setUint16(o, r.pts.length / 2, true); o += 2;
      for (let i = 0; i < r.pts.length; i += 2) { v.setInt16(o, r.pts[i], true); v.setInt16(o + 2, r.pts[i + 1], true); v.setInt8(o + 4, r.mv ? r.mv[i] : 0); v.setInt8(o + 5, r.mv ? r.mv[i + 1] : 0); o += 6; } }
    return buf;
  }
  function decode(buf) {
    const v = new DataView(buf); let o = 0; const magic = v.getUint32(o, true); o += 4;
    if (magic !== MAGIC1 && magic !== MAGIC2) throw new Error('not a rad map (unknown format)');
    const tick0 = v.getUint32(o, true); o += 4; const swapTick = magic === MAGIC2 ? v.getUint32((o += 4) - 4, true) : tick0 + 1;
    const nx = v.getUint16(o, true); o += 2; const ny = v.getUint16(o, true); o += 2; const rc = v.getUint16(o, true); o += 2; const rings = [];
    for (let k = 0; k < rc; k++) { const gas = v.getUint8(o); o += 1; const c = v.getUint16(o, true); o += 2; const pts = new Int16Array(c * 2), mv = new Int8Array(c * 2);
      for (let i = 0; i < c * 2; i += 2) { pts[i] = v.getInt16(o, true); pts[i + 1] = v.getInt16(o + 2, true); if (magic === MAGIC2) { mv[i] = v.getInt8(o + 4); mv[i + 1] = v.getInt8(o + 5); o += 6; } else o += 4; }
      rings.push({ gas, pts, mv }); }
    return index({ tick0, swapTick, nx, ny, rings });
  }

  // ---------------------------------------------------------------- lookup: which rad is here (integer maths only)
  // Where every point is at tick t (whole numbers). Ticks before tick0 count as tick0 and ticks at or after swapTick as
  // swapTick, so a late map freezes at its end instead of running on. Cached per map for the last tick asked.
  function at(m, t) {
    const k = Math.max(0, Math.min(m.swapTick - m.tick0, Math.floor(t) - m.tick0)), span = m.swapTick - m.tick0;
    if (m._t === k) return m._pos; const X = m.nx * Q, Y = (m.ny - 1) * Q;
    m._pos = m.rings.map(r => { const p = r.pts, d = r.mv, out = new Int32Array(p.length); if (!d || k === 0) { out.set(p); return out; }
      for (let i = 0; i < p.length; i += 2) { out[i] = Math.min(X, Math.max(0, p[i] + Math.floor(d[i] * k / span))); out[i + 1] = Math.min(Y, Math.max(0, p[i + 1] + Math.floor(d[i + 1] * k / span))); }
      return out; });
    m._t = k; return m._pos;
  }
  // edges are bucketed by every grid row they can cross during the map's span (start and end position: the motion is a
  // straight line), so a lookup at any tick tests only a few dozen edges
  function index(m) {
    const rows = m.ny, buckets = Array.from({ length: rows }, () => []);
    m.rings.forEach((r, ri) => { const p = r.pts, d = r.mv, n = p.length / 2;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const ys = [p[2 * j + 1], p[2 * i + 1]]; if (d) ys.push(p[2 * j + 1] + d[2 * j + 1], p[2 * i + 1] + d[2 * i + 1]);
        const lo = Math.max(0, Math.floor(Math.min.apply(null, ys) / Q) - 1), hi = Math.min(rows - 1, Math.floor(Math.max.apply(null, ys) / Q) + 1);
        for (let y = lo; y <= hi; y++) buckets[y].push(ri, j, i); } });
    m.rows = buckets.map(b => Int32Array.from(b)); m._t = -1; return m;
  }
  // x, y in grid cells (ship position), t the whole-number tick; returns 0..3 (cinder, bloom, brine, halo) or -1 (mixed)
  function radAt(m, x, y, t) {
    const W = m.nx * Q; let px = Math.floor(x * Q) % W; if (px < 0) px += W; const py = Math.min(m.ny * Q - Q, Math.max(0, Math.floor(y * Q)));
    return radAtQ(m, px, py, t === undefined ? m.tick0 : t);
  }
  function radAtQ(m, px, py, t) { // px, py already in map units (integers): the exact rule everyone shares
    const pos = at(m, t === undefined ? m.tick0 : t), row = m.rows[Math.min(m.ny - 1, (py / Q) | 0)], inside = new Uint8Array(m.rings.length);
    for (let k = 0; k < row.length; k += 3) { const ri = row[k], p = pos[ri], a = row[k + 1], b = row[k + 2];
      const x1 = p[2 * a], y1 = p[2 * a + 1], x2 = p[2 * b], y2 = p[2 * b + 1];
      if ((y1 > py) === (y2 > py)) continue;
      // crossing x of the edge at row py is right of px  <=>  sign((x2-x1)(py-y1) - (px-x1)(y2-y1)) == sign(y2-y1); all integers
      const cr = (x2 - x1) * (py - y1) - (px - x1) * (y2 - y1);
      if ((cr > 0) === (y2 > y1)) inside[ri] ^= 1; }
    const odd = [0, 0, 0, 0]; for (let ri = 0; ri < inside.length; ri++) if (inside[ri]) odd[m.rings[ri].gas] ^= 1;
    for (let g = 0; g < 4; g++) if (odd[g]) return g; // the first gas whose region holds the point (draw order matches)
    return -1;
  }

  // ---------------------------------------------------------------- drawing (same outlines, same even-odd rule, same order)
  // ctx: a 2D canvas context; sx, sy: pixels per grid cell; colours: four CSS colours; mixed: CSS colour for -1
  // t: the whole-number tick to draw (default tick0). Uses at(m, t), the same outline radAt judges with.
  function draw(ctx, m, sx, sy, colours, mixed, t) {
    if (mixed) { ctx.fillStyle = mixed; ctx.fillRect(0, 0, m.nx * sx, m.ny * sy); }
    const kx = sx / Q, ky = sy / Q, pos = at(m, t === undefined ? m.tick0 : t);
    for (let g = 3; g >= 0; g--) { // painted last = gas 0 on top, the same priority radAt uses
      const path = new Path2D();
      m.rings.forEach((r, ri) => { if (r.gas !== g) return; const p = pos[ri]; path.moveTo(p[0] * kx, p[1] * ky); for (let i = 2; i < p.length; i += 2) path.lineTo(p[i] * kx, p[i + 1] * ky); path.closePath(); });
      ctx.fillStyle = colours[g]; ctx.fill(path, 'evenodd');
    }
  }
  return { build, encode, decode, radAt, radAtQ, at, draw, Q };
});
