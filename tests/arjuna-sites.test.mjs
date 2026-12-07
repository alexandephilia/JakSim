import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fromLandmarkFrame, ringSignedArea } from '../src/world/arch/tectonic-kernel.js';
import { createArjunaSites } from '../src/world/buildings/arjuna-sites.js';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';
import { emitArjunaShopfronts } from '../src/world/landmarks/podomoro-city.js';

const context = (ROADS, REC = { b: [], p: [] }) => ({
  REC, ROADS, Qd: 0.5, SX0: -4450, SX1: 1185, SZ0: -1985, SZ1: 7150,
});

test('Arjuna: the long hall straddles two mapped accesses; only admitted shopfronts get macro paving', () => {
  const raw = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
  const q = raw[0].q;
  const roads = raw.filter(r => r.k === 'r').map(r => ({
    r, pl: { p: Array.from({ length: r.p.length / 2 }, (_, i) => [r.p[2 * i] * q, r.p[2 * i + 1] * q]) },
  }));
  const hall = [-4066, -134, Math.cos(0.14), Math.sin(0.14), 29, 7.5];
  for (const id of ['w969956642', 'w514712499']) {
    const index = createRoadCorridorIndex(roads.filter(rd => rd.r.id === id));
    assert.equal(index.findGroundRoadAtFootprint(...hall), id);
  }
  const ctx = context(roads, { b: raw.filter(r => r.k === 'b'), p: raw.filter(r => r.k === 'p') });
  const sites = createArjunaSites(ctx);
  assert.equal(sites.reserve(-4066, -134, 58, 15, 0.14, 'hall'), false);
  ctx.arjunaShopfronts = sites.planShopfronts();
  const expected = [2, 3, 4, 5].map(i => '__arjuna_infill_' + i);
  assert.deepEqual(ctx.arjunaShopfronts.map(s => s.id), expected);
  assert.deepEqual(ctx.CUSTOM_STERILE_RECTS.map(s => s.tag), expected);
  ctx.BID = new Map(ctx.REC.b.filter(b => b.lm?.kind === 'own').map((b, i) => [b.id, i]));
  const macro = [];
  const ground = (x, z) => 0.4 + (x + 4060) * 0.004 + (z + 124) * 0.002;
  Object.assign(ctx, {
    LK: { frame: fromLandmarkFrame }, box: () => null, getGroundY: ground,
    ext: ([ring], low, high) => ({ ring, low, high }),
    LMK: { put(mat, geo, fid, meta) { if (meta?.keepMacro) macro.push({ fid, ...geo }); } },
  });
  // No PlaceStreamer is active, as at diorama zoom.
  emitArjunaShopfronts(ctx, 'paving', [], []);
  assert.deepEqual(macro.map(s => s.fid), expected.map(id => ctx.BID.get(id)));
  for (const { ring, low, high } of macro) {
    assert.ok(Math.abs(ringSignedArea(ring)) > 69);
    assert.ok(ring.every(p => low < ground(...p) && ground(...p) < high));
  }
});

test('a prior shell claim wins even without a road conflict, with no orphan apron or second shell', () => {
  const ctx = context([{ id: 'distant', c: 'service', w: 3, pts: [[0, 0], [0, 10]] }]);
  const sites = createArjunaSites(ctx);
  assert.ok(sites.reserve(-4066, -134, 58, 15, 0.14, 'hall'));
  assert.ok(!sites.planShopfronts().some(s => s.id === '__arjuna_infill_2'));
  assert.ok(!ctx.CUSTOM_STERILE_RECTS.some(s => s.tag === '__arjuna_infill_2'));
  assert.ok(!ctx.REC.b.some(b => b.id === '__arjuna_infill_2'));
});

test('lot query ignores an overhead deck but catches an off-centre footpath between probes', () => {
  const line = { id: 'path', c: 'footway', w: 1, pts: [[8, -30], [8, 30]] };
  const deck = { ...line, id: 'deck', c: 'motorway', bk: 'fly', y: 8 };
  const box = [0, 0, 1, 0, 29, 7.5];
  assert.equal(createRoadCorridorIndex([deck]).findGroundRoadAtFootprint(...box), null);
  const index = createRoadCorridorIndex([deck, line]);
  assert.ok(index.checkSegmentSpanClear(...box, 0, { driveOnly: false }));
  assert.equal(index.findGroundRoadAtFootprint(...box), 'path');
  // Parallel to the long side but outside the rotated footprint.
  assert.equal(index.findGroundRoadAtFootprint(-1, 0, 0, 1, 29, 7.5), null);
});
