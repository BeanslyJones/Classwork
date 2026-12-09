'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const {validateDurableConfig}=require('./runtime-host');
const good={CIRCULAR_DROP:'1',CIRCULAR_RADIATION:'uniform-matched-v1',NATS_PREFIX:'test.circular',CIRCULAR_DATA_DIR:'/isolated/test'};
test('durable integration requires explicit fixture, directory and isolated namespace',()=>{
  assert.doesNotThrow(()=>validateDurableConfig(good));
  for(const bad of [{...good,CIRCULAR_DROP:'0'},{...good,CIRCULAR_RADIATION:'live'},{...good,NATS_PREFIX:'amann.assault'},{...good,CIRCULAR_DATA_DIR:''}])assert.throws(()=>validateDurableConfig(bad));
});
