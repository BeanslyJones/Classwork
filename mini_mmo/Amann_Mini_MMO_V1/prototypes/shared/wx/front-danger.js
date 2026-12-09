// WEATHER — FRONT DANGER (owner 2026-12-05): fronts must be dangerous so players can't ride the edges or keep changing
// rads, but passable: "survive one second at a time, to pierce through a narrow band".
//
// Where: judged from the RAD MAP at the same tick, so it is the same for everyone.
//   front  (level 2): no radiation clearly leads here (the black areas, rad = -1);
//   margin (level 1): a different radiation, or a front, lies within MARGIN map units (about 2.5 km) in any of 8
//                     directions. Every boundary has a margin, so clean edges with no black strip are dangerous too;
//   clear  (level 0): everything else.
// The meter (whole numbers, thousandths, so every machine agrees): it fills in a front and, more slowly, in a margin,
// and drains in clear air. Each change of radiation adds a shock. Over FULL the ship takes damage for every
// millisecond spent over the line. A straight run through a narrow front (well under a second inside, plus the margins)
// stays under FULL; sitting on an edge or weaving between radiations does not.
// The numbers below are first guesses, kept as data so they can be tuned in play.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./rad-map.js'));
  else (root.Wx = root.Wx || {}).frontDanger = factory(root.Wx.radMap);
})(typeof self !== 'undefined' ? self : this, function (RM) {
  'use strict';
  const TUNABLES = {
    MARGIN: 2,          // map units (1/16 cell, about 1.23 km each): the danger margin on each side of every boundary
    FRONT_FILL: 1000,   // meter per second inside a front: full in 1 second
    MARGIN_FILL: 450,   // meter per second in a margin: full in about 2.2 seconds
    DRAIN: 400,         // meter per second in clear air: empty from full in 2.5 seconds
    SHOCK: 250,         // added each time the ship's radiation changes (fronts do not count as a radiation)
    FULL: 1000,         // over this, damage
    CAP: 1600,          // the meter never goes above this (so recovery never takes forever)
    DAMAGE_PER_S: 12,   // hull points per second at FULL + 1000 (scales with how far over FULL the meter is)
  };
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  // px, py: map units (integers); t: whole-number weather tick
  function sense(m, px, py, t, T = TUNABLES) {
    const W = m.nx * RM.Q, Y = m.ny * RM.Q - RM.Q, wrap = x => ((x % W) + W) % W, clampY = y => Math.max(0, Math.min(Y, y));
    const rad = RM.radAtQ(m, wrap(px), clampY(py), t);
    if (rad < 0) return { rad, level: 2 };
    for (const [dx, dy] of DIRS) if (RM.radAtQ(m, wrap(px + dx * T.MARGIN), clampY(py + dy * T.MARGIN), t) !== rad) return { rad, level: 1 };
    return { rad, level: 0 };
  }
  const fresh = () => ({ meter: 0, lastRad: -1 });
  // state: { meter, lastRad } (changed in place and returned); s: from sense(); dtMs: integer milliseconds.
  // Returns { meter, lastRad, damage }: damage in hull points for this step (a plain number; apply it on the server).
  function step(state, s, dtMs, T = TUNABLES) {
    dtMs = Math.max(0, dtMs | 0);
    let m = state.meter | 0;
    if (s.rad >= 0 && state.lastRad >= 0 && s.rad !== state.lastRad) m += T.SHOCK;
    if (s.rad >= 0) state.lastRad = s.rad;
    if (s.level === 2) m += Math.floor(T.FRONT_FILL * dtMs / 1000);
    else if (s.level === 1) m += Math.floor(T.MARGIN_FILL * dtMs / 1000);
    else m -= Math.floor(T.DRAIN * dtMs / 1000);
    m = Math.max(0, Math.min(T.CAP, m));
    state.meter = m;
    state.damage = m > T.FULL ? T.DAMAGE_PER_S * (m - T.FULL) / 1000 * dtMs / 1000 : 0;
    return state;
  }
  const label = s => s.level === 2 ? 'front' : s.level === 1 ? 'edge' : 'clear';
  return { TUNABLES, sense, step, fresh, label };
});
