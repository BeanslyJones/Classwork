'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {verify} = require('./verify-results');
const profile = require('./profile.json');
const S = require('../shared/setting-defaults');
function sample() {
  return ['static','scripted','bots'].flatMap(mode => profile['test.playerSteps'].map(players => ({
    config:{mode,players}, profile, settings:{'test.tickMs':S.get('tick.ms')},
    load:{shotsPerSecond:S.get('test.shotsPerSecond'),crossSlotShare:S.get('test.crossShardFireShare')},
    pass:true, delivery:true, check7:{pass:true,threshold:{p99Ms:S.get('tick.ms'),maxHandoffMs:S.get('tick.ms')}},
    claims:{total:2,crossSlot:1,crossShard:1,unknownShard:0},
    checks:{'4':{pass:mode==='scripted'},'8':{pass:true}},evidence:{claimsAcross:1}
  })));
}
test('every default combination must appear exactly once', () => {
  const rows = sample();
  assert.deepEqual(verify(rows),[]);
  rows.pop();
  rows.push(rows[0]);
  assert.equal(verify(rows).length,2);
});
test('timing alone cannot clear the ladder', () => {
  for (const change of [
    r=>r.claims.crossShard=0,r=>r.claims.unknownShard=1,r=>r.evidence.claimsAcross=0,
    r=>r.check7.threshold.p99Ms++,r=>r.delivery=false,r=>r.checks['4'].pass=false,
    r=>r.load.crossSlotShare=0,r=>r.error='timeout'
  ]) {
    const rows=sample();
    change(rows.find(r=>r.config.mode==='scripted'));
    assert.ok(verify(rows).length);
  }
});
