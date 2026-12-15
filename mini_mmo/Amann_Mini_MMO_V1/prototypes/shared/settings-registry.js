// AMANN ASSAULT - build 69: the settings registry.  [OURS - gap-fill] (not in MassDrift; owner decisions 2026-12-11:
// the registry lives in JetStream key-value, writes are admin-only, everything stays tunable, nothing is locked).
// Node only. The browser keeps shared/setting-defaults.js and never talks to NATS.
//
//   const { createRegistry } = require('./settings-registry.js');
//   const reg = createRegistry({ bus });             // bus from shared/bus-nats.js (uses bus.nc), or { nc } directly
//   const reg = createRegistry({});                  // in-memory backend: no BUS env var, tests, the in-process game
//   await reg.load();                                // reads every key into a local cache and keeps it live (KV watch)
//   reg.get('seats.max')                             // SYNC plain Map lookup: the live value, else the default; throws on an unknown name
//   await reg.set('drop.timerSeconds', 30, { admin: true, by: 'owner' })   // rejects unless admin === true
//   await reg.reset('drop.timerSeconds', { admin: true })                   // back to the default
//   reg.version(name)  reg.scope(name)  reg.onChange(name, (value, old, name) => {}) -> unsubscribe  reg.list()
//   await reg.close()   // stop the watch;  await reg.destroy() also deletes the KV bucket (tests)
//
// Options: bus | nc, bucket (default 'amann_settings'), prefix (key prefix; default the bus namespace, so two games on one
//   server do not share keys), history (versions kept per key, default 5), admin (optional function (options) => boolean that
//   replaces the default check "options.admin === true").
// A stored record is { value, version, at, by } (a reset stores { reset: true, version, at, by } and the default applies).
// Scope comes from setting-defaults.js: 'live' applies at once in this process; 'restart' and 'newWorld' are stored now and
// read when the process (or world) starts. set() tells the caller which one it was in `applies`.
// Hot path: get() never awaits and never parses JSON; the watch parses once per change, off the hot path.
// Other processes (workers, gateways) see a change only if they run their own registry on the same bucket and call load().
'use strict';
const S = require('./setting-defaults.js');
const defaults = S.defaults;

function fail(code, message) { const e = new Error(message); e.code = code; return e; }

function createRegistry(opts) {
  opts = opts || {};
  const bucket = opts.bucket || 'amann_settings';
  if (!/^[A-Za-z0-9_-]+$/.test(bucket)) throw fail('BAD_BUCKET', 'Bad bucket name: ' + bucket);
  const nc = opts.nc || (opts.bus && opts.bus.nc) || null;
  const rawPrefix = opts.prefix !== undefined ? opts.prefix : (opts.bus && opts.bus.prefix) || '';
  if (rawPrefix && !/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(rawPrefix)) throw fail('BAD_PREFIX', 'Bad prefix: ' + rawPrefix);
  const keyPrefix = rawPrefix ? rawPrefix + '.' : '';
  const history = Number.isInteger(opts.history) && opts.history >= 1 ? opts.history : 5;
  const isAdmin = typeof opts.admin === 'function' ? opts.admin : o => !!o && o.admin === true;

  const vals = new Map();   // name -> current value (defaults pre-filled): the only thing get() touches
  const recs = new Map();   // name -> last stored record (for version/at/by)
  const listeners = new Map();
  for (const name of Object.keys(defaults)) vals.set(name, defaults[name].value);

  function known(name) { if (!vals.has(name)) throw fail('UNKNOWN_SETTING', 'Unknown setting: ' + name); }
  function get(name) {
    const v = vals.get(name);
    if (v === undefined) throw fail('UNKNOWN_SETTING', 'Unknown setting: ' + name);
    return v;
  }
  function version(name) { known(name); const r = recs.get(name); return r ? r.version : 0; }
  function scope(name) { known(name); return defaults[name].scope || 'restart'; }
  function onChange(name, fn) {
    known(name);
    if (typeof fn !== 'function') throw fail('BAD_ARGUMENT', 'onChange needs a function');
    let set = listeners.get(name); if (!set) listeners.set(name, set = new Set());
    set.add(fn);
    return () => set.delete(fn);
  }

  // Put a record into the cache. Stale or repeated versions are ignored (a watch echoes our own writes).
  function apply(name, rec) {
    if (!vals.has(name) || !rec || !Number.isInteger(rec.version)) return;
    const cur = recs.get(name);
    if (cur && rec.version <= cur.version) return;
    // A record that arrives over the watch is checked like a set(): anyone who can write the bucket must not get a bad value in.
    if (!rec.reset) { try { check(name, rec.value); } catch (e) { console.error('settings: ignored invalid stored value for ' + name + ': ' + e.message); return; } }
    const old = vals.get(name);
    const next = rec.reset ? defaults[name].value : rec.value;
    recs.set(name, rec);
    vals.set(name, next);
    const set = listeners.get(name);
    if (set && next !== old) for (const fn of [...set]) { try { fn(next, old, name); } catch (e) { console.error('settings onChange error for ' + name + ':', e); } }
  }

  function clear(name) { // the stored key vanished: default applies, version number is kept so later sets still count up
    if (!vals.has(name)) return;
    const old = vals.get(name), next = defaults[name].value;
    vals.set(name, next);
    const set = listeners.get(name);
    if (set && next !== old) for (const fn of [...set]) { try { fn(next, old, name); } catch (e) { console.error('settings onChange error for ' + name + ':', e); } }
  }

  function check(name, value) {
    known(name);
    const d = defaults[name];
    const t = typeof d.value;
    if (typeof value !== t) throw fail('INVALID_VALUE', name + ' must be a ' + t);
    if (t === 'string' && Array.isArray(d.choices) && !d.choices.includes(value)) throw fail('INVALID_VALUE', name + ' must be one of: ' + d.choices.join(', '));
    if (t === 'number') {
      if (!Number.isFinite(value)) throw fail('INVALID_VALUE', name + ' must be a finite number');
      if (typeof d.min === 'number' && value < d.min) throw fail('INVALID_VALUE', name + ' must be at least ' + d.min);
      if (typeof d.max === 'number' && value > d.max) throw fail('INVALID_VALUE', name + ' must be at most ' + d.max);
    }
  }
  function needAdmin(o) { if (!isAdmin(o)) throw fail('NOT_ADMIN', 'Changing a setting needs admin'); }

  // ---- backends: { load() -> [[name, rec]], read(name) -> rec|null, write(name, rec), watch(cb), close(), destroy() }
  function memoryStore() {
    const m = new Map(), subs = new Set();
    return {
      async load() { return [...m]; },
      async read(name) { return m.get(name) || null; },
      async write(name, rec) { m.set(name, rec); for (const cb of [...subs]) cb(name, rec); },
      async watch(cb) { subs.add(cb); return () => subs.delete(cb); },
      async close() { subs.clear(); },
      async destroy() { m.clear(); subs.clear(); },
    };
  }

  function natsStore() {
    let kv = null, stopWatch = null;
    const enc = r => JSON.stringify(r);
    const nameOf = key => key.startsWith(keyPrefix) ? key.slice(keyPrefix.length) : null;
    const parse = e => { try { return e.json(); } catch (_) { return null; } };
    async function open() {
      if (kv) return kv;
      let js;
      try { js = nc.jetstream(); } catch (e) { throw fail('NO_JETSTREAM', 'JetStream is not available on this connection: ' + e.message); }
      kv = await js.views.kv(bucket, { history });
      return kv;
    }
    return {
      async load() { // the watch delivers last values first; load() waits for that initial batch
        const k = await open();
        const out = [];
        for await (const key of await k.keys(keyPrefix + '>')) {
          const name = nameOf(key); if (!name) continue;
          const e = await k.get(key); if (!e || e.operation !== 'PUT') continue;
          const rec = parse(e); if (rec) out.push([name, rec]);
        }
        return out;
      },
      async read(name) {
        const k = await open(); const e = await k.get(keyPrefix + name);
        return e && e.operation === 'PUT' ? parse(e) : null;
      },
      async write(name, rec) { const k = await open(); await k.put(keyPrefix + name, enc(rec)); },
      async watch(cb) {
        const k = await open();
        const w = await k.watch({ key: keyPrefix + '>', include: 'updates' });
        stopWatch = () => w.stop();
        (async () => {
          for await (const e of w) {
            const name = nameOf(e.key); if (!name) continue;
            if (e.operation === 'PUT') { const rec = parse(e); if (rec) cb(name, rec); }
            else cb(name, null); // the key was deleted or purged by hand: back to the default
          }
        })().catch(() => {});
        return () => { if (stopWatch) stopWatch(); };
      },
      async close() { if (stopWatch) { try { stopWatch(); } catch (_) {} stopWatch = null; } },
      async destroy() { await this.close(); const k = await open(); await k.destroy(); kv = null; },
    };
  }

  const store = nc ? natsStore() : memoryStore();
  let unwatch = null, loaded = false;

  async function load() {
    if (loaded) return api;
    // Start the watch first (updates only) so nothing between the read and the watch is lost; apply() drops stale versions.
    unwatch = await store.watch((name, rec) => { if (rec) apply(name, rec); else clear(name); });
    for (const [name, rec] of await store.load()) apply(name, rec);
    loaded = true;
    return api;
  }

  async function writeRecord(name, o, body) {
    const stored = await store.read(name);
    const cur = recs.get(name);
    const v = Math.max(stored ? stored.version : 0, cur ? cur.version : 0) + 1; // the newest version seen anywhere, plus one
    const rec = Object.assign({ version: v, at: Date.now(), by: (o && o.by) || 'admin' }, body);
    await store.write(name, rec);
    apply(name, rec);
    return rec;
  }

  async function set(name, value, o) {
    needAdmin(o);
    check(name, value);
    const rec = await writeRecord(name, o, { value });
    return { name, value: rec.value, version: rec.version, scope: scope(name), applies: scope(name) };
  }
  async function reset(name, o) {
    needAdmin(o);
    known(name);
    const rec = await writeRecord(name, o, { reset: true });
    return { name, value: defaults[name].value, version: rec.version, scope: scope(name), applies: scope(name) };
  }
  function list() {
    return Object.keys(defaults).map(name => ({ name, value: vals.get(name), default: defaults[name].value, scope: scope(name), version: version(name), note: defaults[name].note }));
  }
  async function close() { if (unwatch) { unwatch(); unwatch = null; } await store.close(); loaded = false; }
  async function destroy() { if (unwatch) { unwatch(); unwatch = null; } await store.destroy(); loaded = false; }

  const api = { get, set, reset, version, scope, onChange, list, load, close, destroy, backend: nc ? 'jetstream' : 'memory', bucket };
  return api;
}

module.exports = { createRegistry };
