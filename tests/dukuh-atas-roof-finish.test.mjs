import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { DUKUH_ATAS_TILE_WAYS, resolveDukuhAtasTileStyle } from '../src/world/buildings/dukuh-atas-roof-finish.js';

test('the photographed hip roof cohort keeps its existing tile finish and cannot fall back to metal or tarp', () => {
  for (const id of DUKUH_ATAS_TILE_WAYS) {
    const host = { id, rf: 1 };
    for (const tile of [6.00, 6.10, 6.18, 6.26, 6.29]) assert.equal(resolveDukuhAtasTileStyle(host, tile), tile);
    for (const other of [6.30, 6.40, 6.52, 6.60, 6.80]) {
      assert.ok([6.10, 6.18].includes(resolveDukuhAtasTileStyle(host, other)));
    }
  }
  assert.equal(resolveDukuhAtasTileStyle({id:'w123620092', rf: 2}, 6.52), 6.52);
  assert.equal(resolveDukuhAtasTileStyle({id:'w123620092', lm:true}, 6.80), 6.80);
  assert.equal(resolveDukuhAtasTileStyle({id:'w482147092'}, 6.80), 6.80);
  assert.equal(resolveDukuhAtasTileStyle({id:'w123620092_o1'}, 6.80), 6.80);
});

test('both checked-in atlases still carry the exact mapped host IDs, with no special geometry records', () => {
  for (const name of ['world.json.gz','world-canonical.json.gz']) {
    const atlas = JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/'+name, import.meta.url))));
    const hosts = atlas.filter(r=>DUKUH_ATAS_TILE_WAYS.includes(r.id));
    assert.deepEqual(hosts.map(r=>r.id).sort(), [...DUKUH_ATAS_TILE_WAYS].sort(), name);
    assert.ok(hosts.every(r => r.k === 'b' && r.rf !== 2 && r.r[0].length >= 8), name);
  }
});

test('actual near hip/gable, skyline fallback and pushed tier share the same one-time roof style', () => {
  const src = readFileSync(new URL('../src/world/buildings/osm-buildings.js',import.meta.url),'utf8');
  const route = src.slice(src.indexOf('const rStyle = resolveDukuhAtasTileStyle'),src.indexOf('const keepCourtyard'));
  assert.match(route,/resolveDukuhAtasTileStyle\(r, inferredStyle\)/);
  assert.match(route,/skyRStyle = rStyle;/);
  assert.match(route,/skyTierRoof\.set\(mainTi, \{ style: rStyle,/);
  assert.match(route,/gb\.hipRoof\(.*seed, rStyle, r.fl/);
  assert.match(route,/emitKernelHipRoof\(gb, \[rings\[0\]\], r.h, rise, effOv, seed, rStyle/);
  assert.match(src,/const rSty = tRoof \? tRoof.style : \(hasPitchSky \? skyRStyle : 6\.0\);/);
});
