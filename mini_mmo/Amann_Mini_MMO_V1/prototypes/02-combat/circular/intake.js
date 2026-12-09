'use strict';
// Command intake rules shared by the gateway and the conductor.
//  * Economic commands (market, hangar, docking, orbital sales) are rare and move value: they are rate limited tightly and
//    stay durable the moment they are accepted.
//  * Movement and combat commands are frequent and replaceable: they are rate limited loosely and may be buffered in memory.
// All limits are per seat (one pilot), so one flooding pilot cannot slow the others.
const ECONOMIC = new Set(['listPart','unlistPart','buyPart','installPart','dockOwn','bayOpen','bayClose','redeploy','ascend',
  'abortAscent','orbitUnload','orbitSell','orbitSellStation','mineToggle','serviceSet','launch','garageService','uninstallPart','placeTile','removeTile',
  'crewTake','crewLeave','crewPolicy','crewGrant','crewRelease']);
const isEconomic = type => ECONOMIC.has(type);

function createBucketSet(rate, burst, now) {
  const buckets = new Map();
  return key => {
    const t = now();
    let b = buckets.get(key);
    if (!b) { b = {tokens: burst, at: t}; buckets.set(key, b); }
    b.tokens = Math.min(burst, b.tokens + (t - b.at) / 1000 * rate); b.at = t;
    if (b.tokens >= 1) { b.tokens -= 1; return true; }
    return false;
  };
}

// env: AMANN_CMD_RATE / AMANN_CMD_BURST (movement and combat, defaults 60/s, burst 120)
//      AMANN_ECON_RATE / AMANN_ECON_BURST (economic, defaults 3/s, burst 6)
function createIntakeLimits({env = process.env, now = Date.now} = {}) {
  const num = (v, d) => Number.isFinite(+v) && +v > 0 ? +v : d;
  const move = createBucketSet(num(env.AMANN_CMD_RATE, 60), num(env.AMANN_CMD_BURST, 120), now);
  const econ = createBucketSet(num(env.AMANN_ECON_RATE, 3), num(env.AMANN_ECON_BURST, 6), now);
  const stats = {accepted: 0, limitedMove: 0, limitedEcon: 0};
  const lastNotice = new Map();
  return {
    // Returns {ok, notify}. notify is true at most once per second per seat, so a flood does not become a message flood.
    allow(seat, type) {
      const economic = isEconomic(type), ok = (economic ? econ : move)(seat);
      if (ok) { stats.accepted++; return {ok: true, notify: false}; }
      stats[economic ? 'limitedEcon' : 'limitedMove']++;
      const t = now(), notify = t - (lastNotice.get(seat) ?? -Infinity) >= 1000;
      if (notify) lastNotice.set(seat, t);
      return {ok: false, notify, economic};
    },
    stats: () => ({...stats}),
  };
}
module.exports = {ECONOMIC, isEconomic, createIntakeLimits};
