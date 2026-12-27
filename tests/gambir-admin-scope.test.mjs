import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import wards from '../src/world/data/gambir-admin-wards.json' with {type:'json'};
import {GAMBIR_ATLAS_ORIGIN,createGambirWardLookup,getGambirWard,inGambirAdmin} from '../src/world/gambir-admin-scope.js';

const project=([lon,lat])=>[(lon-106.82752125)*110672.31793973382,(-6.1836195-lat)*110574];
test('six named kelurahan, source geometry retained, all six interiors included at native projection',()=>{
  assert.deepEqual(GAMBIR_ATLAS_ORIGIN,[106.82752125,-6.1836195,110672.31793973382,110574]);
  assert.equal(wards.features.length,6);
  assert.equal(wards.features.reduce((n,f)=>n+f.geometry.coordinates[0].length,0),1805);
  for (const [lon,lat,name] of [[106.816408,-6.174771,'PETOJO SELATAN'],[106.824550,-6.164151,'KEBON KELAPA'],
    [106.804582,-6.163381,'DURI PULO'],[106.826707,-6.176384,'GAMBIR'],[106.808308,-6.173024,'CIDENG'],[106.815299,-6.165354,'PETOJO UTARA']]) {
    assert.equal(getGambirWard(...project([lon,lat])),name);
    assert.equal(inGambirAdmin(...project([lon,lat])),true);
  }
});
test('all official source edges and vertices covered, exterior and invalid coordinates excluded',()=>{
  for (const f of wards.features) {
    const r=f.geometry.coordinates[0].map(project);
    for(let i=1;i<r.length;i++) {
      const [x,z]=r[i], [a,b]=r[i-1];
      assert.ok(inGambirAdmin(x,z));
      assert.ok(inGambirAdmin((x+a)/2,(z+b)/2));
    }
  }
  for (const p of [[106.822, -6.196],[106.802,-6.181],[106.833,-6.159]]) assert.equal(getGambirWard(...project(p)),null);
  for (const p of [[NaN,0],[0,Infinity],[null,0],[0,'0']]) assert.equal(inGambirAdmin(...p),false);
});
test('multipart union, real hole interior, boundary and deterministic shared-edge owner',()=>{
  const ring=(l,b,r,t)=>[[l,b],[r,b],[r,t],[l,t],[l,b]];
  const a=ring(106.81,-6.18,106.82,-6.17), b=ring(106.82,-6.18,106.83,-6.17);
  const hole=ring(106.813,-6.177,106.817,-6.173), island=ring(106.85,-6.195,106.86,-6.185);
  const geo=(name,id,coordinates)=>({properties:{wadmkd:name,fid:id},geometry:{type:'MultiPolygon',coordinates}});
  const lookup=createGambirWardLookup([geo('B',2,[[b]]),geo('A',1,[[a,hole],[island]])]);
  for (const [lon,lat,expected] of [[106.815,-6.175,null],[106.813,-6.175,'A'],[106.82,-6.175,'A'],[106.81999,-6.175,'A'],
    [106.82001,-6.175,'B'],[106.855,-6.19,'A'],[106.835,-6.18,null]]) assert.equal(lookup(...project([lon,lat])),expected);
});
test('checked-in GeoJSON is byte-identical to the dated official query snapshot',async()=>{
  const bytes=await readFile(new URL('../src/world/data/gambir-admin-wards.json',import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'f19bcb87943a049f3e4fccabb21308ffff0a68835308130c97d123cc82bfdf68');
});
