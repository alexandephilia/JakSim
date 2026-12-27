import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {buildingSection,sectionLoad,failureSeams} from '../src/disaster/building-joints.js';
import {construction,structureMass,contact} from '../src/disaster/fracture-support.js';
import {archetype} from '../src/disaster/archetype.js';
import {storeyFrame} from '../src/disaster/storey-frame.js';
import {computeWallAlignedOBB} from '../src/world/arch/tectonic-kernel.js';

test('compiled building footprints admit finite directional loads and a bounded release plan',t=>{
  const records=JSON.parse(gunzipSync(readFileSync('public/compiled/world.json.gz')));
  const q=records[0].q;
  const stats={buildings:0,frames:0,segmented:0,single:0,invalid:0};
  const examples=[];
  for(const rec of records){
    if(rec.k!=='b')continue;
    stats.buildings++;
    const rings=rec.r.map(flat=>Array.from({length:flat.length/2},(_,i)=>[flat[2*i]*q,flat[2*i+1]*q]));
    const s=buildingSection(rings),h=rec.h;
    const entity={rec,rings,fid:0,y0:0,y1:h};
    const e={x:rings[0][0][0]-10,z:rings[0][0][1],y:h*.65,fid:0,vx:20,vz:0,reach:100};
    const hit=contact(entity,e);
    if(!s||!hit||!(h>0)){
      stats.invalid++;
      if(examples.length<5)examples.push(rec.id);
      continue;
    }
    const profile=construction(entity,h),box=computeWallAlignedOBB(rings[0]);
    const arch=archetype(entity,h,box.len*box.wid,profile);
    const pitch=arch.pitch||profile.pitch,floors=Math.max(1,Math.round(h/pitch));
    const massKg=structureMass(entity,profile.material,floors);
    const r={...profile,entity,arch,pitch,floors,massKg,state:4,pressure:.8,dx:hit.dx,dz:hit.dz,graph:{masks:[]}};
    const xs=rings[0].map(p=>p[0]),px=Math.max(...xs);
    const b={...r,L:h,cut:0,base:0,top:h,cx:s.x,cz:s.z,px,pz:s.z,w:px-Math.min(...xs),omega:0};
    sectionLoad(b,s,r,e);
    assert.ok(Number.isFinite(b.inertia+b.omega+b.slideSpeed) && b.inertia>0 && b.slideSpeed>0,rec.id);
    const frame=storeyFrame(r,hit,e,h,42);
    if(frame){
      assert.ok(frame.parts.length<=42 && frame.parts.every(p=>p.massKg>0 && Number.isFinite(p.vx+p.vz)),rec.id);
      assert.ok(Math.abs(frame.parts.reduce((a,p)=>a+p.massKg,0)-massKg)<1e-5,rec.id);
      stats.frames++;
    }else if(failureSeams(r,0,h,e,5).length)stats.segmented++;
    else stats.single++;
  }
  t.diagnostic(JSON.stringify({...stats,examples}));
  assert.ok(stats.buildings>0);
  assert.equal(stats.invalid,0);
});
