'use strict';
// Internal server API. Never expose provisioning/grants directly to clients.
const { DatabaseSync } = require('node:sqlite');
const { mkdirSync } = require('node:fs');
const { dirname } = require('node:path');
const { createHash } = require('node:crypto');
// Fixed prototype-only market values. Not final pricing, contracts, or taxation.
const PREVIEW_PRICES = Object.freeze({crystal:24,salvage:32});
function id(v) { if (typeof v !== 'string' || !/^[a-zA-Z0-9_.:-]{1,128}$/.test(v)) throw Error('Invalid identifier'); return v; }
function canonical(v) {
  if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k)+':'+canonical(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
class InventoryStore {
  constructor(path) {
    if (path !== ':memory:') mkdirSync(dirname(path), {recursive:true});
    this.db = new DatabaseSync(path);
    this.db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;');
    const version = this.db.prepare('PRAGMA user_version').get().user_version;
    if (version === 1 || version === 2) { this.db.close(); throw Error('Unreleased development schema: use a new database path; retain the old file for migration'); }
    if (version > 4) { this.db.close(); throw Error('Database schema is newer than this service'); }
    this.db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, name TEXT NOT NULL) STRICT;
      CREATE TABLE IF NOT EXISTS containers(
        id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES players(id),
        kind TEXT NOT NULL CHECK(kind IN ('station','hold','equipment')),
        capacity INTEGER NOT NULL CHECK(capacity>0), UNIQUE(id,owner_id)) STRICT;
      CREATE TABLE IF NOT EXISTS items(
        id TEXT PRIMARY KEY, definition_id TEXT NOT NULL,
        owner_id TEXT NOT NULL REFERENCES players(id), container_id TEXT NOT NULL,
        quantity INTEGER NOT NULL CHECK(quantity>0), unit_mass INTEGER NOT NULL CHECK(unit_mass>0),
        condition INTEGER NOT NULL CHECK(condition BETWEEN 0 AND 100),
        revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
        FOREIGN KEY(container_id,owner_id) REFERENCES containers(id,owner_id)) STRICT;
      CREATE INDEX IF NOT EXISTS items_container ON items(container_id);
      CREATE TABLE IF NOT EXISTS wallets(
        player_id TEXT PRIMARY KEY REFERENCES players(id),
        test_credits INTEGER NOT NULL DEFAULT 0 CHECK(test_credits>=0)) STRICT;
      CREATE TABLE IF NOT EXISTS operations(
        id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, result TEXT NOT NULL,
        committed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP) STRICT;
      CREATE TABLE IF NOT EXISTS events(
        sequence INTEGER PRIMARY KEY, operation_id TEXT NOT NULL REFERENCES operations(id),
        kind TEXT NOT NULL, payload TEXT NOT NULL,
        committed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP) STRICT;
      CREATE TABLE IF NOT EXISTS deployments(
        id TEXT PRIMARY KEY, actor_id TEXT NOT NULL REFERENCES players(id),
        source_id TEXT NOT NULL REFERENCES containers(id), return_id TEXT NOT NULL REFERENCES containers(id),
        status TEXT NOT NULL CHECK(status IN ('active','extracted','lost')), state TEXT NOT NULL,
        manifest TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0) STRICT;
      CREATE UNIQUE INDEX IF NOT EXISTS active_hold ON deployments(source_id) WHERE status='active';
      CREATE TABLE IF NOT EXISTS reserved_items(
        item_id TEXT PRIMARY KEY REFERENCES items(id), deployment_id TEXT NOT NULL REFERENCES deployments(id)) STRICT;
      CREATE TABLE IF NOT EXISTS wrecks(id TEXT PRIMARY KEY, container_id TEXT NOT NULL REFERENCES containers(id), claimed_by TEXT REFERENCES players(id)) STRICT;
      CREATE TABLE IF NOT EXISTS wreck_items(item_id TEXT PRIMARY KEY REFERENCES items(id), wreck_id TEXT NOT NULL REFERENCES wrecks(id)) STRICT;
      PRAGMA user_version=4; COMMIT;`);
  }
  close() { this.db.close(); }
  health() { return {schemaVersion:this.db.prepare('PRAGMA user_version').get().user_version, storage:'sqlite', status:'ready'}; }
  operation(operationId, kind, request, fn) {
    id(operationId);
    const fingerprint=createHash('sha256').update(canonical({kind,request})).digest('hex');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const prior=this.db.prepare('SELECT * FROM operations WHERE id=?').get(operationId);
      if(prior) {
        if(prior.fingerprint!==fingerprint) throw Error('Operation ID reused with different request');
        this.db.exec('COMMIT'); return JSON.parse(prior.result);
      }
      const result=fn();
      this.db.prepare('INSERT INTO operations(id,fingerprint,result) VALUES(?,?,?)').run(operationId,fingerprint,JSON.stringify(result));
      this.db.prepare('INSERT INTO events(operation_id,kind,payload) VALUES(?,?,?)').run(operationId,kind,JSON.stringify({request,result}));
      this.db.exec('COMMIT'); return JSON.parse(JSON.stringify(result));
    } catch(e) { this.db.exec('ROLLBACK'); throw e; }
  }
  // Explicit operator-only bootstrap. No automatic money/XP/items granted on login.
  provision(operationId, request) {
    const {playerId,name,containerId,kind='station',capacity=100000}=request;
    id(playerId); id(containerId);
    if(typeof name!=='string'||!name.trim()||name.length>80) throw Error('Invalid player name');
    if(!Number.isSafeInteger(capacity)||capacity<=0||capacity>1e9) throw Error('Invalid capacity');
    return this.operation(operationId,'provision',request,()=>{
      this.db.prepare('INSERT INTO players(id,name) VALUES(?,?) ON CONFLICT(id) DO NOTHING').run(playerId,name);
      this.db.prepare('INSERT INTO containers(id,owner_id,kind,capacity) VALUES(?,?,?,?)').run(containerId,playerId,kind,capacity);
      return {playerId,containerId};
    });
  }
  mass(containerId) { return this.db.prepare('SELECT COALESCE(SUM(quantity*unit_mass),0) AS mass FROM items WHERE container_id=?').get(containerId).mass; }
  container(containerId) {
    const c=this.db.prepare('SELECT * FROM containers WHERE id=?').get(id(containerId));
    if(!c) throw Error('Unknown container'); return c;
  }
  assertAvailable(containerId) {
    if(this.db.prepare("SELECT id FROM deployments WHERE source_id=? AND status='active'").get(containerId)) throw Error('Container reserved by deployed mission');
  }
  grant(operationId,request) {
    const {itemId,definitionId,ownerId,containerId,quantity=1,unitMass=1,condition=100}=request;
    [itemId,definitionId,ownerId,containerId].forEach(id);
    if(!Number.isSafeInteger(quantity)||quantity<1||quantity>1e6||!Number.isSafeInteger(unitMass)||unitMass<1||unitMass>1e6||!Number.isInteger(condition)||condition<0||condition>100) throw Error('Invalid item values');
    return this.operation(operationId,'grant',request,()=>{
      const c=this.container(containerId);
      this.assertAvailable(containerId);
      if(c.owner_id!==ownerId) throw Error('Owner mismatch');
      if(this.mass(containerId)+quantity*unitMass>c.capacity) throw Error('Hold capacity exceeded');
      this.db.prepare('INSERT INTO items(id,definition_id,owner_id,container_id,quantity,unit_mass,condition) VALUES(?,?,?,?,?,?,?)').run(itemId,definitionId,ownerId,containerId,quantity,unitMass,condition);
      return {itemId,revision:0};
    });
  }
  // actorId comes from a trusted gateway identity, never from an unverified client.
  transfer(operationId,actorId,request) {
    id(actorId);
    const {itemId,fromContainerId,toContainerId,expectedRevision}=request;
    [itemId,fromContainerId,toContainerId].forEach(id);
    if(fromContainerId===toContainerId) throw Error('Source equals destination');
    if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0) throw Error('Invalid revision');
    return this.operation(operationId,'transfer',{actorId,transfer:request},()=>{
      const item=this.db.prepare('SELECT * FROM items WHERE id=?').get(itemId);
      if(!item||item.owner_id!==actorId) throw Error('Item not owned by actor');
      if(this.db.prepare('SELECT item_id FROM wreck_items WHERE item_id=?').get(itemId)) throw Error('Item is in a wreck');
      if(item.container_id!==fromContainerId||item.revision!==expectedRevision) throw Error('Stale item state');
      this.assertAvailable(fromContainerId); this.assertAvailable(toContainerId);
      const dest=this.container(toContainerId);
      // Cross-player trade requires separate consent/contract settlement; not implicit.
      if(dest.owner_id!==actorId) throw Error('Destination not owned by actor');
      if(this.mass(toContainerId)+item.quantity*item.unit_mass>dest.capacity) throw Error('Hold capacity exceeded');
      this.db.prepare('UPDATE items SET container_id=?,revision=revision+1 WHERE id=?').run(toContainerId,itemId);
      return {itemId,containerId:toContainerId,revision:expectedRevision+1};
    });
  }
  wallet(actorId) {
    id(actorId);
    if (!this.db.prepare('SELECT id FROM players WHERE id=?').get(actorId)) throw Error('Unknown player');
    return {testCredits:this.db.prepare('SELECT test_credits FROM wallets WHERE player_id=?').get(actorId)?.test_credits || 0};
  }
  // A station sale is an atomic, idempotent disposal of owned commodity cargo.
  // A caller cannot provide a price. No trades, credit loans, or final tax rules.
  sell(operationId,actorId,{itemId,expectedRevision}) {
    id(actorId);id(itemId);
    if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0)throw Error('Invalid revision');
    return this.operation(operationId,'station.previewSale',{actorId,itemId,expectedRevision},()=>{
      const item=this.db.prepare('SELECT * FROM items WHERE id=?').get(itemId);
      if(!item||item.owner_id!==actorId||item.revision!==expectedRevision)throw Error('Unowned or stale sale item');
      const container=this.container(item.container_id);
      if(container.kind!=='station'||container.owner_id!==actorId)throw Error('Sale requires owned station cargo');
      if(this.db.prepare('SELECT item_id FROM reserved_items WHERE item_id=?').get(itemId)||
         this.db.prepare('SELECT item_id FROM wreck_items WHERE item_id=?').get(itemId))throw Error('Reserved or wreck cargo cannot be sold');
      const price=PREVIEW_PRICES[item.definition_id];
      if(!Number.isSafeInteger(price))throw Error('Only recovered commodities can be sold');
      const awarded=price*item.quantity;
      if(!Number.isSafeInteger(awarded))throw Error('Sale amount exceeds safe range');
      this.db.prepare('DELETE FROM items WHERE id=?').run(itemId);
      this.db.prepare('INSERT INTO wallets(player_id,test_credits) VALUES(?,?) ON CONFLICT(player_id) DO UPDATE SET test_credits=test_credits+excluded.test_credits').run(actorId,awarded);
      return {itemId,awardedTestCredits:awarded,...this.wallet(actorId)};
    });
  }
  inventory(actorId,containerId) {
    const c=this.container(containerId);
    if(c.owner_id!==id(actorId)) throw Error('Container not owned by actor');
    return {container:c,mass:this.mass(containerId),items:this.db.prepare('SELECT * FROM items WHERE container_id=? ORDER BY id').all(containerId)};
  }
}
module.exports={InventoryStore,PREVIEW_PRICES};
