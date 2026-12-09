'use strict';
// A serial is unique inside this playtest economy. The asset containing the
// part is its physical container. Listing locks it in the seller's custody.
const PRICE = 1;
function parts(asset) { return asset?.metadata.components || []; }
function move(part, source, destination, state, result) {
  if (source !== destination) {
    source.metadata.components = parts(source).filter(p => p !== part);
    (destination.metadata.components ||= []).push(part);
  }
  part.state = state;
  (result.componentMoves ||= []).push({serial:part.serial, state, from:source.assetId,
    to:destination.assetId, owner:destination.actorId, ...(state==='aboard dropship'&&source.metadata.carrierUid?{carrier:source.metadata.carrierUid}:{})});
}
function physical(effect, assets, result) {
  const hold = assets.get(effect.holdId);
  if (effect.kind === 'mine' && result.granted > 0) {
    const crystal = assets.get(effect.crystalId);
    const part = parts(crystal)[0];
    if (part) move(part, crystal, hold, 'miner', result);
  }
  if (effect.kind === 'dock' || effect.kind === 'loss' || effect.kind === 'deploy' || effect.kind === 'redeploy') {
    for (const part of [...parts(hold)]) {
      if (effect.kind === 'loss') move(part, hold, assets.get(effect.crystalId), 'crystal', result);
      else if(part.state!=='installed')move(part, hold, hold, effect.kind === 'dock'||effect.targetStatus==='ABOARD' ? 'aboard dropship' : 'miner', result);
    }
  }
  if (effect.kind === 'extract') {
    for (const entry of effect.manifest) {
      const ship = assets.get(entry.holdId);
      for (const part of parts(ship)) if(part.state!=='installed')move(part, ship, ship, 'orbit', result);
    }
  }
}
function trade(e, assets, result) {
  const source = [...assets.values()].find(a => parts(a).some(p => p.serial === e.serial));
  const part = parts(source).find(p => p.serial === e.serial);
  const ship = assets.get(e.holdId);
  if (!part || !ship || ship.status !== 'ORBIT' || ship.actorId !== e.actorId) return [];
  const round = ship.metadata.roundId;
  const account = (kind, actor) => assets.get(round + ':' + kind + ':' + actor.slice(6));
  if (e.kind === 'listPart' && source.actorId === e.actorId && part.state === 'orbit') {
    move(part, source, source, 'market', result);
    delete part.price;
    return [source];
  }
  // The seller sets the price (any whole number of credits, no ceiling).
  if (e.kind === 'listPartPriced' && source.actorId === e.actorId && part.state === 'orbit' && Number.isSafeInteger(e.price) && e.price >= 1) {
    move(part, source, source, 'market', result);
    part.price = e.price;
    result.price = e.price;
    return [source];
  }
  if(e.kind==='unlistPart'&&source.actorId===e.actorId&&source.status==='ORBIT'&&part.state==='market'){delete part.price;move(part,source,source,'orbit',result);return [source];}
  if (e.kind === 'buyPart' && part.state === 'market' && source.actorId !== e.actorId) {
    const buyer = account('wallet', e.actorId), seller = account('wallet', source.actorId);
    const storage = account('station', e.actorId);
    const price = Number.isSafeInteger(part.price) && part.price >= 1 ? part.price : PRICE;
    if (!buyer || !seller || !storage || buyer.quantity < price || seller.quantity + price > seller.capacity) return [];
    buyer.quantity -= price;
    seller.quantity += price;
    result.price = price;
    delete part.price;
    move(part, source, storage, 'storage', result);
    return [buyer,seller,source,storage];
  }
  if (e.kind === 'installPart' && part.state === 'storage' && source.actorId === e.actorId) {
    move(part, source, ship, 'installed', result);
    return [source,ship];
  }
  // Positioned install: a part of the pilot's own, in storage or in orbit, goes into the carrier's layout at x, y, rotation.
  if (e.kind === 'placePart' && ['storage','orbit'].includes(part.state) && source.actorId === e.actorId) {
    move(part, source, ship, 'installed', result);
    part.x = e.x; part.y = e.y; part.rotation = e.rotation;
    result.placed = {x:e.x, y:e.y, rotation:e.rotation};
    return [source,ship];
  }
  if (e.kind === 'uninstallPart' && part.state === 'installed' && source.actorId === e.actorId && source.status === 'ORBIT') {
    delete part.x; delete part.y; delete part.rotation;
    move(part, source, source, 'orbit', result);
    return [source];
  }
  return [];
}
module.exports = {parts,physical,trade};
