import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCarBody, bodyHalfWidth, CAR_SPECS, LOFT_KINDS } from '../src/sim/car-bodies.js';
import { buildDecalGeos } from '../src/sim/fleet-livery.js';
import { dressParked, parkVehicle, CAR_HEX } from '../src/sim/parked-cars.js';

test('every lofted vehicle is finite, stands on the ground and gets lighter with distance', () => {
  for (const k of LOFT_KINDS) {
    const tris = [[true, false], [false, false], [false, true]].map(([hi, lean]) => {
      const g = buildCarBody(k, hi, lean), p = g.attributes.position;
      assert.ok([...p.array].every(Number.isFinite) && [...g.attributes.normal.array].every(Number.isFinite), k);
      g.computeBoundingBox(); assert.ok(Math.abs(g.boundingBox.min.y) < 0.06, `${k} floats or sinks: ${g.boundingBox.min.y}`);
      return p.count / 3;
    });
    assert.ok(tris[0] < 1500 && tris[0] > tris[1] && tris[1] > tris[2], `${k}: ${tris}`);
  }
});

test('faces of the lofted body point outward', () => {
  for (const k of LOFT_KINDS) {
    const g = buildCarBody(k, false), p = g.attributes.position; let vol = 0;
    for (let i = 0; i < p.count; i += 3) { const [a, b, c] = [0, 1, 2].map(j => [p.getX(i + j), p.getY(i + j) - 0.8, p.getZ(i + j)]); vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; }
    assert.ok(vol > 1, `${k}: ${vol}`);
  }
});

test('door stickers sit on the skin: outside the body and never floating', () => {
  const G = buildDecalGeos();
  for (const k of ['car', 'hatch', 'taxi', 'patwal', 'ambulance']) {
    const p = G[k].attributes.position, n = G[k].attributes.normal; let seen = 0;
    for (let i = 0; i < p.count; i++) if (Math.abs(n.getZ(i)) > 0.9) { seen++; const d = Math.abs(p.getZ(i)) - bodyHalfWidth(CAR_SPECS[k], p.getX(i)); assert.ok(d > 0.003 && d < 0.04, `${k}: ${d}`); }
    assert.ok(seen >= 12, k);
  }
});

test('police beacons are blue, ambulance beacons red (UU 22/2009 art. 59)', () => {
  const lights = k => new Set(buildCarBody(k).attributes.aLight.array);
  assert.ok(lights('patwal').has(4) && !lights('patwal').has(5)); assert.ok(lights('ambulance').has(5) && !lights('ambulance').has(4));
});

test('parked cars are varied, deterministic, deduplicated, and some carry ride-hailing stickers', () => {
  const ctx = { WORLD_ANCHORS: {} }; for (let i = 0; i < 400; i++) parkVehicle(ctx, i * 3.1, i * 1.7, 0);
  parkVehicle(ctx, 0, 0, 0); const L = ctx.WORLD_ANCHORS.parkedVehicles; assert.equal(L.length, 400);
  const twin = L.map(p => dressParked({ ...p })); L.forEach(dressParked); assert.deepEqual(L, twin);
  assert.ok(new Set(L.map(p => p.kind)).size >= 7); assert.ok(new Set(L.map(p => `${p.r},${p.g}`)).size >= 15);
  assert.ok(L.some(p => p.fleet === 18) && L.some(p => p.fleet === 19)); assert.ok(CAR_HEX.length >= 18);
  assert.equal(dressParked({ kind: 'ambulance', x: 1, z: 1 }).fleet, 11); assert.equal(parkVehicle({}, 1, 1, 0), false);
});

test('landmark lots park real vehicles instead of stacking boxes', () => {
  for (const f of ['civic-kit', 'tomang-mid-corridor', 'tomang-raya-corridor', 'senayan-precinct-detail', 'thamrin-precinct-detail', 'senayan-outer-ring', 'tomang-bridge-corridor', 'grogol-trisakti-untar', 'kota-bni-detail'])
    assert.match(readFileSync(new URL(`../src/world/landmarks/${f}.js`, import.meta.url), 'utf8'), /parkVehicle\(ctx/, f);
});

test('no satellite gap-fill shed survives inside the Tanah Abang station precinct', () => {
  assert.match(readFileSync(new URL('../src/data/osm-loader.js', import.meta.url), 'utf8'), /\[-1902, -1737,\s+-171,\s+72\]/);
});
test('no vehicle lamp is lit in clear daylight, emergency vehicles included', async () => {
  const { readFileSync } = await import('node:fs');
  const s = readFileSync(new URL('../src/sim/traffic.js', import.meta.url), 'utf8');
  assert.doesNotMatch(s.match(/const wantHead = .*/)[0], /isEmerg|ambulance|patwal/);
  assert.match(s, /float duskVis = max\(max\(_bStag, inTun\), _bStormOn\);/);
  assert.match(s, /a \+= emK \* 0\.34 \* duskVis/);
  for (const st of ['_stB', '_stR']) assert.match(s, new RegExp(`\\(${st} \\* [\\d.]+ \\+ [\\d.]+\\) \\* _vLampOn`));
});
