import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {
  SPEC_CR,
  SPEC_H,
  WALL_CLEARANCE_M,
  MIN_TRUNK_WALL_CLEARANCE_M,
  computeTreeInstanceScale,
  effectiveCrownRadius,
  effectiveTreeHeight,
  resolveTreeSpeciesIndex,
  computeRailClearanceRadius,
  signedDistToPolygonWithHoles,
  resolveTreeBuildingClearance,
  createWaterPolyGuard,
} from '../src/world/vegetation/tree-clearance.js';

test('tree-clearance: rejects any tree trunk inside solid building footprint or < 1.30 m from wall', () => {
  for (const sd of [-6.0, -0.1, 0.0, 0.45, 1.29]) {
    const res = resolveTreeBuildingClearance({
      sp: 6, // beringin
      src: 0,
      shr: 1.0,
      hAge: 0.7,
      signedDist: sd,
    });
    assert.equal(res.action, 'drop', `expected drop for signedDist=${sd}`);
  }
});

test('tree-clearance: downshifts wide beringin/trembesi on urban sidewalks so 3D crown never penetrates wall', () => {
  for (const sp of [6, 1, 10, 14, 0]) {
    for (const sd of [1.45, 1.85, 2.40, 3.20, 4.10, 5.50]) {
      const hAge = 0.82;
      const res = resolveTreeBuildingClearance({
        sp,
        src: 0,
        shr: 0.96,
        hAge,
        signedDist: sd,
        seed: sd * 13 + sp,
      });
      assert.notEqual(res.action, 'drop', `expected urban fit at sd=${sd} for sp=${sp}`);
      const gpuScale = computeTreeInstanceScale(0, hAge, res.shr, false);
      const actualEffR = effectiveCrownRadius(res.sp, gpuScale);
      assert.ok(
        actualEffR + WALL_CLEARANCE_M <= sd + 1e-5,
        `crown radius ${actualEffR.toFixed(3)} + ${WALL_CLEARANCE_M} exceeded signedDist ${sd} (sp=${sp}->${res.sp})`
      );
      if (sd < 3.0) {
        assert.ok(
          ![1, 6, 10, 14].includes(res.sp),
          `jungle giant sp=${res.sp} must not remain on narrow ${sd}m urban sidewalk`
        );
      }
    }
  }
});

test('tree-clearance: preserves full park giants in wide open parks without unnecessary shrinking', () => {
  const hAge = 0.65;
  const res = resolveTreeBuildingClearance({
    sp: 6, // beringin CR=8.0
    src: 0,
    shr: 1.0,
    hAge,
    signedDist: 16.0,
  });
  assert.equal(res.action, 'keep');
  assert.equal(res.sp, 6);
  assert.equal(res.shr, 1.0);
});

test('tree-clearance: signedDistToPolygonWithHoles treats open-air courtyards as exterior space bounded by inner walls', () => {
  const outer = [[0, 0], [40, 0], [40, 40], [0, 40]];
  const courtyardHole = [[10, 10], [30, 10], [30, 30], [10, 30]];

  // Inside solid roof slab between outer and hole -> negative signedDist
  const inSolid = signedDistToPolygonWithHoles(5, 20, outer, [courtyardHole]);
  assert.ok(inSolid.sd < 0, `expected negative sd inside solid wing, got ${inSolid.sd}`);
  assert.ok(Math.abs(inSolid.sd - (-5)) < 1e-6);

  // Center of open-air courtyard (20, 20) -> positive +10m clear of inner courtyard walls!
  const inCourt = signedDistToPolygonWithHoles(20, 20, outer, [courtyardHole]);
  assert.ok(Math.abs(inCourt.sd - 10) < 1e-6, `expected +10m courtyard clearance, got ${inCourt.sd}`);

  // Near west inner courtyard wall (12, 20) -> +2m clear, outward normal points +X into courtyard
  const nearInnerWall = signedDistToPolygonWithHoles(12, 20, outer, [courtyardHole]);
  assert.ok(Math.abs(nearInnerWall.sd - 2) < 1e-6);
  assert.ok(nearInnerWall.en[0] > 0.99, `expected normal pointing into courtyard (+X), got ${nearInnerWall.en}`);
});

test('tree-clearance: solver is 100% deterministic across repeated calls', () => {
  const a = resolveTreeBuildingClearance({ sp: 6, src: 0, shr: 1.05, hAge: 0.44, signedDist: 2.75, seed: 42 });
  const b = resolveTreeBuildingClearance({ sp: 6, src: 0, shr: 1.05, hAge: 0.44, signedDist: 2.75, seed: 42 });
  assert.deepEqual(a, b);
  assert.ok(SPEC_CR.length === 16);
  assert.ok(SPEC_H.length === 16);
  assert.ok(MIN_TRUNK_WALL_CLEARANCE_M >= 1.25);
});

test('tree-clearance: resolves canonical string species names instead of coercing to angsana (0)', () => {
  assert.equal(resolveTreeSpeciesIndex('palem'), 3);
  assert.equal(resolveTreeSpeciesIndex('ketapang_tier'), 11);
  assert.equal(resolveTreeSpeciesIndex('tabebuya'), 4);
  assert.equal(resolveTreeSpeciesIndex('tabebuya_yel'), 13);
  assert.equal(resolveTreeSpeciesIndex('bungur'), 5);
  assert.equal(resolveTreeSpeciesIndex('bambu'), 12);
  assert.equal(resolveTreeSpeciesIndex('semak_tropis'), 15);
  assert.equal(resolveTreeSpeciesIndex(7), 7);
  assert.equal(resolveTreeSpeciesIndex(-3), 0);
  assert.equal(resolveTreeSpeciesIndex(99), 15);
});

test('tree-clearance: enforces full 3D crown clearance on ground rails and elevated KRL/MRT viaducts', () => {
  // Ground rail (kind=1): wide trembesi canopy (effCr=8.1m) must clear track envelope + full crown + margin
  const groundLim = computeRailClearanceRadius(1, 4.5, 8.1, 14.0);
  assert.ok(groundLim >= 3.35 + 8.1 + 0.75 - 1e-6, `ground rail clearance ${groundLim} too small`);

  // Elevated KRL viaduct (kind=5, baseHalfW=3.2m): tall tree (H=13m > 5.8m) must clear full U-girder + full 3D crown
  const elevTallLim = computeRailClearanceRadius(5, 3.2, 7.5, 13.0);
  assert.ok(elevTallLim >= 3.2 + 7.5 + 0.90 - 1e-6, `elevated rail tall-tree clearance ${elevTallLim} too small`);

  // Elevated KRL viaduct (kind=5): low compact understory (semak_tropis H=3.5m, effH<=4.0m) stays under viaduct girder
  const compactH = effectiveTreeHeight(15, 0.85);
  assert.ok(compactH <= 5.8, `expected semak_tropis effective height <= 5.8m, got ${compactH}`);
  const elevLowLim = computeRailClearanceRadius(5, 3.2, 2.2, compactH);
  assert.ok(elevLowLim >= 3.2 + 0.85 - 1e-6 && elevLowLim < elevTallLim);
});

test('tree-clearance: createWaterPolyGuard blocks open water and coping edge while preserving dry island holes', () => {
  const lake = [
    [[0, 0], [100, 0], [100, 100], [0, 100]], // outer water shoreline
    [[35, 35], [65, 35], [65, 65], [35, 65]], // dry island hole inside lake
  ];
  const inWater = createWaterPolyGuard([lake]);
  // Open water interior
  assert.equal(inWater(15, 15, 0.90), true);
  assert.equal(inWater(85, 50, 0.90), true);
  // Outside water within 0.90 m coping pad -> blocked
  assert.equal(inWater(-0.5, 50, 0.90), true);
  assert.equal(inWater(100.7, 50, 0.90), true);
  // Safely outside coping pad -> dry land allowed
  assert.equal(inWater(-1.5, 50, 0.90), false);
  assert.equal(inWater(102.0, 50, 0.90), false);
  // Dry island center -> allowed; island shoreline edge (< 0.90 m from water) -> blocked
  assert.equal(inWater(50, 50, 0.90), false);
  assert.equal(inWater(35.4, 50, 0.90), true);
});

test('tree-clearance: city-wide WATERP polygons reject Benhil/Setiabudi/Waduk water trees and Central Park Laguna stays road-clear', () => {
  const recs = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')).toString());
  const q = recs[0].q || 0.5;
  const unpackRings = (rawRings) => rawRings.map((flat) => {
    const pts = [];
    for (let i = 0; i < flat.length; i += 2) pts.push([flat[i] * q, flat[i + 1] * q]);
    return pts;
  });
  const waterPolys = recs.filter(r => r.k === 'a' && r.t === 'wa' && r.r?.[0]).map(r => unpackRings(r.r));
  assert.ok(waterPolys.length >= 90, `expected >= 90 WATERP polygons, got ${waterPolys.length}`);
  const inWater = createWaterPolyGuard(waterPolys);

  // Representative Benhil / Setiabudi / Waduk water centers MUST be rejected
  for (const [label, x, z] of [
    ['Benhil/PAM pond w229027168', -2205, 2337],
    ['Benhil/PAM pond w229027169', -2014, 2226],
    ['Waduk Setiabudi Barat w28192081', -109, 2304],
    ['Waduk Setia Budi Timur w28192125', 158, 2382],
    ['Karet/Setiabudi retention pond w315587880', -373, 2414],
    ['Waduk Melati w28789240', -1034, 1610],
  ]) {
    assert.equal(inWater(x, z, 0.90), true, `${label} (${x}, ${z}) must be flagged as open water`);
  }

  // Central Park regression: stray fPltW (-4022, -885) removed and trimmed fIsl corners clear of roads
  const cpSrc = fs.readFileSync('src/world/landmarks/central-park.js', 'utf8');
  assert.equal(cpSrc.includes('const fPltW = frame(-4022.0, -885.0'), false, 'road-slicing fPltW box must remain removed');
  const roads = recs.filter(r => r.k === 'r' && r.p).map(r => {
    const pts = [];
    for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i] * q, r.p[i + 1] * q]);
    return { id: r.id, hw: (r.w || 3) * 0.5, pts };
  });
  const minRoadClr = (x, z) => {
    let best = Infinity;
    for (const rd of roads) {
      for (let i = 0; i < rd.pts.length - 1; i++) {
        const [ax, az] = rd.pts[i], [bx, bz] = rd.pts[i + 1];
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        const d = Math.hypot(x - (ax + dx * u), z - (az + dz * u)) - rd.hw;
        if (d < best) best = d;
      }
    }
    return best;
  };
  const ang = -0.14, ux = Math.cos(ang), uz = Math.sin(ang), vx = -uz, vz = ux;
  for (const [du, dv] of [[-5.75, -2.0], [5.75, -2.0], [-5.75, 2.0], [5.75, 2.0]]) {
    const px = -4000.5 + ux * du + vx * dv;
    const pz = -872.3 + uz * du + vz * dv;
    const clr = minRoadClr(px, pz);
    assert.ok(clr >= 1.5, `Central Park Laguna fIsl corner (${px.toFixed(1)}, ${pz.toFixed(1)}) road clearance ${clr.toFixed(2)}m < 1.5m`);
  }
});
