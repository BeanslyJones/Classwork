'use strict';
// Optional, locally authoritative geography for persistent wreck pickup.
// Coordinates are mission target latitude/longitude in radians; old R11/R12
// wreck records remain untouched and are not remotely recoverable by R15.
const TAU=Math.PI*2;
function distance(a,b){
 if(!a||!b||![a.lat,a.lon,b.lat,b.lon].every(Number.isFinite))return Infinity;
 const dlat=a.lat-b.lat,dlon=Math.atan2(Math.sin(a.lon-b.lon),Math.cos(a.lon-b.lon));
 return Math.hypot(dlat,dlon*Math.cos((a.lat+b.lat)/2));
}
const PICKUP_RADIANS=.045;
class WreckLocations{
 constructor(db){this.db=db;db.exec(`CREATE TABLE IF NOT EXISTS integration_wreck_locations(
   wreck_id TEXT PRIMARY KEY REFERENCES wrecks(id), lat REAL NOT NULL, lon REAL NOT NULL,
   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP) STRICT;`);}
 track(wreckId,target){if(!target||![target.lat,target.lon].every(Number.isFinite))throw Error('Wreck target missing');
  this.db.prepare('INSERT INTO integration_wreck_locations(wreck_id,lat,lon) VALUES(?,?,?)').run(wreckId,target.lat,target.lon);}
 available(wreckId,target){const r=this.db.prepare('SELECT lat,lon FROM integration_wreck_locations WHERE wreck_id=?').get(wreckId);
  return !!r&&distance(r,target)<=PICKUP_RADIANS;}
 nearby(target){if(!target)return[];return this.db.prepare(`SELECT w.id, l.lat, l.lon FROM wrecks w
  JOIN integration_wreck_locations l ON l.wreck_id=w.id WHERE w.claimed_by IS NULL`).all().filter(r=>distance(r,target)<=PICKUP_RADIANS);
 }
}
module.exports={WreckLocations,distance,PICKUP_RADIANS};
