import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGroundLattice} from '../src/world/ground-lattice.js';
import {conformParkPath,fountainFootprints} from '../src/world/park-clearance.js';
import {blocksDriveway} from '../src/sim/traffic/parking/merge-gap.js';
import {createTransitHandoff} from '../src/sim/pedestrian/mobility/transit-handoff.js';
import {ST_IN_VEHICLE,ST_WALK_SURFACE} from '../src/sim/pedestrian/contracts/states.js';
import {createSurfaceParkingManager} from '../src/sim/traffic/parking/surface-parking-manager.js';

test('long flat footway across raised park clears every lawn triangle and preserves path UV',()=>{
  const l=createGroundLattice({slab:[0,0,40,40],chunk:20,pickSub:()=>4,height:(x,z)=>Math.max(0,1-Math.abs(x-20)/10)*(.9+.1*Math.sin(z))});
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([1,.262,19,1,.262,21,39,.262,19,39,.262,21],3));
  g.setAttribute('aUvW',new THREE.Float32BufferAttribute([0,0,0,1,38,0,38,1],2));
  g.setIndex([0,1,2,1,3,2]);
  conformParkPath(g,l);
  const p=g.attributes.position,uv=g.attributes.aUvW;
  assert.ok(p.count>4);
  let area=0;
  for(let i=0;i<g.index.count;i+=3){
    const points=Array.from(g.index.array.slice(i,i+3),j=>new THREE.Vector3().fromBufferAttribute(p,j));
    const tri=new THREE.Triangle(...points),c=tri.getMidpoint(new THREE.Vector3());
    area+=tri.getArea()*tri.getNormal(new THREE.Vector3()).y;
    assert.ok(Math.abs(c.y-l.yAt(c.x,c.z)-.262)<1e-5);
  }
  assert.ok(Math.abs(area-76)<.001);
  for(let i=0;i<p.count;i++)assert.ok(Math.abs(uv.getX(i)-p.getX(i)+1)<1e-5);
});
test('fountain footprint spans adjacent spatial cells',()=>{
  const f=fountainFootprints({n:[[319,320]],p:[{r:[640,10,690,10,690,80,640,80]}]},.1);
  assert.equal(f.at(33,31)[0].z,32);
  assert.equal(f.at(65,4)[0].x1,69);
});
test('yielding traffic leaves a usable gap for motorbikes and cars without releasing unsafe merges',()=>{
  const car={front:2.3,rear:2.1};
  for(const v of [car,{front:1,rear:1}]){
    const stopped=4.6+car.front;
    assert.equal(blocksDriveway(stopped,0,v,car),false);
    assert.equal(blocksDriveway(stopped,7,v,car),true);
    assert.equal(blocksDriveway(3,0,v,car),true);
    assert.equal(blocksDriveway(-3,0,v,car),true);
  }
});
test('aborted departure hands driver back once, across a nav boundary at the real deck height',()=>{
  const bay={kind:'moto',x:4,z:5,y:2,_vacated:true};
  const ctx={WORLD_ANCHORS:{parkedVehicles:[bay]}};
  const mgr=createSurfaceParkingManager({ctx,syncParkedGrid:()=>null,markParkMeshDirty:()=>{},getVehicleLedger:()=>null});
  const v={uid:10,_privateDriver:{pedId:0,citizenId:7}};
  mgr.recordAbortedExit(0,v);
  assert.equal(v._privateDriver,null);
  const h={id:0,citizenId:7,active:true,st:ST_IN_VEHICLE,goalType:'driving_private',drivenVehUid:10};
  ctx.tripBridge=mgr;
  const navWorld={isInCertifiedRegion:(x,z)=>Math.abs(z-5)>.8,sample:(x,z,y,o)=>Object.assign(o,{walkable:true,y:2,surf:0})};
  const handoff=createTransitHandoff({ctx,navWorld,stats:{parkingArrivals:0},rng:()=>.3});
  assert.equal(handoff.consumeBayArrivals([h],1),1);
  assert.equal(h.st,ST_WALK_SURFACE);
  assert.equal(h.y,2);
  assert.equal(handoff.consumeBayArrivals([h],2),0);
});
