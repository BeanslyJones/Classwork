// AMANN ASSAULT — build 68: one value, one source.
// Values that were copied into many files with the SAME number now live here.
// Rule: change a number here and every user follows. Do not add values that differ between places.
// Loads in Node (require) and in the browser (window.AmannConst).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AmannConst = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return Object.freeze({
    WX_PER_TICK: 3,                       // battle ticks per weather tick (30 Hz battle, 10 Hz weather)
    HEARTBEAT_MS: 1000,                   // how often a service says "I am alive"
    BUS_URL: 'nats://localhost:4222',     // default bus address (BUS env var still wins)
    CARGO_PARTITION: 'cargo-1',           // the one cargo partition of this build
    TOKEN_MIN_BYTES: 32,                  // shortest accepted service token
    RPC_TIMEOUT_MS: 2000,                 // default wait for a request/reply
    FLEET_DEPLOY_SEC: 20,                 // Fleet Battle: seconds between ship deployments (default)
    SEAT_LIMIT_DEFAULT: 8,                // pilot seats a world has unless AMANN_MAX_SEATS says otherwise
  });
});
