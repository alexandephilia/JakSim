#!/usr/bin/env node
/**
 * Offline OSM World Integrity & Quarantine Auditor (`scripts/audit-osm-quarantine.mjs`).
 *
 * Classifies every building record into 6 deterministic evidence statuses WITHOUT
 * mutating raw OSM data:
 *   - Verified     : owned by Tier A site pack (`sites/*.json`) or curated landmark (`own: true`)
 *   - Corroborated : backed by Overture/RDTR enrichment (`sim-semantics.json`) or real OSM name
 *   - Inferred     : clean procedural footprint passing geometry & clearance checks
 *   - Conflicting  : ground carriageway overlap, landmark cleanup clash, or `own: true` collision
 *   - Duplicate    : >60% footprint overlap & centroid inside a larger building
 *   - Invalid      : degenerate polygon (<3 verts, non-finite, or area < 10 m^2)
 *
 * Also reports runtime `.put()` call hotspots in `src/world/landmarks/` to guide
 * Tahap 2 Offline Binary HLOD baking. Pure Node ESM, strictly deterministic.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { intersection } from 'polyclip-ts';
import { buildOwnershipIndex } from './lib/ownership-index.mjs';
import { inGambirAdmin } from '../src/world/gambir-admin-scope.js';
import { resolveSourceRoofStack } from '../src/world/buildings/source-roof-stacks.js';

const REGIONS = Object.freeze({
  all: null,
  gambir: null, // district membership uses its six official polygons, not a display preset
  sarinah: [-960, -180, 600, 1550],
});

function _polyStats(flat) {
  if (!Array.isArray(flat) || flat.length < 6 || (flat.length & 1) !== 0) {
    return { valid: false, area: 0, cx: 0, cz: 0, x0: 0, z0: 0, x1: 0, z1: 0, n: 0 };
  }
  const n = flat.length >> 1;
  let area2 = 0, cx = 0, cz = 0;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = flat[i * 2], z = flat[i * 2 + 1];
    if (!Number.isFinite(x) || !Number.isFinite(z)) return { valid: false, area: 0, cx: 0, cz: 0, x0: 0, z0: 0, x1: 0, z1: 0, n };
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (z < z0) z0 = z; if (z > z1) z1 = z;
    const j = (i + 1) % n;
    const nx = flat[j * 2], nz = flat[j * 2 + 1];
    const cr = x * nz - nx * z;
    area2 += cr;
    cx += (x + nx) * cr;
    cz += (z + nz) * cr;
  }
  const area = Math.abs(area2) * 0.5;
  if (!(area >= 1e-4)) return { valid: false, area, cx: (x0 + x1) * 0.5, cz: (z0 + z1) * 0.5, x0, z0, x1, z1, n };
  return { valid: true, area, cx: cx / (3 * area2), cz: cz / (3 * area2), x0, z0, x1, z1, n };
}

function _pointInPoly(px, pz, flat) {
  let inside = false;
  const n = flat.length >> 1;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = flat[i * 2], zi = flat[i * 2 + 1];
    const xj = flat[j * 2], zj = flat[j * 2 + 1];
    if (((zi > pz) !== (zj > pz)) && (px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-12) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function _distSegSq(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const len2 = vx * vx + vz * vz;
  if (len2 < 1e-8) return (px - ax) ** 2 + (pz - az) ** 2;
  let t = ((px - ax) * vx + (pz - az) * vz) / len2;
  if (t < 0) t = 0; else if (t > 1) t = 1;
  const dx = px - (ax + vx * t), dz = pz - (az + vz * t);
  return dx * dx + dz * dz;
}

// Candidate AABBs overestimate an L-shaped parcel and cannot represent its holes.
// Confirm area against the actual rings. Ambiguous/invalid booleans are not a
// reason to hide a site. This code runs offline, never in the frame loop.
function clippedRatio(a,b) {
  function polygon(item) {
    return item.clipPolygon ??= [item.flat,...item.holes].map(flat => {
      const points=[];
      for (let i=0;i<flat.length;i+=2) points.push([flat[i],flat[i+1]]);
      return points;
    });
  }
  function ringArea(ring) {
    let s=0;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++) s+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];
    return Math.abs(s)/2;
  }
  const area = p => p.reduce((s,r,i)=>s+(i?-1:1)*ringArea(r),0);
  try {
    const p=polygon(a), base=area(p);
    return base>0 ? intersection(p,polygon(b)).reduce((s,r)=>s+area(r),0)/base : 0;
  } catch { return 0; }
}

const tallerVolume = (it,ot) => (it.h > ot.h * 1.35 && it.h - ot.h >= 4) || it.h - ot.h >= 8 || it.lv - ot.lv >= 3;
const CELL = 32;
const _ck = (gx, gz) => (gx + 4096) * 8192 + (gz + 4096);

export function classifyOsmBuildings({
  buildings = [],
  roads = [],
  verifiedIds = new Set(),
  curatedCleanupIds = new Set(),
  corroboratedIds = new Set(),
  regionBox = null,
  regionContains = null,
  coordScale = 1,
  skipHeld = false,
  extraSuppressIds = null,
  maxStrictSuppress = 1200,
  onDecision,
}) {
  const explicit = new Set(extraSuppressIds || []);
  const sourceRoof = resolveSourceRoofStack(buildings);
  const typedOrLevelled = b => (b.t && b.t !== 'yes') || b.mh > 0 || b.rf === 2 || b.k === 'p' || b.pid || b.siteRole === 'ancillary';
  const scaleArr = (arr) => {
    if (!Array.isArray(arr) || coordScale === 1) return arr;
    const out = new Array(arr.length);
    for (let k = 0; k < arr.length; k++) out[k] = arr[k] * coordScale;
    return out;
  };

  // 1) Index ground-level road segments into 32 m spatial hash
  const roadGrid = new Map();
  for (let ri = 0; ri < roads.length; ri++) {
    const r = roads[ri];
    if (!r || !Array.isArray(r.p) || r.p.length < 4) continue;
    if (r.br || r.tu || r.tn || r.psg || r.underpass || r.rp || Number(r.ly || r.layer || 0) !== 0 || Math.abs(r.y || 0) > 1.5 || r.covered || r.tunnel) continue;
    if (r.c === 'footway' || r.c === 'path' || r.c === 'cycleway' || r.c === 'steps' || r.c === 'pedestrian' || r.c === 'construction') continue;
    const rp = scaleArr(r.p);
    const hw = (Number(r.w) > 0 ? Number(r.w) : 5) * 0.5;
    const pad = hw;
    for (let k = 0; k + 3 < rp.length; k += 2) {
      const ax = rp[k], az = rp[k + 1], bx = rp[k + 2], bz = rp[k + 3];
      if (!Number.isFinite(ax) || !Number.isFinite(az) || !Number.isFinite(bx) || !Number.isFinite(bz)) continue;
      const seg = { ax, az, bx, bz, hw, id: r.id || '' };
      const gx0 = Math.floor((Math.min(ax, bx) - pad) / CELL);
      const gx1 = Math.floor((Math.max(ax, bx) + pad) / CELL);
      const gz0 = Math.floor((Math.min(az, bz) - pad) / CELL);
      const gz1 = Math.floor((Math.max(az, bz) + pad) / CELL);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const key = _ck(gx, gz);
          let arr = roadGrid.get(key);
          if (!arr) { arr = []; roadGrid.set(key, arr); }
          arr.push(seg);
        }
      }
    }
  }

  // 2) Filter & measure footprints, index into 32 m building spatial hash
  const items = [];
  const bldGrid = new Map();
  const counts = { Verified: 0, Corroborated: 0, Inferred: 0, Conflicting: 0, Duplicate: 0, Invalid: 0, podiumTowerParts: 0 };
  const topConflicts = [];
  const topDuplicates = [];
  const topInvalid = [];
  const suppressBuckets = {
    explicit: [],
    invalid: [],
    verifiedOverlap: [],
    cleanupClash: [],
    duplicate: [],
    roadCentroid: [],
  };

  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (!b) continue;
    if (skipHeld && (b.siteRole === 'held' || b.siteRole === 'roof-child')) {
      onDecision?.(b,'Delegated',b.siteRole);
      continue;
    }
    const flat = scaleArr(b.r?.[0]);
    const st = _polyStats(flat);
    if (regionBox) {
      if (!st.valid || st.cx < regionBox[0] || st.cz < regionBox[1] || st.cx > regionBox[2] || st.cz > regionBox[3]) {
        continue;
      }
    }
    if (regionContains && (!st.valid || !regionContains(st.cx, st.cz))) continue;
    const id = b.id || `b_${i}`;
    // An explicit list is a candidate, not permission to suppress an owner, a named
    // building, a held piece or a record outside the selected administrative district.
    const protectedRecord = verifiedIds.has(id) || Boolean(b.lm || b.mon);
    if (explicit.has(id) && !protectedRecord && !b.n) suppressBuckets.explicit.push(id);
    if (!st.valid || st.area < 10) {
      counts.Invalid++;
      onDecision?.(b,'Invalid',st.valid?'small-footprint':'invalid-ring');
      if (!protectedRecord && !typedOrLevelled(b) && !(b.n && String(b.n).trim())) suppressBuckets.invalid.push(id);
      if (topInvalid.length < 10) topInvalid.push({ id, area: +st.area.toFixed(1), verts: st.n, name: b.n || '' });
      continue;
    }
    const lv = Number.isFinite(b.lv) ? b.lv : 0;
    const h = Number.isFinite(b.h) ? b.h : (lv > 0 ? lv * 3.5 : 0);
    const rawT = String(b.t || '').toLowerCase();
    const item = {
      idx: items.length, source:b, id, flat, st, name: b.n || '', h, lv,
      rawT,
      untyped: !rawT || rawT === 'yes',
      groundLevel: !(b.mh > 0 || b.rf === 2 || b.pid || rawT === 'roof' || rawT === 'canopy' || b === sourceRoof?.roof),
      preserveGroundUse: !!typedOrLevelled(b),
      holes: b.r.slice(1).map(scaleArr),
      verified: protectedRecord,
      cleanup: curatedCleanupIds.has(id),
      corroborated: corroboratedIds.has(id) || Boolean(b.n && String(b.n).trim().length > 0),
    };
    items.push(item);
    const gx0 = Math.floor(st.x0 / CELL), gx1 = Math.floor(st.x1 / CELL);
    const gz0 = Math.floor(st.z0 / CELL), gz1 = Math.floor(st.z1 / CELL);
    if ((gx1 - gx0 + 1) * (gz1 - gz0 + 1) <= 100) {
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const key = _ck(gx, gz);
          let arr = bldGrid.get(key);
          if (!arr) { arr = []; bldGrid.set(key, arr); }
          arr.push(item);
        }
      }
    }
  }

  // Helper: does point sit strictly inside any ground carriageway?
  const hitRoadAt = (px, pz) => {
    const arr = roadGrid.get(_ck(Math.floor(px / CELL), Math.floor(pz / CELL)));
    if (!arr) return null;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      const tol = Math.max(0.05, s.hw - 0.35);
      if (_distSegSq(px, pz, s.ax, s.az, s.bx, s.bz) <= tol * tol) return s;
    }
    return null;
  };

  // 3) Classify each valid building
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.verified) {
      onDecision?.(it.source,'Verified','owned-site');
      counts.Verified++;
      continue;
    }

    // Check Conflicting: curated cleanup clash, ground carriageway overlap, or collision with Verified landmark
    let conflictReason = null;
    let conflictRef = '';
    if (it.cleanup) {
      conflictReason = 'curated_cleanup_clash';
    } else if (it.groundLevel) {
      const rd = hitRoadAt(it.st.cx, it.st.cz);
      if (rd && _pointInPoly(it.st.cx,it.st.cz,it.flat) &&
          !it.holes.some(h=>_pointInPoly(it.st.cx,it.st.cz,h))) {
        conflictReason = 'road_centroid_overlap';
        conflictRef = rd.id;
      } else {
        let vHits = 0;
        const step = Math.max(1, Math.floor(it.st.n / 8));
        let sampled = 0;
        for (let vi = 0; vi < it.st.n; vi += step) {
          sampled++;
          if (hitRoadAt(it.flat[vi * 2], it.flat[vi * 2 + 1])) vHits++;
        }
        if (sampled > 0 && vHits / sampled > 0.25) {
          conflictReason = 'road_area_overlap';
          conflictRef = `${vHits}/${sampled} verts`;
        }
      }
    }

    if (!conflictReason) {
      const gx = Math.floor(it.st.cx / CELL), gz = Math.floor(it.st.cz / CELL);
      const near = bldGrid.get(_ck(gx, gz));
      if (near) {
        const selfAabb = Math.max(1, (it.st.x1 - it.st.x0) * (it.st.z1 - it.st.z0));
        for (let j = 0; j < near.length; j++) {
          const ot = near[j];
          if (ot.idx === it.idx || ot.id === it.id || !ot.verified || !it.groundLevel || !ot.groundLevel || tallerVolume(it,ot)) continue;
          const ox = Math.max(0, Math.min(it.st.x1, ot.st.x1) - Math.max(it.st.x0, ot.st.x0));
          const oz = Math.max(0, Math.min(it.st.z1, ot.st.z1) - Math.max(it.st.z0, ot.st.z0));
          if ((ox * oz) / selfAabb >= 0.20 && _pointInPoly(it.st.cx, it.st.cz, ot.flat) && !ot.holes.some(h => _pointInPoly(it.st.cx,it.st.cz,h)) && clippedRatio(it,ot)>=0.20) {
            conflictReason = 'verified_landmark_overlap';
            conflictRef = ot.id;
            break;
          }
        }
      }
    }

    if (conflictReason) {
      onDecision?.(it.source,'Conflicting',conflictReason,conflictRef);
      counts.Conflicting++;
      if (!it.name) {
        if (conflictReason === 'verified_landmark_overlap' && !it.preserveGroundUse) {
          suppressBuckets.verifiedOverlap.push(it.id);
        } else if (conflictReason === 'curated_cleanup_clash') {
          suppressBuckets.cleanupClash.push(it.id);
        } else if (conflictReason === 'road_centroid_overlap' && it.untyped && it.groundLevel && it.st.area < 220) {
          suppressBuckets.roadCentroid.push(it.id);
        }
      }
      if (topConflicts.length < 15) {
        topConflicts.push({ id: it.id, reason: conflictReason, ref: conflictRef, area: +it.st.area.toFixed(1), name: it.name });
      }
      continue;
    }

    // Check Duplicate vs valid Tower-on-Podium (`podium_tower_part`)
    let dupOf = null;
    let isPodiumTower = false;
    const nearB = bldGrid.get(_ck(Math.floor(it.st.cx / CELL), Math.floor(it.st.cz / CELL)));
    if (nearB) {
      const selfAabb = Math.max(1, (it.st.x1 - it.st.x0) * (it.st.z1 - it.st.z0));
      for (let j = 0; j < nearB.length; j++) {
        const ot = nearB[j];
        if (ot.idx === it.idx || ot.id === it.id || !it.groundLevel || !ot.groundLevel) continue;
        if (ot.st.area < it.st.area * 1.02 && (ot.st.area !== it.st.area || ot.idx > it.idx)) continue;
        const ox = Math.max(0, Math.min(it.st.x1, ot.st.x1) - Math.max(it.st.x0, ot.st.x0));
        const oz = Math.max(0, Math.min(it.st.z1, ot.st.z1) - Math.max(it.st.z0, ot.st.z0));
        const ovRatio = (ox * oz) / selfAabb;
        if (ovRatio >= 0.60 && _pointInPoly(it.st.cx, it.st.cz, ot.flat) && !ot.holes.some(h => _pointInPoly(it.st.cx,it.st.cz,h))) {
          const measured = clippedRatio(it,ot);
          if (measured < 0.60) continue;
          const tallerPart = tallerVolume(it,ot);
          if (tallerPart) {
            isPodiumTower = true;
            break;
          }
          dupOf = { id: ot.id, ratio: +measured.toFixed(2) };
          break;
        }
      }
    }
    if (isPodiumTower) {
      counts.podiumTowerParts++;
    } else if (dupOf) {
      onDecision?.(it.source,'Duplicate','overlapping-footprint',dupOf.id);
      counts.Duplicate++;
      if (!it.name && !it.preserveGroundUse) suppressBuckets.duplicate.push(it.id);
      if (topDuplicates.length < 15) {
        topDuplicates.push({ id: it.id, dupOf: dupOf.id, ratio: dupOf.ratio, area: +it.st.area.toFixed(1), h: it.h, name: it.name });
      }
      continue;
    }

    onDecision?.(it.source,isPodiumTower?'Uncertain':it.corroborated?'Corroborated':'Inferred',isPodiumTower?'podium-tower':it.corroborated?'name-or-source':'geometry');
    if (it.corroborated) counts.Corroborated++;
    else counts.Inferred++;
  }

  const total = counts.Verified + counts.Corroborated + counts.Inferred + counts.Conflicting + counts.Duplicate + counts.Invalid;
  const bucketOrder = ['explicit', 'invalid', 'verifiedOverlap', 'cleanupClash', 'duplicate', 'roadCentroid'];
  const pickedSet = new Set();
  const suppressBucketCounts = {};
  for (const bk of bucketOrder) {
    const arr = [...new Set(suppressBuckets[bk])].sort();
    suppressBucketCounts[bk] = arr.length;
    for (let i = 0; i < arr.length && pickedSet.size < maxStrictSuppress; i++) {
      pickedSet.add(arr[i]);
    }
  }
  const uniqueSuppress = [...pickedSet].sort();
  return {
    total,
    counts,
    quarantined: counts.Conflicting + counts.Duplicate + counts.Invalid,
    strictSuppressCount: uniqueSuppress.length,
    strictSuppressIds: uniqueSuppress,
    suppressBucketCounts,
    topConflicts,
    topDuplicates,
    topInvalid,
  };
}

export function scanLandmarkOwnershipAndRuntimeCost(acceptedRecords) {
  const verifiedIds = new Set(buildOwnershipIndex(process.cwd(), {acceptedRecords}).own.keys());
  const curatedCleanupIds = new Set();
  const idRe = /\b(w\d{5,12}|r\d{5,12})\b/g;
  const cleanupBlockRe = /CLEANUP_IDS\s*=\s*(?:new\s+Set\s*\()?\s*\[([\s\S]*?)\]/g;

  let putCalls = 0, lmkFiles = 0, lmkLines = 0;
  const hotspots = [];
  for (const dir of ['src/world/landmarks', 'src/world/streetscape']) {
    if (!fs.existsSync(dir)) continue;
    for (const fn of fs.readdirSync(dir)) {
      if (!fn.endsWith('.js')) continue;
      const full = path.join(dir, fn);
      const txt = fs.readFileSync(full, 'utf8');
      if (dir === 'src/world/landmarks') {
        lmkFiles++;
        const lines = txt.split('\n').length;
        lmkLines += lines;
        const puts = (txt.match(/LMK\.put|\.put\(/g) || []).length;
        putCalls += puts;
        if (puts >= 250) hotspots.push({ file: fn, lines, puts });
      }
      let m;
      cleanupBlockRe.lastIndex = 0;
      while ((m = cleanupBlockRe.exec(txt)) !== null) {
        let im;
        idRe.lastIndex = 0;
        while ((im = idRe.exec(m[1])) !== null) curatedCleanupIds.add(im[1]);
      }
    }
  }
  const siteDir = 'sites';
  if (fs.existsSync(siteDir)) {
    for (const fn of fs.readdirSync(siteDir)) {
      if (!fn.endsWith('.json')) continue;
      const pack = JSON.parse(fs.readFileSync(path.join(siteDir, fn), 'utf8'));
      if (pack.schema === 'jaksim.complex.v1') {
        for (const id of pack.verifiedIds || []) verifiedIds.add(id);
      } else if (pack.$schema === './site.schema.json') {
        for (const e of Object.values(pack.entities || {})) {
          if (e.type === 'structure' && /^(?:[wr]\d+|ov_[a-f0-9]+)$/.test(e.geometry || '')) verifiedIds.add(e.geometry);
        }
      }
    }
  }
  hotspots.sort((a, b) => b.puts - a.puts);
  return {
    verifiedIds,
    curatedCleanupIds,
    landmarkRuntime: { lmkFiles, lmkLines, putCalls, topHlodTargets: hotspots.slice(0, 12) },
  };
}

function main() {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const regIdx = args.indexOf('--region');
  const region = regIdx >= 0 ? (args[regIdx + 1] || 'all') : 'all';
  const outIdx = args.indexOf('--out');
  const outPath = outIdx >= 0 ? args[outIdx + 1] : null;
  if (!(region in REGIONS)) throw new Error(`Unknown --region "${region}" (expected all|gambir|sarinah)`);

  const ai = args.indexOf('--atlas'), atlas = ai < 0 ? 'expanded' : args[ai+1];
  if (!['expanded','canonical'].includes(atlas)) throw new Error('Expected --atlas expanded|canonical');
  if (args.includes('--emit-quarantine') && (region !== 'all' || atlas !== 'expanded'))
    throw new Error('A partial atlas or region must not overwrite the world quarantine manifest.');
  const source = 'public/compiled/world' + (atlas === 'canonical' ? '-canonical' : '') + '.json.gz';
  const world = JSON.parse(zlib.gunzipSync(fs.readFileSync(source)));
  const coordScale = Number(world[0]?.q) > 0 ? Number(world[0].q) : 1;
  const buildings = [];
  const roads = [];
  for (let i = 0; i < world.length; i++) {
    const rec = world[i];
    if (rec?.k === 'b') buildings.push(rec);
    else if (rec?.k === 'r') roads.push(rec);
  }
  const corroboratedIds = new Set();
  if (fs.existsSync('public/compiled/sim-semantics.json')) {
    const sem = JSON.parse(fs.readFileSync('public/compiled/sim-semantics.json', 'utf8'));
    for (const id of Object.keys(sem.buildingsById || {})) corroboratedIds.add(id);
  }
  const extraSuppressIds = new Set();
  const regPath = 'src/world/buildings/regional-suppress.json';
  if (fs.existsSync(regPath)) {
    const regDoc = JSON.parse(fs.readFileSync(regPath, 'utf8'));
    for (const id of regDoc.suppressIds || []) extraSuppressIds.add(String(id));
  }
  const { verifiedIds, curatedCleanupIds, landmarkRuntime } = scanLandmarkOwnershipAndRuntimeCost(world);
  const report = {
    region,
    coordScale,
    generatedFrom: source,
    verifiedIdCount: verifiedIds.size,
    cleanupIdCount: curatedCleanupIds.size,
    corroboratedIdCount: corroboratedIds.size,
    landmarkRuntime,
    ...classifyOsmBuildings({
      buildings,
      roads,
      verifiedIds,
      curatedCleanupIds,
      corroboratedIds,
      regionBox: REGIONS[region],
      regionContains: region === 'gambir' ? inGambirAdmin : null,
      coordScale,
      skipHeld: true,
      extraSuppressIds,
    }),
  };

  if (args.includes('--emit-quarantine')) {
    const qOut = {
      version: 1,
      source: 'public/compiled/world.json.gz',
      coordScale,
      totalAudited: report.total,
      counts: report.counts,
      suppressBucketCounts: report.suppressBucketCounts,
      strictSuppressCount: report.strictSuppressCount,
      strictSuppressIds: report.strictSuppressIds,
    };
    const qPath = 'src/world/buildings/world-quarantine.json';
    fs.writeFileSync(qPath, JSON.stringify(qOut, null, 2) + '\n');
    console.log(`[audit-osm-quarantine] Emitted ${qPath} (${qOut.strictSuppressCount} strict suppress IDs)`);
  }
  if (outPath) {
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  }
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  console.log(`=== JakSim Offline OSM Quarantine & HLOD Pilot Audit (region=${region}) ===`);
  console.log(`Total buildings audited: ${report.total} | Quarantined: ${report.quarantined} (${((report.quarantined / Math.max(1, report.total)) * 100).toFixed(2)}%) | StrictSuppress: ${report.strictSuppressCount}`);
  for (const [k, v] of Object.entries(report.counts)) {
    console.log(`  ${k.padEnd(13)} : ${String(v).padStart(6)}  (${((v / Math.max(1, report.total)) * 100).toFixed(2)}%)`);
  }
  console.log(`Landmark ownership tokens: verified=${report.verifiedIdCount}, cleanup=${report.cleanupIdCount}, semantics=${report.corroboratedIdCount}`);
  console.log(`Runtime JS landmarks: ${landmarkRuntime.lmkFiles} files, ${landmarkRuntime.lmkLines} lines, ${landmarkRuntime.putCalls} .put() calls`);
  console.log('Top 5 Conflicting:', report.topConflicts.slice(0, 5));
  console.log('Top 5 Duplicate:', report.topDuplicates.slice(0, 5));
  console.log('Top 5 HLOD Bake Targets:', landmarkRuntime.topHlodTargets.slice(0, 5));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
