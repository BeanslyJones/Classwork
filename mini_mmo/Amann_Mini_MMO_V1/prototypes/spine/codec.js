// M4. Internal per-shard locations. Client frames have a separate format (M6).
'use strict';

const VERSION = 1;
const U8 = Uint8Array.BYTES_PER_ELEMENT;
const U32 = Uint32Array.BYTES_PER_ELEMENT;
const F32 = Float32Array.BYTES_PER_ELEMENT;
const HEADER = U8 + U32;
const RECORD = U32 + 2 * F32 + F32 + U8;
const VELOCITY = 2 * F32;
const HAS_VELOCITY = 1;
const UINT32_MAX = -1 >>> 0;

function checkNumber(number) {
  if (!Number.isInteger(number) || number < 0 || number > UINT32_MAX) throw RangeError('Expected uint32 ship number');
}
function checkId(id) {
  if (typeof id !== 'string' || !id.length) throw TypeError('Expected non-empty ship id');
}

// [OURS - gap-fill] One table per sender session. Publish drain() with state.
// Apply those rows before resolving loc. A new reader can start from entries().
// Keep the table with the session, never recycle a number inside that session.
function idTable() {
  const numbers = new Map(), ids = new Map();
  let next = 0, pending = [];
  function numberOf(id) {
    checkId(id);
    if (numbers.has(id)) return numbers.get(id);
    checkNumber(next);
    const number = next++;
    numbers.set(id, number);
    ids.set(number, id);
    pending.push({ number, id });
    return number;
  }
  function idOf(number) {
    checkNumber(number);
    if (!ids.has(number)) throw RangeError('Unknown ship number: ' + number);
    return ids.get(number);
  }
  function apply(rows) {
    // Validate the complete delta before updating the receiver. Replay is safe.
    const byId = new Map(), byNumber = new Map();
    for (const { number, id } of rows) {
      checkNumber(number);
      checkId(id);
      const knownNumber = numbers.get(id) ?? byId.get(id);
      const knownId = ids.get(number) ?? byNumber.get(number);
      if ((knownNumber !== undefined && knownNumber !== number) || (knownId !== undefined && knownId !== id))
        throw Error('Conflicting ship mapping');
      byId.set(id, number);
      byNumber.set(number, id);
    }
    for (const [number, id] of byNumber) {
      ids.set(number, id);
      numbers.set(id, number);
      next = Math.max(next, number + 1);
    }
  }
  function drain() { const rows = pending; pending = []; return rows; }
  function entries() { return Array.from(ids, ([number, id]) => ({ number, id })); }
  return { numberOf, idOf, apply, drain, entries };
}

function checkFloat(value) {
  if (typeof value !== 'number' || !Number.isFinite(Math.fround(value))) throw RangeError('Expected finite float32');
  return value;
}

// [OURS - gap-fill] Without a table id is the numeric wire id. With a table
// id is a string. Slot ownership travels separately, never in a position record.
function packLoc(items, table) {
  if (!Array.isArray(items)) throw TypeError('Expected an array of locations');
  let size = HEADER;
  for (const item of items) {
    if (table) checkId(item.id); else checkNumber(item.id);
    checkFloat(item.x);
    checkFloat(item.y);
    checkFloat(item.heading);
    size += RECORD;
    if (item.vx !== undefined || item.vy !== undefined) {
      checkFloat(item.vx);
      checkFloat(item.vy);
      size += VELOCITY;
    }
  }
  const buf = Buffer.alloc(size);
  let offset = buf.writeUInt8(VERSION);
  offset = buf.writeUInt32LE(items.length, offset);
  for (const item of items) {
    offset = buf.writeUInt32LE(table ? table.numberOf(item.id) : item.id, offset);
    offset = buf.writeFloatLE(item.x, offset);
    offset = buf.writeFloatLE(item.y, offset);
    offset = buf.writeFloatLE(item.heading, offset);
    const flags = item.vx === undefined ? 0 : HAS_VELOCITY;
    offset = buf.writeUInt8(flags, offset);
    if (flags & HAS_VELOCITY) {
      offset = buf.writeFloatLE(item.vx, offset);
      offset = buf.writeFloatLE(item.vy, offset);
    }
  }
  return buf;
}

function unpackLoc(bytes, table) {
  if (!(bytes instanceof Uint8Array)) throw TypeError('Expected location bytes');
  const buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (buf.length < HEADER) throw RangeError('Truncated location header');
  if (buf[0] !== VERSION) throw Error('Unsupported location version: ' + buf[0]);
  const count = buf.readUInt32LE(U8);
  const extra = buf.length - HEADER - count * RECORD;
  if (extra < 0 || extra > count * VELOCITY || extra % VELOCITY) throw RangeError('Invalid location length');
  let offset = HEADER;
  const items = [];
  function readFloat() {
    const value = buf.readFloatLE(offset);
    offset += F32;
    return checkFloat(value);
  }
  for (let i = 0; i < count; i++) {
    if (buf.length - offset < RECORD) throw RangeError('Truncated location record');
    const number = buf.readUInt32LE(offset);
    offset += U32;
    const item = { id: table ? table.idOf(number) : number, x: readFloat(), y: readFloat(), heading: readFloat() };
    const flags = buf.readUInt8(offset++);
    if (flags & ~HAS_VELOCITY) throw Error('Unknown location flags');
    if (flags & HAS_VELOCITY) {
      if (buf.length - offset < VELOCITY) throw RangeError('Truncated velocity');
      item.vx = readFloat();
      item.vy = readFloat();
    }
    items.push(item);
  }
  if (offset !== buf.length) throw RangeError('Trailing location bytes');
  return items;
}

module.exports = { packLoc, unpackLoc, idTable };
