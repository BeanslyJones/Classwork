'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
function cli(...args) {
  return spawnSync(process.execPath,[require.resolve('./runner'),...args],{encoding:'utf8'});
}
test('default plan starts no world and full run requires owner', () => {
  const plan = cli();
  assert.equal(plan.status,0);
  assert.match(plan.stderr,/21 runs/);
  const all = cli('--all');
  assert.equal(all.status,1);
  assert.match(all.stderr,/--all --owner-approved/);
  assert.equal(all.stdout,'');
});
test('invalid ladder mode, step and extra arguments fail before connecting', () => {
  for (const args of [['test','5'],['bots','0'],['--all','5'],['static','5','extra']]) {
    const result = cli(...args);
    assert.equal(result.status,1);
    assert.match(result.stderr,/Expected/);
  }
});
test('test-only settings override defaults without touching game settings', () => {
  const { loadSettings } = require('./settings');
  assert.equal(loadSettings('{"test.copies":2}')['test.copies'],2);
  assert.equal(loadSettings()['test.copies'],4);
  for (const bad of ['{"test.copies":0}','{"test.playerSteps":[5,5]}','{"unknown":1}','{"test.pctInOneArea":101}'])
    assert.throws(() => loadSettings(bad));
});
