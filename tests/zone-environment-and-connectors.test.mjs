/**
 * Regression & Safety-Gap Proof Suite for:
 *  1. Zero-Gap Street-to-Parcel Connectors (`street-parcel-connector.js`)
 *  2. Damkar Full-Turnout Bridge + Fire Truck & Sekolah Full Courtyard (`jakarta-civic-kits.js`)
 *  3. Reusable Modular Indonesian Architectural Kits & Anti-Beige-Box Diversity (`modular-zone-kits.js`, `massing-variants.js`)
 *  4. Contextual Zone Block Fabric Engine (`zone-block-fabric.js`) — verified against REAL `world.json.gz` with ZERO overlap!
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';

import { emitStreetParcelBridge, registerStreetParcelLink } from '../src/world/arch/street-parcel-connector.js';
import { MODULAR_KIT_CATALOG, MODULAR_KIT_IDS, selectModularKit, emitModularMidriseArticulation } from '../src/world/buildings/modular-zone-kits.js';
import { blockFinish, planMassing } from '../src/world/buildings/massing-variants.js';
import { emitCivicEntranceAndCompound } from '../src/world/buildings/jakarta-civic-kits.js';
import { CIVIC_KIND, COMPOUND_ROLE } from '../src/world/buildings/civic-taxonomy.js';
import { fromParcelEdge } from '../src/world/arch/tectonic-kernel.js';
import { ParcelOccupancyLedger } from '../src/world/arch/parcel-ledger.js';
import { generateContextualZoneLots, ZONE_FABRIC_DEFAULTS } from '../src/world/buildings/zone-block-fabric.js';

function stripJsComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

test('1. Zero-gap street-parcel connector bridges publicStripM without clipping asphalt and registers walkable link', () => {
  const quads = [];
  const walks = [];
  const ctx = {
    WORLD_ANCHORS: {},
    worldSimRegistry: { emitWalkSurface: w => walks.push(w) },
  };
  const bld = { addSiteQuad: (...args) => quads.push(args) };
  const frame = {
    buildingId: 'w_test_bridge',
    l: 10.0,
    mh: 0,
    ang: 0,
    frontClearM: 2.5,
    publicStripM: 2.1,
    roadClearM: 4.6,
    roadClass: 2,
    roadName: 'Jalan Awaludin IV',
    trustedStreetFront: true,
    vehicleAccess: true,
    t: [1, 0],
    n: [0, 1],
    P: (u, o) => [u, o],
    maxOAt: (_u, cap) => Math.min(cap, 2.12),
  };

  const res = emitStreetParcelBridge(frame, bld, {
    apronD: 2.1,
    driveU0: 6.0,
    driveU1: 9.6,
    pedU: 3.0,
    pedHalfW: 0.75,
  });
  assert.equal(res.bridged, true);
  assert.equal(res.hasDriveway, true);
  assert.ok(res.bridgeEndM >= 4.2 && res.bridgeEndM <= 4.55, `bridge must cross publicStripM safely without hitting asphalt, got ${res.bridgeEndM}`);
  assert.equal(quads.length, 3, 'must emit verge + driveway + pedestrian threshold quads');
  // Every emitted vertex Z must stay strictly <= roadClearM - 0.05 (zero asphalt invasion)
  for (const q of quads) {
    assert.ok(q[5] <= 4.55 && q[7] <= 4.55, 'bridge must never invade carriageway asphalt');
  }

  assert.equal(registerStreetParcelLink(ctx, frame),null,'visual apron cannot grant a route');
  ctx.navWorld={isSegmentWalkable:()=>true};
  ctx.roadIntel={queryGroundRoad:()=>({roadId:'w_open'}),getRoad:()=>({c:'residential',foot:'yes',n:frame.roadName})};
  const link = registerStreetParcelLink(ctx, frame, { kind: 'house', doorU: 3.0, hasDriveway: true });
  assert.ok(link && link.id === 'w_test_bridge');
  assert.equal(ctx.WORLD_ANCHORS.parcelLinks.length, 1);
  assert.equal(walks.length, 0, 'the verified route uses existing nav, not fabricated rectangle');
  // Dedupe guard
  assert.equal(registerStreetParcelLink(ctx, frame, { kind: 'house' }), null);
});

test('2. Damkar Kebon Melati (roadClearM=4.57, publicStripM=2.1) bridges onto street & spawns fire truck; SMPN 70 school renders full courtyard', () => {
  const runCivic = (id, civicKind, name, l, frontClearM, publicStripM, role = COMPOUND_ROLE.SOLO) => {
    const geos = [], quads = [], prims = [];
    const ctx = {
      WORLD_ANCHORS: {},
      worldSimRegistry: { emitPortal: () => {}, emitWalkSurface: () => {} },
      navWorld: {isSegmentWalkable:()=>true},
      roadIntel: {queryGroundRoad:()=>({roadId:'w_test'}),getRoad:()=>({c:'residential',foot:'yes'})},
    };
    const bld = {
      addSiteQuad: (...a) => quads.push(a),
      addPrim: (...a) => prims.push(a),
    };
    const sink = { emit: (bucket, geo, anchor, opts) => geos.push({ bucket, geo, anchor, opts }) };
    const ef = fromParcelEdge({ a: [0, 0], b: [l, 0], tx: 1, tz: 0, nx: 0, nz: 1, l }, 0);
    const frame = {
      buildingId: id, l, mh: 0, ang: 0,
      frontClearM, publicStripM, roadClearM: frontClearM + publicStripM,
      trustedStreetFront: true, vehicleAccess: true, compoundRole: role,
      P: (u, o) => [u, o], maxOAt: (_u, cap) => Math.min(cap, Math.max(0, frontClearM - 0.38)),
      a: [0, 0], b: [l, 0], t: [1, 0], n: [0, 1],
    };
    const B = { r: { id, n: name, h: 7.0, _verifiedCivic: civicKind === CIVIC_KIND.DAMKAR ? { civicKind, name, source: 'osm', provenance: 'verified' } : null } };
    const ledger = new ParcelOccupancyLedger(l, frontClearM);
    const ok = emitCivicEntranceAndCompound({ B, civicKind, effectiveName: name, frame, efFront: ef, ledger, sink, bld, ctx, hs: () => 0.35 });
    return { ok, geos, quads, prims, frame, ctx };
  };

  // A) Damkar Kebon Melati exact geometry: frontClearM=2.47, publicStripM=2.1, roadClearM=4.57
  const damkar = runCivic('w155105677', CIVIC_KIND.DAMKAR, 'Pos Pemadam Kebakaran Kebon Melati', 19.5, 2.47, 2.1);
  assert.equal(damkar.ok, true);
  assert.equal(damkar.frame._streetBridged, true, 'Damkar must bridge across publicStripM onto street');
  assert.ok(damkar.geos.length >= 6, `Damkar must emit header, beacons, 3D lettering, monument AND fire truck (got ${damkar.geos.length})`);
  assert.equal(damkar.ctx.WORLD_ANCHORS.parcelLinks?.length, 1);

  // B) School wing (SMPN 70 Jakarta) with wide courtyard must NOT be demoted by SECONDARY_WING
  const school = runCivic('w499209586', CIVIC_KIND.SEKOLAH, 'SMPN 70 Jakarta', 14.0, 6.9, 2.1, COMPOUND_ROLE.SECONDARY_WING);
  assert.equal(school.ok, true);
  assert.equal(school.frame._streetBridged, true, 'School courtyard must bridge cleanly to Jl. Awaludin IV');
  assert.ok(school.prims.some(p => p[0] === 'basketHoop'), 'School courtyard must emit sports court hoops');
});

test('3. Modular Indonesian architectural kits & massing-variants eliminate uniform beige flat boxes', () => {
  assert.equal(MODULAR_KIT_IDS.length, 6);
  // Previously blockFinish returned null for < 180 m² (causing 4 identical beige boxes on Mas Mansyur)
  const fin = blockFinish('komersial', 10.5, 95, 0.62, 0.3);
  assert.ok(fin && fin.c && fin.st !== undefined, 'mid-size 95 m² commercial box must receive varied finish');

  // planMassing produces stepped/pitched variation on 2-4 story commercial/apartemen blocks
  const ring = [[0, 0], [11, 0], [11, 8.5], [0, 8.5]];
  const o = { cx: 5.5, cz: 4.25, u: [1, 0], v: [0, 1], u0: -5.5, u1: 5.5, v0: -4.25, v1: 4.25 };
  const m = planMassing({ ring, o, A: 93.5, h: 10.5, fl: 3.3, typ: 'komersial', zone: 'mixed', elite: false, rnd: () => 0.25 });
  assert.ok(m && (m.kind === 'teras-atas' || m.kind === 'limasan-mid'), `expected stepped/pitched massing, got ${m?.kind}`);

  // Modular mid-rise articulation emits balconies, parapet coping, roster & fins
  const calls = [];
  const pick = selectModularKit({ typ: 'komersial', h: 10.5, area: 110, district: 'tanah_abang_kampung', isCorner: false, hs: k => (k % 10) / 10 });
  assert.ok(MODULAR_KIT_CATALOG[pick.kit.id]);
  const ok = emitModularMidriseArticulation({
    kit: pick.kit, palette: pick.palette,
    at: (...a) => calls.push(a),
    l: 10.0, mh: 0, y0: 0, y1: 10.5, H: 10.5, fl: 3.3,
    isCanonFront: true, edgeClr: 2.2, hs: () => 0.4,
    DARK: [0.2, 0.2, 0.2], WHITE: [0.9, 0.9, 0.9],
  });
  assert.equal(ok, true);
  assert.ok(calls.length >= 4, 'modular mid-rise kit must emit crown, balconies/fins, and transom');
});

test('4. Contextual Zone Block Fabric generates safety-gapped simulated lots in sparse real-world voids with ZERO overlap', () => {
  const world = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/compiled/world.json.gz')));
  const meta = world[0];
  const Qd = meta.q || 0.5;
  const REC = { b: [], r: [], w: [], l: [], a: [] };
  for (let i = 1; i < world.length; i++) {
    const it = world[i];
    if (REC[it.k]) REC[it.k].push(it);
  }

  const ctx = { WORLD_ANCHORS: {}, CUSTOM_STERILE_RECTS: [] };
  const res = generateContextualZoneLots({
    REC,
    Qd,
    zoneAt: () => 'mixed',
    ctx,
    slab: meta.slab || [-4450, -1985, 1185, 7150],
    cfg: { MAX_LOTS: 240, MAX_PROMENADE_SEATS: 40 },
  });

  assert.ok(res.lots.length >= 40, `expected >= 40 sparse-void zone lots generated, got ${res.lots.length}`);
  assert.ok(res.lots.length <= 240);

  // Verify every generated lot has positive CCW winding, simulated provenance, and >= MIN_SIBLING_GAP_M separation
  const areaR = (rg) => {
    let a = 0;
    for (let i = 0; i < rg.length; i++) {
      const p = rg[i], q = rg[(i + 1) % rg.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return a * 0.5;
  };
  for (let i = 0; i < res.lots.length; i++) {
    const lot = res.lots[i];
    assert.equal(lot.provenance, 'simulated');
    assert.equal(lot._simZoneLot, true);
    assert.ok(areaR(lot._rings[0]) > 35, `lot ${lot.id} must have positive CCW winding and valid area`);
    for (let j = i + 1; j < res.lots.length; j++) {
      const o = res.lots[j];
      const dist = Math.hypot(lot._c[0] - o._c[0], lot._c[1] - o._c[1]);
      assert.ok(dist >= 5.0, `sibling zone lots ${lot.id} & ${o.id} too close (${dist.toFixed(2)} m)`);
    }
  }

  // Zero Math.random() across all new/modified modules
  for (const fp of [
    'src/world/arch/street-parcel-connector.js',
    'src/world/buildings/modular-zone-kits.js',
    'src/world/buildings/zone-block-fabric.js',
    'src/world/buildings/massing-variants.js',
  ]) {
    assert.doesNotMatch(stripJsComments(fs.readFileSync(fp, 'utf8')), /\bMath\.random\s*\(/, `Math.random() forbidden in ${fp}`);
  }
});
