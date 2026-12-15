// AMANN ASSAULT - build 71: client weather smoothing.  [OURS - gap-fill] (not in MassDrift; client only, no server change)
// Pure maths, no clock and no DOM. A weather layer keeps its last two frames (each with a server timestamp t, ms).
// The screen renders at server time (now - delay), where delay is one frame step, so it blends prev -> curr and
// never extrapolates. Every player renders the same server moment because the blend uses server timestamps.
// Loads in Node (require) and in the browser (window.WxSmooth), like shared/constants.js.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WxSmooth = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  // Delay: the setting weather.smoothDelayMs, or one step of this layer when it is 0 (or not a positive number).
  function delayFor(smoothDelayMs, stepMs) { return smoothDelayMs > 0 ? smoothDelayMs : stepMs; }

  // Server time to render at, from the client clock and the estimated server-minus-client offset.
  function renderTime(clientNow, offsetMs, delayMs) { return clientNow + offsetMs - delayMs; }

  // Blend factor 0..1 between prev (0) and curr (1). A zero or negative gap gives 1 (hold the newer frame).
  function blendFactor(prevT, currT, renderT) {
    const gap = currT - prevT;
    return gap > 0 ? clamp((renderT - prevT) / gap, 0, 1) : 1;
  }

  const mix = (x, y, a) => x + (y - x) * a;
  // Angle lerp the short way round; period is one full turn in the field's own unit (360, 2 pi, 1 ...).
  function lerpAngle(x, y, a, period) {
    let diff = (y - x) % period;
    if (diff > period / 2) diff -= period; else if (diff < -period / 2) diff += period;
    return x + diff * a;
  }
  // spec for one field: undefined or 'linear', 'discrete' (switch at a >= 0.5), or { angle: period }.
  function blendValue(x, y, a, spec) {
    if (spec === 'discrete') return a >= 0.5 ? y : x;
    if (spec && spec.angle) return lerpAngle(x, y, a, spec.angle);
    return mix(x, y, a);
  }
  // Blend two equal-shaped arrays (nested arrays allowed). specs[i] is the spec of field i of the innermost array; a
  // missing spec means linear. If the shapes differ, the newer array wins (cannot blend what does not line up).
  function blendArrays(p, c, a, specs) {
    if (!Array.isArray(p) || !Array.isArray(c) || p.length !== c.length) return c;
    const out = new Array(c.length);
    for (let i = 0; i < c.length; i++) {
      out[i] = Array.isArray(c[i]) ? blendArrays(p[i], c[i], a, specs) : blendValue(p[i], c[i], a, specs && specs[i]);
    }
    return out;
  }

  // Push a frame into a layer track { prev, curr }. A frame is { t, data }. Out-of-order or repeated t is ignored.
  function pushFrame(track, frame) {
    if (!frame || !(frame.t >= 0)) return track;
    if (track.curr && frame.t <= track.curr.t) return track;
    track.prev = track.curr;
    track.curr = frame;
    return track;
  }

  // Frame to show at renderT: { data, a, mode } with mode 'none' | 'hold' | 'blend' | 'expired' | 'off'.
  // opts: { enabled (1/0), expiryMs (gap above this drops the older frame), specs }.
  // enabled 0 is the old behaviour: the newest frame, unchanged.
  function sampleTrack(track, renderT, opts) {
    const { prev, curr } = track;
    if (!curr) return { data: undefined, a: 1, mode: 'none' };
    if (!opts || !opts.enabled) return { data: curr.data, a: 1, mode: 'off' };
    if (!prev) return { data: curr.data, a: 1, mode: 'hold' };
    if (curr.t - prev.t > opts.expiryMs) { track.prev = undefined; return { data: curr.data, a: 1, mode: 'expired' }; }
    const a = blendFactor(prev.t, curr.t, renderT);
    if (a >= 1) return { data: curr.data, a: 1, mode: 'hold' };
    return { data: blendArrays(prev.data, curr.data, a, opts.specs), a, mode: 'blend' };
  }

  return Object.freeze({ delayFor, renderTime, blendFactor, lerpAngle, blendValue, blendArrays, pushFrame, sampleTrack });
});
