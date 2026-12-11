'use strict';
const C = require('../../shared/constants.js');
// Isolated v1 harness. No game launch path imports this module.
const {createHash, timingSafeEqual} = require('node:crypto');

class ProtocolError extends Error {
  constructor(code) { super(code); this.name = 'ProtocolError'; this.code = code; }
}
function assert(condition, code = 'INVALID_SCHEMA') {
  if (!condition) throw new ProtocolError(code);
}
function id(value) {
  assert(typeof value === 'string' && /^[a-zA-Z0-9_.:-]{1,128}$/.test(value));
  return value;
}
function integer(value, min = 0, max = 1e9) {
  assert(Number.isSafeInteger(value) && value >= min && value <= max);
  return value;
}
function exact(value, required, optional = []) {
  assert(value !== null && typeof value === 'object' && !Array.isArray(value));
  const allowed = new Set([...required, ...optional]);
  assert(required.every(key => Object.hasOwn(value, key)) && Object.keys(value).every(key => allowed.has(key)));
  return value;
}
// Large strings (base64 checkpoints) are encoded several times per tick. Strings are immutable, so remembering the
// last few quoted forms is a pure memo: the output is byte-identical to JSON.stringify.
const bigStrings = [];
function quoteBig(v) {
  for (let i = bigStrings.length - 1; i >= 0; i--) if (bigStrings[i][0] === v) return bigStrings[i][1];
  const quoted = JSON.stringify(v);
  bigStrings.push([v,quoted]); if (bigStrings.length > 8) bigStrings.shift();
  return quoted;
}
function canonical(value) {
  const seen = new Set();
  function encode(v) {
    if (typeof v === 'string') return v.length > 4096 ? quoteBig(v) : JSON.stringify(v);
    if (v === null || typeof v === 'boolean') return JSON.stringify(v);
    if (typeof v === 'number') { assert(Number.isFinite(v)); return JSON.stringify(v); }
    assert(v && typeof v === 'object' && !seen.has(v));
    assert(Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
    seen.add(v);
    let result;
    if (Array.isArray(v)) {
      assert(Object.keys(v).length === v.length);
      result = '[' + v.map(encode).join(',') + ']';
    } else result = '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + encode(v[k])).join(',') + '}';
    seen.delete(v);
    return result;
  }
  return encode(value);
}
const hashBytes = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => hashBytes(canonical(value));
function hid(prefix, parts) {
  assert(['cmd','tx','pre','dec','fx','extract','grant','lot','boot','page','ack','svc'].includes(prefix));
  assert(Array.isArray(parts));
  return prefix + ':' + hash(parts);
}
function digest(value) { assert(typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)); return value; }
function ok(status, result, revision = 0, operationId = null) {
  return {v:1, ok:true, status, operationId, revision, result, error:null};
}
function fail(code, result = null, operationId = null) {
  return {v:1, ok:false, status:'REJECTED', operationId, revision:null, result, error:code};
}
const effectKeys = {
  listPart:['actorId','holdId','serial'],unlistPart:['actorId','holdId','serial'],buyPart:['actorId','holdId','serial'],installPart:['actorId','holdId','serial'],placePart:['actorId','holdId','serial','x','y','rotation'],listPartPriced:['actorId','holdId','serial','price'],uninstallPart:['actorId','holdId','serial'],
  dock: ['holdId','holdRevision','grantId'],
  deploy: ['holdId','holdRevision','grantId'],
  redeploy: ['holdId','holdRevision','grantId','targetStatus'],
  mine: ['crystalId','holdId','grantId','requested','crystalRevision','holdRevision'],
  loss: ['holdId','holdRevision','crystalId','locationId','materialValue','lossId'],
  extract: ['extractionId','carrierActorId','grantId','manifest'],
  unload: ['actorId','holdId','stationId','lotId','requested','holdRevision','stationRevision'],
  sell: ['actorId','assetId','lotId','walletId','requested','assetRevision','walletRevision'],
  // Orbital garage: debit credits and mark the service as owed (service), then clear the marker once the owning worker has applied it (serviceAck).
  service: ['actorId','holdId','holdRevision','walletId','walletRevision','serviceId','serviceKind','price'],
  serviceAck: ['holdId','holdRevision','serviceId']
};
const priority = {redeploy:-1, loss:0, deploy:1, dock:1, extract:2, mine:3, unload:4,sell:5,listPart:6,unlistPart:6,buyPart:7,installPart:8,placePart:8,listPartPriced:6,uninstallPart:8,serviceAck:1,service:9};
function compareTuple(a, b) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    return a[i] < b[i] ? -1 : 1;
  }
  return 0;
}
function validateTxn(t) {
  exact(t, ['v','economyId','planetId','partitionId','roundId','tick','attemptSeq','economicSeq','originEpoch','txId','effects']);
  assert(t.v === 1);
  for (const k of ['economyId','planetId','partitionId','roundId','txId']) id(t[k]);
  integer(t.tick); for (const k of ['attemptSeq','economicSeq','originEpoch']) integer(t[k], 1);
  assert(t.txId === hid('tx', [t.economyId,t.planetId,t.roundId,t.tick,t.attemptSeq,t.economicSeq]));
  assert(Array.isArray(t.effects) && t.effects.length <= 128);
  const ids = new Set(); let previous;
  for (const e of t.effects) {
    assert(e && Object.hasOwn(effectKeys, e.kind));
    exact(e, ['effectId','kind','workerId','order', ...effectKeys[e.kind]]);
    id(e.effectId); id(e.workerId);
    exact(e.order, ['commandSeq','shipUid','ordinal']);
    integer(e.order.commandSeq); integer(e.order.ordinal); id(e.order.shipUid);
    assert(e.effectId === hid('fx',[t.roundId,t.tick,t.attemptSeq,e.workerId,e.order.ordinal]));
    assert(!ids.has(e.effectId)); ids.add(e.effectId);
    for (const key of effectKeys[e.kind]) {
      if (key.endsWith('Id')) id(e[key]);
      else if (key.endsWith('Revision') || key === 'materialValue' || key === 'price') integer(e[key]);
      else if (key === 'serial' || key === 'requested') integer(e[key], 1);
      else if (key === 'x' || key === 'y') integer(e[key]);
      else if (key === 'rotation') assert([0,90,180,270].includes(e[key]),'INVALID_STATE');
    }
    if(e.kind==='redeploy')assert(['SURFACE','ABOARD'].includes(e.targetStatus),'INVALID_STATE');
    if(e.kind==='service')assert(['recharge','repair','both'].includes(e.serviceKind),'INVALID_STATE');
    if (e.kind === 'extract') {
      assert(Array.isArray(e.manifest) && e.manifest.length > 0 && e.manifest.length <= 16);
      const holds = new Set();
      for (const m of e.manifest) {
        exact(m,['holdId','revision']); id(m.holdId); integer(m.revision);
        assert(!holds.has(m.holdId)); holds.add(m.holdId);
      }
    }
    const tuple = [priority[e.kind], e.order.commandSeq, e.order.shipUid, e.order.ordinal];
    assert(!previous || compareTuple(previous,tuple) <= 0);
    previous = tuple;
  }
  return t;
}
function validateDecision(d) {
  exact(d,['v','txId','economicSeq','semanticHash','decision','preparedHash']);
  assert(d.v === 1 && ['COMMIT','ABORT'].includes(d.decision)); id(d.txId); integer(d.economicSeq,1);
  if (d.semanticHash !== null) digest(d.semanticHash);
  if (d.preparedHash !== null) digest(d.preparedHash);
  if (d.decision === 'COMMIT') { digest(d.semanticHash); digest(d.preparedHash); }
  return d;
}
function validateTrust(trust) {
  assert(trust && typeof trust === 'object');
  const tokens = new Set();
  for (const [sender, entry] of Object.entries(trust)) {
    id(sender); exact(entry,['role','token']);
    assert(['gateway','conductor','supervisor','cargo','consumer'].includes(entry.role));
    assert(typeof entry.token === 'string' && Buffer.byteLength(entry.token) >= C.TOKEN_MIN_BYTES && !tokens.has(entry.token));
    tokens.add(entry.token);
  }
  return trust;
}
function authenticate(wire, trust, roles) {
  exact(wire,['auth','payload']); exact(wire.auth,['senderId','token','authorityEpoch']);
  const {senderId, token, authorityEpoch} = wire.auth;
  id(senderId); integer(authorityEpoch);
  const entry = Object.hasOwn(trust,senderId) ? trust[senderId] : null;
  assert(entry && typeof token === 'string','UNAUTHORIZED');
  const a = Buffer.from(token), b = Buffer.from(entry.token);
  assert(a.length === b.length && timingSafeEqual(a,b) && roles.includes(entry.role),'UNAUTHORIZED');
  return {senderId, role:entry.role, authorityEpoch};
}
function serve(bus, subject, trust, handler, roles) {
  validateTrust(trust); assert(Array.isArray(roles) && roles.length > 0);
  return bus.subscribe(subject, (wire, _subject, reply) => {
    if (!reply) return;
    let result;
    try { const ctx = authenticate(wire,trust,roles); result = handler(wire.payload, ctx); }
    catch (error) { result = fail(error instanceof ProtocolError ? error.code : 'UNAVAILABLE'); }
    if (result && typeof result.then === 'function') {
      result.then(r=>bus.publish(reply,r),()=>bus.publish(reply,fail('UNAVAILABLE')));
    } else bus.publish(reply,result);
  });
}
function send(bus, subject, auth, payload, timeoutMs = C.RPC_TIMEOUT_MS) {
  return bus.request(subject, {auth,payload}, timeoutMs);
}
function fragmentTxn(txn, chunkBytes = 32768) {
  validateTxn(txn); integer(chunkBytes,1,32768);
  const bytes = Buffer.from(canonical(txn));
  const count = Math.ceil(bytes.length / chunkBytes);
  assert(count <= 256 && bytes.length <= 8*1024*1024);
  return Array.from({length:count}, (_,index) => {
    const chunk = bytes.subarray(index*chunkBytes,(index+1)*chunkBytes);
    return {v:1,txId:txn.txId,semanticHash:hashBytes(bytes),index,count,totalBytes:bytes.length,chunkHash:hashBytes(chunk),data:chunk.toString('base64')};
  });
}
function createAssembler({prepare, authorize, clock = Date.now}) {
  let buffer = null;
  function accept(f,ctx) {
    try {
      authorize(ctx);
      exact(f,['v','txId','semanticHash','index','count','totalBytes','chunkHash','data']);
      assert(f.v === 1); id(f.txId); digest(f.semanticHash); digest(f.chunkHash);
      integer(f.count,1,256); integer(f.index,0,f.count-1); integer(f.totalBytes,1,8*1024*1024);
      assert(typeof f.data === 'string' && f.data.length <= 43692);
      const bytes = Buffer.from(f.data,'base64');
      assert(bytes.length > 0 && bytes.length <= 32768 && bytes.toString('base64') === f.data);
      assert(hashBytes(bytes) === f.chunkHash);
      const now = clock();
      if (buffer && now-buffer.at >= 30000) buffer = null;
      if (buffer) {
        assert(buffer.txId === f.txId,'BUSY');
        assert(buffer.hash === f.semanticHash && buffer.count === f.count && buffer.total === f.totalBytes,'ID_REUSE');
      } else buffer = {txId:f.txId,hash:f.semanticHash,count:f.count,total:f.totalBytes,parts:new Map(),size:0,at:now};
      if (buffer.parts.has(f.index)) assert(buffer.parts.get(f.index).equals(bytes),'ID_REUSE');
      else {
        assert(buffer.size+bytes.length <= buffer.total);
        buffer.parts.set(f.index,bytes); buffer.size += bytes.length;
      }
      buffer.at = now;
      if (buffer.parts.size !== buffer.count) return ok('PENDING',{txId:f.txId,receivedIndexes:[...buffer.parts.keys()].sort((a,b)=>a-b),complete:false});
      const assembled = Buffer.concat(Array.from({length:buffer.count},(_,i)=>buffer.parts.get(i)));
      assert(assembled.length === buffer.total && hashBytes(assembled) === buffer.hash);
      let txn;
      try { txn = JSON.parse(assembled.toString('utf8')); } catch { throw new ProtocolError('INVALID_SCHEMA'); }
      validateTxn(txn);
      assert(txn.txId === f.txId && canonical(txn) === assembled.toString('utf8'));
      buffer = null;
      return prepare(txn,ctx);
    } catch (error) {
      if (error instanceof ProtocolError) return fail(error.code);
      throw error;
    }
  }
  return {accept,clear(){buffer=null;}};
}
module.exports = {ProtocolError,assert,id,integer,exact,canonical,hashBytes,hash,hid,digest,ok,fail,
  validateTxn,validateDecision,validateTrust,authenticate,serve,send,fragmentTxn,createAssembler};
