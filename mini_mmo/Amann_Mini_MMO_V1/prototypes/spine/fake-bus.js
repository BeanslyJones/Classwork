// AMANN ASSAULT - build 79: a FAKE spine bus for TESTS ONLY. It has the five things the skeleton and the health watcher use (setting, envelope,
// publish, subscribe, and a record of what was sent) and delivers every publish to the matching subscribers at once, in order, with no server.
// Wildcards as NATS: `*` is one token, `>` is the rest. Settings come from setting-defaults.js with optional overrides (unknown names throw).
//   const bus = createFakeBus({ 'tick.ms': 10 });  bus.sent  [{ subject, env }]  bus.subscriptions()  bus.set(name, value)
'use strict';
const S = require('../shared/setting-defaults.js');
const { envelope, validateEnvelope } = require('./bus.js');

const matches = (pattern, subject) => {
  const p = pattern.split('.'), s = subject.split('.');
  for (let i = 0; i < p.length; i++) { if (p[i] === '>') return s.length > i; if (i >= s.length) return false; if (p[i] !== '*' && p[i] !== s[i]) return false; }
  return p.length === s.length;
};
function createFakeBus(over) {
  const values = Object.assign({}, over || {});
  for (const name of Object.keys(values)) S.get(name);          // a typo in an override fails loudly
  const subs = new Set(), sent = [];
  return {
    sent,
    setting: name => { const d = S.get(name); return Object.prototype.hasOwnProperty.call(values, name) ? values[name] : d; },
    set: (name, value) => { S.get(name); values[name] = value; },
    envelope: f => envelope(Object.assign({ source: 'fake#1' }, f)),
    publish(subject, env) {
      validateEnvelope(env); sent.push({ subject, env });
      for (const s of Array.from(subs)) if (matches(s.pattern, subject)) s.handler(env, subject, {});
    },
    subscribe(pattern, handler) { const s = { pattern, handler }; subs.add(s); return () => subs.delete(s); },
    subscriptions: () => Array.from(subs, s => s.pattern),
    on: pattern => sent.filter(x => matches(pattern, x.subject)),
  };
}
module.exports = { createFakeBus, matches };
