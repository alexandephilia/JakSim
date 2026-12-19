#!/usr/bin/env node
/**
 * Offline Multi-Source Spatial & Semantic World Compiler (`scripts/compile-sim-semantics.mjs`).
 *
 * Fuses 4 real geospatial & socio-economic datasets already in the repository into one compact,
 * fast-loading runtime semantic index (`public/compiled/sim-semantics.json`):
 *   1. `sites/overture-places.json.gz` (31,677 real Jakarta Overture Places POIs)
 *   2. `public/data/overture-enrichment.json.gz` (12,034 Overture-enriched building records)
 *   3. `data/rdtr/rdtr-zoning.json.gz` (13,205 official DKI Jakarta RDTR subzona polygons)
 *   4. `public/compiled/world.json.gz` (canonical projection `meta.o` & world slab bounds)
 *
 * Pure deterministic compiler — Zero nondeterministic RNG.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import zlib from 'node:zlib';

const WORLD_PATH = path.resolve('public/compiled/world.json.gz');
const OVERTURE_PLACES_PATH = path.resolve('sites/overture-places.json.gz');
const OVERTURE_ENRICH_PATH = path.resolve('public/data/overture-enrichment.json.gz');
const RDTR_PATH = path.resolve('data/rdtr/rdtr-zoning.json.gz');
const OUT_PATH = path.resolve('public/compiled/sim-semantics.json');

export const ROLE_NAMES = Object.freeze([
  'office',  // 0
  'retail',  // 1
  'dining',  // 2
  'transit', // 3
  'civic',   // 4
  'park',    // 5
  'school',  // 6
  'hotel',   // 7
  'health',  // 8
  'home',    // 9
]);

const ROLE_HOURS = Object.freeze([
  [7.5, 18.5, 1.35, 1.40], // 0 office
  [9.5, 22.0, 1.45, 1.50], // 1 retail
  [7.0, 22.5, 1.10, 1.55], // 2 dining
  [5.0, 23.5, 1.65, 1.85], // 3 transit
  [7.0, 20.5, 0.95, 1.15], // 4 civic
  [5.5, 21.0, 0.85, 1.35], // 5 park
  [6.5, 15.5, 0.90, 1.25], // 6 school
  [0.0, 24.0, 1.25, 1.10], // 7 hotel
  [0.0, 24.0, 1.15, 1.05], // 8 health
  [0.0, 24.0, 0.75, 0.85], // 9 home
]);

function classifyOvertureCategory(cat, name = '') {
  const c = String(cat || '').toLowerCase();
  const n = String(name || '').toLowerCase();
  if (/train|railway|station|bus_station|transit|subway|terminal|halte/.test(c) || /stasiun|terminal|halte/.test(n)) return 3;
  if (/restaurant|cafe|coffee|bakery|fast_food|bar|food|eatery|bistro|warung|padang|soto|bakmi/.test(c)) return 2;
  if (/hotel|motel|hostel|resort|lodging|guest_house/.test(c)) return 7;
  if (/hospital|clinic|doctor|pharmacy|dentist|medical|health|puskesmas/.test(c)) return 8;
  if (/school|university|college|education|kindergarten|campus|academy/.test(c)) return 6;
  if (/park|garden|stadium|sports|playground|plaza|monument|museum|zoo|recreation/.test(c)) return 5;
  if (/mosque|church|temple|cathedral|government|embassy|ministry|courthouse|police|library|civic|worship/.test(c)) return 4;
  if (/mall|department_store|supermarket|convenience|shop|store|market|retail|boutique|minimarket|salon|showroom/.test(c)) return 1;
  if (/office|bank|financial|corporate|business|company|law|insurance|agency|coworking|tower/.test(c)) return 0;
  if (/apartment|residential|housing|condo/.test(c)) return 9;
  if (/kopi|cafe|resto|kfc|mcd|starbucks|warung/.test(n)) return 2;
  if (/masjid|gereja|kementerian|dinas|polres|balai/.test(n)) return 4;
  if (/bank|pt\.|pt |wisma|menara|gedung|graha/.test(n)) return 0;
  return 1;
}

function classifyRdtrZone(z) {
  const s = String(z || '').toUpperCase().trim();
  if (!s) return -1;
  if (s.startsWith('K')) return s.includes('1') ? 0 : 1; // K.1 CBD office, K.2/K.3 commercial/retail
  if (s.startsWith('R')) return 9;                      // Residential
  if (s.startsWith('P')) return 4;                      // Pemerintah / Civic
  if (s.startsWith('H')) return 5;                      // Ruang Terbuka Hijau / Park
  if (s.startsWith('S')) return s.includes('2') ? 8 : 6;// SPU (S.1/S.3 pendidikan/ibadah, S.2 kesehatan)
  if (s.startsWith('T')) return 3;                      // Transportasi
  if (s.startsWith('C')) return 1;                      // Campuran (mixed retail/office)
  return -1;
}

function readJsonGz(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(zlib.gunzipSync(fs.readFileSync(filePath)).toString('utf8'));
}

export function compileSimSemantics() {
  const world = readJsonGz(WORLD_PATH);
  if (!world || !world[0]?.o) throw new Error('Missing public/compiled/world.json.gz metadata');
  const [LON0, LAT0, KX, KZ] = world[0].o;

  // World playable bounds matching JakSim slab
  const X0 = -4500, X1 = 1250, Z0 = -2050, Z1 = 7200;
  const CELL = 256;

  // 1) Fuse DKI Jakarta RDTR zoning polygons into a 256 m spatial role/subzona grid
  const rdtr = readJsonGz(RDTR_PATH);
  const cellRoleCounts = new Map();
  const cellZoneLabels = new Map();
  let rdtrPolysUsed = 0;

  if (rdtr && Array.isArray(rdtr.features)) {
    for (let i = 0; i < rdtr.features.length; i++) {
      const f = rdtr.features[i];
      const role = classifyRdtrZone(f?.z);
      if (role < 0 || !Array.isArray(f.r) || !f.r[0] || f.r[0].length < 3) continue;
      const ring = f.r[0];
      let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
      for (let k = 0; k < ring.length; k++) {
        const x = (ring[k][0] - LON0) * KX;
        const z = -(ring[k][1] - LAT0) * KZ;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      if (maxX < X0 || minX > X1 || maxZ < Z0 || minZ > Z1) continue;
      rdtrPolysUsed++;
      const gx0 = Math.floor(Math.max(X0, minX) / CELL);
      const gx1 = Math.floor(Math.min(X1, maxX) / CELL);
      const gz0 = Math.floor(Math.max(Z0, minZ) / CELL);
      const gz1 = Math.floor(Math.min(Z1, maxZ) / CELL);
      const areaWeight = Math.max(1, Math.min(20, Math.round(((maxX - minX) * (maxZ - minZ)) / 2500)));
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const ck = `${gx},${gz}`;
          let counts = cellRoleCounts.get(ck);
          if (!counts) { counts = new Int32Array(ROLE_NAMES.length); cellRoleCounts.set(ck, counts); }
          counts[role] += areaWeight;
          if (!cellZoneLabels.has(ck) || areaWeight >= 4) cellZoneLabels.set(ck, f.z);
        }
      }
    }
  }

  const rdtrGrid = {};
  for (const [ck, counts] of cellRoleCounts) {
    let bestRole = 0, bestVal = -1;
    let secondRole = -1, secondVal = 0;
    for (let r = 0; r < counts.length; r++) {
      if (counts[r] > bestVal) {
        secondRole = bestRole; secondVal = bestVal;
        bestRole = r; bestVal = counts[r];
      } else if (counts[r] > secondVal) {
        secondRole = r; secondVal = counts[r];
      }
    }
    rdtrGrid[ck] = [bestRole, secondVal > 0 ? secondRole : bestRole, cellZoneLabels.get(ck) || ''];
  }

  // 2) Fuse Overture Places (31,677 real POIs) -> spatially balanced high-confidence citywide attractors
  const ovPlaces = readJsonGz(OVERTURE_PLACES_PATH);
  const rawPlaces = Array.isArray(ovPlaces?.places) ? ovPlaces.places : [];
  const poisByCell = new Map();
  let totalRawPlacesInBounds = 0;

  for (let i = 0; i < rawPlaces.length; i++) {
    const p = rawPlaces[i];
    if (!Array.isArray(p) || p.length < 7) continue;
    const x = p[1], z = p[2], name = p[3] || '', cat = p[5] || '', cf = Number(p[6]) || 0;
    if (!Number.isFinite(x) || !Number.isFinite(z) || x < X0 || x > X1 || z < Z0 || z > Z1) continue;
    totalRawPlacesInBounds++;
    const inGambir = x >= -1000 && x <= 1000 && z >= -1650 && z <= -200;
    const minCf = inGambir ? 0.55 : 0.74;
    if (cf < minCf || !name || name.length < 2) continue;
    const role = classifyOvertureCategory(cat, name);
    const gx = Math.floor(x / CELL), gz = Math.floor(z / CELL);
    const ck = `${gx},${gz}`;
    let list = poisByCell.get(ck);
    if (!list) { list = []; poisByCell.set(ck, list); }
    list.push({ x, z, role, cf, name: name.slice(0, 44), inGambir });
  }

  const pois = [];
  for (const [, list] of poisByCell) {
    // Deterministic ranking: highest confidence, then diverse roles, then name order
    list.sort((a, b) => (b.cf - a.cf) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    const cap = list[0]?.inGambir ? 14 : 6;
    const picked = [];
    for (let i = 0; i < list.length && picked.length < cap; i++) {
      const c = list[i];
      // Prevent clustering identical coords within 14 m
      if (picked.some((q) => Math.hypot(q.x - c.x, q.z - c.z) < 14)) continue;
      picked.push(c);
      const [openH, closeH, parkW, pedW] = ROLE_HOURS[c.role];
      pois.push([
        Math.round(c.x * 10) / 10,
        Math.round(c.z * 10) / 10,
        c.role,
        openH,
        closeH,
        parkW,
        pedW,
        c.name,
        1, // provenance: 1 = overture_verified
      ]);
    }
  }
  // Stable deterministic ordering
  pois.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[7] < b[7] ? -1 : 1));

  // 3) Fuse Overture Enrichment building IDs (high-confidence landmarks/offices/stations/malls)
  const ovEnrich = readJsonGz(OVERTURE_ENRICH_PATH);
  const byIdRaw = ovEnrich?.byId || {};
  const buildingsById = {};
  const enrichEntries = Object.entries(byIdRaw)
    .filter(([, v]) => v && v.n && (v.cf || 0) >= 0.78)
    .sort((a, b) => ((b[1].cf || 0) - (a[1].cf || 0)) || (a[0] < b[0] ? -1 : 1));

  const maxBld = Math.min(1200, enrichEntries.length);
  for (let i = 0; i < maxBld; i++) {
    const [id, v] = enrichEntries[i];
    const role = classifyOvertureCategory(v.cat || v.cls || '', v.n || '');
    const [openH, closeH] = ROLE_HOURS[role];
    buildingsById[id] = [role, openH, closeH, String(v.n).slice(0, 44)];
  }

  const out = {
    meta: {
      version: 1,
      cellSizeM: CELL,
      sources: ['overture-places', 'overture-enrichment', 'rdtr-dki', 'osm-world'],
      counts: {
        rdtrPolysUsed,
        rdtrCells: Object.keys(rdtrGrid).length,
        overturePlacesScanned: totalRawPlacesInBounds,
        poisCompiled: pois.length,
        buildingsEnriched: Object.keys(buildingsById).length,
      },
    },
    roles: ROLE_NAMES,
    rdtrGrid,
    pois,
    buildingsById,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(out));
  const bytes = fs.statSync(OUT_PATH).size;
  return { outPath: OUT_PATH, bytes, counts: out.meta.counts };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const res = compileSimSemantics();
  console.log(`[compile-sim-semantics] Wrote ${res.outPath} (${(res.bytes / 1024).toFixed(1)} KB)`, res.counts);
}
