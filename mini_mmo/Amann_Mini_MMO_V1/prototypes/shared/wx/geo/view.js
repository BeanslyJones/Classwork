// Client-side input to the existing weather shaders. Ships use authoritative
// local tiles, while the browser shades a coarse forecast and local texture.
// Build 71 [OURS - gap-fill]: the view keeps the last two frames and draws them blended by server time (shared/wx/smooth-frames.js,
// WxSmooth). weather.smooth.enabled 0 gives the old behaviour: each frame is shown as it arrives.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./model.js'), require('../../setting-defaults.js'), require('../smooth-frames.js'));
  else (root.Wx = root.Wx || {}).geoView = factory(root.Wx.geo, root.AmannSettings, root.WxSmooth); // build 70/71: combat.html loads setting-defaults.js and smooth-frames.js first
})(typeof self !== 'undefined' ? self : this, function (model, settings, smooth) {
  'use strict';

  function createView(clock = Date.now) {
    let frame, received = 0;
    // build 71 [OURS - gap-fill]: two-frame track (server timestamp t = frame.now), server-minus-client clock offset, and the frame drawn.
    const track = {};
    let offset = 0, shown, shownCurr, shownA = -1;
    const opts = { D: 0 };
    function sampleRegional(x, y, out) {
      const f = shown || frame, g = f.grid;
      const values = model.coarseSample(g, f, (x / (g.height * 2) + 0.25) * g.cols, y / g.height * g.rows);
      let first = 0, second = 1;
      if (values[1] > values[0]) { first = 1; second = 0; }
      for (let k = 2; k < 4; k++) {
        if (values[k] > values[first]) { second = first; first = k; }
        else if (values[k] > values[second]) second = k;
      }
      const sum = values[0] + values[1] + values[2] + values[3] || 1;
      out[0] = first;
      out[1] = second;
      out[2] = (values[first] - values[second]) / (values[first] + values[second] || 1);
      out[3] = sum;
      out[4] = values[4];
      out[5] = out[6] = out[7] = 0;
      for (let k = 0; k < 4; k++) out[8 + k] = values[k] / sum;
      return out;
    }
    const scratch = new Float64Array(12);
    return {
      opts, sampleRegional, sampleLocal: sampleRegional,
      gasGlobal(x, y) { return sampleRegional(x, y, scratch)[0]; },
      warpAt(_x, _y, out) { out[0] = out[1] = 0; return out; },
      accept(next) {
        if (!next?.grid || !Array.isArray(next.nodes)) return;
        frame = next;
        received = clock();
        // Same server-time estimate the wx-rad maps use (serverNow - Date.now()): the frame's own server clock minus ours on arrival.
        const t = Number.isFinite(next.now) ? next.now : received;
        offset = t - received;
        smooth.pushFrame(track, { t, data: next.nodes });
      },
      clear() { frame = undefined; shown = undefined; track.prev = track.curr = undefined; },
      setTime() { // build 70: expiry from weather.viewFrameExpiryMs (floor and fallback) and weather.viewFrameExpiryMaxMs (cap)
        const lo = settings.get('weather.viewFrameExpiryMs');
        if (!frame || clock() - received >= model.clamp(frame.validForMs || lo, lo, settings.get('weather.viewFrameExpiryMaxMs'))) return false;
        // build 71 [OURS - gap-fill]: draw at server time (now - one step), blended between the last two frames.
        const delay = smooth.delayFor(settings.get('weather.smoothDelayMs'), settings.get('weather.regionStepMs'));
        const r = smooth.sampleTrack(track, smooth.renderTime(clock(), offset, delay),
          { enabled: settings.get('weather.smooth.enabled'), expiryMs: settings.get('weather.viewFrameExpiryMs') });
        if (r.mode === 'blend') {
          if (shown && shownCurr === frame && r.a === shownA) return true; // same blend as last call: keep the same nodes
          shown = Object.assign({}, frame, { nodes: r.data }); shownCurr = frame; shownA = r.a;
        } else { shown = undefined; shownCurr = undefined; shownA = -1; }
        return true;
      },
      get fieldRevision() { return (shown || frame)?.nodes; },
      get layout() { return frame && { size: frame.grid.height }; },
    };
  }

  return { createView };
});
