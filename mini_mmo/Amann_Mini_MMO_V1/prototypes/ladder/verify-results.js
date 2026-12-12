// [OURS - gap-fill] Offline Build 82 gate for the default, unmodified ladder profile.
'use strict';
const fs = require('node:fs');
const {isDeepStrictEqual} = require('node:util');
const profile = require('./profile.json');
const S = require('../shared/setting-defaults');
function verify(rows) {
  const pending = new Set(['static','scripted','bots'].flatMap(mode =>
    profile['test.playerSteps'].map(n => mode + '/' + n)));
  const issues = [];
  for (const r of rows) {
    const {mode,players} = r.config || r;
    const key = mode + '/' + players;
    const issue = reason => issues.push(key + ' ' + reason);
    if (!pending.delete(key)) issue('duplicate or unexpected row');
    if (r.error) { issue(r.error); continue; }
    if (!isDeepStrictEqual(r.profile,profile) || r.settings?.['test.tickMs'] !== S.get('tick.ms') ||
        r.load?.shotsPerSecond !== S.get('test.shotsPerSecond') ||
        r.load?.crossSlotShare !== S.get('test.crossShardFireShare')) issue('different profile');
    if (r.pass !== true || r.delivery !== true) issue('runner or delivery failed');
    if (r.check7?.pass !== true || r.check7.threshold?.p99Ms !== S.get('tick.ms') ||
        r.check7.threshold?.maxHandoffMs !== S.get('tick.ms') *
          (1 + profile['test.handoffOverrunPct']/profile.percentScale)) issue('timing failed or threshold changed');
    const m = r.claims;
    if (!(m?.total > 0 && m.crossSlot > 0 && m.crossSlot <= m.total &&
        m.crossSlot === m.crossShard && m.unknownShard === 0)) issue('cross-shard evidence missing or inconsistent');
    if (!r.checks?.['8']?.pass || !(r.evidence?.claimsAcross > 0)) issue('no verified claims across transfer window');
    if (mode === 'scripted' && !r.checks?.['4']?.pass) issue('scripted input audit failed');
  }
  return issues.concat([...pending].map(key => key + ' missing'));
}
module.exports = {verify};
if (require.main === module) {
  const data = fs.readFileSync(process.argv.at(-1),'utf8').replace(/^\uFEFF/,'');
  const rows = data.split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
  const issues = verify(rows);
  console.log(rows.length + ' rows, ' + issues.length + ' issues');
  for (const issue of issues) console.log(issue);
  if (issues.length) process.exitCode = 1;
}
