import { createLastWave, lastWaveTime } from '../src/disaster/meteor-dust.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene } from 'three';
import { createAnalyticalPicker } from '../src/core/analytical-picker.js';
import { createResourceRegistry } from '../src/core/resource-registry.js';
import { pointInRing } from '../src/world/arch/tectonic-kernel.js';
import { PROFILES } from '../src/disaster/meteor.js';
import { createSimulation } from '../src/disaster/simulation.js';
import { createStructures } from '../src/disaster/structures.js';
import { fractureGeometry, heapRise } from '../src/disaster/fracture-geometry.js';
import { contact, solve } from '../src/disaster/fracture-support.js';

function rect(x, z, width, length) {
  return [[x, z], [x + width, z], [x + width, z + length], [x, z + length]];
}
function feature(id, rings, h = 32, tags = {}) {
  return { kind: 'b', rec: Object.freeze({ id, h, fl: 3.2, _rings: rings, ...tags }) };
}
function wave(opts = {}) {
  return { id: 1, seed: 248, x: 0, y: 0, z: 0, vx: 55, vz: 0, speed: 100, strength: 1,
    reach: 105, crater: 19, time: 0, fid: -1, ...opts };
}
function setup(FT, ground = () => 0) {
  const ctx = {
    analyticalPicker: createAnalyticalPicker({ FT }), resources: createResourceRegistry(),
    scene: new Scene(), getGroundY: ground, inRing: pointInRing,
  };
  const sim = createSimulation(ctx), debris = [], changes = [];
  sim.install('terrain', { waterAt: () => false });
  sim.install('debris', { spawn: piece => debris.push(piece) });
  const lane = createStructures(ctx, sim);
  sim.install('structures', lane);
  sim.install('observer', { damage: record => changes.push(record) });
  const step = t => { sim.time = t; lane.step(1 / 60); };
  return { ctx, sim, lane, step, debris, changes };
}

test('meteor tiers distinguish local loss, a staged cut and a lost silhouette; sheets leave once', () => {
  for (const [size, state, sheets] of [['kecil',2,1],['besar',3,2],['raksasa',4,3]]) {
    const profile = PROFILES[size], d = profile.reach * .31;
    const { lane, sim, step, changes, debris } = setup([feature('block',[rect(d,-8,20,16)],48)]);
    const e = wave({ ...profile, size, vy: -230 });
    lane.impact(e);
    const at = sim.arrival(e, d);
    step(at - .01);
    assert.equal(changes.length, 0);
    step(at + .01);
    step(at + 3);
    assert.equal(changes.at(-1).state, state);
    if (state >= 3) assert.ok(changes.length === 2 && changes[0].cutY > changes[1].cutY);
    const panels = debris.filter(p => p.sheet);
    assert.equal(panels.length, sheets);
    assert.ok(panels.every(p => p.y > 48 && p.sy < .1 && p.vy > 0));
    assert.ok(debris.length <= 192);
    sim.dispose();
  }
});

test('wave reaches actual courtyard wall before damage, not its bounding box or label point', () => {
  const courtyard = feature('ring', [rect(-26, -20, 52, 40), rect(-9, -12, 20, 20)]);
  const { sim, lane, step, changes } = setup([courtyard]);
  const body = sim.query(0, 0, 1)[0];
  assert.equal(contact(body, wave()).distance, 8);
  assert.equal(contact(body, wave({ reach: 7.9 })), null);
  const e = wave({ crater: 2 });
  lane.impact(e);
  // Arrival at the real wall (8 m), on the decelerating front.
  const at = sim.arrival(e, 8);
  step(at - 0.001);
  assert.equal(changes.length, 0);
  step(at + 0.001);
  assert.equal(changes[0].id, 'ring');
  assert.equal(changes[0].time, at + 0.001);
  assert.equal(changes[0].dz, 1);
  assert.equal(changes[0].materialSource, 'inferred');
  assert.equal(changes[0].graph.undermined, 0);
  sim.dispose();
});

test('live intervening prisms absorb load, an already fallen prism does not', () => {
  const { sim } = setup([
    feature('screen', [rect(13, -9, 6, 18)], 63),
    feature('downwind', [rect(33, -8, 16, 16)], 35, { st: 2 }),
    feature('upwind', [rect(-49, -8, 16, 16)], 35),
  ]);
  const all = sim.query(0, 0, 70), event = wave();
  const result = id => solve(sim, event, contact(all.find(b => b.id === id), event));
  const sheltered = result('downwind');
  sim.ledger.entities.set('screen', { cutY: 0 });
  const exposed = result('downwind');
  assert.ok(sheltered.shield < exposed.shield);
  assert.ok(sheltered.demand < exposed.demand);
  assert.ok(exposed.exposure > result('upwind').exposure);
  assert.equal(exposed.facing, 'glass');
  assert.equal(exposed.material, 'concrete');
  sim.dispose();
});

test('one supported height drives intermediary cut, collision and final collapse; no duplicate debris', () => {
  let ground = -3;
  const { ctx, sim, lane, step, changes, debris } = setup([feature('direct', [rect(-8, -6, 16, 12)], 57.6)], () => ground);
  const event = wave({ fid: 0, y: 57.6 });
  const probe = () => sim.sweep({ x: 1, y: 80, z: 0 }, { x: 1, y: 0.1, z: 0 }, 0);
  assert.ok(Math.abs(probe().y - 57.6) < 1e-6);
  lane.impact(event);
  step(0);
  const first = changes[0];
  assert.equal(first.state, 2);
  assert.ok(first.cutY < first.entity.y1 && first.cutY > 0);
  assert.ok(Math.abs(probe().y - first.cutY) < 1e-6);
  const mesh = ctx.scene.children[0], geo = mesh.geometry;
  const ys = () => geo.getAttribute('position').array.slice(0, geo.drawRange.count * 3).filter((_, i) => i % 3 === 1);
  assert.ok(!mesh.userData.dyn && mesh.castShadow && mesh.customDepthMaterial);
  assert.ok(mesh.userData.noCold && mesh.userData.noSplit);
  assert.ok(Math.abs(Math.min(...ys()) - first.cutY) < 1e-5);
  assert.ok(Math.max(...ys()) > first.cutY + 1);
  assert.ok(lane.stats().pendingFailures);
  step(2);
  assert.equal(changes.length, 2);
  assert.equal(changes[1].state, 4);
  assert.equal(changes[1].graph.undermined, 31);
  assert.equal(changes[1].cutY, ground);
  assert.equal(probe(), null);
  assert.equal(lane.stats().surfaces, 1);
  assert.equal(lane.stats().triangles, geo.drawRange.count / 3);
  // The collapse heap sits on the ground, far below the old 30 m cut: a
  // seventh of the frame's height for concrete, never the standing stump.
  const heap = heapRise(changes[1]);
  assert.ok(heap > 3 && heap < first.cutY - ground, `heap ${heap}`);
  assert.ok(Math.max(...ys()) < ground + heap + .5);
  const count = debris.length;
  assert.ok(count > 1);
  for (const piece of debris) {
    assert.equal(piece.entityId, 'direct');
    assert.ok(piece.sx > 0 && piece.sy > 0 && piece.sz > 0);
    assert.ok(Number.isFinite(piece.x + piece.y + piece.z + piece.vx + piece.vy + piece.vz + piece.angle));
  }
  ground = -12;
  lane.impact(wave({ seed: 7, time: 2 }));
  step(3);
  assert.equal(debris.length, count);
  // The heap follows the later excavation down; nothing stays at the old ground.
  assert.ok(Math.max(...ys()) < -12 + heap + .5 && Math.max(...ys()) < -3);
  let disposed = 0;
  geo.addEventListener('dispose', () => disposed++);
  mesh.material.addEventListener('dispose', () => disposed++);
  sim.reset();
  assert.equal(disposed, 2);
  assert.equal(ctx.scene.children.length, 0);
  assert.equal(ctx.resources.getSummary().scopeCount, 0);
  assert.equal(lane.stats().triangles, 0);
  assert.ok(Math.abs(probe().y - 57.6) < 1e-6);
  sim.dispose();
});

test('dense front bounds work and debris, batches replacements without leaking old triangles', () => {
  const hosts = [];
  for (let x = -5; x <= 5; x++) {
    for (let z = -5; z <= 5; z++) {
      hosts.push(feature(`${x}:${z}`, [rect(x * 8 - 3, z * 8 - 3, 6, 6)], 16, { m: 'steel' }));
    }
  }
  const { lane, step, changes, sim, ctx, debris } = setup(hosts);
  lane.impact(wave({ crater: 95, reach: 540, speed: 158 }));
  for (let i = 0; i < 180; i++) {
    const count = changes.length;
    step(1 + i / 60);
    assert.ok(changes.length - count <= 8);
  }
  const stats = lane.stats();
  assert.ok(stats.batches > 1 && stats.batches <= 16);
  assert.ok(stats.triangles > 1000 && stats.triangles <= 262144);
  assert.equal(stats.skipped, 0);
  assert.equal(stats.surfaces, hosts.length);
  assert.ok(debris.length <= 192);
  assert.equal(sim.ledger.entities.size, hosts.length);
  for (const record of sim.ledger.entities.values()) {
    assert.equal(record.material, 'steel');
    assert.equal(record.state, 4);
  }
  for (const { geometry: g } of ctx.scene.children) {
    const pos = g.attributes.position;
    assert.ok(pos.updateRanges.length <= 1);
    for (let i = 1; i < g.drawRange.count * 3; i += 3) assert.ok(pos.array[i] < 3);
  }
  sim.dispose();
  assert.equal(ctx.scene.children.length, 0);
});

test('fixed seed replay ignores FT order; reset cancels pending falls', () => {
  const features = [feature('a', [rect(7, 5, 10, 10)]), feature('b', [rect(7, -15, 10, 10)])];
  function replay(FT, seed) {
    const { lane, ctx, sim, step, changes, debris } = setup(FT);
    lane.impact(wave({ seed }));
    step(0.25);
    const out = {
      states: changes.map(({ id, state, cutY, graph }) => [id, state, cutY, graph]), debris,
      vertices: ctx.scene.children.map(({ geometry: g }) => g.attributes.position.array.slice(0, g.drawRange.count * 3)),
    };
    assert.ok(lane.stats().pendingFailures > 0);
    sim.reset();
    step(10);
    assert.equal(sim.ledger.entities.size, 0);
    sim.dispose();
    return out;
  }
  const a = replay(features, 3);
  assert.deepEqual(a, replay(features.slice().reverse(), 3));
  assert.notDeepEqual(a.vertices, replay(features, 7).vertices);
});

test('fracture fills only the concave host, holes stay open; bands lose paths monotonically', () => {
  const outer = [[0, 0], [24, 0], [24, 10], [16, 10], [16, 24], [0, 24], [0, 0]];
  const hole = rect(4, 8, 6, 9);
  const rot = ([x, z]) => [0.8 * x - 0.6 * z, 0.6 * x + 0.8 * z];
  const rings = [outer.map(rot), hole.map(rot)];
  const { sim } = setup([feature('elbow', rings, 139)]);
  const body = sim.query(0, 0, 90)[0];
  const before = JSON.stringify(rings);
  for (let seed = 0; seed < 32; seed++) {
    const e = wave({ x: -24, z: -12, seed });
    const record = solve(sim, e, contact(body, e));
    assert.ok(record.state >= 2 && record.state < 4);
    let previous = 31;
    for (const mask of record.graph.masks) {
      assert.equal(mask & previous, mask);
      previous = mask;
    }
    const { positions, colors } = fractureGeometry(record, () => 0);
    assert.equal(positions.length, colors.length);
    assert.ok(positions.every(Number.isFinite));
    assert.ok(new Set(colors).size > 12);
    let area = 0;
    for (let i = 0; i < positions.length; i += 9) {
      const [x, y, z, u, v, w, a, b, c] = positions.slice(i, i + 9);
      if (y !== record.cutY || v !== y || b !== y) continue;
      const cx = (x + u + a) / 3, cz = (z + w + c) / 3;
      assert.ok(pointInRing(cx, cz, rings[0]));
      assert.ok(!pointInRing(cx, cz, rings[1]));
      area += Math.abs((u - x) * (c - z) - (w - z) * (a - x)) / 2;
    }
    assert.ok(Math.abs(area - (24 * 24 - 8 * 14 - 6 * 9)) < 1e-5);
  }
  assert.equal(JSON.stringify(rings), before);
  sim.dispose();
});

test('ground contact transfers load downrange without another meteor, self-hit or infinite chain', () => {
  const { sim, step, changes } = setup([
    feature('source', [rect(0,-5,12,10)]), feature('shop', [rect(47,-3,6,6)], 9),
    feature('outside', [rect(154,-5,10,10)]),
  ]);
  const body = { id:'source', seed:13, px:12, pz:0, dx:1, dz:0, theta:Math.PI/2, L:60, w:12, drop:0, chainDepth:0 };
  const echoes = [];
  sim.install('props', { impact: e => echoes.push(e) });
  sim.landing(body);
  step(1);
  assert.equal(echoes.length,1);
  assert.equal(echoes[0].crater,0);
  assert.equal(echoes[0].chainDepth,1);
  assert.deepEqual(changes.map(c => c.id), ['shop']);
  assert.equal(sim.ledger.impacts.length,0);
  sim.landing({ ...body, chainDepth:2 });
  assert.equal(echoes.length,1);
  sim.dispose();
});

test('unsupported elevated part drops even outside the primary wave, neighbour retains its own supports', () => {
  const { sim, lane, step } = setup([
    feature('podium', [rect(-16,-8,32,16)], 12),
    feature('office', [rect(9,-5,6,10)], 42, { pid:'podium', mh:12 }),
    feature('separate', [rect(-15,-5,6,10)], 42, { mh:12 }),
  ]);
  lane.impact(wave({ fid:0, reach:6, crater:20 }));
  for (let i=0; i<150; i++) step(i/60);
  assert.equal(sim.ledger.entities.get('podium').state,4);
  assert.equal(sim.ledger.entities.get('office').state,4);
  assert.equal(sim.ledger.entities.has('separate'),false);
  sim.dispose();
});

test('tower roof strike propagates to bearings for generic, landmark and multipart shells, including overlapping fragments', () => {
  for (const tags of [{}, {lm:{kind:'own'}}, {hp:true}, {bespoke:true}]) {
    const ft = feature('tower',[rect(-20,-22,40,44)],195,{st:2,...tags});
    const {lane,sim,step} = setup([ft]);
    lane.impact(wave({fid:0,y:195,crater:49,depth:15,reach:260}));
    step(0);
    const first = sim.ledger.entities.get('tower');
    assert.equal(first.arch.kind,'curtain');
    assert.equal(first.graph.failedAt,0);
    assert.ok(first.cutY < 110 && first.cutY > 0);
    lane.impact(wave({fid:0,secondary:true,crater:3,strength:.32,time:.02}));
    step(.04);
    step(1.6);
    const final = sim.ledger.entities.get('tower');
    assert.equal(final.state,4);
    assert.equal(final.cutY,0);
    const upper = lane.bodies.find(b => b.top===195);
    assert.ok(upper.floor <= 0 && upper.sink >= upper.cut);
    const base=lane.bodies.filter(b=>b.id==='tower' && b.cut<first.cutY).sort((a,b)=>a.cut-b.cut);
    assert.ok(base.length>1);
    assert.equal(base[0].cut,0);
    for(let i=1;i<base.length;i++){
      assert.equal(base[i-1].top,base[i].cut);
      assert.equal(base[i].lower,base[i-1]);
    }
    assert.equal(base.at(-1).top,first.cutY);
    assert.ok(Math.abs(base.reduce((sum,b)=>sum+b.initialMassKg,0)-final.massKg*first.cutY/195)<1e-5);
    sim.dispose();
  }
});

test('late custom structure height is shared by flight contact and blast without mutating source height', () => {
  const ft = feature('tower',[rect(-10,-10,20,20)],18,{lm:{kind:'own'}});
  const {sim} = setup([ft]);
  assert.equal(sim.query(0,0,3)[0].y1,18);
  ft.structureTop = 128;
  assert.equal(sim.query(0,0,3)[0].y1,128);
  assert.equal(sim.sweep({x:0,y:145,z:0},{x:0,y:110,z:0},0).y,128);
  assert.equal(ft.rec.h,18);
  sim.dispose();
});

test('partial meteor failure follows the visible roll without solving or showering the roof twice', () => {
  const profile = PROFILES.besar, d = profile.reach * .31;
  const { lane, sim, step, changes, debris } = setup([feature('block',[rect(d,-8,20,16)],48)]);
  const e = wave({ ...profile, size: 'besar', vy: -230 });
  const at = lastWaveTime(createLastWave(e), d);
  lane.impact(e);
  step(sim.arrival(e, d) + .001);
  assert.equal(changes.length, 1);
  step(at - .001);
  assert.equal(changes.length, 1);
  step(at + .001);
  assert.equal(changes.length, 2);
  assert.equal(changes[1].lastWaveAt, at);
  assert.ok(changes[0].cutY > changes[1].cutY);
  assert.equal(debris.filter(p => p.sheet).length, 2);
  sim.dispose();
});

test('a sustained fire removes real support paths and commits the resulting partial collapse through the simulation', () => {
  const {sim,lane,changes,debris}=setup([feature('burning',[rect(30,-8,20,16)],32)]);
  const entity=sim.query(40,0,25)[0];
  const e=wave({crater:0});
  const hit=contact(entity,e);
  const base=solve(sim,e,hit,null);
  assert.ok(base);
  const masks=Array(base.floors).fill(31);
  sim.damage({...base,material:'timber',state:2,cutY:entity.y1,demand:0,graph:{masks,failedAt:-1,baseLoad:0,undermined:0}},e);
  const f={entityId:entity.id,x:hit.x,y:entity.y0+base.pitch*2.5,z:hit.z,intensity:1};
  sim.ledger.fires.push(f);
  for(let i=1;i<=3000 && changes.length===1;i++) {
    sim.time=i/60;
    lane.step(1/60);
  }
  const final=sim.worldDamage.building(entity.id);
  assert.equal(changes.length,2);
  assert.equal(final.state,3);
  assert.equal(final.cutY,entity.y0+2*base.pitch);
  assert.equal(final.graph.masks[2],0);
  assert.equal(final.graph.masks[1],31);
  assert.ok(debris.length>0);
  sim.reset();
  assert.equal(sim.worldDamage.building(entity.id),undefined);
  sim.dispose();
});

test('rift separates a deck toward its own well, closes with the aperture and leaves no rubble on later strikes',()=>{
  const {sim,lane,step,debris}=setup([feature('tower',[rect(55,-7,14,14)],28),feature('far',[rect(165,5,10,12)],15)]);
  const well={id:'rift:7',mode:'gravity_inward',x:0,y:6,z:0,baseY:0,Rx:12,Ry:9,Rz:12,targetRx:30,clearR:90,pullRadius:210,pullG:130,spinSign:1,strength:1,active:true};
  sim.gravityWells.push({...well,id:'rift:8',x:95},well);
  lane.impact(wave({id:'rift:7:g3',riftId:7,alien:true,implode:true,mode:'gravity_inward',reach:105,crater:0,captureR:90,domeRx:30,speed:2200}));
  step(.2);
  const r=sim.ledger.entities.get('tower');
  assert.equal(r.capturedBy,7);
  assert.equal(r.state,4);
  assert.ok(!r.sink && lane.bodies.length>0);
  assert.ok(lane.bodies.every(b=>b.implodeWell===well));
  for(let i=1;i<=32;i++)step(.2+i/60);
  const shards=debris.filter(p=>p.hull && p.capturedBy===7);
  assert.ok(shards.length>0);
  assert.ok(shards.every(p=>p.vx<0 && Number.isFinite(p.vy+p.vz)));
  assert.ok(lane.bodies.length>0);
  well.collapsing=true;
  well.collapsePinch=.8;
  step(.75);
  well.collapsePinch=1;
  step(.77);
  assert.equal(lane.bodies.length,0,'no captured floor survives the last active tick');
  well.active=false;
  sim.onRiftPinchOff({id:7,x:0,z:0,y:0,clearR:90,Rx:30});
  for(let i=0;i<55;i++)step(1+i/60);
  assert.equal(lane.bodies.length,0);
  lane.impact(wave({time:2,x:60,crater:30}));
  step(3);
  assert.equal(lane.stats().surfaces,0);
  assert.equal(sim.ledger.entities.get('tower').capturedBy,7);
  assert.equal(sim.ledger.entities.has('far'),false);
  sim.dispose();
});

test('late building owners inherit the cut exactly once without a second impact or fresh rubble',()=>{
  const {sim,lane,changes,debris}=setup([feature('late',[rect(20,-4,8,8)],35)]);
  const query=sim.query;
  sim.query=()=>[];
  sim.onRiftPinchOff({id:0,x:0,z:0,clearR:60});
  sim.query=query;
  sim.replayLateRegion({x0:80,z0:80,x1:100,z1:100});
  assert.equal(changes.length,0);
  sim.replayLateRegion();
  sim.replayLateRegion();
  assert.equal(changes.length,1);
  assert.equal(changes[0].capturedBy,0);
  assert.equal(changes[0].absorbed,true);
  assert.equal(lane.bodies.length+debris.length+sim.ledger.impacts.length,0);
  sim.dispose();
});

test('pinch-off removes the persistent heap of an earlier impact, without changing the distant block',()=>{
  const {sim,lane,step}=setup([feature('a',[rect(-7,-6,14,12)],36),feature('b',[rect(130,-6,12,12)],15)]);
  lane.impact(wave({fid:0,crater:35}));
  step(0);step(2);
  assert.ok(lane.stats().surfaces>0);
  const info={id:0,x:0,y:0,z:0,clearR:80,Rx:32};
  sim.onRiftPinchOff(info);
  assert.equal(sim.ledger.entities.get('a').capturedBy,0);
  assert.equal(sim.ledger.entities.get('a').absorbed,true);
  assert.equal(lane.stats().surfaces,0);
  assert.equal(lane.bodies.length,0);
  assert.ok(!sim.ledger.entities.has('b'));
  sim.reset();
  assert.equal(sim.ledger.entities.size,0);
  sim.dispose();
});
