'use strict';
// Build 66 (docs/MASSDRIFT_ALIGNMENT_DESIGN_2026-12-07.md, section 9.1): where the journal runs.
//   AMANN_JOURNAL   process | inline                              [process]
//       process: journal-worker.js is its own process (started and restarted by runtime-host.js like cargo-worker.js). It owns
//                journal.sqlite and serves every journal method the conductor calls over the bus (authenticated as the conductor role,
//                epoch-fenced). The coordinator calls it through an async client (journal-service.js) with the same method names.
//       inline:  the old in-process journal (checks, the load ladder, and a fallback).
// Read once from the environment, like settle-config.js and tick-config.js. circular/journal.js itself is not changed.
const MODE = (process.env.AMANN_JOURNAL || 'process').toLowerCase();
function validate(env = process.env) {
  const mode = (env.AMANN_JOURNAL || 'process').toLowerCase();
  if (!['process', 'inline'].includes(mode)) throw Error('AMANN_JOURNAL must be process or inline (got ' + env.AMANN_JOURNAL + ')');
  return mode;
}
module.exports = {MODE, PROCESS: MODE === 'process', INLINE: MODE === 'inline', validate};
