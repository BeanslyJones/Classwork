'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {batch} = require('./reads');
test('bounded reads preserve key order, missing values, errors and later freshness', async()=>{
  const b=batch(2), calls=[];
  b.prepare(7,{ships:{a:{},b:{},c:{}}});
  const get=async k=>{calls.push(k);if(k==='7.c')throw Error('offline');return k==='7.b'?null:k;};
  assert.equal(await b.read('7.a',get),'7.a');
  assert.deepEqual(calls,['7.a','7.b']);
  assert.equal(await b.read('7.b',get),null);
  await assert.rejects(b.read('7.c',get),/offline/);
  assert.equal(await b.read('7.a',async()=> 'new'),'new');
  assert.throws(()=>batch(0));
});
