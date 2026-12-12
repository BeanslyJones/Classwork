'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {history} = require('./history');
test('late map cannot retroactively redirect recovery to the empty shard',()=>{
  const d={errors:[],corrections:[]};
  const view={versionAt:()=>2,record:v=>v===1||v===2};
  const h=history(view,d);
  h.record({tick:56,mapVersion:1});
  h.record({tick:57,mapVersion:2});
  assert.equal(h.versionAt(56),1);
  assert.equal(h.versionAt(57),2);
  assert.deepEqual(d.corrections,[{tick:56,guessed:2,version:1}]);
  assert.throws(()=>h.versionAt(55));
  h.record({tick:56,mapVersion:2});
  assert.throws(()=>h.versionAt(56));
});
