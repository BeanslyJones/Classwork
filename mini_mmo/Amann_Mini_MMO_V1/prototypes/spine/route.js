// AMANN ASSAULT - build 76 (step 3C): which stream (and which partition) a subject lives in. [OURS - gap-fill]
// build 74's streams.js gives the subject for a key (subjectFor) and the stream definitions; with streams.partitions above 1 each
// purpose is several streams <name>_p<k>. A consumer or publisher needs the stream that holds a given key. This is that lookup, so
// inputs.js and changes.js do not repeat it. Nothing here touches NATS.
'use strict';
const { streamDefs, partitionOf } = require('./streams.js');

// settings = anything with get(name) (a registry, setting-defaults.js, or { get: bus.setting })
function streamsOf(purpose, settings) { return streamDefs(settings).filter(d => d.purpose === purpose); }
// The stream definition that holds `key` of `purpose` (key = slot id for oneOffs and changes; any key for rawInputs).
function streamFor(purpose, key, settings) {
  const defs = streamsOf(purpose, settings);
  const k = defs.length > 1 ? partitionOf(key === undefined ? 0 : key, defs.length) : 0;
  return defs.find(d => d.partition === k);
}
const parseList = text => String(text).split(',').map(s => s.trim()).filter(Boolean);
module.exports = { streamsOf, streamFor, parseList };
