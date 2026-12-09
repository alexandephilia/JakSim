import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import {
  DPR_GATES, DPR_PRECINCT, DPR_SW_GROUNDS, DPR_WEST_ROAD_ID, dprFenceRuns, inDprPrecinct, inPoly, rectFrameOf,
} from '../src/world/landmarks/dpr-precinct-plan.js';

const RAW = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const Qd = RAW[0].q;
const pts2 = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] * Qd, a[i + 1] * Qd]); return o; };
const byId = id => RAW.find(x => (x.k === 'a' || x.k === 'r' || x.k === 'b') && x.id === id);
const ring = id => pts2(byId(id).r[0]);
const westRoad = pts2(byId(DPR_WEST_ROAD_ID).p);
const runs = dprFenceRuns(westRoad, pts2(byId('w367725602').p));
const near = (x, z, bb, pad) => x > bb[0] - pad && x < bb[2] + pad && z > bb[1] - pad && z < bb[3] + pad;
const bbOf = p => p.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [Infinity, Infinity, -Infinity, -Infinity]);
const samples = (p, step = 2) => {
  const o = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az);
    for (let s = 0; s <= L; s += step) o.push([ax + (bx - ax) * s / L, az + (bz - az) * s / L]);
  }
  return o;
};
const distSeg = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
  return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
};

test('precinct holds the whole parliament site, including the SW grounds the old ban polygon left open', () => {
  for (const id of [DPR_SW_GROUNDS.field, DPR_SW_GROUNDS.garden, ...DPR_SW_GROUNDS.parterres, 'w1372619986']) {
    for (const [x, z] of ring(id)) assert.ok(inDprPrecinct(x, z), `${id} vertex ${x},${z} outside the precinct`);
  }
  const [rx, rz] = DPR_SW_GROUNDS.roundabout.c;
  for (const id of ['w1032586920', 'w1032586918']) {
    for (const [x, z] of pts2(byId(id).p)) assert.ok(inDprPrecinct(x, z), `Taman Bundaran ring road ${id} must be banned from through traffic`);
  }
  assert.ok(inDprPrecinct(rx, rz));
  for (const id of ['w28799352', DPR_WEST_ROAD_ID]) {
    const p = pts2(byId(id).p), m = p[Math.floor(p.length / 2)];
    assert.ok(!inDprPrecinct(m[0], m[1]), `public road ${id} must stay outside the precinct`);
  }
});

test('fence runs never cross buildings, the SW lawns, or a carriageway', () => {
  const lawns = [DPR_SW_GROUNDS.field, DPR_SW_GROUNDS.garden, ...DPR_SW_GROUNDS.parterres].map(ring);
  const bld = RAW.filter(x => x.k === 'b' && x.r).map(b => pts2(b.r[0])).filter(r => near(r[0][0], r[0][1], [-3460, 2480, -2540, 3240], 60)).map(r => ({ r, bb: bbOf(r) }));
  const roads = RAW.filter(x => x.k === 'r' && /trunk|primary|secondary|motorway/.test(x.c)).map(r => ({ p: pts2(r.p), w: r.w || 6 }))
    .filter(r => r.p.some(([x, z]) => near(x, z, [-3460, 2480, -2540, 3240], 0)));
  assert.equal(runs.length, 5);
  for (const run of runs) {
    for (const [x, z] of samples(run.p)) {
      for (const l of lawns) assert.ok(!inPoly(x, z, l), `${run.id} fence crosses a SW lawn at ${x.toFixed(1)},${z.toFixed(1)}`);
      for (const rd of roads) for (let i = 0; i + 1 < rd.p.length; i++) {
        assert.ok(distSeg(x, z, rd.p[i], rd.p[i + 1]) > rd.w / 2 + 1.5, `${run.id} fence on a carriageway at ${x.toFixed(1)},${z.toFixed(1)}`);
      }
    }
    for (const [x, z] of samples(run.p, 6)) {
      const hit = bld.find(b => near(x, z, b.bb, 0) && inPoly(x, z, b.r));
      if (run.id.startsWith('front') || run.id === 'north') assert.ok(!hit, `${run.id} fence runs through a building at ${x.toFixed(1)},${z.toFixed(1)}`);
    }
  }
  const north = runs.find(r => r.id === 'north').p, nRoad = pts2(byId('w367725602').p);
  for (const [x, z] of samples(north)) assert.ok(Math.min(...nRoad.slice(1).map((b, i) => distSeg(x, z, nRoad[i], b))) > 3.5, `north fence on its perimeter road at ${x.toFixed(1)},${z.toFixed(1)}`);
  const west = runs.find(r => r.id === 'west').p;
  const g = DPR_GATES.pancasila.at;
  assert.ok(Math.min(...west.slice(1).map((b, i) => distSeg(g[0], g[1], west[i], b))) < 2, 'Gerbang Pancasila must sit on the west fence line');
});

test('SW parterre rectangles resolve to a 46 x 28 m frame', () => {
  for (const id of DPR_SW_GROUNDS.parterres) {
    const f = rectFrameOf(ring(id));
    assert.ok(f.L > 42 && f.L < 50 && f.W > 25 && f.W < 31, `${id} frame ${f.L.toFixed(1)} x ${f.W.toFixed(1)}`);
  }
});

test('the three guessed DPR perimeters are gone', () => {
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const traffic = strip(readFileSync(new URL('../src/sim/traffic.js', import.meta.url), 'utf8'));
  const dpr = strip(readFileSync(new URL('../src/world/landmarks/senayan-gbk-dpr.js', import.meta.url), 'utf8'));
  const trees = strip(readFileSync(new URL('../src/world/vegetation/trees-wind-bakes.js', import.meta.url), 'utf8'));
  assert.doesNotMatch(traffic, /_DPR_BAN_POLY/);
  assert.match(traffic, /inDprPrecinct/);
  assert.doesNotMatch(dpr, /const dprLoop/);
  assert.match(dpr, /dprFenceRuns\(/);
  assert.doesNotMatch(trees, /const dprScreen/);
});

test('west fence run is clipped by interpolation, reaching both z limits', async () => {
  const { clipPolylineZ } = await import('../src/world/landmarks/dpr-precinct-plan.js');
  const out = clipPolylineZ([[0, 0], [0, 10], [5, 30], [5, 50]], 5, 40);
  assert.deepEqual(out[0], [0, 5]);
  assert.deepEqual(out[out.length - 1], [5, 40]);
  assert.equal(out.length, 4);
});

test('main gate: OSM driveways pass through vehicle openings, never a pier or wall; gate replaces the OSM gate-line fence', async () => {
  const { DPR_MAIN_GATE, dprMainGateUV, isDprMainGateBarrier } = await import('../src/world/landmarks/dpr-precinct-plan.js');
  const half = DPR_MAIN_GATE.pierW / 2;
  const solids = [...DPR_MAIN_GATE.pairs.flat().map(u => [u - half, u + half]), ...DPR_MAIN_GATE.walls];
  for (const id of ['w765761688', 'w765761689']) {
    const p = pts2(byId(id).p).map(([x, z]) => dprMainGateUV(x, z));
    let hit = null;
    for (let i = 0; i + 1 < p.length; i++) {
      const [a, b] = [p[i], p[i + 1]];
      if (a[1] * b[1] <= 0 && a[1] !== b[1]) hit = a[0] + (b[0] - a[0]) * (-a[1]) / (b[1] - a[1]);
    }
    assert.ok(hit !== null, `${id} crosses the gate line`);
    const op = DPR_MAIN_GATE.openings.find(o => o.kind === 'gate' && hit - 1.75 >= o.u0 && hit + 1.75 <= o.u1);
    assert.ok(op, `${id} at u=${hit.toFixed(1)} fits a vehicle opening`);
    assert.ok(!solids.some(([a, b]) => hit + 1.75 > a && hit - 1.75 < b), `${id} clear of piers and walls`);
  }
  for (const [a, b] of solids) for (const o of DPR_MAIN_GATE.openings) assert.ok(b <= o.u0 + 1e-6 || a >= o.u1 - 1e-6, `solid ${a}..${b} overlaps opening ${o.u0}..${o.u1}`);
  const fences = RAW.filter(x => x.k === 'bar').flatMap(x => x.d || []);
  const gateLine = (fences.length ? fences : []).filter(b => isDprMainGateBarrier(pts2(b.p)));
  assert.ok(fences.length === 0 || gateLine.length >= 1, 'the OSM gate-line fence is recognised');
  const ends = runs.filter(r => r.id.startsWith('front')).map(r => r.p);
  assert.ok(Math.abs(dprMainGateUV(...ends[0].at(-1))[0] - DPR_MAIN_GATE.u0) < 0.3 && Math.abs(dprMainGateUV(...ends[0].at(-1))[1]) < 0.3);
  assert.ok(Math.abs(dprMainGateUV(...ends[1][0])[0] - DPR_MAIN_GATE.u1) < 0.3 && Math.abs(dprMainGateUV(...ends[1][0])[1]) < 0.3);
});

test('Gerbang Pancasila spans its real Jl. Gelora driveways, main videotron sits off-road, and tennis court w119772914 is not duplicated', async () => {
  const { DPR_MAIN_VIDEOTRON_UV, DPR_WEST_FENCE_Z, DPR_MAIN_GATE } = await import('../src/world/landmarks/dpr-precinct-plan.js');
  // 1) Jl. Gelora west fence continues south past Gerbang Pancasila (z~3207) down to Sport Centre / Lapangan Tennis MPR
  assert.ok(DPR_WEST_FENCE_Z[1] >= 3300, `west fence must continue past Gerbang Pancasila, got z1=${DPR_WEST_FENCE_Z[1]}`);
  // 2) Gerbang Pancasila sits at the real Jl. Gelora plaza spanning w802334799 & w765761687 (not north service gate w1032586917)
  assert.deepEqual(DPR_GATES.pancasila.driveways, ['w802334799', 'w765761687']);
  assert.ok(DPR_GATES.pancasila.at[1] > 3195 && DPR_GATES.pancasila.at[1] < 3220, 'Gerbang Pancasila sits on the real Jl. Gelora mouth');
  assert.ok(DPR_GATES.geloraService && DPR_GATES.geloraService.driveway === 'w1032586917', 'north service gate preserved separately');
  // 3) LED videotron sits strictly OUTSIDE the NW exit carriageway (u < -36 m, clear of opening u=-27.4..-15.4)
  assert.ok(DPR_MAIN_VIDEOTRON_UV[0] <= DPR_MAIN_GATE.u0 - 6.0, `videotron u=${DPR_MAIN_VIDEOTRON_UV[0]} must sit well outside NW exit lane`);
  // 4) Lapangan Tennis MPR Senayan (-3265, 3271) is never duplicated inside jaksel-env-details.js
  const envDetails = readFileSync(new URL('../src/world/streetscape/jaksel-env-details.js', import.meta.url), 'utf8');
  assert.doesNotMatch(envDetails, /\[\s*-3265\s*,\s*3271\b/, 'duplicate tennis court at -3265,3271 must not exist in jaksel-env-details.js');
  // 5) Guard against TDZ crashes: DPR mesh helpers must be declared BEFORE addDet('w1372619986')
  const dprSrc = readFileSync(new URL('../src/world/landmarks/senayan-gbk-dpr.js', import.meta.url), 'utf8');
  const idxHelpers = dprSrc.indexOf('const mkDprMesh =');
  const idxKura = dprSrc.indexOf("addDet('w1372619986'");
  assert.ok(idxHelpers > 0 && idxKura > idxHelpers, 'mkDprMesh/pushRoofQuadW must be declared before synchronous addDet(w1372619986) to prevent TDZ ReferenceError');
});
