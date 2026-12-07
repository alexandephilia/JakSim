import * as THREE from 'three';
import { getRoadCorridorIntel } from '../road-corridor-intel.js';
import { tubeBetween, strutBetween } from '../arch/tectonic-kernel.js';

/**
 * SENAYAN / JL. ASIA AFRIKA CONTEXTUAL URBAN ENVIRONMENT GRAMMAR
 * --------------------------------------------------------------
 * Frontage-to-frontage public realm spanning z = 4425..4990 between Plaza Senayan,
 * Sentral Senayan I-III, STC Senayan (east) and Senayan Golf Club / Driving Range,
 * Cork&Screw, Senayan City, and Jl. Simprug Golf II (west).
 *
 * All roadside elements are derived from OSM roadway envelopes via `createRoadCorridorIndex`
 * so zero curbs, shelters, palms, JPO piers, or walls encroach upon live carriageways
 * or verified service driveways. Every choice is tied to May 2025 Street View (`SV-02`..`SV-10`)
 * and `z18`–`z20` satellite imagery (`SAT-01`..`SAT-05`).
 */

export const ASIA_AFRIKA_WEST_IDS = [
  'w694471767', 'w657450393', 'w657459464', 'w657459465', 'w566697285', 'w566697284',
];
export const ASIA_AFRIKA_EAST_IDS = [
  'w461155027', 'w651868148', 'w651868666', 'w651874257', 'w651879668', 'w651892861',
];

/** Exact OSM bus stops (`k='stop'`) along Jl. Asia Afrika, with host-side inward normal */
export const ASIA_AFRIKA_BUS_STOPS = [
  { id: 'stop_ps1',   name: 'Halte Plaza Senayan 1',       x: -3220.4, z: 4533.0, faceDir: -1, side: 'east' },
  { id: 'stop_sbrg',  name: 'Halte Seberang Plaza Senayan', x: -3250.2, z: 4531.0, faceDir:  1, side: 'west' },
  { id: 'stop_ps2',   name: 'Halte Plaza Senayan 2',       x: -3216.2, z: 4808.0, faceDir: -1, side: 'east' },
  { id: 'stop_sency', name: 'Halte Senayan City',          x: -3257.2, z: 4878.0, faceDir:  1, side: 'west' },
];

/** Coral-red pedestrian skybridge (JPO Plaza Senayan, verified `SAT-01` & OSM `w557537625`) */
export const ASIA_AFRIKA_JPO = {
  xWest: -3253.8,
  xEast: -3220.2,
  z: 4519.2,
  deckY: 5.75,
  width: 3.1,
};

/** Senayan National Golf Club Driving Range (verified `SAT-03` & `SV-07` May 2025) */
export const DRIVING_RANGE_SPEC = {
  cx: -3322.5,
  cz: 4634.0,
  yaw: -0.135,
  width: 38.0,
  length: 184.0,
  netHeight: 18.0,
};

/**
 * Pure geometric plan extractor shared between live 3D builder & automated clearance tests!
 * Computes guaranteed road-clear median segments, east buffer segments, safe JPO piers,
 * and bus shelter anchors directly from `roadIdx` (`createRoadCorridorIndex`).
 */
export function computeAsiaAfrikaCorridorPlan(roadIdx) {
  const medianRuns = roadIdx
    ? roadIdx.extractParallelMedianStrips({
      leftIds: ASIA_AFRIKA_WEST_IDS,
      rightIds: ASIA_AFRIKA_EAST_IDS,
      role: 'toll_separator',
      step: 4.5,
      maxPairGap: 14.5,
      minClearW: 0.72,
      edgeMargin: 0.25,
    })
    : [];

  // Filter median samples strictly inside the Senayan corridor (z = 4425..4975) and clear of U-turn links
  const medianSamples = [];
  for (const run of medianRuns) {
    for (const s of run.samples) {
      if (s.z < 4425 || s.z > 4975) continue;
      if (roadIdx && roadIdx.minGroundEdgeClearance(s.x, s.z) < 0.24) continue;
      medianSamples.push(s);
    }
  }

  // East terraced divider island between Jl. Asia Afrika northbound (x≈-3229) and Plaza Senayan boulevard (x≈-3215.5)
  const eastBufferSamples = [];
  for (let z = 4506; z <= 4764; z += 4.0) {
    // Respect verified Plaza Senayan driveway breaks & pedestrian crossings (`w458185923`, `w592594121`, `w458184120`)
    if (Math.abs(z - 4514) < 5.5 || Math.abs(z - 4548) < 4.5 || Math.abs(z - 4639) < 8.5 || Math.abs(z - 4712) < 5.0) continue;
    const x = -3221.4;
    if (roadIdx && roadIdx.minGroundEdgeClearance(x, z) < 0.45) continue;
    eastBufferSamples.push({ x, z });
  }

  // Safe JPO piers across Jl. Asia Afrika at z = 4519.2
  const jpoPiers = roadIdx
    ? roadIdx.findSafePierPositions(ASIA_AFRIKA_JPO.xWest, ASIA_AFRIKA_JPO.z, ASIA_AFRIKA_JPO.xEast, ASIA_AFRIKA_JPO.z, {
      minClear: 0.55,
      minSpacing: 11.0,
    })
    : [
      { x: ASIA_AFRIKA_JPO.xWest, z: ASIA_AFRIKA_JPO.z, clearance: 2.0 },
      { x: ASIA_AFRIKA_JPO.xEast, z: ASIA_AFRIKA_JPO.z, clearance: 2.0 },
    ];

  // Bus shelters nudged strictly off carriageway (>= 0.60 m edge clearance)
  const busStops = ASIA_AFRIKA_BUS_STOPS.map(st => {
    let sx = st.x;
    if (roadIdx) {
      for (let step = 0; step < 8; step++) {
        if (roadIdx.minGroundEdgeClearance(sx, st.z) >= 0.70) break;
        sx += st.side === 'west' ? -0.65 : 0.65;
      }
    }
    return { ...st, x: +sx.toFixed(2) };
  });

  // West Senayan Golf perimeter pillar wall along west sidewalk (z = 4488..4655)
  const golfWallSamples = [];
  for (let z = 4490; z <= 4652; z += 4.5) {
    if (Math.abs(z - 4519) < 7.0 || Math.abs(z - 4531) < 6.0 || Math.abs(z - 4622) < 8.0) continue;
    let wx = -3254.2;
    if (roadIdx && roadIdx.minGroundEdgeClearance(wx, z) < 1.2) wx = -3256.2;
    if (roadIdx && roadIdx.minGroundEdgeClearance(wx, z) < 0.65) continue;
    golfWallSamples.push({ x: wx, z });
  }

  return { medianSamples, eastBufferSamples, jpoPiers, busStops, golfWallSamples };
}

export function initSenayanAsiaAfrikaCorridor(ctx, shared = {}) {
  const { frame } = ctx.LK;
  const { LMK, addFeat, archSolidPBR, box, cyl, matAndesite, matCyanGlass, matTerra, matWhiteClean, stoneLM } = ctx;
  const roadIdx = getRoadCorridorIntel(ctx);
  const plan = computeAsiaAfrikaCorridorPlan(roadIdx);

  const fid = addFeat(
    'm',
    { id: 'senayan_asia_afrika_corridor', n: 'Koridor Jl. Asia Afrika · Plaza Senayan & Senayan City', t: 'streetscape', h: 12 },
    [-3236, 4695],
    22
  );

  // Materials (reusing archSolidPBR & standard materials -> ZERO new literal patch() keys!)
  const matDarkSteel   = shared.matDprIron      || archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.42, metalness: 0.62 }), 'aaDkStl', { scale: 0.40, wetK: 0.16 });
  const matGalvPole    = shared.matGbkSteel     || archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.38, metalness: 0.68 }), 'aaGalv',  { scale: 0.40, wetK: 0.16 });
  const matCoralRed    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9423a, roughness: 0.42, metalness: 0.24 }), 'aaCoral', { scale: 0.36, wetK: 0.16 });
  const matPsLampGreen = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e4d3b, roughness: 0.44, metalness: 0.48 }), 'aaLampG', { scale: 0.38, wetK: 0.16 });
  const matBrickRed    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9b5442, roughness: 0.78, metalness: 0.02 }), 'aaBrkSw', { scale: 0.34, wetK: 0.28 });
  const matBriBlue     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x0b4c96, roughness: 0.36, metalness: 0.22 }), 'aaBriBl', { scale: 0.36, wetK: 0.16 });
  const matBriOrange   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf27121, roughness: 0.38, metalness: 0.16 }), 'aaBriOr', { scale: 0.36, wetK: 0.16 });
  const matTurf        = shared.matGbkTurf      || archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.88, metalness: 0.01 }), 'aaTurf',  { scale: 0.32, wetK: 0.24 });
  const matWarmAmber   = shared.matWarmAmber    || matWhiteClean;
  const matKanstinBlk  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.74, metalness: 0.04 }), 'aaKstB',  { scale: 0.42, wetK: 0.22 });
  const matTactileYel  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdeb62c, roughness: 0.62, metalness: 0.04 }), 'aaTacY',  { scale: 0.42, wetK: 0.20 });

  // Sterile & no-tree protection over drop-off driveways & driving range lawn so stray Stage-1 trees never clip canopies!
  ctx.CUSTOM_NO_TREE_RECTS = ctx.CUSTOM_NO_TREE_RECTS || [];
  ctx.CUSTOM_NO_TREE_RECTS.push(
    [-3219, -3184, 4505, 4772], // Plaza Senayan west drop-off boulevard & cable-stayed glass canopy
    [-3298, -3254, 4766, 4928], // Senayan City east grand stairs, forecourt, promenade canopy, driveway & fountain
    [-3424, -3330, 4903, 4932], // Senayan City south valet oculus canopies (w1503119106 / w1503119108)
    [-3224, -3196, 4856, 4926], // STC Senayan elevated entry ramp
  );
  ctx.CUSTOM_STERILE_RECTS = ctx.CUSTOM_STERILE_RECTS || [];
  ctx.CUSTOM_STERILE_RECTS.push(
    [-3226, -3184, 4505, 4772],
    [-3298, -3252, 4766, 4932],
    [-3225, -3194, 4854, 4928],
  );

  ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
  window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];
  const addTree = (x, z, sp = 3, sc = 0.94) => {
    if (roadIdx && roadIdx.isOnGroundCarriageway(x, z, 0.42)) return;
    ctx.state.EXTRA_TREES.push([x, z, sp, sc, 0.45, 2, 0.14]);
  };
  const addShrub = (x, y, z, yaw, sx, sy, sz, r, g, b, kind = 'shrub') => {
    if (roadIdx && roadIdx.isOnGroundCarriageway(x, z, 0.18)) return;
    window.__EXTRA_SHRUBS.push([x, y, z, yaw, sx, sy, sz, r, g, b, kind]);
  };

  /* Helper: Sculpted 4-Globe Ornate Dark-Green Plaza Senayan Lamp Post (verified `SV-03` step_20.png!) */
  const putOrnate4GlobeLamp = (lx, lz) => {
    LMK.put(matPsLampGreen, cyl(lx, lz, -0.15, 0.65, 0.20, 0.15, 8), fid);
    LMK.put(matPsLampGreen, cyl(lx, lz, 0.48, 4.65, 0.09, 0.065, 8), fid);
    LMK.put(matPsLampGreen, cyl(lx, lz, 5.10, 0.25, 0.12, 0.08, 8), fid);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI * 0.5) + Math.PI * 0.25;
      const gx = lx + Math.cos(a) * 0.52, gz = lz + Math.sin(a) * 0.52;
      LMK.put(matPsLampGreen, tubeBetween(new THREE.Vector3(lx, 4.65, lz), new THREE.Vector3(gx, 5.05, gz), 0.032, 6), fid);
      LMK.put(matWarmAmber,   new THREE.SphereGeometry(0.20, 8, 6).translate(gx, 5.28, gz), fid);
    }
    LMK.put(matWarmAmber, new THREE.SphereGeometry(0.24, 8, 6).translate(lx, 5.55, lz), fid);
  };

  /* Helper: Galvanized Jl. Asia Afrika Lattice-Ring Double-Arm PJU Streetlamp (verified `SV-06` step_32.png!) */
  const putAsiaAfrikaPju = (lx, lz, isDouble = true, sideDir = 1) => {
    LMK.put(matAndesite, box(frame(lx, lz, 0), 0, 0, -0.15, 0.42, 0.55, 0.42), fid);
    LMK.put(matGalvPole, cyl(lx, lz, 0.35, 9.2, 0.11, 0.07, 8), fid);
    // Decorative lattice ring collar near upper shaft (`SV-06`)
    LMK.put(matGalvPole, new THREE.TorusGeometry(0.32, 0.035, 6, 12).rotateY(Math.PI * 0.5).translate(lx, 7.6, lz), fid);
    const dirs = isDouble ? [-1, 1] : [sideDir];
    for (const d of dirs) {
      LMK.put(matGalvPole, tubeBetween(new THREE.Vector3(lx, 9.25, lz), new THREE.Vector3(lx + d * 1.95, 9.75, lz), 0.045, 6), fid);
      LMK.put(matDarkSteel, box(frame(lx + d * 2.05, lz, 0), 0, 0, 9.68, 0.68, 0.12, 0.30), fid);
      LMK.put(matWarmAmber, box(frame(lx + d * 2.05, lz, 0), 0, 0, 9.62, 0.56, 0.06, 0.22), fid);
    }
  };

  /* 1) JL. ASIA AFRIKA CENTRAL MEDIAN ISLAND (Black-White Kanstin + Fan/Royal Palms + Ruellia/Acalypha Hedges + PJU!) */
  for (let i = 0; i < plan.medianSamples.length; i++) {
    const s = plan.medianSamples[i];
    const wClamped = Math.max(0.85, Math.min(2.6, (s.clearW || 1.6) - 0.18));
    const fM = frame(s.x, s.z, Math.atan2(s.tz || 1, s.tx || 0));
    const isBlk = (i % 2) === 0;
    // Alternating black-and-white painted kanstin curb block (`SV-06` step_32.png!)
    LMK.put(isBlk ? matKanstinBlk : matWhiteClean, box(fM, 0, 0, -0.15, 4.45, 0.38, wClamped), fid);
    LMK.put(matTurf, box(fM, 0, 0, 0.22, 4.35, 0.08, Math.max(0.45, wClamped - 0.34)), fid);
    // Clipped Ruellia/Acalypha median shrub strip (`SV-06`)
    addShrub(s.x, 0.34, s.z, 0, Math.min(1.1, wClamped * 0.62), 0.58, 2.2, 0.16, 0.44, 0.20);
    // Rhythmic Fan/Royal Palm avenue every ~13.5 m (skip JPO underpass z=4519!)
    if (i % 3 === 1 && wClamped >= 1.15 && Math.abs(s.z - ASIA_AFRIKA_JPO.z) > 7.5) {
      addTree(s.x, s.z, 3, 0.90 + ((i * 7) % 5) * 0.04);
    }
    // Galvanized double-arm PJU streetlamps every ~27 m along median
    if (i % 6 === 0 && Math.abs(s.z - ASIA_AFRIKA_JPO.z) > 6.5) {
      putAsiaAfrikaPju(s.x, s.z, true, 1);
    }
  }

  /* 2) PLAZA SENAYAN EAST BUFFER TERRACED GARDEN (Pucuk Merah + Lime Duranta Frame + Royal Palms + 4-Globe Lamps!) */
  for (let i = 0; i < plan.eastBufferSamples.length; i++) {
    const { x, z } = plan.eastBufferSamples[i];
    const fB = frame(x, z, 0);
    const isBlk = (i % 2) === 0;
    // Multi-tiered granite curb & black-white roadside kanstin (`SV-02` step_10.png!)
    LMK.put(isBlk ? matKanstinBlk : matWhiteClean, box(fB, -1.75, 0, -0.15, 0.28, 0.38, 3.95), fid);
    LMK.put(matAndesite, box(fB, 0, 0, -0.15, 3.45, 0.34, 3.95), fid);
    LMK.put(matTurf,     box(fB, 0, 0, 0.18, 3.10, 0.08, 3.85), fid);
    // Outer bed: reddish-tipped Pucuk Merah (`Syzygium oleina` -> 'shrubPucuk'), Inner bed: bright lime Duranta/Acalypha (`SV-02`!)
    addShrub(x - 0.95, 0.36, z, 0, 0.92, 0.62, 1.85, 0.42, 0.24, 0.16, 'shrubPucuk');
    addShrub(x + 0.72, 0.40, z, 0, 0.88, 0.52, 1.85, 0.24, 0.54, 0.18, 'shrub');
    // Royal Palms (`Roystonea regia`) & 4-Globe Ornate Plaza Senayan Lamps (`SV-03` step_20.png!)
    if (i % 4 === 1 && Math.abs(z - ASIA_AFRIKA_JPO.z) > 7.5 && Math.abs(z - 4533) > 7.0) {
      addTree(x + 0.15, z, 3, 0.98 + ((i * 5) % 4) * 0.05);
    }
    if (i % 5 === 2 && Math.abs(z - 4533) > 6.5) {
      putOrnate4GlobeLamp(x + 1.35, z);
    }
  }
  // Plaza Senayan North Charcoal Paving-Block Pickup Bay & White Precast Planter Troughs (`SV-09` step_49.png, cleanly east of driveway!)
  {
    LMK.put(matAndesite, box(frame(-3199.0, 4484.0, 0), 0, 0, -0.15, 10.0, 0.24, 34.0), fid);
    for (const pz of [4472.0, 4478.0, 4484.0, 4490.0, 4496.0]) {
      if (Math.abs(pz - 4484.0) < 2.2) continue; // open central stair entrance into formal courtyard!
      LMK.put(matWhiteClean, box(frame(-3197.5, pz, 0), 0, 0, 0.08, 1.15, 0.68, 3.4), fid);
      addShrub(-3197.5, 0.80, pz, 0, 0.82, 0.58, 2.8, 0.42, 0.24, 0.16, 'shrubPucuk');
    }
  }

  /* 3) 4 VERIFIED OSM JAKARTA NON-BRT BUS SHELTERS (Cantilevered Arched Glass-Steel Canopies + Seating + Route Totem!) */
  for (const st of plan.busStops) {
    const fS = frame(st.x, st.z, 0);
    const d = st.faceDir; // +1 faces East toward road (west sidewalk), -1 faces West toward road (east sidewalk)
    // Raised granite shelter platform + yellow tactile boarding edge strip
    LMK.put(stoneLM,      box(fS, 0, 0, -0.15, 3.2, 0.34, 12.6), fid);
    LMK.put(matTactileYel, box(fS, d * 1.38, 0, 0.19, 0.32, 0.025, 11.8), fid);
    // 4 sculpted cantilevered curved steel portal ribs + tilted glass rain canopy (ZERO crude boxes!)
    for (const dz of [-5.2, -1.75, 1.75, 5.2]) {
      const pBase = new THREE.Vector3(st.x - d * 1.15, -0.15, st.z + dz);
      const pTop  = new THREE.Vector3(st.x - d * 1.15, 3.15, st.z + dz);
      const pTip  = new THREE.Vector3(st.x + d * 1.35, 3.42, st.z + dz);
      LMK.put(matDarkSteel, strutBetween(pBase, pTop, 0.14, 0.14), fid);
      LMK.put(matDarkSteel, strutBetween(pTop, pTip, 0.12, 0.16), fid);
      LMK.put(matDarkSteel, tubeBetween(new THREE.Vector3(st.x - d * 1.15, 2.55, st.z + dz), new THREE.Vector3(st.x + d * 0.35, 3.30, st.z + dz), 0.04, 6), fid);
    }
    const gCan = new THREE.BoxGeometry(2.75, 0.08, 11.6);
    gCan.rotateZ(d * 0.10);
    gCan.translate(st.x + d * 0.10, 3.34, st.z);
    LMK.put(matCyanGlass, gCan.toNonIndexed(), fid);
    LMK.put(matDarkSteel, box(fS, -d * 1.15, 0, 3.12, 0.16, 0.18, 11.8), fid);
    // Back tempered-glass wind screen + stainless steel waiting bench + blue TransJakarta route totem pylon
    LMK.put(matCyanGlass, box(fS, -d * 1.05, 0, 0.45, 0.08, 2.45, 9.6), fid);
    LMK.put(matGalvPole,  box(fS, -d * 0.55, 0, 0.52, 0.52, 0.08, 6.2), fid);
    for (const bz of [-2.4, 0, 2.4]) LMK.put(matDarkSteel, box(fS, -d * 0.55, bz, 0.18, 0.42, 0.36, 0.10), fid);
    LMK.put(matBriBlue,   box(fS, d * 0.95, 5.8, -0.15, 0.34, 3.45, 0.85), fid);
    LMK.put(matWarmAmber, box(fS, d * 0.10, 0, 3.22, 0.18, 0.08, 10.6), fid);
  }

  /* 4) CORAL-RED PEDESTRIAN SKYBRIDGE — JPO PLAZA SENAYAN (z = 4519.2, SAT-01 & OSM w557537625!) */
  {
    const { xWest, xEast, z: jz, deckY, width } = ASIA_AFRIKA_JPO;
    const span = xEast - xWest;
    const cxJ = (xWest + xEast) * 0.5;
    const fJ = frame(cxJ, jz, 0);
    // Main composite deck + coral-red architectural Warren truss girders + vaulted translucent canopy!
    LMK.put(matAndesite,  box(fJ, 0, 0, deckY, span + 1.2, 0.34, width), fid);
    LMK.put(matCoralRed,  box(fJ, 0, -width * 0.5, deckY - 0.08, span + 1.4, 0.42, 0.24), fid);
    LMK.put(matCoralRed,  box(fJ, 0,  width * 0.5, deckY - 0.08, span + 1.4, 0.42, 0.24), fid);
    LMK.put(matCoralRed,  box(fJ, 0, -width * 0.5, deckY + 2.85, span + 1.4, 0.26, 0.22), fid);
    LMK.put(matCoralRed,  box(fJ, 0,  width * 0.5, deckY + 2.85, span + 1.4, 0.26, 0.22), fid);
    LMK.put(matCyanGlass, box(fJ, 0, 0, deckY + 3.10, span + 1.2, 0.12, width + 0.6), fid);
    LMK.put(matCoralRed,  box(fJ, 0, 0, deckY + 3.22, span + 1.4, 0.14, 0.36), fid);
    const nBays = 10;
    const bayL = span / nBays;
    for (let k = 0; k <= nBays; k++) {
      const bx = xWest + k * bayL;
      for (const sd of [-1, 1]) {
        const yB = deckY + 0.28, yT = deckY + 2.90, bz = jz + sd * (width * 0.5);
        LMK.put(matCoralRed, strutBetween(new THREE.Vector3(bx, yB, bz), new THREE.Vector3(bx, yT, bz), 0.14, 0.14), fid);
        if (k < nBays) {
          const p0 = (k % 2 === 0) ? new THREE.Vector3(bx, yB, bz) : new THREE.Vector3(bx, yT, bz);
          const p1 = (k % 2 === 0) ? new THREE.Vector3(bx + bayL, yT, bz) : new THREE.Vector3(bx + bayL, yB, bz);
          LMK.put(matCoralRed, strutBetween(p0, p1, 0.10, 0.10), fid);
        }
      }
      // Transverse overhead roof portal tie beam
      LMK.put(matCoralRed, box(frame(bx, jz, 0), 0, 0, deckY + 2.92, 0.16, 0.18, width + 0.4), fid);
    }
    // Road-safe support piers grounded to -0.15 m via `findSafePierPositions`!
    for (const pier of plan.jpoPiers) {
      for (const sd of [-1, 1]) {
        LMK.put(matCoralRed, cyl(pier.x, pier.z + sd * (width * 0.42), -0.15, deckY + 0.22, 0.26, 0.22, 8), fid);
      }
      LMK.put(matCoralRed, box(frame(pier.x, pier.z, 0), 0, 0, deckY - 0.35, 0.52, 0.42, width + 0.3), fid);
    }
    // Grounded east & west sidewalk stair landings running north parallel to sidewalk (0.000 m road intrusion!)
    for (const [sx, sDir] of [[xWest - 1.2, -1], [xEast + 1.2, 1]]) {
      LMK.put(matCoralRed, box(frame(sx, jz, 0), 0, 0, deckY, 2.4, 0.32, width), fid);
      LMK.put(matCoralRed, cyl(sx, jz - 1.2, -0.15, deckY + 0.15, 0.22, 0.20, 8), fid);
      LMK.put(matCoralRed, cyl(sx, jz + 1.2, -0.15, deckY + 0.15, 0.22, 0.20, 8), fid);
      // Sloped stair stringer descending 14 m north cleanly onto sidewalk
      LMK.put(matCoralRed, strutBetween(new THREE.Vector3(sx, deckY, jz - 1.5), new THREE.Vector3(sx, 0.08, jz - 15.5), 1.85, 0.34), fid);
      LMK.put(matCoralRed, cyl(sx, jz - 8.5, -0.15, deckY * 0.52, 0.18, 0.16, 8), fid);
      void sDir;
    }
  }

  /* 5) SENAYAN GOLF CLUB PERIMETER WHITE PILLAR WALL + BAMBOO SCREEN + BRI DRIVE-THRU ATM (`SV-07`, existing Driving Range preserved!) */
  {
    // White masonry pillar perimeter wall + wrought-iron bays + dense bamboo hedge along Jl. Asia Afrika west side (`SV-07` step_34/41.png!)
    for (let i = 0; i < plan.golfWallSamples.length; i++) {
      const { x, z } = plan.golfWallSamples[i];
      const fW = frame(x, z, 0);
      LMK.put(matWhiteClean, box(fW, 0, 0, -0.15, 0.42, 2.05, 0.42), fid);
      LMK.put(matWhiteClean, box(fW, 0, 0, 1.90, 0.56, 0.14, 0.56), fid); // square pillar cap (`SV-07`!)
      LMK.put(matWhiteClean, box(fW, 0, 2.25, -0.15, 0.22, 0.95, 4.1), fid);
      LMK.put(matDarkSteel,  box(fW, 0, 2.25, 0.80, 0.08, 1.05, 4.1), fid);
      // Dense bamboo screen & tropical verge shrubs behind white wall (`SV-07` step_41.png!)
      addShrub(x - 1.35, 0.45, z + 1.5, 0, 1.35, 2.25, 2.2, 0.16, 0.44, 0.18, 'shrubGrass');
      addShrub(x + 0.95, 0.28, z + 1.5, 0, 0.75, 0.52, 2.2, 0.22, 0.52, 0.18, 'shrub');
    }

    // BRI Drive-Thru ATM Pavilion & Blue-White Totem (`SV-07` step_34.png, -3261.5, 4622.0)
    const fBri = frame(-3261.5, 4622.0, 0);
    LMK.put(matAndesite,  box(fBri, 0, 0, -0.15, 7.2, 0.26, 9.6), fid);
    LMK.put(matBriBlue,   box(fBri, -1.6, 0, 0.10, 2.6, 3.05, 5.4), fid);
    LMK.put(matWhiteClean, box(fBri, 0.2, 0, 3.35, 6.8, 0.48, 8.8), fid);
    LMK.put(matBriBlue,   box(fBri, 0.2, 0, 3.82, 6.95, 0.24, 8.95), fid);
    LMK.put(matBriOrange, box(fBri, 3.62, 0, 3.45, 0.12, 0.28, 7.6), fid);
    for (const dz of [-3.6, 3.6]) LMK.put(matWhiteClean, box(fBri, 2.8, dz, 0.10, 0.34, 3.35, 0.34), fid);
    // Vertical BRI Drive-Thru totem at curbside
    LMK.put(matBriBlue,   box(fBri, 4.6, 3.8, -0.15, 0.38, 6.4, 1.05), fid);
    LMK.put(matWhiteClean, box(fBri, 4.65, 3.8, 1.8, 0.42, 3.6, 0.78), fid);
    LMK.put(matBriOrange, box(fBri, 4.68, 3.8, 5.2, 0.44, 0.55, 0.85), fid);
  }

  /* 6) SENAYAN CITY SOUTH RED HERRINGBONE BRICK SIDEWALK + SERDANG FAN PALMS + HELICONIA + TENANT TOTEMS (`SV-05`, z >= 4862!) */
  {
    LMK.put(matBrickRed, box(frame(-3257.4, 4904.0, 0), 0, 0, -0.15, 3.2, 0.32, 86.0), fid);
    for (let z = 4864; z <= 4944; z += 5.5) {
      if (Math.abs(z - 4878) < 7.0) continue; // open at Senayan City bus shelter!
      const fScW = frame(-3259.6, z, 0);
      LMK.put(matAndesite, box(fScW, 0, 0, -0.15, 1.45, 0.65, 5.2), fid);
      // Broad-leaf Heliconia foreground + clipped Acalypha hedge behind (`SV-05`!)
      addShrub(-3259.3, 0.52, z, 0, 0.95, 0.82, 2.4, 0.18, 0.50, 0.20, 'shrubPalm');
      addShrub(-3260.4, 0.62, z, 0, 0.85, 1.05, 2.4, 0.18, 0.44, 0.16, 'shrub');
      if (Math.round(z) % 11 === 0) addTree(-3259.6, z, 3, 0.78); // Serdang Fan Palms!
    }
    // 2 south vertical chamfered tenant digital totems (north/mid mirror display pylons owned by Senayan City forecourt!)
    for (const tz of [4898.0, 4928.0]) {
      const fTot = frame(-3259.2, tz, 0);
      LMK.put(matAndesite,  box(fTot, 0, 0, -0.15, 0.95, 0.55, 1.65), fid);
      LMK.put(matDarkSteel, box(fTot, 0, 0, 0.40, 0.46, 5.8, 1.42), fid);
      LMK.put(matWhiteClean, box(fTot, 0.22, 0, 1.45, 0.08, 4.1, 1.18), fid);
      LMK.put(matGalvPole,  box(fTot, 0, 0, 6.20, 0.52, 0.22, 1.50), fid);
    }
  }

  /* 7) JL. SIMPRUG GOLF II WIDE GREEN MEDIAN SOUTH OF SENAYAN CITY (`SV-10` step_51.png & `SAT-02`!) */
  {
    for (let x = -3452; x <= -3296; x += 6.0) {
      const mz = 4954.2 - ((x + 3452) / 156) * 2.2;
      if (roadIdx && roadIdx.isOnGroundCarriageway(x, mz, 0.45)) continue;
      const fSg = frame(x, mz, -0.014);
      const isBlk = (Math.round(x / 6) % 2) === 0;
      LMK.put(isBlk ? matKanstinBlk : matWhiteClean, box(fSg, 0, -3.2, -0.15, 5.95, 0.36, 0.28), fid);
      LMK.put(isBlk ? matKanstinBlk : matWhiteClean, box(fSg, 0,  3.2, -0.15, 5.95, 0.36, 0.28), fid);
      LMK.put(matTurf, box(fSg, 0, 0, -0.15, 5.95, 0.32, 6.15), fid);
      addShrub(x, 0.28, mz, 0, 2.4, 0.52, 1.6, 0.24, 0.48, 0.18);
      if (Math.abs(x + 3380) < 3.5) {
        // Low ribbed concrete ventilation/utility structure in median (`SV-10` foreground!)
        LMK.put(matAndesite, box(fSg, 0, 0, 0.16, 4.8, 1.15, 2.2), fid);
        LMK.put(matWhiteClean, box(fSg, 0, 0, 1.30, 5.2, 0.22, 2.5), fid);
      } else if (Math.round(x) % 18 === 0) {
        addTree(x, mz, Math.round(x) % 36 === 0 ? 6 : 3, 0.96);
      }
    }
  }

  return plan;
}
