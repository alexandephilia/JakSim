import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { bindPlacementEvidence } from '../scripts/world-compiler/site-ownership.mjs';
import { admitsSurfaceLotBody, groundPlacementConflict, admitGambirTreeData, syntheticCanopyConflicts, GROUND_PITCH } from '../src/world/gambir-ground-admission.js';
import { createParkingAnchors, parkVehicle } from '../src/sim/parked-cars.js';
import { createWorldSimRegistry } from '../src/world/arch/world-sim-registry.js';
import { solveResidentialAmenities } from '../src/world/streetscape/residential-amenities.js';

const rect=(x,z,dx,dz)=>[x-dx,z-dz,x+dx,z-dz,x+dx,z+dz,x-dx,z+dz];
const ring=(r,q=1)=>Array.from({length:r.length>>1},(_,i)=>[r[2*i]*q,r[2*i+1]*q]);
const read=(p)=>JSON.parse(gunzipSync(readFileSync(p)));

test('citywide parked anchors, registry, and compound lot rows respect exact same-level geometry',()=>{
  const x=-2500,z=3500;
  const lot={placementContext:{kind:'surface_parking'},r:[rect(x,z,20,16),rect(x,z,4,3)]};
  assert.ok(admitsSurfaceLotBody(lot,1,x+14,z,2.64,1.11,0));
  assert.ok(!admitsSurfaceLotBody(lot,1,x+6,z,2.64,1.11,0));
  assert.ok(admitsSurfaceLotBody(lot,1,x+6,z,2.64,1.11,Math.PI/2));
  assert.ok(!admitsSurfaceLotBody({...lot,placementContext:{kind:'surface_parking',offGround:true}},1,x+14,z,2.64,1.11,0));
  const parkSurface={t:'pi',r:[rect(x,z,10,8),rect(x,z,4,3)],placementContext:{kind:'pitch'}};
  const ctx={Qd:1,REC:{a:[parkSurface]},WORLD_ANCHORS:{}};
  ctx.WORLD_ANCHORS.parkedVehicles=createParkingAnchors(ctx);
  ctx.worldSimRegistry=createWorldSimRegistry(ctx);
  assert.ok(parkVehicle(ctx,x,z,0,.1)); // legal polygon hole, first stable bay
  assert.ok(parkVehicle(ctx,x+12,z,0,.1)); // no fallback primitive; body intersects field
  assert.ok(parkVehicle(ctx,x+12,z,0,3.2)); // separate mapped deck elevation not blocked
  assert.deepEqual(ctx.WORLD_ANCHORS.parkedVehicles.map(b=>b.x),[x,x+12]);
  assert.deepEqual(ctx.worldSimRegistry.parkingBays.map(b=>b.bayIdx),[0,1]);
  assert.equal(ctx.worldSimRegistry.emitParkingBay({x:x+12,z,y:0,yaw:0}),null);
  assert.equal(groundPlacementConflict(ctx,x+12,z,.1,2.64,1.11,Math.PI/2),false);
  assert.equal(groundPlacementConflict({Qd:1,REC:{a:[{...parkSurface,placementContext:{kind:'pitch',covered:true}}]}},x+6,z,0),false);
  assert.equal(groundPlacementConflict({Qd:1,REC:{a:[{t:'pl',r:[rect(x,z,10,8)]}]}},x,z,0),true);
  const river={Qd:1,REC:{a:[{t:'wa',r:[rect(x,z,10,8)]}]},groundPlacementDeckAt:()=>({deckY:1.02})};
  assert.ok(!groundPlacementConflict(river,x,z,1.04,.7,.4));
  assert.ok(groundPlacementConflict(river,x,z,.1,.7,.4));
  assert.ok(groundPlacementConflict(river,x,z,1.33,.7,.4));
});

test('a courtyard or indoor court does not become a permanent equipment kit',()=>{
  const x=780,z=5200,A={id:'court',t:'pi',ring:ring(rect(x,z,20,14))};
  const run=(a)=>solveResidentialAmenities([a]).props;
  for(const sport of ['futsal','soccer','multi','basketball;tennis','',null]){
    assert.equal(run({...A,placementContext:{kind:'pitch',sport}}).length,0);
  }
  assert.deepEqual(run({...A,placementContext:{kind:'pitch',sport:'basketball'}}).map(p=>p.unit),['courtHoop','courtHoop']);
  assert.equal(run({...A,placementContext:{kind:'pitch',sport:'tennis',covered:true}}).length,0);
  assert.equal(run({...A,placementContext:{kind:'pitch',sport:'tennis',offGround:true}}).length,0);
  assert.equal(run({...A,holes:[ring(rect(x,z,2,2))],placementContext:{kind:'pitch',sport:'tennis'}}).length,0);
});

const provenance=read('public/data/osm-fusion.json.gz').records;
for(const suffix of ['','-canonical'])test('mapped real sports and playing surfaces across native '+(suffix||'default'),()=>{
  const ww=read('public/compiled/world'+suffix+'.json.gz'),q=ww[0].q,areas=ww.filter(r=>r.k==='a');
  bindPlacementEvidence(areas,provenance);
  const get=id=>areas.find(a=>a.id===id);
  const wins=(id,sport)=>{const a=get(id);assert.equal(a?.placementContext?.sport,sport,id);return a;};
  const asInput=a=>({...a,ring:ring(a.r[0],q),holes:a.r.slice(1).map(h=>ring(h,q))});
  assert.equal(solveResidentialAmenities([asInput(wins('w123344480','soccer'))]).props.length,0);
  assert.ok(solveResidentialAmenities([asInput(wins('w484692105','tennis'))]).props.every(p=>p.unit==='courtNet'));
  for(const [id,sp] of [['w1379246750','basketball'],['w1379246751','futsal'],['w1379246752','futsal'],['w1379246753','volleyball'],['w1379246754','volleyball']]){
    assert.equal(solveResidentialAmenities([asInput(wins(id,sp))]).props.length,0,id);
  }
  const ctx={Qd:q,REC:{a:areas}};
  for(const [x,z] of suffix?[[-3257.576,1890.10],[108.161,6317.555]]:[[-2865.964,3002.747]]){
    assert.ok(groundPlacementConflict(ctx,x,z,.03,.2,.2,0,GROUND_PITCH),[x,z]);
  }
  if(!suffix){
    const x=846,z=-1589.5, d=[x/q,z/q,0,2,x/q,z/q,0,0];
    assert.ok(syntheticCanopyConflicts(ctx,x,z));
    assert.deepEqual(admitGambirTreeData(ctx,d),d.slice(4));
  }
});
