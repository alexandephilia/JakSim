import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Scene, Vector3 } from 'three';
import { initMath } from '../src/core/math.js';
import { createResourceRegistry } from '../src/core/resource-registry.js';
import { createTerrainEngine } from '../src/world/terrain-engine.js';
import { createRoadCorridorIndex } from '../src/world/road-corridor-intel.js';
import { createTerrain } from '../src/disaster/terrain.js';
import { createDebris } from '../src/disaster/debris.js';
import { alienReboundFront, alienReboundSourcesAt, riftAftermathRingsAt } from '../src/disaster/alien-volume.js';

const event = { id: 'rift:23:g2', riftId: 23, x: 0, y: 0, z: 0, seed: 32621, time: 0, crater: 42, depth: 14, alien: true, implode: true };

function setup(t, waterSurfaces) {
  const terrain = createTerrainEngine({ mode: 'flat' });
  const sim = { time: 0, ledger: { craters: [], debris: [] } };
  const ctx = { terrain, getGroundY: terrain.getGroundY, waterSurfaces, scene: new Scene(), resources: createResourceRegistry() };
  initMath(ctx);
  ctx.roadIntel = createRoadCorridorIndex([{ id: 'on-grade', pts: [[-100, 0], [100, 0]], w: 12, c: 'primary' }]);
  const api = createTerrain(ctx, sim);
  t.after(api.dispose);
  return { sim, ctx, api };
}

test('grounded rift never inherits the orange meteor light, including long after closure', async () => {
  const {gatherLights}=await import('../src/disaster/optics.js');
  const {Vector4}=await import('three');
  const out=Array.from({length:8},()=>new Vector4()), heat=new Float32Array(8), rank=new Float32Array(8);
  const sim={time:1,ledger:{fires:[],impacts:[{...event,implode:true}]}};
  for(const t of [1,9,90]){sim.time=t;assert.equal(gatherLights(sim,{x:0,z:0},out,heat,rank),0);}
  sim.ledger.impacts.push({...event,riftId:null,implode:false});assert.equal(gatherLights(sim,{x:0,z:0},out,heat,rank),1);
});

test('active Frida retains the original outward-feeding plumes and hot inner filaments', async () => {
  const {alienSourcesAt,alienVolumePlan} = await import('../src/disaster/alien-volume.js');
  for (const rx of [20,44,108]) for(const seed of [19,241]) {
    const r={x:11,z:12,id:3,seed,Rx:rx,Ry:rx*.5,Rz:rx*.9,targetRx:rx,
      targetRy:rx*.5,strength:1,ringOuterR:rx*2.28,spinSign:1};
    const plan=alienVolumePlan(r), out=Array.from({length:8},()=>({}));
    assert.equal(alienSourcesAt(plan,2.3,out,r),8);
    for(let i=0;i<5;i++) {
      const s=out[i];
      const radius=Math.min(plan.L*.39,rx*2.28*(.98+.42*((i*.37+.2)%1)));
      assert.ok(Math.abs(Math.hypot(s.x,s.z)-radius)<1e-7);
      assert.equal(s.fine,(2.15+.85*(i&1))*(i%2===0?1.10:.43));
      assert.equal(s.heat,0);
      assert.ok(s.x*s.vx+s.z*s.vz<0);
    }
    for(const s of out.slice(5)) assert.equal(s.heat,1.95);
  }
});

test('dry rift cuts the same road once; unique triangle ownership, jagged downturned shoulder, timed close-out and complete reset', t => {
  const { sim, ctx, api } = setup(t);
  const spalls = [];
  sim.debris = { spawn: p => spalls.push(p) };
  const h = ctx.getGroundY;
  api.impact(event);
  api.flush();
  assert.equal(h(0, 0), -14);
  assert.ok(api.blocked(0, 0));
  assert.equal(api.blocked(48, 0), false);
  const shoulder = [];
  const radius = event.crater;
  for (let i = 0; i < 64; i++) {
    const a = i * Math.PI / 32;
    for (const m of [.7, .82, .91, .98, 1.13]) {
      const x = radius * m * Math.cos(a), z = radius * m * Math.sin(a);
      assert.ok(h(x, z) <= 0, 'no soil ridge or asphalt ejecta');
      if (m === .82) shoulder.push(h(x, z));
    }
  }
  assert.ok(Math.max(...shoulder) - Math.min(...shoulder) > 1.5, 'upper wall is not a uniform radial ring');
  // A grazing road-side view intersects the one soil owner at the same height
  // as raycast/navigation; no independent ring/decal covering the street.
  const center = new Vector3(32.25, 40, 2.25);
  const [hit, duplicate] = new Raycaster(center, new Vector3(0, -1, 0)).intersectObject(ctx.scene, true);
  assert.ok(hit && !duplicate);
  assert.ok(Math.abs(h(center.x, center.z) - hit.point.y) < 1e-5);
  const { uCraterShape, uCraterCuts, uCraterCount } = ctx.craterUniforms;
  const beforeCut = Array.from(uCraterCuts.value), beforeTiles = api.stats().tiles;
  assert.equal(uCraterShape.value[3], 0, 'lip emission remains off behind the active dome');
  sim.time = 8;
  api.onRiftPinchOff({ id: 99 });
  assert.equal(spalls.length, 0);
  api.onRiftPinchOff({ id: event.riftId });
  api.onRiftPinchOff({ id: event.riftId });
  assert.ok(Math.abs(uCraterShape.value[3] - 8.001) < 1e-6, 'lip fade starts at actual close tick');
  assert.equal(uCraterCount.value, 1);
  assert.deepEqual(Array.from(uCraterCuts.value), beforeCut);
  assert.equal(api.stats().tiles, beforeTiles);
  assert.equal(spalls.length, 14, 'small deterministic pool handoff fires exactly once');
  assert.ok(spalls.some(p => p.material === 'asphalt'), 'road-owned upper wall uses asphalt');
  assert.ok(spalls.every(p => p.x*p.vx + p.z*p.vz < 0 && p.vy < 0 && p.visualUntil < 9.4));
  sim.time = 60;
  api.render();
  assert.equal(h(0, 0), -14, 'hole persists after the tone fades');
  api.reset();
  assert.equal(uCraterCount.value, 0);
  assert.equal(uCraterShape.value[3], 0);
  assert.equal(h(0, 0), 0);
  assert.equal(api.blocked(0, 0), false);
});

test('river-fed Rift retains water and the original wet response, suppresses lip heat and inward cosmetic spalls', t => {
  const pond = { x0: -24, z0: -12, x1: 24, z1: 12, y: -.58,
    rings: [[[-24,-12], [24,-12], [24,12], [-24,12]]] };
  const { sim, ctx, api } = setup(t, [pond]);
  sim.debris = { spawn: () => assert.fail('wet crater spawned dry close-out chips') };
  api.impact(event);
  api.flush();
  sim.time = 8;
  api.onRiftPinchOff({ id: event.riftId });
  api.render();
  assert.ok(api.riftFlooded(event.riftId) && api.waterAt(0, 0));
  assert.ok(Math.abs(api.waterY(0, 0) + .58) < .002);
  assert.equal(ctx.craterUniforms.uCraterShape.value[3], 0);
  assert.ok(api.stats().wetTiles > 0);
  const root = ctx.scene.getObjectByName('disaster:terrain');
  for (const tile of root.children) for (const mesh of tile.children) {
    const attr = mesh.geometry.getAttribute('aCrust');
    if (attr) assert.ok(attr.array.every((v, i) => i % 4 !== 3 || v === 0));
  }
  api.reset();
  assert.equal(api.stats().wetTiles, 0);
  assert.equal(api.waterY(0, 0), -.58);
});

test('dry close-out dust is brief, soft and converges and has no optical/pressure front; wet control still rebounds', () => {
  const rb = { refRx: 44, strength: 4.4, seed: 32621, settleOnly: true };
  const out = Array.from({ length: 8 }, () => ({})), plan = { L: 456 };
  const n = alienReboundSourcesAt(plan, rb, .25, out);
  assert.ok(n > 0 && n <= 4);
  assert.ok(out.slice(0, n).every(s => s.x*s.vx+s.z*s.vz < 0 && s.vy < 3.5 && s.heat === 0));
  assert.equal(alienReboundFront(rb, .25).active, false);
  assert.equal(riftAftermathRingsAt(plan, rb, .25).front, null);
  assert.equal(alienReboundSourcesAt(plan, rb, 1.25, out), 0);
  rb.settleOnly = false;
  assert.ok(alienReboundFront(rb, .25).active);
  assert.ok(riftAftermathRingsAt(plan, rb, .25).front);
});

test('spalls reuse debris drawing without rigid bodies, new impacts or settled route obstructions', async t => {
  const { sim, ctx, api } = setup(t);
  const debris = await createDebris(ctx, sim, { lazyPhysics: true });
  t.after(debris.dispose);
  sim.debris = debris;
  sim.ledger.impacts = [];
  api.impact(event);
  api.flush();
  sim.time = 8;
  api.onRiftPinchOff({ id: event.riftId });
  debris.onRiftPinchOff({ id: event.riftId, x: 0, z: 0, clearR: 94 });
  assert.equal(debris.stats().active, 14);
  assert.equal(debris.stats().rigid, 0);
  for (let i = 1; i <= 120; i++) { sim.time = 8 + i / 60; debris.step(1 / 60); debris.render(1); }
  assert.equal(debris.stats().active, 0);
  assert.equal(sim.ledger.debris.length, 0);
  assert.equal(sim.ledger.impacts.length, 0);
});


test('dry pressure release throws only existing loose debris and preserves its draw slot', async t => {
  const {sim,ctx}=setup(t);
  const debris=await createDebris(ctx,sim,{lazyPhysics:true});
  t.after(debris.dispose);
  sim.ledger.impacts=[];
  sim.gravityWells=[];
  const emit=(x,seed)=>debris.spawn({x,y:2,z:0,sx:2,sy:1,sz:1,vx:-15,vy:0,vz:0,material:'asphalt',color:0x554b42,seed});
  assert.ok(emit(108,1234));
  const mesh=ctx.scene.children.find(o=>o.name?.startsWith('disaster-debris-') && o.count>0);
  assert.ok(mesh);
  debris.render(1);
  assert.equal(mesh.instanceMatrix.array[12],108);
  assert.ok(emit(48,1235)); // Inner control: stays consumed instead of joining the rim release.
  sim.time=3;
  debris.onRiftPinchOff({id:1,x:0,z:0,clearR:100,Rx:44,pressureRelease:true});
  assert.equal(debris.stats().active,1,'only the free rim fragment survives');
  assert.equal(debris.stats().consumed,1,'the fragment in the capture zone cannot rebound');
  debris.step(1/60);debris.render(1);
  assert.ok(mesh.instanceMatrix.array[12]>108.4,'the same rendered instance now moves outward');
  assert.ok(mesh.instanceMatrix.array[13]<2.15,'a low sweep, not a vertically launched meteor fragment');
  assert.equal(sim.ledger.debris.length,0);
});

test('option A does not inject an aftermath source or wave while its retained slot releases',()=>{
  const rb={refRx:44,strength:4.4,seed:7,settleOnly:true,pressureRelease:true};
  const out=Array.from({length:8},()=>({}));
  assert.equal(alienReboundSourcesAt({L:460,seed:7},rb,.23,out),0);
  assert.equal(riftAftermathRingsAt({L:460},rb,.23).front,null);
  assert.equal(alienReboundFront(rb,.23).active,false);
});
