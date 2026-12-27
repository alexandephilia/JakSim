import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { intersectsHIIsland, intersectsHIIslandDisc } from '../src/world/hi-island-keepout.js';
import { PI_BEDS } from '../src/world/landmarks/plaza-indonesia-gardens.js';

// Actual pre-fix stage-0 tree records from Bundaran HI, not guessed probes.
const offendingRoots = [[-532.5987064813613,1254.061222828005],[-540.2181441121589,1269.2966266485746]];
for (const atlas of ['world','world-canonical']) test(atlas+': reject both inferred apron trees while keeping the real PI planting beds', () => {
  const [meta,...rows] = JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/'+atlas+'.json.gz',import.meta.url))));
  const hi = rows.find(r => r.k==='hi');
  assert.equal(hi.id,'r4633700');
  const ctx = {state:{HIREC:hi},Qd:meta.q};
  for (const [x,z] of offendingRoots) assert.ok(intersectsHIIsland(ctx,x,z));
  // Use the planting sites used by the live garden author, not a generic radius.
  let retained = 0;
  for (const [,a,b,,planting] of PI_BEDS) {
    const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
    for (const [station] of planting) {
      const x=a[0]+dx*station/len, z=a[1]+dz*station/len;
      assert.equal(intersectsHIIslandDisc(ctx,x,z,6),false);
      retained++;
    }
  }
  assert.equal(retained,28);
});

test('both tree admissions precede the render pools and elevated/protected exceptions', () => {
  const src=readFileSync(new URL('../src/world/vegetation/trees-wind-bakes.js',import.meta.url),'utf8');
  const final=src.indexOf('let gbkPlayingSurfaceDrop'), lod=src.indexOf('const TGROUPS');
  assert.ok(final>=0 && lod>final);
  assert.match(src.slice(final,lod),/compactTrees\([\s\S]*?if \(intersectsHIIsland\(ctx,x,z\)\)/);
  const stream=src.slice(src.indexOf('ctx.flushStage1Trees = '));
  const gate=stream.indexOf('if (intersectsHIIsland(ctx,px,pz)) continue');
  assert.ok(gate>=0 && stream.indexOf('if (yBase > 1.0)')>gate && stream.indexOf('fresh.push(')>gate);
});
