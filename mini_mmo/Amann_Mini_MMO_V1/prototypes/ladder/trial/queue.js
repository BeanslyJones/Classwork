// [OURS - gap-fill] Process-local validator trial. Order is per player per copy.
'use strict';

const { performance } = require('node:perf_hooks');
const inputs = require('../../spine/inputs');

const unknownPlayer = Symbol('unknown player');

function playerKey(message) {
  const player = message.env?.body?.player;
  return typeof player === 'string' || typeof player === 'number' ? String(player) : unknownPlayer;
}

function timing() {
  return { count: 0, total: 0, max: null };
}

function observe(summary, duration) {
  summary.count++;
  summary.total += duration;
  summary.max = Math.max(summary.max ?? 0, duration);
}

function createQueue(width, id) {
  const activePlayers = new Set();
  const waiting = [];
  const blocked = [];
  const queueMs = timing();
  const processingMs = timing();
  // Keep room for one wave of queued work while another wave runs. At
  // capacity, each consumer can hold one more callback while it waits.
  const capacity = width + width;
  let accepting = true, maxQueued = 0, maxActive = 0, completed = 0, failed = 0;
  let drained;

  function pump() {
    while (waiting.length + activePlayers.size < capacity && blocked.length) {
      const job = blocked.shift();
      waiting.push(job);
      job.admit();
    }
    while (activePlayers.size < width) {
      const index = waiting.findIndex(job => !activePlayers.has(job.key));
      if (index < 0) break;
      const [job] = waiting.splice(index, 1);
      activePlayers.add(job.key);
      maxActive = Math.max(maxActive, activePlayers.size);
      void run(job);
    }
    maxQueued = Math.max(maxQueued, waiting.length);
    if (!activePlayers.size && !waiting.length && !blocked.length) drained?.();
  }

  async function run(job) {
    const started = performance.now();
    observe(queueMs, started - job.arrived);
    try {
      await job.handle(job.message);
      completed++;
      job.resolve?.();
    } catch (error) {
      failed++;
      if (job.reject) job.reject(error);
      else console.error('spine consumer error:', error);
    } finally {
      observe(processingMs, performance.now() - started);
      activePlayers.delete(job.key);
      pump();
    }
  }

  function receive(handle, message) {
    if (!accepting) return;
    const job = { handle, message, key: playerKey(message), arrived: performance.now() };
    if (width === 1) {
      // Keep the consumer's original await-handler behavior in the baseline.
      return new Promise((resolve, reject) => {
        Object.assign(job, { resolve, reject });
        waiting.push(job);
        pump();
      });
    }
    if (blocked.length || waiting.length + activePlayers.size >= capacity) {
      return new Promise(admit => blocked.push(Object.assign(job, { admit })));
    }
    waiting.push(job);
    pump();
  }

  return {
    receive,
    open() { accepting = true; },
    close() { accepting = false; },
    drain() {
      if (!activePlayers.size && !waiting.length && !blocked.length) return;
      return new Promise(resolve => { drained = resolve; });
    },
    stats() {
      return { id, queued: waiting.length, active: activePlayers.size, blocked: blocked.length,
        maxQueued, maxActive, completed, failed, queueMs: { ...queueMs }, processingMs: { ...processingMs } };
    },
  };
}

// Install before the ladder loads players.js, which captures createValidator.
// The trial can restore the export once the ladder has loaded.
function installQueue(width) {
  if (!Number.isSafeInteger(width) || width < 1) throw new Error('invalid validator queue width');
  const original = inputs.createValidator;
  const copies = [];
  function createValidator(options) {
    const source = options?.bus;
    if (!source) return original(options);
    const queue = createQueue(width, options.id);
    const bus = Object.create(source);
    bus.consumer = async (...args) => {
      const consumer = await source.consumer(...args);
      const wrapped = Object.create(consumer);
      wrapped.consume = (handle, ...args) => consumer.consume(message => queue.receive(handle, message), ...args);
      return wrapped;
    };
    const service = original({ ...options, bus });
    const { start, stop } = service;
    let stopping;
    service.start = () => {
      queue.open();
      stopping = undefined;
      return start();
    };
    service.stop = () => {
      if (!stopping) {
        queue.close();
        stopping = stop().finally(() => queue.drain());
      }
      return stopping;
    };
    copies.push(queue);
    return service;
  }
  inputs.createValidator = createValidator;
  const stats = () => ({ width, copies: copies.map(copy => copy.stats()) });
  stats.restore = () => {
    if (inputs.createValidator === createValidator) inputs.createValidator = original;
  };
  return stats;
}

module.exports = { installQueue, createQueue };
