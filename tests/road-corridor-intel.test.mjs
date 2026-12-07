import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {
  classifyMedianProfile,
  createRoadCorridorIndex,
  samplePolylineAt,
  filletRoadPolyline,
  buildJunctionApronPolygon,
} from '../src/world/road-corridor-intel.js';
import { computeWallAlignedOBB, dominantWallAngle } from '../src/world/arch/tectonic-kernel.js';

function loadRealOsmData() {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const Qd = raw[0].q;
  const pts2 = (a) => {
    const o = [];
    for (let i = 0; i < a.length; i += 2) o.push([a[i] * Qd, a[i + 1] * Qd]);
    return o;
  };
  return {
    roads: raw.slice(1).filter((d) => d.k === 'r').map((r) => ({ ...r, pts: pts2(r.p) })),
    waterways: raw.slice(1).filter((d) => d.k === 'w').map((w) => ({ ...w, pts: pts2(w.p) })),
  };
}

test('grade separation isolates elevated flyovers from ground carriageway envelopes', () => {
  const roads = [
    { id: 'gnd_mw', c: 'motorway', w: 12, y: 0, pts: [[0, 0], [100, 0]] },
    // Elevated flyover crossing perpendicularly at x=50, y=7.2 m
    { id: 'fly_over', c: 'motorway', w: 10, y: 1, bk: 'fly', pts: [[50, -40], [50, 40]] },
    // Ramp that rises continuously from y=0.5m (s=0) to y=6.5m (s=60)
    {
      r: { id: 'ramp_var', c: 'motorway_link', w: 7, y: 1 },
      pl: { p: [[0, 30], [30, 30], [60, 30]] },
      yfn: (s) => 0.5 + (s / 60) * 6.0,
    },
  ];
  const idx = createRoadCorridorIndex(roads);

  // Ground motorway is protected inside half-width (6 m)
  assert.equal(idx.isOnGroundCarriageway(50, 0, 0.0), true);
  // Under the elevated flyover away from the ground motorway MUST remain free!
  assert.equal(idx.isOnGroundCarriageway(50, 20, 0.0), false);
  // Lower touchdown segment of variable ramp (y < 2.2 m at s=0..15) IS ground carriageway
  assert.equal(idx.isOnGroundCarriageway(8, 30, 0.0), true);
  // Elevated segment of variable ramp (y > 3.5 m at s=30..60) is NOT ground carriageway
  assert.equal(idx.isOnGroundCarriageway(52, 30, 0.0), false);
});

test('oriented footprint span guard catches turf corner overhang onto highway shoulder', () => {
  const idx = createRoadCorridorIndex([
    { id: 'mw1', c: 'motorway', w: 12, y: 0, pts: [[0, 0], [100, 0]] },
  ]);
  // Road edge is at z = 6.0 m. A 5.15x5.15 m tile centered at z = 8.4 m has edge at z = 5.825 m -> intrudes!
  assert.equal(idx.checkSegmentSpanClear(50, 8.4, 1, 0, 2.575, 2.575, 0.0), false);
  // Shifted cleanly to z = 9.0 m -> inner edge at z = 6.425 m -> completely clear!
  assert.equal(idx.checkSegmentSpanClear(50, 9.0, 1, 0, 2.575, 2.575, 0.0), true);
});

test('classifyMedianProfile enforces Jakarta toll center median zero-tree rule', () => {
  assert.equal(classifyMedianProfile(0.40, 'toll_center'), 'none');
  assert.equal(classifyMedianProfile(0.95, 'toll_center'), 'jersey_only');
  assert.equal(classifyMedianProfile(1.80, 'toll_center'), 'toll_potted_median');
  assert.equal(classifyMedianProfile(4.50, 'toll_center'), 'toll_potted_median');
  assert.equal(classifyMedianProfile(1.80, 'toll_separator'), 'curbed_shrub_berm');
  assert.equal(classifyMedianProfile(3.60, 'toll_separator'), 'columnar_palm_berm');
  assert.equal(classifyMedianProfile(6.50, 'toll_separator'), 'landscaped_island');
});

test('real OSM Tol Dalam Kota & S. Parman corridor extraction guarantees zero carriageway overlaps + mutation proof', () => {
  const { roads, waterways } = loadRealOsmData();
  const idx = createRoadCorridorIndex(roads);

  const TOL_W = ['w320149213'];
  const TOL_E = ['w413471396', 'w1487818717', 'w1487818718'];
  const BUS_W = ['w514166622', 'w719899977', 'w334448293'];
  const TRK_W = ['w1288756516', 'w320147640', 'w765614258', 'w759836188', 'w413471399'];
  const BUS_E = ['w708010955', 'w1265757790', 'w1236956471', 'w560008940'];
  const TRK_E = ['w687482125', 'w687482124', 'w687482123', 'w692805666', 'w687482122', 'w687482121', 'w687482120', 'w761841242', 'w761841241'];

  const centerRuns = idx.extractParallelMedianStrips({
    leftIds: TOL_W, rightIds: TOL_E, role: 'toll_center', step: 3.6, maxPairGap: 9.5, minClearW: 0.65, edgeMargin: 0.22,
  });
  const centerLen = centerRuns.reduce((acc, r) => acc + r.length, 0);
  assert.ok(centerLen > 700, `Expected >700m continuous Tol Dalam Kota center median, got ${centerLen.toFixed(1)}m`);

  for (const run of centerRuns) {
    for (const s of run.samples) {
      assert.ok(
        s.profile === 'toll_potted_median' || s.profile === 'jersey_only',
        `Center median must never emit tall-tree profile, got ${s.profile}`,
      );
      const clr = idx.minGroundEdgeClearance(s.x, s.z);
      assert.ok(clr >= 0.20, `Center median sample [${s.x.toFixed(1)},${s.z.toFixed(1)}] overlaps road (clear=${clr.toFixed(2)}m)`);
    }
  }

  for (const [label, spec] of [
    ['westSep', { leftIds: TOL_W, rightIds: [...BUS_W, ...TRK_W], role: 'toll_separator', step: 4.0, maxPairGap: 16.0, minClearW: 0.85, edgeMargin: 0.24 }],
    ['eastSep', { leftIds: TOL_E, rightIds: [...BUS_E, ...TRK_E, 'w164123495'], role: 'toll_separator', step: 4.0, maxPairGap: 16.0, minClearW: 0.85, edgeMargin: 0.24 }],
  ]) {
    const runs = idx.extractParallelMedianStrips(spec);
    assert.ok(runs.length >= 1, `Expected >=1 ${label} run`);
    for (const run of runs) {
      for (const s of run.samples) {
        const clr = idx.minGroundEdgeClearance(s.x, s.z);
        assert.ok(clr >= 0.20, `${label} sample [${s.x.toFixed(1)},${s.z.toFixed(1)}] overlaps road (clear=${clr.toFixed(2)}m)`);
      }
    }
  }

  // JPO Tanjung Duren (w436537361) safe piers must ALL clear ground roads >= 0.65 m
  const piers = idx.findSafePierPositions(-3918.0, -828.5, -3842.5, -905.5, { minClear: 0.65, minSpacing: 11.0 });
  assert.ok(piers.length >= 2, `Expected >=2 road-safe JPO piers, got ${piers.length}`);
  for (const p of piers) {
    assert.ok(p.clearance >= 0.65, `JPO pier [${p.x.toFixed(1)},${p.z.toFixed(1)}] clear=${p.clearance.toFixed(2)}m < 0.65m`);
  }

  // East S. Parman outer verge ribbon must stay 100% off carriageway
  const eastVerge = idx.extractOuterRoadsideRibbon({
    wayIds: ['w687482122', 'w687482121', 'w687482120', 'w761841242'],
    towardXZ: [0.70, -0.70],
    offsetFromEdge: 3.1,
    step: 6.5,
    minOtherRoadClear: 1.4,
    minSelfClear: 2.2,
  });
  assert.ok(eastVerge.length >= 1, 'Expected >=1 East S. Parman outer verge run');
  for (const run of eastVerge) {
    for (const s of run.samples) {
      assert.equal(idx.isOnGroundCarriageway(s.x, s.z, 1.0), false);
    }
  }

  // Highway tree allowance rejects trunks inside asphalt and forces columnar clamping near Tol Dalam Kota
  const tolW = idx.getRoad('w320149213');
  const spMid = samplePolylineAt(tolW.pts, tolW.cumLen, tolW.totalLen * 0.4);
  assert.equal(idx.classifyHighwayTreeAllowance(spMid.x, spMid.z, 4.0).allowed, false);

  // MUTATION PROOF: legacy broken hardcoded coords MUST be caught as carriageway overlaps!
  assert.equal(idx.isOnGroundCarriageway(-3955, -948, 0.20), true, 'Old westBermPts [-3955,-948] must fail road guard');
  assert.equal(idx.isOnGroundCarriageway(-4192, -1242, 0.20), true, 'Old tomang vergePts [-4192,-1242] must fail road guard');
  assert.equal(idx.isOnGroundCarriageway(-3896, -894, 0.20), true, 'Old KM post [-3896,-894] must fail road guard');

  // JPO Z-jog clearance proof: JPO Neo Soho (w1103666910 + w1316970112) jog [-4099,-1062]->[-4083.5,-1047.5] MUST reject trees!
  assert.ok(idx.jpoSegmentCount > 0, 'Expected elevated JPO segments indexed from real OSM data');
  assert.equal(idx.isNearJpo(-4091.2, -1054.8, 3.6), true, 'Tree piercing Z-shaped JPO Neo Soho jog must be rejected');
  assert.equal(idx.isNearJpo(-4083.5, -1047.5, 3.6), true, 'Tree at JPO Neo Soho corner landing must be rejected');
  assert.equal(idx.isNearJpo(-4040.0, -1000.0, 3.6), false, 'Clear point away from JPO must remain allowed');

  // Kali Grogol (w28931504) & Jl. Tanjung Duren Raya corridor integrity proof
  const treesSrc = fs.readFileSync('src/world/vegetation/trees-wind-bakes.js', 'utf8');
  const sfSrc = fs.readFileSync('src/world/streetscape/street-furniture.js', 'utf8');
  const roadsSrc = fs.readFileSync('src/world/roads.js', 'utf8');
  assert.ok(treesSrc.includes('ctx.isInOpenWater = isInOpenWater'), 'trees-wind-bakes.js must expose global open-water guard');
  assert.ok(sfSrc.includes('ctx.isInOpenWater'), 'street-furniture.js must guard EXTRA_SHRUBS against open water');
  assert.ok(roadsSrc.includes('kaliGrogolWidthAtZ') && roadsSrc.includes("w1262773421"), 'roads.js must harmonize Kali Grogol CP2 width & Jl. Tanjung Duren Raya 2+2 lanes');

  // Box #3 west bank utility strip & Box #2 BPK PENABUR track MUST stay clear of ground roads & Kali Grogol open water
  const kgRaw = waterways.find((x) => x.id === 'w28931504');
  assert.ok(kgRaw && kgRaw.pts, 'Expected Kali Grogol w28931504 in OSM dataset');
  const kgPts = kgRaw.pts;
  const distToKali = (x, z) => {
    let md = Infinity;
    for (let i = 0; i < kgPts.length - 1; i++) {
      const [ax, az] = kgPts[i], [bx, bz] = kgPts[i + 1];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const d = Math.hypot(ax + dx * u - x, az + dz * u - z);
      if (d < md) md = d;
    }
    return md;
  };
  for (const [bx, bz] of [[-4204.0, -1146.0], [-4221.0, -1167.5], [-4237.5, -1189.5]]) {
    assert.equal(idx.isOnGroundCarriageway(bx, bz, 0.5), false, `Box #3 bank structure [${bx},${bz}] must clear roads`);
    assert.ok(distToKali(bx, bz) >= 13.0, `Box #3 bank structure [${bx},${bz}] must clear Kali Grogol channel (d=${distToKali(bx, bz).toFixed(1)}m)`);
  }
  assert.equal(idx.isOnGroundCarriageway(-4308.5, -1134.0, 2.0), false, 'BPK PENABUR running track center must clear roads');
});

test('filletRoadPolyline preserves endpoints and eliminates sharp polygonal kinks on real Podomoro Avenue OSM ways', () => {
  const straight = [[0, 0], [20, 0], [40, 0]];
  const straightOut = filletRoadPolyline(straight, { roadW: 6 });
  assert.equal(straightOut.length, 3, 'Straight polylines must not add unnecessary vertices');

  const corner90 = [[0, 0], [20, 0], [20, 20]];
  const sm90 = filletRoadPolyline(corner90, { roadW: 6 });
  assert.deepEqual(sm90[0], [0, 0], 'Start endpoint must remain 0.000 m locked');
  assert.deepEqual(sm90[sm90.length - 1], [20, 20], 'End endpoint must remain 0.000 m locked');
  assert.ok(sm90.length >= 5, '90-degree corner must be subdivided into smooth G1 arc segments');

  const maxTurnDeg = (pts) => {
    let best = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1];
      const u0x = b[0] - a[0], u0z = b[1] - a[1], l0 = Math.hypot(u0x, u0z);
      const u1x = c[0] - b[0], u1z = c[1] - b[1], l1 = Math.hypot(u1x, u1z);
      if (l0 < 0.05 || l1 < 0.05) continue;
      const dot = Math.max(-1, Math.min(1, (u0x * u1x + u0z * u1z) / (l0 * l1)));
      const deg = Math.acos(dot) * (180 / Math.PI);
      if (deg > best) best = deg;
    }
    return best;
  };
  assert.ok(maxTurnDeg(sm90) <= 22, `Smoothed 90-deg corner max turn should be <= 22 deg, got ${maxTurnDeg(sm90).toFixed(1)}`);

  const { roads } = loadRealOsmData();
  const podAve = roads.find((r) => r.id === 'w277748514');
  assert.ok(podAve && podAve.pts.length >= 6, 'Expected Podomoro Avenue w277748514 in OSM');
  const rawMax = maxTurnDeg(podAve.pts);
  const smPod = filletRoadPolyline(podAve.pts, { roadW: 5.8 });
  assert.deepEqual(smPod[0], podAve.pts[0]);
  assert.deepEqual(smPod[smPod.length - 1], podAve.pts[podAve.pts.length - 1]);
  assert.ok(maxTurnDeg(smPod) < rawMax * 0.65, `Expected filletRoadPolyline to cut Podomoro Avenue bend (${rawMax.toFixed(1)} -> ${maxTurnDeg(smPod).toFixed(1)})`);
});

test('buildJunctionApronPolygon builds bounded tangent-filleted aprons for 3-arm and 4-arm junctions', () => {
  assert.equal(buildJunctionApronPolygon([0, 0], [{ dx: 1, dz: 0, hw: 4 }, { dx: -1, dz: 0, hw: 4 }]), null);
  const tJunction = buildJunctionApronPolygon([10, 20], [
    { dx: 1, dz: 0, hw: 4.0 },
    { dx: -1, dz: 0, hw: 4.0 },
    { dx: 0, dz: 1, hw: 3.0 },
  ]);
  assert.ok(tJunction && tJunction.armCount === 3 && tJunction.points.length >= 9);
  for (const [x, z] of tJunction.points) {
    const r = Math.hypot(x - 10, z - 20);
    assert.ok(r >= 2.5 && r <= 18.0, `Junction apron vertex radius ${r.toFixed(2)} out of structural bounds`);
  }
  const acuteSlip = buildJunctionApronPolygon([0, 0], [
    { dx: 1, dz: 0, hw: 4.5 },
    { dx: Math.cos(0.32), dz: Math.sin(0.32), hw: 3.0 },
    { dx: -1, dz: 0, hw: 4.5 },
    { dx: 0, dz: -1, hw: 3.5 },
  ]);
  assert.ok(acuteSlip && acuteSlip.armCount === 4);
  for (const [x, z] of acuteSlip.points) {
    assert.ok(Math.hypot(x, z) <= 24.0, 'Acute slip-road junction apron must remain safely bounded');
  }
});

test('wall-aligned OBB & roof kernel eliminate PCA drift on Kantor Lurah (w156922054) and Polsek (w515415643)', () => {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/jakpus.json.gz')));
  const Qd = raw[0].q;
  const getRing = (id) => {
    const b = raw.find((d) => d.k === 'b' && d.id === id);
    assert.ok(b && b.r && b.r[0], `Expected building ${id}`);
    const out = [];
    for (let i = 0; i < b.r[0].length; i += 2) out.push([b.r[0][i] * Qd, b.r[0][i + 1] * Qd]);
    return out;
  };
  const klRing = getRing('w156922054');
  const klObb = computeWallAlignedOBB(klRing);
  const klDeg = klObb.a * (180 / Math.PI);
  assert.ok(Math.abs(klDeg - (-14.6)) < 2.5, `Kantor Lurah wall angle must be ~-14.6 deg, got ${klDeg.toFixed(1)}`);
  assert.ok(klObb.len > 22 && klObb.len < 25.5 && klObb.wid > 18 && klObb.wid < 21.5, `Kantor Lurah OBB bounds expected ~23.8x19.8m, got ${klObb.len.toFixed(1)}x${klObb.wid.toFixed(1)}m`);

  const polRing = getRing('w515415643');
  const polDeg = dominantWallAngle(polRing) * (180 / Math.PI);
  assert.ok(Math.abs(polDeg - (-18.0)) < 2.5, `Polsek Tanjung Duren wall angle mod 90 must be ~-18.0 deg, got ${polDeg.toFixed(1)}`);

  // Mutation-proof source contract: osm-buildings.js ARCH.obb must NOT regress back to PCA covariance!
  const bldgSrc = fs.readFileSync('src/world/buildings/osm-buildings.js', 'utf8');
  assert.equal(bldgSrc.includes('0.5 * Math.atan2(2 * sxz'), false, 'osm-buildings.js ARCH.obb must use dominantWallAngle, never PCA covariance');
  assert.ok(bldgSrc.includes('const a = dominantWallAngle(ring)'), 'osm-buildings.js ARCH.obb must call dominantWallAngle(ring)');
});

test('MTA-Hublife divided median, NW TAR tennis courts, and Rear CP/Tanjung Duren Selatan landmarks satisfy road-clearance contracts', () => {
  const { roads } = loadRealOsmData();
  const dualIds = new Set(['w1091398748', 'w785810161', 'w785810160', 'w842908050']);
  const tuned = roads.map((r) => (dualIds.has(r.id) ? { ...r, w: 3.5 } : r));
  const idx = createRoadCorridorIndex(tuned);

  const mtaMed = idx.extractParallelMedianStrips({
    leftIds: ['w842908050'],
    rightIds: ['w1091398748', 'w785810161', 'w785810160'],
    role: 'arterial_divider',
    step: 3.2,
    maxPairGap: 15.0,
    minClearW: 0.72,
    edgeMargin: 0.14,
    minRunLength: 5.0,
  });
  const totalMedLen = mtaMed.reduce((a, r) => a + r.length, 0);
  assert.ok(mtaMed.length >= 2 && totalMedLen >= 180, `Expected >=180m divided center median along MTA <-> Hublife corridor, got ${totalMedLen.toFixed(1)}m`);
  let hasSkybridgeZone = false;
  for (const run of mtaMed) {
    for (const s of run.samples) {
      assert.equal(idx.isOnGroundCarriageway(s.x, s.z, 0.10), false, `MTA-Hublife median sample [${s.x.toFixed(1)},${s.z.toFixed(1)}] must stay clear of carriageways`);
      if (Math.hypot(s.x - (-3879.0), s.z - (-414.0)) < 5.0) hasSkybridgeZone = true;
    }
  }
  assert.equal(hasSkybridgeZone, true, 'Expected divided center median to span right through the Hublife skybridge corridor (-3879, -414)');

  // Verify ALL 4 corners + center + edge midpoints of NW TAR 2 Outdoor Tennis Courts (-4018, -451, ang=0.43, 30x21m) clear ALL roads by >= 1.0 m!
  assert.equal(
    idx.checkSegmentSpanClear(-4018.0, -451.0, Math.cos(0.43), Math.sin(0.43), 15.0, 10.5, 1.0),
    true,
    'NW TAR 2 Outdoor Tennis Courts entire 30x21m footprint must clear all ground carriageways by >= 1.0 m',
  );

  // Verify Gedung Teknik Podomoro University (-4171.0, -508.7, ang=0.3288, 86x17m) clears ALL ground roads by >= 1.8 m!
  const podTuned = tuned.map((r) => (/Podomoro Avenue/i.test(r.n || '') && (r.w || 4) < 5.6 ? { ...r, w: 5.8 } : r));
  const podIdx = createRoadCorridorIndex(podTuned);
  const gtAng = Math.atan2(-510.5 - (-539.5), -4133.5 - (-4218.5));
  assert.equal(
    podIdx.checkSegmentSpanClear(-4171.0, -508.7, Math.cos(gtAng), Math.sin(gtAng), 43.0, 8.5, 1.8),
    true,
    'Gedung Teknik Podomoro University 86x17m footprint must stay >= 1.8m clear of Jl. Podomoro Avenue and side roads',
  );
  // Verify Podomoro Ave drop-off median strip (between w277748915/w1121999417 and w277748233) extracts cleanly with zero road overlap!
  const dropMed = podIdx.extractParallelMedianStrips({
    leftIds: ['w277748915', 'w1121999417'],
    rightIds: ['w277748233'],
    role: 'arterial_divider',
    step: 3.4,
    maxPairGap: 18.0,
    minClearW: 0.85,
    edgeMargin: 0.22,
    minRunLength: 5.0,
  });
  assert.ok(dropMed.length >= 1 && dropMed.reduce((a, r) => a + r.length, 0) >= 70, 'Expected >=70m Podomoro Ave drop-off landscaped median');
});
