import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dukuhAisleGroundChunks, dukuhAisleGroundPlan } from '../src/world/dukuh-aisle-ground.js';

const plans=[];
const owner='w1486136900';
for(const name of ['world','world-canonical']){
  const rows=JSON.parse(gunzipSync(readFileSync(new URL('../public/compiled/'+name+'.json.gz',import.meta.url))));
  const host=rows.find(r=>r.id===owner);
  const p=dukuhAisleGroundPlan([host], rows[0].q);
  plans.push(p);
  test(name+' has the exact closed, named-source aisle and no competing mapped green or lot polygon',()=>{
    assert.ok(p);
    assert.deepEqual(p.bbox,[-660,1774,-642,1796]);
    assert.equal(p.edges.length,8);
    assert.equal(host.service,'parking_aisle');
    assert.deepEqual(host.p.slice(0,2),host.p.slice(-2));
    const overlaps = ({r}) => (r||[]).some(flat=>{
      const x=flat.filter((_,i)=>i%2===0).map(v=>v*rows[0].q);
      const z=flat.filter((_,i)=>i%2!==0).map(v=>v*rows[0].q);
      return Math.min(...x)<p.bbox[2] && Math.max(...x)>p.bbox[0] && Math.min(...z)<p.bbox[3] && Math.max(...z)>p.bbox[1];
    });
    // In both checked atlases the compact loop interior has no mapped parcels under it.
    assert.equal(rows.filter(r=>['a','b'].includes(r.k) && overlaps(r)).length,0);
  });
  test(name+' fails closed on a moved, opened, raised, re-tagged, or unverified loop',()=>{
    assert.equal(dukuhAisleGroundPlan([],0.5),null);
    for(const over of [{id:'unknown'},{c:'residential'},{service:'driveway'},{y:0.8},{underpass:true},{surface:'grass'},
      {p:host.p.map((x,i)=>i===17?x+1:x)},{p:host.p.map((x,i)=>i%2===0?x+100:x)}]){
      assert.equal(dukuhAisleGroundPlan([{...host,...over}],0.5),null);
    }
  });
}
const a=dukuhAisleGroundChunks(plans[0]);
const min=Math.min,vec2=(x,y)=>[x,y],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const smoothstep=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
const mix=(a,b,v)=>a+(b-a)*v;
function sample(x,z,over={}){
  const ctx={P:{x,y:z},dist:2,sGreenW:3,dWaterW:6,demCarve:0,wAsph:0.45,
    wGrass:0.6,wSoil:0.2,wGravel:0.1,wHard:0.1,min,vec2,dot,smoothstep,mix,...over};
  const code=a.ownership.replace(/\bfloat\b/g,'let')
    .replace(/dot\(P - (vec2\([^)]+\)), (vec2\([^)]+\))\)/g, 'dot(sub(P, $1), $2)');
  return Function('sub',...Object.keys(ctx),code+
    ';return {dukuhAsphalt,wAsph,wGrass,wSoil,wGravel,wHard};')((p,q)=>[p.x-q[0],p.y-q[1]],...Object.values(ctx));
}
test('source ownership replaces only base mixed weights inside the actual closed loop',()=>{
  assert.deepEqual(dukuhAisleGroundChunks(plans[0]),dukuhAisleGroundChunks(plans[1]));
  assert.deepEqual(sample(-650,1786),{dukuhAsphalt:1,wAsph:1,wGrass:0,wSoil:0,wGravel:0,wHard:0});
  for(const [x,z,over] of [[-659.9,1774.1],[ -650,1797],[-624.636,1963.938],[-650,1786,{dist:0.35}],
    [-650,1786,{sGreenW:-0.4}],[-650,1786,{dWaterW:1.5}],[-650,1786,{demCarve:0.20}]]){
    assert.deepEqual(sample(x,z,over),{dukuhAsphalt:0,wAsph:0.45,wGrass:0.6,wSoil:0.2,wGravel:0.1,wHard:0.1});
  }
  const b=sample(-650,1795.5);
  assert.ok(b.dukuhAsphalt>0 && b.dukuhAsphalt<1);
  assert.doesNotMatch(a.ownership+a.binder,/\b(texture(?:2D|Lod|Grad)?|vnoise|fbm)\(/);
});
