import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { SPEC_CR, SPEC_H } from '../src/world/vegetation/tree-clearance.js';

const ROOT = process.cwd();
const TREES_FILE = path.join(ROOT, 'src/world/vegetation/trees-wind-bakes.js');
const ATLAS_FILE = path.join(ROOT, 'public/assets/vegetation/foliage-atlas.webp');
const VITE_CFG = path.join(ROOT, 'vite.config.js');
const SW_FILE = path.join(ROOT, 'public/sw.js');

function loadTreeGenerators() {
  const src = fs.readFileSync(TREES_FILE, 'utf8');
  const i0 = src.indexOf('const ATLAS_N =');
  const i1 = src.indexOf('const leafAtlas =');
  const i2 = src.indexOf('const SPEC =');
  const i3 = src.indexOf('const treeWind = ctx.treeWind = createTreeWind();');
  assert.ok(i0 > 0 && i1 > i0 && i2 > i1 && i3 > i2, 'Expected ATLAS_N, leafAtlas, SPEC, and treeWind markers');
  const code = `
    const mulberry = (a) => () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const CFG = { atlas: 128, mobileLite: false };
    const renderer = { capabilities: { maxTextureSize: 4096 } };
    ${src.slice(i0, i1)}
    ${src.slice(i2, i3)}
    return { ATLAS_N, ATLAS_COLS, ATLAS_ROWS, SPEC, genTree };
  `;
  return new Function('THREE', code)(THREE);
}

test('3-family Jakarta tree taxonomy backs all 16 species with valid 4x4 atlas cells', () => {
  const { ATLAS_N, ATLAS_COLS, ATLAS_ROWS, SPEC } = loadTreeGenerators();
  assert.equal(ATLAS_N, 16);
  assert.equal(ATLAS_COLS, 4);
  assert.equal(ATLAS_ROWS, 4);
  assert.equal(SPEC.length, 16);
  assert.equal(SPEC_CR.length, 16);
  assert.equal(SPEC_H.length, 16);

  const validFamilies = new Set(['broadleaf', 'boulevard', 'palm']);
  const seenFamilies = new Set();
  for (let i = 0; i < SPEC.length; i++) {
    const s = SPEC[i];
    assert.ok(validFamilies.has(s.family), `Species ${s.name} has unknown family ${s.family}`);
    seenFamilies.add(s.family);
    assert.ok(Number.isInteger(s.cell) && s.cell >= 0 && s.cell < ATLAS_N, `Species ${s.name} cell out of range: ${s.cell}`);
    assert.equal(s.cr, SPEC_CR[i], `Species ${s.name} crown radius must match tree-clearance.js SPEC_CR[${i}]`);
    assert.equal(s.H, SPEC_H[i], `Species ${s.name} height must match tree-clearance.js SPEC_H[${i}]`);
  }
  assert.equal(seenFamilies.size, 3, 'All 3 consolidated tree families must be used');
});

test('low-poly triangle budgets hold strictly across all 16 species for LOD1 and LOD2', () => {
  const { SPEC, genTree } = loadTreeGenerators();
  let sumL1 = 0, sumL2 = 0, maxL1 = 0, maxL2 = 0;

  for (let i = 0; i < SPEC.length; i++) {
    const s = SPEC[i];
    const g1 = genTree(s, 100 + i * 7, 1);
    const g2 = genTree(s, 100 + i * 7, 2);
    assert.ok(g1.wood && g1.leaf, `${s.name} LOD1 must emit separate wood and leaf geometries`);
    assert.ok(g2.wood && g2.leaf, `${s.name} LOD2 must emit separate wood and leaf geometries`);

    const t1 = g1.wood.index.count / 3 + g1.leaf.index.count / 3;
    const t2 = g2.wood.index.count / 3 + g2.leaf.index.count / 3;
    assert.ok(t2 < t1, `${s.name} LOD2 (${t2}) must use fewer triangles than LOD1 (${t1})`);
    assert.ok(t1 <= 82, `${s.name} LOD1 (${t1} tris) exceeded 82-tri cap`);
    assert.ok(t2 <= 40, `${s.name} LOD2 (${t2} tris) exceeded 40-tri cap`);
    if (s.name === 'ketapang_tier') {
      assert.ok(t1 <= 76, `ketapang_tier LOD1 (${t1} tris) must stay <= 76 tris (was 308)`);
    }
    sumL1 += t1;
    sumL2 += t2;
    if (t1 > maxL1) maxL1 = t1;
    if (t2 > maxL2) maxL2 = t2;
  }

  assert.ok(sumL1 / SPEC.length <= 66, `Average LOD1 tris ${(sumL1 / SPEC.length).toFixed(1)} exceeded 66`);
  assert.ok(sumL2 / SPEC.length <= 32, `Average LOD2 tris ${(sumL2 / SPEC.length).toFixed(1)} exceeded 32`);
  assert.ok(maxL1 <= 82 && maxL2 <= 40);
});

test('all 16 species stay inside clearance envelopes and preserve wind/blast/UV contracts', () => {
  const { SPEC, genTree } = loadTreeGenerators();
  for (let i = 0; i < SPEC.length; i++) {
    const s = SPEC[i];
    const rLim = SPEC_CR[i] * 1.16;
    const hLim = SPEC_H[i] * 1.15;
    for (const lod of [1, 2]) {
      for (let sd = 0; sd < 5; sd++) {
        const g = genTree(s, 100 + i * 7 + sd * 31 + lod, lod);
        let maxR = 0, maxY = -Infinity;
        let minRootPh = Infinity, minLeafPh = Infinity;
        for (const [kind, geo] of [['wood', g.wood], ['leaf', g.leaf]]) {
          const pos = geo.attributes.position;
          const nrm = geo.attributes.normal;
          const uv = geo.attributes.uv;
          const ph = geo.attributes.aPh;
          const lf = geo.attributes.aLeaf;
          for (let j = 0; j < pos.count; j++) {
            const x = pos.getX(j), y = pos.getY(j), z = pos.getZ(j);
            assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), `${s.name} L${lod} non-finite pos`);
            assert.ok(Number.isFinite(nrm.getX(j)) && Number.isFinite(nrm.getY(j)) && Number.isFinite(nrm.getZ(j)), `${s.name} L${lod} non-finite normal`);
            const r = Math.hypot(x, z);
            if (r > maxR) maxR = r;
            if (y > maxY) maxY = y;
            if (kind === 'wood' && y <= 0.15) minRootPh = Math.min(minRootPh, ph.getX(j));
            if (kind === 'leaf') {
              minLeafPh = Math.min(minLeafPh, ph.getX(j));
              const u = uv.getX(j), v = uv.getY(j);
              assert.ok(u >= -1e-4 && u <= 1.0001 && v >= -1e-4 && v <= 1.0001, `${s.name} L${lod} UV out of [0,1]: ${u},${v}`);
              if (s.name === 'palem' || s.name === 'pisang') {
                assert.equal(lf.getW(j), -2, `${s.name} leaf vertices must carry palm droop sentinel aLeaf.w = -2`);
              }
            }
          }
        }
        assert.ok(maxR <= rLim, `${s.name} L${lod} seed ${sd} radius ${maxR.toFixed(2)} exceeded ${rLim.toFixed(2)}`);
        assert.ok(maxY <= hLim, `${s.name} L${lod} seed ${sd} height ${maxY.toFixed(2)} exceeded ${hLim.toFixed(2)}`);
        assert.equal(minRootPh, 0, `${s.name} L${lod} trunk root must stay anchored with aPh.x = 0`);
        assert.ok(minLeafPh > 0, `${s.name} L${lod} leaf cards must carry aPh.x > 0 for blast leaf-stripping`);
      }
    }
  }
});

test('Nano Banana 1024x1024 WebP foliage atlas exists and is wired into content-addressed manifest and SW', () => {
  assert.ok(fs.existsSync(ATLAS_FILE), 'public/assets/vegetation/foliage-atlas.webp must exist');
  const buf = fs.readFileSync(ATLAS_FILE);
  assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', 'foliage-atlas.webp must be a RIFF container');
  assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', 'foliage-atlas.webp must be WebP');
  assert.equal(buf.subarray(12, 16).toString('ascii'), 'VP8X', 'foliage-atlas.webp must be extended WebP with alpha');
  const flags = buf[20];
  assert.ok((flags & 0x10) !== 0, 'foliage-atlas.webp must carry an alpha channel');
  const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
  const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
  assert.equal(width, 1024, `Expected 1024px atlas width, got ${width}`);
  assert.equal(height, 1024, `Expected 1024px atlas height, got ${height}`);
  assert.ok(buf.length > 50_000 && buf.length < 1_000_000, `Unexpected atlas file size: ${buf.length} bytes`);

  const viteSrc = fs.readFileSync(VITE_CFG, 'utf8');
  assert.match(viteSrc, /assets\/vegetation/, 'vite.config.js must hash public/assets/vegetation into static manifest');
  assert.match(viteSrc, /rmForce\('assets\/vegetation'\)/, 'vite.config.js must prune unhashed dist/assets/vegetation');

  const swSrc = fs.readFileSync(SW_FILE, 'utf8');
  assert.match(swSrc, /\/assets\/vegetation\//, 'public/sw.js must keep unhashed /assets/vegetation/ out of immutable non-static cache');

  const treesSrc = fs.readFileSync(TREES_FILE, 'utf8');
  assert.match(treesSrc, /assetManager\.resolveUrl\('assets\/vegetation\/foliage-atlas\.webp'\)/, 'trees-wind-bakes.js must load foliage-atlas.webp via assetManager.resolveUrl');
  assert.match(treesSrc, /function addVolLobe\(/, 'trees-wind-bakes.js must use orthogonal XYZ 3-plane addVolLobe to eliminate flat/edge-on trees');
  assert.match(treesSrc, /bindLeafAtlasMat/, 'trees-wind-bakes.js must export bindLeafAtlasMat for shared shrub atlas hot-swap');

  const furnSrc = fs.readFileSync(path.join(ROOT, 'src/world/streetscape/street-furniture.js'), 'utf8');
  assert.doesNotMatch(furnSrc, /cell\s*\/\s*ATLAS_N/, 'street-furniture.js must not use legacy 1D strip cell / ATLAS_N UVs');
  assert.match(furnSrc, /const cols = 4, rows = 4, col = cell & 3, row = cell >> 2/, 'street-furniture.js must map shrubs onto the 4x4 botanical atlas');
  assert.match(furnSrc, /bindShrubFloralMat\(ctx, shrubMat\)/, 'street-furniture.js must register shrubMat with bindShrubFloralMat');
  assert.match(furnSrc, /bindShrubFloralMat\(ctx, shrubDepthMat\)/, 'street-furniture.js must register shrubDepthMat with bindShrubFloralMat');
});
