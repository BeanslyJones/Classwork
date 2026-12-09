// WEATHER — draws a weather grid (longitude x latitude picture) onto a turning globe. Display only.
// Orthographic view: the camera looks at latitude `tilt` and longitude `lon0`. Increasing lon0 turns the planet so the
// surface moves to the LEFT on screen (owner's storyboard: "the marker for the mission has moved to the left with the
// planet", while the orbital gateway stays put). All angles in degrees outside, radians inside.
// Cheap: the per-pixel latitude, longitude and light are worked out once; each frame is one table lookup per pixel.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.Wx = root.Wx || {}).PlanetGlobe = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const D = Math.PI / 180;
  function PlanetGlobe(size, tiltDeg, light) {
    const S = this.S = size | 0; this.tilt = (tiltDeg || 0) * D; this.tex = null;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = S; this.ctx = this.canvas.getContext('2d'); this.img = this.ctx.createImageData(S, S);
    const L = light || [-0.55, 0.45, 0.70], ll = Math.hypot(L[0], L[1], L[2]), lx = L[0] / ll, ly = L[1] / ll, lz = L[2] / ll; this.L = [lx, ly, lz];
    this.lat = new Float32Array(S * S); this.lon = new Float32Array(S * S); this.shade = new Float32Array(S * S);
    const ct = Math.cos(this.tilt), st = Math.sin(this.tilt);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const q = j * S + i, u = (i + 0.5) / S * 2 - 1, v = 1 - (j + 0.5) / S * 2, r2 = u * u + v * v;
      if (r2 >= 1) { this.shade[q] = -1; continue; }
      const z = Math.sqrt(1 - r2), gy = v * ct + z * st, gz = -v * st + z * ct;
      this.lat[q] = Math.asin(Math.max(-1, Math.min(1, gy))); this.lon[q] = Math.atan2(u, gz);
      const lam = Math.max(0, u * lx + v * ly + z * lz), edge = Math.min(1, z * 3.2); // sunlit side, softened limb
      this.shade[q] = (0.16 + 0.84 * lam) * (0.55 + 0.45 * edge);
    }
  }
  PlanetGlobe.prototype.setTexture = function (w, h, rgba) { this.tex = { w, h, rgba }; };
  // Paint the globe for camera longitude lon0Deg; returns the canvas (S x S, transparent outside the disc).
  PlanetGlobe.prototype.render = function (lon0Deg) {
    const S = this.S, out = this.img.data; if (!this.tex) return this.canvas;
    const { w, h, rgba } = this.tex, L0 = lon0Deg * D, k = w / (2 * Math.PI);
    for (let q = 0, o = 0; q < S * S; q++, o += 4) {
      const sh = this.shade[q]; if (sh < 0) { out[o + 3] = 0; continue; }
      let tx = Math.floor((this.lon[q] + L0) * k) % w; if (tx < 0) tx += w;
      const ty = Math.min(h - 1, Math.max(0, Math.floor((0.5 - this.lat[q] / Math.PI) * h))), s = (ty * w + tx) * 4;
      out[o] = rgba[s] * sh; out[o + 1] = rgba[s + 1] * sh; out[o + 2] = rgba[s + 2] * sh; out[o + 3] = 255;
    }
    this.ctx.putImageData(this.img, 0, 0); return this.canvas;
  };
  // Planet point (degrees) -> unit-disc point {x, y (down), z (toward camera; > 0 is the visible side)}.
  PlanetGlobe.prototype.project = function (lonDeg, latDeg, lon0Deg) {
    const lat = latDeg * D, lon = (lonDeg - lon0Deg) * D, gx = Math.cos(lat) * Math.sin(lon), gy = Math.sin(lat), gz = Math.cos(lat) * Math.cos(lon);
    const ct = Math.cos(this.tilt), st = Math.sin(this.tilt);
    return { x: gx, y: -(gy * ct - gz * st), z: gy * st + gz * ct };
  };
  // Unit-disc point (u right, v down, as project() returns) -> planet point [lonDeg, latDeg] and its light, or null off the disc.
  PlanetGlobe.prototype.unproject = function (u, v, lon0Deg) {
    const r2 = u * u + v * v; if (r2 >= 1) return null; const z = Math.sqrt(1 - r2), vy = -v, ct = Math.cos(this.tilt), st = Math.sin(this.tilt);
    const gy = vy * ct + z * st, gz = -vy * st + z * ct, lat = Math.asin(Math.max(-1, Math.min(1, gy))) / D, lon = Math.atan2(u, gz) / D + lon0Deg;
    const lam = Math.max(0, u * this.L[0] + vy * this.L[1] + z * this.L[2]), edge = Math.min(1, z * 3.2);
    return [lon, lat, (0.16 + 0.84 * lam) * (0.55 + 0.45 * edge)];
  };
  // Grid cell under a planet point (for reading the weather picture at a place).
  PlanetGlobe.prototype.cellAt = function (lonDeg, latDeg) {
    if (!this.tex) return -1; const { w, h } = this.tex;
    let tx = Math.floor(((lonDeg / 360) % 1 + 1) % 1 * w); const ty = Math.min(h - 1, Math.max(0, Math.floor((0.5 - latDeg / 180) * h)));
    return ty * w + tx;
  };
  // Point at angular distance distDeg from (lonDeg, latDeg) heading bearingDeg (0 = north). For range rings and paths.
  PlanetGlobe.destination = function (lonDeg, latDeg, bearingDeg, distDeg) {
    const p1 = latDeg * D, l1 = lonDeg * D, b = bearingDeg * D, d = distDeg * D;
    const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
    const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
    return [l2 / D, p2 / D];
  };
  return PlanetGlobe;
});
