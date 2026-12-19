#!/usr/bin/env node
/**
 * Offline Clean Road Network Compiler (`scripts/compile-road-network.mjs`).
 *
 * Reads `public/compiled/world.json.gz` (read-only evidence; never mutates raw OSM)
 * and emits compact metadata `public/compiled/road-network-meta.json` (< 120 KB):
 *   - Through-traffic vs `service` access-only classification
 *   - N/S/E/W perimeter slab cuts (inbound / outbound / toll / arterial)
 *   - Per-region road counts & service-noise ratios
 *
 * Deterministic sorted output.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const IN_PATH = path.resolve('public/compiled/world.json.gz');
const OUT_PATH = path.resolve('public/compiled/road-network-meta.json');

const REGION_BOXES = [
  { id: 'gambir',       minX: -960,  maxX: 720,  minZ: -1920, maxZ: -180 },
  { id: 'thamrin_hi',   minX: -960,  maxX: 600,  minZ: -180,  maxZ: 1550 },
  { id: 'grogol_ta',    minX: -4500, maxX: -960, minZ: -2100, maxZ: 1550 },
  { id: 'senayan_scbd', minX: -4500, maxX: 1200, minZ: 1550,  maxZ: 7200 },
];

const IN_PAD = 85;
const OUT_PAD = 55;
const DIR_EPS = 0.12;

function regionOf(x, z) {
  for (let i = 0; i < REGION_BOXES.length; i++) {
    const r = REGION_BOXES[i];
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return r.id;
  }
  return 'other';
}

function sideOf(x, z, sx0, sx1, sz0, sz1) {
  const dW = Math.abs(x - sx0), dE = Math.abs(sx1 - x);
  const dN = Math.abs(z - sz0), dS = Math.abs(sz1 - z);
  const m = Math.min(dW, dE, dN, dS);
  if (m === dW) return 'W';
  if (m === dE) return 'E';
  if (m === dN) return 'N';
  return 'S';
}

function inward(x, z, tx, tz, sx0, sx1, sz0, sz1) {
  if (x <= sx0 + IN_PAD && tx > DIR_EPS) return true;
  if (x >= sx1 - IN_PAD && tx < -DIR_EPS) return true;
  if (z <= sz0 + IN_PAD && tz > DIR_EPS) return true;
  if (z >= sz1 - IN_PAD && tz < -DIR_EPS) return true;
  return false;
}

function outward(x, z, tx, tz, sx0, sx1, sz0, sz1) {
  if (x <= sx0 + OUT_PAD && tx < -DIR_EPS) return true;
  if (x >= sx1 - OUT_PAD && tx > DIR_EPS) return true;
  if (z <= sz0 + OUT_PAD && tz < -DIR_EPS) return true;
  if (z >= sz1 - OUT_PAD && tz > DIR_EPS) return true;
  return false;
}

const raw = fs.readFileSync(IN_PATH);
const records = JSON.parse(zlib.gunzipSync(raw).toString('utf8'));
const meta = records[0];
if (!meta || meta.k !== 'meta' || !Array.isArray(meta.slab)) {
  throw new Error('Invalid world.json.gz meta record');
}

const q = meta.q || 0.5;
const [sx0, sz0, sx1, sz1] = meta.slab;
const ARTERY_CLS = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link']);
const TOLL_CLS = new Set(['motorway', 'motorway_link']);
const NON_DRIVE_CLS = new Set(['footway', 'path', 'steps', 'cycleway', 'pedestrian', 'bridleway', 'track']);

const regionStats = {};
for (const r of [...REGION_BOXES.map(b => b.id), 'other']) {
  regionStats[r] = { total: 0, through: 0, serviceAccessOnly: 0, toll: 0, bus: 0, arterial: 0, lengthKm: 0 };
}

const accessOnlyIds = [];
const inboundBySide = { N: 0, S: 0, E: 0, W: 0 };
const outboundBySide = { N: 0, S: 0, E: 0, W: 0 };
const perimeterCuts = { inbound: [], outbound: [], tollIn: 0, arteryIn: 0, busIn: 0 };

let totalRoads = 0;
let drivableRoads = 0;
let throughRoads = 0;
let serviceAccessRoads = 0;
let onewayRoads = 0;

for (let i = 1; i < records.length; i++) {
  const rec = records[i];
  if (!rec || rec.k !== 'r') continue;
  totalRoads++;
  const cls = rec.c || '';
  if (NON_DRIVE_CLS.has(cls) && !rec.bus) continue;
  const p = rec.p;
  if (!Array.isArray(p) || p.length < 4) continue;
  drivableRoads++;

  const nPts = p.length >> 1;
  const x0 = p[0] * q, z0 = p[1] * q;
  const x1 = p[(nPts - 1) * 2] * q, z1 = p[(nPts - 1) * 2 + 1] * q;
  let lenM = 0;
  for (let j = 1; j < nPts; j++) {
    lenM += Math.hypot((p[j * 2] - p[(j - 1) * 2]) * q, (p[j * 2 + 1] - p[(j - 1) * 2 + 1]) * q);
  }
  const midX = (x0 + x1) * 0.5;
  const midZ = (z0 + z1) * 0.5;
  const reg = regionOf(midX, midZ);
  const st = regionStats[reg];
  st.total++;
  st.lengthKm += lenM * 0.001;

  const isService = cls === 'service';
  const isToll = TOLL_CLS.has(cls) || Boolean(rec.tol);
  const isBus = Boolean(rec.bus);
  const isArt = ARTERY_CLS.has(cls);
  const isOneWay = Boolean(rec.o);

  if (isOneWay) onewayRoads++;
  if (isToll) st.toll++;
  if (isBus) st.bus++;
  if (isArt) st.arterial++;

  if (isService && !isBus && !isToll) {
    serviceAccessRoads++;
    st.serviceAccessOnly++;
    if (rec.id != null) accessOnlyIds.push(String(rec.id));
  } else {
    throughRoads++;
    st.through++;
  }

  // Forward direction cut check
  const dxA = (p[2] - p[0]) * q, dzA = (p[3] - p[1]) * q;
  const lA = Math.hypot(dxA, dzA) || 1;
  const txA = dxA / lA, tzA = dzA / lA;
  const dxB = (p[(nPts - 1) * 2] - p[(nPts - 2) * 2]) * q;
  const dzB = (p[(nPts - 1) * 2 + 1] - p[(nPts - 2) * 2 + 1]) * q;
  const lB = Math.hypot(dxB, dzB) || 1;
  const txB = dxB / lB, tzB = dzB / lB;

  const checkEnd = (x, z, tx, tz, revTag) => {
    if (inward(x, z, tx, tz, sx0, sx1, sz0, sz1)) {
      const side = sideOf(x, z, sx0, sx1, sz0, sz1);
      inboundBySide[side]++;
      if (isToll) perimeterCuts.tollIn++;
      if (isArt && !isToll) perimeterCuts.arteryIn++;
      if (isBus) perimeterCuts.busIn++;
      if (isToll || isArt || isBus) {
        perimeterCuts.inbound.push([Math.round(x), Math.round(z), side, cls, isToll ? 1 : 0, isBus ? 1 : 0, revTag]);
      }
    }
    if (outward(x, z, tx, tz, sx0, sx1, sz0, sz1)) {
      const side = sideOf(x, z, sx0, sx1, sz0, sz1);
      outboundBySide[side]++;
      if (isToll || isArt || isBus) {
        perimeterCuts.outbound.push([Math.round(x), Math.round(z), side, cls, isToll ? 1 : 0, isBus ? 1 : 0, revTag]);
      }
    }
  };

  if (!isService || isBus || isToll) {
    checkEnd(x0, z0, txA, tzA, 0);
    checkEnd(x1, z1, txB, tzB, 0);
    if (!isOneWay) {
      checkEnd(x1, z1, -txB, -tzB, 1);
      checkEnd(x0, z0, -txA, -tzA, 1);
    }
  }
}

for (const k of Object.keys(regionStats)) {
  const s = regionStats[k];
  s.lengthKm = +s.lengthKm.toFixed(2);
  s.servicePct = s.total > 0 ? +((s.serviceAccessOnly / s.total) * 100).toFixed(1) : 0;
}

accessOnlyIds.sort();

// Keep compact JSON strictly < 120 KB by summarizing access-only hash + prefix buckets rather than dumping 9k raw IDs
const accessPrefixSample = accessOnlyIds.slice(0, 64);
let fnv = 2166136261 >>> 0;
for (let i = 0; i < accessOnlyIds.length; i++) {
  const s = accessOnlyIds[i];
  for (let j = 0; j < s.length; j++) {
    fnv ^= s.charCodeAt(j);
    fnv = Math.imul(fnv, 16777619) >>> 0;
  }
}

const outObj = {
  version: 1,
  sourceTs: meta.ts,
  slab: meta.slab,
  quantization: q,
  totals: {
    totalRoads,
    drivableRoads,
    throughRoads,
    serviceAccessRoads,
    serviceNoisePct: drivableRoads > 0 ? +((serviceAccessRoads / drivableRoads) * 100).toFixed(1) : 0,
    onewayRoads,
    accessOnlyDigest: fnv.toString(16).padStart(8, '0'),
  },
  perimeter: {
    inboundPadM: IN_PAD,
    outboundPadM: OUT_PAD,
    inboundTotal: inboundBySide.N + inboundBySide.S + inboundBySide.E + inboundBySide.W,
    outboundTotal: outboundBySide.N + outboundBySide.S + outboundBySide.E + outboundBySide.W,
    inboundBySide,
    outboundBySide,
    tollIn: perimeterCuts.tollIn,
    arteryIn: perimeterCuts.arteryIn,
    busIn: perimeterCuts.busIn,
    // Compact major-corridor cut list [x, z, side, cls, isToll, isBus, rev]
    majorInbound: perimeterCuts.inbound.slice(0, 320),
    majorOutbound: perimeterCuts.outbound.slice(0, 320),
  },
  regions: regionStats,
  accessOnlySample: accessPrefixSample,
};

const jsonStr = JSON.stringify(outObj);
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, jsonStr);
const kb = (Buffer.byteLength(jsonStr, 'utf8') / 1024).toFixed(1);
console.log(`[compile-road-network] Wrote ${OUT_PATH} (${kb} KB) | drivable=${drivableRoads} through=${throughRoads} serviceAccessOnly=${serviceAccessRoads} (${outObj.totals.serviceNoisePct}%) | perimIn=${outObj.perimeter.inboundTotal} perimOut=${outObj.perimeter.outboundTotal}`);
if (Buffer.byteLength(jsonStr, 'utf8') >= 120 * 1024) {
  throw new Error(`road-network-meta.json exceeded 120 KB budget (${kb} KB)`);
}
