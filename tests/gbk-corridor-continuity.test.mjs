import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { initGbkRoadCorridorEngine } from '../src/world/landmarks/gbk-road-corridor-engine.js';

// Audit actual emitted triangle edges. Checking only the vertices/ends misses a fence
// chord spanning an entire access lane between two perfectly valid curb points.
for (const atlas of ['expanded', 'canonical']) {
  test(`GBK ${atlas}: gate-side rail and median geometry never bridges a gap; sidewalk length cannot spawn a transit stop`, () => {
    const rows = JSON.parse(zlib.gunzipSync(fs.readFileSync(`public/data/jakpus-${atlas}.json.gz`)));
    const q = rows[0].q;
    const pts2 = p => Array.from({ length: p.length / 2 }, (_,i) => [p[i*2]*q,p[i*2+1]*q]);
    const REC = Object.fromEntries(['r','a','b','p','l','w'].map(k => [k, rows.filter(row => row.k === k)]));
    const frame = (x,z,a) => {
      const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
      return { u, v, ry: -a, P: (du,dv) => [x+du*u[0]+dv*v[0], z+du*u[1]+dv*v[1]] };
    };
    let railRuns = 0, medianRuns = 0, maxRail = 0, maxMedian = 0, unsourcedShelters = 0;
    const tag = (m,k) => { m.name=k; return m; };
    const put = (mat,geo) => {
      if (mat.name === 'grcDGl') unsourcedShelters++;
      const p = geo.attributes.position;
      if (geo.type !== 'BufferGeometry' || !p?.count) return;
      const y = p.getY(0);
      const rail = mat.name === 'grcChr' && Math.abs(y-2.39) < .001;
      const median = mat.name === 'grcHdg' && Math.abs(y-.62) < .001;
      if (!rail && !median) return;
      if (rail) railRuns++; else medianRuns++;
      for (let i=0; i<p.count; i+=3) for (let j=0; j<3; j++) {
        const a=i+j, b=i+(j+1)%3;
        const length=Math.hypot(p.getX(b)-p.getX(a),p.getZ(b)-p.getZ(a));
        if (rail) maxRail=Math.max(maxRail,length); else maxMedian=Math.max(maxMedian,length);
      }
    };
    // Only custom ribbons are relevant to the span audit; reuse sentinel meshes for primitive props.
    const sentinel = new THREE.BoxGeometry();
    try {
      initGbkRoadCorridorEngine({ LK:{frame}, LMK:{put}, REC, pts2, box:()=>sentinel, cyl:()=>sentinel,
        archSolidPBR:tag, archGlassPBR:tag, state:{EXTRA_TREES:[]} });
    } finally { sentinel.dispose(); }
    assert.ok(railRuns > 5 && medianRuns > 5, 'valid barriers must survive; deletion is not a fix');
    // maxStep=2.2 m plus offset-curve spread/triangulation allowance. Pre-fix: 52.26 / 109.28 m.
    assert.ok(maxRail < 5 && maxMedian < 5, `bridging fence / median: ${maxRail.toFixed(2)} / ${maxMedian.toFixed(2)} m`);
    assert.equal(unsourcedShelters,0,'only stop/host-owned transit shelters, never one per long sidewalk');
  });
}
