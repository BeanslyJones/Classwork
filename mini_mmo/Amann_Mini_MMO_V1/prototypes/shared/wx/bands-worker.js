// WEATHER — runs the band model off the page's main thread and publishes the RAD MAP (rad-map.js), standing in for
// the server. Clients draw and judge only from the rad map, never from the grid.
//
// Clock: whole-number weather ticks, SUB per simulation step. Tick n starts at epoch + n * msPerTick (wall clock,
// Date.now(), which the page shares). Map k is valid for ticks [k*SUB, (k+1)*SUB) and its shapes move over that span.
// Maps are sent AHEAD (up to LEAD steps), like the battle's weather keyframes, so a client never waits for one.
// When the server owns the weather, the tick comes from the server's snapshots instead of the wall clock.
// This is a LOCAL PREVIEW until then: two players' planets only match when started from the same seed at the same time.
// Messages in:  {type:'start', seed, overrides, msPerStep (optional; default: the game clock), warmup}   {type:'pause', paused}
// Messages out: {type:'map', map (ArrayBuffer, RAD2), epoch, msPerTick, storms:[[x,y],...]}  (buffer transferred)
importScripts('rng.js', 'bands.js', 'rad-map.js', '../setting-defaults.js');
const SUB = 16, LEAD = AmannSettings.get('weather.leadSteps'); // owner WX-102: one setting for planet weather and Band Lab
let sim = null, timer = null, ms = 500, paused = false, epoch = 0, nextK = 0;
function publish() {
  const map = Wx.radMap.encode(Wx.radMap.build(sim, { tick0: nextK * SUB, swapTick: (nextK + 1) * SUB }));
  const storms = sim.eddies.filter(e => e.storm).map(e => [e.x, e.y]);
  postMessage({ type: 'map', map, epoch, msPerTick: ms / SUB, storms }, [map]);
  sim.step(); nextK++;
}
function loop() {
  clearTimeout(timer);
  if (!paused && sim) {
    const nowK = Math.floor((Date.now() - epoch) / ms);
    if (nextK < nowK) epoch = Date.now() - nextK * ms; // fell behind (tab was hidden): restart the clock where the maps are
    while (nextK <= Math.floor((Date.now() - epoch) / ms) + LEAD) publish();
  }
  timer = setTimeout(loop, ms / 2);
}
onmessage = ev => {
  const m = ev.data || {};
  if (m.type === 'start') {
    sim = new Wx.bands.Bands(m.seed >>> 0, m.overrides || {});
    // default pace = the game clock (one step = dt sky seconds = dt * GAME_SECONDS_PER_SKY_SECOND game seconds); msPerStep only for tests
    ms = Math.max(50, m.msPerStep || Math.round(1000 * sim.T.dt * Wx.bands.GAME_SECONDS_PER_SKY_SECOND));
    for (let i = 0, n = Math.max(0, m.warmup | 0); i < n; i++) sim.step();
    epoch = Date.now(); nextK = 0; loop();
  } else if (m.type === 'pause') { paused = !!m.paused; if (!paused) loop(); }
};
