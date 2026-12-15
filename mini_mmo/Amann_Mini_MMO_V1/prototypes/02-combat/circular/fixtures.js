'use strict';
const C=require('../../shared/constants');
const {hid}=require('./protocol');
const contexts=Object.freeze({supervisor:{senderId:'S',role:'supervisor',authorityEpoch:0},conductor:{senderId:'C',role:'conductor',authorityEpoch:1},gateway:{senderId:'gateway',role:'gateway',authorityEpoch:1,actorId:'A'},consumer:{senderId:'events',role:'consumer',authorityEpoch:1}});
function makeFixture({holdQuantity=0,crystalQuantity=100,stationQuantity=990,roundId='round-1'}={}) {
  const economyId='circular-test-v1',grantId=hid('grant',[economyId,roundId,['H']]);
  const asset=(assetId,kind,actorId,capacity,quantity,status,metadata={})=>({assetId,kind,actorId,locationId:kind==='crystal'||kind==='hold'?'surface':'orbit',capacity,quantity,status,revision:0,metadata});
  const assets=[asset('H','hold','A',60,holdQuantity,'SURFACE',{unencumbered:true,shipUid:'ship-A',grantId,roundId}),asset('C','crystal',null,1e9,crystalQuantity,crystalQuantity?'LIVE':'DEPLETED',{spawnId:'spawn-1'}),asset('SA','station','A',1000,stationQuantity,'ORBIT'),asset('SB','station','B',1000,0,'ORBIT'),asset('WA','wallet','A',1e9,0,'ORBIT'),asset('WB','wallet','B',1e9,0,'ORBIT')];
  const lots=[];
  if(holdQuantity)lots.push({lotId:hid('lot',[economyId,roundId,'H',grantId,'mineral']),assetId:'H',beneficiaryId:'A',grantId,itemType:'mineral',quantity:holdQuantity,revision:0});
  if(stationQuantity)lots.push({lotId:'station-lot',assetId:'SA',beneficiaryId:'A',grantId,itemType:'mineral',quantity:stationQuantity,revision:0});
  return {v:1,fixtureId:'cd-fixture-v1',economyId,assets,lots,grants:[{v:1,grantId,economyId,roundId,policy:'default-extractor-v1',holdIds:['H'],version:1}]};
}
function makeTxn(effects,{economicSeq=1,attemptSeq=1,tick=0,originEpoch=1,roundId='round-1'}={}) {
  const economyId='circular-test-v1',planetId='planet-1',partitionId=C.CARGO_PARTITION;
  return {v:1,economyId,planetId,partitionId,roundId,tick,attemptSeq,economicSeq,originEpoch,txId:hid('tx',[economyId,planetId,roundId,tick,attemptSeq,economicSeq]),effects:effects.map((e,i)=>{const workerId=e.workerId||(['sell','unload'].includes(e.kind)?'journal':'worker-0');const order=e.order||{commandSeq:0,shipUid:e.holdId==='H'?'ship-A':e.holdId||e.assetId||'ship-A',ordinal:i};return {...e,workerId,order,effectId:hid('fx',[roundId,tick,attemptSeq,workerId,order.ordinal])};})};
}
module.exports={makeFixture,makeTxn,contexts};
