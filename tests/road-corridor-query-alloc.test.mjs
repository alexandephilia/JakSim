import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';

// queryGroundRoad/minGroundEdgeClearance/isOnGroundCarriageway run allocation-free per segment (iPhone boot jetsam).
// They must still return exactly the nearest ground carriageway, checked against a brute-force scan.

let seed = 0x9e3779b9;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const CLS = ['primary', 'secondary', 'residential', 'service', 'motorway', 'trunk', 'footway', 'busway'];

function makeRoads(n) {
  const roads = [];
  for (let i = 0; i < n; i++) {
    const pts = [[rnd() * 1200 - 600, rnd() * 1200 - 600]];
    const k = 2 + Math.floor(rnd() * 5);
    for (let j = 1; j < k; j++) pts.push([pts[j - 1][0] + (rnd() - 0.5) * 160, pts[j - 1][1] + (rnd() - 0.5) * 160]);
    roads.push({ r: { id: 'w' + i, c: CLS[Math.floor(rnd() * CLS.length)], w: 3 + rnd() * 9 }, pts });
  }
  return roads;
}

const DRIVE = /^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|residential|unclassified|living_street|service|busway)$/;
function brute(roads, x, z, o) {
  const maxDist = o.maxDist ?? 24, driveOnly = o.driveOnly !== false;
  let best = null, bestClear = Infinity;
  for (const rd of roads) {
    const c = rd.r.c;
    if (driveOnly && !DRIVE.test(c)) continue;
    if (o.highwayOnly && !/^(motorway|motorway_link|busway)$/.test(c)) continue;
    if (o.excludeService && c === 'service') continue;
    if (o.excludeIds && o.excludeIds.has(rd.r.id)) continue;
    for (let j = 0; j < rd.pts.length - 1; j++) {
      const [ax, az] = rd.pts[j], [bx, bz] = rd.pts[j + 1];
      if (Math.hypot(bx - ax, bz - az) < 0.05) continue;
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2));
      const qx = ax + dx * t, qz = az + dz * t, dist = Math.hypot(x - qx, z - qz), ec = dist - rd.r.w / 2;
      if (ec < bestClear && ec <= maxDist) { bestClear = ec; best = { id: rd.r.id, ec, qx, qz, dist, tx: dx / Math.sqrt(l2), tz: dz / Math.sqrt(l2) }; }
    }
  }
  return best;
}

test('ground road queries match a brute-force nearest-segment scan', () => {
  const roads = makeRoads(260);
  const idx = createRoadCorridorIndex(roads);
  const close = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} vs ${b}`);
  const OPTS = [undefined, {}, { maxDist: 6 }, { maxDist: 40, highwayOnly: true }, { driveOnly: false, maxDist: 12 }, { excludeService: true }, { excludeIds: new Set(['w3', 'w7', 'w11']) }];
  let hits = 0;
  for (let i = 0; i < 4000; i++) {
    const x = rnd() * 1300 - 650, z = rnd() * 1300 - 650, o = OPTS[i % OPTS.length];
    const ref = brute(roads, x, z, o || {}), got = idx.queryGroundRoad(x, z, o);
    if (!ref) { assert.equal(got, null, `miss ${i}`); assert.equal(idx.minGroundEdgeClearance(x, z, o), Infinity); continue; }
    hits++;
    assert.equal(got.roadId, ref.id, `road ${i}`);
    close(got.edgeClearance, ref.ec, 'clear'); close(got.projX, ref.qx, 'qx'); close(got.projZ, ref.qz, 'qz');
    // At a shared polyline vertex two segments tie; only the tangent may differ, so check it is a unit vector.
    close(Math.hypot(got.tx, got.tz), 1, 'tangent');
    if (got.dist > 1e-6) { close(got.nx, (x - ref.qx) / ref.dist, 'nx'); close(got.nz, (z - ref.qz) / ref.dist, 'nz'); }
    assert.equal(idx.minGroundEdgeClearance(x, z, o), got.edgeClearance);
  }
  assert.ok(hits > 1500, `only ${hits} hits`);
  for (let i = 0; i < 3000; i++) {
    const x = rnd() * 1300 - 650, z = rnd() * 1300 - 650, pad = rnd() * 3;
    const ref = brute(roads, x, z, { maxDist: Math.max(pad + 2, 16) });
    assert.equal(idx.isOnGroundCarriageway(x, z, pad), !!ref && ref.ec < pad, `carriageway ${i}`);
  }
});
