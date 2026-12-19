import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  getFloralMats,
  makeBotanicalBushGeo,
  makeFlowerBedGeo,
  makeFloristBucketGeo,
  putKaranganBunga,
} from '../src/world/vegetation/floral-props.js';

const ROOT = process.cwd();
const SHRUB_ATLAS = path.join(ROOT, 'public/assets/vegetation/shrub-floral-atlas.webp');
const KB_ATLAS = path.join(ROOT, 'public/assets/vegetation/karangan-bunga-atlas.webp');
const FLORAL_MOD = path.join(ROOT, 'src/world/vegetation/floral-props.js');

function readWebpInfo(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP');
  const chunk = buf.subarray(12, 16).toString('ascii');
  if (chunk === 'VP8X') {
    return {
      chunk,
      hasAlpha: (buf[20] & 0x10) !== 0,
      width: 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16)),
      height: 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16)),
      bytes: buf.length,
    };
  }
  if (chunk === 'VP8 ') {
    return {
      chunk,
      hasAlpha: false,
      width: buf.readUInt16LE(26) & 0x3fff,
      height: buf.readUInt16LE(28) & 0x3fff,
      bytes: buf.length,
    };
  }
  throw new Error(`Unexpected WebP chunk ${chunk} in ${filePath}`);
}

function assertValidGeo(geo, label) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  const col = geo.attributes.color;
  assert.ok(pos && pos.count >= 6, `${label} must emit geometry vertices`);
  assert.equal(pos.count, nrm.count);
  assert.equal(pos.count, uv.count);
  assert.equal(pos.count, col.count);
  for (let i = 0; i < pos.count; i++) {
    assert.ok(Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i)), `${label} non-finite pos`);
    const ny = nrm.getY(i);
    assert.ok(Number.isFinite(ny) && ny > 0.05, `${label} normal must bias upward (got ${ny})`);
    const u = uv.getX(i), v = uv.getY(i);
    assert.ok(u >= -1e-4 && u <= 1.0001 && v >= -1e-4 && v <= 1.0001, `${label} UV out of [0,1]: ${u},${v}`);
  }
}

test('Nano Banana 3 shrub-floral and karangan-bunga WebP atlases exist at 1024x1024', () => {
  assert.ok(fs.existsSync(SHRUB_ATLAS), 'shrub-floral-atlas.webp must exist');
  const s = readWebpInfo(SHRUB_ATLAS);
  assert.equal(s.width, 1024);
  assert.equal(s.height, 1024);
  assert.equal(s.hasAlpha, true, 'shrub-floral-atlas.webp must carry an alpha channel');
  assert.ok(s.bytes > 50_000 && s.bytes < 900_000, `Unexpected shrub atlas size ${s.bytes}`);

  assert.ok(fs.existsSync(KB_ATLAS), 'karangan-bunga-atlas.webp must exist');
  const kb = readWebpInfo(KB_ATLAS);
  assert.equal(kb.width, 1024);
  assert.equal(kb.height, 1024);
  assert.ok(kb.bytes > 50_000 && kb.bytes < 900_000, `Unexpected karangan atlas size ${kb.bytes}`);
});

test('floral-props builders are deterministic, finite, UV-clamped, and reuse canonical shader key', () => {
  const src = fs.readFileSync(FLORAL_MOD, 'utf8');
  assert.doesNotMatch(src, /Math\.random\s*\(/, 'floral-props.js must stay 100% deterministic');
  assert.match(src, /patchFn\(bushMat,\s*'plainMatteM'/, 'bushMat must reuse canonical plainMatteM shader key');
  assert.match(src, /patchFn\(karanganMat,\s*'plainMatteM'/, 'karanganMat must reuse canonical plainMatteM shader key');

  const fp = { u: [1, 0], v: [0, 1], P: (u, v) => [10 + u, 20 + v] };
  assertValidGeo(makeBotanicalBushGeo(0, 0.2, 0, 0.65, 0.95, 0, 4, 7), 'bush');
  assertValidGeo(makeFlowerBedGeo(fp, 0, 0, 0.24, 10.0, 2.6, 0, [4, 5], 19), 'flowerbed');
  assertValidGeo(makeFloristBucketGeo(fp, 0, 0, 0.5, 12, 5), 'floristBucket');

  const calls = [];
  const patchKeys = [];
  const mockCtx = {
    LK: { frame: (x, z, a) => ({ u: [Math.cos(a), Math.sin(a)], v: [-Math.sin(a), Math.cos(a)], P: (u, v) => [x + u, z + v] }) },
    patch: (mat, key) => { patchKeys.push(key); return mat; },
    hoverable: () => {},
  };
  const mockLMK = { put: (mat, geo) => calls.push({ mat, geo }) };
  const mats = getFloralMats(mockCtx);
  assert.ok(patchKeys.every(k => k === 'plainMatteM'), `Unexpected patch keys: ${patchKeys}`);
  for (let v = 0; v < 4; v++) {
    putKaranganBunga(mockCtx, mockLMK, fp, v * 2.5, 0, 0.1, v, -1);
  }
  const kbFaces = calls.filter(c => c.mat === mats.karanganMat);
  assert.equal(kbFaces.length, 4, 'All 4 Karangan Bunga boards must emit textured front faces');
  const kbSwags = calls.filter(c => c.mat === mats.bushMat);
  assert.equal(kbSwags.length, 4, 'All 4 Karangan Bunga boards must emit 3D floral crest swags');
  for (const c of kbFaces) {
    const uv = c.geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      assert.ok(uv.getX(i) >= 0 && uv.getX(i) <= 1 && uv.getY(i) >= 0 && uv.getY(i) <= 1);
    }
  }
});

test('street-furniture and upgraded landmark modules no longer use primitive bush balls or flower boxes', () => {
  const furn = fs.readFileSync(path.join(ROOT, 'src/world/streetscape/street-furniture.js'), 'utf8');
  assert.match(furn, /bindShrubFloralMat\(ctx, shrubMat\)/);
  assert.match(furn, /bindShrubFloralMat\(ctx, shrubDepthMat\)/);
  assert.match(furn, /key:\s*'shrub',\s*geo:\s*U\.shrub,\s*mat:\s*shrubMat,\s*dmat:\s*shrubDepthMat,\s*minZ:\s*1\.35/);

  const jup = fs.readFileSync(path.join(ROOT, 'src/world/landmarks/jakarta-urban-props.js'), 'utf8');
  assert.match(jup, /makeFlowerBedGeo/);

  const lots = fs.readFileSync(path.join(ROOT, 'src/world/landmarks/street-lots.js'), 'utf8');
  assert.doesNotMatch(lots, /new THREE\.OctahedronGeometry\(r \+ 0\.08/);
  assert.doesNotMatch(lots, /new THREE\.IcosahedronGeometry\(0\.42/);
  assert.match(lots, /makeBotanicalBushGeo/);

  const suryo = fs.readFileSync(path.join(ROOT, 'src/world/landmarks/suryopranoto-corridor.js'), 'utf8');
  assert.doesNotMatch(suryo, /suryoBloom/);
  assert.match(suryo, /makeFloristBucketGeo/);
  assert.match(suryo, /putKaranganBunga/);

  const monas = fs.readFileSync(path.join(ROOT, 'src/world/landmarks/monas-merdeka-corridors.js'), 'utf8');
  assert.doesNotMatch(monas, /new THREE\.SphereGeometry\(0\.60, 8, 6\)/);
  assert.doesNotMatch(monas, /new THREE\.SphereGeometry\(0\.46, 7, 6\)/);
  assert.match(monas, /makeBotanicalBushGeo/);

  const ms = fs.readFileSync(path.join(ROOT, 'src/world/landmarks/merdeka-selatan-civic.js'), 'utf8');
  assert.doesNotMatch(ms, /const bush =.*SphereGeometry/);
  assert.match(ms, /makeBotanicalBushGeo/);
});
