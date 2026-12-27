import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { clearance, inPoly } from '../src/world/landmarks/grogol-campus-plan.js';
import { FESTIVAL_ROOFS, IDS, PARTS, SATRIO_MALLS_CURATION, ZONES, planMallStreets, planSatrioRegion } from '../src/world/landmarks/satrio-malls-plan.js';
import { runRegionalSlices } from '../src/world/landmarks/regional-slices.js';

const data = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url)))), pts = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] / 2, a[i + 1] / 2]); return o; };
const roads = data.filter(r => r.k === 'r').map(r => ({ w: r.w || 3, c: r.c, l: pts(r.p) })), bs = data.filter(r => r.k === 'b'), blds = bs.map(b => pts(b.r[0]));
const lots = data.filter(r => r.k === 'a' && /^(pa|pi|pv|wa)$/.test(r.t)).map(r => pts(r.r[0])), plan = planMallStreets(roads, blds, lots);

test('Satrio decodes only local geometry and reproduces the full city plan in order', () => {
  const REC = { b: bs, r: data.filter(r => r.k === 'r'), a: data.filter(r => r.k === 'a') };
  let decoded = 0;
  const streamed = planSatrioRegion({ REC, Qd: 0.5, pts2: a => { decoded++; return pts(a); } });
  assert.deepEqual(runRegionalSlices({}, streamed), plan);
  assert.ok(decoded < bs.length / 5, `decoded ${decoded} records`);
});

test('mall ids and parts exist in the extract', () => {
  const ids = new Set(data.map(r => r.id));
  for (const id of [...Object.values(IDS), ...Object.values(PARTS)]) assert.ok(ids.has(id), id);
  for (const c of Object.values(SATRIO_MALLS_CURATION)) assert.equal(c.own, true);
});

test('street planting keeps off carriageways, buildings and lots', () => {
  for (const Z of ZONES) {
    const K = clearance(roads, blds, Z), inZ = p => p[0] > Z.x[0] && p[0] < Z.x[1] && p[1] > Z.z[0] && p[1] < Z.z[1];
    for (const p of [...plan.hedges, ...plan.beds]) if (inZ(p)) { assert.ok(K.road(p[0], p[1]) > 1.09, `road ${p}`); assert.ok(K.bld(p[0], p[1]) > 1.39, `wall ${p}`); }
    for (const p of plan.trees) if (inZ(p)) { assert.ok(K.road(p[0], p[1]) > 2.3, `road ${p}`); assert.ok(K.bld(p[0], p[1]) > 3.1, `wall ${p}`); }
  }
  for (const p of [...plan.hedges, ...plan.parterres]) assert.ok(!lots.some(W => inPoly(W, p[0], p[1])));
});

test('each mall district gets real planting, the same every run', () => {
  for (const Z of ZONES) assert.ok([...plan.hedges, ...plan.trees, ...plan.parterres].filter(p => p[0] > Z.x[0] && p[0] < Z.x[1] && p[1] > Z.z[0] && p[1] < Z.z[1]).length > 8, JSON.stringify(Z));
  assert.deepEqual(planMallStreets(roads, blds, lots), plan);
});

test('Plaza Festival hip roofs stay over the building', () => {
  const W = pts(bs.find(b => b.id === 'w125585295').r[0]), c = Math.cos(-0.2), s = Math.sin(-0.2);
  for (const [x, z, hu, hv] of FESTIVAL_ROOFS) for (const [u, v] of [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]]) assert.ok(inPoly(W, x + u * c * 0.97 - v * s * 0.97, z + u * s * 0.97 + v * c * 0.97), `${x},${z} corner ${u},${v}`);
});

test('every ?curation-only table is plain data, because the loader drops all other code', async () => {
  const { parseAst } = await import('vite');
  const dir = new URL('../src/world/buildings/', import.meta.url), seen = [];
  for (const [, names, file] of readFileSync(new URL('osm-buildings.js', dir), 'utf8').matchAll(/import \{([^}]+)\} from '([^']+)\?curation-only'/g)) {
    const want = names.split(',').map(s => s.trim()).filter(s => /_CURATION$/.test(s));
    for (const n of parseAst(readFileSync(new URL(file, dir), 'utf8')).body) for (const d of n.declaration?.declarations || []) {
      if (!want.includes(d.id.name) || d.init?.type !== 'ObjectExpression') continue; seen.push(d.id.name);
      for (const p of d.init.properties) assert.ok(p.type !== 'Property' || !p.computed, `${d.id.name} uses a computed key`);
    }
  }
  assert.ok(seen.includes('SATRIO_MALLS_CURATION') && seen.length > 10);
});

test('the mall module is on a streaming list, so it actually gets built', () => {
  const s = readFileSync(new URL('../src/core/world-streamer.js', import.meta.url), 'utf8');
  assert.match(s, /tasks: Object\.freeze\(\[[^\]]*'satrioMalls'/);
});
