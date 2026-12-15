'use strict';
// Build 69: the new-numbers check (tools/check-new-numbers.js). Fails when a file has more qualifying numeric literals than
// tools/new-numbers-baseline.json says. Lower the baseline with `node tools/check-new-numbers.js --write-baseline`.
const test = require('node:test'), assert = require('node:assert/strict');
const N = require('../../tools/check-new-numbers.js');
const count = src => N.scanSource(src).length;

test('tokenizer: strings, comments, regex, trivial math, hex colours and glued names are not counted', () => {
  assert.equal(count('const a = 0, b = 1, c = -1, d = 2, e = 0.5, f = x[0];'), 0);
  assert.equal(count('const s = "width 300px 17"; const t = \'#ff0000 42\'; // 99 here\n/* 77 */'), 0);
  assert.equal(count('const r = /a{3,40}\\/x[0-9]{12}/g; const q = x / 8 / 9;'), 2);       // regex skipped; the two divisors count
  assert.equal(count('const c = 0xff00ff, d = 0xFFFFFFFF, v = vec3 + a1;'), 1);            // 6-digit hex colour skipped, 8-digit counts
  assert.equal(count('const m = `size ${n * 12} px 33`;'), 1);                              // only the code inside ${ } counts
  assert.equal(count('const m = `a ${`b ${5 + 6}`} c`;'), 2);
  assert.equal(count('const x = 3.75, y = 1e3, z = .25, w = 1_000;'), 4);
  assert.equal(count('function f(){ return /x/.test(a) ? 7 : 8; }'), 2);
});
test('check: a file over its baseline fails and names the new lines; under baseline passes; a new file with literals fails', () => {
  const live = N.check({ noGit: true });
  assert.equal(live.ok, true, N.formatFailures(live));
  const file = Object.keys(live.counts)[0];
  const lower = N.check({ baseline: Object.assign({}, N.check({ noGit: true }).counts, { [file]: live.counts[file] - 1 }), noGit: true });
  assert.equal(lower.ok, false);
  assert.equal(lower.failures[0].file, file); assert.equal(lower.failures[0].now - lower.failures[0].baseline, 1);
  assert.ok(lower.failures[0].lines.length >= 1 && /line \d+/.test(N.formatFailures(lower)));
  const higher = N.check({ baseline: Object.assign({}, live.counts, { [file]: live.counts[file] + 5 }), noGit: true });
  assert.equal(higher.ok, true); assert.equal(higher.shrunk.length, 1);
  const missing = Object.assign({}, live.counts); delete missing[file];
  assert.equal(N.check({ baseline: missing, noGit: true }).ok, false);
});
test('the whole tree is within the committed baseline (the real check)', () => {
  const t0 = Date.now();
  const r = N.check();
  assert.equal(r.ok, true, '\n' + N.formatFailures(r));
  assert.ok(Date.now() - t0 < 5000, 'runs in under 5 s');
});
