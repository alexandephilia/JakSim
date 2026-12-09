import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { initMath } from '../src/core/math.js';
import { createAcousticGIS } from '../src/audio/acoustic-gis.js';
import { createSpatialFrustum, OFFSCREEN_HEAR } from '../src/audio/spatial-frustum.js';
import { computeAttenuation } from '../src/audio/acoustic-propagation.js';
import {
  VEH_TYPE_CODE, STATION_PA_PHRASES, THUNDER_ONSET_SEC, isHeavyVehicle, vehicleTone, hornIdentity,
  localEventK, isMarketBuilding, planThunder, axleOffsets, axleJointCrossings, rollingLevel,
} from '../src/audio/source-rules.js';
import { createEventDirector } from '../src/audio/event-director.js';
import { createSampleBank } from '../src/audio/sample-bank.js';

const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

function listenerAt(zoom) {
  const W = 1600, H = 900, vh = 900 / zoom;
  globalThis.innerWidth = W; globalThis.innerHeight = H;
  const cam = new THREE.OrthographicCamera(-vh * W / H / 2, vh * W / H / 2, vh / 2, -vh / 2, 1, 20000);
  cam.position.set(0, 6500, 8000); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true);
  const frustum = createSpatialFrustum({ CAM: { cur: { x: 0, z: 0, yaw: 0, zoom } }, viewH: (z) => 900 / z, U: { uCel: { value: 0 } }, state: { cam } });
  return { frustum, frame: frustum.captureCamFrame(0) };
}

test('a hospital or police post named after its district is not a market; a named pasar is', () => {
  const raw = JSON.parse(gunzipSync(readFileSync(new URL('../public/data/jakpus.json.gz', import.meta.url))));
  const { slab: [SX0, SZ0, SX1, SZ1], q } = raw[0];
  const m = {}; initMath(m);
  const wanted = new Set(['w492945012', 'w155115829']);
  const b = raw.filter((r) => r.k === 'b' && (wanted.has(r.id) || r.n === 'Pasar Mayestik')).map((r) => {
    const ring = Array.from({ length: r.r[0].length / 2 }, (_, i) => [r.r[0][2 * i] * q, r.r[0][2 * i + 1] * q]);
    return { ...r, _c: m.centroid(ring), _A: Math.abs(m.areaR(ring)) };
  });
  assert.equal(b.length, 3);
  const gis = createAcousticGIS({ SX0, SZ0, SW: SX1 - SX0, SD: SZ1 - SZ0, REC: { b } });
  assert.deepEqual(gis.staticEmitters.filter((e) => e.type === 'market').map((e) => e.name), ['Pasar Mayestik']);
  for (const bld of b) {
    const s = gis.sampleAt(...bld._c, null, 0, 0, 0.15, true);
    assert.equal(s.dominantCategory === 'traditional_market', bld.n === 'Pasar Mayestik', bld.n);
  }
  assert.equal(isMarketBuilding('apartments', 'Apartemen Pasar Baru Mansion'), false);
  assert.equal(isMarketBuilding('', 'ITC Roxy Mas'), true);
});

test('a source outside the picture is still heard, by distance; the picture only adds emphasis', () => {
  const street = listenerAt(18);
  const centre = { ...street.frustum.projectEntity(0, 1.2, 0, street.frame, 6, 0.95, {}) };
  const offScreen = { ...street.frustum.projectEntity(65, 1.2, 0, street.frame, 6, 0.95, {}) };
  assert.equal(offScreen.frustumVis, 0);
  assert.equal(centre.hear, 1);
  assert.equal(offScreen.hear, OFFSCREEN_HEAR);
  // Loudness across the screen edge follows distance without a step.
  let prev = Infinity;
  for (let x = 0; x <= 250; x += 5) {
    const pr = street.frustum.projectEntity(x, 1.2, 0, street.frame, 6, 0.95, {});
    const level = pr.hear * computeAttenuation(pr.dist3D, 'point_spherical', 46, 260);
    if (x > 0) assert.ok(level <= prev + 1e-9 && prev - level < 0.2, `step at ${x} m: ${prev} -> ${level}`);
    prev = level;
  }

  // A train consist 250 m to the side of a 267 m wide view keeps a level; it used to be 0.
  const corridor = listenerAt(6);
  const tr = corridor.frustum.projectEntity(250, 1.8, 0, corridor.frame, 20, 1.15, {});
  assert.ok(tr.hear * computeAttenuation(tr.dist3D, 'line_corridor', 142, 680) > 0.25);
});

test('thunder arrives at the speed of sound across the whole hearing range and rolls longer when far', () => {
  assert.ok(Math.abs(planThunder(3000).delay - 3000 / 343) < 1e-9);
  assert.ok(Math.abs(planThunder(3800).delay - 3800 / 343) < 1e-9);
  const near = planThunder(300), far = planThunder(3000), sheet = planThunder(3000, true);
  assert.ok(far.rollGain > near.rollGain && far.rollCount > near.rollCount && far.rollRate < near.rollRate);
  assert.ok(far.shelfDb > near.shelfDb && far.rollCutHz >= 240);
  assert.ok(sheet.rollCount === 1 && sheet.rollGain < far.rollGain);
});

test('a vehicle keeps its own engine and horn; classes differ; a coach is a heavy diesel', () => {
  assert.equal(VEH_TYPE_CODE.coach, 3);
  assert.ok(isHeavyVehicle('coach') && isHeavyVehicle('container') && !isHeavyVehicle('mikro'));
  assert.equal(vehicleTone('moto', 4711), vehicleTone('moto', 4711));
  assert.deepEqual(hornIdentity('car', 4711), hornIdentity('car', 4711));
  const tones = new Set(), horns = new Set();
  let mikro = 0, taxi = 0;
  for (let id = 1; id <= 400; id++) {
    const t = vehicleTone('moto', id);
    assert.ok(t >= -1 && t <= 1);
    tones.add(t.toFixed(2));
    const h = hornIdentity('moto', id);
    assert.ok(h.pitchMul > 0.91 && h.pitchMul < 1.09);
    horns.add(h.style + h.pitchMul.toFixed(2));
    mikro += vehicleTone('mikro', id); taxi += vehicleTone('taxi', id);
  }
  assert.ok(tones.size > 60 && horns.size > 30);
  assert.ok(taxi / 400 - mikro / 400 > 0.3);
  assert.equal(hornIdentity('coach', 9).family, 'heavy');
});

test('a city-wide CFD or Friday schedule is silent where none of its people are', () => {
  assert.equal(localEventK(1, 0), 0);
  assert.equal(localEventK(1, 0.5), 0.5);
  assert.equal(localEventK(0, 1), 0);
  const mixer = src('../src/audio/ambience-layers.js');
  const mkt = mixer.slice(mixer.indexOf('const mktK ='), mixer.indexOf('const mktTod ='));
  assert.ok(!mkt.includes('crowdInView'), 'passers-by must not raise the market recording');
});

test('the audio reads the traffic signal phases the simulation actually emits', () => {
  const sig = src('../src/sim/traffic.js');
  const body = sig.slice(sig.indexOf('const sigState = '), sig.indexOf('/* EXACT BUMPER GEOMETRY'));
  assert.ok(body.includes("'g'") && body.includes("'r'"));
  assert.ok(src('../src/audio/audio-engine.js').includes("prevSt === 'r' && stNow === 'g'"));
});

test('station speech starts at a sentence and stays inside the recording', () => {
  let end = 0;
  for (const [start, len] of STATION_PA_PHRASES) {
    assert.ok(start >= end && len > 2 && start + len <= 16.04);
    end = start + len;
  }
});

// Drive an 8-car train past a listener standing at track position 500 m and collect the hit times.
function passBy(speed, tick, dir = 1) {
  const offsets = axleOffsets(8, 20.5, 6.8), barLen = 12.5, listenerS = 500, out = [], hits = [];
  let h = dir > 0 ? 400 : 600;
  for (let t = tick; t < 60; t += tick) {
    const prev = h; h += dir * speed * tick;
    const tail = h - dir * (offsets[offsets.length - 1] + 1);
    const nearS = Math.min(Math.max(listenerS, Math.min(h, tail)), Math.max(h, tail));
    const n = axleJointCrossings(prev, h, dir, offsets, barLen, nearS, barLen, out);
    for (let k = 0; k < n; k++) if (out[k * 3 + 1] * barLen === listenerS) hits.push({ t: t - out[k * 3 + 2] / speed, axle: out[k * 3] });
  }
  return hits.sort((a, b) => a.t - b.t);
}

test('wheel-on-joint rhythm comes from the axles: two close hits per bogie, and it follows speed, not the tick', () => {
  const fast = passBy(16, 1 / 28);
  assert.deepEqual(fast.map((h) => h.axle), Array.from({ length: 32 }, (_, i) => i), 'each of the 32 axles strikes the joint once, front to back');
  const gaps = fast.slice(1).map((h, i) => (h.t - fast[i].t) * 16);
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  for (let i = 0; i < gaps.length; i++) {
    const want = i % 4 === 0 || i % 4 === 2 ? 2.1 : i % 4 === 1 ? 11.5 : 4.8; // wheelbase, bogie to bogie, car to car
    assert.ok(near(gaps[i], want), `gap ${i}: ${gaps[i]} m, want ${want} m`);
  }
  // Same strikes at a 10 Hz control tick, and half the speed doubles every interval.
  const coarse = passBy(16, 0.1), slow = passBy(8, 1 / 28);
  assert.equal(coarse.length, 32);
  assert.ok(coarse.every((h, i) => Math.abs(h.t - fast[i].t) < 1e-6));
  assert.ok(slow.slice(1).every((h, i) => near((h.t - slow[i].t) * 8, gaps[i])));
  // A train running the other way strikes the same joint with all 32 axles too.
  assert.equal(passBy(16, 1 / 28, -1).length, 32);
  // A jump of the head (respawn, turn-back) produces no burst of hits.
  assert.equal(axleJointCrossings(100, 900, 1, axleOffsets(8, 20.5, 6.8), 12.5, 500, 7.5, []), 0);
});

test('a slow train rolls quietly instead of sounding like a slowed-down fast one', () => {
  assert.ok(rollingLevel(0.2) < rollingLevel(1) * 0.25);
  assert.ok(rollingLevel(0.5) < rollingLevel(1) * 0.5 && rollingLevel(1.25) > rollingLevel(1));
  const voice = src('../src/audio/spatial-entities.js');
  const rate = voice.slice(voice.indexOf('const railRate = moving'), voice.indexOf('v.railDeck.setRate(railRate'));
  assert.ok(rate.includes('0.84, 1.24'), 'the recording must not be pitched far from its recorded speed');
});

test('Jakarta KRL physical-synthesis rolling beds and axle clack MP3s exist and are wired into sample-bank + spatial-entities', async () => {
  const { existsSync } = await import('node:fs');
  const { SAMPLE_METADATA } = await import('../src/audio/sample-bank.js');
  const expectedKeys = [
    'train_krl_roll_synth_a', 'train_krl_roll_synth_b',
    'rail_joint_krl_0', 'rail_joint_krl_1', 'rail_joint_krl_2',
  ];
  for (const k of expectedKeys) {
    assert.ok(SAMPLE_METADATA[k], `missing SAMPLE_METADATA.${k}`);
    assert.equal(SAMPLE_METADATA[k].authenticity, 'jakarta-krl-physics-synth');
    assert.ok(existsSync(new URL(`../public/audio/${k}.mp3`, import.meta.url)), `missing public/audio/${k}.mp3`);
  }
  const se = src('../src/audio/spatial-entities.js');
  assert.ok(se.includes('train_krl_roll_synth_a') && se.includes('rail_joint_krl_0'));
});

test('planThunder stays strictly finite on invalid distances and THUNDER_ONSET_SEC covers all thunder clips', async () => {
  const { existsSync } = await import('node:fs');
  for (const bad of [NaN, Infinity, -Infinity, -50, undefined]) {
    const p = planThunder(bad);
    for (const [k, v] of Object.entries(p)) {
      assert.ok(Number.isFinite(v), `planThunder(${bad}).${k} = ${v} must be finite`);
    }
  }
  for (let i = 0; i < 5; i++) {
    const key = `thunder_${i}`;
    const off = THUNDER_ONSET_SEC[key];
    assert.ok(typeof off === 'number' && off > 0.1 && off < 0.8, `${key} onset ${off} out of bounds`);
    assert.ok(existsSync(new URL(`../public/audio/${key}.mp3`, import.meta.url)), `missing public/audio/${key}.mp3`);
  }
});

test('event director scheduleHeroDuck triggers at thunder arrival time, not flash time', () => {
  const dir = createEventDirector();
  dir.beginTick(10.0, 0.035);
  dir.scheduleHeroDuck(13.0, 0.62, 0.7);
  // Before arrival (t = 10..12.9s), heroDuck remains 0
  for (let t = 10.2; t <= 12.8; t += 0.2) {
    dir.beginTick(t, 0.2);
    assert.equal(dir.heroDuck, 0, `expected 0 duck before arrival at t=${t.toFixed(1)}`);
  }
  // At arrival window [13.0 .. 13.7], duck activates strongly
  dir.beginTick(13.2, 0.04);
  assert.ok(dir.heroDuck >= 0.6, `expected >= 0.6 duck at arrival, got ${dir.heroDuck}`);
  // After hold ends, duck decays smoothly back toward 0
  for (let t = 13.8; t <= 16.0; t += 0.2) dir.beginTick(t, 0.2);
  assert.ok(dir.heroDuck < 0.05, `expected decayed duck after hold, got ${dir.heroDuck}`);
});

test('sampleBank keeps storm and thunder buffers resident without LRU thrashing and downmixes thunder to mono', async () => {
  const mkBuf = (ch, len, sr = 48000) => {
    const chs = Array.from({ length: ch }, (_, ci) => {
      const a = new Float32Array(len);
      a.fill(ci === 0 ? 0.6 : 0.2);
      return a;
    });
    return {
      numberOfChannels: ch,
      length: len,
      sampleRate: sr,
      duration: len / sr,
      getChannelData: (i) => chs[i],
    };
  };
  let fakeTime = 1.0;
  const mockAc = {
    get currentTime() { return fakeTime; },
    createBuffer: (ch, len, sr) => mkBuf(ch, len, sr),
    decodeAudioData: async (ab) => {
      const sec = new DataView(ab).getFloat32(0);
      return mkBuf(2, Math.floor(sec * 48000), 48000);
    },
  };
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const dur = /thunder_/.test(url) ? 8.0 : 25.0;
    const ab = new ArrayBuffer(4);
    new DataView(ab).setFloat32(0, dur);
    return { ok: true, arrayBuffer: async () => ab };
  };
  try {
    const bank = createSampleBank(mockAc, { memoryBudgetMB: 76, concurrency: 4 });
    const stormHints = { wxMode: 3, storm: 1.0, rain: 1.0, skyK: 0.4, nearJet: true };
    bank.ensureForContext(stormHints);
    for (let i = 0; i < 20; i++) {
      fakeTime += 0.16;
      bank.ensureForContext(stormHints);
      await new Promise((r) => setTimeout(r, 8));
    }
    const st = bank.getStats();
    assert.equal(st.evicted, 0, `expected 0 evictions in Badai storm context, got ${st.evicted}`);
    assert.ok(bank.getBuffer('rain_storm'), 'rain_storm must remain resident');
    for (let i = 0; i < 5; i++) {
      const tb = bank.getBuffer(`thunder_${i}`);
      assert.ok(tb, `thunder_${i} must remain resident`);
      assert.equal(tb.numberOfChannels, 1, `thunder_${i} should be downmixed to mono (1 ch)`);
      assert.ok(Math.abs(tb.getChannelData(0)[0] - 0.4) < 1e-5, 'mono downmix averages L/R');
    }
    bank.dispose();
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('sampleBank preserves high-priority rail fetch order, skips dead legacy rail keys, downmixes rail to mono, and avoids eviction under Badai+rail', async () => {
  const mkBuf = (ch, len, sr = 48000) => {
    const chs = Array.from({ length: ch }, (_, ci) => {
      const a = new Float32Array(len);
      a.fill(ci === 0 ? 0.6 : 0.2);
      return a;
    });
    return {
      numberOfChannels: ch,
      length: len,
      sampleRate: sr,
      duration: len / sr,
      getChannelData: (i) => chs[i],
    };
  };
  let fakeTime = 1.0;
  const mockAc = {
    get currentTime() { return fakeTime; },
    createBuffer: (ch, len, sr) => mkBuf(ch, len, sr),
    decodeAudioData: async (ab) => {
      const sec = new DataView(ab).getFloat32(0);
      return mkBuf(2, Math.floor(sec * 48000), 48000);
    },
  };
  const fetched = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    fetched.push(String(url));
    const dur = /thunder_|rail_joint_|train_jpl_|train_horn_/.test(url) ? 4.0 : 18.0;
    const ab = new ArrayBuffer(4);
    new DataView(ab).setFloat32(0, dur);
    return { ok: true, arrayBuffer: async () => ab };
  };
  try {
    const bank = createSampleBank(mockAc, { memoryBudgetMB: 76, concurrency: 1 });
    bank.ensureForContext({ wxMode: 0, storm: 0, rain: 0, skyK: 0.1, nearRail: true });
    for (let i = 0; i < 30; i++) {
      fakeTime += 0.12;
      await new Promise((r) => setTimeout(r, 4));
    }
    const railFetches = fetched.filter((u) => /\/(train_|rail_)/.test(u));
    assert.ok(railFetches.length >= 6, `expected rail keys fetched, got ${railFetches.length}`);
    assert.ok(railFetches[0].endsWith('/train_krl_roll_synth_a.mp3'), `first rail fetch must be train_krl_roll_synth_a.mp3, got ${railFetches[0]}`);
    assert.ok(fetched.indexOf(railFetches[0]) <= 1, `high-priority rail must preempt queued ambient beds, got index ${fetched.indexOf(railFetches[0])} in ${JSON.stringify(fetched.slice(0, 6))}`);
    for (const dead of ['train_krl_roll_b', 'train_krl_roll_c', 'rail_joint_0', 'rail_joint_1', 'rail_joint_2']) {
      assert.ok(!fetched.some((u) => u.includes(`/${dead}.mp3`)), `dead legacy rail key ${dead} must not be eagerly loaded`);
    }
    for (const monoKey of ['train_krl_roll_synth_a', 'train_mrt_roll', 'rail_joint_krl_0']) {
      const b = bank.getBuffer(monoKey);
      assert.ok(b, `${monoKey} must be loaded`);
      assert.equal(b.numberOfChannels, 1, `${monoKey} must be downmixed to 1-channel mono`);
    }
    // Combine Badai + nearRail + nearJet under 76 MB budget: zero evictions.
    const stormRail = { wxMode: 3, storm: 1.0, rain: 1.0, skyK: 0.4, nearRail: true, nearJet: true };
    bank.ensureForContext(stormRail);
    for (let i = 0; i < 45; i++) {
      fakeTime += 0.16;
      bank.ensureForContext(stormRail);
      await new Promise((r) => setTimeout(r, 4));
    }
    assert.equal(bank.getStats().evicted, 0, `expected 0 evictions under Badai+rail, got ${bank.getStats().evicted}`);
    bank.dispose();
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('train zoom gate is audible at mid-zoom (0.6x) while staying silent at full-city macro (0.25x), and railDeck wakes on demand', () => {
  assert.equal(listenerAt(0.25).frame.trainZoomGate, 0);
  assert.ok(listenerAt(0.6).frame.trainZoomGate > 0.1, `expected audible trainZoomGate at 0.6x, got ${listenerAt(0.6).frame.trainZoomGate}`);
  assert.ok(listenerAt(1.0).frame.trainZoomGate > 0.3, `expected strong trainZoomGate at 1.0x, got ${listenerAt(1.0).frame.trainZoomGate}`);
  const se = src('../src/audio/spatial-entities.js');
  assert.ok(se.includes('v.railDeck.setGain(realRailGain, now, tc)'), 'railDeck must pass realRailGain so CrossfadeLoopDeck requests keys on demand');
  assert.ok(se.includes('celSoftTrain'), 'trains must soften instead of hard-muting in Ilustrasi/Cel mode');
});
