#!/usr/bin/env node
/**
 * Compiles official DKI Jakarta RDTR operational zoning polygons
 * (`data/rdtr/rdtr-zoning.json.gz` + `data/rdtr/rdtr-gambir-north.json.gz`)
 * into a compact, deterministic 16 m RLE-encoded ES module (`src/world/zoning/rdtr-grid-data.js`).
 *
 * Pure build-time rasterizer: zero network calls, zero Math.random(), < 40 KB output.
 */

import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const MAIN_PATH = 'data/rdtr/rdtr-zoning.json.gz';
const NORTH_PATH = 'data/rdtr/rdtr-gambir-north.json.gz';
const WORLD_PATH = 'public/compiled/world.json.gz';
const OUT_PATH = 'src/world/zoning/rdtr-grid-data.js';

export const RDTR_CLS = Object.freeze({
  UNKNOWN: 0,
  BLOCKED: 1,  // H.* (RTH, taman, hutan kota, makam) & B.* (sungai, waduk, badan air)
  R_LOW: 2,    // R.1..R.5 (rumah tapak rendah/sedang)
  R_MID: 3,    // R.6, R.9 (rumah padat / townhouse / kost 3-4lt)
  R_HIGH: 4,   // R.7, R.8, R.10 (hunian vertikal / apartemen / rusun)
  K_COMM: 5,   // K.1..K.4 (perdagangan & jasa / ruko / perkantoran)
  C_MIXED: 6,  // C.1, C.2 (campuran)
  S_EDU: 7,    // S.1 (pendidikan: sekolah / kampus)
  S_HEALTH: 8, // S.2 (kesehatan: puskesmas / klinik / RS)
  S_WORSHIP: 9,// S.3 (peribadatan: masjid / musholla / gereja)
  S_PUBLIC: 10,// S.4..S.7 (pasar / sosial budaya / pelayanan umum)
  P_GOV: 11,   // P.1..P.3 (pemerintahan / kelurahan / dinas / kedutaan)
});

function classifySubZona(zRaw) {
  const z = String(zRaw || '').trim().toUpperCase();
  if (!z || z === 'PJ') return RDTR_CLS.UNKNOWN; // PJ is road right-of-way; exact roadIntel enforces carriageway clearance
  if (z.startsWith('H.') || z.startsWith('B.') || z === 'H' || z === 'B') return RDTR_CLS.BLOCKED;
  if (z === 'S.1') return RDTR_CLS.S_EDU;
  if (z === 'S.2') return RDTR_CLS.S_HEALTH;
  if (z === 'S.3') return RDTR_CLS.S_WORSHIP;
  if (z.startsWith('S.')) return RDTR_CLS.S_PUBLIC;
  if (z.startsWith('P.')) return RDTR_CLS.P_GOV;
  if (z.startsWith('K.')) return RDTR_CLS.K_COMM;
  if (z.startsWith('C.')) return RDTR_CLS.C_MIXED;
  if (z === 'R.7' || z === 'R.8' || z === 'R.10') return RDTR_CLS.R_HIGH;
  if (z === 'R.6' || z === 'R.9') return RDTR_CLS.R_MID;
  if (z.startsWith('R.')) return RDTR_CLS.R_LOW;
  return RDTR_CLS.UNKNOWN;
}

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-12) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function pointInPoly(x, z, rings) {
  if (!pointInRing(x, z, rings[0])) return false;
  for (let i = 1; i < rings.length; i++) {
    if (pointInRing(x, z, rings[i])) return false;
  }
  return true;
}

const worldMeta = JSON.parse(zlib.gunzipSync(fs.readFileSync(WORLD_PATH)))[0];
const [LON0, LAT0, KX, KZ] = worldMeta.o;
const slab = worldMeta.slab || [-4450, -1985, 1185, 7150];
const CELL_M = 16;
const x0 = Math.floor(slab[0] / CELL_M) * CELL_M;
const z0 = Math.floor(slab[1] / CELL_M) * CELL_M;
const cols = Math.ceil((slab[2] - x0) / CELL_M);
const rows = Math.ceil((slab[3] - z0) / CELL_M);
const grid = new Uint8Array(cols * rows);

const mainRaw = fs.readFileSync(MAIN_PATH);
const mainJson = JSON.parse(zlib.gunzipSync(mainRaw));
const northRaw = fs.existsSync(NORTH_PATH) ? fs.readFileSync(NORTH_PATH) : null;
const northJson = northRaw ? JSON.parse(zlib.gunzipSync(northRaw)) : { features: [] };

const allFeatures = [...(mainJson.features || []), ...(northJson.features || [])];
const hash = crypto.createHash('sha256').update(mainRaw);
if (northRaw) hash.update(northRaw);
const sourceSha = hash.digest('hex').slice(0, 16);

// Rasterize buildable polygons first, then H.*/B.* BLOCKED polygons last so parks/water always win!
const buildable = [];
const blocked = [];
for (const f of allFeatures) {
  const cls = classifySubZona(f.z);
  if (cls === RDTR_CLS.UNKNOWN || !Array.isArray(f.r) || !f.r[0]?.length) continue;
  const rings = f.r.map(ring => ring.map(([lon, lat]) => [(lon - LON0) * KX, -(lat - LAT0) * KZ]));
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [px, pz] of rings[0]) {
    if (px < minX) minX = px; if (px > maxX) maxX = px;
    if (pz < minZ) minZ = pz; if (pz > maxZ) maxZ = pz;
  }
  const kb = Number.isFinite(f.kb) ? Math.max(0, Math.min(15, Math.round(f.kb))) : 2;
  const packed = (cls & 0x0f) | ((kb & 0x0f) << 4);
  const rec = { rings, minX, minZ, maxX, maxZ, cls, packed };
  if (cls === RDTR_CLS.BLOCKED) blocked.push(rec);
  else buildable.push(rec);
}

const rasterize = (list, strictCenterOnly) => {
  for (const p of list) {
    const c0 = Math.max(0, Math.floor((p.minX - x0) / CELL_M));
    const c1 = Math.min(cols - 1, Math.floor((p.maxX - x0) / CELL_M));
    const r0 = Math.max(0, Math.floor((p.minZ - z0) / CELL_M));
    const r1 = Math.min(rows - 1, Math.floor((p.maxZ - z0) / CELL_M));
    for (let r = r0; r <= r1; r++) {
      const cz = z0 + (r + 0.5) * CELL_M;
      for (let c = c0; c <= c1; c++) {
        const cx = x0 + (c + 0.5) * CELL_M;
        const idx = r * cols + c;
        if (pointInPoly(cx, cz, p.rings)) {
          grid[idx] = p.packed;
        } else if (!strictCenterOnly && grid[idx] === 0) {
          // Catch narrow roadside buildable strips that miss cell center due to adjacent PJ road
          if (pointInPoly(cx - 4, cz, p.rings) || pointInPoly(cx + 4, cz, p.rings)
            || pointInPoly(cx, cz - 4, p.rings) || pointInPoly(cx, cz + 4, p.rings)) {
            grid[idx] = p.packed;
          }
        }
      }
    }
  }
};

rasterize(buildable, false);
rasterize(blocked, true);

// Run-length encode into compact byte pairs: [val, runLenLow, runLenHigh] or [val, runLen(1..255)]
const rle = [];
let i = 0;
while (i < grid.length) {
  const val = grid[i];
  let run = 1;
  while (i + run < grid.length && grid[i + run] === val && run < 255) run++;
  rle.push(val, run);
  i += run;
}
const b64 = Buffer.from(rle).toString('base64');

const counts = {};
const names = Object.fromEntries(Object.entries(RDTR_CLS).map(([k, v]) => [v, k]));
for (let k = 0; k < grid.length; k++) {
  const cls = grid[k] & 0x0f;
  counts[names[cls]] = (counts[names[cls]] || 0) + 1;
}

const outSrc = `// AUTO-GENERATED by scripts/compile-rdtr-grid.mjs — DO NOT EDIT BY HAND.
// Source: Official DKI Jakarta RDTR Peta_Ops_V2_View (${allFeatures.length} polygons, sha256:${sourceSha})

export const RDTR_CLS = Object.freeze({
  UNKNOWN: 0,
  BLOCKED: 1,
  R_LOW: 2,
  R_MID: 3,
  R_HIGH: 4,
  K_COMM: 5,
  C_MIXED: 6,
  S_EDU: 7,
  S_HEALTH: 8,
  S_WORSHIP: 9,
  S_PUBLIC: 10,
  P_GOV: 11,
});

export const RDTR_GRID_META = Object.freeze({
  source: 'DKI Jakarta RDTR Peta_Ops_V2_View',
  sourceSha: '${sourceSha}',
  polygonCount: ${allFeatures.length},
  cellM: ${CELL_M},
  x0: ${x0},
  z0: ${z0},
  cols: ${cols},
  rows: ${rows},
});

const RLE_B64 = '${b64}';

let _decoded = null;

function decodeRle(b64, totalLen) {
  let bytes;
  if (typeof Buffer !== 'undefined') {
    bytes = Buffer.from(b64, 'base64');
  } else {
    const bin = atob(b64);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  }
  const out = new Uint8Array(totalLen);
  let p = 0;
  for (let i = 0; i + 1 < bytes.length && p < totalLen; i += 2) {
    const val = bytes[i];
    const run = bytes[i + 1];
    out.fill(val, p, Math.min(totalLen, p + run));
    p += run;
  }
  return out;
}

export function getRdtrGrid() {
  if (!_decoded) _decoded = decodeRle(RLE_B64, ${cols * rows});
  return _decoded;
}

/**
 * O(1) lookup of official DKI Jakarta RDTR zoning class & max storeys (kb) at world (x, z).
 * Returns \`{ cls, kb, buildable, blocked }\`.
 */
export function queryRdtrAt(x, z) {
  const c = Math.floor((x - ${x0}) / ${CELL_M});
  const r = Math.floor((z - ${z0}) / ${CELL_M});
  if (c < 0 || c >= ${cols} || r < 0 || r >= ${rows}) {
    return { cls: 0, kb: 0, buildable: false, blocked: false };
  }
  const v = getRdtrGrid()[r * ${cols} + c];
  const cls = v & 0x0f;
  const kb = (v >> 4) & 0x0f;
  return {
    cls,
    kb,
    buildable: cls >= 2,
    blocked: cls === 1,
  };
}
`;

fs.writeFileSync(OUT_PATH, outSrc, 'utf8');
console.log(`[compile-rdtr-grid] wrote ${OUT_PATH} (${(outSrc.length / 1024).toFixed(1)} KB, ${cols}x${rows} cells, rlePairs=${rle.length / 2})`);
console.log('[compile-rdtr-grid] cell breakdown:', counts);
