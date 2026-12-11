// AMANN ASSAULT — the same bus API as bus.js, on a real NATS server.
//
//   const bus = await connectBus('nats://localhost:4222');
//   bus.publish(subject, msg[, replyTo]) / bus.subscribe(pattern, handler(msg, subject, replyTo))
//   bus.request(subject, msg[, timeoutMs]) -> Promise(reply)
//
// Subjects and wildcards ('*', '>') are NATS's own, so nothing else changes.
// One difference from the in-process bus: delivery is asynchronous (a message
// arrives a moment later, not during publish()). Every service already copes,
// because none of them assumes an answer arrives in the same call.
//
// Needs the `nats` npm package (run `npm install` in the repo folder) and a
// running nats-server. Without BUS set, the game uses the in-process bus and
// needs neither.
'use strict';
const {performance}=require('node:perf_hooks');
const C=require('./constants.js');

async function connectBus(url, opts) {
  // Namespace every *game* subject so the same NATS server can host other games.
  // NATS_PREFIX='' explicitly restores unprefixed legacy subjects.
  const prefix = opts && Object.prototype.hasOwnProperty.call(opts, 'prefix')
    ? opts.prefix : (process.env.NATS_PREFIX === undefined ? 'amann.assault' : process.env.NATS_PREFIX);
  if (prefix && !/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(prefix))
    throw new Error('Invalid NATS_PREFIX (use dot-separated alphanumeric subject tokens).');
  const qualify = s => prefix ? prefix + '.' + s : s;
  const unqualify = s => prefix && s.startsWith(prefix + '.') ? s.slice(prefix.length + 1) : s;

  let nats;
  try { nats = require('nats'); } catch (e) {
    throw new Error('BUS=' + url + ' needs the nats package: run "npm install" in the repo folder first.');
  }
  const nc = await nats.connect({ servers: url, name: 'amann-assault' + (prefix ? '-' + prefix : '') });
  const jc = nats.JSONCodec();
  const enc = m => jc.encode(m === undefined ? null : m);
  const totals={sentBytes:0,receivedBytes:0,sentMessages:0,receivedMessages:0,encodeMs:0,decodeMs:0,requestErrors:0};
  let previous={...totals},metricAt=performance.now(),rttMs=null,rttPending=false;
  function encode(msg){const start=performance.now(),data=enc(msg);totals.encodeMs+=performance.now()-start;totals.sentBytes+=data.length;totals.sentMessages++;return data;}
  function decode(m){const start=performance.now();totals.receivedBytes+=m.data.length;totals.receivedMessages++;try{return jc.decode(m.data);}finally{totals.decodeMs+=performance.now()-start;}}
  return {
    metrics(){
      const now=performance.now(),seconds=Math.max(.001,(now-metricAt)/1000),delta={};
      for(const k of Object.keys(totals))delta[k]=totals[k]-previous[k];
      previous={...totals};metricAt=now;
      if(!rttPending){rttPending=true;nc.rtt().then(v=>{rttMs=v;},()=>{rttMs=null;}).finally(()=>{rttPending=false;});}
      return {...delta,windowSec:seconds,sentKBs:delta.sentBytes/1024/seconds,receivedKBs:delta.receivedBytes/1024/seconds,sentHz:delta.sentMessages/seconds,receivedHz:delta.receivedMessages/seconds,rttMs,totals:{...totals}};
    },
    nats: true,
    nc: nc, // build 69: the settings registry opens JetStream key-value on this connection
    url: url,
    prefix: prefix,
    publish(subject, msg, replyTo) {
      // NATS request/reply inboxes are absolute (_INBOX.*), not application subjects.
      // Prefixing them breaks missed-weather-keyframe recovery via wx.kf.get.
      nc.publish(subject.startsWith('_INBOX.') ? subject : qualify(subject), encode(msg), replyTo ? { reply: replyTo } : undefined);
    },
    subscribe(pattern, handler) {
      const sub = nc.subscribe(qualify(pattern), {
        callback: (err, m) => {
          if (err) return;
          let data;
          try { data = decode(m); } catch (e) { return; } // ignore non-JSON
          try { handler(data, unqualify(m.subject), m.reply); } catch (e) { console.error('bus handler error on ' + m.subject + ':', e); }
        },
      });
      return () => sub.unsubscribe();
    },
    request(subject, msg, timeoutMs) {
      return nc.request(qualify(subject), encode(msg), { timeout: timeoutMs || C.RPC_TIMEOUT_MS }).then(m => decode(m),error=>{totals.requestErrors++;throw error;});
    },
    get subscriptions() { return -1; }, // not tracked on NATS
    close() { return nc.drain(); },
  };
}

module.exports = { connectBus };
