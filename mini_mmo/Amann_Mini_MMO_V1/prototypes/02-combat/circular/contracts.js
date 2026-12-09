'use strict';
const {exact,assert,id,hid}=require('./protocol');
function validateGrant(g) {
  exact(g,['v','grantId','economyId','roundId','policy','holdIds','version']);
  assert(g.v===1&&g.version===1&&g.policy==='default-extractor-v1','INVALID_GRANT');
  [g.grantId,g.economyId,g.roundId].forEach(id);
  assert(Array.isArray(g.holdIds)&&g.holdIds.length>0&&g.holdIds.length<=16,'INVALID_GRANT');
  g.holdIds.forEach(id);
  assert(JSON.stringify(g.holdIds)===JSON.stringify([...new Set(g.holdIds)].sort()),'INVALID_GRANT');
  assert(g.grantId===hid('grant',[g.economyId,g.roundId,g.holdIds]),'INVALID_GRANT');
  return g;
}
module.exports={validateGrant,TEST_PRICES_V1:Object.freeze({mineral:1})};
