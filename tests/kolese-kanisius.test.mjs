import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

import {
  KOLESE_KANISIUS_CURATION,
  KANISIUS_ORIGIN,
  KANISIUS_YAW,
  initKoleseKanisius,
} from '../src/world/landmarks/kolese-kanisius.js';
import { KEBON_SIRIH_HOTELS_CURATION } from '../src/world/landmarks/kebon-sirih-hotels.js';
import { evaluateRegionalSuppression } from '../src/world/arch/zone-policy.js';

const ROOT = process.cwd();
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const EXPECTED_IDS = [
  'w485291148',
  'w155108683',
  'w485291147',
  'w485291143',
  'w485291145',
  'w485291144',
  'w485291150',
];

const SUPPRESSED_OV_IDS = [
  'ov_093ff9f504',
  'ov_0b81009f18',
  'ov_280485ec5f',
  'ov_48c25139cd',
  'ov_4cd64caaee',
  'ov_6c93590e1a',
  'ov_a6e643b05b',
];

test('1. All 7 Kolese Kanisius footprints are owned in KOLESE_KANISIUS_CURATION & re-exported in KEBON_SIRIH_HOTELS_CURATION', () => {
  for (const id of EXPECTED_IDS) {
    assert.ok(KOLESE_KANISIUS_CURATION[id], `missing ${id} in KOLESE_KANISIUS_CURATION`);
    assert.equal(KOLESE_KANISIUS_CURATION[id].own, true, `${id} must have own: true`);
    assert.ok(KEBON_SIRIH_HOTELS_CURATION[id], `missing ${id} in KEBON_SIRIH_HOTELS_CURATION`);
    assert.equal(KEBON_SIRIH_HOTELS_CURATION[id].own, true, `${id} must be re-exported with own: true`);
  }
});

test('2. All 7 bogus synthetic courtyard ov_* blobs are suppressed in regional-suppress.json', () => {
  const reg = JSON.parse(read('src/world/buildings/regional-suppress.json'));
  const supSet = new Set(reg.suppressIds || []);
  for (const id of SUPPRESSED_OV_IDS) {
    assert.equal(supSet.has(id), true, `missing ${id} in regional-suppress.json suppressIds`);
    const res = evaluateRegionalSuppression({ id, ovId: 'x' }, 760, 230, 40, { devIds: null });
    assert.equal(res.suppressed, true, `${id} must be suppressed by evaluateRegionalSuppression`);
  }
});

test('3. kolese-kanisius.js obeys zero Math.random(), zero patch(), and zero THREE.Mesh spam', () => {
  const src = read('src/world/landmarks/kolese-kanisius.js')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
  assert.equal(/\bMath\.random\s*\(/.test(src), false, 'kolese-kanisius.js must not use Math.random()');
  assert.equal(/\bpatch\s*\(/.test(src), false, 'kolese-kanisius.js must not add new patch() shader keys');
  assert.equal(/new\s+THREE\.Mesh\s*\(/.test(src), false, 'kolese-kanisius.js must batch through LMK.put');
});

test('4. initKoleseKanisius builds finite geometry for all 7 IDs, keeps central courtyard open & registers sterile zones/trees', () => {
  const frame = (cx, cz, a) => {
    const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
    return {
      cx, cz, a, u, v, ry: -a,
      P: (du, dv) => [cx + u[0] * du + v[0] * dv, cz + u[1] * du + v[1] * dv],
    };
  };
  const box = (fr, du, dv, y0, lu, h, lv) => {
    const [x, z] = fr.P(du, dv);
    return new THREE.BoxGeometry(lu, h, lv).rotateY(fr.ry).translate(x, y0 + h * 0.5, z);
  };
  const cyl = (x, z, y0, h, r0, r1, seg = 12) =>
    new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y0 + h * 0.5, z);
  const hollowParapet = (ring, y0, h, t) =>
    new THREE.BoxGeometry(10, h, 10).translate(ring[0][0], y0 + h * 0.5, ring[0][1]);

  const puts = [];
  const FT = EXPECTED_IDS.map(id => ({ rec: { id } }));
  const mockCtx = {
    FT,
    LK: { frame, hollowParapet },
    LMK: {
      put(mat, geo, fid) {
        assert.ok(geo?.attributes?.position, 'geometry must have position attribute');
        const arr = geo.attributes.position.array;
        for (let i = 0; i < arr.length; i++) {
          assert.ok(Number.isFinite(arr[i]), `non-finite vertex in fid=${fid}`);
        }
        puts.push({ mat, geo, fid });
      },
    },
    archGlassPBR: m => m,
    archSolidPBR: m => m,
    box,
    cyl,
    matDarkCharc: new THREE.MeshStandardMaterial(),
    matWhiteClean: new THREE.MeshStandardMaterial(),
    stoneLM: () => new THREE.MeshStandardMaterial(),
    w1PO: {},
    CUSTOM_STERILE_RECTS: [],
    state: { EXTRA_TREES: [] },
  };

  initKoleseKanisius(mockCtx);
  assert.ok(puts.length >= 250, `expected >= 250 batched LMK.put parts, got ${puts.length}`);
  const fidsBuilt = new Set(puts.map(p => p.fid));
  for (let i = 0; i < EXPECTED_IDS.length; i++) {
    assert.equal(fidsBuilt.has(i), true, `expected geometry emitted for ${EXPECTED_IDS[i]}`);
  }

  // Zero high roof geometry (`y > 10.5`) bridging across the historic w485291148 open courtyard gap
  // between Aula (u=49.0) and Gedung Santo Ignatius (u=75.9) inside v ∈ [18, 56]
  const uDir = [Math.cos(KANISIUS_YAW), Math.sin(KANISIUS_YAW)];
  const vDir = [-uDir[1], uDir[0]];
  let courtyardRoofHits = 0;
  for (const { geo, fid } of puts) {
    if (fid !== 0) continue; // w485291148
    const pos = geo.attributes.position;
    let cx = 0, cz = 0, maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      cx += pos.getX(i); cz += pos.getZ(i);
      if (pos.getY(i) > maxY) maxY = pos.getY(i);
    }
    cx /= Math.max(1, pos.count); cz /= Math.max(1, pos.count);
    const cu = (cx - KANISIUS_ORIGIN[0]) * uDir[0] + (cz - KANISIUS_ORIGIN[1]) * uDir[1];
    const cv = (cx - KANISIUS_ORIGIN[0]) * vDir[0] + (cz - KANISIUS_ORIGIN[1]) * vDir[1];
    if (cu > 22 && cu < 74 && cv > 18 && cv < 56 && maxY > 10.5) {
      courtyardRoofHits++;
    }
  }
  assert.equal(courtyardRoofHits, 0, 'w485291148 must NOT cap the open courtyard with a giant roof!');

  assert.equal(mockCtx.CUSTOM_STERILE_RECTS.length, 3, 'expected 3 sterile exclusions (soccer, basketball, forecourt)');
  assert.equal(mockCtx.state.EXTRA_TREES.length, 10, 'expected 10 curated shade trees');
});
