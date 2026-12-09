'use strict';
// Owner 2026-12-05: work from the graphics down to the in-game shapes. Each part's footprint is read from its picture.
//  1. Size: the part's overall size in tiles, s (1 to 4), is the square nearest its original cell count (as in build 35).
//     The 128 px picture box stands for s x s tiles, so one tile = 128 / s px.
//  2. Shape: the drawing's outline (pixels with alpha > 40) gives a bounding box; w = round(box width / tile),
//     h = round(box height / tile), at least 1 (rounding up from 0.4 of a tile, so a 1.5-tile drawing gets 2). A w x h grid is laid over the box and a tile is kept when the drawing covers at
//     least 30% of it (so an L-shaped drawing gives an L). The largest connected group of kept tiles is the footprint.
// Needs a browser to read the SVG pictures: uses the pre-installed Playwright Chromium (a few seconds).
// Writes prototypes/shared/components/data/core-types5-art-footprints.pack.json (a $merge pack: delete it to undo) and
// rewrites the pack index. Run: node tools/footprints-from-art.cjs
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), dir = path.join(ROOT, 'prototypes/shared/components/data');
const C = require('../prototypes/shared/components/catalogue.js');
const OUT = 'core-types5-art-footprints.pack.json', OLD = ['core-types5-square-footprints.pack.json'];
// sizes come from the ORIGINAL footprints (the packs before this one), so rerunning gives the same result
for (const f of OLD) if (fs.existsSync(path.join(dir, f))) fs.unlinkSync(path.join(dir, f));
const packs = fs.readdirSync(dir).filter(f => f.endsWith('.pack.json') && f !== OUT).sort().map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
const cat = C.createCatalogue(packs), art = cat.data.art || {}, extIds = new Set(art.extIds || []);
const side = n => { let best = 1; for (const s of [1, 2, 3, 4]) if (Math.abs(s * s - n) < Math.abs(best * best - n)) best = s; return best; };
const parts = [];
for (const t of cat.data.types) {
  if (t.category === 'Materials' || !t.footprint) continue;
  const id = t.art || t.id, file = extIds.has(id) ? `assets/components/ext/icons/${id}.svg` : `assets/components/icons/${id}.svg`;
  if (!fs.existsSync(path.join(ROOT, file))) { console.log('no picture, unchanged:', t.id); continue; }
  const n = Array.isArray(t.footprint) ? t.footprint.length : t.footprint.w * t.footprint.h;
  parts.push({ id: t.id, s: side(n), svg: fs.readFileSync(path.join(ROOT, file), 'utf8'), was: Array.isArray(t.footprint) ? n + ' cells (shaped)' : t.footprint.w + 'x' + t.footprint.h });
}
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const p = await b.newPage();
  const res = await p.evaluate(async parts => {
    const out = [];
    for (const q of parts) {
      const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(q.svg); await im.decode();
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 128, 128);
      const d = x.getImageData(0, 0, 128, 128).data, on = (X, Y) => d[(Y * 128 + X) * 4 + 3] > 40;
      let x0 = 128, y0 = 128, x1 = -1, y1 = -1; for (let Y = 0; Y < 128; Y++) for (let X = 0; X < 128; X++) if (on(X, Y)) { x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1, tile = 128 / q.s, w = Math.max(1, Math.floor(bw / tile + 0.6)), h = Math.max(1, Math.floor(bh / tile + 0.6)); // 0.4 of a tile or more counts
      const keep = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const ax = x0 + i * bw / w, ay = y0 + j * bh / h; let hit = 0, all = 0;
        for (let Y = Math.floor(ay); Y < ay + bh / h; Y++) for (let X = Math.floor(ax); X < ax + bw / w; X++) { all++; if (on(X, Y)) hit++; }
        if (hit / all >= 0.3) keep.push([i, j]); }
      // largest connected group (4-neighbour)
      const set = new Set(keep.map(k => k + '')), seen = new Set(); let best = [];
      for (const k of keep) { if (seen.has(k + '')) continue; const grp = [], st = [k]; seen.add(k + '');
        while (st.length) { const [a, b2] = st.pop(); grp.push([a, b2]); for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nk = [a + da, b2 + db] + ''; if (set.has(nk) && !seen.has(nk)) { seen.add(nk); st.push([a + da, b2 + db]); } } }
        if (grp.length > best.length) best = grp; }
      out.push({ id: q.id, w, h, cells: best, box: bw + 'x' + bh });
    }
    return out;
  }, parts);
  await b.close();
  const types = [], report = [];
  for (const r of res) {
    const q = parts.find(x => x.id === r.id), full = r.cells.length === r.w * r.h;
    const minX = Math.min(...r.cells.map(c => c[0])), minY = Math.min(...r.cells.map(c => c[1]));
    const cells = r.cells.map(([a, b2]) => [a - minX, b2 - minY]).sort((a, b2) => a[1] - b2[1] || a[0] - b2[0]);
    const W = Math.max(...cells.map(c => c[0])) + 1, H = Math.max(...cells.map(c => c[1])) + 1;
    types.push({ id: r.id, $merge: true, footprint: cells.length === W * H ? { w: W, h: H } : cells });
    report.push(`${r.id}: was ${q.was}, drawing ${r.box} px -> ${cells.length === W * H ? W + 'x' + H : 'shaped ' + cells.length + ' tiles in ' + W + 'x' + H}`);
  }
  fs.writeFileSync(path.join(dir, OUT), JSON.stringify({ id: 'core-types-art-footprints', version: '0.1',
    notes: 'Owner 2026-12-05: footprints come from the pictures (graphics first). Built by tools/footprints-from-art.cjs from each part\'s icon outline; stats unchanged. Delete this file and run tools/write-pack-index.cjs to undo.', types }, null, 1));
  console.log(report.join('\n') + '\n' + types.length + ' parts');
  require('./write-pack-index.cjs');
})();
