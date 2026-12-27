#!/usr/bin/env node
// Snapshot of the DKI Jakarta RDTR operational zoning layer (planning intent, not built use).
// Network only here; compile-parcels reads the frozen snapshot so builds stay deterministic.
import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { applyGambirSource } from './world-compiler/gambir-source.mjs';

const SERVICE = 'https://tataruang.jakarta.go.id/server/rest/services/peta_operasional/Peta_Ops_V2_View/FeatureServer/3';
const OUT = 'data/rdtr/rdtr-zoning.json.gz';
const NORTH_OUT = 'data/rdtr/rdtr-gambir-north.json.gz';
const northOnly = process.argv.includes('--north');
const base = northOnly ? JSON.parse(zlib.gunzipSync(fs.readFileSync(OUT))) : null;
const FIELDS = ['OBJECTID', 'SUB_ZONA', 'ZONA', 'KDB', 'KLB', 'KB', 'KDH', 'ID_SUBBLOK', 'LAST_EDITED_DATE'];
const PAGE = 500;
const MARGIN_DEG = 0.002;

function worldBbox() {
  let lon0 = Infinity, lon1 = -Infinity, lat0 = Infinity, lat1 = -Infinity;
  for (const file of ['public/data/jakpus.json.gz', 'public/data/jakpus-canonical.json.gz']) {
    if (!fs.existsSync(file)) continue;
    const payload = zlib.gunzipSync(fs.readFileSync(file));
    const rows = JSON.parse(payload);
    const suffix = file.includes('-canonical') ? 'canonical' : 'core';
    const north = `public/data/gambir-north-${suffix}.json.gz`;
    if (fs.existsSync(north)) applyGambirSource(rows, JSON.parse(zlib.gunzipSync(fs.readFileSync(north))), crypto.createHash('sha256').update(payload).digest('hex'));
    const [LON0, LAT0, KX, KZ] = rows[0].o;
    const Qd = rows[0].q;
    for (const r of rows) {
      if (r.k !== 'b' || !r.r?.[0]) continue;
      const f = r.r[0];
      for (let i = 0; i < f.length; i += 2) {
        const lon = (f[i] * Qd) / KX + LON0;
        const lat = -(f[i + 1] * Qd) / KZ + LAT0;
        if (lon < lon0) lon0 = lon; if (lon > lon1) lon1 = lon;
        if (lat < lat0) lat0 = lat; if (lat > lat1) lat1 = lat;
      }
    }
  }
  if (!Number.isFinite(lon0)) throw new Error('No world data to derive bbox');
  return [lon0 - MARGIN_DEG, lat0 - MARGIN_DEG, lon1 + MARGIN_DEG, lat1 + MARGIN_DEG].map(v => +v.toFixed(5));
}

async function query(params) {
  const body = new URLSearchParams({ f: 'json', ...params });
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(`${SERVICE}/query`, { method: 'POST', body, signal: AbortSignal.timeout(90_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.error) throw new Error(`${json.error.code} ${json.error.message}`);
      return json;
    } catch (err) {
      if (attempt === 4) throw err;
      await new Promise(r => setTimeout(r, 1500 * attempt));
    }
  }
}

const num = v => (v === null || v === undefined || v === '' || !Number.isFinite(+v)) ? null : +v;

const bounds = worldBbox();
// Fill the northern data gap without refreshing/replacing the frozen base across Jakarta.
// A small overlap measures whether the service still uses the same IDs across the two snapshots.
const bbox = northOnly ? [bounds[0], +(base.meta.bbox[3] - 0.00015).toFixed(5), bounds[2], bounds[3]] : bounds;
const spatial = {
  where: 'SUB_ZONA IS NOT NULL',
  geometry: bbox.join(','),
  geometryType: 'esriGeometryEnvelope',
  inSR: '4326',
  spatialRel: 'esriSpatialRelIntersects',
};
const { objectIds } = await query({ ...spatial, returnIdsOnly: 'true' });
const allIds = [...new Set(objectIds || [])].sort((x, y) => x - y);
const count = allIds.length;
console.log(`[fetch-rdtr] bbox=${bbox.join(',')} expected=${count}`);

const features = [];
const skipped = { noGeometry: 0, blankSubzona: 0 };
for (let i = 0; i < count; i += PAGE) {
  const batch = allIds.slice(i, i + PAGE);
  const page = await query({
    objectIds: batch.join(','),
    outFields: FIELDS.join(','),
    returnGeometry: 'true',
    outSR: '4326',
    geometryPrecision: '6',
    maxAllowableOffset: '0.000004',
  });
  const got = page.features || [];
  if (got.length !== batch.length) throw new Error(`Batch at ${i}: asked ${batch.length}, got ${got.length}`);
  for (const f of got) {
    const a = f.attributes;
    const rings = f.geometry?.rings;
    if (!rings?.length) { skipped.noGeometry++; continue; }
    if (!String(a.SUB_ZONA || '').trim()) { skipped.blankSubzona++; continue; }
    features.push({
      id: a.OBJECTID,
      z: String(a.SUB_ZONA).trim(),
      kb: num(a.KB), kdb: num(a.KDB), klb: num(a.KLB), kdh: num(a.KDH),
      sb: a.ID_SUBBLOK || null,
      ed: a.LAST_EDITED_DATE || null,
      r: rings,
    });
  }
  process.stdout.write(`\r[fetch-rdtr] ${Math.min(i + PAGE, count)}/${count}`);
}
process.stdout.write('\n');

const ids = new Set(features.map(f => f.id));
if (ids.size !== features.length) throw new Error('Duplicate OBJECTID across pages');
const nSkipped = skipped.noGeometry + skipped.blankSubzona;
if (features.length + nSkipped !== count) throw new Error(`Unaccounted rows: kept ${features.length} + skipped ${nSkipped} != service ${count}`);

features.sort((a, b) => a.id - b.id);
let additions = features, overlap = 0;
if (northOnly) {
  const baseById = new Map(base.features.map(f => [f.id,f]));
  additions = features.filter(f => {
    const old = baseById.get(f.id);
    if (!old) return true;
    if (old.z !== f.z || old.sb !== f.sb) throw new Error(`RDTR ID ${f.id} changed code/sub-block since base snapshot; reconcile explicitly`);
    overlap++;
    return false;
  });
  if (!overlap || !additions.length) throw new Error('Expected both known IDs and new northern features');
}
const payload = { meta: { service: SERVICE, fetchedAt: new Date().toISOString(), bbox, count, kept: additions.length, skipped, crs: 'EPSG:4326', generalizeDeg: 0.000004, kind: 'planning-intent', note: 'RDTR operational zoning. A prior for land use and residential class, not proof of built use. License not stated by the service.' }, features: additions };
if (northOnly) Object.assign(payload.meta,{baseSha256:base.meta.sha256,overlap});
payload.meta.sha256 = crypto.createHash('sha256').update(JSON.stringify(additions)).digest('hex');
fs.mkdirSync('data/rdtr', { recursive: true });
const outfile = northOnly ? NORTH_OUT : OUT;
fs.writeFileSync(outfile, zlib.gzipSync(JSON.stringify(payload), { level: 9 }));
console.log(`[fetch-rdtr] ${outfile}: ${additions.length} polygons, ${(fs.statSync(outfile).size / 1048576).toFixed(2)} MB gz, skipped ${JSON.stringify(skipped)}`);
