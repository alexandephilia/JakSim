import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector4, PerspectiveCamera } from 'three';
import { createOptics, MUSH_STRIDE, setMushTint } from '../src/disaster/optics.js';
import { createSimulation, DISASTERS } from '../src/disaster/simulation.js';
import { seedThermal, advanceColumn, circulate } from '../src/disaster/nuclear-cloud.js';
import { nuclearSourcesAt, nuclearVolumePlan } from '../src/disaster/nuclear-volume.js';

import { MUSHROOM_SHAPES } from '../src/disaster/nuclear-tuning.js';

const shapes = ['pyro', 'tower', 'vortex'];
test('MUSHROOM_SHAPES exposes vortex in place of anvil', () => {
  assert.deepEqual(Object.keys(MUSHROOM_SHAPES).sort(), shapes);
  assert.equal(Object.hasOwn(MUSHROOM_SHAPES, 'anvil'), false);
});
test('nuclear launches shuffle all silhouettes, avoid boundary repeats and replay on reset', () => {
  const sim = createSimulation({ SX0:-2000, SX1:2000, SZ0:-2000, SZ1:2000, getGroundY:()=>0,
    analyticalPicker:{ setSupportedHeight(){}, buildingsInBox:()=>[] } });
  sim.install('terrain', { waterAt:()=>false });
  sim.install('debris', {});
  function run(invalid) {
    const seen = [];
    for (let i = 0; i < 60; i++) {
      const size = i % 2 ? 'localized' : 'regional';
      if (invalid && i % 4 === 0) assert.equal(sim.launch(size, null, 11), false);
      assert.ok(sim.launch(size, {x:0,y:0,z:0}, i < 30 ? 11 : i));
      const e = sim.ledger.impacts.at(-1);
      assert.equal(e.cloudShape, sim.ledger.launches.at(-1).cloudShape);
      assert.equal(e.reach, DISASTERS[size].reach);
      assert.equal(e.strength, DISASTERS[size].power ?? 1);
      assert.notEqual(e.cloudShape, seen.at(-1));
      seen.push(e.cloudShape);
      if (seen.length % 3 === 0) assert.deepEqual(seen.slice(-3).sort(), shapes);
    }
    return seen;
  }
  const first = run(true);
  sim.reset();
  assert.deepEqual(run(false), first);
});

for (const size of ['localized','regional']) {
  const event = cloudShape => ({...DISASTERS[size],size,cloudShape,x:0,y:0,z:0,time:0,seed:11,strength:1});
  test(size + ' dust expands continuously before suction and core ignition', () => {
    const columns = {};
    for (const shape of shapes) {
      const e = event(shape), sprites = [];
      const c = columns[shape] = seedThermal(e, true, () => {
        const p = {life:e.lifetime};
        sprites.push(p);
        return p;
      }, () => {});
      assert.ok(sprites.length);
      const weather = x => { x.wx = 3; x.wz = 1; x.rain = 0; }, shear = () => .8;
      let prev = 0;
      for (let tick = 1; tick <= 1801; tick++) {
        const age = (tick - 1) / 60;
        advanceColumn(c, age, 1/60, tick, weather, shear);
        if (!age) assert.equal(c.skirtR, 0);
        assert.ok([c.flat,c.top,c.stemR,c.capY].every(Number.isFinite));
        if (age === 1) {
          assert.ok(c.skirtR > 0);
          assert.equal(c.intakeK, 0);
        }
        if (age <= 8) assert.ok(c.skirtR >= prev && c.skirtR - prev < 4, shape + ' at ' + age);
        prev = c.skirtR;
        if (shape !== 'pyro' || age <= 1) assert.equal(c.pyroK, 0);
        assert.ok(c.pyroK >= 0 && c.pyroK <= 1.25);
        assert.ok(c.capLift >= 0 && c.capLift <= .88);
        if (shape !== 'pyro' || age <= 1) assert.equal(c.capLift,0);
        assert.ok(c.vortexK >= 0 && c.vortexK <= 1);
        if (shape !== 'vortex' || age <= 1) assert.equal(c.vortexK, 0);
        if (c.roll === 1) assert.equal(c.top, c.capY + c.minor * (1 + c.capLift));
        if (tick % 30 === 1) for (const p of sprites) {
          p.age = age;
          circulate(p, 1/60, tick, weather, shear, false);
          assert.ok([p.x,p.y,p.z,p.radius].every(Number.isFinite));
          if (p.event.role === 0 && age === 1) {
            assert.ok(p.intensity > 0 && p.intensity < .26);
            assert.ok(Math.hypot(p.x,p.z) > c.skirtR * .65);
          }
        }
      }
      assert.equal(c.pyroK > 0, shape === 'pyro');
      assert.equal(c.vortexK > 0, shape === 'vortex');
    }
    const {tower, vortex, pyro} = columns;
    assert.ok(pyro.top > pyro.capY + 1.8 * pyro.minor);
    for (const c of [tower,vortex,pyro]) {
      assert.equal(c.groundK,1);
      assert.equal(c.skirtR, Math.min(c.e.crater*1.24,c.span*1.12));
      assert.equal(c.stemR, c.span*(c.dice.stem+.055*c.heat));
    }
    assert.ok(tower.capY > pyro.capY && pyro.capY > vortex.capY);
    assert.ok(vortex.wide > pyro.wide && pyro.wide > tower.wide);
  });
  test(size + ' volume rim travels out from the origin', () => {
    const plan = nuclearVolumePlan(event('tower')), out = Array.from({length:16}, () => ({}));
    assert.equal(nuclearSourcesAt(plan,0,out),0);
    let prev = 0;
    for (const age of [.01,.5,1,2,3]) {
      const n = nuclearSourcesAt(plan,age,out);
      const radius = Math.max(...out.slice(0,n).map(s => Math.hypot(s.x,s.z)));
      assert.ok(radius > prev);
      if (age === .01) assert.ok(radius < 1);
      prev = radius;
    }
  });
}

test('camera depth sorting keeps each mushroom paired with its own shape and intake', () => {
  const vec = () => ({ value: new Vector4() });
  const slots = n => ({ value: Array.from({length:n}, () => new Vector4()) });
  const uniforms = { uEntryLight:vec(), uEntryFlow:vec(), uImpactFront:vec(), uImpactParams:vec(),
    uMush:slots(4*MUSH_STRIDE), uMushTint:slots(4), uMushEvent:vec(), uMushForm:slots(4), uMushCount:{value:0} };
  const cam = new PerspectiveCamera();
  const ctx = { CAM:{cur:{x:1e6,z:1e6}}, GRADE:{uniforms}, state:{cam}, U:{}, getGroundY:()=>0 };
  const sim = { time:0, ledger:{impacts:[],zones:[]}, projectiles:[], wave:()=>0 };
  const optics = createOptics(ctx,sim);
  const columns = shapes.map((cloudShape,i) => {
    const e = {...DISASTERS.localized, size:'localized', cloudShape, id:i+5, seed:11, time:i, strength:1, x:i*500,y:0,z:0};
    sim.ledger.impacts.push(e);
    const c = seedThermal(e,false,()=>null,()=>{});
    optics.impact(e);
    for (let tick = 1; tick <= (16-i)*10; tick++)
      advanceColumn(c,tick/10,.1,tick,x=>{ x.wx=0; x.wz=0; x.rain=0; },()=>1);
    return c;
  });
  sim.time = 16;
  for (const x of [-5000,5000]) {
    cam.position.x = x;
    optics.render(0);
    assert.equal(uniforms.uMushCount.value,3);
    assert.equal(uniforms.uMush.value[0].x,x < 0 ? 1000 : 0);
    for (let i=0; i<3; i++) {
      const k = i*MUSH_STRIDE;
      const c = columns[uniforms.uMush.value[k].x / 500];
      assert.equal(uniforms.uMushEvent.value.getComponent(i), c.e.id);
      assert.deepEqual(uniforms.uMushTint.value[i], setMushTint(new Vector4(), c.e.cloudShape));
      assert.deepEqual(uniforms.uMushForm.value[i].toArray(),[c.groundK,c.intakeK,c.pyroK,c.capLift - c.vortexK]);
      if (c.e.cloudShape === 'vortex') assert.ok(uniforms.uMushForm.value[i].w < -.9);
      else if (c.e.cloudShape === 'pyro') assert.ok(uniforms.uMushForm.value[i].w > .5);
      else assert.equal(uniforms.uMushForm.value[i].w, 0);
      assert.equal(uniforms.uMush.value[k+1].w,c.skew*c.lobeK);
      assert.equal(uniforms.uMush.value[k+4].w,c.skirtR);
    }
  }
});

test('Pyro Core surges repeatedly in the head, then cools without changing the stem', () => {
  for (const size of ['localized', 'regional']) {
    const e = {...DISASTERS[size],size,cloudShape:'pyro',x:0,y:0,z:0,time:0,seed:11,strength:1};
    const sprites = [];
    const c = seedThermal(e,true,()=>{ const p={life:e.lifetime}; sprites.push(p); return p; },()=>{});
    const head = sprites.find(p=>p.event.role===3 && p.event.core);
    const stem = sprites.find(p=>p.event.role===1);
    const weather = x=>{ x.wx=0; x.wz=0; x.rain=0; }, shear = ()=>1;
    let prev = 0, rising = false, peaks = 0, max = 0;
    for (let tick=1; tick<=e.lifetime*30; tick++) {
      const age = tick/30;
      advanceColumn(c,age,1/30,tick,weather,shear);
      if (Math.abs(age - 4.5) < 0.02) assert.ok(c.pyroK <= 0.15, size + ' pyroK should stay muted at 4.5s lift-off, got ' + c.pyroK);
      if (age >= 10 && age < 30) {
        if (rising && c.pyroK < prev) peaks++;
        rising = c.pyroK > prev;
        max = Math.max(max,c.pyroK);
      }
      prev = c.pyroK;
      if (tick === 450) {
        for (const p of [head,stem]) {
          p.age = age;
          circulate(p,1/30,tick,weather,shear,false);
          const lit = p.heat;
          c.pyroK = 0;
          circulate(p,1/30,tick,weather,shear,false);
          c.pyroK = prev;
          if (p === head) assert.ok(lit > p.heat + .3);
          else assert.equal(lit,p.heat);
        }
      }
    }
    assert.ok(peaks >= 2 && max > .75);
    assert.equal(c.pyroK,0);
  }
});

test('Vortex fallback sprites depress and warm the caldera core without altering stem heat', () => {
  const e = { ...DISASTERS.localized, size: 'localized', cloudShape: 'vortex', x: 0, y: 0, z: 0, time: 0, seed: 11, strength: 1 };
  const sprites = [];
  const c = seedThermal(e, true, () => { const p = { life: e.lifetime }; sprites.push(p); return p; }, () => {});
  const core = sprites.find(p => p.event.role === 3 && p.event.core);
  const stem = sprites.find(p => p.event.role === 1);
  const weather = x => { x.wx = 0; x.wz = 0; x.rain = 0; }, shear = () => 1;
  for (let tick = 1; tick <= 900; tick++) advanceColumn(c, tick / 30, 1 / 30, tick, weather, shear);
  const saved = c.vortexK;
  assert.ok(saved > .95);
  core.age = stem.age = 30;
  circulate(core, 1 / 30, 900, weather, shear, false);
  const vCoreY = core.y, vCoreHeat = core.heat;
  circulate(stem, 1 / 30, 900, weather, shear, false);
  const vStemHeat = stem.heat;
  c.vortexK = 0;
  circulate(core, 1 / 30, 900, weather, shear, false);
  circulate(stem, 1 / 30, 900, weather, shear, false);
  assert.ok(vCoreY < core.y - c.minor * .5, 'caldera core sprite should sit recessed below neutral cap');
  assert.ok(vCoreHeat > core.heat, 'caldera core sprite should emit extra ember glow');
  assert.equal(vStemHeat, stem.heat);
  c.vortexK = saved;
});

test('Vortex condensation collar clears and evaporates cleanly across seeds including high layer', () => {
  const weather = x => { x.wx = 2; x.wz = .6; x.rain = 0; }, shear = h => .35 + .35 * Math.min(1, h / 800);
  for (const size of ['localized', 'regional']) {
    for (const seed of [11, 37, 99]) {
      const e = { ...DISASTERS[size], size, cloudShape: 'vortex', x: 0, y: 0, z: 0, time: 0, seed, strength: 1 };
      const c = seedThermal(e, false, () => null, () => {});
      let peak = 0;
      for (let tick = 1; tick <= Math.round(e.lifetime * .75 * 30); tick++) {
        advanceColumn(c, tick / 30, 1 / 30, tick, weather, shear);
        if (c.ringOn > peak) peak = c.ringOn;
      }
      assert.ok(peak > .5, `${size} seed ${seed} collar should appear`);
      assert.ok(c.ringOn < .02, `${size} seed ${seed} collar should evaporate, stuck at ${c.ringOn}`);
    }
  }
});
