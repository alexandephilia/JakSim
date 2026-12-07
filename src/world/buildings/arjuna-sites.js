import { ParcelOccupancyLedger, registerParcelExclusion } from '../arch/parcel-ledger.js';
import { fromLandmarkFrame } from '../arch/tectonic-kernel.js';
import { getRoadCorridorIntel } from '../road-corridor-intel.js';

// Existing proposed shopfronts, not surveyed parcels. Stage 1 only dresses
// sites that Stage 0 has admitted, before vegetation and street furniture bake.
const SHOP_SLOTS = [
  [-4134, -124, 21, 11.5, 11.5, 0], [-4108, -124, 21, 11.5, 13.0, 1],
  [-4056, -124, 21, 11.5, 12.0, 2], [-4056, -80, 21, 11.5, 10.5, 0],
  [-4030, -146, 20, 11.0, 11.8, 1], [-4030, -168, 20, 11.0, 12.5, 2],
];

function corners(frame, halfWidth, back, front) {
  return [frame.P(-halfWidth, back), frame.P(halfWidth, back), frame.P(halfWidth, front), frame.P(-halfWidth, front)];
}

export function createArjunaSites(ctx) {
  const { REC, Qd, SX0, SX1, SZ0, SZ1 } = ctx;
  const roads = getRoadCorridorIntel(ctx);
  const ledger = new ParcelOccupancyLedger(); // Corridor-local ledger in world X,Z.
  for (const group of [REC.b, REC.p]) for (const b of group) {
    const ring = b.r?.[0];
    if (!ring || ring.length < 6) continue;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < ring.length; i += 2) {
      const x = ring[i] * Qd, z = ring[i + 1] * Qd;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    if (x1 < -4460 || x0 > -3820 || z1 < -220 || z0 > 260) continue;
    // 0.3 m here plus the 1.2 m claim margin preserves the OSM setback.
    ledger.reserveForce(x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3, b.id);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (group === REC.b && !b.n && cx >= -4445 && cx <= -3940 && b.h <= 7.8) {
      const dz = Math.abs(cz - (41 + (cx + 3976) * 122 / -474));
      if (dz >= 20 && dz <= 58) { b.h = 11.2 + Math.abs(Math.round(cx * 3 + cz)) % 4 * 1.1; b.st = 2; b.t = 'commercial'; }
    }
  }

  function reserve(cx, cz, w, d, angle, owner) {
    const f = fromLandmarkFrame(cx, cz, angle);
    // Allow for snapping the synthetic shell to the dataset grid.
    const snap = Qd * Math.SQRT1_2;
    const hw = w / 2 + snap, hd = d / 2 + snap;
    const rx = Math.abs(f.tx) * hw + Math.abs(f.tz) * hd;
    const rz = Math.abs(f.tz) * hw + Math.abs(f.tx) * hd;
    if (cx - rx < SX0 + 8 || cx + rx > SX1 - 8 || cz - rz < SZ0 + 8 || cz + rz > SZ1 - 8) return false;
    if (!roads || roads.findGroundRoadAtFootprint(cx, cz, f.tx, f.tz, hw, hd, 4.2) !== null) return false;
    return ledger.tryReserve(cx - rx, cx + rx, cz - rz, cz + rz, owner, 1.2);
  }

  function planShopfronts() {
    const plans = [];
    for (const [i, [x, z, w, d, h, palette]] of SHOP_SLOTS.entries()) {
      const id = '__arjuna_infill_' + i, angle = 0.05, f = fromLandmarkFrame(x, z, angle);
      const front = d / 2, apronDepth = 3.8, backEdge = -front - 0.15;
      const frontEdge = front + apronDepth, center = f.P(0, (backEdge + frontEdge) / 2);
      if (!reserve(...center, w + 0.3, frontEdge - backEdge, angle, id)) continue;
      const body = corners(f, w / 2, -front, front);
      const apron = corners(f, w * 0.46, front, frontEdge);
      const rec = { k: 'b', id, r: [body.flat().map(v => Math.round(v / Qd))],
        h, st: 2, t: 'commercial', lm: { kind: 'own', note: 'Proposed Arjuna shopfront, not a mapped OSM building.' } };
      REC.b.push(rec);
      registerParcelExclusion(ctx, ...f.P(0, front + apronDepth / 2), w * 0.46, apronDepth / 2, angle, id);
      plans.push({ id, x, z, w, d, h, angle, palette, apron });
    }
    return plans;
  }

  return { reserve, planShopfronts };
}
