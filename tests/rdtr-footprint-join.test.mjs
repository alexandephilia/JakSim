import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { createRdtrFootprintIndex } from '../scripts/world-compiler/rdtr-footprints.mjs';
import { rdtrCode } from '../src/world/buildings/rdtr-zoning.js';

const rect = (x,z,w,d) => [[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
const row = (id,z,r,kb=2) => ({id,z,kb,r});
const synthetic = rows => createRdtrFootprintIndex(rows,[0,0,1,-1]);
const code = m => rdtrCode(m?.code);
const result = (idx,rings) => code(idx.lookup(rings)[0]);
const gzipJson = p => JSON.parse(zlib.gunzipSync(fs.readFileSync(p)));

test('only true footprint area, not a bbox midpoint in a courtyard, selects a code', () => {
  const courtyard = rect(4,4,6,6);
  const building = [rect(0,0,14,14),courtyard];
  const idx = synthetic([row(1,'C.1',[courtyard]),row(2,'PJ',[rect(0,0,14,14)])]);
  const joined = idx.lookup(building);
  assert.equal(code(joined[0]),'PJ');
  assert.equal(joined[1],3);
  assert.equal(result(synthetic([row(1,'C.1',[courtyard])]),building),'');
});

test('search includes disjoint parts, excludes zoning holes and touch-only geometry', () => {
  const idx = synthetic([row(1,'C.1',[rect(0,0,10,10),rect(3,3,4,4),rect(80,80,10,10)])]);
  assert.equal(result(idx,[rect(4,4,2,2)]),'');
  assert.equal(result(idx,[rect(81,81,4,4)]),'C.1');
  assert.equal(result(idx,[rect(90,80,3,3)]),'');
});

test('overlapping records of same zone are unioned; ties never pick a source id', () => {
  const overlap = [row(1,'C.1',[rect(0,0,4,10)]),row(2,'C.1',[rect(0,0,4,10)])];
  assert.equal(result(synthetic(overlap),[rect(0,0,10,10)]),'');
  const tie = [row(3,'R.5',[rect(4,0,6,10)]),row(4,'R.4',[rect(0,0,5.5,10)])];
  assert.equal(result(synthetic(tie),[rect(0,0,10,10)]),'');
  assert.equal(result(synthetic([...tie].reverse()),[rect(0,0,10,10)]),'');
});

test('a common code can span sub-blocks, but disagreeing limits are unknown', () => {
  const idx = synthetic([row(1,'R.4',[rect(0,0,4,10)],2),row(2,'R.4',[rect(4,0,6,10)],4)]);
  const [m] = idx.lookup([rect(0,0,10,10)]);
  assert.equal(code(m),'R.4');
  assert.equal(m.kb,null);
  assert.equal(result(synthetic([row(1,'C.1',[rect(9,0,1,10)]),row(2,'PJ',[rect(0,0,9,10)])]),[rect(0,0,10,10)]),'PJ');
});

const base = gzipJson('data/rdtr/rdtr-zoning.json.gz');
const north = gzipJson('data/rdtr/rdtr-gambir-north.json.gz');
test('north source is a verified additive snapshot, not a rewrite of the base', () => {
  const m = north.meta;
  assert.equal(m.service,base.meta.service);
  assert.equal(m.baseSha256,base.meta.sha256);
  assert.equal(createHash('sha256').update(JSON.stringify(north.features)).digest('hex'),m.sha256);
  assert.equal(m.count,north.features.length + m.overlap + m.skipped.blankSubzona + m.skipped.noGeometry);
  assert.ok(m.overlap > 0 && north.features.length > 0);
  const all = [...base.features,...north.features];
  assert.equal(new Set(all.map(f=>f.id)).size,all.length);
  for (const suffix of ['','-canonical']) {
    const [{o:[lon0,lat0,kx,kz],slab}] = gzipJson(`public/compiled/world${suffix}.json.gz`);
    assert.ok(m.bbox[3] >= lat0 - slab[1]/kz);
    assert.ok(m.bbox[0] <= lon0 + slab[0]/kx && m.bbox[2] >= lon0 + slab[2]/kx);
  }
});

for (const suffix of ['','-canonical']) {
  test(`real ${suffix||'default'} Kebon Pala and Sisingamangaraja joins prefer actual footprint's PJ coverage`, () => {
    const rows = gzipJson(`public/compiled/world${suffix}.json.gz`);
    const [m] = rows;
    const idx = createRdtrFootprintIndex([...base.features,...north.features],m.o);
    for (const id of ['w499210115','w1299042491','ov_ec381fa733']) {
      const r = rows.find(r=>r.k==='b'&&r.id===id);
      assert.ok(r,id);
      const rings = r.r.map(f=>Array.from({length:f.length/2},(_,i)=>[f[i*2]*m.q,f[i*2+1]*m.q]));
      assert.equal(result(idx,rings),'PJ',id);
    }
  });
}
