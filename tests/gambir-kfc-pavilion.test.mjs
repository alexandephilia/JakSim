import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { MONAS_RING_OUTER_BLOCKS_CURATION, initMonasRingOuterBlocks } from '../src/world/landmarks/monas-ring-outer-blocks.js';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';

test('w1160795929 is curated honestly as KFC Stasiun Gambir with zero legacy emerald pyramid', () => {
  const entry = MONAS_RING_OUTER_BLOCKS_CURATION.w1160795929;
  assert.ok(entry, 'w1160795929 curation entry missing');
  assert.equal(entry.n, 'KFC Stasiun Gambir');
  assert.equal(entry.t, 'fast_food');
  assert.equal(entry.own, true);
  assert.ok(entry.h >= 7.0 && entry.h <= 8.0, `Expected 2F height 7..8m, got ${entry.h}`);

  const src = readFileSync(new URL('../src/world/landmarks/monas-ring-outer-blocks.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /polyLimasan\(ring,\s*H\s*-\s*0\.15,\s*2\.2,\s*0\.35,\s*3\.2,\s*4\)/, 'legacy bare emerald pyramid must stay removed');
  assert.match(src, /mkOfficialLogoMat\(ctx,\s*'kfc'/, 'must mount official KFC logo from brand atlas');
  assert.match(src, /put3DText\(LMK,\s*matKfcRed,\s*'KFC'/, 'must mount 3D red KFC channel letters');
  assert.match(src, /put3DText\(LMK,\s*matKfcRed,\s*'Coffee'/, 'must mount Coffee accent lettering');
});

for (const suffix of ['', '-canonical']) {
  test(`KFC Stasiun Gambir (w1160795929) emits grounded L-shaped geometry clearing roads (${suffix || 'legacy'})`, () => {
    const raw = JSON.parse(gunzipSync(readFileSync(new URL(`../public/compiled/world${suffix}.json.gz`, import.meta.url))));
    const q = raw[0].q;
    const pts2 = a => Array.from({ length: a.length / 2 }, (_, i) => [a[2 * i] * q, a[2 * i + 1] * q]);
    const b = raw.find(x => x.k === 'b' && x.id === 'w1160795929');
    assert.ok(b, 'w1160795929 missing from compiled world');
    const ring = pts2(b.r[0]);
    const roads = raw.filter(x => x.k === 'r' && !x.y && !x.underpass && x.p).map(r => ({ ...r, pts: pts2(r.p) }));
    const roadIdx = createRoadCorridorIndex(roads);

    const frame = (cx, cz, a) => {
      const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
      const P = (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv];
      return { cx, cz, a, u, v, ry: -a, P, P3: (du, dv, y) => { const [x, z] = P(du, dv); return [x, y, z]; } };
    };
    const box = (fr, du, dv, y0, lu, h, lv) => {
      const [x, z] = fr.P(du, dv);
      return new THREE.BoxGeometry(lu, h, lv).rotateY(fr.ry).translate(x, y0 + h * 0.5, z);
    };
    const cyl = (x, z, y0, h, r0, r1, seg = 8) => new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y0 + h * 0.5, z);
    const ext = (rings, y0, y1) => {
      if (!rings?.[0]?.length) return new THREE.BufferGeometry();
      const sh = new THREE.Shape(rings[0].map(p => new THREE.Vector2(p[0], -p[1])));
      return new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI * 0.5).translate(0, y0, 0);
    };
    const emitted = [];
    let recording = false;
    const handlers = new Map();
    const prevShrubs = globalThis.window?.__EXTRA_SHRUBS;
    globalThis.window = { ...(globalThis.window || {}), __EXTRA_SHRUBS: [] };
    try {
      const ctx = {
        Qd: q, pts2, REC: { b: [b], a: [], l: [], w: [], r: [] },
        LK: { frame, box, cyl, ext, quad: () => [], tris: () => new THREE.BufferGeometry(), hollowParapet: () => new THREE.BoxGeometry(1, 1, 1), polyLimasan: () => new THREE.BoxGeometry(1, 1, 1) },
        LMK: { put(mat, geom, fid) { if (recording) emitted.push({ mat, geom, fid }); } },
        addDet(id, fn) { handlers.set(id, fn); },
        archSolidPBR: m => m,
        archGlassPBR: m => m,
        box, cyl, ext,
        edges: () => [], centroid: () => [319.25, -722], orient: () => ({}), insetRing: r => r,
        goldM: new THREE.MeshStandardMaterial(), lampLM: new THREE.MeshStandardMaterial(),
        lbGlow: new THREE.MeshStandardMaterial(), matAndesite: new THREE.MeshStandardMaterial(),
        matLeafD: new THREE.MeshStandardMaterial(), matLeafL: new THREE.MeshStandardMaterial(),
        matTerra: new THREE.MeshStandardMaterial(), monasMarble: new THREE.MeshStandardMaterial(),
        monasPlazaMat: new THREE.MeshStandardMaterial(), spireM: new THREE.MeshStandardMaterial(),
        stoneLM: new THREE.MeshStandardMaterial(), tileM: new THREE.MeshStandardMaterial(),
        woodLM: new THREE.MeshStandardMaterial(), w1PO: {},
        brandAtlasMat: new THREE.MeshStandardMaterial(),
        brandAtlasMeta: { kfc: [0, 0, 1, 1] },
        state: {},
      };
      initMonasRingOuterBlocks(ctx);
      const buildKfc = handlers.get('w1160795929');
      assert.ok(buildKfc, 'w1160795929 handler missing');
      recording = true;
      buildKfc({ fid: 42, ring, o: { u0: -6, u1: 6, v0: -6, v1: 6 }, cx: 319.25, cz: -722, scaleR: r => r });
    } finally {
      if (prevShrubs !== undefined) globalThis.window.__EXTRA_SHRUBS = prevShrubs;
    }

    assert.ok(emitted.length >= 90, `expected rich articulated geometry (>=90 parts), got ${emitted.length}`);
    let minY = Infinity, maxY = -Infinity;
    for (const { geom } of emitted) {
      geom.computeBoundingBox();
      const bb = geom.boundingBox;
      assert.ok(Number.isFinite(bb.min.x) && Number.isFinite(bb.max.z) && Number.isFinite(bb.min.y) && Number.isFinite(bb.max.y), 'non-finite geometry emitted');
      minY = Math.min(minY, bb.min.y);
      maxY = Math.max(maxY, bb.max.y);
      // Verify no KFC building/curb part encroaches onto any adjacent service driveway (w201183557, w674361328).
      const cx = (bb.min.x + bb.max.x) * 0.5, cz = (bb.min.z + bb.max.z) * 0.5;
      const hx = (bb.max.x - bb.min.x) * 0.5, hz = (bb.max.z - bb.min.z) * 0.5;
      if (bb.max.y > 0.0) {
        for (const [px, pz] of [[cx, cz], [bb.min.x, bb.min.z], [bb.max.x, bb.min.z], [bb.min.x, bb.max.z], [bb.max.x, bb.max.z]]) {
          const clr = roadIdx.minGroundEdgeClearance(px, pz, { maxDist: 6, driveOnly: true });
          assert.ok(clr >= 0.0, `KFC part overlaps driveway at (${px.toFixed(2)}, ${pz.toFixed(2)}), clr=${clr.toFixed(2)}, box=${hx.toFixed(1)}x${hz.toFixed(1)}`);
        }
      }
    }
    assert.ok(minY <= -0.14, `plinth must embed to <= -0.15m, got ${minY.toFixed(2)}`);
    assert.ok(maxY >= 7.7 && maxY <= 9.2, `expected 2F + parapet + HVAC height 7.7..9.2m, got ${maxY.toFixed(2)}`);
  });
}
