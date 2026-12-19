import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { initMath } from '../src/core/math.js';
import { initRoads } from '../src/world/roads.js';
import { prepareMtaAccess, MTA_MALL } from '../src/world/streetscape/mta-access.js';

const crop = ([x, z]) => x > -4110 && x < -3650 && z > -790 && z < -280;

for (const name of ['world', 'world-canonical']) {
  test(`${name}: Taman Anggrek frontage eliminates bogus half-width zebras and paints full-width w1316224581 crossover`, async () => {
    const data = JSON.parse(gunzipSync(readFileSync(`public/compiled/${name}.json.gz`)));
    const q = data[0].q;
    const decode = a => Array.from({ length: a.length / 2 }, (_, i) => [q * a[i * 2], q * a[i * 2 + 1]]);
    const main = data.find(r => r.id === MTA_MALL);
    const roads = data.filter(r => r.k === 'r' && r.p && decode(r.p).some(crop)).map(r => ({ ...r, p: r.p.slice() }));
    prepareMtaAccess(roads, q, [main]);
    const ctx = {
      toXZ: () => [0, 0], CFG: { mobileLite: false, hour: 8 }, RAILPL: [], state: {}, Qd: q, pts2: decode,
      loaderSet() {}, tick0() {},
      REC: { b: [main], r: roads, l: [], a: [], w: data.filter(r => r.k === 'w' && r.p && decode(r.p).some(crop)) },
      SX0: -4450, SX1: 1185, SZ0: -1985, SZ1: 7150,
      scene: new THREE.Scene(), PICK: [], patch: m => m, groundMat: m => m, WORLD_ANCHORS: { crosswalks: [] },
      DX: Object.fromEntries(data.filter(r => ['sigMeta', 'sig', 'turnRest', 'xw', 'xwMeta', 'stop'].includes(r.k)).map(r => [r.k, r])),
    };
    initMath(ctx);
    const byId = new Map(), zebras = [], flagsById = new Map(), end = Symbol('zebra');
    ctx.addFeat = (kind, r) => { if (kind === 'r') byId.set(r.id, r); return r.id ?? ''; };
    ctx.Buckets = class { add() {} flush(k) { if (k === 10) throw end; return []; } };
    ctx.GB = class { constructor() { this.p = []; } add() {} put() {} tri() {} quad() {} box() {} slopedWall() {} cyl() {} };
    ctx.groundAttrs = g => g.setAttribute('aRoad', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    ctx.ribbon = (pl, w, y, road, _road2, id) => {
      if (id === -1 && (w === 3.2 || w === 3.4)) {
        const m = pl.at(pl.L * 0.5);
        if (m[0] > -3920 && m[0] < -3720 && m[1] > -720 && m[1] < -320) {
          zebras.push({ w, L: pl.L, mx: m[0], mz: m[1] });
        }
      }
      const r = byId.get(id);
      if (r && ['w462712296', 'w566885184', 'w566885185', 'w742088803'].includes(r.id)) {
        flagsById.set(r.id, road[2]);
      }
      return new THREE.BufferGeometry();
    };
    const hadWindow = globalThis.window !== undefined;
    if (!hadWindow) globalThis.window = {};
    try { await assert.rejects(initRoads(ctx), e => e === end); }
    finally { if (!hadWindow) delete globalThis.window; }

    /* Zero bogus half-width driveway, bridge-abutment, or Y-fork zebras along Jl. Tanjung Duren Timur II */
    assert.equal(zebras.length, 1, `expected only the real w1316224581 zebra along frontage, got ${JSON.stringify(zebras)}`);
    assert.ok(zebras[0].L >= 16.0 && zebras[0].L <= 19.0, `expected full-width dual-carriageway zebra (~17.5 m), got ${zebras[0].L.toFixed(2)}`);
    assert.ok(Math.abs(zebras[0].mx - (-3804.3)) < 3.0 && Math.abs(zebras[0].mz - (-486.0)) < 3.0, 'zebra must align with mapped w1316224581 crossover');

    /* Continuous lane markings & curbs across the collinear split/driveway/bridge nodes */
    for (const id of ['w462712296', 'w566885184', 'w566885185', 'w742088803']) {
      const fl = flagsById.get(id);
      assert.ok((fl & 128) !== 0 && (fl & 256) !== 0, `${id} must set colS & colE flags`);
    }
  });
}

test('ground.js fits integer symmetric zebra bars and anchors clamped carriageway UV to original centerline', () => {
  const src = readFileSync('src/world/ground.js', 'utf8');
  assert.match(src, /float nBars = max\(2\.0, floor\(innerL \/ 0\.95 \+ 0\.5\)\);/, 'zebra mode 10 must fit integer bar count');
  assert.match(src, /float zbSym = abs\(fract\(uBar\) - 0\.5\);/, 'zebra mode 10 must use symmetric band-limited bar AA');
  assert.match(src, /const anchorCenter = !!hwPosArr && \(r2 & 4\) === 0 && wiBase > 0\.01;/, 'ribbon() must anchor UV centerline only on clamped carriageways');
});
