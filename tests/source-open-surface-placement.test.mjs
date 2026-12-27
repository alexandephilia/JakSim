import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { bindPlacementEvidence, buildSiteIndex, resolveSiteOwnership, bounds } from '../scripts/world-compiler/site-ownership.mjs';
const q=.5;
const data=file=>JSON.parse(gunzipSync(readFileSync(file)));
const poly=flat=>Array.from({length:flat.length/2},(_,i)=>[flat[2*i]*q,flat[2*i+1]*q]);
const area=r=>Math.abs(r.reduce((a,p,i)=>{const n=r[(i+1)%r.length];return a+p[0]*n[1]-p[1]*n[0];},0)/2);
function resolve(a,r,tags,opts={}) {
  const raw=[{q},a,r];
  const ring=poly(r.r[0]), b={r,ring,A:area(ring),effH:r.h||6,...bounds(ring),...opts};
  bindPlacementEvidence(raw,tags);
  const receipt=resolveSiteOwnership([b],buildSiteIndex(raw,[b]));
  return {r,receipt};
}
const source=data('public/data/osm-fusion.json.gz').records.filter(r=>['w885590245','r17585389','w307666093'].includes(r.id));
const ov=data('public/data/overture-gapfill.json.gz').buildings.find(r=>r.id==='ov_e2c7c2aa0f');
for (const [suffix, file] of [['','jakpus'],['-canonical','jakpus-canonical']]) {
  test('source admission retains court and floating ruin evidence '+file,()=>{
    const inputs=data('public/data/'+file+'.json.gz');
    const get=(id,k)=>inputs.find(r=>r.id===id && r.k===k);
    const c=get('w307666093','a'),a=get('r17585389','a'),r=get('w885590245','b');
    const orig=structuredClone(r.r);
    const {r:held,receipt}=resolve(c,structuredClone(ov),source);
    assert.equal(held.siteParent,c.id);assert.equal(held.siteRole,'held');
    assert.equal(held.siteSuppressReason,'unconfirmed_detection_on_pitch');
    assert.ok(receipt.decisions[0].conflicts.some(([id,role,m2])=>id===c.id && role==='pitch' && m2>400));
    resolve(a,r,source);
    assert.deepEqual(r.r,orig);assert.equal(r.siteRole,'held');
    assert.deepEqual(r.placementContext,{kind:'ruins',floating:true,layer:1});
    assert.equal(r.siteSuppressReason,'mapped_ruins_no_generic_shell');
  });
}
const rect=(x,z,w,h)=>[x,z,x+w,z,x+w,z+h,x,z+h];
function fixture(tags,b={},opts={},surface=null) {
  return resolve({k:'a',id:'field',t:'pi',r:surface||[rect(0,0,50,50)]},
    {k:'b',id:'detection',ovId:'test',ovSrc:'ms',r:[rect(5,5,30,30)],...b},
    [{id:'field',kind:'area',tags:{leisure:'pitch',...tags}}],opts).r;
}
test('only evidence conflicts with real polygon area count, never all sports parcels',()=>{
  assert.equal(fixture({}).siteRole,'held');
  for (const t of [{covered:'yes'},{indoor:'yes'},{layer:'1'},{location:'roof'},{level:'1;2'}]) assert.notEqual(fixture(t).siteRole,'held');
  for (const b of [{mh:6},{t:'sports_hall'},{n:'Mapped hall'},{prov:{osmSourceId:'w123'}}]) assert.notEqual(fixture({},b).siteRole,'held');
  assert.notEqual(fixture({}, {}, {isBespokeOwned:true}).siteRole,'held');
  assert.notEqual(fixture({}, {}, {}, [rect(0,0,60,60),rect(1,1,42,42)]).siteRole,'held','courtyard hole');
  assert.notEqual(fixture({}, {r:[rect(49,5,20,20)]}).siteRole,'held','edge touch/minor disagreement');
});
for (const suffix of ['','-canonical']) {
  test('shipped atlas withholds conflicts without removing source polygons or genuine roofs '+(suffix||'default'),()=>{
    const rows=data('public/compiled/world'+suffix+'.json.gz');
    const idx=new Map(rows.filter(r=>r.k==='b').map(r=>[r.id,r]));
    for (const [id,reason] of [['ov_e2c7c2aa0f','unconfirmed_detection_on_pitch'],['w885590245','mapped_ruins_no_generic_shell']]) {
      assert.equal(idx.get(id).siteRole,'held'); assert.equal(idx.get(id).siteSuppressReason,reason);
      assert.ok(idx.get(id).r[0].length>=8);
    }
    assert.equal(idx.get('ov_e2c7c2aa0f').siteParent,'w307666093');
    assert.equal(idx.get('w885590245').placementContext.floating,true);
    assert.equal(idx.get('w885590245').placementContext.layer,1);
    for(const id of ['w493562063','w1434793821']) {
      assert.ok(idx.has(id));assert.notEqual(idx.get(id).siteRole,'held');
    }
    const elevated=rows.find(r=>r.k==='a' && r.id==='w484488919');
    if(elevated)assert.deepEqual(elevated.placementContext,{kind:'pitch',offGround:true,sport:'tennis'});
  });
}

test('holding one detection does not release an overlapping neighbour into the live city',()=>{
  // Source coords are 0.5m per unit. Field takes 60% of A; B is mostly
  // outside the field but overlaps A too deeply to admit a second structure.
  function go(withPitch) {
    const raw=[{q}, {k:'a',id:'f',t:'pi',r:[rect(0,0,48,52)]}];
    const bs=[['A',rect(0,0,80,50)],['B',rect(36,0,72,40)]].map(([id,flat])=>{
      const r={k:'b',id,r:[flat],ovId:id,ovSrc:'ms',h:6},ring=poly(flat);
      raw.push(r);return {r,ring,effH:6,A:area(ring),...bounds(ring)};
    });
    bindPlacementEvidence(raw,withPitch?[{kind:'area',id:'f',tags:{leisure:'pitch'}}]:[]);
    resolveSiteOwnership(bs,buildSiteIndex(raw,bs));
    return bs.map(b=>b.r);
  }
  const [a,b]=go(true), [controlA,controlB]=go(false);
  assert.notEqual(controlA.siteRole,'held');
  assert.equal(a.siteSuppressReason,'unconfirmed_detection_on_pitch');
  assert.equal(b.siteRole,'held');
  assert.deepEqual(b,controlB);
});
