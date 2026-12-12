// Build 82 [OURS - gap-fill]. Test process only. Use a private JetStream broker.
'use strict';
const { setTimeout: wait } = require('node:timers/promises');
const { createWorld } = require('../harness/world');
const { settleProblem } = require('../harness/runner');
const { TICK_SUBJECT } = require('../spine/conductor');
const { SLICE_SUBJECT } = require('../harness/virtual-worker');
const S = require('../shared/setting-defaults');
const profile = require('./settings').loadSettings(process.env.AMANN_LADDER_SETTINGS);
const { createPlayers } = require('./players');
const { startMetrics } = require('./metrics');
const modes = ['static','scripted','bots'];
const steps = profile['test.playerSteps'];
const settings = { ...profile.settings, 'test.tickMs': S.get('tick.ms') };
const get = k => settings[k] ?? S.get(k);

async function run(players, mode) {
  const copies = profile['test.copies'];
  const config = { players, mode, shipsPerPlayer: profile['test.shipsPerPlayer'],
    inOneAreaShare: profile['test.pctInOneArea'] / profile.percentScale,
    gatewayCopies: copies, validatorCopies: copies, admissionCopies: copies };
  const problem = settleProblem(get);
  if (problem) throw Error(problem);
  const w = await createWorld({settings, expectMoves:1});
  if (!w) throw Error('JetStream required');
  let clients, meter, timer, move, occupied;
  const subscriptions = [];
  try {
    await w.start();
    clients = await createPlayers(w, config);
    await clients.join();
    meter = await startMetrics(w, players, profile['test.handoffOverrunPct'] / profile.percentScale);
    const firstTick = w.get('test.warmupTicks'), length = w.get('test.ticks');
    const stop = firstTick + length, end = stop + w.get('test.settleTicks');
    const moveAt = firstTick + Math.floor(length * profile['test.moveShare']);
    const done = new Promise((resolve,reject) => {
      subscriptions.push(w.buses.admin.subscribe(SLICE_SUBJECT + '.>', ({body}) => {
        if (move) return;
        for (const [slot,section] of Object.entries(body.slots)) {
          if (section.ships.length) occupied = {slot:Number(slot), target:w.ids.find(id => id !== body.worker)};
        }
      }));
      subscriptions.push(w.buses.admin.subscribe(TICK_SUBJECT, ({body:{tick}}) => {
        try {
          if (tick < stop) clients.tick(tick);
          if (tick === moveAt) {
            if (!occupied?.target) throw Error('No occupied slot to transfer');
            move = w.coordinator.moveSlot(occupied.slot,occupied.target);
            move.catch(reject);
          }
          if (tick >= end) resolve();
        } catch (e) { reject(e); }
      }));
      timer = setTimeout(() => reject(Error('Ladder timeout at ' + w.currentTick())),
        end * w.get('tick.ms') * w.get('test.timeoutFactor') + w.get('test.estimateOverheadMs'));
    });
    await Promise.all([w.startConductors(),done]);
    await w.stopConductors();
    await move;
    await wait(w.get('tick.ms') * w.get('tick.ack.deadTicks'));
    const stats = clients.stats();
    const measurements = await meter.finish({firstTick,lastTick:stop-1,copies:stats});
    const {checks,evidence} = w.auditor.finish();
    const incomplete = Object.values(checks).filter(c => !c.na && !c.pass).map(c => c.id);
    const accepted = stats.validators.reduce((n,v) => n + v.accepted, 0);
    const delivery = accepted === stats.ships + stats.inputsSent &&
      evidence.inputs + evidence.oneoffs === stats.inputsSent &&
      stats.clientsSeeingOwnShip === players && stats.clientsSending === (mode === 'static' ? 0 : players) &&
      stats.welcomed === players && stats.joined === stats.ships &&
      evidence.shipsMax === stats.ships && stats.frameShipsSeen > 0 && !stats.badClientMessages &&
      (mode === 'static' || (stats.inputsSent > 0 && evidence.inputs > 0 && evidence.appliedInputTicks > 0));
    const pass = delivery && measurements.check7.pass && incomplete.every(id =>
      id === '4' && mode !== 'scripted' && checks[id].violations === 0 && checks[id].evidenceProblem);
    const load = { shotsPerSecond: w.get('test.shotsPerSecond'), crossSlotShare: w.get('test.crossShardFireShare') };
    return {config,profile,settings,load,firstTick,lastTick:stop-1,occupied,delivery,pass,incomplete,checks,evidence,...measurements};
  } finally {
    clearTimeout(timer);
    for (const unsubscribe of subscriptions) unsubscribe();
    meter?.stop();
    try { await clients?.stop(); } finally { await w.close(); }
  }
}

async function main(args) {
  const approved = args.at(-1) === '--owner-approved';
  if (approved) args.pop();
  const plan = !args.length || args[0] === '--plan';
  const jobs = modes.flatMap(mode => steps.map(players => ({mode,players}))).filter(j =>
    plan || args[0] === '--all' || (args[0] === j.mode && args[1] === String(j.players)));
  if (!jobs.length || ((plan || args[0] === '--all') ? args.length > 1 : args.length !== ['mode','players'].length))
    throw Error('Expected --plan, --all or <static|scripted|bots> <player step>');
  const ms = jobs.length * ((get('test.warmupTicks') + get('test.ticks') + get('test.settleTicks')) *
    get('test.tickMs') + get('test.estimateOverheadMs'));
  console.error(jobs.length + ' runs, estimated minutes ' + (ms/get('test.msPerMinute')).toFixed(1));
  if (plan || (!approved && ms > get('test.msPerMinute') * get('test.ownerApprovalOverMin'))) {
    console.error('Owner command from mini MMO root: node prototypes/ladder/runner.js --all --owner-approved > ladder-results.jsonl');
    return plan ? 0 : 1;
  }
  let failed = false;
  for (const {mode,players} of jobs) {
    try {
      const report = await run(players,mode);
      console.log(JSON.stringify(report));
      console.error(mode,players,'pass',report.pass,'check7',report.check7.pass,'incomplete',report.incomplete);
      if (!report.pass) failed = true;
    } catch (e) {
      console.log(JSON.stringify({mode,players,pass:false,error:e.message}));
      console.error(e);
      failed = true;
    }
  }
  return Number(failed);
}
module.exports = {run,main};
if (require.main === module) main(process.argv.slice(process.argv.indexOf(__filename)+1))
  .then(code => {process.exitCode = code;}, e => {console.error(e); process.exitCode = 1;});
