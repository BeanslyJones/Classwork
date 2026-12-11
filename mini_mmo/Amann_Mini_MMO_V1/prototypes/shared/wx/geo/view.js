// Client-side input to the existing weather shaders. Ships use authoritative
// local tiles, while the browser shades a coarse forecast and local texture.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./model.js'), require('../../setting-defaults.js'));
  else (root.Wx = root.Wx || {}).geoView = factory(root.Wx.geo, root.AmannSettings); // build 70: combat.html loads setting-defaults.js first
})(typeof self !== 'undefined' ? self : this, function (model, settings) {
  'use strict';

  function createView(clock = Date.now) {
    let frame, received = 0;
    const opts = { D: 0 };
    function sampleRegional(x, y, out) {
      const g = frame.grid;
      const values = model.coarseSample(g, frame, (x / (g.height * 2) + 0.25) * g.cols, y / g.height * g.rows);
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
      },
      clear() { frame = undefined; },
      setTime() { // build 70: expiry from weather.viewFrameExpiryMs (floor and fallback) and weather.viewFrameExpiryMaxMs (cap)
        const lo = settings.get('weather.viewFrameExpiryMs');
        return !!frame && clock() - received < model.clamp(frame.validForMs || lo, lo, settings.get('weather.viewFrameExpiryMaxMs'));
      },
      get fieldRevision() { return frame?.nodes; },
      get layout() { return frame && { size: frame.grid.height }; },
    };
  }

  return { createView };
});
