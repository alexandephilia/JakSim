import test from 'node:test';
import assert from 'node:assert/strict';
import {
  safeInset,
  safeRoofBox,
  createRoofPlacer,
  dominantWallAngle,
  distToRingBoundary,
  pointInRing,
  ringSignedArea,
} from '../src/world/arch/tectonic-kernel.js';
import {
  ParcelOccupancyLedger,
  registerParcelExclusion,
} from '../src/world/arch/parcel-ledger.js';
import {
  solveParcelFrame,
  emitApronQuad,
  emitRoadsideDrainAndCurb,
  emitBuildingPerimeterDressing,
} from '../src/world/buildings/parcel-composer.js';

// Concave L-shaped building footprint (aligned to 0 / 90 deg walls)
const L_RING = [
  [0, 0], [36, 0], [36, 14], [14, 14], [14, 34], [0, 34],
];

// Rectangular building with a central open-air courtyard hole
const COURTYARD_OUTER = [[0, 0], [44, 0], [44, 36], [0, 36]];
const COURTYARD_HOLE = [[12, 10], [32, 10], [32, 26], [12, 26]];

test('safeInset preserves winding and containment, and returns null on narrow bowtie-prone footprints', () => {
  const valid = safeInset(COURTYARD_OUTER, 2.0);
  assert.ok(valid && valid.length === 4);
  assert.ok(ringSignedArea(valid) * ringSignedArea(COURTYARD_OUTER) > 0, 'Winding must be preserved');
  for (const [x, z] of valid) {
    assert.equal(pointInRing(x, z, COURTYARD_OUTER), true, 'Every inset vertex must lie inside outer ring');
  }

  // Negative/edge proof: narrow 2.5m strip inset by 1.5m would self-intersect -> MUST return null
  const narrowStrip = [[0, 0], [20, 0], [20, 2.5], [0, 2.5]];
  assert.equal(safeInset(narrowStrip, 1.5), null, 'Over-inset narrow strip must return null rather than bowtie');
});

test('dominantWallAngle stays orthogonal on concave L-shaped buildings (vs PCA diagonal drift)', () => {
  const ang = dominantWallAngle(L_RING);
  const mod90 = Math.abs(((ang % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2));
  const errDeg = Math.min(mod90, Math.PI / 2 - mod90) * (180 / Math.PI);
  assert.ok(errDeg < 1.0, `Expected wall-aligned angle within 1 deg, got ${errDeg.toFixed(2)} deg`);

  // Rotated L-ring by 30 degrees must track 30 deg mod 90
  const rad = Math.PI / 6;
  const c = Math.cos(rad), s = Math.sin(rad);
  const rotL = L_RING.map(([x, z]) => [x * c - z * s, x * s + z * c]);
  const rAng = dominantWallAngle(rotL);
  const diff = Math.abs((((rAng - rad) % (Math.PI / 2)) + Math.PI * 1.5) % (Math.PI / 2) - Math.PI / 4);
  const rErrDeg = Math.abs(diff - Math.PI / 4) * (180 / Math.PI);
  assert.ok(rErrDeg < 1.5, `Expected rotated L-ring angle ~30 deg, error=${rErrDeg.toFixed(2)} deg`);
});

test('safeRoofBox enforces >= 1.8m margin inside concave L-ring and never overhangs courtyard holes', () => {
  for (const [label, ring, holes] of [
    ['L-ring', L_RING, null],
    ['Courtyard building', COURTYARD_OUTER, [COURTYARD_HOLE]],
  ]) {
    const box = safeRoofBox(ring, { margin: 1.8, holes, minW: 3.0, minD: 2.5 });
    assert.ok(box, `${label}: expected valid roof box`);

    const hw = box.pw * 0.5;
    const hd = box.pd * 0.5;
    const corners = [
      [box.cu - hw, box.cv - hd],
      [box.cu + hw, box.cv - hd],
      [box.cu + hw, box.cv + hd],
      [box.cu - hw, box.cv + hd],
    ];
    for (const [u, v] of corners) {
      const [wx, wz] = box.fr.P(u, v);
      assert.equal(pointInRing(wx, wz, ring), true, `${label}: roof box corner escaped outer footprint`);
      if (holes) {
        for (const h of holes) {
          assert.equal(pointInRing(wx, wz, h), false, `${label}: roof box corner overhung courtyard hole!`);
        }
      }
      const clearance = distToRingBoundary(wx, wz, ring, holes);
      assert.ok(clearance >= 1.75, `${label}: corner clearance ${clearance.toFixed(2)}m violated >= 1.8m margin`);
    }
  }

  // Negative proof: tiny 4m x 4m roof cannot satisfy 1.8m margin + 3.2m minW -> MUST return null
  const tiny = [[0, 0], [4, 0], [4, 4], [0, 4]];
  assert.equal(safeRoofBox(tiny, { margin: 1.8 }), null, 'Tiny footprint must return null instead of overhanging');
});

test('ParcelOccupancyLedger prevents overlapping forecourt reservations & registerParcelExclusion deduplicates', () => {
  const ledger = new ParcelOccupancyLedger(20, 8);
  assert.equal(ledger.tryReserve(-2, 2, 0.5, 3.0, 'canopy'), true);
  // Negative proof: overlapping reservation must fail
  assert.equal(ledger.tryReserve(0, 4, 1.0, 3.5, 'pylon'), false, 'Overlapping pylon must be rejected');
  // Non-overlapping slot succeeds
  const slotU = ledger.findFreeSlotU(1.5, 0.5, 3.0, -9, 9);
  assert.ok(slotU !== null && Math.abs(slotU) > 2.5, 'Free slot must lie outside reserved canopy zone');
  assert.equal(ledger.tryReserve(slotU - 0.75, slotU + 0.75, 0.5, 3.0, 'pylon'), true);

  const ctx = {};
  registerParcelExclusion(ctx, 100, -200, 6, 4, 0, 'mall_gate');
  registerParcelExclusion(ctx, 101, -200.5, 6, 4, 0, 'mall_gate_dup'); // within 2.8m -> deduped
  assert.equal(ctx.CUSTOM_STERILE_RECTS.length, 1);
  assert.equal(ctx.CUSTOM_STERILE_RECTS[0].x0, 94);
  assert.equal(ctx.CUSTOM_STERILE_RECTS[0].x1, 106);
  // Negative proof: a differently sized claim next door is not a duplicate and must survive
  registerParcelExclusion(ctx, 102, -200, 2, 9, 0, 'neighbor_drive');
  assert.equal(ctx.CUSTOM_STERILE_RECTS.length, 2);
});

test('a re-streamed parcel site stays deduplicated after >64 other registrations (no rect, no ownership claim)', () => {
  const claims = [];
  const ctx = { _surfaceOwnership: { claim: (spec) => claims.push(spec) }, state: {} };
  registerParcelExclusion(ctx, 300, 400, 7, 5, 0, 'minimarket_forecourt');
  assert.equal(ctx.CUSTOM_STERILE_RECTS.length, 1);
  assert.equal(claims.length, 1);
  // 100 other Tier-B parcels stream in between (the old 64-entry window forgot the site here).
  for (let i = 0; i < 100; i++) registerParcelExclusion(ctx, 300 + 40 * (i + 1), 400, 3, 3, 0, 'rowhouse');
  assert.equal(ctx.CUSTOM_STERILE_RECTS.length, 101);
  // Same parcel re-emitted after panning back: jitter under the 2.8 m tolerance, different tag.
  registerParcelExclusion(ctx, 300.4, 400.3, 7, 5, 0, 'minimarket_forecourt');
  assert.equal(ctx.CUSTOM_STERILE_RECTS.length, 101, 're-streamed site appended a duplicate sterile rect');
  assert.equal(claims.length, 101, 're-streamed site re-claimed the surface ownership index');
  // A site 3 m away is a genuinely different claim and must still register.
  registerParcelExclusion(ctx, 304, 400, 7, 5, 0, 'second_gate');
  assert.equal(ctx.CUSTOM_STERILE_RECTS.length, 102);
  assert.equal(claims.length, 102);
});

test('createRoofPlacer rejects concave L-notch intrusion and packs multiple rooftop items with zero OBB overlap', () => {
  const rp = createRoofPlacer(L_RING, null, null, pointInRing, null, 1.8);
  // Box centered at (14, 14) with hw=6, hd=6 has corners at (8,8),(20,8),(20,20),(8,20) — corner (20,20) is outside L_RING,
  // and even a box centered at (10, 10) with hw=5, hd=5 has corners inside L_RING except (15,15) if stretched:
  // Test box centered at (9.5, 9.5) with hw=5.5, hd=5.5 -> edge reaches x=15,z=15 while L-notch is at (14,14)!
  assert.equal(rp.fitRect(9.5, 9.5, 5.5, 5.5, false, 1.8), false, 'Reflex notch (14,14) intrusion must be rejected');

  // Pack 4 rooftop items inside L_RING and verify strict containment + non-overlapping OBBs
  const placed = [];
  for (let i = 0; i < 4; i++) {
    const pt = rp.pick(50 + i * 7, 1.2, 0.9, true, 1.8);
    if (pt) placed.push(pt);
  }
  assert.ok(placed.length >= 2, 'Expected multiple valid rooftop slots on L-ring');
  for (const [x, z] of placed) {
    assert.equal(pointInRing(x, z, L_RING), true, 'Placed rooftop item must stay inside L_RING');
    assert.ok(distToRingBoundary(x, z, L_RING) >= 1.8 + 0.85, 'Placed item must preserve >= 1.8m parapet margin');
  }
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      const dx = Math.abs(placed[i][0] - placed[j][0]);
      const dz = Math.abs(placed[i][1] - placed[j][1]);
      assert.ok(dx >= 2.0 || dz >= 1.8, `Rooftop items (${i},${j}) overlapped or violated clearance`);
    }
  }
});

test('solveParcelFrame + emitApronQuad tapers forecourt cleanly along oblique road without asphalt encroachment', () => {
  // Building frontage along z=0 from x=0 to x=20 facing +Z (CCW ring so edge 0 is [0,0]->[20,0] with outward normal (0,+1)?)
  // Note: for edge a->b, nx = dz/l, nz = -dx/l. To get +Z outward normal (0, +1), dx must be < 0: [20,0] -> [0,0].
  const ring = [[20, 0], [0, 0], [0, -12], [20, -12]];
  // Oblique road edge z = 6.0 - 0.22 * x (x=0 -> z=6.0m, x=20 -> z=1.6m)
  const roadEdgeAtX = x => 6.0 - 0.22 * x;
  const roadNear = (x, z) => roadEdgeAtX(x) - z;
  const B = { r: { id: 'test_oblique' }, ring, mh: 0, typ: 'komersial', A: 240 };

  const frame = solveParcelFrame(B, null, roadNear, null);
  assert.ok(frame, 'Expected valid ParcelFrame');
  assert.ok(frame.frontClearL < frame.frontClearR - 1.5, 'Oblique road must yield tapered left/right clearance');

  const quads = [];
  const prims = [];
  const mockBld = {
    addSiteQuad: (ax, az, bx, bz, cx, cz, dx, dz) => quads.push([[ax, az], [bx, bz], [cx, cz], [dx, dz]]),
    addPrim: (u, x, y, z) => prims.push({ u, x, z }),
  };

  emitApronQuad(frame, mockBld, 0.04, frame.l - 0.04, 0.02, 5.5, 0.024, [1, 1, 1], 0, 0, 4.0);
  emitRoadsideDrainAndCurb(frame, mockBld, 0.04, frame.l - 0.04, 5.5, 4, 8, 'bw');
  assert.ok(quads.length >= 2, 'Expected tapered apron and drain/curb quads');

  for (const q of quads) {
    for (const [qx, qz] of q) {
      assert.ok(qz <= roadEdgeAtX(qx) - 0.30, `Apron/curb vertex (${qx.toFixed(2)}, ${qz.toFixed(2)}) encroached oblique road (${roadEdgeAtX(qx).toFixed(2)})`);
    }
  }

  // Ledger & roadNear coordination in emitBuildingPerimeterDressing
  frame.ledger.reserveForce(0, frame.l, 0, 4.0, 'parking_gate');
  emitBuildingPerimeterDressing(B, frame, () => 0.4, mockBld, roadNear);
  const frontBollards = prims.filter(p => p.u === 'bollard' && p.z > 0);
  assert.equal(frontBollards.length, 0, 'Bollards must be blocked when parking_gate owns the front ledger');
});
