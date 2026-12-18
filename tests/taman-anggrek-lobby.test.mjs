import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { initMath } from '../src/core/math.js';
import { initLandmarkToolkit } from '../src/world/landmarks/toolkit.js';
import { createGeoAuditSession,runGeoAudit } from '../src/world/arch/geo-audit.js';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';
import { filletGroundRoad } from '../src/world/roads.js';
import { pointInRing } from '../src/world/arch/tectonic-kernel.js';
import { prepareMtaAccess,MTA_MALL,MTA_DROP,MTA_WALK_PATH } from '../src/world/streetscape/mta-access.js';
import { buildMtaLobby,mtaLobbyRibs } from '../src/world/landmarks/taman-anggrek-lobby.js';
import { mtaGroundPlan } from '../src/world/landmarks/taman-anggrek-frontage.js';

for (const atlas of ['world','world-canonical']) test(atlas+': MTA name, lobby and roof framing', async t=>{
  const raw=JSON.parse(gunzipSync(readFileSync('public/compiled/'+atlas+'.json.gz')));
  const q=raw[0].q,pts2=a=>Array.from({length:a.length/2},(_,i)=>[a[2*i]*q,a[2*i+1]*q]);
  const main=raw.find(r=>r.id===MTA_MALL), ring=pts2(main.r[0]);
  const near=([x,z])=>x> -3980 && x< -3730 && z> -725 && z< -395;
  const roads=raw.filter(r=>r.k==='r'&&r.p&&pts2(r.p).some(near));
  prepareMtaAccess(roads,q,[main]);
  const ctx={state:{},FT:[{},{}],Qd:q,pts2,patch:m=>m,WORLD_ANCHORS:{},REC:{b:[main]}};
  initMath(ctx);
  await initLandmarkToolkit(ctx); Object.assign(ctx,ctx.LK);
  for(const name of ['w1Bronze','w1SkyGlass','w1Champ','matAndesite','lbGlow'])ctx[name]??=new THREE.MeshStandardMaterial();
  const emitted=roads.map(r=>({r,pl:new ctx.PL(filletGroundRoad(r,pts2(r.p),false))}));
  const drive=createRoadCorridorIndex(emitted),plan=mtaGroundPlan(emitted,ring);
  const upper=ctx.LK.offR(ring,-.208);
  const ribs=mtaLobbyRibs(upper);
  assert.deepEqual(ribs,mtaLobbyRibs([...upper].reverse()));
  assert.ok(ribs.length>=24);
  const xz=([x,,z])=>[x,z];
  const roof=[...ribs.map(r=>xz(r[0])),...ribs.map(r=>xz(r.at(-1))).reverse()];
  assert.ok(ribs.every(r=>pointInRing(...xz(r[0]),ring)),'roof not attached');
  assert.ok(plan.palms.every(p=>!pointInRing(...p,roof)),'palm under glazing');
  assert.ok(plan.lights.every(p=>!pointInRing(...p,roof)),'light under glazing');
  const path=emitted.find(({r})=>r.id===MTA_DROP).pl.p;
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z,len=Math.hypot(dx,dz);
    for(let j=0;j<=20;j++)for(const w of [-1.75,0,1.75]){
      const u=x+dx*j/20+w*dz/len,v=z+dz*j/20-w*dx/len;
      if(v> -561 && v< -511)assert.ok(pointInRing(u,v,roof),'uncovered drive edge '+[u,v]);
    }
  }
  const session=createGeoAuditSession(), faces=[], sides=[],triangles=new Set();
  let min=Infinity,feet=0,sill=null;
  ctx.LMK={put(mat,g,fid){
    assert.equal(fid,1);
    session.record(g,{fid,matKey:mat.name||mat.uuid,groundY:.15});
    g.computeBoundingBox();
    const {min:a,max:b}=g.boundingBox;
    if(mat.userData.uni?.uChGlow)faces.push({mat,g});
    if(mat===ctx.w1Bronze && b.y-a.y>2 && a.y>29)sides.push(g);
    if(a.y<.2 && b.y<.3)sill=g;
    if(a.y<.2 && b.y>.55 && b.y<.7)feet++;
    const pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      assert.ok(Number.isFinite(x+y+z));
      if(y<4.45)min=Math.min(min,drive.minGroundEdgeClearance(x,z,{driveOnly:true,maxDist:60}));
    }
    for(let i=0;i<(g.index?.count??pos.count);i+=3){
      const key=[i,i+1,i+2].map(k=>new THREE.Vector3().fromBufferAttribute(pos,g.index?g.index.getX(k):k).toArray().join(',')).sort().join(';');
      assert.ok(!triangles.has(key),'duplicate triangle '+key); triangles.add(key);
    }
  }};
  buildMtaLobby(ctx,ring,upper,1,plan,{silver:new THREE.MeshStandardMaterial(),stone:new THREE.MeshStandardMaterial()});
  // Include the existing host: atrium deck and its stone coping, plus the
  // mall mass. Without these the audit would test the rack in mid-air.
  const f=ctx.LK.frame(-3837.5,-541.5,-1.48);
  session.record(ctx.box(f,0,-7.775,27.51,44.8,.66,20.45),{fid:1,matKey:'deck',groundY:27.51});
  session.record(ctx.box(f,0,-7.775,28.17,43.3,.76,20.05),{fid:1,matKey:'coping'});
  session.record(ctx.ext([ring],-.15,4.12),{fid:1,matKey:'podium'});
  session.record(ctx.ext([upper],4.12,9.4),{fid:1,matKey:'mezzanine'});
  const audit=runGeoAudit(session);
  t.diagnostic(JSON.stringify({triangles:triangles.size,min,feet,faces:faces.length,sides:sides.length,issue:audit.defects.slice(0,2).map(d=>d.message)}));
  assert.deepEqual(audit.byCode,{});
  assert.ok(min>.09,'drive obstructed: '+min);
  assert.equal(feet,7);
  assert.ok(triangles.size<15000);
  const excluded=([x,z])=>ctx.CUSTOM_NO_TREE_RECTS.some(([l,r,t,b])=>x>l&&x<r&&z>t&&z<b);
  assert.ok(ribs.every(r=>excluded(xz(r.at(-1)))),'scatter enters a canopy bay');
  assert.ok(!plan.palms.some(excluded),'scatter mask swallows the arrival palms');
  assert.ok(sill.boundingBox.containsPoint(new THREE.Vector3(MTA_WALK_PATH.at(-1)[0],.2,MTA_WALK_PATH.at(-1)[1])));
  assert.equal(faces.length,12);assert.equal(sides.length,12);
  // Photo: about 11.2 cap heights across, with the arms of the T
  // overhanging the foot of A. Do not fall back to auto-tracked sans.
  const lr=faces.map(({g})=>{
    const p=g.attributes.position,v=f.u;
    const u=Array.from({length:p.count},(_,i)=>p.getX(i)*v[0]+p.getZ(i)*v[1]);
    return [Math.min(...u),Math.max(...u)];
  });
  assert.ok(Math.abs((lr[11][1]-lr[0][0])/2.92-11.2)<.25);
  assert.ok(lr[0][1]>lr[1][0]);
  assert.ok(lr[5][0]-lr[4][1]>1);
  const depth=g=>{
    const p=g.attributes.position, v=ctx.LK.frame(0,0,-1.48).v;
    return Array.from({length:p.count},(_,i)=>p.getX(i)*v[0]+p.getZ(i)*v[1]);
  };
  for(const [i,{mat,g}] of faces.entries()){
    const d=depth(g);
    assert.ok(Math.max(...d)-Math.min(...d)<.001);
    assert.ok(Math.max(...d)-Math.min(...depth(sides[i]))>.69,'channel lost its return depth');
    assert.ok(mat.userData.uni.uChGlow.value.y<=.5);
    assert.ok(mat.userData.uni.uChGlow.value.x<.03);
  }
});
