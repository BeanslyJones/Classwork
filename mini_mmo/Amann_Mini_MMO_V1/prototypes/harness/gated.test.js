// Build 83 (4D) [OURS - gap-fill]. Real service skeleton, wire heartbeats, tick acks and partition leases.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { createConductor, ackSubject } = require('../spine/conductor.js');
const { setup, until, wait } = require('../spine/testkit.js');
const { createGatedPod } = require('./services.js');
const { runScenario, formatReport } = require('./runner.js');
const S = require('../shared/setting-defaults.js');

// A single live service, no workers, and no supplied roster. Observe the heartbeat on
// the conductor's own connection to identify the first tick on which its ack is due.
async function exercise(t, { ignore = false, hold = true } = {}) {
  const type = hold ? 'visibility' : 'collision', id = 'v1';
  const k = await setup({ settings: { 'streams.storage': 'memory', 'tick.ms': S.get('test.tickMs'),
    'tick.ack.deadTicks': S.get('test.deadTicks') } });
  assert.ok(k, 'NATS with JetStream required');
  const bus = k.bus, conductor = createConductor({ bus, hooks: { ignoreHeartbeats: ignore } });
  let first, held, stopped, blocking = hold;
  const pod = createGatedPod({ bus, type, id, hooks: { holdAck(n) {
    if (!blocking || first === undefined || n < first) return false;
    held ??= n;
    return true;
  } } });
  const unsub = bus.subscribe('coord.service.' + type + '.' + id, env => {
    if (env.body.state === 'live') first ??= conductor.currentTick() + 1;
    if (env.body.state === 'stopped') stopped = conductor.currentTick();
  });
  t.after(async () => {
    await conductor.stop(); await pod.stop(); unsub();
    for (const name of [bus.setting('conductor.leaseBucket'), bus.setting('service.leaseBucket')])
      if (await bus.kvExists(name)) await (await bus.kv(name, { bindOnly: true })).destroy();
    await k.close();
  });
  await conductor.start();
  await pod.start();
  assert.ok(await until(() => first !== undefined), 'skeleton never announced live');
  if (!hold) {
    assert.ok(await until(() => conductor.lastGoodTick() >= first && pod.status().acks > 0));
    await pod.stop();
    assert.ok(await until(() => stopped !== undefined), 'skeleton never announced stopped');
    assert.ok(await until(() => conductor.lastGoodTick() >= stopped + 2), 'ticks stopped after clean shutdown');
    assert.equal(conductor.metrics().deadMembers, 0, 'a clean stop triggered the dead rule');
    return;
  }
  assert.ok(await until(() => held !== undefined), 'no tick reached the new pod');
  assert.equal(held, first);
  await wait(bus.setting('tick.ms') * 2);
  const waited = conductor.currentTick() === first && conductor.lastGoodTick() === first - 1;
  if (!waited) return type + '/' + id + ' was not waited for on tick ' + first + ' without its ack';
  blocking = false;
  bus.publish(ackSubject(type, id), bus.envelope({ id: 'release.' + first, tick: first, body: {} }));
  assert.ok(await until(() => conductor.lastGoodTick() > first));
  assert.equal(conductor.metrics().deadMembers, 0);
}

test('G.1 first tick after live waits for the new gated copy until its ack', async t => {
  assert.equal(await exercise(t), undefined);
});
test('G.2 stopped heartbeat removes a cleanly stopped copy from future ticks', async t => {
  await exercise(t, { hold: false });
});
test('G.3 check 11 uses actual membership, records the missing ack and transfers the leases', async t => {
  const r = await runScenario('gated-copy-kill', { settings: { 'streams.storage': 'memory', 'test.deadTicks': 6 } });
  assert.ok(r, 'NATS with JetStream required');
  assert.equal(r.error, null, r.error);
  assert.ok(r.report.checks[11].pass && r.pass, formatReport(r));
  const e = r.report.evidence;
  assert.equal(e.workerDeadTicks, 6);
  assert.equal(e.gatedDeaths.length, 1);
  const [death] = e.gatedDeaths;
  assert.equal(death.deadlineTicks, e.gatedDeadTicks);
  assert.ok(death.expected.includes(death.member));
  assert.equal(death.tick, e.stretchAt);
  assert.ok(e.partitionsTaken > 0);
  assert.ok(e.stretch <= S.get('service.missTicksHandOut') + S.get('test.timingToleranceTicks'));
  t.diagnostic(JSON.stringify({ death, workerDeadTicks: e.workerDeadTicks, stretch: e.stretch, normalWorst: e.normalWorst, partitionsTaken: e.partitionsTaken }));
});
test('G.4 ignoring service heartbeats breaks the G.1 wait assertion', async t => {
  const fault = await exercise(t, { ignore: true });
  assert.match(fault, /visibility\/v1 was not waited for on tick \d+ without its ack/);
  t.diagnostic(fault);
});
