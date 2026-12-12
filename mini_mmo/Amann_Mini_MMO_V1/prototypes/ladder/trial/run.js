// [OURS - gap-fill] One otherwise unchanged ladder case per disposable process.
'use strict';
const [mode,population,width] = process.argv.slice(process.argv.indexOf(__filename)+1);
const profile = require('../profile.json');
if (!['static','scripted','bots'].includes(mode) || !profile['test.playerSteps'].includes(Number(population)))
  throw Error('Expected a ladder mode and player count');
const history = require('./history').installHistory();
const reads = Number(process.env.TRIAL_READS || 1);
if (reads !== 1) require('./reads').installReads(reads);
const queue = width ? require('./queue').installQueue(Number(width)) : null;
require('../runner').run(Number(population),mode).then(row=>{
  const trialPass = row.pass && !history.errors.length && history.pickups.length === 1 &&
    row.claims.crossSlot > 0 && row.claims.crossShard === row.claims.crossSlot && !row.claims.unknownShard;
  console.log(JSON.stringify({...row,history,reads,queue:queue?.(),width:Number(width || 1),trialPass}));
  if (!trialPass) process.exitCode=1;
}).catch(e=>{console.error(e);process.exitCode=1;});
