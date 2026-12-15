'use strict';
// Build 71 [OURS - gap-fill]: client weather smoothing (shared/wx/smooth-frames.js and the geo view).
const test = require('node:test'), assert = require('node:assert/strict');
const W = require('../shared/wx/smooth-frames.js');
const S = require('../shared/setting-defaults.js');
const view = require('../shared/wx/geo/view.js');

const STEP = 750, OPTS = { enabled: 1, expiryMs: 4000 };
// A recorded sequence: server time t, one value that rises by 10 per step.
const seq = Array.from({ length: 6 }, (_, i) => ({ t: 1000 + i * STEP, data: [i * 10] }));

test('no jump larger than the per-step change at 60 Hz across frame boundaries', () => {
  const track = {};
  let k = 0, last, maxJump = 0, shown = 0;
  const frameMs = 1000 / 60;
  // client clock == server clock here; render at now - STEP
  for (let now = 1000; now < 1000 + 5 * STEP + STEP; now += frameMs) {
    while (k < seq.length && seq[k].t <= now) W.pushFrame(track, seq[k++]);
    const r = W.sampleTrack(track, W.renderTime(now, 0, W.delayFor(0, STEP)), OPTS);
    if (!r.data) continue;
    if (last !== undefined) maxJump = Math.max(maxJump, Math.abs(r.data[0] - last));
    last = r.data[0]; shown++;
  }
  assert.ok(shown > 200);
  assert.ok(maxJump < 10 * frameMs / STEP * 1.01 + 1e-9, 'max jump ' + maxJump);
  assert.ok(maxJump < 10, 'far below one whole step change');
});

test('one frame is held; blend factor is clamped and never extrapolates', () => {
  const track = W.pushFrame({}, seq[0]);
  assert.deepEqual(W.sampleTrack(track, 5000, OPTS), { data: [0], a: 1, mode: 'hold' });
  W.pushFrame(track, seq[1]);
  assert.equal(W.blendFactor(1000, 1750, 500), 0);
  assert.equal(W.blendFactor(1000, 1750, 9000), 1);
  assert.equal(W.blendFactor(1000, 1750, 1375), 0.5);
  assert.deepEqual(W.sampleTrack(track, 1375, OPTS).data, [5]);
  assert.deepEqual(W.sampleTrack(track, 9999, OPTS).data, [10], 'past curr: hold, no extrapolation');
  assert.equal(W.sampleTrack({}, 0, OPTS).mode, 'none');
});

test('a gap above viewFrameExpiryMs drops the older frame and holds the newer', () => {
  const track = {};
  W.pushFrame(track, { t: 1000, data: [0] });
  W.pushFrame(track, { t: 1000 + S.get('weather.viewFrameExpiryMs') + 1, data: [100] });
  const r = W.sampleTrack(track, 3000, { enabled: 1, expiryMs: S.get('weather.viewFrameExpiryMs') });
  assert.equal(r.mode, 'expired'); assert.deepEqual(r.data, [100]);
  assert.equal(track.prev, undefined);
});

test('angles lerp the short way; categorical fields switch at a >= 0.5', () => {
  assert.equal(W.lerpAngle(350, 10, 0.5, 360), 360);
  assert.equal(W.lerpAngle(10, 350, 0.5, 360), 0);
  assert.equal(W.lerpAngle(90, 180, 0.5, 360), 135);
  const specs = [undefined, { angle: 360 }, 'discrete'];
  const p = [0, 350, 3], c = [10, 10, 7];
  assert.deepEqual(W.blendArrays(p, c, 0.25, specs), [2.5, 355, 3]);
  assert.deepEqual(W.blendArrays(p, c, 0.5, specs), [5, 360, 7]);
  assert.deepEqual(W.blendArrays([[0, 0]], [[2, 4]], 0.5), [[1, 2]], 'nested arrays');
  assert.deepEqual(W.blendArrays([1], [1, 2], 0.5), [1, 2], 'mismatched shapes: newer wins');
});

test('enabled = 0 returns the newest frame unchanged (old behaviour)', () => {
  const track = {};
  seq.slice(0, 3).forEach(f => W.pushFrame(track, f));
  const r = W.sampleTrack(track, 1000 + STEP + 100, { enabled: 0, expiryMs: 4000 });
  assert.equal(r.mode, 'off'); assert.equal(r.data, seq[2].data, 'same object, untouched');
});

test('delay is one step unless the setting says otherwise; same inputs give same output', () => {
  assert.equal(W.delayFor(0, 350), 350); assert.equal(W.delayFor(0, 750), 750); assert.equal(W.delayFor(200, 750), 200);
  const run = () => { const t = {}; seq.forEach(f => W.pushFrame(t, f)); return W.sampleTrack(t, 1000 + 4 * STEP + 123, OPTS); };
  assert.deepEqual(run(), run());
  assert.ok(S.defaults['weather.smooth.enabled'] && S.defaults['weather.smoothDelayMs']);
});

test('geo view blends two frames by their server timestamps; enabled 0 shows each frame as it arrives', () => {
  const grid = { cols: 4, rows: 2, height: 2 };
  const mk = (now, v) => ({ grid, width: 1, height: 1, now, nodes: [[v, 0, 0, 0, v], [v, 0, 0, 0, v], [v, 0, 0, 0, v], [v, 0, 0, 0, v]], validForMs: 4000 });
  let clock = 5000;
  const v = view.createView(() => clock);
  v.accept(mk(10000, 0)); clock += STEP; v.accept(mk(10750, 8));
  // client clock 5750 -> server 10750 (offset 5000); delay 750 (regionStepMs): render at 10000 = prev -> a 0
  assert.ok(v.setTime()); assert.equal(v.fieldRevision[0][0], 0);
  clock += STEP / 2; assert.ok(v.setTime()); assert.ok(Math.abs(v.fieldRevision[0][0] - 4) < 1e-9, 'half way');
  clock += STEP; assert.ok(v.setTime()); assert.equal(v.fieldRevision[0][0], 8, 'holds the newer frame');
  // the old behaviour through the real setting (bound registry stand-in)
  const prev = S.bind({ get: n => (n === 'weather.smooth.enabled' ? 0 : S.defaults[n].value) });
  try {
    clock = 5000; const w = view.createView(() => clock);
    w.accept(mk(10000, 0)); clock += STEP; w.accept(mk(10750, 8)); clock += STEP / 2;
    assert.ok(w.setTime()); assert.equal(w.fieldRevision[0][0], 8, 'newest frame, no blend');
  } finally { S.bind(prev); }
});
