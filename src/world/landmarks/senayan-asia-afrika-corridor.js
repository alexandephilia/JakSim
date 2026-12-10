import * as THREE from 'three';
import { getRoadCorridorIntel } from '../road-corridor-intel.js';
import { tubeBetween, strutBetween } from '../arch/tectonic-kernel.js';
import { SIMPRUG_MEDIAN_SPINE } from './senayan-city-zone-plan.js';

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

const ASIA_AFRIKA_WEST_IDS = [
  'w694471767', 'w657450393', 'w657459464', 'w657459465', 'w566697285', 'w566697284',
];
const ASIA_AFRIKA_EAST_IDS = [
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
const ASIA_AFRIKA_JPO = {
  xWest: -3253.8,
  xEast: -3220.2,
  z: 4519.2,
  deckY: 5.75,
  width: 3.1,
};

/** Senayan National Golf Club Driving Range (verified `SAT-03` & `SV-07` May 2025) */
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

  // West Senayan Golf perimeter pillar wall along west sidewalk (z = 4460..4614;
  // skips `SENAYAN AVENUE by Ottolima` Twin-Wing Main Gate z=4542..4569 & service loop w657450391 z=4586..4612,
  // and hands off z>=4614 to Cork & Screw's bamboo perimeter screen!)
  const golfWallSamples = [];
  for (let z = 4460; z <= 4614; z += 4.5) {
    if ((z >= 4542 && z <= 4569) || (z >= 4586 && z <= 4612)) continue;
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
  const matHedgeMed    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x265c29, roughness: 0.84, metalness: 0.01 }), 'aaHdgM',  { scale: 0.48, wetK: 0.24 });
  const matHedgeDarkM  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b4620, roughness: 0.86, metalness: 0.01 }), 'aaHdgD',  { scale: 0.48, wetK: 0.24 });
  const matChartrMed   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x678a32, roughness: 0.84, metalness: 0.01 }), 'aaChtM',  { scale: 0.48, wetK: 0.24 });
  const matWarmAmber   = shared.matWarmAmber    || matWhiteClean;
  const matKanstinBlk  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.74, metalness: 0.04 }), 'aaKstB',  { scale: 0.42, wetK: 0.22 });
  const matTactileYel  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdeb62c, roughness: 0.62, metalness: 0.04 }), 'aaTacY',  { scale: 0.42, wetK: 0.20 });
  const matMarkWhite   = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xf4f3ee, roughness: 0.56, metalness: 0.02,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8,
  }), 'aaMrkW', { scale: 0.45, wetK: 0.16 });
  const matYellowBox   = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xe6be2a, roughness: 0.54, metalness: 0.04,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8,
  }), 'aaYelB', { scale: 0.45, wetK: 0.16 });

  // Tight canopy & paved drop-off no-tree protection ONLY so curated Stage-1 Fan Palms, Royal Palms & Ketapang Kencana
  // on Jl. Asia Afrika sidewalks, planter islands, & medians render cleanly (while Stage-0 scatter stays suppressed via SENAYAN_CITY_NO_TREE_RECTS!)
  ctx.CUSTOM_NO_TREE_RECTS = ctx.CUSTOM_NO_TREE_RECTS || [];
  ctx.CUSTOM_NO_TREE_RECTS.push(
    [-3219, -3184, 4505, 4772], // Plaza Senayan west drop-off boulevard & cable-stayed glass canopy
    [-3298, -3268, 4778, 4834], // Senayan City grand stairs, Monsieur Spoon terrace & north drop-off mouth
    [-3298, -3279, 4834, 4908], // Senayan City main drop-off canopy & GUCCI/Crystal Lagoon colonnade
    [-3424, -3330, 4903, 4932], // Senayan City south valet oculus canopies (w1503119106 / w1503119108)
    [-3224, -3196, 4856, 4926], // STC Senayan elevated entry ramp
  );
  ctx.CUSTOM_STERILE_RECTS = ctx.CUSTOM_STERILE_RECTS || [];
  ctx.CUSTOM_STERILE_RECTS.push(
    [-3226, -3184, 4505, 4772],
    [-3298, -3252, 4766, 4932],
    [-3225, -3194, 4854, 4928],
    [-3282, -3210, 4912, 4996], // Suppress rogue auto-videotron at Jl. Asia Afrika x Simprug/Hang Lekir I (real LED mounts on w228016838!)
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

  /* 1) JL. ASIA AFRIKA CENTRAL MEDIAN ISLAND (Raised +0.18m ABOVE 0.488m primary road! Black-White Kanstin + Shade Trees & Palms + Dense Hedges + PJU!) */
  for (let i = 0; i < plan.medianSamples.length; i++) {
    const s = plan.medianSamples[i];
    const wClamped = Math.max(0.95, Math.min(2.6, (s.clearW || 1.6) - 0.16));
    const fM = frame(s.x, s.z, Math.atan2(s.tz || 1, s.tx || 0));
    const isBlk = (i % 2) === 0;
    // Alternating black-and-white painted kanstin curb proudly above 0.488m Jl. Asia Afrika primary asphalt (`yTop=0.66m`, SV May 2025!)
    LMK.put(isBlk ? matKanstinBlk : matWhiteClean, box(fM, 0, 0, 0.18, 4.45, 0.48, wClamped), fid);
    LMK.put(matTurf, box(fM, 0, 0, 0.62, 4.35, 0.08, Math.max(0.55, wClamped - 0.34)), fid);
    // Lush continuous clipped tropical median hedge + occasional red-pink Bougainvillea bloom (`SV-SC-01`)
    addShrub(s.x, 0.70, s.z, 0, Math.min(1.25, wClamped * 0.72), 0.72, 2.55, 0.15, 0.46, 0.18, 'shrub');
    if (i % 5 === 2) {
      addShrub(s.x, 0.78, s.z, 0.6, Math.min(0.95, wClamped * 0.56), 0.58, 1.35, 0.88, 0.36, 0.48, 'shrubBloom');
    }
    // Rhythmic boulevard shade trees (`ketapang_tier`, `tabebuya`, `palem`) along Jl. Asia Afrika central median (`SAT-SC-03/04`, skip JPO z=4519!)
    if (i % 3 === 1 && wClamped >= 1.10 && Math.abs(s.z - ASIA_AFRIKA_JPO.z) > 7.5) {
      const spMed = (i % 6 === 1) ? 11 : ((i % 9 === 4) ? 5 : 3);
      addTree(s.x, s.z, spMed, (spMed === 3 ? 0.96 : 0.92) + ((i * 7) % 4) * 0.04);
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

  /* 3) 4 VERIFIED OSM JAKARTA NON-BRT BUS SHELTERS (Platform cleanly at y=0.60m ABOVE 0.488m road & 0.246m procedural sidewalk — ZERO slicing!) */
  for (const st of plan.busStops) {
    const fS = frame(st.x, st.z, 0);
    const d = st.faceDir; // +1 faces East toward road (west sidewalk), -1 faces West toward road (east sidewalk)
    const yPlat = 0.60;
    // Raised granite shelter platform proudly above Jl. Asia Afrika carriageway + yellow tactile boarding strip
    LMK.put(stoneLM,       box(fS, 0, 0, -0.15, 3.2, yPlat + 0.15, 12.6), fid);
    LMK.put(matTactileYel, box(fS, d * 1.38, 0, yPlat + 0.004, 0.32, 0.025, 11.8), fid);
    // 4 sculpted cantilevered curved steel portal ribs + tilted glass rain canopy (ZERO crude boxes!)
    for (const dz of [-5.2, -1.75, 1.75, 5.2]) {
      const pBase = new THREE.Vector3(st.x - d * 1.15, yPlat - 0.10, st.z + dz);
      const pTop  = new THREE.Vector3(st.x - d * 1.15, yPlat + 2.95, st.z + dz);
      const pTip  = new THREE.Vector3(st.x + d * 1.35, yPlat + 3.22, st.z + dz);
      LMK.put(matDarkSteel, strutBetween(pBase, pTop, 0.14, 0.14), fid);
      LMK.put(matDarkSteel, strutBetween(pTop, pTip, 0.12, 0.16), fid);
      LMK.put(matDarkSteel, tubeBetween(new THREE.Vector3(st.x - d * 1.15, yPlat + 2.35, st.z + dz), new THREE.Vector3(st.x + d * 0.35, yPlat + 3.10, st.z + dz), 0.04, 6), fid);
    }
    const gCan = new THREE.BoxGeometry(2.75, 0.08, 11.6);
    gCan.rotateZ(d * 0.10);
    gCan.translate(st.x + d * 0.10, yPlat + 3.14, st.z);
    LMK.put(matCyanGlass, (gCan.index ? gCan.toNonIndexed() : gCan), fid);
    LMK.put(matDarkSteel, box(fS, -d * 1.15, 0, yPlat + 2.92, 0.16, 0.18, 11.8), fid);
    // Back tempered-glass wind screen + stainless steel waiting bench + blue TransJakarta route totem pylon
    LMK.put(matCyanGlass, box(fS, -d * 1.05, 0, yPlat + 0.25, 0.08, 2.45, 9.6), fid);
    LMK.put(matGalvPole,  box(fS, -d * 0.55, 0, yPlat + 0.38, 0.52, 0.08, 6.2), fid);
    for (const bz of [-2.4, 0, 2.4]) LMK.put(matDarkSteel, box(fS, -d * 0.55, bz, yPlat, 0.42, 0.38, 0.10), fid);
    LMK.put(matBriBlue,   box(fS, d * 0.95, 5.8, yPlat - 0.10, 0.34, 3.25, 0.85), fid);
    LMK.put(matWarmAmber, box(fS, d * 0.10, 0, yPlat + 3.02, 0.18, 0.08, 10.6), fid);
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

  /* 6) SENAYAN CITY SOUTH RED HERRINGBONE BRICK SIDEWALK + TACTILE STRIP + FAN PALMS + HELICONIA + TENANT TOTEMS (1:1 SV May 2025 step_21_shot_4!)
        Raised cleanly to y=0.56m (+0.07m above 0.488m Jl. Asia Afrika asphalt & well clear of 0.246m procedural sidewalk — ZERO clipping!) */
  {
    LMK.put(matBrickRed,   box(frame(-3257.6, 4904.0, 0), 0, 0, -0.15, 3.4, 0.71, 86.0), fid);
    LMK.put(matTactileYel, box(frame(-3256.3, 4904.0, 0), 0, 0,  0.565, 0.28, 0.025, 82.0), fid);
    for (let z = 4862, ki = 0; z <= 4944; z += 4.2, ki++) {
      LMK.put(ki % 2 === 0 ? matKanstinBlk : matWhiteClean, box(frame(-3255.8, z, 0), 0, 0, 0.15, 0.28, 0.44, 4.18), fid);
    }
    for (let z = 4863, si = 0; z <= 4944; z += 4.2, si++) {
      if (Math.abs(z - 4878) < 7.2) continue; // open cleanly at Halte Senayan City shelter!
      const fScW = frame(-3260.0, z, 0);
      LMK.put(matAndesite, box(fScW, 0, 0, -0.15, 1.55, 1.05, 4.15), fid);
      LMK.put(matHedgeMed, box(fScW, 0, 0,  0.86, 1.25, 0.16, 4.05), fid);
      // 1:1 SV step_21_shot_4: Overflowing broad-leaf Heliconia + crimson Canna flowers foreground + plush clipped emerald hedge behind + compact Fan/Serdang Palms!
      addShrub(-3259.3, 0.94, z, si * 0.4, 2.05, 1.02, 3.15, 0.24, 0.62, 0.20, 'shrubPalm');
      addShrub(-3260.5, 0.96, z, 0.2,      1.95, 1.32, 3.25, 0.20, 0.54, 0.18, 'shrub');
      if (si % 2 === 1) {
        addShrub(-3259.1, 1.08, z + 0.5, si, 1.05, 0.62, 1.08, 0.94, 0.36, 0.18, 'shrubBloom');
      }
      if (si % 3 === 0) {
        addTree(-3259.8, z, 3, 0.66 + (si % 2) * 0.10); // compact 4-5m Fan/Serdang palms matching SV step_21_shot_4!
      }
    }
    // North Jl. Asia Afrika frontage beside Panin Tower & The Space (`z = 4708..4764`, 1:1 SV step_21_shot_1!): Royal Palms + dense tropical hedge!
    for (let z = 4712, ni = 0; z <= 4762; z += 6.2, ni++) {
      if (Math.abs(z - 4736) < 5.5 || Math.abs(z - 4751) < 5.5) continue; // clear of The Space & North driveway mouths!
      if (!roadIdx || roadIdx.minGroundEdgeClearance(-3258.5, z) >= 1.2) {
        LMK.put(matAndesite, box(frame(-3258.5, z, 0), 0, 0, -0.15, 1.6, 0.85, 5.4), fid);
        addShrub(-3258.5, 0.70, z, ni * 0.3, 1.35, 0.95, 2.8, 0.16, 0.48, 0.18, 'shrubPalm');
        if (ni % 2 === 0) addTree(-3259.0, z, 3, 0.96); // Royal Palms along The Space & Panin NE corner!
      }
    }
    // 2 south vertical chamfered tenant digital totems cleanly seated on raised sidewalk
    for (const tz of [4898.0, 4928.0]) {
      const fTot = frame(-3259.2, tz, 0);
      LMK.put(matAndesite,   box(fTot, 0, 0, -0.15, 0.95, 1.15, 1.65), fid);
      LMK.put(matDarkSteel,  box(fTot, 0, 0, 1.00, 0.46, 5.5, 1.42), fid);
      LMK.put(matWhiteClean, box(fTot, 0.22, 0, 1.95, 0.08, 4.1, 1.18), fid);
      LMK.put(matGalvPole,   box(fTot, 0, 0, 6.50, 0.52, 0.22, 1.50), fid);
    }
  }

  /* 7) SINGLE AUTHORITATIVE JL. SIMPRUG GOLF II WIDE GREEN BOULEVARD MEDIAN (Raised proudly above 0.302m service carriageways, `SAT-SC-04/05`!) */
  {
    const { xStart, xEnd, zAt, halfWidthAt } = SIMPRUG_MEDIAN_SPINE;
    const slopeAng = Math.atan2(zAt(xEnd) - zAt(xStart), xEnd - xStart);
    // Rounded stone bullnose end-caps + pastel floral parterre accent noses at West & East ends (clear of U-turn w566697287!)
    for (const [ex, dir] of [[xStart, -1], [xEnd, 1]]) {
      const ez = zAt(ex), hw = Math.min(4.6, halfWidthAt(ex));
      if (!roadIdx || roadIdx.minGroundEdgeClearance(ex, ez) >= 0.45) {
        LMK.put(matAndesite, cyl(ex, ez, -0.15, 0.62, hw, hw, 18), fid);
        LMK.put(matTurf,     cyl(ex, ez,  0.46, 0.10, hw - 0.55, hw - 0.55, 16), fid);
        addShrub(ex - dir * 1.2, 0.58, ez, 0, 1.85, 0.72, 1.95, 0.88, 0.46, 0.58, 'shrubBloom');
      }
    }
    for (let x = xStart + 3.0, idx = 0; x <= xEnd - 3.0; x += 5.5, idx++) {
      const mz = zAt(x);
      let hw = halfWidthAt(x);
      if (roadIdx) {
        const clr = roadIdx.minGroundEdgeClearance(x, mz);
        if (clr < 0.85) continue;
        hw = Math.min(hw, clr - 0.35);
      }
      const fSg = frame(x, mz, slopeAng);
      const isBlk = (idx % 2) === 0;
      LMK.put(isBlk ? matKanstinBlk : matWhiteClean, box(fSg, 0, -hw, 0.08, 5.48, 0.44, 0.28), fid);
      LMK.put(isBlk ? matKanstinBlk : matWhiteClean, box(fSg, 0,  hw, 0.08, 5.48, 0.44, 0.28), fid);
      LMK.put(matTurf, box(fSg, 0, 0, 0.08, 5.48, 0.40, Math.max(1.2, hw * 2 - 0.45)), fid);
      // Formal transverse granite divider bands every 33 m matching `SAT-SC-05` median beds!
      if (idx % 6 === 0) {
        LMK.put(matAndesite, box(fSg, 0, 0, 0.44, 0.85, 0.08, hw * 2 - 0.30), fid);
      }
      // Lush organic multi-strata tropical hedge ribbons (real foliage clusters, zero boxy soap bars!)
      const hedgeOff = Math.max(0.85, hw - 1.15);
      addShrub(x, 0.50, mz - hedgeOff, slopeAng, 2.85, 0.78, 1.25, 0.17, 0.48, 0.18, 'shrub');
      addShrub(x, 0.50, mz + hedgeOff, slopeAng, 2.85, 0.78, 1.25, 0.17, 0.48, 0.18, 'shrub');
      if (idx % 3 === 1) {
        // Central circular stone planter ring with pastel tropical flowering beds (`shrubBloom`)
        LMK.put(matAndesite,   cyl(x, mz, 0.46, 0.28, 1.55, 1.48, 14), fid);
        LMK.put(matHedgeDarkM, cyl(x, mz, 0.68, 0.22, 1.25, 1.15, 12), fid);
        addShrub(x, 0.84, mz, slopeAng, 1.65, 0.68, 1.55, idx % 6 === 1 ? 0.90 : 0.88, idx % 6 === 1 ? 0.56 : 0.74, idx % 6 === 1 ? 0.66 : 0.42, 'shrubBloom');
      }
      if (Math.abs(x + 3380) < 3.5) {
        // Verified low ribbed concrete ventilation/utility pavilion in median
        LMK.put(matAndesite,   box(fSg, 0, 0, 0.46, 4.8, 1.15, 2.2), fid);
        LMK.put(matWhiteClean, box(fSg, 0, 0, 1.60, 5.2, 0.22, 2.5), fid);
      } else {
        // Lush continuous Jakarta boulevard canopy: compact Ketapang Kencana (`sp=11`) & Royal Palms (`sp=3`) (`SAT-SC-04/05`!)
        if (idx % 2 === 0) {
          const spM = (idx % 4 === 0) ? 11 : 3;
          addTree(x, mz + ((idx % 4 === 0) ? -0.65 : 0.65), spM, spM === 11 ? 0.94 : 1.04);
        }
        // Double-arm galvanized boulevard PJU streetlamps every ~22 m
        if (idx % 4 === 1) {
          putAsiaAfrikaPju(x, mz, true, 1);
        }
      }
    }
  }

  /* 8) VERIFIED ROAD MARKINGS: ZEBRA CROSSWALKS, YELLOW BOX JUNCTIONS & LANE ARROWS (Exact ROADCLS datum: primary=0.502m, service=0.316m!) */
  {
    // A) Jl. Asia Afrika verified zebra crosswalks (proud +0.014m above 0.488m primary asphalt!)
    for (const [zc, medX] of [[4722.0, -3239.0], [4784.0, -3239.0], [4834.0, -3239.5], [4938.0, -3240.0]]) {
      for (let sx = medX - 11.5; sx <= medX + 11.5; sx += 2.2) {
        if (Math.abs(sx - medX) < 2.2) continue;
        LMK.put(matMarkWhite, box(frame(sx, zc, 0), 0, 0, 0.500, 1.15, 0.018, 4.4), fid);
      }
    }
    // B) Jl. Simprug Golf II zebra crosswalks (proud +0.014m above 0.302m service asphalt, strictly inside 3.5 m carriageway!)
    for (const [xc, zN, zS] of [[-3266.0, 4949.1, 4968.3], [-3444.0, 4938.5, 4964.2]]) {
      for (const zL of [zN, zS]) {
        for (let dz = -1.35; dz <= 1.36; dz += 0.90) {
          if (roadIdx && roadIdx.minGroundEdgeClearance(xc, zL + dz) > 0.12) continue;
          LMK.put(matMarkWhite, box(frame(xc, zL + dz, 0), 0, 0, 0.314, 3.2, 0.018, 0.46), fid);
        }
      }
    }
    // C) Yellow Box Junctions (`Kotak Kuning`, verified `SAT-SC-03` & `SAT-SC-04` at exact primary road height 0.500m!)
    for (const [bx, bz, bw, bd] of [[-3248.5, 4748.0, 6.4, 9.2], [-3240.5, 4958.0, 14.0, 14.0]]) {
      const fYb = frame(bx, bz, 0);
      LMK.put(matYellowBox, box(fYb, 0, -bd * 0.5, 0.500, bw, 0.018, 0.34), fid);
      LMK.put(matYellowBox, box(fYb, 0,  bd * 0.5, 0.500, bw, 0.018, 0.34), fid);
      LMK.put(matYellowBox, box(fYb, -bw * 0.5, 0, 0.500, 0.34, 0.018, bd), fid);
      LMK.put(matYellowBox, box(fYb,  bw * 0.5, 0, 0.500, 0.34, 0.018, bd), fid);
      const diagL = Math.hypot(bw, bd) - 0.6;
      const diagA = Math.atan2(bd, bw);
      LMK.put(matYellowBox, box(frame(bx, bz,  diagA), 0, 0, 0.500, diagL, 0.018, 0.30), fid);
      LMK.put(matYellowBox, box(frame(bx, bz, -diagA), 0, 0, 0.500, diagL, 0.018, 0.30), fid);
    }
    // D) Directional lane dashes on Jl. Asia Afrika are already painted cleanly by roads.js shader.
    //    Keep clean white dashed centerlines strictly inside Jl. Simprug Golf II (`w116831390` & `w566697283`, 3.5 m wide) west of U-turn `w566697287`.
    for (let x = -3466; x <= -3286; x += 11.0) {
      const t = (x - (-3474.0)) / ((-3286.0) - (-3474.0));
      const zN = 4936.5 + t * 11.5;
      const zS = 4964.2 + t * 4.0;
      for (const lz of [zN, zS]) {
        if (roadIdx && roadIdx.minGroundEdgeClearance(x, lz) > 0.12) continue;
        LMK.put(matMarkWhite, box(frame(x, lz, 0.045), 0, 0, 0.314, 3.6, 0.018, 0.16), fid);
      }
    }
    // E) Pair of red-orange water barriers guarding the south nose of Jl. Asia Afrika narrow median (VERIFIED May 2025 SV `final_step_43.png`!)
    for (const [wx, wz] of [[-3240.0, 4945.6], [-3240.0, 4948.0]]) {
      if (!roadIdx || roadIdx.minGroundEdgeClearance(wx, wz) >= 0.25) {
        const fWb = frame(wx, wz, 0);
        LMK.put(matBriOrange,  box(fWb, 0, 0, 0.36, 0.56, 0.78, 1.38), fid);
        LMK.put(matWhiteClean, box(fWb, 0, 0, 0.88, 0.58, 0.10, 1.32), fid);
      }
    }
  }

  /* 9) SENAYAN CITY SOUTH PROMENADE STRIP, MULTI-TIERED GARDEN BUFFER, DIRECTORY TOTEMS, SW VALET LOT & BLUEBIRD TAXI STAGING
        (1:1 VERIFIED May 2025 SV `step_103.png`, `step_101.png`, `step_55_shot_1/2`, `step_71_shot_1/2` & Satellite `step_49_shot_1`!)
        Eliminates the entire barren empty strip between South Valet (`w1503119106/108`) and Jl. Simprug Golf II (`w116831390`)! */
  {
    const matTaxiBlue = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2682d6, roughness: 0.26, metalness: 0.44 }), 'aaTxBl', { scale: 0.32, wetK: 0.12 });
    const matCarBlkS  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.26, metalness: 0.58 }), 'aaCrBk', { scale: 0.32, wetK: 0.12 });
    const matCarSlvS  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.28, metalness: 0.62 }), 'aaCrSl', { scale: 0.32, wetK: 0.12 });
    const matConeLime = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x9bd62e, roughness: 0.46, metalness: 0.04 }), 'aaCnLm', { scale: 0.40, wetK: 0.16 });
    const matVentWood = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x8a643c, roughness: 0.62, metalness: 0.08 }), 'aaVnWd', { scale: 0.40, wetK: 0.22 });

    const putSimpleCar = (px, pz, yaw, bodyMat) => {
      const fc = frame(px, pz, yaw);
      LMK.put(matDarkSteel, box(fc, 0, 0, 0.28, 4.35, 0.40, 1.76), fid);
      LMK.put(bodyMat,      box(fc, 0, 0, 0.56, 4.28, 0.52, 1.72), fid);
      LMK.put(bodyMat,      box(fc, -0.20, 0, 1.06, 2.25, 0.48, 1.52), fid);
      LMK.put(matCyanGlass, box(fc, -0.18, 0, 1.08, 2.34, 0.36, 1.56), fid);
    };

    // Diagonal geometry spanning smoothly between South Valet lane (`w645540752` / `w1503119103`) and Jl. Simprug Golf II (`w116831390`)!
    const x0S = -3448.0, x1S = -3286.0;
    const zValetAt = (x) => 4920.6 + ((x - x0S) / (x1S - x0S)) * 6.4;
    const zRoadAt  = (x) => 4937.8 + ((x - x0S) / (x1S - x0S)) * 10.6;
    const stripAng = Math.atan2(4948.4 - 4937.8, x1S - x0S); // exact parallel slant to Jl. Simprug Golf II!

    for (let x = x0S + 2.5, si = 0; x <= x1S - 2.5; x += 4.6, si++) {
      const zV = zValetAt(x);
      const zR = zRoadAt(x);
      const zSw = zR - 4.05;     // 2.9 m wide reddish-terracotta brick sidewalk (`step_103.png`!)
      const zCurb = zR - 2.52;   // alternating black-and-white painted concrete street curb (`step_103.png`!)
      const zLoBed = zR - 6.35;  // lower feathery grass + Heliconia + crimson bloom planting bed (`step_101.png`!)
      const zHiWall = zR - 8.45; // upper dark split-face stone retaining wall + red/green hedges + Fan Palms (`step_103.png`!)
      const zBol = zV + 2.55;    // valet lane outer orange-white flexible bollard line (`step_71_shot_2.png`!)

      // 1) Black-and-white painted street curb + wide reddish-terracotta brick sidewalk (`yTop = 0.46m` cleanly above 0.302m service road!)
      if (!roadIdx || roadIdx.minGroundEdgeClearance(x, zSw) >= 0.45) {
        const fSw = frame(x, zSw, stripAng);
        LMK.put(matBrickRed, box(fSw, 0, 0, -0.15, 4.65, 0.59, 2.95), fid);
        LMK.put(si % 2 === 0 ? matKanstinBlk : matWhiteClean, box(frame(x, zCurb, stripAng), 0, 0, -0.15, 4.65, 0.63, 0.32), fid);
        // Signature neon lime-green traffic cones spaced along Jl. Simprug Golf II outer curb (`step_103.png` & `step_55_shot_2.png`!)
        if (si % 3 === 1) {
          LMK.put(matConeLime, cyl(x, zCurb + 0.55, 0.30, 0.68, 0.16, 0.04, 8), fid);
        }
      }

      // 2) Lower tropical garden bed (feathery groundcover + broad-leaf Heliconia + crimson Canna blooms, `step_101.png`!)
      if (!roadIdx || roadIdx.minGroundEdgeClearance(x, zLoBed) >= 0.55) {
        const fLo = frame(x, zLoBed, stripAng);
        LMK.put(matAndesite, box(fLo, 0, 0, -0.15, 4.68, 0.68, 2.25), fid);
        LMK.put(matHedgeMed, box(fLo, 0, 0,  0.50, 4.58, 0.14, 1.95), fid);
        addShrub(x, 0.60, zLoBed + 0.35, stripAng, 2.95, 0.72, 1.65, 0.24, 0.58, 0.19, 'shrub');
        addShrub(x, 0.64, zLoBed - 0.35, stripAng + 0.3, 2.65, 1.05, 1.85, 0.22, 0.62, 0.20, 'shrubPalm');
        if (si % 2 === 0) {
          addShrub(x + 0.6, 0.78, zLoBed - 0.25, si, 1.15, 0.64, 1.15, 0.94, 0.36, 0.18, 'shrubBloom');
        }
      }

      // 3) Upper dark split-face stone retaining planter terrace (`yTop = 0.90 m`) + red/green hedges + Fan Palms & compact Ketapang (`step_103.png`!)
      if (!roadIdx || roadIdx.minGroundEdgeClearance(x, zHiWall) >= 0.65) {
        const wHi = Math.max(2.2, (zLoBed - 1.1) - (zV + 2.8));
        const zHiMid = (zLoBed - 1.1 + zV + 2.8) * 0.5;
        const fHi = frame(x, zHiMid, stripAng);
        LMK.put(matAndesite,  box(fHi, 0, 0, -0.15, 4.68, 1.05, wHi), fid);
        LMK.put(stoneLM,      box(fHi, 0, wHi * 0.5 - 0.12, 0.88, 4.70, 0.08, 0.28), fid);
        LMK.put(matHedgeDarkM, box(fHi, 0, 0, 0.86, 4.55, 0.16, Math.max(1.5, wHi - 0.45)), fid);
        // Alternating clipped emerald & reddish Pucuk Merah hedges (`step_103.png`!)
        addShrub(x, 0.96, zHiMid, stripAng, 3.15, 0.98, Math.min(2.6, wHi * 0.75), si % 3 === 1 ? 0.42 : 0.19, si % 3 === 1 ? 0.25 : 0.52, si % 3 === 1 ? 0.17 : 0.18, si % 3 === 1 ? 'shrubPucuk' : 'shrub');
        // Compact Fan Palms (`Livistona`, sp=3) & trimmed ornamental shade trees (`ketapang_tier`, sp=11) strictly clear of canopies & roads!
        if (si % 3 === 1 && Math.abs(x + 3384) > 3.5 && Math.abs(x + 3350) > 3.5 && Math.abs(x + 3416) > 3.5 && Math.abs(x + 3312) > 3.5) {
          addTree(x, zHiMid, (si % 6 === 1) ? 3 : 11, (si % 6 === 1) ? 0.68 : 0.74);
        }
      }

      // 4) Valet driveway outer orange-white flexible safety bollards (`step_71_shot_1/2`!)
      if (x <= -3322 && (!roadIdx || roadIdx.minGroundEdgeClearance(x, zBol) >= 0.45)) {
        LMK.put(matBriOrange,  cyl(x, zBol, 0.24, 0.84, 0.055, 0.048, 8), fid);
        LMK.put(matWhiteClean, cyl(x, zBol, 0.82, 0.14, 0.056, 0.054, 8), fid);
      }

      // 5) Yellow litter bins & black directional pedestrian bollards along brick sidewalk (`step_103.png` & `step_55_shot_1.png`!)
      if (si % 6 === 2 && (!roadIdx || roadIdx.minGroundEdgeClearance(x, zSw - 1.15) >= 0.55)) {
        LMK.put(matTactileYel, cyl(x, zSw - 1.15, 0.42, 0.76, 0.20, 0.22, 10), fid);
        LMK.put(matDarkSteel,  box(frame(x - 1.1, zSw - 1.25, stripAng), 0, 0, 0.42, 0.24, 1.65, 0.24), fid);
      }
    }

    // 6) 4 Tall Illuminated Dark-Blue & Silver Architectural Senayan City Directory Totems (`step_103.png` & `step_71_shot_1.png`!)
    for (const tx of [-3416.0, -3384.0, -3350.0, -3312.0]) {
      const tz = zRoadAt(tx) - 7.8;
      if (!roadIdx || roadIdx.minGroundEdgeClearance(tx, tz) >= 0.90) {
        const fDir = frame(tx, tz, stripAng);
        LMK.put(matAndesite,   box(fDir, 0, 0, -0.15, 1.95, 1.35, 0.95), fid);
        LMK.put(matDarkSteel,  box(fDir, 0, 0,  1.20, 1.72, 6.20, 0.52), fid);
        LMK.put(matBriBlue,    box(fDir, 0,  0.25, 2.35, 1.48, 4.65, 0.08), fid);
        LMK.put(matBriBlue,    box(fDir, 0, -0.25, 2.35, 1.48, 4.65, 0.08), fid);
        LMK.put(matBriOrange,  box(fDir, 0,  0.29, 3.85, 1.22, 0.55, 0.06), fid); // curved orange swoosh accent (`step_103.png`!)
        LMK.put(matBriOrange,  box(fDir, 0, -0.29, 3.85, 1.22, 0.55, 0.06), fid);
        LMK.put(matGalvPole,   box(fDir, 0,  0.00, 1.22, 1.76, 1.12, 0.58), fid); // silver leaf-etched skirt
        LMK.put(matWarmAmber,  box(fDir, 0,  0.00, 7.36, 1.74, 0.14, 0.56), fid);
      }
    }
    // 7) Low Dark Split-Face Stone & Brown Horizontal Louvered Utility Ventilation Enclosures (`step_103.png` & `step_55_shot_1.png`!)
    for (const vx of [-3366.0, -3328.0]) {
      const vz = zRoadAt(vx) - 6.45;
      if (!roadIdx || roadIdx.minGroundEdgeClearance(vx, vz) >= 0.70) {
        const fVt = frame(vx, vz, stripAng);
        LMK.put(matDarkSteel, box(fVt, 0, 0, -0.15, 3.45, 1.78, 1.45), fid);
        LMK.put(stoneLM,      box(fVt, 0, 0,  1.62, 3.65, 0.16, 1.62), fid);
        LMK.put(matVentWood,  box(fVt, 0, 0.72, 0.65, 2.75, 0.78, 0.12), fid);
      }
    }

    // 8) Signature Sky-Blue Bluebird Taxi Staging Queue (`Pangkalan Resmi BB SenCy`, 1:1 May 2025 `step_55_shot_2.png` & `step_49_shot_1.png`!)
    for (let k = 0; k < 8; k++) {
      const tx = -3398.0 + k * 7.8;
      const tz = SIMPRUG_MEDIAN_SPINE.zAt(tx) - SIMPRUG_MEDIAN_SPINE.halfWidthAt(tx) + 0.55;
      if (!roadIdx || roadIdx.minGroundEdgeClearance(tx, tz) >= 0.40) {
        putSimpleCar(tx, tz, stripAng, matTaxiBlue);
      }
    }

    // 9) Populated South-West Valet Surface Parking Lot (`x = -3446..-3424, z = 4896..4906`, strictly clear of w1503132945 driveway at z=4911!)
    const swCars = [matCarBlkS, matCarSlvS, matWhiteClean, matCarBlkS, matTaxiBlue];
    for (let rz = 4898.5, ri = 0; rz <= 4905.5; rz += 5.4, ri++) {
      for (let rx = -3445.5, ci = 0; rx <= -3424.5; rx += 3.2, ci++) {
        if (roadIdx && roadIdx.minGroundEdgeClearance(rx, rz) < 0.70) continue;
        LMK.put(matMarkWhite, box(frame(rx + 1.6, rz, 0), 0, 0, 0.314, 0.10, 0.018, 4.2), fid);
        LMK.put(stoneLM,      box(frame(rx, rz - 1.75, 0), 0, 0, 0.28, 1.65, 0.14, 0.22), fid);
        if (ci === 3 && ri === 0) {
          LMK.put(matAndesite, box(frame(rx, rz, 0), 0, 0, -0.15, 2.6, 0.56, 4.2), fid);
          LMK.put(matHedgeMed, box(frame(rx, rz, 0), 0, 0,  0.40, 2.1, 0.14, 3.6), fid);
          addShrub(rx, 0.52, rz, 0, 1.9, 0.85, 2.8, 0.20, 0.54, 0.19, 'shrub');
          putOrnate4GlobeLamp(rx, rz + 1.6);
        } else if ((ri * 7 + ci * 5) % 4 !== 0) {
          putSimpleCar(rx, rz, Math.PI * 0.5, swCars[(ri + ci) % swCars.length]);
        }
      }
    }
  }

  /* 10) SENAYAN CITY SE CORNER LANDSCAPED GARDEN (`x=-3286..-3260, z=4928..4946`), EASTERN TEARDROP MEDIAN ISLAND
        (`x=-3275..-3256, z=4951..4966`, 1:1 VERIFIED May 2025 SV `final_step_43.png` & z20 Satellite!) & NW FOUNTAIN POCKET BED */
  {
    const ftnX = -3273.8, ftnZ = 4917.8;

    // A) Continuous SE corner terracotta brick sidewalk + B/W kanstin curb joining Section 9 (-3286) seamlessly to Jl. Asia Afrika (-3258.5)
    for (let x = -3284.2, si = 0; x <= -3259.2; x += 3.6, si++) {
      const t = (x - (-3286.0)) / ((-3258.0) - (-3286.0));
      const zR = 4948.4 + t * 1.1;
      const zSw = zR - 3.65;
      const zCurb = zR - 2.25;
      if (!roadIdx || roadIdx.minGroundEdgeClearance(x, zSw) >= 0.42) {
        LMK.put(matBrickRed, box(frame(x, zSw, 0.03), 0, 0, -0.15, 3.68, 0.59, 2.70), fid);
        LMK.put(si % 2 === 0 ? matKanstinBlk : matWhiteClean, box(frame(x, zCurb, 0.03), 0, 0, -0.15, 3.68, 0.63, 0.30), fid);
      }
    }

    // B) SE Corner Multi-Tiered Tropical Garden Pad (covers raw bare ground & faint procedural ground grid cleanly inside roundabout + street bounds!)
    for (let gx = -3284.5; gx <= -3261.0; gx += 3.35) {
      for (let gz = 4928.8; gz <= 4943.6; gz += 2.95) {
        if (Math.hypot(gx - ftnX, gz - ftnZ) < 12.65) continue;
        if (roadIdx && roadIdx.minGroundEdgeClearance(gx, gz) < 0.50) continue;
        // Raised manicured garden terrace (`yTop = 0.42m`) cleanly above ground plane
        LMK.put(matTurf, box(frame(gx, gz, 0.02), 0, 0, -0.15, 3.48, 0.57, 3.08), fid);
      }
    }

    // Andesite perimeter retaining border along south & east edges of SE corner garden
    for (let x = -3284.0; x <= -3261.2; x += 3.8) {
      const zEd = 4943.6 + ((x + 3284.0) / 23.0) * 0.6;
      if (!roadIdx || roadIdx.minGroundEdgeClearance(x, zEd) >= 0.55) {
        LMK.put(matAndesite, box(frame(x, zEd, 0.02), 0, 0, -0.15, 3.86, 0.68, 0.42), fid);
        LMK.put(stoneLM,     box(frame(x, zEd, 0.02), 0, 0,  0.51, 3.88, 0.07, 0.48), fid);
      }
    }
    for (let z = 4929.5; z <= 4943.5; z += 3.5) {
      if (Math.hypot(-3260.8 - ftnX, z - ftnZ) < 12.6) continue;
      if (!roadIdx || roadIdx.minGroundEdgeClearance(-3260.8, z) >= 0.55) {
        LMK.put(matAndesite, box(frame(-3260.8, z, 0), 0, 0, -0.15, 0.42, 0.68, 3.56), fid);
        LMK.put(stoneLM,     box(frame(-3260.8, z, 0), 0, 0,  0.51, 0.48, 0.07, 3.58), fid);
      }
    }

    // Curved diagonal sandstone stepping walkway linking SE corner sidewalk (`-3262.0, 4942.5`) to Fountain Plaza edge (`-3269.0, 4930.5`)
    for (let k = 0; k <= 7; k++) {
      const u = k / 7;
      const px = -3262.2 + u * (-3269.2 - (-3262.2));
      const pz = 4942.2 + u * (4930.8 - 4942.2);
      if (Math.hypot(px - ftnX, pz - ftnZ) < 12.6) continue;
      if (roadIdx && roadIdx.minGroundEdgeClearance(px, pz) < 0.50) continue;
      const fWk = frame(px, pz, Math.atan2(4930.8 - 4942.2, -3269.2 - (-3262.2)));
      LMK.put(stoneLM, box(fWk, 0, 0, 0.36, 1.55, 0.14, 2.25), fid);
      if (k === 2 || k === 5) {
        // Low warm architectural path bollard light
        LMK.put(matDarkSteel, cyl(px + 1.25, pz + 0.45, 0.38, 0.62, 0.075, 0.075, 8), fid);
        LMK.put(matWarmAmber, cyl(px + 1.25, pz + 0.45, 0.92, 0.14, 0.068, 0.068, 8), fid);
      }
    }

    // Lush layered tropical planting across SE corner garden: Heliconia outer ribbon + Pucuk Merah + emerald hedges + crimson blooms
    const seGardenBeds = [
      // South frontage Heliconia & crimson Canna ribbon
      [-3282.5, 4942.2, 2.8, 0.95, 1.8, 'shrubPalm'],  [-3279.0, 4942.4, 2.6, 0.78, 1.7, 'shrub'],
      [-3275.5, 4942.6, 2.8, 1.02, 1.8, 'shrubPalm'],  [-3272.0, 4942.7, 2.4, 0.80, 1.6, 'shrubPucuk'],
      [-3268.5, 4942.8, 2.7, 0.96, 1.8, 'shrubPalm'],  [-3265.0, 4942.9, 2.4, 0.76, 1.6, 'shrub'],
      [-3280.8, 4942.6, 1.25, 0.66, 1.25, 'shrubBloom'], [-3273.8, 4942.9, 1.30, 0.68, 1.30, 'shrubBloom'],
      [-3266.8, 4943.0, 1.25, 0.66, 1.25, 'shrubBloom'],
      // Mid-tier sculpted tropical beds flanking the diagonal stone link & vent plinth
      [-3282.2, 4937.2, 2.9, 1.08, 2.2, 'shrub'],      [-3278.5, 4935.5, 2.6, 0.92, 2.0, 'shrubPucuk'],
      [-3272.2, 4938.2, 2.8, 1.04, 2.1, 'shrubPalm'],  [-3263.4, 4936.5, 2.4, 0.95, 2.2, 'shrubPalm'],
      [-3262.8, 4932.6, 2.3, 0.86, 2.0, 'shrubPucuk'], [-3276.0, 4939.2, 1.35, 0.70, 1.35, 'shrubBloom'],
      // Inner arc hugging the south side of the fountain roundabout
      [-3282.8, 4932.0, 2.5, 0.88, 1.9, 'shrubPalm'],  [-3277.8, 4931.6, 2.4, 0.82, 1.7, 'shrub'],
      [-3273.5, 4931.4, 2.4, 0.86, 1.7, 'shrubPalm'],
    ];
    for (let bi = 0; bi < seGardenBeds.length; bi++) {
      const [bx, bz, bw, bh, bd, kind] = seGardenBeds[bi];
      if (Math.hypot(bx - ftnX, bz - ftnZ) < 12.6) continue;
      if (roadIdx && roadIdx.minGroundEdgeClearance(bx, bz) < 0.60) continue;
      const cr = kind === 'shrubBloom' ? 0.94 : kind === 'shrubPucuk' ? 0.44 : 0.21;
      const cg = kind === 'shrubBloom' ? 0.36 : kind === 'shrubPucuk' ? 0.24 : 0.58;
      const cb = kind === 'shrubBloom' ? 0.20 : 0.19;
      addShrub(bx, 0.44, bz, bi * 0.45, bw, bh, bd, cr, cg, cb, kind);
    }

    // Curated ornamental palm & Ketapang Kencana cluster inside SE corner garden (strict road + fountain + building clearance!)
    const seCornerTrees = [
      [-3281.5, 4935.8, 11, 0.82],
      [-3276.2, 4934.0,  3, 0.84],
      [-3271.2, 4939.8, 11, 0.78],
      [-3263.8, 4934.6,  3, 0.82],
      [-3266.2, 4940.2,  3, 0.76],
    ];
    for (const [tx, tz, sp, sc] of seCornerTrees) {
      if (Math.hypot(tx - ftnX, tz - ftnZ) < 13.0) continue;
      if (roadIdx && roadIdx.minGroundEdgeClearance(tx, tz) < 1.35) continue;
      addTree(tx, tz, sp, sc);
    }

    // Low concrete ventilation plinth with dark steel louvers & warm landscape uplights (`-3277.0, 4938.2`)
    if (!roadIdx || roadIdx.minGroundEdgeClearance(-3277.0, 4938.2) >= 1.2) {
      const fPl = frame(-3277.0, 4938.2, 0.03);
      LMK.put(matAndesite,  box(fPl, 0, 0, -0.15, 3.2, 1.45, 1.55), fid);
      LMK.put(stoneLM,      box(fPl, 0, 0,  1.28, 3.4, 0.14, 1.72), fid);
      LMK.put(matDarkSteel, box(fPl, 0, 0.78, 0.58, 2.55, 0.62, 0.10), fid);
      LMK.put(matWarmAmber, box(fPl, 0, 0.80, 1.24, 2.75, 0.06, 0.06), fid);
    }

    // 3 Signature Royal-Blue Senayan City Street Banner Poles along SE south sidewalk (May 2025 SV!)
    for (const bx of [-3281.2, -3272.2, -3263.4]) {
      const bz = 4944.4;
      if (!roadIdx || roadIdx.minGroundEdgeClearance(bx, bz) >= 0.70) {
        const fBp = frame(bx, bz, 0.03);
        LMK.put(matDarkSteel, cyl(bx, bz, -0.15, 5.60, 0.08, 0.06, 8), fid);
        LMK.put(matDarkSteel, box(fBp, 0, 0, 4.95, 1.48, 0.06, 0.06), fid);
        LMK.put(matDarkSteel, box(fBp, 0, 0, 3.15, 1.48, 0.06, 0.06), fid);
        LMK.put(matBriBlue,   box(fBp, -0.44, 0, 4.05, 0.58, 1.72, 0.04), fid);
        LMK.put(matBriBlue,   box(fBp,  0.44, 0, 4.05, 0.58, 1.72, 0.04), fid);
        LMK.put(matWarmAmber, box(fBp,  0.00, 0, 5.48, 0.18, 0.10, 0.18), fid);
      }
    }

    // SE Corner Illuminated Senayan City Monolith Totem angled toward Jl. Asia Afrika x Simprug Golf II (`-3261.8, 4941.6`)
    if (!roadIdx || roadIdx.minGroundEdgeClearance(-3261.8, 4941.6) >= 1.1) {
      const fSeT = frame(-3261.8, 4941.6, -0.78);
      LMK.put(matAndesite,  box(fSeT, 0, 0, -0.15, 2.05, 1.05, 1.10), fid);
      LMK.put(matDarkSteel, box(fSeT, 0, 0,  0.90, 1.78, 5.85, 0.54), fid);
      LMK.put(matBriBlue,   box(fSeT, 0,  0.26, 2.15, 1.52, 4.15, 0.08), fid);
      LMK.put(matBriBlue,   box(fSeT, 0, -0.26, 2.15, 1.52, 4.15, 0.08), fid);
      LMK.put(matWarmAmber, box(fSeT, 0,  0.30, 5.85, 1.48, 0.24, 0.06), fid);
      LMK.put(matWarmAmber, box(fSeT, 0, -0.30, 5.85, 1.48, 0.24, 0.06), fid);
    }

    // C) EASTERN TEARDROP MEDIAN ISLAND (`x=-3275.0..-3257.0, z=4951.6..4965.8`, east of U-turn `w566697287`)
    //    1:1 PHOTO-VERIFIED May 2025 SV `final_step_43.png`: brick-red teardrop paving, alternating B/W kanstin curb,
    //    iconic tall curved Senayan City tenant monolith totem, white sloped-roof guard booth, and west-half tropical palms/hedges!
    {
      const tdCenterZ = 4958.8;
      // 1) Brick-red paved teardrop deck cleanly covering bare ground & dark-grey procedural patch
      for (let tx = -3274.2; tx <= -3260.0; tx += 2.35) {
        const u = Math.max(0, (tx - (-3274.2)) / ((-3260.0) - (-3274.2)));
        const hw = 6.35 - u * 1.15; // gently tapers from 12.7m west to 10.4m before rounded east nose
        if (roadIdx && roadIdx.minGroundEdgeClearance(tx, tdCenterZ) < 0.80) continue;
        const maxHw = roadIdx ? Math.min(hw, roadIdx.minGroundEdgeClearance(tx, tdCenterZ) - 0.35) : hw;
        if (maxHw < 1.2) continue;
        const fTd = frame(tx, tdCenterZ, 0.02);
        LMK.put(matBrickRed, box(fTd, 0, 0, -0.15, 2.48, 0.59, maxHw * 2.0), fid);
        const isBlk = (Math.round((tx + 3275) / 2.35) % 2) === 0;
        LMK.put(isBlk ? matKanstinBlk : matWhiteClean, box(fTd, 0, -maxHw, -0.15, 2.48, 0.65, 0.30), fid);
        LMK.put(isBlk ? matKanstinBlk : matWhiteClean, box(fTd, 0,  maxHw, -0.15, 2.48, 0.65, 0.30), fid);
      }
      // Rounded semicircular east teardrop nose (`center = (-3261.2, 4958.8)`, radius `4.85 m`, reaching `x = -3256.35`)
      if (!roadIdx || roadIdx.minGroundEdgeClearance(-3261.2, tdCenterZ) >= 4.2) {
        const rNose = 4.65;
        LMK.put(matBrickRed, cyl(-3261.2, tdCenterZ, -0.15, 0.59, rNose, rNose, 20), fid);
        for (let a = 0; a < 14; a++) {
          const ang = -Math.PI * 0.52 + (a / 13) * Math.PI * 1.04;
          const kx = -3261.2 + Math.cos(ang) * rNose;
          const kz = tdCenterZ + Math.sin(ang) * rNose;
          if (roadIdx && roadIdx.minGroundEdgeClearance(kx, kz) < 0.28) continue;
          LMK.put(a % 2 === 0 ? matKanstinBlk : matWhiteClean, box(frame(kx, kz, ang + Math.PI * 0.5), 0, 0, -0.15, 1.18, 0.65, 0.30), fid);
        }
      }
      // Rounded west cap bordering U-turn `w566697287`
      for (let dz = -5.6, ci = 0; dz <= 5.7; dz += 1.6, ci++) {
        if (roadIdx && roadIdx.minGroundEdgeClearance(-3274.4, tdCenterZ + dz) < 0.35) continue;
        LMK.put(ci % 2 === 0 ? matKanstinBlk : matWhiteClean, box(frame(-3274.4, tdCenterZ + dz, 0), 0, 0, -0.15, 0.30, 0.65, 1.62), fid);
      }

      // 2) Iconic Tall Curved Senayan City Tenant Monolith Totem (`-3260.4, 4958.8`, VERIFIED `final_step_43.png`!)
      if (!roadIdx || roadIdx.minGroundEdgeClearance(-3260.4, tdCenterZ) >= 1.2) {
        const fTot = frame(-3260.4, tdCenterZ, 0.10);
        // Dark concrete stepped plinth base
        LMK.put(matAndesite,  box(fTot, 0, 0, 0.40, 1.35, 0.72, 2.55), fid);
        // Brushed stainless-steel lower tenant pylon (`SENAYAN CITY XXI` / tenants)
        LMK.put(matGalvPole,  box(fTot, 0, 0, 1.10, 0.92, 4.15, 2.18), fid);
        for (const ty of [2.15, 3.15, 4.15]) {
          LMK.put(matDarkSteel, box(fTot, 0, 0, ty, 0.98, 0.08, 2.22), fid);
        }
        // Iconic dark-charcoal upper crown (`SENAYAN CITY` gold crest) + angled gold swoosh band
        LMK.put(matDarkSteel, box(fTot, 0, 0, 5.25, 0.96, 2.55, 2.22), fid);
        LMK.put(matWarmAmber, box(fTot, 0, 0, 5.18, 1.02, 0.22, 2.26), fid);
        LMK.put(matWarmAmber, box(fTot,  0.50, 0, 6.75, 0.06, 0.42, 1.48), fid);
        LMK.put(matWarmAmber, box(fTot, -0.50, 0, 6.75, 0.06, 0.42, 1.48), fid);
        LMK.put(matWarmAmber, box(fTot, 0, 0, 7.78, 0.98, 0.12, 2.24), fid);
      }

      // 3) White Sloped-Roof Traffic Police / Security Guard Booth (`Pos Polisi / Pos Satpam`, `-3265.2, 4956.4`, VERIFIED `final_step_43.png`!)
      if (!roadIdx || roadIdx.minGroundEdgeClearance(-3265.2, 4956.4) >= 1.2) {
        const fGb = frame(-3265.2, 4956.4, 0.04);
        // Raised concrete step + clean white structural booth walls
        LMK.put(stoneLM,       box(fGb, 0, 0, 0.40, 2.65, 0.20, 2.35), fid);
        LMK.put(matWhiteClean, box(fGb, 0, 0, 0.58, 2.35, 1.05, 2.05), fid);
        // Dark-framed recessed wrap-around observation glazing
        LMK.put(matDarkSteel,  box(fGb, 0, 0, 1.62, 2.32, 1.15, 2.02), fid);
        LMK.put(matCyanGlass,  box(fGb, 0, 0, 1.66, 2.36, 0.96, 1.82), fid);
        LMK.put(matCyanGlass,  box(fGb, 0, 0, 1.66, 2.12, 0.96, 2.06), fid);
        // Corner white structural mullions
        for (const [mx, mz] of [[-1.12, -0.96], [1.12, -0.96], [-1.12, 0.96], [1.12, 0.96]]) {
          LMK.put(matWhiteClean, box(fGb, mx, mz, 1.60, 0.18, 1.22, 0.18), fid);
        }
        // Signature overhanging sloped white roof canopy (`final_step_43.png`!)
        const fRf = frame(-3265.2, 4956.4, 0.04);
        LMK.put(matWhiteClean, box(fRf, 0, -0.10, 2.80, 2.95, 0.22, 2.68), fid);
        LMK.put(matDarkSteel,  box(fRf, 0, -0.10, 3.00, 2.86, 0.06, 2.58), fid);
        // Yellow-and-black corner safety bollards guarding the booth
        for (const [bx, bz] of [[-3263.5, 4955.0], [-3263.5, 4957.6], [-3266.8, 4955.0]]) {
          LMK.put(matKanstinBlk, cyl(bx, bz, 0.42, 0.78, 0.08, 0.08, 8), fid);
          LMK.put(matTactileYel, cyl(bx, bz, 0.90, 0.22, 0.085, 0.085, 8), fid);
        }
      }

      // 4) West-Half Raised Planted Tropical Bed inside Teardrop Island (`x=-3273.2..-3267.8, z=4953.8..4963.8`)
      if (!roadIdx || roadIdx.minGroundEdgeClearance(-3270.6, tdCenterZ) >= 1.5) {
        const fBed = frame(-3270.6, tdCenterZ, 0.02);
        LMK.put(matAndesite,  box(fBed, 0, 0, 0.42, 5.2, 0.34, 8.8), fid);
        LMK.put(matHedgeMed,  box(fBed, 0, 0, 0.72, 4.7, 0.12, 8.2), fid);
        addShrub(-3271.2, 0.80, 4956.2, 0.2, 2.6, 0.92, 2.4, 0.20, 0.56, 0.19, 'shrubPalm');
        addShrub(-3271.2, 0.80, 4961.4, 0.6, 2.6, 0.92, 2.4, 0.20, 0.56, 0.19, 'shrub');
        addShrub(-3269.2, 0.84, 4958.8, 0.9, 1.8, 0.72, 1.8, 0.92, 0.38, 0.22, 'shrubBloom');
        addShrub(-3265.2, 0.50, 4961.8, 0.4, 2.5, 0.82, 2.0, 0.19, 0.54, 0.18, 'shrub');
        if (!roadIdx || roadIdx.minGroundEdgeClearance(-3271.2, 4956.8) >= 1.45) addTree(-3271.2, 4956.8, 3, 0.78);
        if (!roadIdx || roadIdx.minGroundEdgeClearance(-3271.0, 4961.2) >= 1.45) addTree(-3271.0, 4961.2, 3, 0.76);
      }
    }

    // D) Compact Manicured Pocket Bed in NW Fountain Triangle (`x=-3282..-3276, z=4903..4908`) covering stray ground grid lines
    for (const [px, pz] of [[-3279.6, 4905.2], [-3277.6, 4906.8]]) {
      if (Math.hypot(px - ftnX, pz - ftnZ) < 12.2) continue;
      if (roadIdx && roadIdx.minGroundEdgeClearance(px, pz) < 0.65) continue;
      LMK.put(matAndesite, cyl(px, pz, -0.15, 0.60, 1.75, 1.65, 12), fid);
      LMK.put(matTurf,     cyl(px, pz,  0.42, 0.08, 1.50, 1.50, 12), fid);
      addShrub(px, 0.50, pz, px * 0.1, 2.1, 0.82, 2.1, 0.21, 0.58, 0.19, 'shrubPalm');
    }
  }

  return plan;
}
