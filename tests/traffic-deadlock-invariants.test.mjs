import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { initMath } from '../src/core/math.js';
import { initTraffic } from '../src/sim/traffic.js';
import { entersUTurn } from '../src/sim/traffic/routing/uturn.js';
import { filletGroundRoad } from '../src/world/roads.js';
import { groundMotorWay, junctionPins, reconcilePrivateSeam } from '../src/world/junction-pins.js';
import { UnifiedJunctionController, CTRL_SIGNALIZED } from '../src/sim/junction-control.js';
import { doesEdgeCrossJpl, evaluateJplGateTrigger, createRailCrossingSystem } from '../src/sim/rail-crossings.js';
import { createTrafficEventDirector, INC_MOGOK, INC_ACCIDENT, INC_ROADWORK } from '../src/sim/traffic-events.js';

const WORLD_DATA = JSON.parse(gunzipSync(readFileSync('public/compiled/world.json.gz')));

/**
 * Build a full-city headless Traffic simulation context over REAL public/compiled/world.json.gz
 * (all ~23k Jakarta roads, real signals, real turn restrictions, real crosswalks, zero WebGL).
 */
async function createRealWorldTrafficSim(t, opts = {}) {
  const saved = { window: globalThis.window, document: globalThis.document, innerWidth: globalThis.innerWidth, innerHeight: globalThis.innerHeight };
  t.after(() => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  });
  const canvas2D = new Proxy({}, { get: () => () => canvas2D });
  globalThis.window = {};
  globalThis.document = { createElement: () => ({ getContext: () => canvas2D }) };
  globalThis.innerWidth = 1280;
  globalThis.innerHeight = 720;
  t.mock.method(THREE.TextureLoader.prototype, 'load', () => new THREE.Texture());

  const q = WORLD_DATA[0].q;
  const decode = (p) => {
    const out = new Array(p.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = [p[2 * i] * q, p[2 * i + 1] * q];
    return out;
  };
  const DX = Object.fromEntries(
    WORLD_DATA.filter((r) => ['sigMeta', 'sig', 'turnRest', 'xw', 'xwMeta', 'stop'].includes(r.k)).map((r) => [r.k, r])
  );

  const ctx = {
    junctionPilot:!!opts.pilot,
    Qd: q,
    pts2: decode,
    DX,
    SX0: -4450,
    SX1: 1185,
    SZ0: -1985,
    SZ1: 7150,
    loaderSet() {},
    tick0() {},
    toXZ: () => [0, 0],
    RAILPL: [],
    scene: new THREE.Scene(),
    CFG: {
      mobileLite: false,
      hour: opts.hour ?? 8.0,
      traffic: opts.traffic || {
        car: 420,
        taxi: 85,
        boxvan: 55,
        truck: 45,
        container: 35,
        moto: 380,
        bus: 95,
        coach: 25,
        bajaj: 35,
        mikro: 45,
      },
    },
    state: { simT: 0 },
    PICK: [],
    patch: (m) => m,
    groundMat: (k) => k,
    renderer: { capabilities: { getMaxAnisotropy: () => 4 } },
    WORLD_ANCHORS: {
      crosswalks: [],
      tollGates: [],
      parkedVehicles: [],
      railCrossings: [],
      busStops: [],
    },
    ENV: { hour: opts.hour ?? 8.0, realtime: false, anyRain: 0, stormT: 0, rain: 0 },
    U: new Proxy({ uSunDir: { value: new THREE.Vector3(0, 1, 0) } }, { get: (o, k) => o[k] || { value: 0 } }),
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

  /* Construct native ROADS array directly from all real world.json.gz road records */
  const ROADS = [];
  const sourceRows=opts.pilot?reconcilePrivateSeam(WORLD_DATA.filter(r=>r.k==='r'),q):WORLD_DATA;
  const pins=opts.pilot?junctionPins(sourceRows,q):null;
  for (const source of sourceRows) {
    if (source.k !== 'r' || !source.p || source.p.length < 4) continue;
    const r=opts.smoothing?{...source}:source;
    const pts = decode(r.p);
    const pl = new PL(opts.smoothing && groundMotorWay(r)?filletGroundRoad(r,pts,false,pins):pts);
    if (pl.L < 1.5) continue;
    const y0 = (r.lv || 0) > 0 ? 0.5 + r.lv * 6.2 : 0.14;
    ROADS.push({ r, pl, y0, road: [r.w || 6, 1, 0], road2: [pl.L, 0] });
  }
  ctx.ROADS = ROADS;

  /* Synthesize realistic crosswalk anchors directly from all 423 real DX.xw.d polylines + near real DX.sig nodes! */
  if (DX.xw && Array.isArray(DX.xw.d)) {
    for (let i = 0; i < DX.xw.d.length; i++) {
      const arr = DX.xw.d[i];
      if (!arr || arr.length < 4) continue;
      const cx = (arr[0] + arr[arr.length - 2]) * 0.5 * q;
      const cz = (arr[1] + arr[arr.length - 1]) * 0.5 * q;
      ctx.WORLD_ANCHORS.crosswalks.push({
        mid: [cx, cz],
        x: cx,
        z: cz,
        y: 0.14,
        tx: 1,
        tz: 0,
        w: 3.4,
        len: 10,
      });
    }
  }
  /* Also place realistic signalized-intersection zebra crossings 4.5m upstream of real DX.sig approaches */
  if (DX.sig && Array.isArray(DX.sig.d)) {
    for (let i = 0; i < Math.min(80, DX.sig.d.length); i++) {
      const sp = DX.sig.d[i];
      if (!sp || sp.length < 2) continue;
      const sx = sp[0] * q, sz = sp[1] * q;
      ctx.WORLD_ANCHORS.crosswalks.push({
        mid: [sx, sz],
        x: sx,
        z: sz,
        y: 0.14,
        tx: 1,
        tz: 0,
        w: 3.4,
        len: 10,
      });
    }
  }

  /* Add realistic toll gate anchor on a real motorway edge so e-Toll tap stops are verified! */
  const sampleToll = ROADS.find((rd) => (rd.r.c === 'motorway' || rd.r.c === 'motorway_link') && rd.pl.L > 120);
  if (sampleToll) {
    const pMid = sampleToll.pl.at(sampleToll.pl.L * 0.45);
    ctx.WORLD_ANCHORS.tollGates.push({
      x: pMid[0],
      z: pMid[1],
      y: sampleToll.y0,
      name: 'GT Test Real Toll',
    });
  }

  /* Add static parked vehicles around Thamrin/HI viewport to test dirty-flagged PARK_MESH */
  const camX = opts.camX ?? -160;
  const camZ = opts.camZ ?? 1420;
  for (let pi = 0; pi < 24; pi++) {
    ctx.WORLD_ANCHORS.parkedVehicles.push({
      x: camX - 60 + (pi % 6) * 18,
      y: 0.14,
      z: camZ - 40 + Math.floor(pi / 6) * 18,
      yaw: 0.25 * pi,
      kind: pi % 3 === 0 ? 'motoParked' : 'car',
      col: 0x334455,
      isOjolStand: pi % 5 === 0,
    });
  }

  const camHalfW = opts.camHalfW ?? 320;
  const camHalfH = opts.camHalfH ?? 240;
  ctx.PITCH = 0.72;
  ctx.viewH = (z) => (opts.viewHVal ?? 360) / Math.max(0.25, z || 1);
  ctx.ortho = new THREE.OrthographicCamera(-camHalfW, camHalfW, camHalfH, -camHalfH, 0.1, 2000);
  ctx.ortho.position.set(camX, 260, camZ);
  ctx.ortho.lookAt(camX, 0, camZ);
  ctx.ortho.updateMatrixWorld();
  ctx.state.cam = ctx.ortho;
  ctx.CAM = { cur: { x: camX, z: camZ, zoom: opts.zoom ?? 2.4, yaw: 0.78 }, vel: {} };

  await initTraffic(ctx);
  ctx.updView();
  return ctx;
}

test('compare directed road movements on the real smoothed and pinned traffic graphs',async t=>{
  async function measure(pilot){
    const {EDGES}=await createRealWorldTrafficSim(t,{smoothing:true,pilot});
    const pairs=new Set(),ways=new Set();
    let deadEnds=0;
    for(const edge of EDGES){
      assert.ok(Number.isFinite(edge.pl.L) && edge.pl.L>0);
      if(!edge.out?.length)deadEnds++;
      ways.add(edge.r.id);
      for(const next of edge.out??[])if(next.r.id!==edge.r.id)pairs.add(`${edge.r.id}:${next.r.id}`);
    }
    t.diagnostic(JSON.stringify({pilot,edges:EDGES.length,ways:ways.size,pairs:pairs.size,deadEnds}));
    return {pairs,ways,edges:EDGES};
  }
  const base=await measure(false),pilot=await measure(true);
  for(const host of ['w1214636071','w1034768126']){
    assert.ok(pilot.pairs.has(`${host}:w1105574802`) && pilot.pairs.has(`w1105574802:${host}`),host);
  }
  const gate=pilot.edges.filter(e=>e.r.id==='w1516637677');
  assert.equal(gate.length,2);
  assert.ok(gate.every(e=>e._roadAccess.car==='private'));
  assert.ok(pilot.pairs.has('w1516637676:w1516637677') && pilot.pairs.has('w1516637677:w973921774'));
  assert.ok(!pilot.pairs.has('w1516637676:w973921774'));
  for(const [west,east] of [['w1041017508_w0','w1041017508'],['w1041112683','w1041112684']]){
    assert.ok(pilot.pairs.has(`${west}:${east}`) && pilot.pairs.has(`${east}:${west}`));
    assert.ok(pilot.edges.filter(e=>e.r.id===west || e.r.id===east).every(e=>e._roadAccess.car==='private'));
  }
  assert.ok(!pilot.pairs.has('w1347510295:w594820379'),'do not bypass the one-way connector');
  const removed=[...base.pairs].filter(p=>!pilot.pairs.has(p));
  const added=[...pilot.pairs].filter(p=>!base.pairs.has(p));
  const roads=Object.groupBy(WORLD_DATA.filter(r=>r.k==='r'),r=>r.id);
  const points=rows=>new Set(rows.flatMap(r=>r.p.flatMap((x,i)=>i%2?[]:[`${x},${r.p[i+1]}`])));
  const shared=[],unreached=[];
  for(const pair of removed){
    const [from,to]=pair.split(':');
    const a=roads[from],b=roads[to];
    if(a && b){
      const start=points(a);
      if([...points(b)].some(k=>start.has(k)))shared.push(pair);
    }
    const queue=pilot.edges.filter(e=>e.r.id===from).map(e=>[e,0]);
    const seen=new Map();
    for(const [e,d] of queue){
      if((seen.get(e)??Infinity)<=d || d>80)continue;
      seen.set(e,d);
      if(e.r.id===to)break;
      for(const next of e.out??[])queue.push([next,d+(next.r.id===to?0:next.pl.L)]);
    }
    if(![...seen.keys()].some(e=>e.r.id===to))unreached.push(pair);
    if(process.env.JAKSIM_JUNCTION_TRACE){
      const source=base.edges.find(e=>e.r.id===from && e.out?.some(o=>o.r.id===to));
      const dest=source.out.find(o=>o.r.id===to);
      const end=source.pl.p.at(-1),begin=dest.pl.p[0];
      const near=(e,p)=>Math.hypot(e[0]-p[0],e[1]-p[1])<16;
      const describe=e=>[e.r.id,...e.pl.p[0],...e.pl.p.at(-1),e.out.map(o=>o.r.id)];
      t.diagnostic(JSON.stringify({pair,gap:+Math.hypot(end[0]-begin[0],end[1]-begin[1]).toFixed(2),
        ...(unreached.includes(pair)?{end,begin,nearby:pilot.edges.filter(e=>
          (e.r.id===from && near(e.pl.p.at(-1),end)) || (e.r.id===to && near(e.pl.p[0],begin))).map(describe)}:{})}));
    }
  }
  t.diagnostic(JSON.stringify({removed:removed.length,added:added.length,shared:shared.length,
    unreached:unreached.length,sharedUnreached:unreached.filter(p=>shared.includes(p))}));
  assert.deepEqual([...base.ways].filter(id=>!pilot.ways.has(id)),[]);
  assert.ok(removed.length<=31 && unreached.length<=5 && shared.length<=4,'Pilot connectivity regression');
  if(process.env.JAKSIM_JUNCTION_RELEASE==='1')assert.deepEqual(removed,[],'Review every lost directional movement');
});

function repositionVehicle(ctx, v, edge, lane, s, speed = 6.0) {
  const pool = ctx.trafficHazards;
  pool.release(v);
  pool.detachBody(v);
  v.e = edge;
  v.lane = Math.max(0, Math.min(lane, edge.lanes.length - 1));
  v.s = s;
  v.v = speed;
  v.lat = 0;
  v.laneSlide = 0;
  v.prevE = null;
  v.prevE2 = null;
  v.pauseT = 0;
  v.yieldT = 0;
  v.brake = 0;
  v.acc = 0;
  v.yaw = null;
  v.servedE = -1;
  v.servedS = -1;
  v._tollTapT = 0;
  v._servedTollKey = -1;
  pool.restoreBody(v);
  v._noExit = false;
  v.nx = pool.chooseNext(v);
}

for(const pilot of [false,true])test(`Bundaran HI sustained circulation (pilot=${pilot})`,{skip:!process.env.JAKSIM_HI_SOAK},async t=>{
  const ctx=await createRealWorldTrafficSim(t,{hour:14,smoothing:true,pilot,camX:-540,camZ:1252});
  const ring=ctx.EDGES.filter(e=>e._isRoundaboutRing && Math.hypot(e.midX+496,e.midZ-1256)<85);
  const last=new Map();
  let maxHold=0,slowest,moved=0;
  for(let i=0;i<2400;i++){
    ctx.state.simT+=.1;
    ctx.stepTraffic(.1);
    if(i%5)continue;
    for(const e of ring)for(const lane of e.veh)for(const v of lane){
      const p=last.get(v.uid);
      if(!p || p.e!==e || Math.abs(p.s-v.s)>1 || i-p.last>5){
        if(p && p.e!==e && i-p.last===5)moved++;
        last.set(v.uid,{e,s:v.s,start:i,last:i});
      }else{
        p.last=i;
        if(i-p.start>maxHold){
          maxHold=i-p.start;
          slowest=[v.uid,e.r.id,v.stopEvidence?.note,v.stopEvidence?.blockerId];
        }
      }
    }
  }
  t.diagnostic(JSON.stringify({seen:last.size,moved,maxHoldSec:maxHold/10,slowest}));
  assert.ok(moved>0 && maxHold<600);
});

test('Bundaran HI keeps all three lanes through its four metre west seam',async t=>{
  const ctx=await createRealWorldTrafficSim(t,{hour:14,smoothing:true,pilot:true,camX:-540,camZ:1252});
  const approach=ctx.EDGES.find(e=>e.r.id==='w1075646691' && e.pl.L>50);
  const seam=approach.out.find(e=>e._isRoundaboutRing && e.pl.L<5);
  assert.equal(seam.lanes.length,3);
  const exit=seam.out.find(e=>e._isRoundaboutRing);
  for(const [from,to] of [[approach,seam],[seam,exit]]){
    for(let lane=0;lane<3;lane++){
      for(const turn of [0,1,2,3]){
        assert.equal(ctx.laneConnectors.getLegalTargetLane(from,lane,to,turn),lane);
      }
      const arc=ctx.laneConnectors.getConnector(from,lane,to,lane);
      assert.ok(Math.hypot(arc.p1x-arc.p0x,arc.p1z-arc.p0z)<arc.landingS+1);
    }
  }
  const [lead,follow]=ctx.VEH.filter(v=>v.type==='moto' && !v.portal && !v._bodyDetached);
  repositionVehicle(ctx,lead,seam,2,.1,0);
  repositionVehicle(ctx,follow,approach,2,approach.pl.L-3.2,5);
  Object.assign(lead,{prevE:approach,prevLane:2,nx:exit,lat:-1.1});
  Object.assign(follow,{nx:seam,nextLane:2,lat:.19});
  for(let i=0;i<100 && lead.e===seam;i++){
    ctx.state.simT+=.05;
    ctx.stepTraffic(.05);
    if(follow.e===approach && lead.e===seam){
      assert.ok(approach.pl.L-follow.s+lead.s>=2.1,'filtering riders lost longitudinal clearance');
    }
  }
  assert.ok(lead.e!==seam,'leader must clear the seam');
});

test('an interior one-way exit cannot extrapolate a box van across Grand Indonesia when all turns close',async t=>{
  const ctx=await createRealWorldTrafficSim(t,{hour:14,smoothing:true,pilot:true});
  const edge=ctx.EDGES.find(e=>e.r.id==='w567637538');
  const van=ctx.VEH.find(v=>v.type==='boxvan' && !v.portal && !v._bodyDetached);
  assert.ok(edge && !edge.atSlab && edge.out.length && van);
  const exits=edge.out.slice();
  const shared=exits.find(e=>e.r.id==='w567637535');
  assert.ok(shared?._isUTurnLink);
  assert.equal(entersUTurn(edge,shared),false);
  assert.ok(shared._inEdges.some(e=>entersUTurn(e,shared)));
  for(const e of exits)e._cut=true;
  repositionVehicle(ctx,van,edge,0,edge.pl.L+3,9.5);
  van._routeOverride={mode:'cruise'};
  van.nx=null;
  for(const visible of [false,true]){
    ctx.CAM.cur.x=visible?edge.midX:edge.midX+2100;
    ctx.CAM.cur.z=edge.midZ;
    ctx.CAM.cur.zoom=6.5;
    ctx.updView();
    for(let i=0;i<40;i++){
      ctx.state.simT+=.2;
      ctx.stepTraffic(.2);
      if(i>=10)assert.ok(van.s<=edge.pl.L,`escaped by ${van.s-edge.pl.L} m`);
    }
    assert.equal(van.e,edge);
    assert.ok(edge.veh[van.lane].includes(van));
  }
  for(const e of exits)e._cut=false;
  for(let i=0;i<80 && van.e===edge && !van.nx;i++){
    ctx.state.simT+=.1;
    ctx.stepTraffic(.1);
  }
  assert.ok(van.nx===shared || van.e===shared,'replan along Saleh Ishak after reopening');
});

test('1. Real world.json.gz graph: init order (crosswalk setbacks), perimeter portals & balanced regional boot', async (t) => {
  const ctx = await createRealWorldTrafficSim(t, { hour: 8.2 });
  const audit = globalThis.window.__tollTrafficAudit();

  assert.ok(ctx.EDGES.length > 25000, `expected full Jakarta road graph (>25k edges), got ${ctx.EDGES.length}`);
  assert.ok(audit.tollEntries >= 3, `auto-discovered motorway slab entries must include all real portals (>=3), got ${audit.tollEntries}`);
  assert.ok(audit.arteryEntries >= 15, `auto-discovered perimeter arterial portals across all slab edges must be >=15, got ${audit.arteryEntries}`);
  assert.ok(audit.tollEntries + audit.arteryEntries > 20, `combined auto-discovered perimeter portals must far exceed legacy 3, got ${audit.tollEntries + audit.arteryEntries}`);

  /* Regional boot balance: no 51.7% jakpus hoarding! */
  const tot = Math.max(1, audit.totalVeh);
  const jakpusShare = (audit.byRegion.jakpus || 0) / tot;
  assert.ok(
    jakpusShare < 0.44,
    `jakpus boot share should reflect proportional road capacity (<44%), got ${(jakpusShare * 100).toFixed(1)}% (${JSON.stringify(audit.byRegion)})`
  );
  assert.ok((audit.byRegion.jakbar || 0) > 0 && (audit.byRegion.jaksel || 0) > 0, 'jakbar and jaksel must both be populated at boot');

  /* Init-order proof: buildJunctionTopology ran AFTER crosswalk binding, so zebra stop-line setbacks actually executed! */
  let xwBoundOnSigEdge = 0;
  let xwSetbackExecuted = 0;
  for (let i = 0; i < ctx.EDGES.length; i++) {
    const e = ctx.EDGES[i];
    if (e.light && e.xws && e.xws.length > 0) {
      xwBoundOnSigEdge++;
      if (e.light.stopS < e.pl.L - 3.3) xwSetbackExecuted++;
    }
  }
  assert.ok(xwBoundOnSigEdge > 0, 'expected signalized edges with bound crosswalks');
  assert.ok(xwSetbackExecuted > 0, `expected crosswalk stop-line setbacks to execute (got ${xwSetbackExecuted}/${xwBoundOnSigEdge})`);

  /* O(1) movMap built on signalized junctions */
  const sigJs = ctx.junctionTopology.junctions.filter((j) => j.control === CTRL_SIGNALIZED && j.movements.length > 0);
  assert.ok(sigJs.length > 10, 'expected real signalized junctions on Jakarta graph');
  assert.ok(sigJs.every((j) => j.movMap instanceof Map && j.movMap.size > 0), 'every signalized junction must expose O(1) movMap');

  t.diagnostic(
    `Full Jakarta graph: ${ctx.EDGES.length} edges, tollEntries=${audit.tollEntries}, arteryEntries=${audit.arteryEntries}, ` +
    `regions=${JSON.stringify(audit.byRegion)} (jakpus=${(jakpusShare * 100).toFixed(1)}%), xwSetbacks=${xwSetbackExecuted}/${xwBoundOnSigEdge}`
  );
});

test('2. Multi-minute real-city sim: 0 empty short-edge freezes (car & TJ busway), 0 head-on deadlocks, 0 mapLane jitter, 0 overlaps', async (t) => {
  const ctx = await createRealWorldTrafficSim(t, { hour: 9.5, camX: -160, camZ: 1420, camHalfW: 520, camHalfH: 420 });
  const { EDGES, VEH, inView } = ctx;

  /* A) Pick real visible empty short split edges (2..15m car chain AND <16m TransJakarta busway chain!) */
  const shortCarUpstream = EDGES.find(
    (e) =>
      !e.bus && !e.isToll && e.pl.L >= 18 && e.pl.L <= 120 && inView(e.midX, e.midZ, 0) &&
      e.out.some((nx) => !nx.bus && nx.pl.L >= 2.2 && nx.pl.L <= 11.0 && nx.out.length > 0 && nx.out.some((nn) => nn.pl.L >= 15))
  );
  assert.ok(shortCarUpstream, 'must find a real visible car edge feeding a short 2..11m split edge');
  const shortCarNx = shortCarUpstream.out.find((nx) => !nx.bus && nx.pl.L >= 2.2 && nx.pl.L <= 11.0 && nx.out.some((nn) => nn.pl.L >= 15));

  const shortBusUpstream = EDGES.find(
    (e) =>
      e.bus && e.pl.L >= 16 &&
      e.out.some((nx) => nx.bus && nx.pl.L >= 2.2 && nx.pl.L <= 15.0 && nx.out.some((nn) => nn.bus && nn.pl.L >= 15))
  );
  assert.ok(shortBusUpstream, 'must find a real TransJakarta busway edge feeding a short <15m split busway edge');
  const shortBusNx = shortBusUpstream.out.find((nx) => nx.bus && nx.pl.L >= 2.2 && nx.pl.L <= 15.0 && nx.out.some((nn) => nn.bus && nn.pl.L >= 15));

  /* B) Pick a real narrow 2-way road pair (opposing twins, w <= 6.5m) inside viewport for head-on deadlock regression! */
  const edgeByRoadRev = new Map();
  for (let i = 0; i < EDGES.length; i++) {
    const e = EDGES[i];
    if (!e.r.o && !e.bus && !e.isToll && e.r.w <= 6.5 && e.pl.L >= 25 && e.pl.L <= 140 && inView(e.midX, e.midZ, 0)) {
      const k = `${e._roadIdx}:${e.rev ? 1 : 0}`;
      edgeByRoadRev.set(k, e);
    }
  }
  let twinFwd = null, twinRev = null;
  for (const [k, e] of edgeByRoadRev) {
    if (!e.rev) {
      const opp = edgeByRoadRev.get(`${e._roadIdx}:1`);
      if (opp && e.veh[0].length === 0 && opp.veh[0].length === 0) {
        twinFwd = e;
        twinRev = opp;
        break;
      }
    }
  }
  assert.ok(twinFwd && twinRev, 'must find a real narrow 2-way opposing twin edge pair inside viewport');

  /* Place dedicated probe vehicles (container for worst-case 17m length on short car edge, TJ bus on short busway, two opposing cars on narrow twin!) */
  const usedUids = new Set();
  const pickProbe = (type) => {
    const v = VEH.find((x) => x.type === type && !x.spbu && !x.portal && !x._bodyDetached && !x.hailReq && !usedUids.has(x.uid));
    assert.ok(v, `expected available ${type} vehicle`);
    usedUids.add(v.uid);
    return v;
  };

  /* Clear short target edges so we test EMPTY short-edge spillback chain explicitly */
  for (const edge of [shortCarUpstream, shortCarNx, shortBusUpstream, shortBusNx]) {
    for (const ln of edge.veh) {
      for (const ov of [...ln]) ctx.trafficHazards.detachBody(ov);
    }
  }
  const shortCarProbe = pickProbe('car');
  repositionVehicle(ctx, shortCarProbe, shortCarUpstream, 0, Math.max(2, shortCarUpstream.pl.L - 12), 5.0);
  assert.ok(shortCarProbe._vehIdx >= 0, 'shortCarProbe must remain attached after reposition');
  shortCarProbe.nx = shortCarNx;
  shortCarProbe.nextLane = 0;

  const shortBusProbe = pickProbe('bus');
  repositionVehicle(ctx, shortBusProbe, shortBusUpstream, 0, Math.max(2, shortBusUpstream.pl.L - 14), 5.0);
  assert.ok(shortBusProbe._vehIdx >= 0, 'shortBusProbe must remain attached after reposition');
  /* Protect active busway probe from offscreen excess-fleet trimming during post-rush hour 9.5 */
  shortBusProbe.passengers = new Set(['probe-pax']);
  shortBusProbe.nx = shortBusNx;
  shortBusProbe.nextLane = 0;

  const headOnA = pickProbe('car');
  const headOnB = pickProbe('car');
  repositionVehicle(ctx, headOnA, twinFwd, 0, 4.0, 5.5);
  repositionVehicle(ctx, headOnB, twinRev, 0, 4.0, 5.5);

  /* Track determinism of cached nextLane across ticks (0 nondeterministic lane oscillation!) */
  const laneWatch = new Map();
  let laneOscillations = 0;
  let carClearedShort = false;
  let busClearedShort = false;
  let headOnAMaxS = 4.0;
  let headOnBMaxS = 4.0;
  let headOnACleared = false;
  let headOnBCleared = false;

  /* Run 120 simulated seconds (2 full minutes @ 0.10s/step = 1,200 steps) on the REAL Jakarta graph! */
  const dt = 0.10;
  const totalSteps = 1200;
  for (let step = 0; step < totalSteps; step++) {
    ctx.state.simT += dt;
    ctx.stepTraffic(dt);

    if (shortCarProbe.e !== shortCarUpstream && shortCarProbe.e !== shortCarNx) carClearedShort = true;
    if (shortBusProbe.e !== shortBusUpstream && shortBusProbe.e !== shortBusNx) busClearedShort = true;

    if (headOnA.e === twinFwd) headOnAMaxS = Math.max(headOnAMaxS, headOnA.s);
    else headOnACleared = true;
    if (headOnB.e === twinRev) headOnBMaxS = Math.max(headOnBMaxS, headOnB.s);
    else headOnBCleared = true;

    /* Check deterministic cached v.nextLane on 200 active vehicles:
       a single intentional fallback from a blocked curb lane is allowed, but ZERO oscillation (returning to a previous lane!) */
    if (step >= 5 && step <= 120) {
      const checkN = Math.min(200, VEH.length);
      for (let i = 0; i < checkN; i++) {
        const v = VEH[i];
        if (!v || !v.e || !v.nx) continue;
        const prev = laneWatch.get(v.uid);
        if (prev && prev.e === v.e && prev.lane === v.lane && prev.nx === v.nx) {
          if (prev.nextLane !== v.nextLane) {
            if (prev.hist.includes(v.nextLane)) laneOscillations++;
            prev.hist.push(v.nextLane);
            prev.nextLane = v.nextLane;
          }
        } else {
          laneWatch.set(v.uid, { e: v.e, lane: v.lane, nx: v.nx, nextLane: v.nextLane, hist: [v.nextLane] });
        }
      }
    }
  }

  assert.ok(carClearedShort, `car probe froze before short empty split edge (${shortCarNx.pl.L.toFixed(1)}m)! stuck on edge=${shortCarProbe.e?.i}, s=${shortCarProbe.s?.toFixed(1)}`);
  assert.ok(busClearedShort, `TransJakarta bus probe froze before short empty busway edge (${shortBusNx.pl.L.toFixed(1)}m)! stuck on edge=${shortBusProbe.e?.i}, s=${shortBusProbe.s?.toFixed(1)}`);
  assert.ok(headOnACleared || headOnAMaxS > twinFwd.pl.L * 0.7, `headOnA deadlocked on narrow 2-way road (maxS=${headOnAMaxS.toFixed(1)}/${twinFwd.pl.L.toFixed(1)})`);
  assert.ok(headOnBCleared || headOnBMaxS > twinRev.pl.L * 0.7, `headOnB deadlocked on narrow 2-way road (maxS=${headOnBMaxS.toFixed(1)}/${twinRev.pl.L.toFixed(1)})`);
  assert.equal(laneOscillations, 0, `cached nextLane must never oscillate deterministically (saw ${laneOscillations} flips)`);

  const audit = globalThis.window.__tollTrafficAudit();
  assert.equal(audit.overlapCount, 0, `expected 0 physical vehicle overlaps after 120s sim, got ${audit.overlapCount}`);
  assert.ok(audit.meanV > 2.0, `expected healthy citywide mean speed > 2.0 m/s after 120s, got ${audit.meanV}`);

  t.diagnostic(
    `120s real-city sim PASS: carClearedShort=${carClearedShort} (${shortCarNx.pl.L.toFixed(1)}m), ` +
    `busClearedShort=${busClearedShort} (${shortBusNx.pl.L.toFixed(1)}m), headOnCleared=${headOnACleared && headOnBCleared}, ` +
    `overlaps=${audit.overlapCount}, meanV=${audit.meanV}m/s, slowN=${audit.slowN}/${audit.totalVeh}, mapLaneOsc=${laneOscillations}`
  );
});

test('3. Long-edge >320m midpoint culling fix & 2-OFF 5 Hz overview real-time speed parity', async (t) => {
  const ctx = await createRealWorldTrafficSim(t, { hour: 10.5 });
  const { EDGES, VEH, inView } = ctx;

  /* Find a REAL long Jakarta tollway/arterial edge > 750m whose midpoint genuinely sits beyond the legacy 160m pad! */
  let longEdge = null;
  for (const e of EDGES) {
    if (e.pl.L < 750 || e.veh[0].length !== 0) continue;
    const pS = e.pl.at(12);
    ctx.CAM.cur.x = pS[0];
    ctx.CAM.cur.z = pS[1];
    ctx.CAM.cur.zoom = 6.5;
    ctx.updView();
    if (!inView(e.midX, e.midZ, 160)) { longEdge = e; break; }
  }
  assert.ok(longEdge, 'must find a real >750m edge in world.json.gz with midpoint >160m outside viewport');
  const pStart = longEdge.pl.at(12);

  assert.equal(
    inView(longEdge.midX, longEdge.midZ, 160),
    false,
    'midpoint must be >160m outside viewport so old culling formula would have dropped this edge'
  );

  /* Place a vehicle near the visible endpoint of this long edge and step */
  const vLong = VEH.find((v) => v.type === 'car' && !v.spbu && !v._bodyDetached && !v.hailReq);
  repositionVehicle(ctx, vLong, longEdge, 0, 15.0, 12.0);
  ctx.state.simT += 0.05;
  ctx.stepTraffic(0.05);

  assert.equal(longEdge._vis, true, `real ${longEdge.pl.L.toFixed(0)}m edge MUST stay visible when endpoint intersects viewport`);

  /* Test 2-OFF 5 Hz overview cadence speed parity (NO 6.67x slow motion!) */
  const farEdge = EDGES.find(
    (e) =>
      !e.bus && e.pl.L >= 350 && !e.light && !e.jpls && !e.tollGates &&
      Math.hypot(e.midX - pStart[0], e.midZ - pStart[1]) > 1400 &&
      e.veh[0].length === 0
  );
  assert.ok(farEdge, 'must find a far offscreen uninterrupted corridor >=350m');
  const vOff = VEH.find((v) => v.type === 'car' && v !== vLong && !v.spbu && !v._bodyDetached && !v.hailReq);
  repositionVehicle(ctx, vOff, farEdge, 0, 10.0, 11.0);
  vOff.v0 = 13.0;
  /* Lock probe against midday overType fleet-trim so we measure pure 2-OFF kinematics across all 40 ticks! */
  vOff._routeOverride = { mode: 'cruise' };
  const s0 = vOff.s;

  /* Step at 5 Hz overview cadence (dt = 0.20s x 40 steps = 8.0s simulated time) */
  for (let i = 0; i < 40; i++) {
    ctx.state.simT += 0.20;
    ctx.stepTraffic(0.20);
  }
  const distAdvanced = vOff.e === farEdge ? (vOff.s - s0) : (farEdge.pl.L - s0 + vOff.s);
  const effSpeed = distAdvanced / 8.0;
  assert.ok(
    effSpeed >= 5.5,
    `2-OFF at 5 Hz overview must advance at realistic real-time speed (>=5.5 m/s, NOT 6.67x slow-motion ~1.6 m/s); got ${effSpeed.toFixed(2)} m/s`
  );

  t.diagnostic(`Long-edge ${longEdge.pl.L.toFixed(0)}m visible=true; 2-OFF 5Hz effective speed=${effSpeed.toFixed(2)} m/s over 8.0s`);
});

test('4. Signal adaptive decay, CONFLICT_CROSS deadlock break, blackout all-way yield & emergency green-wave preemption', () => {
  /* Build a clean 4-arm signalized intersection topology */
  const mkEdge = (i, x0, z0, x1, z1, vehCnt = 0) => ({
    i,
    _vehCnt: vehCnt,
    pl: { L: 80, at: (s) => [x0 + (x1 - x0) * (s / 80), z0 + (z1 - z0) * (s / 80)] },
    r: { id: `r${i}`, c: 'primary', w: 9, o: 1 },
    out: [],
  });
  const eN = mkEdge(1, 0, -80, 0, 0, 0);
  const eS = mkEdge(2, 0, 80, 0, 0, 3);
  const eE = mkEdge(3, 80, 0, 0, 0, 2);
  const eW = mkEdge(4, -80, 0, 0, 0, 0);
  const oN = mkEdge(5, 0, 0, 0, -80);
  const oS = mkEdge(6, 0, 0, 0, 80);
  const oE = mkEdge(7, 0, 0, 80, 0);
  const oW = mkEdge(8, 0, 0, -80, 0);
  eN.out.push(oS); eS.out.push(oN); eE.out.push(oW); eW.out.push(oE);

  const movs = [
    { id: 0, armIdx: 0, inEdge: eN, outEdge: oS, turnKind: 'straight', conflicts: [2, 3], yieldTo: [] },
    { id: 1, armIdx: 1, inEdge: eS, outEdge: oN, turnKind: 'straight', conflicts: [2, 3], yieldTo: [] },
    { id: 2, armIdx: 2, inEdge: eE, outEdge: oW, turnKind: 'straight', conflicts: [0, 1], yieldTo: [] },
    { id: 3, armIdx: 3, inEdge: eW, outEdge: oE, turnKind: 'straight', conflicts: [0, 1], yieldTo: [] },
  ];
  const conflictMatrix = new Uint8Array(16);
  for (const a of [0, 1]) for (const b of [2, 3]) { conflictMatrix[a * 4 + b] = 2; conflictMatrix[b * 4 + a] = 2; }
  const movMap = new Map(movs.map((m) => [m.inEdge.i * 131072 + m.outEdge.i, m]));
  const j0 = {
    id: 0,
    x: 100,
    z: 200,
    control: CTRL_SIGNALIZED,
    arms: [
      { idx: 0, edge: eN, heading: Math.PI / 2, priority: 4, stopS: 74 },
      { idx: 1, edge: eS, heading: -Math.PI / 2, priority: 4, stopS: 74 },
      { idx: 2, edge: eE, heading: Math.PI, priority: 4, stopS: 74 },
      { idx: 3, edge: eW, heading: 0, priority: 4, stopS: 74 },
    ],
    movements: movs,
    conflictMatrix,
    movMap,
    plan: {
      phases: [
        { id: 0, protectedArms: [0, 1], protectedMovements: [0, 1], permissiveMovements: [], pedSafeArms: [2, 3], baseGreen: 16, minGreen: 8, maxGreen: 30, yellowSec: 3, allRedSec: 2 },
        { id: 1, protectedArms: [2, 3], protectedMovements: [2, 3], permissiveMovements: [], pedSafeArms: [0, 1], baseGreen: 16, minGreen: 8, maxGreen: 30, yellowSec: 3, allRedSec: 2 },
      ],
      totalCycle: 42,
      offset: 0,
    },
    phaseIdx: 0,
    subState: 'G',
    phaseTimer: 0,
    phaseVersion: 0,
    greenDuration: 16,
    armQueue: new Uint16Array(4),
    armPedDemand: new Uint16Array(4),
    _armQueueF: new Float32Array(4),
    _armPedF: new Float32Array(4),
    _armQueueFresh: new Uint8Array(4),
    _armPedFresh: new Uint8Array(4),
    boxOccupants: new Map(),
    boxRadius: 12,
    blackout: false,
    preempt: null,
    deadlockTimer: 0,
    priorityArm: -1,
    priorityExpireT: 0,
  };

  const ctrl = new UnifiedJunctionController({ junctions: [j0], edgeToArm: new Map() });

  /* A) Signal adaptive memory: empty arm (_vehCnt === 0) zeroes immediately; occupied arm decays genuinely when unrefreshed! */
  ctrl.recordApproachQueue(0, 0, 9);
  ctrl.recordApproachQueue(0, 1, 8);
  ctrl.recordPedestrianDemand(0, 0, 5);
  /* Tick 1: empty arm 0 zeroes immediately; arm 1 & ped 0 consume fresh flag */
  ctrl.step(1.0, 0.5);
  assert.equal(j0.armQueue[0], 0, 'empty arm (_vehCnt === 0) must zero immediately instead of sticking forever');
  /* Tick 2 (unrefreshed): occupied arm 1 & ped demand decay genuinely instead of sticking forever! */
  ctrl.step(1.0, 0.5);
  assert.ok(j0.armQueue[1] < 8, `occupied armQueue must decay when unrefreshed (got ${j0.armQueue[1]})`);
  assert.ok(j0.armPedDemand[0] < 5, `armPedDemand must decay over time (got ${j0.armPedDemand[0]})`);

  /* B) Emergency green-wave preemption from phase 0 -> phase 1 (arm 2) preserving PKJI intergreen safety */
  assert.equal(ctrl.getMovementSignal(0, 2, 'straight'), 'r');
  assert.equal(ctrl.requestEmergencyPreemption(0, 2, 999, 10.0), true);
  let sawYellow = false, sawAllRed = false, sawGreen = false;
  for (let i = 0; i < 60; i++) {
    ctrl.step(0.25, 0.5);
    assert.equal(ctrl.verifyIntergreenSafety(), 0, 'intergreen safety MUST NEVER be violated during preemption');
    if (j0.subState === 'y') sawYellow = true;
    if (j0.subState === 'R') sawAllRed = true;
    if (j0.phaseIdx === 1 && j0.subState === 'G' && ctrl.getMovementSignal(0, 2, 'straight') === 'G') {
      sawGreen = true;
      break;
    }
  }
  assert.ok(sawYellow && sawAllRed && sawGreen, `preemption must transition cleanly through yellow+all_red->green (y=${sawYellow}, ar=${sawAllRed}, g=${sawGreen})`);
  assert.ok(ctrl.stats.emergencyPreemptions >= 1);
  ctrl.clearEmergencyPreemption(0, 999);

  /* C) CONFLICT_CROSS deadlock cycle detection & eviction */
  const resOut = { allowed: false, reason: '', blockerUid: -1 };
  /* Phase 1 is currently green for arm 2 (eE->oW), reserve box for Vehicle 202 (arm 2, mov 2) */
  ctrl.requestBoxReservationFast(resOut, 0, 2, eE.i, oW.i, 'straight', 202, 40, 4.5, 2.0, 0, 4, false, false);
  assert.equal(resOut.allowed, true, `expected box reservation for 202 to be granted, got ${resOut.reason}`);
  /* Inject conflicting cross reservation for 101 (arm 0, mov 0) and report mutual wait-for deadlock >5.5s */
  ctrl.reservations.get(0).push({ uid: 101, movId: 0, outEdgeId: oS.i, enterT: ctrl.simTime, pri: 4 });
  ctrl.reportWaitFor(101, 202, 7.0, false);
  ctrl.reportWaitFor(202, 101, 7.0, false);
  const dl = ctrl.detectAndResolveDeadlocks(
    (uid) => ({ junctionId: 0, resJunctionId: 0, inBox: uid === 101, priority: uid === 101 ? 5 : 4, downstreamClear: true, canReroute: false }),
    5.5
  );
  assert.ok(dl.priorityGrants.length >= 1, 'CONFLICT_CROSS mutual wait cycle must grant deterministic priority discharge');
  assert.ok(ctrl.stats.deadlocksResolvedByCycleBreak >= 1, 'CONFLICT_CROSS cycle break telemetry must increment');
  assert.ok(ctrl.stats.phantomReservationsCleared >= 1, 'phantom reservation (inBox=false) for 202 must be evicted');
  assert.equal(ctrl.reservations.get(0).some((r) => r.uid === 202), false, 'stalled CONFLICT_CROSS member 202 must be removed from box reservations');

  /* D) Power blackout / outage mode (all-way yield + flashing yellow/off visuals + numeric intensity > 0.25) */
  ctrl.setOutageQuery((x, z) => (Math.hypot(x - 100, z - 200) < 50 ? 0.85 : 0.0));
  ctrl.step(0.5, 0.5);
  assert.equal(ctrl.isJunctionBlackout(0), true, 'junction inside >0.25 outage zone must enter blackout');
  assert.equal(ctrl.getMovementSignal(0, 0, 'straight'), 'g', 'blackout movement signal must yield-proceed ("g")');
  assert.equal(ctrl.getMovementSignal(0, 2, 'straight'), 'g', 'all arms yield-proceed under blackout');
  const vis = ctrl.getArmVisualState(0, 0);
  assert.equal(vis.blackout, true);
  assert.ok(vis.veh === 'y' || vis.veh === 'off', `blackout visual must be flashing y/off, got ${vis.veh}`);
  assert.equal(vis.ped, 'off', 'pedestrian head must extinguish under power blackout');
  assert.equal(ctrl.verifyIntergreenSafety(), 0);

  /* Clearing outage restores normal APILL control */
  ctrl.setOutageQuery(null);
  ctrl.step(0.5, 0.5);
  assert.equal(ctrl.isJunctionBlackout(0), false, 'junction must exit blackout cleanly when power returns');
});

test('5. rail-crossings.js: heading filter, dwell/derail/blackout gate release & dirty-flagged armMesh uploads', () => {
  /* A) Heading / perpendicularity filter eliminates parallel frontage road false-stops */
  const jpl = { x: 0, z: 0, roadTx: 1, roadTz: 0, railTx: 0, railTz: 1, armAng: 0, closed: false, warn: 0, _tracks: [{ c: 0, sCross: 500 }] };
  /* Parallel frontage road running along rail (rtx=0, rtz=1) -> MUST BE REJECTED! */
  assert.equal(doesEdgeCrossJpl(0, 1, 6.0, 7.0, jpl), false, 'parallel frontage road must NOT bind to JPL boom gate');
  assert.equal(doesEdgeCrossJpl(0.25, 0.968, 6.0, 7.0, jpl), false, 'shallow-angle frontage road (railDot > 0.72) must NOT bind');
  /* Perpendicular road crossing rail (tx=1, tz=0) -> MUST BIND! */
  assert.equal(doesEdgeCrossJpl(1, 0, 6.0, 8.0, jpl), true, 'perpendicular arterial crossing rail must bind to JPL');

  /* B) Gate trigger states: approaching, station dwell release, derailed clearance, blackout fail-safe */
  const out = {};
  /* Normal approaching train 120m ahead -> closed */
  evaluateJplGateTrigger(jpl, [{ c: 0, h: 380, dir: 1, nCars: 8, v: 12, dwell: 0 }], 20.5, 8, false, out);
  assert.equal(out.trigger, true, 'approaching train 120m ahead must lower boom gate');

  /* Station-dwelling train stopped 65m ahead -> OPEN (release road traffic!) */
  evaluateJplGateTrigger(jpl, [{ c: 0, h: 435, dir: 1, nCars: 8, v: 0, dwell: 10.5 }], 20.5, 8, false, out);
  assert.equal(out.trigger, false, 'station-dwelling train >24m ahead must release boom gate');

  /* Derailed train 80m ahead -> OPEN; derailed train physically spanning crossing -> CLOSED */
  evaluateJplGateTrigger(jpl, [{ c: 0, h: 420, dir: 1, nCars: 8, v: 0, _wreck: true }], 20.5, 8, false, out);
  assert.equal(out.trigger, false, 'distant derailed train 80m away must NOT lock boom gate forever');
  evaluateJplGateTrigger(jpl, [{ c: 0, h: 520, dir: 1, nCars: 8, v: 0, _wreck: true }], 20.5, 8, false, out);
  assert.equal(out.trigger, true, 'derailed train physically spanning crossing must keep gate closed');

  /* Blackout fail-safe: distant train 110m away -> OPEN; imminent train 18m away -> CLOSED */
  evaluateJplGateTrigger(jpl, [{ c: 0, h: 390, dir: 1, nCars: 8, v: 6, dwell: 0 }], 20.5, 8, true, out);
  assert.equal(out.trigger, false, 'blackout fail-safe must release gate for distant approaches');
  evaluateJplGateTrigger(jpl, [{ c: 0, h: 482, dir: 1, nCars: 8, v: 6, dwell: 0 }], 20.5, 8, true, out);
  assert.equal(out.trigger, true, 'blackout fail-safe must still protect imminent/spanning train <=28m');

  /* C) Dirty-flagged armMesh GPU upload verification */
  const mockJpl = { name: 'JPL Test', x: 0, z: 0, y: 0.14, roadTx: 1, roadTz: 0, railTx: 0, railTz: 1, roadW: 9, railW: 8 };
  const railCtx = {
    scene: new THREE.Scene(),
    patch: (m) => m,
    rep: () => ({}),
    U: new Proxy({}, { get: () => ({ value: 0 }) }),
    SLAB_CLIP: [],
    WORLD_ANCHORS: { railCrossings: [mockJpl] },
  };
  const sys = createRailCrossingSystem(railCtx);
  const fakeCor = { pl: { L: 1000, at: (s) => [0, s - 500] } };
  const trains = [{ c: 0, cor: fakeCor, h: 50, dir: 1, nCars: 8, v: 0, dwell: 0 }];
  trains.PITCH = 20.5;
  trains.NCAR = 8;
  sys.update(0.05, trains);
  const uploadsAfterInit = sys.summary().armUploads;
  for (let i = 0; i < 20; i++) sys.update(0.05, trains);
  assert.equal(sys.summary().armUploads, uploadsAfterInit, 'idle JPL boom arms MUST NOT re-upload instanceMatrix every frame');
});

test('6. Jakarta Traffic Waves, e-Toll Tap, Retired Gimmicks, Pre-Computed Lane Connectors + tripBridge + dirty PARK_MESH', async (t) => {
  const ctx = await createRealWorldTrafficSim(t, { hour: 7.75, camX: -160, camZ: 1420 });
  const { trafficEvents, tripBridge, laneConnectors, VEH, EDGES } = ctx;

  /* A) Directional weekday berangkat (07:45) vs pulang kerja (17:45) wave multipliers */
  trafficEvents.step(0.1, { hour: 7.75, isWeekend: false, cfdActive: 0, rainIntensity: 0, stormIntensity: 0 });
  const amIn = trafficEvents.getWaveState().inboundWave;
  assert.ok(amIn > 0.6, `expected strong berangkat inboundWave at 07:45, got ${amIn}`);
  const inboundEdge = EDGES.find((e) => (e._cbdAlign || 0) > 0.7 && e.pl.L > 60);
  const outboundEdge = EDGES.find((e) => (e._cbdAlign || 0) < -0.7 && e.pl.L > 60);
  assert.ok(inboundEdge && outboundEdge, 'expected real inbound & outbound CBD-aligned edges');
  assert.ok(trafficEvents.getEdgeDemandMultiplier(inboundEdge) > trafficEvents.getEdgeDemandMultiplier(outboundEdge), 'morning berangkat must boost inbound over outbound');

  trafficEvents.step(0.1, { hour: 17.75, isWeekend: false, cfdActive: 0, rainIntensity: 0, stormIntensity: 0 });
  const pmOut = trafficEvents.getWaveState().outboundWave;
  assert.ok(pmOut > 0.6, `expected strong pulang outboundWave at 17:45, got ${pmOut}`);
  assert.ok(trafficEvents.getEdgeDemandMultiplier(outboundEdge) > trafficEvents.getEdgeDemandMultiplier(inboundEdge), 'evening pulang kerja must boost outbound over inbound');

  /* B) Real e-Toll barrier tap stops (1.8..3.5s deterministic) */
  for (let k = 0; k < 20; k++) {
    const dur = trafficEvents.getTollTapDuration(100 + k, k % 2 ? 'truck' : 'car', k % 4, 0.5, 0.2);
    assert.ok(dur >= 1.8 && dur <= 3.5, `e-Toll tap duration must be in [1.8, 3.5]s, got ${dur}`);
  }
  const tollGateEdge = EDGES.find((e) => e.tollGates && e.tollGates.length > 0 && e.pl.L > 60);
  assert.ok(tollGateEdge, 'expected real toll gate edge bound from WORLD_ANCHORS.tollGates');
  const gateS = tollGateEdge.tollGates[0];
  const tollCar = VEH.find((v) => v.type === 'car' && !v._bodyDetached);
  repositionVehicle(ctx, tollCar, tollGateEdge, 0, Math.max(2, gateS - 18), 8.0);
  const gp = tollGateEdge.pl.at(gateS);
  ctx.ortho.position.set(gp[0], 260, gp[1]);
  ctx.ortho.lookAt(gp[0], 0, gp[1]);
  ctx.ortho.updateMatrixWorld();
  ctx.CAM.cur.x = gp[0];
  ctx.CAM.cur.z = gp[1];
  ctx.updView();
  let sawTollTap = false;
  for (let i = 0; i < 80; i++) {
    ctx.state.simT += 0.1;
    ctx.stepTraffic(0.1);
    if (tollCar._tollTapT > 0) sawTollTap = true;
  }
  assert.ok(sawTollTap || trafficEvents.getAuditSnapshot().tollTapStops > 0, 'car crossing toll gate must perform physical e-Toll barrier tap stop');

  /* C) Retired gimmicks (accidents/mogok/roadwork/sirens/SPBU/ojol hail) stay permanently off */
  const multiLaneEdge = EDGES.find((e) => !e.bus && e.lanes.length >= 2 && e.pl.L >= 70 && !e.tollGates);
  assert.ok(multiLaneEdge, 'expected multi-lane edge');
  const testCar = VEH.find((v) => v.type === 'car' && v !== tollCar && !v._bodyDetached);
  assert.equal(trafficEvents.triggerBreakdown(testCar), null, 'retired mogok gimmick must remain inert');
  assert.equal(trafficEvents.triggerCollision(multiLaneEdge), null, 'retired accident gimmick must remain inert');
  assert.equal(trafficEvents.triggerRoadwork(multiLaneEdge), null, 'retired roadwork gimmick must remain inert');
  assert.equal(trafficEvents.getActiveIncidents().length, 0);
  assert.equal(trafficEvents.getActiveSirens().length, 0);
  assert.equal(tripBridge.getHailPool().length, 0, 'retired ojol street-hailing pool must remain empty');

  /* D) Pre-Computed Cities: Skylines Junction Lane Connectors & Multi-Edge OD Route Planner */
  assert.ok(laneConnectors, 'ctx.laneConnectors must be exposed');
  const link = EDGES.find(e => e.r.id === 'w1263630842' && e.veh.length === 2);
  const approach = EDGES.find(e => e.r.id === 'w1239781919' && e.out.includes(link));
  assert.ok(approach && link.pl.L < 12);
  const exit = link.out.find(e => e.r.id === 'w449551338');
  const outgoing = { ...exit, veh: [[]] };
  const bend = { ...link, veh: [[], []], out: [outgoing] };
  const truck = { type: 'container', e: approach, lane: 0 };
  const other = { type: 'container', s: 2 };
  const sizes = { container: { len: 17.65, rear: 14.6 } };
  for (const lane of [0, 1]) {
    const blocker = () => laneConnectors.articulatedBlocker(truck, bend, lane, sizes);
    assert.equal(blocker(), null);
    bend.veh[1 - lane].push(other);
    assert.equal(blocker(), other, 'a lane fallback cannot bypass a turning trailer');
    bend.veh[1 - lane].pop();
    outgoing.veh[0].push(other);
    other.prevE = bend;
    other.s = 14.59;
    assert.equal(blocker(), other, 'rear still on the short connector');
    other.s = 14.61;
    assert.equal(blocker(), null);
    outgoing.veh[0].pop();
  }
  const lcStats = laneConnectors.getStats();
  assert.ok(lcStats.prebakedConnectors > 5000, `expected > 5000 pre-baked junction lane connectors, got ${lcStats.prebakedConnectors}`);
  const odPlan = { ids: [], idx: 0, destX: 0, destZ: 0, goalEdgeId: -1 };
  const planned = laneConnectors.planOdRoute(multiLaneEdge, 335, -765, 'car', odPlan, { maxHops: 14, maxExpanded: 64 });
  assert.equal(planned, true, 'bounded OD route planner must compute valid multi-edge path on real Jakarta road graph');
  assert.ok(odPlan.ids.length >= 2, `expected multi-edge OD route (>=2 hops), got ${odPlan.ids.length}`);

  /* E) ctx.tripBridge hooks: vehicle pose, OD route override & TransJakarta bus passenger/door-interlock */
  const pose = tripBridge.getVehiclePose(testCar.uid, {});
  assert.ok(pose && Number.isFinite(pose.x) && Number.isFinite(pose.z), 'getVehiclePose must return live world pose');
  assert.equal(tripBridge.setVehicleRouteOverride(testCar.uid, { destX: 0, destZ: 0, mode: 'dropoff' }), true);
  assert.ok(testCar._routeOverride && testCar._routeOverride.mode === 'dropoff');
  tripBridge.clearVehicleRouteOverride(testCar.uid);
  assert.equal(testCar._routeOverride, null);

  /* TransJakarta bus passenger Set + door-interlock holding bus at halte */
  const tjBus = VEH.find((v) => v.type === 'bus' && !v._bodyDetached);
  assert.ok(tjBus, 'expected active TransJakarta bus');
  const paxSet = tripBridge.getBusPassengers(tjBus.uid);
  assert.ok(paxSet instanceof Set);
  paxSet.add(42);
  assert.equal(tripBridge.setBusDoorInterlock(tjBus.uid, { boardingActive: 1, holdDoors: true }), true);
  tjBus.dwell = 0.25;
  tjBus.doorOpen = true;
  tjBus._dwellHoldT = 0;
  const bp = tjBus.e.pl.at(Math.max(0, Math.min(tjBus.e.pl.L, tjBus.s)));
  ctx.ortho.position.set(bp[0], 260, bp[1]);
  ctx.ortho.lookAt(bp[0], 0, bp[1]);
  ctx.ortho.updateMatrixWorld();
  ctx.CAM.cur.x = bp[0];
  ctx.CAM.cur.z = bp[1];
  ctx.updView();
  for (let i = 0; i < 8; i++) {
    ctx.state.simT += 0.1;
    ctx.stepTraffic(0.1);
  }
  assert.ok(tjBus.dwell > 0 && tjBus.doorOpen === true, 'active boarding/holdDoors interlock MUST hold TransJakarta bus doors open');
  tripBridge.setBusDoorInterlock(tjBus.uid, { boardingActive: 0, holdDoors: false });
  for (let i = 0; i < 12; i++) {
    ctx.state.simT += 0.1;
    ctx.stepTraffic(0.1);
  }
  assert.equal(tjBus.doorOpen, false, 'releasing door interlock must allow bus to close doors and depart');

  /* F) Dirty-flagged PARK_MESH: static parked vehicles upload ONCE and do NOT re-upload on stationary frames */
  ctx.ortho.position.set(-160, 260, 1420);
  ctx.ortho.lookAt(-160, 0, 1420);
  ctx.ortho.updateMatrixWorld();
  ctx.CAM.cur.x = -160;
  ctx.CAM.cur.z = 1420;
  ctx.CAM.cur.zoom = 2.4;
  ctx.updView();
  ctx.interpolateTraffic(0.5);
  const parkUploads1 = globalThis.window.__tollTrafficAudit().parkedBufferUploads;
  assert.ok(parkUploads1 >= 1, 'initial render must build dirty PARK_MESH once');
  for (let f = 0; f < 10; f++) ctx.interpolateTraffic(0.5);
  const parkUploads2 = globalThis.window.__tollTrafficAudit().parkedBufferUploads;
  assert.equal(parkUploads2, parkUploads1, 'stationary frames MUST NOT re-upload static parked vehicles every frame');

  t.diagnostic(
    `Waves + e-Toll + LaneConnectors (${lcStats.prebakedConnectors}) + tripBridge + dirty PARK_MESH PASS: amInbound=${amIn}, pmOutbound=${pmOut}, ` +
    `parkUploads=${parkUploads1}->${parkUploads2}`
  );
});

test('7. Real signalized intersection: rawStopG > -0.8 box-clearing & behind-stopS reservation release', async (t) => {
  const ctx = await createRealWorldTrafficSim(t, { hour: 10.0 });
  const { EDGES, VEH, junctionController } = ctx;

  /* Find a real signalized edge whose current signal is RED ('r') and has a clear outgoing edge */
  let redEdge = null;
  let fallbackRedEdge = null;
  for (let i = 0; i < EDGES.length; i++) {
    const e = EDGES[i];
    if (!e.light || e.bus || e.pl.L < 22 || !e.out.length) continue;
    const st = junctionController.getMovementSignal(e.light.junctionId, e.light.armIdx, 'straight');
    if (st === 'r' && e.out.some((o) => o.pl.L >= 20 && o.veh[0].length === 0)) {
      const stopGap = e.pl.L - (e.light.stopS ?? (e.pl.L - 3.2));
      if (stopGap <= 10.0) { redEdge = e; break; }
      if (!fallbackRedEdge) fallbackRedEdge = e;
    }
  }
  redEdge = redEdge || fallbackRedEdge;
  assert.ok(redEdge, 'must find a real red-signalized edge with clear outgoing edge');
  const clearNx = redEdge.out.find((o) => o.pl.L >= 20 && o.veh[0].length === 0);
  const stopS = redEdge.light.stopS ?? (redEdge.pl.L - 3.2);
  for (const ov of [...redEdge.veh[0]]) ctx.trafficHazards.detachBody(ov);

  /* Focus camera directly on this intersection so full 2-VIS signal logic runs */
  const ep = redEdge.pl.at(stopS);
  ctx.ortho.position.set(ep[0], 260, ep[1]);
  ctx.ortho.lookAt(ep[0], 0, ep[1]);
  ctx.ortho.updateMatrixWorld();
  ctx.CAM.cur.x = ep[0];
  ctx.CAM.cur.z = ep[1];
  ctx.CAM.cur.zoom = 3.0;
  ctx.updView();

  /* Probe A: already past stop line by 1.3m (rawStopG = -1.3 < -0.8) on RED -> MUST clear the box onto clearNx! */
  const boxCar = VEH.find((v) => v.type === 'car' && !v.spbu && !v.portal && !v._bodyDetached && !v.hailReq);
  repositionVehicle(ctx, boxCar, redEdge, 0, Math.min(redEdge.pl.L - 0.5, stopS - 2.2 + 1.3), 4.5);
  boxCar.nx = clearNx;
  boxCar.nextLane = 0;

  /* Probe B: stopped cleanly behind stop line on RED -> must NOT retain a stale box reservation! */
  const behindCar = VEH.find((v) => v.type === 'car' && v !== boxCar && !v.spbu && !v.portal && !v._bodyDetached && !v.hailReq);
  repositionVehicle(ctx, behindCar, redEdge, 0, Math.max(1.0, stopS - 11.0), 0.2);
  behindCar.nx = clearNx;
  behindCar.nextLane = 0;
  /* Inject a stale phantom box reservation on behindCar to verify immediate release when stopped behind stopS */
  const jId = redEdge.light.junctionId;
  if (!junctionController.reservations.has(jId)) junctionController.reservations.set(jId, []);
  junctionController.reservations.get(jId).push({ uid: behindCar.uid, movId: 0, outEdgeId: clearNx.i, enterT: 0, pri: 2 });
  behindCar._resJId = jId;

  let clearedBox = false;
  let releasedBehind = false;
  for (let step = 0; step < 90; step++) {
    ctx.state.simT += 0.08;
    ctx.stepTraffic(0.08);
    if (boxCar.e !== redEdge) clearedBox = true;
    const list = junctionController.reservations.get(jId) || [];
    if (!list.some((r) => r.uid === behindCar.uid)) releasedBehind = true;
    if (clearedBox && releasedBehind) break;
  }

  assert.ok(clearedBox, 'car already inside box past stopS (rawStopG < -0.8) MUST clear the intersection even on RED');
  assert.ok(releasedBehind, 'car stopped behind stopS MUST release any lingering junction box reservation immediately');
  t.diagnostic(`Box-clearing & behind-stopS reservation release verified on real junction #${jId}`);
});
