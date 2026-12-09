import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';

import { ParcelStore } from '../src/world/buildings/parcel-loader.js';
import { INFERRED_TYP, INFERRED_LU } from '../src/world/buildings/civic-taxonomy.js';

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    if ((zi > z) !== (zj > z)) {
      if (x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi) {
        inside = !inside;
      }
    }
  }
  return inside;
}

function ringCentroid(ring) {
  let sx = 0, sz = 0;
  for (let i = 0; i < ring.length; i++) {
    sx += ring[i][0];
    sz += ring[i][1];
  }
  return [sx / ring.length, sz / ring.length];
}

function unpackRing(flat, qd) {
  const pts = [];
  for (let i = 0; i + 1 < flat.length; i += 2) {
    pts.push([flat[i] * qd, flat[i + 1] * qd]);
  }
  return pts;
}

test('1. Overture 2026-11-18.0 gap-fill sidecar has valid schema, >= 5000 real buildings & Kebon Melati coverage', () => {
  assert.ok(fs.existsSync('public/data/overture-gapfill.json.gz'), 'public/data/overture-gapfill.json.gz must exist');
  const gf = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/overture-gapfill.json.gz')).toString('utf8'));
  assert.equal(gf.meta.release, '2026-11-18.0');
  assert.ok(Array.isArray(gf.buildings), 'gf.buildings must be an array');
  assert.ok(gf.buildings.length >= 5000, `expected >= 5000 gap-fill buildings, got ${gf.buildings.length}`);
  assert.equal(gf.buildings.length, gf.meta.added);

  const qd = gf.meta.q;
  let kebonMelatiCount = 0;
  const seenIds = new Set();

  for (const b of gf.buildings) {
    assert.equal(b.k, 'b');
    assert.match(b.id, /^ov_[0-9a-f]{10}$/, `invalid gap-fill id: ${b.id}`);
    assert.ok(!seenIds.has(b.id), `duplicate gap-fill id: ${b.id}`);
    seenIds.add(b.id);

    assert.ok(Array.isArray(b.r) && Array.isArray(b.r[0]), `missing ring for ${b.id}`);
    const flat = b.r[0];
    assert.ok(flat.length >= 6 && flat.length % 2 === 0, `invalid quantized ring length ${flat.length} for ${b.id}`);
    assert.ok(Number.isFinite(b.h) && b.h >= 2.5 && b.h <= 280, `invalid height ${b.h} for ${b.id}`);

    const ring = unpackRing(flat, qd);
    const [cx, cz] = ringCentroid(ring);
    if (cx >= -1700 && cx <= -1320 && cz >= 1740 && cz <= 2080) {
      kebonMelatiCount++;
    }
  }

  assert.ok(
    kebonMelatiCount >= 30,
    `expected >= 30 gap-fill buildings in Kebon Melati gap box, got ${kebonMelatiCount}`
  );
});

test('2. Gap-fill buildings have zero ID collisions, zero Monas/water intrusions, and zero OSM centroid overlaps', () => {
  const rawOsm = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')).toString('utf8'));
  const gf = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/overture-gapfill.json.gz')).toString('utf8'));
  const qd = rawOsm[0].q;

  const CS = 24;
  const osmIds = new Set();
  const osmBldgGrid = new Map();
  const waterGrid = new Map();

  const indexPoly = (grid, item) => {
    const gx0 = Math.floor(item.x0 / CS);
    const gx1 = Math.floor(item.x1 / CS);
    const gz0 = Math.floor(item.z0 / CS);
    const gz1 = Math.floor(item.z1 / CS);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const key = `${gx},${gz}`;
        let arr = grid.get(key);
        if (!arr) {
          arr = [];
          grid.set(key, arr);
        }
        arr.push(item);
      }
    }
  };

  for (let i = 1; i < rawOsm.length; i++) {
    const r = rawOsm[i];
    if (r.k === 'b') {
      if (r.id) osmIds.add(r.id);
      const flat = r.r?.[0];
      if (!flat || flat.length < 6) continue;
      const ring = unpackRing(flat, qd);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [x, z] of ring) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
      }
      indexPoly(osmBldgGrid, { id: r.id, ring, x0, x1, z0, z1 });
    } else if (r.k === 'a' && r.t === 'wa') {
      const flat = r.r?.[0];
      if (!flat || flat.length < 6) continue;
      const ring = unpackRing(flat, qd);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [x, z] of ring) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
      }
      indexPoly(waterGrid, { ring, x0, x1, z0, z1 });
    }
  }

  let idCollisions = 0;
  let monasHits = 0;
  let waterHits = 0;
  let osmCentroidOverlaps = 0;

  for (const b of gf.buildings) {
    if (osmIds.has(b.id)) idCollisions++;
    const ring = unpackRing(b.r[0], qd);
    const [cx, cz] = ringCentroid(ring);

    if (cx >= -380 && cx <= 380 && cz >= -380 && cz <= 380) {
      monasHits++;
    }

    const key = `${Math.floor(cx / CS)},${Math.floor(cz / CS)}`;
    const waList = waterGrid.get(key);
    if (waList) {
      for (const wa of waList) {
        if (cx >= wa.x0 && cx <= wa.x1 && cz >= wa.z0 && cz <= wa.z1 && pointInRing(cx, cz, wa.ring)) {
          waterHits++;
          break;
        }
      }
    }

    const bList = osmBldgGrid.get(key);
    if (bList) {
      for (const ob of bList) {
        if (cx >= ob.x0 && cx <= ob.x1 && cz >= ob.z0 && cz <= ob.z1 && pointInRing(cx, cz, ob.ring)) {
          osmCentroidOverlaps++;
          break;
        }
      }
    }
  }

  assert.equal(idCollisions, 0, `found ${idCollisions} ID collisions with jakpus.json.gz`);
  assert.equal(monasHits, 0, `found ${monasHits} gap-fill centroids inside Monas park`);
  assert.equal(waterHits, 0, `found ${waterHits} gap-fill centroids inside OSM water polygons`);
  assert.equal(osmCentroidOverlaps, 0, `found ${osmCentroidOverlaps} gap-fill centroids overlapping OSM buildings`);
});

test('3. Compiled JKP7 parcels-meta.json & ParcelStore include Overture gap-fill buildings with 0 collisions', () => {
  const meta = JSON.parse(fs.readFileSync('public/compiled/parcels-meta.json', 'utf8'));
  const gf = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/overture-gapfill.json.gz')).toString('utf8'));

  assert.equal(meta.parcels.collisions, 0, `expected 0 hash collisions, got ${meta.parcels.collisions}`);
  assert.ok(meta.parcels.count > 100000, `expected > 100000 compiled parcels including gap-fill, got ${meta.parcels.count}`);

  const rawBuf = zlib.gunzipSync(fs.readFileSync('public/compiled/parcels.bin.gz'));
  const ab = rawBuf.buffer.slice(rawBuf.byteOffset, rawBuf.byteOffset + rawBuf.byteLength);
  const store = new ParcelStore(ab, meta.parcels.count, meta.parcels.stride);

  const rec = {};
  let missing = 0;
  let unknownTyp = 0;
  let unknownLu = 0;
  for (const b of gf.buildings) {
    const ok = store.readInto(b.id, rec);
    if (!ok) {
      missing++;
      continue;
    }
    if (rec.inferredTyp === INFERRED_TYP.UNKNOWN) unknownTyp++;
    if (rec.inferredLu === INFERRED_LU.UNKNOWN) unknownLu++;
  }

  assert.equal(missing, 0, `${missing} gap-fill buildings missing from compiled JKP7 ParcelStore`);
  assert.equal(unknownTyp, 0, `${unknownTyp} gap-fill buildings have UNKNOWN inferredTyp`);
  assert.equal(unknownLu, 0, `${unknownLu} gap-fill buildings have UNKNOWN inferredLu`);
});
