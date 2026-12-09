// Support file for m66check.cjs: preloaded (node -r) into the REAL circular/journal-worker.js child process. It replaces shared/bus-nats
// with a bus carried over the parent's IPC channel (no NATS server needed), so the journal runs as its own process with its own SQLite file.
const Module = require('module'), orig = Module._load;
const matches = (pattern, subject) => {
  const p = pattern.split('.'), s = subject.split('.');
  for (let i = 0; i < p.length; i++) { if (p[i] === '>') return s.length > i; if (i >= s.length) return false; if (p[i] !== '*' && p[i] !== s[i]) return false; }
  return p.length === s.length;
};
const subs = [];
const bus = {
  publish(subject, msg, replyTo) { process.send({subject, msg, replyTo}); },
  subscribe(pattern, handler) { const s = {pattern, handler}; subs.push(s); return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); }; },
  async close() {},
};
process.on('message', m => { for (const s of subs.slice()) if (matches(s.pattern, m.subject)) s.handler(m.msg, m.subject, m.replyTo); });
Module._load = function (request) { if (/bus-nats(\.js)?$/.test(request)) return {connectBus: async () => bus}; return orig.apply(this, arguments); };
