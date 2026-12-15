// AMANN ASSAULT - build 74: the stable string hash of the spine (FNV-1a, 32 bit).  [OURS - gap-fill]
// Algorithm choice: FNV-1a over the UTF-8 bytes. It is simple, has no dependency, and gives the same number in every process and on
// every machine, which the player-to-slot rule needs (MassDrift never gives the rule, HB 3.1). The two constants (offset basis and
// prime) are the settings slots.hashOffset and slots.hashPrime; changing either re-maps every player.
'use strict';
const S = require('../shared/setting-defaults.js');

function fnv1a(text, offset, prime) {
  let h = (offset === undefined ? S.get('slots.hashOffset') : offset) >>> 0;
  const p = prime === undefined ? S.get('slots.hashPrime') : prime;
  for (const byte of Buffer.from(String(text), 'utf8')) { h ^= byte; h = Math.imul(h, p) >>> 0; }
  return h >>> 0;
}
module.exports = { fnv1a };
