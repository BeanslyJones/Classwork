'use strict';
// Owner 2026-12-05: "they need to be a uniform size to fit, the small ones were 1 square, and 4x4 etc."
// The part art is square (128 x 128) and drawn as one tile, so every part's footprint becomes a square: 1x1, 2x2, 3x3 or 4x4,
// whichever area is nearest its old cell count (ties go to the smaller square). Stats are not changed.
// Writes prototypes/shared/components/data/core-types5-square-footprints.pack.json (a $merge pack: delete it to undo), then
// rewrites the pack index. Run: node tools/square-footprints.cjs
const fs = require('node:fs'), path = require('node:path');
const dir = path.join(__dirname, '../prototypes/shared/components/data');
const C = require('../prototypes/shared/components/catalogue.js');
const OUT = 'core-types5-square-footprints.pack.json';
const packs = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).packs.filter(f => f !== OUT).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
const cat = C.createCatalogue(packs);
const side = n => { let best = 1; for (const s of [1, 2, 3, 4]) if (Math.abs(s * s - n) < Math.abs(best * best - n)) best = s; return best; };
const types = [], report = [];
for (const t of cat.data.types) {
  if (t.category === 'Materials' || !t.footprint) continue;
  const cells = Array.isArray(t.footprint) ? t.footprint.length : t.footprint.w * t.footprint.h, s = side(cells);
  const wasSquare = !Array.isArray(t.footprint) && t.footprint.w === t.footprint.h;
  if (wasSquare && t.footprint.w === s) continue;
  types.push({ id: t.id, $merge: true, footprint: { w: s, h: s } });
  report.push(`${t.id}: ${Array.isArray(t.footprint) ? cells + ' cells (shaped)' : t.footprint.w + 'x' + t.footprint.h} -> ${s}x${s}`);
}
fs.writeFileSync(path.join(dir, OUT), JSON.stringify({ id: 'core-types-square-footprints', version: '0.1',
  notes: 'Owner 2026-12-05: every part footprint is a square (1x1, 2x2, 3x3, 4x4) to match the square one-tile art; nearest area to the old cell count. Stats unchanged. Built by tools/square-footprints.cjs; delete this file (and rerun tools/write-pack-index.cjs) to undo.', types }, null, 1));
console.log(report.join('\n') + '\n' + types.length + ' parts changed');
require('./write-pack-index.cjs');
