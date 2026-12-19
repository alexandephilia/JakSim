import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import {
  EAST_PAVING, PLAZA_TIMUR_CARRIER, PLAZA_TIMUR_CLEAR, onPlazaTimurSculptureWalk, plazaTimurPlan,
} from '../src/world/landmarks/gbk-plaza-timur-site.js';
import {timurAthleteGeometry, emitPlazaTimur} from '../src/world/landmarks/gbk-plaza-timur.js';

const ints=a=>Array.from({length:a.length/2},(_,i)=>[a[i*2],a[i*2+1]]);
const area=r=>Math.abs(r.reduce((s,p,i)=>s+p[0]*r[(i+1)%r.length][1]-p[1]*r[(i+1)%r.length][0],0))/2;
for(const name of ['world','world-canonical'])test(`${name} carries 12 actual athletes clear of the native walkway, once`,()=>{
  const [meta,...rest]=JSON.parse(gunzipSync(readFileSync(`public/compiled/${name}.json.gz`)));
  const pts2=a=>ints(a).map(([x,z])=>[x*meta.q,z*meta.q]);
  const roads=rest.filter(r=>r.k==='r');
  const road=roads.find(r=>r.id===PLAZA_TIMUR_CARRIER);
  const p=plazaTimurPlan(road,pts2);
  assert.ok(p);
  assert.equal(p.pieces.length,12);
  assert.equal(new Set(p.pieces.map(q=>q.x+" "+q.z)).size,12);
  for(const side of [-1,1]){
    const row=p.pieces.filter(q=>q.side===side);
    assert.equal(row.length,6);
    assert.deepEqual(row.map(q=>q.height),[6,5.48,4.98,4.51,4,3.5]);
  }
  for(const q of p.pieces){
    assert.ok(Math.abs(q.z-p.axis(q.x))-q.radius>17);
    assert.ok(PLAZA_TIMUR_CLEAR.some(([l,r,b,t])=>q.x>=l&&q.x<=r&&q.z>=b&&q.z<=t));
  }
  assert.ok(p.bands.flatMap(q=>q.ring).every(([x,z])=>Math.abs(z-p.axis(x))>=p.nativeHalf+0.0349));
  const expected=(EAST_PAVING.x1-EAST_PAVING.x0)*(EAST_PAVING.half-p.nativeHalf-.035)*2;
  assert.ok(Math.abs(p.bands.reduce((sum,q)=>sum+area(q.ring),0)-expected)<.001);
  const out={};
  const ctx={ REC:{r:roads},pts2,orient:r=>r,ext:()=>({}),cyl:()=>({}),
    LMK:{put:(mat,geo)=>{out[mat]=(out[mat]||0)+1;geo.dispose?.()}} };
  assert.equal(emitPlazaTimur({ctx,fid:0,kits:{stone:['st1','st2','st3','st4'],kerb:'rim',soil:'bed',art:'art'},
    putParkLamp:()=>{},hitsPublicRoad:()=>false}),true);
  assert.equal(out.art,12); assert.equal(out.rim,12); assert.equal(out.bed,12);
  assert.equal(onPlazaTimurSculptureWalk(-2519,3868),true);
  assert.equal(onPlazaTimurSculptureWalk(-2280,3868),false);
  assert.equal(plazaTimurPlan({...road,c:'service'},pts2),null);
});
test('Athlete variants have real triangles, depth and no duplicate surface faces',()=>{
  const silhouettes=new Set();
  for(const side of [-1,1]) for(let i=0;i<6;i++){
    const g=timurAthleteGeometry({x:0,z:0,side,i,height:4.2});
    const {array:a}=g.getAttribute('position');
    assert.ok(a.length>440);
    assert.ok(a.every(Number.isFinite));
    const keys=new Set();
    for(let k=0;k<a.length;k+=9){
      const tri=[];
      for(let j=0;j<3;j++)tri.push(Array.from(a.slice(k+j*3,k+j*3+3)).map(n=>Math.round(n*1e5)).join(','));
      const sig=tri.sort().join(' ');
      assert.equal(new Set(tri).size,3);
      assert.ok(!keys.has(sig),'duplicate face at a real hinge');
      keys.add(sig);
      const [x0,y0,z0,x1,y1,z1,x2,y2,z2]=a.slice(k,k+9);
      const b=[x1-x0,y1-y0,z1-z0], c=[x2-x0,y2-y0,z2-z0];
      assert.ok(Math.hypot(b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0])>1e-8);
    }
    silhouettes.add([...keys].slice(0,10).join(''));
    g.computeBoundingBox();
    assert.ok(g.boundingBox.max.z-g.boundingBox.min.z>.12);
    assert.ok(g.boundingBox.min.y>.319 && g.boundingBox.max.y<4.53);
    g.dispose();
  }
  assert.equal(silhouettes.size,12);
});
