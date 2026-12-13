'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { packLoc, unpackLoc, idTable } = require('./codec.js');

const ship = { id: 0x12345678, x: 1, y: -2, heading: 0.5 };
const moving = { ...ship, vx: 0, vy: -1 };

test('M4 empty message has a version and zero count', () => {
  const bytes = packLoc([]);
  assert.ok(Buffer.isBuffer(bytes));
  assert.equal(bytes.toString('hex'), '0100000000');
  assert.deepEqual(unpackLoc(bytes), []);
});

test('M4 one little-endian ship uses 17 bytes or 25 with velocity after the 5-byte header', () => {
  const prefix = '0101000000785634120000803f000000c00000003f';
  for (const [item, size, tail] of [[ship, 17, '00'], [moving, 25, '0100000000000080bf']]) {
    const bytes = packLoc([item]);
    assert.equal(bytes.length, 5 + size);
    assert.equal(bytes.toString('hex'), prefix + tail);
    const view = new Uint8Array(size + 7);
    view.set(bytes, 1);
    assert.deepEqual(unpackLoc(view.subarray(1, -1)), [item]);
  }
});

test('M4 round trip 10,000 ships, mixed flags, float32 precision, separate sender and reader', () => {
  const sender = idTable(), reader = idTable();
  const items = Array.from({ length: 10000 }, (_, i) => {
    const item = { id: 's.' + i, x: i / 7, y: -i / 11, heading: i * Math.PI };
    if (i % 2) { item.vx = -i / 13; item.vy = i / 17; }
    return item;
  });
  const bytes = packLoc(items, sender);
  assert.equal(bytes.length, 5 + 5000 * (17 + 25));
  reader.apply(sender.drain());
  const expected = items.map(item => {
    const rounded = { ...item };
    for (const key of ['x', 'y', 'heading', 'vx', 'vy'])
      if (item[key] !== undefined) rounded[key] = Math.fround(item[key]);
    return rounded;
  });
  assert.deepEqual(unpackLoc(bytes, reader), expected);
});

test('M4 mappings are per sender, incremental, replayable and repairable from a snapshot', () => {
  const a = idTable(), b = idTable(), reader = idTable();
  assert.equal(a.numberOf('alpha'), b.numberOf('bravo'));
  assert.equal(a.numberOf('alpha'), 0);
  const first = a.drain();
  assert.deepEqual(first, [{ number: 0, id: 'alpha' }]);
  const bytes = packLoc([{ ...ship, id: 'alpha' }, { ...ship, id: 'beta' }], a);
  const next = a.drain();
  assert.deepEqual(next, [{ number: 1, id: 'beta' }]);
  assert.deepEqual(a.drain(), []);
  reader.apply(next);
  assert.throws(() => unpackLoc(bytes, reader), /Unknown ship number/);
  reader.apply(a.entries());
  reader.apply(first);
  assert.deepEqual(unpackLoc(bytes, reader).map(item => item.id), ['alpha', 'beta']);
  assert.deepEqual(reader.drain(), []);
  assert.throws(() => reader.apply([{ number: 2, id: 'gamma' }, { number: 0, id: 'gamma' }]), /Conflicting/);
  assert.throws(() => reader.idOf(2), /Unknown ship number/);
  assert.throws(() => reader.apply([{ number: 3, id: 'alpha' }]), /Conflicting/);
  assert.throws(() => reader.apply([{ number: 0, id: 'other' }]), /Conflicting/);
});

test('M4 rejects bad versions, counts, lengths, flags and nonfinite values', () => {
  const bytes = packLoc([ship]);
  bytes[0]++;
  assert.throws(() => unpackLoc(bytes), /Unsupported location version/);
  bytes[0]--;
  assert.throws(() => unpackLoc(bytes.subarray(0, 4)), /header/);
  assert.throws(() => unpackLoc(bytes.subarray(0, -1)), /length/);
  assert.throws(() => unpackLoc(Buffer.concat([bytes, Buffer.alloc(8)])), /Trailing/);
  bytes[21] = 2;
  assert.throws(() => unpackLoc(bytes), /flags/);
  bytes[21] = 1;
  assert.throws(() => unpackLoc(bytes), /Truncated velocity/);
  bytes.writeFloatLE(NaN, 9);
  assert.throws(() => unpackLoc(bytes), /finite float32/);
  bytes.writeUInt32LE(0xffffffff, 1);
  assert.throws(() => unpackLoc(bytes), /length/);
});

test('M4 invalid inputs cannot silently change ship numbers, velocity or positions', () => {
  for (const id of [-1, 1.5, 2 ** 32, 'ship']) assert.throws(() => packLoc([{ ...ship, id }]), /uint32/);
  const max = { ...ship, id: 0xffffffff };
  assert.deepEqual(unpackLoc(packLoc([max])), [max]);
  for (const fields of [{ vx: 1 }, { vy: 2 }, { x: Infinity }, { y: 1e40 }, { heading: null }])
    assert.throws(() => packLoc([{ ...ship, ...fields }]), /finite float32/);
  const sender = idTable();
  assert.throws(() => packLoc([{ ...ship, id: 'valid' }, { ...ship, id: '' }], sender), /ship id/);
  assert.deepEqual(sender.drain(), []);
});
