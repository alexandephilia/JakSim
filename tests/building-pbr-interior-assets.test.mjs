import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function readWebpInfo(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', `missing RIFF header in ${filePath}`);
  assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', `missing WEBP signature in ${filePath}`);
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
  if (chunk === 'VP8L') {
    assert.equal(buf[20], 0x2f, `invalid VP8L magic byte in ${filePath}`);
    const bits = buf.readUInt32LE(21);
    return {
      chunk,
      hasAlpha: ((bits >>> 28) & 1) === 1,
      width: (bits & 0x3fff) + 1,
      height: ((bits >>> 14) & 0x3fff) + 1,
      bytes: buf.length,
    };
  }
  throw new Error(`Unexpected WebP chunk ${chunk} in ${filePath}`);
}

const isPOT = (n) => n > 0 && (n & (n - 1)) === 0;

test('Nano Banana 3 building interior atlas and lossless PBR WebP maps meet POT, format, and size invariants', () => {
  const interiorPath = path.join(ROOT, 'public/assets/buildings/interior-room-atlas.webp');
  const wallPath = path.join(ROOT, 'public/assets/buildings/wall-pbr.webp');
  const roofPath = path.join(ROOT, 'public/assets/buildings/roof-tile-pbr.webp');

  for (const fp of [interiorPath, wallPath, roofPath]) {
    assert.ok(fs.existsSync(fp), `missing asset: ${fp}`);
  }

  const interior = readWebpInfo(interiorPath);
  assert.equal(interior.width, 1024);
  assert.equal(interior.height, 1024);
  assert.ok(isPOT(interior.width) && isPOT(interior.height));
  assert.ok(interior.bytes > 20 * 1024 && interior.bytes < 450 * 1024, `interior atlas size out of budget: ${interior.bytes}`);

  const wall = readWebpInfo(wallPath);
  assert.equal(wall.chunk, 'VP8L', 'wall-pbr.webp must be lossless VP8L to preserve packed RGBA PBR channels');
  assert.equal(wall.hasAlpha, true, 'wall-pbr.webp must carry packed roughness alpha channel');
  assert.equal(wall.width, 1024);
  assert.equal(wall.height, 1024);
  assert.ok(isPOT(wall.width) && isPOT(wall.height));
  assert.ok(wall.bytes > 80 * 1024 && wall.bytes <= 1600 * 1024, `wall-pbr size out of budget: ${wall.bytes}`);

  const roof = readWebpInfo(roofPath);
  assert.equal(roof.chunk, 'VP8L', 'roof-tile-pbr.webp must be lossless VP8L to preserve packed RGBA PBR channels');
  assert.equal(roof.hasAlpha, true, 'roof-tile-pbr.webp must carry packed roughness alpha channel');
  assert.equal(roof.width, 1024);
  assert.equal(roof.height, 1024);
  assert.ok(isPOT(roof.width) && isPOT(roof.height));
  assert.ok(roof.bytes > 80 * 1024 && roof.bytes <= 1600 * 1024, `roof-tile-pbr size out of budget: ${roof.bytes}`);
});

test('Static asset manifest and Service Worker route building atlases via content-addressed immutable cache', () => {
  const vite = read('vite.config.js');
  assert.match(vite, /publicDir,\s*'assets\/buildings'/);
  assert.match(vite, /addAsset\(`assets\/buildings\/\$\{name\}`,\s*path\.join\(bldgDir,\s*name\),\s*'buildings'\)/);
  assert.match(vite, /rmForce\('assets\/buildings'\)/);

  const sw = read('public/sw.js');
  assert.match(sw, /!pathname\.startsWith\('\/assets\/buildings\/'\)/);
});

test('renderer.js upgrades building atlases non-blocking via ImageBitmap with exact colorSpace, wrap, and zero new samplers/keys', () => {
  const ren = read('src/engine/renderer.js');
  assert.match(ren, /import \{ assetManager \} from '\.\.\/core\/asset-manager\.js';/);
  assert.match(ren, /await \(assetManager\.manifestPromise \|\| assetManager\.init\(/);
  assert.match(ren, /!\/\\\.invalid\$\/i\.test\(location\.hostname\)/);
  assert.match(ren, /loadBmpTex\('assets\/buildings\/wall-pbr\.webp',\s*\{\s*srgb:\s*false,\s*repeat:\s*false,\s*flipY:\s*false/);
  assert.match(ren, /loadBmpTex\('assets\/buildings\/roof-tile-pbr\.webp',\s*\{\s*srgb:\s*false,\s*repeat:\s*false,\s*flipY:\s*false/);
  assert.match(ren, /loadBmpTex\('assets\/buildings\/interior-room-atlas\.webp',\s*\{\s*srgb:\s*true,\s*repeat:\s*false,\s*flipY:\s*true/);
  assert.match(ren, /tex\.colorSpace = srgb \? THREE\.SRGBColorSpace : THREE\.NoColorSpace/);
  assert.match(ren, /tex\.wrapS = tex\.wrapT = repeat \? THREE\.RepeatWrapping : THREE\.ClampToEdgeWrapping/);
  assert.match(ren, /if \(prev && prev !== tex\) prev\.dispose\?\.\(\)/);
  assert.match(ren, /ctx\.state\.bldgAtlasLoaded = \{ wall: false, roof: false, interior: false \}/);
  assert.match(ren, /float _fixGlow = smoothstep\(0\.76, 0\.95, dot\(roomRgb,/);
  assert.match(ren, /selfEmit \+= lampC \* _fixGlow \* clamp\(lit \* 0\.42, 0\.0, 0\.80\) \* lodMid \* _hasOcc;/);
  assert.doesNotMatch(ren, /console\.error\('\[BLDG ATLAS/);
  assert.doesNotMatch(ren, /patch\([^)]*'bldgAtlas/i);
});

test('building-mat.js drops redundant wp3 tap and grime/splash vnoise while preserving canonical albedo contract', () => {
  const bm = read('src/world/buildings/building-mat.js');
  assert.doesNotMatch(bm, /\bwp3\b/);
  assert.doesNotMatch(bm, /vnoise\(_gpW\)/);
  assert.doesNotMatch(bm, /vnoise\(vec2\(vUvW\.x \* 0\.55,\s*seed \* 2\.1\)\)/);
  assert.match(bm, /bldWallBase\(vInfo, vMeta\.z, vWPos, bWin\)/);
  assert.match(bm, /bldRoofSurf\(/);
  assert.match(bm, /\(1\.0 - wp1\.r\) \* 0\.58 \+ wp1\.a \* 0\.42/);
  assert.match(bm, /isRoof > 1\.5 \? 0\.095 : \(isRoof > 0\.5 \? 0\.072 : 0\.088\)/);
  assert.match(bm, /1\.0 - smoothstep\(0\.06, 0\.22, _fwBump\)/);
  const tk = read('src/world/landmarks/toolkit.js');
  assert.match(tk, /float _asBk = 0\.034 \* _asDet/);
});

test('2x2 PBR atlas samplers are fragment-only and zero raw texture2D(uWallPBR|uTilePBR) calls remain in src/', () => {
  const ren = read('src/engine/renderer.js');
  const commonStart = ren.indexOf('const GLSL_COMMON = `');
  const fragStart = ren.indexOf('const GLSL_FRAG = `');
  const fragEnd = ren.indexOf('const GLSL_VERT_SLIM = `');
  assert.ok(commonStart > 0 && fragStart > commonStart && fragEnd > fragStart);
  const glslCommon = ren.slice(commonStart, fragStart);
  const glslFrag = ren.slice(fragStart, fragEnd);
  assert.doesNotMatch(glslCommon, /\bsample(Wall|Tile)PBR\(/, 'dFdx/dFdy atlas samplers must never live in GLSL_COMMON');
  assert.match(glslFrag, /vec4 sampleWallPBR\(vec2 uv, float cell\)/);
  assert.match(glslFrag, /vec4 sampleTilePBR\(vec2 uv, float cell\)/);

  const hits = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (/\.(js|mjs)$/.test(ent.name)) {
        const txt = fs.readFileSync(full, 'utf8');
        if (/texture2D\(\s*u(Wall|Tile)PBR\b/.test(txt)) hits.push(path.relative(ROOT, full));
      }
    }
  };
  walk(path.join(ROOT, 'src'));
  assert.deepEqual(hits, [], `raw 2x2 atlas texture2D reads would render 4-panel collages: ${hits.join(', ')}`);
});
