import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';
import { buildKebonIxSelokan, inStreetPilot, isStreetGrammarPilot, KEBON_IX_SELOKAN, STREET_PILOT_BOUNDS } from '../src/world/streetscape/street-grammar-pilot.js';

test('Kebon Kacang street geometry is off by default and uses the shared opt-in bounds', () => {
  assert.equal(inStreetPilot(-971.5, 696.5), false);
  assert.equal(isStreetGrammarPilot('?streetGrammar=1'), true);
  assert.equal(isStreetGrammarPilot('?streetGrammar=0'), false);
  assert.equal(isStreetGrammarPilot('?materialPilot=1'), false);
  assert.deepEqual(STREET_PILOT_BOUNDS, [-1035, 620, -920, 790]);
});

for (const atlas of ['world.json.gz', 'world-canonical.json.gz']) {
  test(atlas + ' positions the cover on the actual mapped IX corridor without narrowing roads or gate slots', () => {
    const data = JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/' + atlas, import.meta.url))));
    const q = data[0].q;
    const [x0, z0, x1, z1] = STREET_PILOT_BOUNDS;
    const roads = data.filter(r => r.k === 'r' && r.p?.some((p, k) =>
      k % 2 === 0 && p*q > x0 - 25 && p*q < x1 + 25 && r.p[k+1]*q > z0 - 25 && r.p[k+1]*q < z1 + 25))
      .map(r => ({ ...r, pts: r.p.filter((_, k) => k % 2 === 0).map((_, i) => [r.p[i*2]*q, r.p[i*2+1]*q]) }));
    const intel = createRoadCorridorIndex(roads);
    assert.equal(intel.getRoad(KEBON_IX_SELOKAN.road).w, 4);
    const profile = buildKebonIxSelokan(intel);
    assert.ok(profile);
    assert.ok(profile.positions.length / 9 > 0 && profile.positions.length / 9 <= 352);
    assert.ok(profile.rows.some(r => r[3][0] > KEBON_IX_SELOKAN.x1 + 0.25 && r[3][1] < KEBON_IX_SELOKAN.y - 0.015));
    for (const row of profile.rows) {
      const [eastX, eastY, z] = row[3];
      assert.ok(intel.minGroundEdgeClearance(eastX, z, { driveOnly: false, maxDist: 8 }) >= 0.53);
      if (KEBON_IX_SELOKAN.access.some(([a, b]) => z >= a && z <= b)) {
        assert.equal(eastX, KEBON_IX_SELOKAN.x1);
        assert.ok(row.every(p => p[1] === KEBON_IX_SELOKAN.y));
      }
    }
  });
}
test('street geometry refuses missing, relocated, or intersecting road/footway records', () => {
  assert.equal(buildKebonIxSelokan(null), null);
  const base = { id: KEBON_IX_SELOKAN.road, c: 'residential', w: 4 };
  assert.equal(buildKebonIxSelokan(createRoadCorridorIndex([{ ...base, pts: [[-970.5, 645], [-970.5, 725]] }])), null);
  assert.equal(buildKebonIxSelokan(createRoadCorridorIndex([{ ...base, pts: [[-968, 645], [-968, 725]] },
    { id: 'fixtureFootway', c: 'footway', w: 0.9, pts: [[-977, 690], [-972, 690]] }])), null);
});
