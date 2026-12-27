import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {
  ROAD_CURVE_DEFAULTS,
  clampMiterNormal,
  pushBeveledStrip,
  emitRoundedBullnoseEndCap,
  extractBeveledSideRuns,
  recessRunEndsForBullnose,
} from '../src/world/road-bevel-geometry.js';
import { createRoadCorridorIndex, buildJunctionApronPolygon } from '../src/world/road-corridor-intel.js';
import { filletGroundRoad } from '../src/world/roads.js';

function makePL(pts) {
  const c = [0];
  for (let i = 1; i < pts.length; i++) {
    c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const L = c[c.length - 1];
  return {
    p: pts,
    c,
    L,
    normals() {
      const n = pts.length;
      const out = [];
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const l = Math.hypot(dx, dz) || 1;
        out.push([dz / l, -dx / l]);
      }
      return out;
    },
  };
}

function makeBuf() {
  const b = { P: [], N: [], C: [], quads: 0 };
  const pushQ = (buf, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz, c0, c1) => {
    buf.quads++;
    const verts = [[ax, ay, az], [bx, by, bz], [cx, cy, cz], [ax, ay, az], [cx, cy, cz], [dx, dy, dz]];
    for (const [x, y, z] of verts) {
      buf.P.push(x, y, z);
      buf.N.push(nx, ny, nz);
    }
    buf.C.push(...c0, ...c0, ...c1, ...c0, ...c1, ...c1);
  };
  return { b, pushQ };
}

test('pushBeveledStrip emits 5 chamfered quads with 45-degree bevel normals on both flanks', () => {
  const { b, pushQ } = makeBuf();
  pushBeveledStrip(
    b, pushQ, 1,
    0, 0, 0, 2,
    1.8, 0, 1.8, 2,
    0.66, 0.48, -0.05,
    -1, 0, 1, 0,
    [0.65, 0.64, 0.61], [0.34, 0.34, 0.33], [0.42, 0.41, 0.38]
  );
  assert.equal(b.quads, 5, 'expected top + inner bevel + inner riser + outer bevel + outer riser');
  for (let i = 0; i < b.P.length; i++) {
    assert.ok(Number.isFinite(b.P[i]) && Number.isFinite(b.N[i]), 'all vertices & normals must be finite');
  }
  let bevelVerts = 0;
  for (let i = 1; i < b.N.length; i += 3) {
    if (Math.abs(b.N[i] - 0.7071) < 0.01) bevelVerts++;
  }
  assert.equal(bevelVerts, 12, 'both 45-degree chamfer bevel strips must carry ~0.7071 Y normals');
});

test('emitRoundedBullnoseEndCap produces upward +Y CCW winding on all 4 (side, endDir) orientations and recessRunEndsForBullnose stays inside boundary', () => {
  for (const [sd, ox] of [[1, 2.0], [-1, -2.0]]) {
    for (const endDir of [-1, 1]) {
      const { b, pushQ } = makeBuf();
      emitRoundedBullnoseEndCap(
        b, pushQ, sd,
        0, 0, ox, 0,
        0, 1, endDir,
        0.66, 0.48, -0.05,
        [0.65, 0.64, 0.61], [0.34, 0.34, 0.33]
      );
      assert.equal(b.quads, ROAD_CURVE_DEFAULTS.bullnoseSegments * 2, `sd=${sd} endDir=${endDir} emits all bullnose quads`);
      // Check every top-apron triangle (even quad index: 0, 2, 4, ...) has geometric cross-product Y >= 0 (front-facing UP!)
      for (let qIdx = 0; qIdx < b.quads; qIdx += 2) {
        for (let tri = 0; tri < 2; tri++) {
          const base = (qIdx * 6 + tri * 3) * 3;
          const ax = b.P[base], ay = b.P[base + 1], az = b.P[base + 2];
          const bx = b.P[base + 3], by = b.P[base + 4], bz = b.P[base + 5];
          const cx = b.P[base + 6], cy = b.P[base + 7], cz = b.P[base + 8];
          const abx = bx - ax, abz = bz - az;
          const acx = cx - ax, acz = cz - az;
          const crossY = abz * acx - abx * acz;
          assert.ok(crossY >= -1e-6, `top apron triangle must face UP (+Y) for sd=${sd}, endDir=${endDir}, q=${qIdx}, tri=${tri} (got ${crossY})`);
        }
      }
    }
  }

  // Verify recessed bullnose pulls straight slab inward so cap finishes strictly inside original [0, 10] bounds
  const run = {
    segs: [{ aIx: 4, aIz: 0, bIx: 4, bIz: 10, aOx: 6, aOz: 0, bOx: 6, bOz: 10, tx: 0, tz: 1 }],
    capStart: true,
    capEnd: true,
  };
  const { startCapLen, endCapLen } = recessRunEndsForBullnose(run, 4, 6);
  assert.ok(startCapLen >= 0.5 && endCapLen >= 0.5, `wide sidewalk keeps deep rounded bullnose (${startCapLen.toFixed(2)}, ${endCapLen.toFixed(2)})`);
  assert.ok(Math.abs(run.segs[0].aIz - startCapLen) < 1e-6, 'start pulled inward by exact startCapLen');
  assert.ok(Math.abs(run.segs[0].bIz - (10 - endCapLen)) < 1e-6, 'end pulled inward by exact endCapLen');
});

test('extractBeveledSideRuns preserves sharp 90-degree bends and splits cleanly around cross-roads with dual bullnose caps', () => {
  const [mx, mz] = clampMiterNormal(2.5, 0, 1.32);
  assert.ok(Math.hypot(mx, mz) <= 1.3201, 'clampMiterNormal bounds extreme miter spikes');

  // 90-degree L-bend road
  const filleted = filletGroundRoad({ id: 'bend1', w: 8 }, [[0, 0], [0, 30], [30, 30]], false);
  const plBend = makePL(filleted);
  const runsBend = extractBeveledSideRuns(plBend, 4.0, 6.0, 4.2, 4.2, 0, null, null, null, 2.0, null, false, false);
  assert.equal(runsBend.length, 1, 'curved road side stays continuous without dropped bend gaps');
  assert.ok(runsBend[0].segs.length >= 10, `smooth curved run emits dense arc segments while coalescing straight tangents (got ${runsBend[0].segs.length})`);
  assert.equal(runsBend[0].capStart, true);
  assert.equal(runsBend[0].capEnd, true);

  // Straight road coalesces collinear substeps into 1 single strip (zero memory bloat)
  const plStraight = makePL([[0, 0], [0, 60]]);
  const runsStraight = extractBeveledSideRuns(plStraight, 4.0, 6.0, 4.2, 4.2, 0, null, null, null, 2.4, null, false, false);
  assert.equal(runsStraight.length, 1);
  assert.equal(runsStraight[0].segs.length, 1, 'collinear straight sidewalk run coalesces into 1 single beveled strip');

  // Straight road crossed at z=25 by a perpendicular road keepout
  const plCross = makePL([[0, 0], [0, 50]]);
  const runsSplit = extractBeveledSideRuns(
    plCross, 4.0, 6.0, 4.2, 4.2, 0, null, null, null, 2.0,
    (midX, midZ) => Math.abs(midZ - 25) < 4.0,
    false, false
  );
  assert.equal(runsSplit.length, 2, 'cross-road keepout cleanly splits sidewalk/kanstin into 2 runs');
  assert.ok(runsSplit[0].capStart && runsSplit[0].capEnd, 'run before crossing gets bullnose caps on both ends');
  assert.ok(runsSplit[1].capStart && runsSplit[1].capEnd, 'run after crossing gets bullnose caps on both ends');
});

test('Gambir real world roads: smooth filleted Busway curve, 8-step junction apron, and zero sidewalk/kanstin intrusion into w458897497 Busway', () => {
  const worldPath = new URL('../public/compiled/world.json.gz', import.meta.url);
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(worldPath)).toString('utf8'));
  const records = Array.isArray(raw) ? raw : (raw.r || []);
  const q = records.find(x => x.k === 'meta')?.q || 0.5;
  const decode = arr => {
    const out = [];
    for (let i = 0; i + 1 < arr.length; i += 2) out.push([arr[i] * q, arr[i + 1] * q]);
    return out;
  };

  // Extract all surface motor + Busway roads around Gambir (-6.17648, 106.83096 -> XZ ~ 380, -790)
  const localRoads = [];
  for (const r of records) {
    if (r.k !== 'r' || r.y || r.underpass || r.bk || !r.p || r.p.length < 4) continue;
    if (!/^(primary|secondary|tertiary|residential|unclassified|service|living_street|trunk|motorway|busway)(_link)?$/.test(r.c || '')) continue;
    const pts = decode(r.p);
    if (!pts.some(([x, z]) => x > 310 && x < 460 && z > -860 && z < -710)) continue;
    const sm = filletGroundRoad(r, pts, false);
    localRoads.push({ r, pl: makePL(sm) });
  }
  assert.ok(localRoads.length >= 6, `expected Gambir local road cluster (got ${localRoads.length})`);

  const busway = localRoads.find(it => it.r.id === 'w458897497');
  assert.ok(busway, 'Gambir TransJakarta Busway Koridor 2 (w458897497) must exist');
  assert.ok(busway.pl.p.length >= 8, `filleted Gambir Busway curve must have smooth dense vertices (got ${busway.pl.p.length})`);

  // Verify junction apron polygon uses >= 8 arc steps per corner
  const apron = buildJunctionApronPolygon([380, -790], [
    { dx: 1, dz: 0, hw: 4 },
    { dx: 0, dz: 1, hw: 4 },
    { dx: -1, dz: 0, hw: 4 },
    { dx: 0, dz: -1, hw: 4 },
  ]);
  assert.ok(apron && apron.points.length >= 32, `8-step 4-arm junction apron must have >= 32 vertices (got ${apron?.points.length})`);

  // Build keepout index and verify zero sidewalk/kanstin substeps from neighboring arterials intrude into w458897497 Busway!
  const keepout = createRoadCorridorIndex(localRoads);
  const exSet = new Set();
  const opts = { excludeIds: exSet, driveOnly: true };
  let totalChecked = 0;
  let buswayIntrusions = 0;

  for (const it of localRoads) {
    if (it.r.c === 'busway') continue;
    const guard = (midX, midZ, aIx, aIz, bIx, bIz, aOx, aOz, bOx, bOz) => {
      exSet.clear();
      exSet.add(it.r.id);
      if (keepout.isOnGroundCarriageway(midX, midZ, 0.06, opts)) return true;
      if (keepout.isOnGroundCarriageway((aIx + bIx) * 0.5, (aIz + bIz) * 0.5, -0.10, opts)) return true;
      if (keepout.isOnGroundCarriageway((aOx + bOx) * 0.5, (aOz + bOz) * 0.5, -0.10, opts)) return true;
      return false;
    };
    const hw = (it.r.w || 6) * 0.5;
    for (let sdi = 0; sdi < 2; sdi++) {
      const runs = extractBeveledSideRuns(it.pl, hw + 0.245, hw + 2.1, 4.2, 4.2, sdi, null, null, null, 2.4, guard, false, false);
      for (const run of runs) {
        for (const s of run.segs) {
          totalChecked++;
          const midX = (s.aIx + s.bIx + s.aOx + s.bOx) * 0.25;
          const midZ = (s.aIz + s.bIz + s.aOz + s.bOz) * 0.25;
          const hit = keepout.queryGroundRoad(midX, midZ, { includeIds: new Set(['w458897497']), driveOnly: true });
          if (hit && hit.edgeClearance < 0.0) buswayIntrusions++;
        }
      }
    }
  }
  assert.ok(totalChecked > 20, `expected Gambir sidewalk segments checked (got ${totalChecked})`);
  assert.equal(buswayIntrusions, 0, 'ZERO sidewalk deck segments may intrude into w458897497 TransJakarta Busway');
});
