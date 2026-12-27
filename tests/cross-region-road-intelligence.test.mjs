import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { initMath } from '../src/core/math.js';
import { initTraffic } from '../src/sim/traffic.js';
import { repairPetojoRoadSeams } from '../src/world/roads.js';
import { STOP_NONE, STOP_VEHICLE_AHEAD, STOP_BUS_DWELL, STOP_UNKNOWN } from '../src/sim/vehicle-ledger.js';

const WORLD_DATA = JSON.parse(gunzipSync(readFileSync('public/compiled/world.json.gz')));

async function bootFullJakartaTraffic(t, camX = -320, camZ = 920) {
  const saved = {
    window: globalThis.window,
    document: globalThis.document,
    innerWidth: globalThis.innerWidth,
    innerHeight: globalThis.innerHeight,
  };
  t.after(() => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  });
  const canvas2D = new Proxy({}, { get: () => () => canvas2D });
  globalThis.window = { location: { search: '' }, addEventListener() {} };
  globalThis.document = {
    createElement: () => ({ getContext: () => canvas2D }),
    createElementNS: () => ({ getContext: () => canvas2D }),
  };
  globalThis.innerWidth = 1280;
  globalThis.innerHeight = 720;
  t.mock.method(THREE.TextureLoader.prototype, 'load', () => new THREE.Texture());

  const META = WORLD_DATA[0];
  const [LON0, LAT0, KX, KZ] = META.o;
  const Qd = META.q;
  const toXZ = (lon, lat) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
  const pts2 = (a) => {
    const out = new Array(a.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = [a[2 * i] * Qd, a[2 * i + 1] * Qd];
    return out;
  };
  const DX = Object.fromEntries(
    WORLD_DATA.filter((r) => ['sigMeta', 'sig', 'turnRest', 'xw', 'xwMeta', 'stop'].includes(r.k)).map((r) => [r.k, r]),
  );
  const rawR = WORLD_DATA.filter((r) => r.k === 'r').map((r) => ({ ...r }));
  repairPetojoRoadSeams(rawR, Qd);

  const ortho = new THREE.OrthographicCamera(-500, 500, 320, -320, 1, 12000);
  ortho.zoom = 1.5;
  ortho.updateProjectionMatrix();
  const dummyMat = new THREE.MeshStandardMaterial();

  const ctx = {
    Qd,
    pts2,
    DX,
    ortho,
    camera: ortho,
    PITCH: Math.PI / 5,
    viewH: (z) => 820 / Math.max(0.2, z),
    CAM: { cur: { x: camX, z: camZ, zoom: 1.5, yaw: Math.PI / 4 }, goal: { x: camX, z: camZ, zoom: 1.5, yaw: Math.PI / 4 } },
    SX0: META.slab[0],
    SZ0: META.slab[1],
    SX1: META.slab[2],
    SZ1: META.slab[3],
    loaderSet() {},
    tick0() {},
    toXZ,
    RAILPL: [],
    scene: new THREE.Scene(),
    CFG: {
      mobileLite: false,
      hour: 8.5,
      traffic: { car: 1600, taxi: 280, boxvan: 160, truck: 120, container: 80, moto: 1900, bus: 180, coach: 70, bajaj: 100, mikro: 110 },
    },
    state: { simT: 0, cam: ortho },
    PICK: [],
    patch: (m) => m,
    groundMat: () => dummyMat,
    renderer: { capabilities: { getMaxAnisotropy: () => 4 } },
    WORLD_ANCHORS: { crosswalks: [], tollGates: [], parkedVehicles: [], railCrossings: [], busStops: [] },
    ENV: { hour: 8.5, realtime: false, anyRain: 0, stormT: 0, rain: 0 },
    CITY_SCHED: { dayMode: 'weekday', rush: 0.9, rushPM: 0.1, late: 0, cfd: 0, traffic: 1.0, bus: 1.0 },
    U: new Proxy(
      {
        uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        uMapXf: { value: new THREE.Vector4(META.slab[0], META.slab[1], META.slab[2] - META.slab[0], META.slab[3] - META.slab[1]) },
      },
      { get: (o, k) => o[k] || { value: 0 } },
    ),
    fillAttr: (g, name, size, val) => {
      const n = g.attributes.position.count;
      const a = new Float32Array(n * size);
      for (let i = 0; i < n; i++) a.set(val, i * size);
      g.setAttribute(name, new THREE.BufferAttribute(a, size));
    },
    Buckets: class {
      add() {}
      flush() { return []; }
    },
    ribbon: () => new THREE.BufferGeometry(),
    groundAttrs: () => {},
  };

  initMath(ctx);
  const { PL } = ctx;
  ctx.ROADS = [];
  for (const r of rawR) {
    if (!r.p || r.p.length < 4) continue;
    const pl = new PL(pts2(r.p));
    if (pl.L < 1.5) continue;
    const y0 = (r.lv || 0) > 0 ? 0.5 + r.lv * 6.2 : 0.16;
    ctx.ROADS.push({ r, pl, y0, road: [r.w || 6, 1, 0], road2: [pl.L, 0] });
  }

  await initTraffic(ctx);
  ctx.updView();
  return ctx;
}

test('1. Unified Jakarta road graph stitcher v6 lifts SCC connectivity >= 88% across Jakpus, Jakbar & Jaksel with dual-profile cross-region routing', async (t) => {
  const ctx = await bootFullJakartaTraffic(t, -320, 920);
  const scc = ctx._roadNetworkScc;
  assert.ok(scc, 'ctx._roadNetworkScc must be populated');
  assert.equal(scc.interRegionConnected, true, 'All 3 regions must share the main strongly connected component');
  assert.ok(scc.tJunctionSnaps >= 800, `Expected >= 800 T-junction/seam snaps, got ${scc.tJunctionSnaps}`);
  assert.ok(scc.orphanStartStitches >= 80, `Expected >= 80 orphan-start stitches, got ${scc.orphanStartStitches}`);
  assert.ok(scc.mainSccPct >= 88.0, `Expected mainSccPct >= 88.0%, got ${scc.mainSccPct}%`);
  for (const rg of ['jakpus', 'jakbar', 'jaksel']) {
    const r = scc.regions[rg];
    const pct = (100 * r.inMain) / Math.max(1, r.total);
    assert.ok(pct >= 82.0, `Region ${rg} main SCC coverage too low: ${pct.toFixed(1)}%`);
  }

  const ledger = ctx.vehicleLedger;
  assert.ok(ledger, 'ctx.vehicleLedger must be wired live');
  const aud = ledger.getAudit();
  assert.equal(aud.conservationDelta, 0, 'Exact 1:1 vehicle ledger conservation required');
  assert.equal(aud.hubCount, 64, '64-hub 4W cross-region routing table required');
  assert.equal(aud.noTollHubCount, 36, '36-hub non-toll 2W/bajaj/mikro routing table required');

  const findEdgeNear = (x, z, noToll) => {
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < ctx.EDGES.length; i++) {
      const e = ctx.EDGES[i];
      if (!e || e.bus || e._cut || !e._inMainScc) continue;
      if (noToll && e.isToll) continue;
      const d = Math.hypot(e.midX - x, e.midZ - z);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  };
  const traceRoute = (sx, sz, dx, dz, vehType) => {
    const isNoToll = vehType === 'moto';
    const startE = findEdgeNear(sx, sz, isNoToll);
    const hub = ledger.getRouteHubForDest(dx, dz, vehType);
    const tbl = isNoToll ? ledger.noTollHubTable : ledger.hubTable;
    const targetE = tbl.hubEdges[hub];
    let cur = startE;
    let hops = 0;
    let usedToll = false;
    let usedBus = false;
    const seen = new Set();
    while (cur >= 0 && cur !== targetE && hops < 450 && !seen.has(cur)) {
      seen.add(cur);
      const e = ctx.EDGES[cur];
      if (e.isToll) usedToll = true;
      if (e.bus) usedBus = true;
      cur = tbl.getNextEdge(cur, hub);
      hops++;
    }
    return { reached: cur === targetE, hops, usedToll, usedBus };
  };

  const corridors = [
    ['Tomang->SCBD', -3150, -420, -1450, 3950],
    ['BlokM->Thamrin', -2700, 5900, -320, 920],
    ['Thamrin->Kemanggisan', -320, 920, -3550, 500],
  ];
  for (const [label, sx, sz, dx, dz] of corridors) {
    const rCar = traceRoute(sx, sz, dx, dz, 'car');
    const rMoto = traceRoute(sx, sz, dx, dz, 'moto');
    assert.equal(rCar.reached, true, `Car failed cross-region route ${label} (${rCar.hops} hops)`);
    assert.equal(rCar.usedBus, false, `Car illegally routed onto busway on ${label}`);
    assert.equal(rMoto.reached, true, `Moto failed cross-region route ${label} (${rMoto.hops} hops)`);
    assert.equal(rMoto.usedToll, false, `Moto illegally routed onto toll road on ${label}`);
    assert.equal(rMoto.usedBus, false, `Moto illegally routed onto busway on ${label}`);
  }
});

test('2. Live multi-region simulation maintains 0 conservation drift, populates GPU macro vehicles across all 3 regions, and eliminates open-road phantom stalls & yaw snaps', async (t) => {
  const ctx = await bootFullJakartaTraffic(t, -320, 920);
  const cams = [
    { name: 'Thamrin_HI', cx: -320, cz: 920 },
    { name: 'Tomang_Grogol', cx: -3150, cz: -420 },
    { name: 'SCBD_Semanggi', cx: -1450, cz: 3950 },
    { name: 'BlokM_CSW', cx: -2700, cz: 5900 },
  ];

  for (const c of cams) {
    ctx.CAM.cur.x = ctx.CAM.goal.x = c.cx;
    ctx.CAM.cur.z = ctx.CAM.goal.z = c.cz;
    ctx.updView();
    const prevPos = new Map();
    let teleports = 0;
    let yawSnaps = 0;
    let badTurns = 0;
    for (let i = 0; i < 75; i++) {
      ctx.stepTraffic(1 / 30);
      ctx.interpolateTraffic?.(1.0);
      if (i >= 25) {
        for (const v of ctx.VEH) {
          if (!v || !v.e || !v.e._vis) continue;
          if ((v._lastSlipSin || 0) > 0.28) badTurns++;
          const prev = prevPos.get(v.uid);
          if (prev && prev.t === i - 1 && v.hasRp) {
            if (Math.hypot(v.rpx - prev.x, v.rpz - prev.z) > 2.2) teleports++;
            let dy = v.ry - prev.ry;
            while (dy > Math.PI) dy -= 2 * Math.PI;
            while (dy < -Math.PI) dy += 2 * Math.PI;
            if (Math.abs(dy) > 0.42) yawSnaps++;
          }
          if (v.hasRp) prevPos.set(v.uid, { x: v.rpx, z: v.rpz, ry: v.ry, t: i });
        }
      }
    }

    let trueFrozenPhantom = 0;
    let unknownStopCount = 0;
    let missingEvidenceCount = 0;
    let verifiedStoppedCount = 0;
    for (const v of ctx.VEH) {
      if (!v || !v.e || !v.e._vis) continue;
      const sr = v.stopReason || STOP_NONE;
      if (sr === STOP_UNKNOWN) unknownStopCount++;
      if (
        v.v < 0.08
        && (v.acc || 0) <= 0.05
        && (sr === STOP_NONE || sr === STOP_UNKNOWN)
        && !v.portal
        && !v.spbu
        && !v.hailReq
        && !v._incident
      ) {
        trueFrozenPhantom++;
      }
      if (sr !== STOP_NONE && sr !== STOP_UNKNOWN && v.v < 0.25 && (v.acc || 0) <= 0.08) {
        verifiedStoppedCount++;
        const ev = v.stopEvidence;
        const hasProof = Boolean(
          ev
          && ev.reason === sr
          && (
            ev.blockerId >= 0
            || ev.signalId >= 0
            || ev.pedId >= 0
            || ev.outEdgeId >= 0
            || ev.bayIdx >= 0
            || ev.incidentId >= 0
            || ev.junctionId >= 0
            || ev.edgeId >= 0
            || (typeof ev.note === 'string' && ev.note.length > 0)
          ),
        );
        if (!hasProof) missingEvidenceCount++;
      }
    }
    const ta = globalThis.window?.__tollTrafficAudit?.();
    assert.notEqual(STOP_UNKNOWN, STOP_NONE, 'STOP_UNKNOWN must be distinct from STOP_NONE');
    assert.notEqual(STOP_UNKNOWN, STOP_VEHICLE_AHEAD, 'STOP_UNKNOWN must be distinct from STOP_VEHICLE_AHEAD');
    assert.notEqual(STOP_BUS_DWELL, STOP_VEHICLE_AHEAD, 'STOP_BUS_DWELL must be distinct from STOP_VEHICLE_AHEAD');
    assert.equal(teleports, 0, `${c.name}: unexpected vehicle teleports (${teleports})`);
    assert.equal(yawSnaps, 0, `${c.name}: unexpected yaw snaps (${yawSnaps})`);
    assert.equal(badTurns, 0, `${c.name}: unexpected high-slip bad turns (${badTurns})`);
    assert.equal(trueFrozenPhantom, 0, `${c.name}: unexpected true frozen phantom/unknown stops (${trueFrozenPhantom})`);
    assert.equal(unknownStopCount, 0, `${c.name}: visible vehicles stamped STOP_UNKNOWN (${unknownStopCount})`);
    assert.equal(ta.unknownStops, 0, `${c.name}: __tollTrafficAudit().unknownStops=${ta.unknownStops} offenders=${JSON.stringify(ta.unknownStopOffenders || [])}`);
    assert.equal(missingEvidenceCount, 0, `${c.name}: stopped vehicles missing stopEvidence (${missingEvidenceCount}/${verifiedStoppedCount})`);
    assert.equal(typeof ta.stopReasons, 'object', `${c.name}: __tollTrafficAudit().stopReasons must be reported`);
    assert.equal(ta.vehicleLedger.conservationDelta, 0, `${c.name}: ledger conservation drift`);
    assert.ok(ta.vehicleLedger.macroVehCount >= 2500, `${c.name}: expected >= 2500 GPU macro vehicles, got ${ta.vehicleLedger.macroVehCount}`);
    assert.equal(ta.spatialPhysics.satOverlaps, 0, `${c.name}: dynamic 3D OBB SAT overlaps detected`);
  }

  /* Verify GPU macro buffer actually spans all 3 Jakarta regions (Jakpus, Jakbar, Jaksel) */
  const outA = new Float32Array(12000 * 4);
  const outB = new Float32Array(12000 * 4);
  const macN = ctx.vehicleLedger.fillMacroTrajectoryBuffer(outA, outB, 12000, ctx.state.simT || 5, -1500, 2100, 0, 8000, false);
  let jakpus = 0, jakbar = 0, jaksel = 0;
  for (let i = 0; i < macN; i++) {
    const x = outA[i * 4];
    const z = outA[i * 4 + 1];
    if (z > 2600) jaksel++;
    else if (x < -1300) jakbar++;
    else jakpus++;
  }
  assert.ok(jakpus >= 500 && jakbar >= 500 && jaksel >= 500, `GPU macro fleet must cover all 3 regions (jakpus=${jakpus}, jakbar=${jakbar}, jaksel=${jaksel})`);
});

test('3. Source contracts lock zero new patch() keys for vehMacroMesh, anti-zipper-gridlock guard, and wide-junction Hermite arcs', () => {
  const trafficSrc = readFileSync('src/sim/traffic.js', 'utf8');
  assert.ok(trafficSrc.includes('createVehicleLedger('), 'traffic.js must instantiate PersistentVehicleLedger');
  assert.ok(trafficSrc.includes("vehMacroMesh.name = 'vehMacroImpostor'"), 'traffic.js must mount single-draw GPU vehMacroMesh');
  assert.ok(!trafficSrc.includes("patch(vehMacroMat"), 'vehMacroMat must stay pure ShaderMaterial (0 new patch() keys)');
  assert.ok(trafficSrc.includes('dSAdj > 2.2 && dSAdj < 14.0 && (adjV.v || 0) >= 1.2'), 'Zipper courtesy yield must never brake free lanes for stopped queues');
  assert.ok(trafficSrc.includes('turnChord < 64.0'), '_assignTurnArc must cover wide Jakarta divided intersections up to 64 m');
  assert.ok(trafficSrc.includes('if (tkL === TURN_LEFT) return 0;'), 'LHT curb-to-curb left turn lane mapping must be locked');
});

test('off-camera car stops for an occupied stripe on its road and releases after the citizen clears it',async(t)=>{
  const ctx=await bootFullJakartaTraffic(t,-3100,0),tick=()=>{
    ctx.state.simT+=.05;ctx.stepTraffic(.05);
  };
  for(let i=0;i<32;i++)tick();
  const v=ctx.VEH.find(v=>v.type==='car'&&!v.portal&&!v._wreck&&!v._turnArc&&v.e&&!v.e._vis&&
    !v.e.light&&!v.e.isToll&&!v.e.cfdClosed&&!v.e.jpls?.length&&v.s>3&&v.e.pl.L-v.s>40&&
    Math.hypot(v.e.midX+3100,v.e.midZ)>2600&&
    !v.e.veh.some(l=>l.some(o=>o!==v&&o.s>v.s-4&&o.s<v.s+32)));
  assert.ok(v,'camera-independent physical vehicle fixture');
  const e=v.e,start=v.s, anchor={activePeds:1,w:3.2};
  e.xws=[{s:start+12,xw:anchor}];v.v=6;
  const stop=start+12-1.6-.9-2.38;
  for(let i=0;i<140;i++){tick();assert.equal(v.e,e);assert.ok(v.s<=stop+.02,'must never cross before release');}
  assert.ok(!e._vis&&v.s>start+3&&v.v<.45,'actually approached and held off-camera');
  const before=v.s;anchor.activePeds=0;
  for(let i=0;i<60;i++)tick();
  assert.ok(v.s>before+1||v.e!==e,'moves again without moving camera');
});
