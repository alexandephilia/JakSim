import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {difference} from 'polyclip-ts';
import {applyGambirSource,applyGambirStationSource} from '../scripts/world-compiler/gambir-source.mjs';

const bytes=p=>gunzipSync(readFileSync(new URL('../'+p,import.meta.url)));
const json=p=>JSON.parse(bytes(p)), sha=b=>createHash('sha256').update(b).digest('hex');
const ring=flat=>{const p=[];for(let i=0;i<flat.length;i+=2)p.push([flat[i],flat[i+1]]);return [...p,p[0]];};
const area=p=>p.reduce((s,poly)=>s+poly.reduce((z,r,i)=>z+(i?-1:1)*Math.abs(r.slice(1).reduce((v,b,j)=>v+r[j][0]*b[1]-b[0]*r[j][1],0)/2),0),0);
const ROOT='public/data/', OUT='public/compiled/';
for(const v of ['core','canonical']) {
  const suf=v==='core'?'':'-canonical';
  test('Gambir '+v+': archived full-source augmentation preserves old roads and polygons',()=>{
    const pack=json(ROOT+'gambir-north-'+v+'.json.gz'), b=bytes(ROOT+'jakpus'+suf+'.json.gz');
    const raw=JSON.parse(b), idx=new Map(raw.map(r=>[r.k+':'+r.id,r]));
    assert.throws(()=>applyGambirSource(raw,pack,'wrong-hash'),/mismatch/);
    assert.equal(pack.holds.length,0);
    for(const [key,c] of Object.entries(pack.changes)) {
      const before=idx.get(key);assert.ok(before,key);
      if(c.r) assert.ok(area(difference(before.r.map(ring),c.r.map(ring)))<.00001,'old polygon lost area: '+key);
      if(c.p) assert.ok(c.p.some((_,i)=>i%2===0 && before.p.every((x,j)=>x===c.p[i+j])),'changed an old vertex chain: '+key);
    }
    applyGambirSource(raw,pack,sha(b)); assert.throws(()=>applyGambirSource(raw,pack,sha(b)),/mismatch/);
    assert.equal(raw[0].gambirNorth.heldSeams,0);
    assert.ok(pack.adds.filter(r=>r.k==='b').every(r=>/^[wr]\d+/.test(r.id)));
  });

  test('Gambir '+v+': active source keeps the old slab byte-equivalent except station tags/passage',()=>{
    const pack=json(ROOT+'gambir-north-'+v+'.json.gz'), b=bytes(ROOT+'jakpus'+suf+'.json.gz');
    const raw=JSON.parse(b), original=JSON.parse(b),ids=['w1161060085','w974985618','w1161060086'];
    assert.throws(()=>applyGambirStationSource(raw,pack,'wrong-hash'),/mismatch/);
    const bad=structuredClone(pack);
    if(v==='core')bad.adds.find(r=>r.id===ids[1]).p[1]=-6000;
    else bad.changes['r:'+ids[1]].foot='no';
    assert.throws(()=>applyGambirStationSource(raw,bad,sha(b)),/station/i);
    applyGambirStationSource(raw,pack,sha(b));
    assert.throws(()=>applyGambirStationSource(raw,pack,sha(b)),/mismatch/);
    assert.deepEqual(raw[0].slab,[-4450,-1985,1185,7150]);
    assert.equal(raw[0].gambirNorth,undefined);
    assert.deepEqual(raw[0].gambirStationSource.ways,ids);
    assert.deepEqual(raw.slice(1).filter(r=>!ids.includes(r.id)),original.slice(1).filter(r=>!ids.includes(r.id)));
    const before=new Map(original.filter(r=>r.k==='r').map(r=>[r.id,r]));
    for(const r of raw)if(ids.includes(r.id) && before.has(r.id))assert.deepEqual(r.p,before.get(r.id).p);
    assert.deepEqual(raw.filter(r=>ids.includes(r.id) && !before.has(r.id)).map(r=>r.id),v==='core'?[ids[1]]:[]);
  });

  test('Gambir '+v+': active entry-point and manifest have the old extent, station path, and no northern extension objects',()=>{
    const pack=json(ROOT+'gambir-north-'+v+'.json.gz');
    const city=bytes(OUT+'world'+suf+'.json.gz'), world=JSON.parse(city), rmap=new Map(world.filter(r=>r.k==='r').map(r=>[r.id,r]));
    const manifest=JSON.parse(readFileSync(new URL('../'+OUT+'manifest'+suf+'.json',import.meta.url)));
    assert.equal(manifest.worldHash,sha(city));assert.deepEqual(world[0].slab,[-4450,-1985,1185,7150]);assert.deepEqual(manifest.slab,world[0].slab);
    assert.equal(world[0].gambirNorth,undefined);
    const extension = new Set(pack.adds.filter(r=>r.id!=='w974985618').map(r=>r.k+':'+r.id));
    assert.ok(!world.some(r=>extension.has(r.k+':'+r.id)),'no extension entity in legacy slab build');
    const [a,p,e]=['w1161060085','w974985618','w1161060086'].map(id=>rmap.get(id));
    assert.equal(p.psg,1);assert.equal(p.covered,'yes');assert.ok(!p.tn && !p.br);
    for (const r of [a,p,e]){assert.equal(r.motor_vehicle,'customers');assert.equal(r.foot,'yes');}
    assert.deepEqual(a.p.slice(-2),p.p.slice(0,2));assert.deepEqual(p.p.slice(-2),e.p.slice(0,2));
    assert.ok(world.some(r=>r.k==='a' && r.placementContext?.kind==='pitch' && r.placementContext.sport));
  });
}
