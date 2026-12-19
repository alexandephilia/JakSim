import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { emitJiccHallB, jiccConcourseBand } from '../src/world/landmarks/jicc-hall-b.js';
import { safeInset } from '../src/world/arch/tectonic-kernel.js';

const area = ring => Math.abs(ring.reduce((s,[x,z],i)=> {
  const [xx,zz]=ring[(i+1)%ring.length]; return s+x*zz-xx*z;
},0))*.5;
const extrude = (rings,lo,hi) => {
  const pts = r => r.map(([x,z])=>new THREE.Vector2(x,-z));
  const shape = new THREE.Shape(pts(rings[0]));
  for (const h of rings.slice(1)) shape.holes.push(new THREE.Path(pts(h)));
  return new THREE.ExtrudeGeometry(shape,{depth:hi-lo,bevelEnabled:false})
    .rotateX(-Math.PI/2).translate(0,lo,0);
};
function triangles(g,visit) {
  const p=g.attributes.position, n=g.index?.count ?? p.count;
  const read=i=>new THREE.Vector3().fromBufferAttribute(p,g.index ? g.index.getX(i) : i);
  for(let i=0;i<n;i+=3) visit(read(i),read(i+1),read(i+2));
}
const normal=(a,b,c)=>new THREE.Vector3().crossVectors(b.clone().sub(a),c.clone().sub(a));
for (const suffix of ['','-canonical']) test('JICC Hall B + common concourse form one closed roof on '+(suffix || 'expanded'),t=>{
  const r=JSON.parse(gunzipSync(readFileSync('public/compiled/world'+suffix+'.json.gz')));
  const lookup=id=>r.find(x=>x.id===id && x.k==='b');
  const points=f=>Array.from({length:f.length/2},(_,i)=>[f[i*2]*r[0].q,f[i*2+1]*r[0].q]);
  const hall=points(lookup('w1371873078').r[0]), outer=points(lookup('w153303496').r[0]);
  const target=area(hall);
  assert.ok(target>7400 && target<7600);
  // The geometry returned by the real extrusion primitive must exclude both
  // the horizontal caps and the four vertical faces inside the common host.
  for (const inset of [0,.65,1.30]) {
    const footprint=inset ? safeInset(outer,inset) : outer;
    assert.ok(footprint?.length);
    const g=jiccConcourseBand(extrude,footprint,hall,0,8);
    let top=0, bottom=0, partyFaces=0;
    const atHall=p=>hall.some(([x,z])=>Math.abs(p.x-x)+Math.abs(p.z-z)<.01);
    triangles(g,(a,b,c)=>{
      const n=normal(a,b,c);
      if(n.y>0)top+=n.y*.5;
      if(n.y<0)bottom-=n.y*.5;
      if (Math.abs(n.y)<.01 && [a,b,c].every(atHall)) partyFaces++;
    });
    assert.ok(Math.abs(top+target-area(footprint))<.06,'roof cap invaded Hall B');
    assert.ok(Math.abs(bottom+target-area(footprint))<.06,'base cap invaded Hall B');
    assert.equal(partyFaces,0,'double party walls');
    g.dispose();
  }
  const road=points(r.find(x=>x.id==='w459946634' && x.k==='r').p);
  const toSegment=(x,z,[ax,az],[bx,bz])=>{
    const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x-ax-t*dx,z-az-t*dz);
  };
  let edgeClear=Infinity;
  for(let j=0;j<hall.length;j++){
    const [x,z]=hall[j], [xx,zz]=hall[(j+1)%4];
    for(let s=0;s<=200;s++)for(let i=1;i<road.length;i++)edgeClear=Math.min(edgeClear,toSegment(x+(xx-x)*s/200,z+(zz-z)*s/200,road[i-1],road[i])-1.75);
  }
  assert.ok(edgeClear>8,'hall beyond west service carriageway edge');
  const outputs=new Map();
  emitJiccHallB({LMK:{put(mat,g,fid){assert.equal(fid,84);outputs.set(mat,g);}}},hall,84,{wall:'wall',roof:'roof'});
  assert.equal(outputs.size,2);
  let plan=0, tris=0;const peaks=new Set();
  triangles(outputs.get('roof'),(a,b,c)=>{
    const n=normal(a,b,c);
    assert.ok(n.clone().normalize().y>.95);
    plan+=n.y/2;tris++;
    for(const p of [a,b,c]){assert.ok(p.y<=16);if(p.y===16)peaks.add(p.x+','+p.z);}
  });
  assert.ok(Math.abs(plan-target)<.02);
  assert.equal(tris,4);
  assert.equal(peaks.size,2);
  const [n,s]=[...peaks].map(p=>p.split(',').map(Number)).sort((a,b)=>a[1]-b[1]);
  assert.ok(s[1]-n[1]>98 && Math.abs(n[0]-s[0])<2,'ridge north–south in both atlases');
  for (const g of outputs.values())g.dispose();
  t.diagnostic(target.toFixed(2)+' m² roof projection; '+edgeClear.toFixed(2)+' m to modeled road edge');
});

test('future non-quadrilateral Hall B outlines preserve a conservative owned shell',()=>{
  const outline=[[0,0],[21,0],[21,10],[18,14],[0,14]], seen=[];
  emitJiccHallB({ext:extrude,LMK:{put(m,g,fid){seen.push([m,fid]);g.dispose();}}},outline,17,{wall:'wall',roof:'roof'});
  assert.deepEqual(seen,[['wall',17]]);
});
