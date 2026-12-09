import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import {
  SHANGRI_LA, AYANA, KARET_ROADS, KARET_TREES, KARET_NO_TREE_RECTS,
  roadEdgeRun, distToPolyline, ayanaCanopyColumns, colonnadeSections,
} from '../src/world/landmarks/karet-hotels-plan.js';

const raw = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
const q = raw[0].q;
const pairs = a => Array.from({ length: a.length / 2 }, (_, i) => [a[2 * i] * q, a[2 * i + 1] * q]);
const BLD = raw.filter(r => r.k === 'b' && r.r?.[0]).map(r => ({ id: r.id, ring: pairs(r.r[0]) }));
const ROADS = new Map(raw.filter(r => r.k === 'r').map(r => [r.id, { c: r.c, w: r.w, pts: pairs(r.p) }]));
const ringOf = id => BLD.find(b => b.id === id).ring;

const inside = (p, rg) => {
  let c = false;
  for (let i = 0, j = rg.length - 1; i < rg.length; j = i++) {
    const [xi, zi] = rg[i], [xj, zj] = rg[j];
    if ((zi > p[1]) !== (zj > p[1]) && p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
};
const signedDist = (p, rg) => (inside(p, rg) ? -1 : 1) * distToPolyline(p, [...rg, rg[0]]);
const near = p => BLD.filter(b => b.ring.some(v => Math.abs(v[0] - p[0]) < 250 && Math.abs(v[1] - p[1]) < 250));
/** Clearance from p to every nearby building footprint except those listed. */
const bldClear = (p, except = []) => Math.min(...near(p).filter(b => !except.includes(b.id)).map(b => signedDist(p, b.ring)));
const carriageClear = p => Math.min(...[...ROADS.values()].filter(r => r.pts.some(v => Math.abs(v[0] - p[0]) < 200 && Math.abs(v[1] - p[1]) < 200))
  .map(r => distToPolyline(p, r.pts) - (r.w || 3) / 2));

test('road centrelines in the plan match the extract', () => {
  for (const [id, r] of Object.entries(KARET_ROADS)) {
    const x = ROADS.get(id);
    assert.ok(x, id);
    assert.equal(x.w, r.w, id);
    assert.equal(x.pts.length, r.pts.length, id);
    x.pts.forEach((p, i) => assert.ok(Math.hypot(p[0] - r.pts[i][0], p[1] - r.pts[i][1]) < 0.3, `${id}[${i}]`));
  }
});

test('Shangri-La roof elements stand on the podium and clear the tower', () => {
  const pod = ringOf(SHANGRI_LA.podiumId), tower = ringOf(SHANGRI_LA.towerId);
  const a = Math.atan2(9.5, 37), u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
  const { cx, cz, n, pitch, apronW, apronL } = SHANGRI_LA.courts;
  for (let i = 0; i < n; i++) {
    const du = (i - (n - 1) / 2) * pitch;
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const p = [cx + u[0] * (du + su * apronW / 2) + v[0] * sv * apronL / 2, cz + u[1] * (du + su * apronW / 2) + v[1] * sv * apronL / 2];
      assert.ok(signedDist(p, pod) < -0.8, `court corner ${p} on podium`);
      assert.ok(signedDist(p, tower) > 1.5, `court corner ${p} clear of tower`);
    }
  }
  const L = SHANGRI_LA.checkerLawn;
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    const p = [L.cx + u[0] * su * L.size / 2 + v[0] * sv * L.size / 2, L.cz + u[1] * su * L.size / 2 + v[1] * sv * L.size / 2];
    assert.ok(signedDist(p, pod) < -0.8, `lawn corner ${p}`);
  }
});

test('ground-level garden pieces stay off every building and carriageway', () => {
  const pts = [
    ...SHANGRI_LA.pool.ctrl,
    ...['pavilion', 'pergola'].flatMap(k => { const e = SHANGRI_LA[k]; return [[e.cx - e.w / 2 - 1, e.cz - e.d / 2 - 1], [e.cx + e.w / 2 + 1, e.cz + e.d / 2 + 1], [e.cx - e.w / 2 - 1, e.cz + e.d / 2 + 1], [e.cx + e.w / 2 + 1, e.cz - e.d / 2 - 1]]; }),
  ];
  for (const p of pts) {
    assert.ok(bldClear(p) > 2.0, `${p} building clearance ${bldClear(p)}`);
    assert.ok(carriageClear(p) > 2.0, `${p} road clearance`);
  }
  for (const s of colonnadeSections()) {
    for (const p of [s.inner, s.outer]) {
      assert.ok(bldClear(p) > 1.0, `colonnade ${p}`);
      assert.ok(carriageClear(p) > 1.2, `colonnade ${p} road`);
    }
  }
  assert.ok(colonnadeSections().length >= 8);
});

test('boundary walls run behind the sidewalk without cutting buildings or other roads', () => {
  const runs = [
    [SHANGRI_LA.westWall, roadEdgeRun(SHANGRI_LA.westWall.roadId, SHANGRI_LA.westWall.offset, 1, ...SHANGRI_LA.westWall.z, 2)],
    [SHANGRI_LA.southWall, roadEdgeRun(SHANGRI_LA.southWall.roadId, SHANGRI_LA.southWall.offset, 0, ...SHANGRI_LA.southWall.x, 2)],
    [SHANGRI_LA.gate.fence, roadEdgeRun(SHANGRI_LA.gate.fence.roadId, SHANGRI_LA.gate.fence.offset, 0, ...SHANGRI_LA.gate.fence.x, 2)],
    [AYANA.northWall, roadEdgeRun(AYANA.northWall.roadId, AYANA.northWall.offset, 0, ...AYANA.northWall.x, 2)],
    [AYANA.eastRail, roadEdgeRun(AYANA.eastRail.roadId, AYANA.eastRail.offset, 1, ...AYANA.eastRail.z, 2)],
  ];
  for (const [spec, run] of runs) {
    assert.ok(run.length >= 8, spec.roadId);
    const host = KARET_ROADS[spec.roadId];
    assert.ok(Math.abs(spec.offset) >= host.w / 2 + 2.1 + 0.2, `${spec.roadId} wall behind the engine sidewalk`);
    for (const [x, z] of run) {
      assert.ok(bldClear([x, z]) > 0.5, `${spec.roadId} wall at ${x},${z} hits a building`);
      assert.ok(carriageClear([x, z]) > 0.4, `${spec.roadId} wall at ${x},${z} on a carriageway`);
    }
  }
});

test('gate posts, canopy columns and AYANA forecourt pieces keep the lanes clear', () => {
  const lanes = SHANGRI_LA.gate.laneIds.map(id => KARET_ROADS[id]);
  for (const x of SHANGRI_LA.gate.postsX) {
    for (const l of lanes) assert.ok(distToPolyline([x, SHANGRI_LA.gate.lineZ], l.pts) > l.w / 2 + 0.5, `post ${x}`);
  }
  const b = SHANGRI_LA.gate.booth;
  for (const l of lanes) assert.ok(distToPolyline([b.cx, b.cz], l.pts) > l.w / 2 + 1.3, 'booth on the median');
  const nw = SHANGRI_LA.gate.nameWall;
  assert.ok(carriageClear([nw.cx, nw.cz]) > 2.0 && bldClear([nw.cx, nw.cz]) > 2, 'name wall');

  const cols = ayanaCanopyColumns();
  for (const c of cols) assert.ok(signedDist(c, ringOf(AYANA.canopy.id)) < -1.0, `column ${c} under the canopy roof`);
  assert.ok(cols.length >= 4, 'enough columns to carry the copper roof');
  for (const c of cols) {
    assert.ok(carriageClear(c) > 0.9, `column ${c} on a lane`);
    assert.ok(bldClear(c, [AYANA.id, AYANA.canopy.id]) > 0.5, `column ${c} in a building`);
  }
  const m = AYANA.monument, t = [-m.nz, m.nx];
  for (const s of [-1, 1]) {
    const p = [m.cx + t[0] * s * m.w / 2, m.cz + t[1] * s * m.w / 2];
    assert.ok(carriageClear(p) > 3.0, `monument end ${p}`);
  }
  const f = AYANA.flags;
  for (const s of [-1, 1]) {
    const p = [m.cx - m.nx * f.back + t[0] * s * f.half, m.cz - m.nz * f.back + t[1] * s * f.half];
    assert.ok(carriageClear(p) > 1.5 && bldClear(p) > 2, `flag ${p}`);
  }
});

test('planted trees stand in open ground; species are compact near walls and lanes', () => {
  for (const [x, z, sp] of KARET_TREES) {
    assert.ok(bldClear([x, z]) > 2.2, `${sp} at ${x},${z} building ${bldClear([x, z]).toFixed(2)}`);
    assert.ok(carriageClear([x, z]) > 1.4, `${sp} at ${x},${z} road ${carriageClear([x, z]).toFixed(2)}`);
    if (['beringin', 'trembesi', 'trembesi_agung'].includes(sp)) assert.ok(bldClear([x, z]) > 9, `${sp} needs room`);
  }
  for (const [x0, x1, z0, z1] of KARET_NO_TREE_RECTS) assert.ok(x1 > x0 && z1 > z0);
});
