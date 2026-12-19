import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {MADYA_PITCH,MADYA_SHELL,MADYA_PLAZA_WALK,madyaFrame,madyaFrontage,madyaRoof,madyaMarking} from '../src/world/landmarks/gbk-madya-plan.js';
import {createRoadCorridorIndex} from '../src/world/road-corridor-intel.js';

for(const variant of ['expanded','canonical']) test(variant+' Madya: public frontage leaves native road and plaza bindings clear; two contiguous roofs and running lanes visible',()=>{
  const source=JSON.parse(gunzipSync(readFileSync('public/data/jakpus-'+variant+'.json.gz')));
  const pts=p=>Array.from({length:p.length/2},(_,i)=>[p[i*2]*source[0].q,p[i*2+1]*source[0].q]);
  const frame=(cx,cz,a)=>({cx,cz,P:(u,v)=>[cx+u*Math.cos(a)-v*Math.sin(a),cz+u*Math.sin(a)+v*Math.cos(a)]});
  const fr=madyaFrame(source.find(r=>r.id===MADYA_PITCH),pts,frame,null);
  assert.ok(Math.abs(fr.cz-3724.75)<1);
  assert.ok(Math.abs(fr.cx+3090)<1);
  const roads=source.filter(r=>r.k==='r'&&r.p);
  const region=roads.map(r=>({...r,pts:pts(r.p)})).filter(r=>r.pts.some(([x,z])=>x>-3250&&x<-2960&&z>3580&&z<3890));
  const index=createRoadCorridorIndex(region);
  const site=madyaFrontage(fr,roads,pts);
  assert.equal(site.paving.length,2);
  const west=site.paving.find(v=>v.kind==='west').ring;
  const [a,b,c]=west;
  for(let x=a[0];x<b[0];x+=0.20)for(let z=a[1];z<c[1];z+=0.35)
    assert.equal(index.isOnGroundCarriageway(x,z,0.16),false,`${x}, ${z}: west apron overlaps a carriageway`);
  assert.ok(site.hedge.length>100);
  for(const [x,z] of site.hedge){
    assert.ok(Math.abs(z-3719.5)>5,'hedge interrupts the Pintu 12 approach');
    assert.equal(index.isOnGroundCarriageway(x,z,0.55,{driveOnly:false}),false);
  }
  const south=site.paving.find(v=>v.kind==='south').ring;
  const [wx,wz]=pts(roads.find(r=>r.id===MADYA_PLAZA_WALK).p)[0];
  assert.ok(Math.abs(south[0][1]-wz)<1 && south[0][0]<wx && south[1][0]>wx);
  for(const stand of MADYA_SHELL.stands) {
    const geo=madyaRoof(fr,stand),p=geo.getAttribute('position'),n=geo.getAttribute('normal');
    assert.equal(p.count,300); // closed shell, no four overlapping box faces
    let length=0;for(let i=0;i<p.count;i++)length=Math.max(length,Math.abs(p.getZ(i)-fr.cz));
    assert.ok(Math.abs(length-75)<.01);
    assert.ok(Array.from({length:n.count},(_,i)=>n.getY(i)).filter(n=>n>.95).length>=72);
    assert.ok(Array.from({length:n.count},(_,i)=>n.getY(i)).filter(n=>n<-.95).length>=72);
    for(let i=0;i<p.count;i++)assert.equal(index.isOnGroundCarriageway(p.getX(i),p.getZ(i)),false);
  }
  const lane=madyaMarking(fr,MADYA_SHELL.trackOuter-.13).getAttribute('normal');
  for(let i=0;i<lane.count;i++)assert.ok(lane.getY(i)>.999);
});
