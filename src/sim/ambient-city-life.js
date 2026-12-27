/**
 * Ambient Non-Human City Life: Birds (Monas/GBK/Blok M pigeons & Elang Bondol),
 * Persistent Jakarta Animal Ecology (cats & dogs), Night PKL Warm Glows,
 * CFD Sunday Cyclists, and Ojol Stand Vehicle Anchors.
 *
 * Strictly zero human pedestrian spawning, deterministic seeded PRNG, zero new patch() keys.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp } from './unified-agent-kernel.js';
import { blockedHIParking } from './parked-cars.js';
import { resetHazardSample } from './world-context.js';
import {
  createAnimalLedger,
  buildQuadrupedGeometry,
  buildChickenGeometry, ANIMAL_CHICKEN, ANIMAL_ST_SNIFF,
  createConsolidatedFaunaMaterial,
  ANIMAL_DOG,
  ANIMAL_ST_LEASH_WALK,
  DEFAULT_DESKTOP_ANIMALS,
  DEFAULT_MOBILE_ANIMALS,
} from './animal-ecology.js';

const SPORT_PAL = ['#ff5252', '#2979ff', '#00e676', '#ffab00', '#f5f5f5', '#00bcd4', '#e040fb'];

const OJOL_HUB_COORDS = [
  [106.81085, -6.18555, 12],
  [106.81135, -6.18340, 14],
  [106.81410, -6.18790, 12],
  [106.80465, -6.19335, 8],
  [106.79810, -6.18610, 8],
  [106.79660, -6.18920, 9],
  [106.80240, -6.18970, 8],
  [106.79595, -6.19030, 8],
  [106.81220, -6.18180, 8],
  [106.79805, -6.19485, 8],
  [106.80303, -6.16627, 14],
  [106.79933, -6.16626, 10],
  [106.79792, -6.16790, 8],
  [106.78998, -6.16892, 12],
  [106.78820, -6.16727, 12],
  [106.78817, -6.17146, 7],
  [106.83255, -6.18605, 8],
  [106.81595, -6.20235, 8],
  [106.82290, -6.20070, 9],
  [106.82325, -6.19450, 7],
  [106.83055, -6.17660, 8],
  [106.82375, -6.18750, 6],
  [106.81240, -6.20820, 10],
  [106.79740, -6.20730, 14],
  [106.80380, -6.21210, 10],
  [106.80350, -6.22450, 12],
  [106.80870, -6.22230, 11],
  [106.81420, -6.22020, 10],
  [106.80960, -6.22480, 14],
  [106.80680, -6.22920, 12],
  [106.79910, -6.22560, 12],
  [106.79750, -6.22720, 12],
  [106.80160, -6.22750, 11],
  [106.81120, -6.23450, 10],
  [106.79850, -6.23920, 14],
  [106.79770, -6.24150, 12],
  [106.79970, -6.24420, 16],
  [106.80170, -6.24440, 14],
];

const REGIONAL_PKL_COORDS = [
  [106.79770, -6.24150, 1], [106.79745, -6.24185, 2], [106.79815, -6.24125, 2],
  [106.79820, -6.24350, 1], [106.79860, -6.24330, 2],
  [106.80170, -6.24440, 1], [106.80210, -6.24410, 1], [106.80135, -6.24470, 2],
  [106.79955, -6.24465, 1], [106.79910, -6.24395, 1], [106.80015, -6.24490, 2],
  [106.80380, -6.21210, 1], [106.80330, -6.21245, 2],
  [106.80650, -6.21990, 2], [106.80680, -6.22920, 2],
  [106.81120, -6.23450, 2], [106.81160, -6.23520, 2],
  [106.81240, -6.20820, 1], [106.81205, -6.20865, 1],
  [106.79740, -6.20730, 1], [106.79785, -6.20770, 2],
  [106.79850, -6.23920, 2],
];

function _uploadRange(attr, count) {
  if (!attr || !(count > 0)) return;
  const n = count * attr.itemSize;
  if (typeof attr.clearUpdateRanges === 'function' && typeof attr.addUpdateRange === 'function') {
    attr.clearUpdateRanges();
    attr.addUpdateRange(0, n);
  }
  attr.needsUpdate = true;
}

export function initAmbientCityLife(ctx, deps) {
  const {
    CFD_EDGES, CFG, CITY_SCHED, DRIVE_E, OJOL, R, U, _isThamrinSudirman,
    beamGeo, colorize, fillAttr, inBld, inView, patch, pick, rep, roadNear, rr,
    scene, toXZ, vehMat, windAt,
  } = ctx;
  const { wCtx, worldStore, CITY_INTEL, citizenLedger, localCrowdNav, umbMat, PEDS, PKL_DATA } = deps;

  /* 1) CFD Sunday Cyclists */
  const bikeGeo = (() => {
    const gs = [];
    const addG = (g, col, pt = 0) => {
      if (g.attributes.uv) g.deleteAttribute('uv');
      const n = g.index ? g.toNonIndexed() : g;
      if (!n.attributes.normal) n.computeVertexNormals();
      colorize(n, () => col);
      fillAttr(n, 'aLight', 1, [0]);
      fillAttr(n, 'aPaint', 1, [pt]);
      gs.push(n);
    };
    for (const x of [-0.55, 0.55]) addG(new THREE.TorusGeometry(0.32, 0.04, 5, 10).translate(x, 0.34, 0), [0.08, 0.08, 0.09]);
    addG(new THREE.BoxGeometry(1.05, 0.06, 0.06).translate(0, 0.62, 0), [0.85, 0.85, 0.88], 1);
    addG(new THREE.BoxGeometry(0.06, 0.52, 0.06).translate(0.42, 0.66, 0), [0.22, 0.22, 0.24]);
    addG(new THREE.BoxGeometry(0.06, 0.06, 0.48).translate(0.45, 0.92, 0), [0.15, 0.15, 0.16]);
    addG(new THREE.CapsuleGeometry(0.14, 0.42, 2, 6).rotateZ(-0.35).translate(-0.08, 1.24, 0), [1, 1, 1], 1);
    addG(new THREE.SphereGeometry(0.12, 8, 6).translate(0.08, 1.62, 0), [0.95, 0.95, 0.95], 1);
    return mergeGeometries(gs);
  })();
  const CFD_BIKES = [];
  if (CFD_EDGES && CFD_EDGES.length) {
    for (let i = 0; i < 150; i++) {
      const e = CFD_EDGES[Math.floor(R() * CFD_EDGES.length)];
      CFD_BIKES.push({
        e, s: R() * e.pl.L, v: rr(4.2, 7.6),
        lat: rr(-0.38, 0.38) * Math.max(1.6, (e.r.o ? e.r.w : e.r.w * 0.45) - 0.8),
        col: new THREE.Color(pick(SPORT_PAL, SPORT_PAL.map(() => 1))),
        prevX: 0, prevY: 0, prevZ: 0, prevYaw: 0,
        currX: 0, currY: 0, currZ: 0, currYaw: 0,
        _hasPose: false, _down: false,
      });
    }
  }
  const cfdBikeMesh = new THREE.InstancedMesh(bikeGeo, vehMat, Math.max(1, CFD_BIKES.length));
  cfdBikeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cfdBikeMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, CFD_BIKES.length) * 3), 3);
  cfdBikeMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  cfdBikeMesh.geometry.setAttribute('aBrake', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, CFD_BIKES.length)), 1));
  cfdBikeMesh.frustumCulled = false;
  cfdBikeMesh.castShadow = true;
  cfdBikeMesh.receiveShadow = true;
  cfdBikeMesh.userData.dyn = true;
  cfdBikeMesh.layers.set(1);
  cfdBikeMesh.count = 0;
  scene.add(cfdBikeMesh);

  /* 2) Ojol stands (motorbikes only, zero static human figures) */
  const OJOL_STANDS = [];
  const xws = ctx.WORLD_ANCHORS?.crosswalks || [];
  const nearCrosswalk = (ox, oz) => {
    for (let i = 0; i < xws.length; i++) {
      const xw = xws[i];
      if (!xw) continue;
      const mx = xw.cx ?? ((xw.p0?.[0] + xw.p1?.[0]) * 0.5);
      const mz = xw.cz ?? ((xw.p0?.[1] + xw.p1?.[1]) * 0.5);
      if (Number.isFinite(mx) && (ox - mx) ** 2 + (oz - mz) ** 2 < 25) return true;
    }
    return false;
  };
  for (const [lon, lat, cnt] of OJOL_HUB_COORDS) {
    const [hx, hz] = toXZ(lon, lat);
    const nearE = (DRIVE_E || []).filter(e => {
      if (e.isToll || e.bus || e.r?.c === 'busway' || e.rd.yfn) return false;
      const [mx, mz] = e.pl.at(e.pl.L * 0.5);
      if (Math.hypot(mx - hx, mz - hz) >= 110) return false;
      return !(_isThamrinSudirman && _isThamrinSudirman(mx, mz, e.r?.n));
    });
    if (!nearE.length) continue;
    for (let k = 0, tries = 0; k < cnt && tries < cnt * 10; tries++) {
      const e = nearE[tries % nearE.length];
      const s = e.pl.L * (0.18 + 0.64 * ((tries * 0.37) % 1));
      const [px, pz, tx, tz] = e.pl.at(s);
      const side = (tries % 2 ? 1 : -1) * (e.r.w * 0.5 + 0.65);
      const ox = px + tz * side, oz = pz - tx * side;
      if (roadNear(ox, oz, -1, 0.25) || (inBld && inBld(ox, oz, 0.35))) continue;
      if ((_isThamrinSudirman && _isThamrinSudirman(ox, oz, e.r?.n)) || nearCrosswalk(ox, oz)) continue;
      const yaw=Math.atan2(-tz, tx) + rr(-0.22, 0.22);
      if (blockedHIParking(ctx,ox,oz,yaw,'motoOjol')) continue;
      OJOL_STANDS.push({
        x: ox, y: e.rd.y0 + 0.03, z: oz,
        yaw,
        col: new THREE.Color(pick(OJOL, [1, 1, 1])),
      });
      k++;
    }
  }
  if (ctx.WORLD_ANCHORS) {
    if (!ctx.WORLD_ANCHORS.parkedVehicles) ctx.WORLD_ANCHORS.parkedVehicles = [];
    if (!ctx.WORLD_ANCHORS.ojolZones) ctx.WORLD_ANCHORS.ojolZones = [];
    for (let i = 0; i < OJOL_STANDS.length; i++) {
      const o = OJOL_STANDS[i];
      ctx.WORLD_ANCHORS.parkedVehicles.push({
        x: o.x, y: o.y, z: o.z, yaw: o.yaw, kind: 'motoOjol',
        r: o.col.r, g: o.col.g, b: o.col.b, isOjolStand: true,
      });
      ctx.WORLD_ANCHORS.ojolZones.push({ x: o.x, y: o.y, z: o.z, yaw: o.yaw });
    }
  }

  /* 3) Warm tungsten PKL night glows */
  const pklGlowU = { uPklK: { value: 0 } };
  const pklGlowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: U.uTime, uWet: U.uWet, uPklK: pklGlowU.uPklK },
    vertexShader: `varying vec2 vUv; varying float vId; void main(){ vUv = uv; vId = float(gl_InstanceID); gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime, uWet, uPklK; varying vec2 vUv; varying float vId;
      void main(){
        float r = length((vUv - 0.5) * 2.0);
        float pool = pow(max(1.0 - r, 0.0), 1.85);
        float bulb = exp(-r * r * 14.0) * 0.75;
        float flick = 0.92 + 0.08 * sin(uTime * 3.1 + vId * 7.7);
        float a = (pool * 0.72 + bulb) * flick * uPklK * (0.85 + 0.45 * uWet);
        if (a < 0.005) discard;
        gl_FragColor = vec4(vec3(1.05, 0.62, 0.22) * a, 1.0);
      }`,
  });
  const ALL_PKL_DATA = [...(PKL_DATA || [])];
  for (const [lon, lat, kind] of REGIONAL_PKL_COORDS) {
    const [px, pz] = toXZ(lon, lat);
    ALL_PKL_DATA.push([px, 0.24, pz, kind]);
  }
  const pklGlowMesh = new THREE.InstancedMesh(beamGeo, pklGlowMat, Math.max(1, ALL_PKL_DATA.length));
  {
    const pm = new THREE.Matrix4(), pq = new THREE.Quaternion(), pp = new THREE.Vector3(), ps = new THREE.Vector3();
    ALL_PKL_DATA.forEach((sp, i) => {
      const sz = sp[3] === 1 ? 6.6 : sp[3] === 2 ? 5.4 : 4.2;
      pm.compose(pp.set(sp[0], sp[1] + 0.16, sp[2]), pq, ps.set(sz, 1, sz));
      pklGlowMesh.setMatrixAt(i, pm);
    });
    pklGlowMesh.instanceMatrix.needsUpdate = true;
  }
  pklGlowMesh.frustumCulled = false;
  pklGlowMesh.layers.set(1);
  pklGlowMesh.renderOrder = 2;
  pklGlowMesh.count = ALL_PKL_DATA.length;
  scene.add(pklGlowMesh);

  /* 4) Birds + Persistent Animal Ecology */
  const NPG = CFG.birds, NKITE = 3, NB = NPG + NKITE;
  const birdGeo = (() => {
    const P = [], PT = [];
    const tri = (a, b, c, pt) => { P.push(...a, ...b, ...c); PT.push(pt, pt, pt); };
    const N = [0, 0, 0.5], T = [0, 0, -0.42], U1 = [0, 0.085, 0.02], D1 = [0, -0.075, 0.06], Lx = [-0.075, 0, 0.02], Rx = [0.075, 0, 0.02];
    for (const [a, b] of [[U1, Rx], [Rx, D1], [D1, Lx], [Lx, U1]]) { tri(N, a, b, 3); tri(T, b, a, 0); }
    for (const sd of [-1, 1]) {
      const S0 = [sd * 0.07, 0.02, 0.13], S1 = [sd * 0.07, 0.02, -0.12], E0 = [sd * 0.45, 0.03, 0.07], E1 = [sd * 0.45, 0.03, -0.17], T0 = [sd * 0.92, 0.0, -0.06], T1 = [sd * 0.78, 0.0, -0.24];
      tri(S0, E0, S1, 1); tri(S1, E0, E1, 1); tri(E0, T0, E1, 2); tri(E1, T0, T1, 2);
    }
    tri([0, 0.01, -0.36], [-0.15, 0.0, -0.64], [0.15, 0.0, -0.64], 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(PT, 1));
    g.computeVertexNormals();
    const ab = new Float32Array(NB * 4);
    for (let i = 0; i < NB; i++) {
      const kite = i >= NPG;
      ab.set([R() * 6.28, kite ? 0.15 : 1, kite ? 4.2 : 13 + R() * 3, kite ? 1 : 0], i * 4);
    }
    g.setAttribute('aB', new THREE.InstancedBufferAttribute(ab, 4));
    return g;
  })();
  const birdMat = createConsolidatedFaunaMaterial(patch, rep);
  const birdMesh = new THREE.InstancedMesh(birdGeo, birdMat, NB);
  birdMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  birdMesh.frustumCulled = false;
  birdMesh.castShadow = birdMesh.receiveShadow = true;
  birdMesh.userData.dyn = true;
  scene.add(birdMesh);

  const flockSize=ctx._zoningStats?.gardens?.birds??0;
  const animalLedger = createAnimalLedger({ capacity: (CFG.mobileLite ? DEFAULT_MOBILE_ANIMALS : DEFAULT_DESKTOP_ANIMALS)+flockSize });
  animalLedger.seedCitywide(CITY_INTEL, citizenLedger, { obstacles: localCrowdNav.obstacles, inBld, roadNear, lots:ctx._zonedLots,getGroundY:ctx.getGroundY,inPrivateGarden:ctx.terrain?.inPrivateGarden });
  ctx.animalLedger = animalLedger;
  if (worldStore) worldStore.animals = animalLedger;
  if (typeof window !== 'undefined') window.__animalAudit = () => animalLedger.getAudit();

  const ANIMAL_VIS_CAP = CFG.mobileLite ? 220 : 640;
  const quadGeo = buildQuadrupedGeometry();
  const quadABArr = new Float32Array(ANIMAL_VIS_CAP * 4);
  const quadABAttr = new THREE.InstancedBufferAttribute(quadABArr, 4);
  quadABAttr.setUsage(THREE.DynamicDrawUsage);
  quadGeo.setAttribute('aB', quadABAttr);
  const animalMesh = new THREE.InstancedMesh(quadGeo, birdMat, ANIMAL_VIS_CAP);
  animalMesh.name = 'jakartaAnimalFauna';
  animalMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  animalMesh.frustumCulled = false;
  animalMesh.castShadow = true;
  animalMesh.receiveShadow = true;
  animalMesh.userData.dyn = true;
  animalMesh.count = 0;
  scene.add(animalMesh);
  ctx.animalMesh = animalMesh;
  const flockScope=ctx.resources?.createScope?.('yard-chickens');
  const flocks=Array.from({length:6},(_,breed)=>{
    const geo=buildChickenGeometry(breed);
    const attr=new THREE.InstancedBufferAttribute(new Float32Array(ANIMAL_VIS_CAP*4),4);
    attr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aB',attr);
    const mesh=new THREE.InstancedMesh(geo,birdMat,ANIMAL_VIS_CAP);
    mesh.name='yard-'+geo.name;
    mesh.userData.dyn=true;
    mesh.frustumCulled=false;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count=0;
    flockScope?.trackGeometry?.(geo);
    scene.add(mesh);
    return {mesh,attr};
  });
  if(typeof window!=='undefined') window.__yardAudit=()=>Array.from(animalLedger.yards,([i,y])=>({
    id:i,owner:y.bed.owner,x:animalLedger.posX[i],z:animalLedger.posZ[i],yaw:y.bed.yaw,
    state:animalLedger.state[i],alive:animalLedger.alive[i],breed:flocks[y.breed].mesh.geometry.name,visibleCount:flocks[y.breed].mesh.count
  }));

  const LEASH_MAX = CFG.mobileLite ? 32 : 96;
  const leashGeo = new THREE.CylinderGeometry(0.012, 0.012, 1.0, 4, 1);
  leashGeo.rotateZ(Math.PI * 0.5);
  const leashMesh = new THREE.InstancedMesh(leashGeo, umbMat, LEASH_MAX);
  leashMesh.name = 'jakartaDogLeashes';
  leashMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  leashMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(LEASH_MAX * 3), 3);
  leashMesh.frustumCulled = false;
  leashMesh.castShadow = false;
  leashMesh.userData.dyn = true;
  leashMesh.count = 0;
  scene.add(leashMesh);

  const GBK_C = toXZ(106.80250, -6.21860);
  const BC = new THREE.Vector3(ctx.state.MONAS ? ctx.state.MONAS.c[0] : -42, 100, ctx.state.MONAS ? ctx.state.MONAS.c[1] : -910);
  const GBK_BIRD_C = new THREE.Vector3(GBK_C[0], 95, GBK_C[1]);
  const BLOKM_BIRD_C = (() => { const p = toXZ(106.7985, -6.2430); return new THREE.Vector3(p[0], 90, p[1]); })();
  const BIRD_HUBS = [BC, GBK_BIRD_C, BLOKM_BIRD_C];
  const BIRDS = [];
  for (let i = 0; i < NB; i++) {
    const kite = i >= NPG;
    const hub = kite ? BIRD_HUBS[i % BIRD_HUBS.length] : (i < NPG * 0.56 ? BC : i < NPG * 0.82 ? GBK_BIRD_C : BLOKM_BIRD_C);
    BIRDS.push(kite
      ? { kite, hub, a: R() * 6.28, rad: rr(55, 95), w: rr(0.16, 0.22) * (R() < 0.5 ? -1 : 1), y: rr(85, 130), cx: hub.x + rr(-80, 80), cz: hub.z + rr(-80, 80), p: new THREE.Vector3(), v: new THREE.Vector3(1, 0, 0), roll: 0 }
      : { hub, p: new THREE.Vector3(hub.x + rr(-120, 120), rr(55, 140), hub.z + rr(-120, 120)), v: new THREE.Vector3(rr(-1, 1), rr(-0.2, 0.2), rr(-1, 1)).setLength(rr(8, 12)), roll: 0 });
  }

  /* Zero-GC scratch objects */
  const _bikeAt = [0, 0, 0, 0];
  const _bikeM = new THREE.Matrix4(), _bikeQ = new THREE.Quaternion(), _bikeY = new THREE.Vector3(0, 1, 0), _bikeP = new THREE.Vector3(), _bikeS = new THREE.Vector3(1, 1, 1);
  const _hazSample = resetHazardSample({});
  const _leashCol = new THREE.Color(0.24, 0.16, 0.12);
  const _animM = new THREE.Matrix4(), _animQ = new THREE.Quaternion(), _animQ2 = new THREE.Quaternion(), _animP = new THREE.Vector3(), _animS = new THREE.Vector3();
  const _animY = new THREE.Vector3(0, 1, 0), _animZ = new THREE.Vector3(0, 0, 1);
  const BTMP = { M: new THREE.Matrix4(), Q: new THREE.Quaternion(), Qr: new THREE.Quaternion(), F: new THREE.Vector3(), A: new THREE.Vector3(), C: new THREE.Vector3(), S: new THREE.Vector3(), t: new THREE.Vector3(), Z: new THREE.Vector3(0, 0, 1), sc: new THREE.Vector3(), pv: new THREE.Vector3() };

  let _cfdBikeWriteReal = true;
  let _cfdBikeCfdOn = false;
  let _leashBindAcc = 0;
  let animalTime = 0;
  const animalStep = {peds:PEDS,obstacles:localCrowdNav.obstacles,inBld,roadNear,
    getGroundY:ctx.getGroundY,activeRadius:480};

  function stepLivingCity(dt) {
    const writeReal = U.uCel.value <= 0.35;
    _cfdBikeWriteReal = writeReal;
    pklGlowU.uPklK.value = CITY_SCHED.nightPKL * (0.25 + 0.75 * U.uNight.value);
    pklGlowMesh.visible = writeReal && pklGlowU.uPklK.value > 0.02 && ALL_PKL_DATA.length > 0;
    const cfdK = wCtx.cfdK ?? CITY_SCHED.cfd;
    _cfdBikeCfdOn = writeReal && cfdK > 0.04 && CFD_BIKES.length > 0;
    if (_cfdBikeCfdOn) {
      for (let i = 0; i < CFD_BIKES.length; i++) {
        const b = CFD_BIKES[i];
        if (b._absorbedByVoid) continue;
        b.e.pl.atInto(b.s, _bikeAt);
        const bx0 = _bikeAt[0] + _bikeAt[3] * b.lat, bz0 = _bikeAt[1] - _bikeAt[2] * b.lat;
        const by0 = b.e.yat(b.s);
        wCtx.sampleHazard(bx0, by0, bz0, _hazSample);
        if (_hazSample.blocked || _hazSample.overpressure >= 0.22 || _hazSample.thermalFlux >= 0.45 || _hazSample.waterDepth >= 0.6) b._down = true;
        else if (wCtx.disasterSeverity < 0.01 && b._down) b._down = false;
        if (!b.e._cut && !b._down) {
          let blockedByBus = false;
          if (b.e.veh) {
            for (let li = 0; li < b.e.veh.length && !blockedByBus; li++) {
              const ln = b.e.veh[li];
              for (let vi = 0; vi < ln.length; vi++) {
                const bv = ln[vi];
                if (bv && Math.abs((bv.s || 0) - b.s) < 9.5) { blockedByBus = true; break; }
              }
            }
          }
          if (!blockedByBus) b.s += b.v * dt;
        }
        if (!b.e._cut && !b._down && b.s >= b.e.pl.L) {
          let nexts = b.e._cfdOut;
          if (!nexts) nexts = b.e._cfdOut = b.e.out.filter(o => o.cfdClosed);
          if (nexts.length) {
            const next = nexts[Math.floor(R() * nexts.length)];
            if (next._cut) b.s = b.e.pl.L;
            else { b.s -= b.e.pl.L; b.e = next; }
          } else b.s = b.e._hazard ? b.e.pl.L : 0;
        }
        b.e.pl.atInto(b.s, _bikeAt);
        const x = _bikeAt[0], z = _bikeAt[1], tx = _bikeAt[2], tz = _bikeAt[3];
        const px = x + tz * b.lat, pz = z - tx * b.lat;
        const py = b.e.yat(b.s) - (b._down ? 0.25 : 0);
        const pyaw = Math.atan2(-tz, tx);
        const jumped = !b._hasPose || Math.hypot(px - b.currX, pz - b.currZ) > 10.0;
        b.prevX = jumped ? px : b.currX;
        b.prevY = jumped ? py : b.currY;
        b.prevZ = jumped ? pz : b.currZ;
        b.prevYaw = jumped ? pyaw : b.currYaw;
        b.currX = px; b.currY = py; b.currZ = pz; b.currYaw = pyaw;
        b._hasPose = true;
      }
    }
    if (dt === 0) interpolateLivingCity(1.0);
  }

  function interpolateLivingCity(alpha = 1.0) {
    if (!_cfdBikeCfdOn || !_cfdBikeWriteReal) {
      cfdBikeMesh.visible = false;
      cfdBikeMesh.count = 0;
      return;
    }
    let nbk = 0;
    for (let i = 0; i < CFD_BIKES.length; i++) {
      const b = CFD_BIKES[i];
      if (b._absorbedByVoid || !b._hasPose) continue;
      const px = b.prevX + (b.currX - b.prevX) * alpha;
      const py = b.prevY + (b.currY - b.prevY) * alpha;
      const pz = b.prevZ + (b.currZ - b.prevZ) * alpha;
      if (!inView(px, pz, 45)) continue;
      let dy = b.currYaw - b.prevYaw;
      if (dy > Math.PI) dy -= Math.PI * 2;
      else if (dy < -Math.PI) dy += Math.PI * 2;
      _bikeQ.setFromAxisAngle(_bikeY, b.prevYaw + dy * alpha);
      _bikeP.set(px, py, pz);
      _bikeS.setScalar(1.0);
      _bikeM.compose(_bikeP, _bikeQ, _bikeS);
      cfdBikeMesh.setMatrixAt(nbk, _bikeM);
      cfdBikeMesh.setColorAt(nbk++, b.col);
    }
    cfdBikeMesh.visible = nbk > 0;
    cfdBikeMesh.count = nbk;
    if (nbk > 0) {
      _uploadRange(cfdBikeMesh.instanceMatrix, nbk);
      if (cfdBikeMesh.instanceColor) _uploadRange(cfdBikeMesh.instanceColor, nbk);
    }
  }

  function stepBirds(dt, t) {
    const { M, Q, Qr, F, A, C, S, t: tmp, Z, sc, pv } = BTMP;
    for (let i = 0; i < NB; i++) {
      const b = BIRDS[i], hb = b.hub || BC;
      pv.copy(b.v);
      if (b.kite) {
        const w = windAt(b.cx, b.cz, t);
        b.cx += w[0] * dt * 1.5; b.cz += w[1] * dt * 1.5;
        if (Math.hypot(b.cx - hb.x, b.cz - hb.z) > 260) {
          b.cx += (hb.x - b.cx) * dt * 0.05;
          b.cz += (hb.z - b.cz) * dt * 0.05;
        }
        b.a += b.w * dt;
        const np = tmp.set(b.cx + Math.cos(b.a) * b.rad, b.y + Math.sin(t * 0.07 + i) * 14, b.cz + Math.sin(b.a) * b.rad);
        b.v.subVectors(np, b.p).divideScalar(Math.max(dt, 1e-3));
        if (b.p.lengthSq() === 0) b.v.set(-Math.sin(b.a), 0, Math.cos(b.a));
        b.p.copy(np);
        if (b.v.lengthSq() < 1e-4) b.v.set(1, 0, 0);
      } else {
        A.set(0, 0, 0); C.set(0, 0, 0); S.set(0, 0, 0);
        let n = 0;
        for (let k = 0; k < NPG; k++) {
          const o = BIRDS[k];
          if (o === b) continue;
          const d = b.p.distanceTo(o.p);
          if (d < 26) { n++; A.add(o.v); C.add(o.p); if (d < 6) S.add(tmp.subVectors(b.p, o.p).divideScalar(d * d + 0.1)); }
        }
        F.set(0, 0, 0);
        if (n) { F.add(A.divideScalar(n).sub(b.v).multiplyScalar(0.6)); F.add(C.divideScalar(n).sub(b.p).multiplyScalar(0.12)); }
        F.add(S.multiplyScalar(28));
        tmp.subVectors(hb, b.p);
        const dc = tmp.length();
        if (dc > 160) F.add(tmp.multiplyScalar(0.02 * (dc - 160) / dc));
        if (b.p.y < 55) F.y += (55 - b.p.y) * 0.3;
        if (b.p.y > 150) F.y -= (b.p.y - 150) * 0.3;
        for (let k = NPG; k < NB; k++) {
          const kp = BIRDS[k].p, d = b.p.distanceTo(kp);
          if (d < 45) F.add(tmp.subVectors(b.p, kp).multiplyScalar(30 / (d * d + 1)));
        }
        const w = windAt(b.p.x, b.p.z, t);
        F.x += w[0] * 0.5; F.z += w[1] * 0.5;
        const tripodsB = ctx.disaster?.alien?.tripods;
        if (tripodsB && tripodsB.length) {
          for (let ti = 0; ti < tripodsB.length; ti++) {
            const tr = tripodsB[ti];
            if (!tr || !tr.alive) continue;
            const dxT = b.p.x - tr.x, dzT = b.p.z - tr.z, dT = Math.hypot(dxT, dzT);
            if (dT < 340 && dT > 0.5) {
              const kScat = (1.0 - dT / 340) * 28.0;
              F.x += (dxT / dT) * kScat; F.z += (dzT / dT) * kScat; F.y += 6.0;
            }
          }
        }
        b.v.addScaledVector(F, dt);
        b.v.setLength(Math.min(18, Math.max(7, b.v.length())));
        b.p.addScaledVector(b.v, dt);
      }
      const turn = (pv.x * b.v.z - pv.z * b.v.x) / Math.max(1e-3, pv.length() * b.v.length() * Math.max(dt, 1e-3));
      b.roll += (THREE.MathUtils.clamp(-turn * (b.kite ? 1.6 : 0.5), -0.85, 0.85) - b.roll) * Math.min(1, dt * 3);
      Q.setFromUnitVectors(Z, tmp.copy(b.v).normalize());
      Qr.setFromAxisAngle(Z, b.roll);
      Q.multiply(Qr);
      const s0 = b.kite ? 4.4 : 2.5;
      sc.set(s0, s0, s0);
      M.compose(b.p, Q, sc);
      birdMesh.setMatrixAt(i, M);
    }
    birdMesh.instanceMatrix.needsUpdate = true;

    const camX = ctx.CAM?.cur?.x ?? 0, camZ = ctx.CAM?.cur?.z ?? 0, camZoom = ctx.CAM?.cur?.zoom ?? 1.0;
    _leashBindAcc += dt;
    if (_leashBindAcc >= 3.0 && animalLedger.leashedCount < 12) {
      _leashBindAcc = 0;
      const hrA = wCtx.hour ?? 8;
      const walkWindow = (hrA >= 5.5 && hrA <= 9.5) || (hrA >= 16.0 && hrA <= 19.5);
      if (walkWindow && (wCtx.rain || 0) < 0.20) {
        for (let ai = 0; ai < animalLedger.count && animalLedger.leashedCount < 12; ai++) {
          if (animalLedger.species[ai] !== ANIMAL_DOG || animalLedger.ownerCid[ai]<0 || animalLedger.leashOwnerSlot[ai] >= 0) continue;
          const ax = animalLedger.posX[ai], az = animalLedger.posZ[ai];
          if (Math.hypot(ax - camX, az - camZ) > 380) continue;
          for (let pi = 0; pi < PEDS.length; pi++) {
            const pp = PEDS[pi];
            if (!pp || !pp.active || pp.st !== 'walk_surface' || pp._leashDogId >= 0) continue;
            if (Math.hypot(pp.x - ax, pp.z - az) < 24) {
              if (animalLedger.attachLeashWalk(ai, pi, pp.x, pp.z, pp.yaw || 0)) {
                pp._leashDogId = ai;
                break;
              }
            }
          }
        }
      }
    }
    animalStep.camX=camX; animalStep.camZ=camZ;
    animalStep.tripods=ctx.disaster?.alien?.units || null;
    animalStep.hazardField=ctx.disaster?.hazardField || null;
    animalTime+=dt;
    while(animalTime>=.05){
      animalTime-=.05;
      animalLedger.step(.05,t-animalTime,wCtx,animalStep);
    }

    const showAnimals = camZoom >= 0.72 && U.uCel.value <= 0.35;
    let aVis = 0, lVis = 0, hVis=0;
    for(const {mesh} of flocks) mesh.count=0;
    if (showAnimals) {
      const rad2 = 340 * 340;
      for (let ai = 0; ai < animalLedger.count; ai++) {
        if (!animalLedger.alive[ai]) continue;
        const ax = animalLedger.posX[ai], az = animalLedger.posZ[ai];
        const dx = ax - camX, dz = az - camZ;
        if (dx * dx + dz * dz > rad2) continue;
        const isDog = animalLedger.species[ai] === ANIMAL_DOG;
        const hen=animalLedger.species[ai]>=ANIMAL_CHICKEN;
        if ((hen?hVis:aVis)>=ANIMAL_VIS_CAP) continue;
        const scA = animalLedger.scale[ai] * (hen?1:isDog ? 1.05 : 0.72);
        _animQ.setFromAxisAngle(_animY, animalLedger.yaw[ai]);
        _animP.set(ax, animalLedger.posY[ai], az);
        _animS.set(scA, scA, scA);
        _animM.compose(_animP, _animQ, _animS);
        if(hen) {
          const {breed}=animalLedger.yards.get(ai);
          const {mesh,attr}=flocks[breed],henData=attr.array;
          mesh.setMatrixAt(mesh.count,_animM);
          const off=4*mesh.count++;
          hVis++;
          henData[off]=animalLedger.coatSeed[ai];
          henData[off+1]=Math.min(1,animalLedger.speed[ai]*1.8);
          henData[off+2]=animalLedger.state[ai]===ANIMAL_ST_SNIFF?5.4:-9;
          henData[off+3]=4+breed;
          continue;
        }
        animalMesh.setMatrixAt(aVis, _animM);
        const o4 = aVis * 4;
        quadABArr[o4] = animalLedger.coatSeed[ai];
        quadABArr[o4 + 1] = clamp(animalLedger.speed[ai] / (isDog ? 1.8 : 1.3), 0, 1);
        quadABArr[o4 + 2] = isDog ? 8.5 : 10.5;
        quadABArr[o4 + 3] = isDog ? 3.0 : 2.0;
        aVis++;

        if (animalLedger.state[ai] === ANIMAL_ST_LEASH_WALK && lVis < LEASH_MAX) {
          const oSlot = animalLedger.leashOwnerSlot[ai];
          const own = oSlot >= 0 ? PEDS[oSlot] : null;
          if (own && own.active) {
            const hx = own.x + Math.cos(own.yaw || 0) * 0.25 + Math.sin(own.yaw || 0) * 0.22;
            const hy = (own.y || 0.20) + 0.94;
            const hz = own.z - Math.sin(own.yaw || 0) * 0.25 + Math.cos(own.yaw || 0) * 0.22;
            const cx = ax + Math.cos(animalLedger.yaw[ai]) * 0.22 * scA;
            const cy = (animalLedger.posY[ai] || 0.20) + 0.36 * scA;
            const cz = az - Math.sin(animalLedger.yaw[ai]) * 0.22 * scA;
            const ldx = cx - hx, ldy = cy - hy, ldz = cz - hz;
            const lLen = Math.max(0.15, Math.hypot(ldx, ldy, ldz));
            const lYaw = Math.atan2(-ldz, ldx);
            const lPit = Math.atan2(ldy, Math.max(0.05, Math.hypot(ldx, ldz)));
            _animQ.setFromAxisAngle(_animY, lYaw).multiply(_animQ2.setFromAxisAngle(_animZ, lPit));
            _animP.set((hx + cx) * 0.5, (hy + cy) * 0.5 - 0.08, (hz + cz) * 0.5);
            _animS.set(lLen, 1, 1);
            _animM.compose(_animP, _animQ, _animS);
            leashMesh.setMatrixAt(lVis, _animM);
            leashMesh.setColorAt(lVis, _leashCol);
            lVis++;
          }
        }
      }
    }
    for(const {mesh,attr} of flocks){
      mesh.visible=mesh.count>0;
      if(mesh.count){_uploadRange(mesh.instanceMatrix,mesh.count);_uploadRange(attr,mesh.count);}
    }
    animalMesh.count = aVis;
    animalMesh.visible = aVis > 0;
    if (aVis > 0) {
      _uploadRange(animalMesh.instanceMatrix, aVis);
      _uploadRange(quadABAttr, aVis);
    }
    leashMesh.count = lVis;
    leashMesh.visible = lVis > 0;
    if (lVis > 0) {
      _uploadRange(leashMesh.instanceMatrix, lVis);
      if (leashMesh.instanceColor) _uploadRange(leashMesh.instanceColor, lVis);
    }
  }

  return {
    BIRDS,
    CFD_BIKES,
    OJOL_STANDS,
    ALL_PKL_DATA,
    animalLedger,
    animalMesh,
    leashMesh,
    cfdBikeMesh,
    ojolQueueMesh: null,
    pklGlowMesh,
    stepLivingCity,
    interpolateLivingCity,
    stepBirds,
  };
}
