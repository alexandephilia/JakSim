import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { intersection } from 'martinez-polygon-clipping';
import { GBK_GATES } from '../src/world/landmarks/gbk-precinct-plan.js';
import { GATE6_APRON, gate6Point, inGate6Apron, PINTU6 } from '../src/world/landmarks/gbk-pintu6-plan.js';
import { addGbkPintu6, gate6Paving } from '../src/world/landmarks/gbk-pintu6.js';
import { filterOvertureGapfill } from '../src/data/osm-loader.js';
const area=r=>Math.abs(r.reduce((a,[x,z],i)=>{const b=r[(i+1)%r.length];return a+x*b[1]-z*b[0]},0))*.5;
const net=p=>p?.reduce((s,rs)=>s+rs.reduce((a,r,i)=>a+(i?-1:1)*area(r),0),0)||0;
const closed=r=>[...r,r[0]];
const decode=r=>Array.from({length:r.length/2},(_,i)=>[r[i*2]*.5,r[i*2+1]*.5]);
function swept(a,b,w){
  const dx=b[0]-a[0],dz=b[1]-a[1],h=w/2/Math.hypot(dx,dz),ox=-dz*h,oz=dx*h;
  return [[closed([[a[0]+ox,a[1]+oz],[b[0]+ox,b[1]+oz],[b[0]-ox,b[1]-oz],[a[0]-ox,a[1]-oz]])]];
}
for (const suffix of ['','-canonical']) test('Gate 6: towers, two flanking footways, fan ownership and projected clearance '+(suffix||'legacy'),t=>{
  const atlas=JSON.parse(gunzipSync(fs.readFileSync('public/compiled/world'+suffix+'.json.gz')));
  const roads=atlas.filter(r=>r.k==='r'),gate=GBK_GATES.find(g=>g.num===6);
  const steps=roads.find(r=>r.id==='w1487319435');
  assert.deepEqual([gate.cx,gate.cz],decode(steps.p)[0]);
  assert.ok(Math.hypot(gate.cx+2337,gate.cz-4424)>40);
  const cells=gate6Paving(roads,decode),covered=net(cells.map(c=>c.rings));
  assert.ok(covered>330 && covered<1000,'two-material apron '+covered);
  // The wide promenade ends at the stairs. Only the steps continue through
  // this strip: the two side shoulders must meet the real entrance paving.
  for(const side of [-1,1]) {
    const [x,z]=gate6Point(2.1,3.1*side),e=.08;
    const probe=[[[[x-e,z-e],[x+e,z-e],[x+e,z+e],[x-e,z+e],[x-e,z-e]]]];
    const owned=cells.reduce((a,c)=>a+net(intersection([c.rings.map(closed)],probe)),0);
    assert.ok(owned>e*e*3.95,'transverse shoulder is bare at '+[x,z]);
  }
  for(let i=0;i<cells.length;i++)for(let j=i+1;j<cells.length;j++) {
    assert.ok(net(intersection([cells[i].rings.map(closed)],[cells[j].rings.map(closed)]))<1e-6,'coplanar apron facets');
  }
  const boxes=[],rings=[],emit=(m,g)=>g&&((g.patch?boxes:rings).push(g));
  addGbkPintu6({roads,decode,frame:()=>({}),box:(_,u,v,y,w,h,d)=>({patch:[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]].map(p=>gate6Point(...p)),u,v,y,h}),ext:(rs,y,top)=>({rs,y,top}),orient:r=>r,emit});
  const piers=boxes.filter(b=>b.y<0);assert.equal(piers.length,2);
  const louvers=rings.filter(r=>r.y>7);assert.equal(louvers.length,14);assert.ok(louvers.every(r=>r.rs.length===2));
  const paved=cells.map(c=>c.rings.map(closed)),bases=piers.map(b=>[closed(b.patch)]);
  for(const r of roads) {
    if(!r.p || r.y || r.underpass || !/^(steps|footway|path|cycleway|pedestrian|primary|service|busway|secondary)$/.test(r.c))continue;
    const points=decode(r.p);
    for(let i=1;i<points.length;i++){
      const [a,b]=[points[i-1],points[i]];
      if(Math.min(a[0],b[0])>gate.cx+42||Math.max(a[0],b[0])<gate.cx-42||Math.min(a[1],b[1])>gate.cz+45||Math.max(a[1],b[1])<gate.cz-45||Math.hypot(b[0]-a[0],b[1]-a[1])<.01)continue;
      const path=swept(a,b,r.w||2);
      for(const s of [...paved,...bases])
        assert.ok(net(intersection([s],path))<.02,'gate/approach occupies mapped '+r.c+' '+r.id);
    }
  }
  assert.ok(inGate6Apron(...gate6Point(14,0)));
  assert.equal(inGate6Apron(...gate6Point(-15,-18)),false);
  t.diagnostic('Relocated '+Math.hypot(gate.cx+2337,gate.cz-4424).toFixed(2)+' m; '+covered.toFixed(1)+' m² non-overlapping paving; '+(2*PINTU6.halfSpan-4.72).toFixed(2)+' m clear between bases.');
});

test('Reject one Overture roof on open gate apron; never suppress its neighbor or a later surveyed building',()=>{
 const gap=JSON.parse(gunzipSync(fs.readFileSync('public/data/overture-gapfill.json.gz')));
 const actual=gap.buildings.find(b=>b.id==='ov_4b97c3c7c2');assert.ok(actual);
 const input=[actual,{...actual,id:'ov_neighbor'},{...actual,prov:{...actual.prov,osmSourceId:'w-new'}},{...actual,heightSource:'survey'},{...actual,r:[actual.r[0].map((x,i)=>i%2?x:x+100)]}];
 const hit=[];
 const {kept}=filterOvertureGapfill(input,{b:[],r:[],l:[],w:[]},.5,(r,reason,d)=>hit.push([r.id,reason,d.landmark]));
 assert.deepEqual(hit,[['ov_4b97c3c7c2','bespokeCompound','gbk_pintu6_apron']]);assert.equal(kept.length,4);
});
