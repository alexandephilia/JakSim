#!/usr/bin/env node
/**
 * Citywide parcel-use and zoning audit (read-only).
 *
 * Reads the compiled atlas (never writes it) and reports:
 *   1. Structures that cannot host an indoor trip (parking, canopy, utility, held, ancillary).
 *   2. Explicit OSM building functions that survive classification unchanged.
 *   3. Contradictions between civicKind, explicit OSM tags and inferred typology.
 *   4. How many mapped shells would have inherited an unrelated nearby POI identity.
 *   5. Motorized junction/dead-end counts under pedestrian-inclusive versus motor-only incidence.
 *
 * Usage: node scripts/audit-parcel-use.mjs [--candidate] [--variant=core|canonical|both] [--strict]
 */
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { ParcelStore } from '../src/world/buildings/parcel-loader.js';
import { classifyBuildingAffordance, AFF_CIVIC } from '../src/sim/citywide-world-intelligence.js';
import { parcelExclusion } from '../src/sim/spatial/parcel-use.js';
import { groundMotorWay } from '../src/world/junction-pins.js';
import { streetIncidence } from './world-compiler/curation.mjs';
import { CIVIC_KIND_NAME, INFERRED_TYP_NAME } from '../src/world/buildings/civic-taxonomy.js';

const argv = process.argv.slice(2);
const strict = argv.includes('--strict');
const variantArg = (argv.find(a => a.startsWith('--variant=')) || '--variant=both').split('=')[1];
const variants = variantArg === 'both' ? ['', '-canonical'] : [variantArg === 'canonical' ? '-canonical' : ''];

const directory = argv.includes('--candidate') ? '.cache/world-review' : 'public/compiled';
const gz = name => gunzipSync(readFileSync(new URL(`../${directory}/${name}.gz`, import.meta.url)));
const json = name => JSON.parse(readFileSync(new URL(`../public/compiled/${name}`, import.meta.url), 'utf8'));
// Explicit OSM tags whose mapped function must not be replaced by a neighbour
// POI, a civicKind heuristic or a height fallback.
const EXPECTED = new Map(Object.entries({
  house: ['home', 'apartment'],
  residential: ['home', 'apartment'],
  detached: ['home', 'apartment'],
  terrace: ['home', 'apartment'],
  school: ['school'],
  kindergarten: ['school'],
  university: ['university'],
  college: ['university'],
  mosque: ['mosque'],
  church: ['civic'],
  hospital: ['hospital'],
  clinic: ['hospital'],
  hotel: ['hotel'],
  office: ['office'],
  train_station: ['station'],
  marketplace: ['market'],
  mall: ['mall'],
  convenience: ['minimarket'],
  industrial: ['civic'],
  warehouse: ['civic'],
  government_office: ['civic'],
  townhall: ['civic'],
  governor_office: ['civic'],
  public_building: ['civic'],
  police: ['civic'],
  fire_station: ['civic'],
}));

function auditVariant(suffix) {
  const rows = JSON.parse(gz(`world${suffix}.json`));
  const parcels = gz(`parcels${suffix}.bin`);
  const store = new ParcelStore(parcels.buffer.slice(parcels.byteOffset, parcels.byteOffset + parcels.byteLength));
  const evidence = gz(`parcels-evidence${suffix}.bin`);
  store.attachEvidence(evidence.buffer.slice(evidence.byteOffset, evidence.byteOffset + evidence.byteLength));

  const semantics = json('sim-semantics.json');
  const enriched = semantics.buildingsById || {};
  const pois = Array.isArray(semantics.pois) ? semantics.pois : [];

  // 34 m POI lookup, matching sim-semantics-runtime's proximity radius.
  const CELL = 34;
  const grid = new Map();
  for (const p of pois) {
    const k = `${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`;
    let a = grid.get(k);
    if (!a) grid.set(k, a = []);
    a.push(p);
  }
  const nearPoi = (x, z) => {
    const gx = Math.floor(x / CELL), gz = Math.floor(z / CELL);
    for (let ix = gx - 1; ix <= gx + 1; ix++) {
      for (let iz = gz - 1; iz <= gz + 1; iz++) {
        const a = grid.get(`${ix},${iz}`);
        if (!a) continue;
        for (const p of a) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 <= CELL * CELL) return p;
      }
    }
    return null;
  };

  const excluded = {};
  const excludedWouldBe = {};
  const roles = {};
  const mismatches = [];
  const conflicts = [];
  const leak = { buildings: 0, roles: {}, samples: [] };
  let buildings = 0, mapped = 0, noParcel = 0;
  const parts = new Map();
  const frontage = { none: 0, vehicle: 0, pedestrian: 0, invalid: 0 };
  const groups = new Map();

  for (const b of rows) {
    if (b.k !== 'b' || !Array.isArray(b.r?.[0])) continue;
    buildings++;
    const part = parts.get(b.id) || 0;
    parts.set(b.id, part + 1);
    const p = store.readInto(b.id, {}, part);
    if (p) {
      if (p.groupId) {
        let group = groups.get(p.groupId);
        if (!group) groups.set(p.groupId, group = { types:new Set(), uses:new Set() });
        group.types.add(p.inferredTyp);
        group.uses.add(p.inferredLu);
      }
      frontage[['none','vehicle','pedestrian'][p.frontAccess]]++;
      if ((p.frontAccess === 0) !== (p.roadClass === 0) ||
          (!p.frontAccess && (p.frontConfidence || p.frontRunPrev || p.frontRunNext)) ||
          p.publicStripM > p.frontClearM + 0.051) frontage.invalid++;
    }
    if (!p) { noParcel++; }
    const reason = parcelExclusion(b, p);
    const aff = classifyBuildingAffordance(b, p);
    roles[aff] = (roles[aff] || 0) + 1;

    if (reason) {
      excluded[reason] = (excluded[reason] || 0) + 1;
      if (aff !== AFF_CIVIC) {
        excludedWouldBe[reason] ??= {};
        excludedWouldBe[reason][aff] = (excludedWouldBe[reason][aff] || 0) + 1;
        if (mismatches.length < 40) mismatches.push({ id: b.id, t: b.t || '', reason, aff, expected: 'civic' });
      }
      continue;
    }

    const t = String(b.t || '').toLowerCase();
    const expected = EXPECTED.get(t);
    if (expected && !expected.includes(aff)) {
      mismatches.push({ id: b.id, t, name: b.n || '', h: b.h, ck: CIVIC_KIND_NAME[p?.civicKind] || '', typ: INFERRED_TYP_NAME[p?.inferredTyp] || '', aff, expected: expected.join('|') });
    }

    const ck = p?.civicKind || 0;
    const ckName = CIVIC_KIND_NAME[ck] || '';
    if ((ck === 10 && t === 'church') || (ck === 11 && t === 'mosque') ||
        (ck === 11 && t === 'place_of_worship' && /\b(?:Masjid|Musholla|Mushola|Surau)\b/i.test(b.n || '')) ||
        (ck === 8 && aff === 'university') || (ck === 9 && aff === 'school')) {
      conflicts.push({ id: b.id, t, name: b.n || '', ck: ckName, aff });
    }

    const ring = b.r[0];
    const cx = ring.reduce((s, v, i) => i % 2 ? s : s + v, 0) / (ring.length / 2);
    const cz = ring.reduce((s, v, i) => i % 2 ? s : s + v, 0) / (ring.length / 2);
    mapped++;
    if (b.id && !enriched[b.id]) {
      const hit = nearPoi(cx, cz);
      if (hit) {
        leak.buildings++;
        const role = semantics.roles?.[hit[2]] || String(hit[2]);
        leak.roles[role] = (leak.roles[role] || 0) + 1;
        if (leak.samples.length < 8) leak.samples.push({ id: b.id, name: b.n || '', t: b.t || '', poi: hit[7] || '', role });
      }
    }
  }

  // Motorized incidence: pedestrian ways must not create junctions or hide dead ends.
  const roads = rows.filter(r => r.k === 'r' && Array.isArray(r.p));
  const q = rows[0].q;
  const inclusive = streetIncidence(roads, q, () => true);
  const motor = streetIncidence(roads, q, groundMotorWay);
  const junctions = inc => { let n = 0; for (const d of inc.degrees.values()) if (d >= 3) n++; return n; };
  const deadEnds = inc => { let n = 0; for (const d of inc.degrees.values()) if (d === 1) n++; return n; };

  return {
    variant: suffix === '-canonical' ? 'canonical' : 'core',
    buildings,
    mapped,
    noParcel,
    frontage,
    groups: groups.size,
    mixedTypeGroups: [...groups.values()].filter(g => g.types.size > 1).length,
    mixedUseGroups: [...groups.values()].filter(g => g.uses.size > 1).length,
    excluded,
    excludedWouldBe,
    roles,
    mismatchCount: mismatches.length,
    mismatches: mismatches.slice(0, 25),
    conflictCount: conflicts.length,
    conflicts: conflicts.slice(0, 12),
    poiLeak: leak,
    incidence: {
      roads: roads.length,
      junctionsInclusive: junctions(inclusive),
      junctionsMotor: junctions(motor),
      deadEndsInclusive: deadEnds(inclusive),
      deadEndsMotor: deadEnds(motor),
    },
  };
}

const report = variants.map(auditVariant);
console.log(JSON.stringify(report, null, 2));

if (strict) {
  const failures = [];
  for (const r of report) {
    if (r.noParcel || r.frontage.invalid) failures.push(`${r.variant}: ${r.noParcel} missing parcels, ${r.frontage.invalid} invalid fronts`);
    if (r.mismatchCount) failures.push(`${r.variant}: ${r.mismatchCount} explicit-tag classification mismatches`);
    if (r.conflictCount) failures.push(`${r.variant}: ${r.conflictCount} civicKind/OSM conflicts`);
    if (Object.keys(r.excludedWouldBe).length) failures.push(`${r.variant}: excluded structures still classified as destinations`);
  }
  if (failures.length) {
    console.error(`\nParcel-use audit failed:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  console.error('\nParcel-use audit passed all admission invariants.');
}
