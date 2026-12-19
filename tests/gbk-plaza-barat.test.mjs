import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createGbkWalkClearance} from '../src/world/landmarks/gbk-walk-clearance.js';
import {westPlazaPlan,westPavingGeometry,WEST_PLAZA_WAY,WEST_CROSS_WAY} from '../src/world/landmarks/gbk-plaza-barat.js';
import {GBK_GATES} from '../src/world/landmarks/gbk-precinct-plan.js';

for(const atlas of ['expanded','canonical']) {
  test(atlas+': Plaza Barat matches image axis, leaves mapped pedestrian pavement and tennis parcels unobstructed',()=>{
    const rows=JSON.parse(gunzipSync(readFileSync('public/data/jakpus-'+atlas+'.json.gz')));
    const q=rows[0].q,p=a=>Array.from({length:a.length/2},(_,i)=>[a[i*2]*q,a[i*2+1]*q]);
    const byId=new Map(rows.map(r=>[r.id,r]));
    const blocked=createGbkWalkClearance(rows.filter(r=>r.k==='r'),p);
    const plan=westPlazaPlan(byId.get(WEST_PLAZA_WAY),p,byId.get(WEST_CROSS_WAY));
    assert.ok(Math.hypot(plan.center[0]+3044.3,plan.center[1]-3867.0)<1); // pixel geotransform
    assert.equal(blocked(...plan.center),true);
    for(const {ring} of plan.rings) {
      const geo=westPavingGeometry(ring), normals=geo.getAttribute('normal'),pos=geo.getAttribute('position');
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),z=pos.getZ(i);
        assert.ok(normals.getY(i)>.99); // no degenerate or inverted surfaces
        assert.equal(blocked(x,z),false,'mapped public pedestrian way owns its full cross-section');
        assert.ok(z<3900,'no pads on the food court, pergola or tennis courts');
      }
      geo.dispose();
    }
    for(const tree of plan.trees) assert.equal(blocked(...tree,2),false);
    for(const [num,id,limit] of [[11,'w1109614892',8],[12,'w1109615590',1]]) {
      const gate=GBK_GATES.find(g=>g.num===num),pts=p(byId.get(id).p);
      assert.equal(gate.road,'Jl. Asia Afrika');
      assert.ok(pts.some(([x,z])=>Math.hypot(x-gate.cx,z-gate.cz)<limit));
    }
  });
}
test('walk-clearance uses route width and endcaps without blocking grade-separated routes',()=>{
  const at=(id,c,z,extra={})=>({id,c,p:[-3210,z,-3200,z],w:4,...extra});
  const roads=[at('on','footway',3700),at('over','footway',3710,{bk:'jpo',y:4}),at('under','path',3720,{underpass:1})];
  const f=createGbkWalkClearance(roads,a=>[[a[0],a[1]],[a[2],a[3]]]);
  assert.equal(f(-3198,3700,0.2),true); assert.equal(f(-3197,3700,0.2),false);
  assert.equal(f(-3205,3710,0.2),false);assert.equal(f(-3205,3720,0.2),false);
});
