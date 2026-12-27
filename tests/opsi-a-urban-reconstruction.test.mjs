import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {
  shouldPreserveRealBuilding,
  reconstructUrbanParcelFabric,
  detectMotorRoundabouts,
  isInsideRoundabout,
} from '../src/world/buildings/zone-block-fabric.js';
import { solveParcelFrame } from '../src/world/buildings/parcel-composer.js';
import { FRONT_ACCESS } from '../src/world/buildings/civic-taxonomy.js';

test('1. Opsi A 7-category admission preserves 100% of Tier A landmarks, high-rises, named, typed & large buildings while targeting crooked anonymous low-rise OSM', () => {
  const opts = { bespokeJacketIds: new Set(['w_jacket']), architectureRegions: { w_reg: 'menteng' } };
  // Must preserve
  assert.equal(shouldPreserveRealBuilding({ id: 'w_lm', lm: { kind: 'own' }, h: 8 }, 60, opts), true);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_mon', mon: 1, h: 132 }, 400, opts), true);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_named', n: 'KFC Sabang', h: 7 }, 90, opts), true);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_typed', t: 'mosque', h: 9 }, 110, opts), true);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_high', h: 24, lv: 6 }, 140, opts), true);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_apt', _parcelTyp: 'apartemen', h: 12 }, 180, opts), true);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_large', h: 8 }, 260, opts), true);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_jacket', h: 8 }, 80, opts), true);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_reg', h: 8 }, 80, opts), true);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_civic', _parcelCivicKind: 2, h: 7 }, 80, opts), true);

  // Must purge & replace (crooked anonymous untyped low-rise < 16m & < 240 m^2)
  assert.equal(shouldPreserveRealBuilding({ id: 'w_anon_kampung', h: 6.5, _parcelTyp: 'kampung' }, 48, opts), false);
  assert.equal(shouldPreserveRealBuilding({ id: 'ov_anon_box', h: 6.0, t: 'yes', _parcelTyp: 'rumah' }, 85, opts), false);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_anon_ruko', h: 9.5, _parcelTyp: 'ruko' }, 110, opts), false);
  // Anonymous crooked low-rise residential & commercial OSM blobs (<16m, <240 m^2) + <35 m^2 unnamed slivers must be replaced/purged!
  assert.equal(shouldPreserveRealBuilding({ id: 'w_anon_house', t: 'house', h: 6.5 }, 75, opts), false);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_anon_res', t: 'residential', h: 7.0 }, 95, opts), false);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_anon_comm', t: 'commercial', h: 9.0 }, 110, opts), false);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_anon_sliver', t: 'office', h: 6.0 }, 24, opts), false);
  // Anonymous ground building sitting directly on a motor carriageway must be purged!
  const mockClashRoad = { minGroundEdgeClearance: () => -1.2 };
  assert.equal(shouldPreserveRealBuilding({ id: 'w_road_clash', t: 'office', h: 10, _c: [0, 0] }, 300, { ...opts, roadIntel: mockClashRoad }), false);
  // Streetscape props must enforce roundabout exclusion, bin offset re-check, and full carriageway clearance!
  const sfSrc = fs.readFileSync('src/world/streetscape/street-furniture.js', 'utf8');
  assert.ok(sfSrc.includes('isInsideRoundabout('), 'street-furniture.js must exclude motor roundabouts');
  assert.ok(sfSrc.includes('const binX = px + tx * 1.85, binZ = pz + tz * 1.85;'), 'sidewalk bin offset must re-validate clearance');
  assert.ok(sfSrc.includes('inBld(px, pz, 0.65) || onWater(px, pz)'), 'PLN poles must check exact inBld & onWater before emitting cables');
  // Stray unnamed tiny wall-less canopy/roof/shed blobs purged; named SPBU or large canopies preserved!
  assert.equal(shouldPreserveRealBuilding({ id: 'w_stray_roof', t: 'roof', h: 4 }, 42, opts), false);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_stray_gazebo', t: 'gazebo', h: 3.5 }, 24, opts), false);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_stray_shelter', t: 'shelter', h: 3.2 }, 18, opts), false);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_spbu_roof', n: 'SPBU Shell', t: 'roof', h: 5 }, 85, opts), true);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_big_roof', t: 'roof', h: 5 }, 320, opts), true);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_anon_construction', t: 'construction', h: 8 }, 150, opts), false);
  assert.equal(shouldPreserveRealBuilding({ id: 'w_anon_garage', t: 'garage', h: 4 }, 110, opts), false);
  const osmBldSrc = fs.readFileSync('src/world/buildings/osm-buildings.js', 'utf8');
  assert.ok(osmBldSrc.includes('if (r.dome && (Array.isArray(r.dome) || r.lm || BESPOKE_DET_IDS.has(r.id))) {\n      r.civRoof = true;'), 'legacy dome emit must set r.civRoof = true so emitCivicMacro never stacks a second mosque roof');
});

test('2. Evidence-backed road-aligned reconstruction produces zero lots on empty land/parks/water/HI and crisp road-aligned parcels inside proven urban blocks', () => {
  const REC = {
    r: [
      { id: 'r_res', c: 'residential', w: 6, p: [-80, 0, 80, 0] },
      { id: 'r_gang_cross', c: 'living_street', w: 1, p: [-10, 0, -10, 68] },
      { id: 'r_art', c: 'primary', w: 12, p: [-80, 70, 80, 70] },
    ],
    w: [{ r: [[30, 5, 70, 5, 70, 35, 30, 35]] }],
    a: [{ t: 'pk', r: [[-70, -40, -30, -40, -30, -5, -70, -5]] }],
    l: [],
    b: [],
  };

  // Empty purgedEvidence -> ZERO lots invented anywhere!
  const empty = reconstructUrbanParcelFabric({
    keptBuildings: [],
    purgedEvidence: [],
    REC,
    Qd: 1,
    slab: [-300, -300, 300, 300],
  });
  assert.equal(empty.lots.length, 0, 'must never fabricate buildings where no urban evidence existed');

  // Seed urban evidence ONLY along X in [-20, 20] near r_res, r_art, AND Row-2 interior court (z=26)
  const purgedEvidence = [];
  for (let x = -20; x <= 20; x += 8) {
    purgedEvidence.push({ cx: x, cz: 10, h: 6.5, typ: 'kampung' });
    purgedEvidence.push({ cx: x, cz: 26, h: 6.2, typ: 'kampung' });
    purgedEvidence.push({ cx: x, cz: 58, h: 9.5, typ: 'ruko' });
  }
  const mockRoadIntel = {
    isOnGroundCarriageway: (_x, z, pad) => Math.abs(z) < 3 + pad || Math.abs(z - 70) < 6 + pad,
    queryGroundRoad: (x, z, o) => {
      const d0 = Math.abs(z) - 3, d1 = Math.abs(z - 70) - 6;
      const use0 = d0 <= d1;
      const clr = use0 ? d0 : d1;
      if (clr > (o?.maxDist ?? 24)) return null;
      return { edgeClearance: clr, projX: x, projZ: use0 ? 0 : 70 };
    },
  };
  const keptReal = { id: 'w_kept_mosque', t: 'mosque', r: [[0, 6, 12, 6, 12, 18, 0, 18]], h: 10 };
  const res = reconstructUrbanParcelFabric({
    keptBuildings: [keptReal],
    purgedEvidence,
    REC,
    Qd: 1,
    roadIntel: mockRoadIntel,
    slab: [-300, -300, 300, 300],
    zoneAt: (_x, z) => (z > 40 ? 'ruko' : 'mixed'),
  });
  assert.ok(res.lots.length >= 6, `expected >= 6 reconstructed parcels, got ${res.lots.length}`);
  assert.ok(res.stats.byClass.row2 >= 1, `Pass 2 must reconstruct Row-2 interior court parcels (got ${res.stats.byClass.row2})`);
  assert.ok(res.lots.every(l => l.provenance === 'simulated' && l._reconstructedParcel === true && l._rowAligned === true));
  assert.ok(res.lots.some(l => l._parcelClass === 'ruko'), 'primary corridor with ruko evidence must generate ruko parcels');
  // ZERO reconstructed houses may EVER straddle the 1m cross-gang at x = -10, AND every lot (Pass 1 + Pass 2) MUST have positive signed areaR > 0 (outward wall normals)!
  for (const lot of res.lots) {
    const rg = lot._rings[0];
    let signedA = 0;
    for (let i = 0; i < rg.length; i++) {
      const p = rg[i], q = rg[(i + 1) % rg.length];
      signedA += p[0] * q[1] - q[0] * p[1];
    }
    assert.ok(signedA > 0, `reconstructed parcel ${lot.id} (${lot._parcelClass}) has inverted winding (signedA=${signedA}) -> would backface-cull walls!`);
    const xs = rg.map(p => p[0]);
    const minLx = Math.min(...xs), maxLx = Math.max(...xs);
    assert.equal(minLx < -10 && maxLx > -10, false, `reconstructed parcel ${lot.id} must NEVER straddle 1m living_street gang at x=-10`);
  }

  // Verify solveParcelFrame hydrates trustedStreetFront=true & legal access on reconstructed parcels!
  const sample = res.lots[0];
  const frame = solveParcelFrame({ r: sample, ring: sample._rings[0], seed: 1, mh: 0 }, null, null, null);
  assert.equal(frame.trustedStreetFront, true, 'reconstructed streetfront parcel must have trustedStreetFront=true');
  assert.equal(frame.edgeIdx, 0, 'edge 0 must remain canonical front edge');
  assert.equal(frame.frontAccess, FRONT_ACCESS.VEHICLE);
  assert.ok(frame.frontClearM >= 1.1);
});

test('3. Full real-world Jakarta atlas Opsi A reconstruction eliminates crooked anonymous mass, preserves HI/water safety & uses zero Math.random()', () => {
  const src = fs.readFileSync('src/world/buildings/zone-block-fabric.js', 'utf8');
  assert.equal(/\bMath\.random\s*\(/.test(src), false, 'zone-block-fabric.js must never call Math.random()');

  const world = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/compiled/world.json.gz')));
  const meta = world[0];
  const Qd = meta.q || 0.5;
  const REC = { b: [], r: [], w: [], l: [], a: [] };
  let HIREC = null;
  for (let i = 1; i < world.length; i++) {
    const it = world[i];
    if (REC[it.k]) REC[it.k].push(it);
    else if (it.k === 'hi') HIREC = it;
  }
  const polyArea = (flat) => {
    let a = 0; const n = flat.length >> 1;
    for (let i = 0, j = n - 1; i < n; j = i++) a += flat[j * 2] * flat[i * 2 + 1] - flat[i * 2] * flat[j * 2 + 1];
    return Math.abs(a) * 0.5 * Qd * Qd;
  };
  const motorRoundabouts = detectMotorRoundabouts(REC, Qd);
  assert.ok(motorRoundabouts.length >= 5, `expected >= 5 motor roundabouts detected in Jakarta atlas, got ${motorRoundabouts.length}`);
  assert.ok(motorRoundabouts.some(rb => rb.id === 'w18058268'), 'must detect Menteng roundabout w18058268');

  const kept = [], ev = [];
  for (const r of REC.b) {
    if (r.siteRole === 'held' || r.siteRole === 'roof-child') continue;
    const A = r.r?.[0] ? polyArea(r.r[0]) : 0;
    let c0 = null;
    if (r.r?.[0]) {
      const f = r.r[0]; let cx = 0, cz = 0; const n = f.length >> 1;
      for (let i = 0; i < n; i++) { cx += f[i * 2] * Qd; cz += f[i * 2 + 1] * Qd; }
      c0 = [cx / n, cz / n];
    }
    const rEval = c0 ? { ...r, _c: c0 } : r;
    if (shouldPreserveRealBuilding(rEval, A, { roundabouts: motorRoundabouts })) kept.push(rEval);
    else if (A >= 10 && c0) {
      ev.push({ cx: c0[0], cz: c0[1], h: r.h || 6, typ: r._parcelTyp || '', zone: r.zone || '' });
    }
  }
  const res = reconstructUrbanParcelFabric({
    keptBuildings: kept,
    purgedEvidence: ev,
    REC,
    Qd,
    roundabouts: motorRoundabouts,
    ctx: { state: { HIREC }, CUSTOM_STERILE_RECTS: [] },
    slab: meta.slab || [-4450, -1985, 1185, 7150],
  });
  const keptInRb = kept.filter(b => b._c && !b.n && !b.lm && !b.own && isInsideRoundabout(b._c[0], b._c[1], motorRoundabouts, 0));
  const recoInRb = res.lots.filter(l => isInsideRoundabout(l._c[0], l._c[1], motorRoundabouts, 0));
  assert.equal(keptInRb.length, 0, `ZERO anonymous OSM buildings may remain inside motor roundabout islands (found ${keptInRb.length})`);
  assert.equal(recoInRb.length, 0, `ZERO reconstructed parcels may spawn inside motor roundabout islands (found ${recoInRb.length})`);
  assert.ok(kept.length >= 15000, 'must preserve all real landmarks, named/typed, high-rise & large buildings');
  assert.ok(ev.length >= 70000, 'must purge crooked anonymous low-rise OSM/Overture mass');
  assert.ok(res.lots.length >= 18000 && res.lots.length <= 52000, `reconstructed count out of expected range: ${res.lots.length}`);
  assert.ok(kept.length + res.lots.length < REC.b.length * 0.72, 'Opsi A must substantially reduce raw building polygon bloat');
});
