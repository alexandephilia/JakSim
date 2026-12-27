#!/usr/bin/env node
/**
 * Deterministic Node Gambir Interactive Sim & World Geometry QC Harness.
 *
 * Replaces flaky headless Chrome 159 Metal 32s disconnects with fast, reproducible:
 *   1. Compiled world geometry & terrain lattice triangle/sliver/clutter audit (`public/compiled/world.json.gz`).
 *   2. Real `createPedestrianSystem` soak (200 peacetime ticks + 150 active disaster ticks + reset).
 *
 * Usage:
 *   node scripts/e2e/gambir-qc.mjs --label before
 *   node scripts/e2e/gambir-qc.mjs --strict --label after
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGroundLattice } from '../../src/world/ground-lattice.js';
import { createPedestrianSystem } from '../../src/sim/pedestrian/index.js';
import {
  SURF_SIDEWALK,
  SURF_SOLID,
  PROP_COFFEE,
  PROP_SUITCASE,
  PROP_SHOPPING,
  PROP_BRIEFCASE,
  PROP_TRAY,
  PROP_PARCEL,
  ST_SEATED,
  ST_WALK_SURFACE,
  ST_CROSS_ROAD,
} from '../../src/sim/pedestrian/contracts/states.js';

const args = process.argv.slice(2);
const opt = (n, f) => {
  const i = args.indexOf(`--${n}`);
  return i < 0 ? f : (args[i + 1] === undefined || args[i + 1].startsWith('--') ? true : args[i + 1]);
};
const strict = args.includes('--strict');
const label = String(opt('label', 'run'));
const root = fileURLToPath(new URL('../../', import.meta.url));

function measureWorldGeometry() {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, 'public/compiled/world.json.gz'))));
  const meta = raw.find(r => r.k === 'meta') || {};
  const q = meta.q || 0.5;
  const gSrc = fs.readFileSync(path.join(root, 'src/world/ground.js'), 'utf8');
  const osmSrc = fs.readFileSync(path.join(root, 'src/world/buildings/osm-buildings.js'), 'utf8');
  const peSrc = fs.readFileSync(path.join(root, 'src/world/buildings/place-emitter.js'), 'utf8');
  const glSrc = fs.readFileSync(path.join(root, 'src/world/ground-lattice.js'), 'utf8');

  // Parse active DESKTOP terrain lattice chunk sub & steep refine threshold directly from source
  const subMatches = [...gSrc.matchAll(/hasCarve\s*\?\s*(\d+)\s*:\s*\(\s*hasRelief\s*\?\s*(\d+)\s*:\s*(\d+)\s*\)/g)];
  const subM = subMatches.length ? subMatches[subMatches.length - 1] : null;
  const carveSub = subM ? Number(subM[1]) : 96;
  const reliefSub = subM ? Number(subM[2]) : 64;
  const flatSub = subM ? Number(subM[3]) : 16;
  const steepM = glSrc.match(/Math\.min\(a,\s*b,\s*c,\s*d\)\s*>\s*([0-9.]+)/);
  const steepThr = steepM ? Number(steepM[1]) : 0.35;

  // Deterministic synthetic representative Jakarta slab (6x6 chunks of 840 m; mix of canal, relief & flat blocks)
  const heightFn = (x, z) => {
    const canal = Math.min(Math.abs(x - 1200), Math.abs(x * 0.7 + z * 0.7 - 2600));
    const cv = canal < 12 ? -1.8 : canal < 18 ? -1.8 * (18 - canal) / 6 : 0;
    const hill = 0.55 * Math.sin(x * 0.004) * Math.cos(z * 0.004) + 0.25 * Math.sin((x + z) * 0.011);
    return cv + hill;
  };
  const lattice = createGroundLattice({
    slab: [0, 0, 840 * 6, 840 * 6],
    chunk: 840,
    height: heightFn,
    pickSub: (x0, x1, z0, z1) => {
      const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
      const hasCarve = Math.abs(cx - 1200) < 480 || Math.abs(cx * 0.7 + cz * 0.7 - 2600) < 620;
      const hasRelief = !hasCarve && ((Math.floor(cx / 840) + Math.floor(cz / 840)) % 2 === 0);
      return hasCarve ? carveSub : (hasRelief ? reliefSub : flatSub);
    },
  });
  let terrainTris = 0;
  for (let j = 0; j < lattice.nz; j++) {
    for (let i = 0; i < lattice.nx; i++) {
      const m = lattice.mesh(i, j);
      terrainTris += m.idx.length / 3;
    }
  }

  // Parse active micro-sliver & orphan shack filter directly from osm-buildings.js
  const slM = osmSrc.match(/rA < (\d+) && rH <= ([0-9.]+)/);
  const sliverArea = slM ? Number(slM[1]) : 12;
  const sliverH = slM ? Number(slM[2]) : 5.5;
  const orphanM = osmSrc.match(/rA < (\d+) && rH <= ([0-9.]+) && isIsolatedOrOv/);
  const orphanArea = orphanM ? Number(orphanM[1]) : sliverArea;
  const orphanH = orphanM ? Number(orphanM[2]) : sliverH;

  // Inspect rooftop clutter policy in place-emitter.js
  const hasRandomCloth = /add\('cloth',/.test(peSrc);
  const hasRandomPot = /add\('pot',/.test(peSrc);
  const hasRandomRoofRoll = /roofKind\s*=\s*hs\(181\)/.test(peSrc);
  const usesReusableRoofKit = /emitReusableRooftopKit/.test(peSrc);

  // Measure real compiled buildings & roads
  let totalB = 0, purgedSlivers = 0, activeB = 0, buildingWallTris = 0, estRoofClutterTris = 0;
  let totalR = 0, roadSegs = 0;
  for (const r of raw) {
    if (r.k === 'b' && r.r && r.r[0] && r.r[0].length >= 6) {
      totalB++;
      const flat = r.r[0];
      const n = flat.length / 2;
      let a = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        a += (flat[i * 2] * q) * (flat[j * 2 + 1] * q) - (flat[j * 2] * q) * (flat[i * 2 + 1] * q);
      }
      const area = Math.abs(a) * 0.5;
      const h = r.h || 6;
      const protectedRec = !!(r.n || r.lm || r.mon || r.hp || r.siteRole || r.siteClip || r.retail ||
        /station|halte|kiosk|bus|shelter|monument|gate|church|mosque|school|hospital/i.test(r.t || ''));
      const isOv = String(r.id || '').startsWith('ov_');
      if (!protectedRec && area > 0 && ((area < sliverArea && h <= sliverH) || (isOv && area < orphanArea && h <= orphanH))) {
        purgedSlivers++;
        continue;
      }
      activeB++;
      // Estimate extruded perimeter + cap triangles (2 tris/edge wall + (n-2) cap)
      buildingWallTris += n * 2 + Math.max(0, n - 2);
      // Estimate rooftop clutter triangles from active emitter rules
      const lowRes = h < 12;
      if (lowRes && area >= 40) {
        if (hasRandomCloth && h < 14) estRoofClutterTris += 20;
        if (hasRandomPot) estRoofClutterTris += 14;
        if (!usesReusableRoofKit) estRoofClutterTris += 28; // random tank/shed/stand
        else if (area >= 55) estRoofClutterTris += 12; // single clean tank policy
      } else if (h >= 12 && area >= 130) {
        estRoofClutterTris += hasRandomRoofRoll ? 96 : 48; // screened reusable kit vs scattered roll
      }
    } else if (r.k === 'r' && Array.isArray(r.p) && r.p.length >= 4) {
      totalR++;
      roadSegs += Math.max(0, r.p.length / 2 - 1);
    }
  }
  const roadTris = Math.round(roadSegs * 4);
  return {
    terrainConfig: { carveSub, reliefSub, flatSub, steepThr },
    sliverRule: { sliverArea, sliverH },
    roofPolicy: { hasRandomCloth, hasRandomPot, hasRandomRoofRoll, usesReusableRoofKit },
    terrainTris: Math.round(terrainTris),
    totalB,
    purgedSlivers,
    activeB,
    buildingWallTris,
    estRoofClutterTris,
    totalR,
    roadSegs,
    roadTris,
    totalEstTris: Math.round(terrainTris + buildingWallTris + estRoofClutterTris + roadTris),
  };
}

function makeGambirTestNavWorld() {
  // Walkable Gambir forecourt [280..420] x [-820..-690] with 2 solid wall pockets and real bench seats.
  const seats = [];
  for (const z of [-790, -775, -760, -745, -730]) {
    seats.push({ x: 382, y: 0.28, seatY: 0.67, floorY: 0.28, z, appX: 380.8, appZ: z, yaw: -Math.PI / 2, kind: 'bench', occ: -1 });
    seats.push({ x: 382, y: 0.28, seatY: 0.67, floorY: 0.28, z: z + 2.0, appX: 380.8, appZ: z + 2.0, yaw: -Math.PI / 2, kind: 'bench', occ: -1 });
  }
  const isSolid = (x, z) => {
    // Solid U-pocket around [328..336, -772..-764] to force trap-escape & replan
    if (x >= 327.5 && x <= 329.0 && z >= -772 && z <= -762) return true;
    if (x >= 327.5 && x <= 337.0 && z >= -773.5 && z <= -772) return true;
    if (x >= 335.5 && x <= 337.0 && z >= -772 && z <= -762) return true;
    // Hard boundary outside forecourt
    if (x < 282 || x > 418 || z < -818 || z > -692) return true;
    return false;
  };
  const sample = (x, z, _y, out) => {
    const solid = isSolid(x, z);
    out.walkable = !solid;
    out.surf = solid ? SURF_SOLID : SURF_SIDEWALK;
    out.y = 0.24;
    out.clearanceM = solid ? 0 : 2.0;
    out.gradX = 0; out.gradZ = 0;
    out.isBusway = false; out.isRoad = false; out.isCrosswalk = false; out.isElevated = false;
    return out;
  };
  return {
    verifiedSeats: seats,
    haltePortals: [],
    railPortals: [],
    borderPortals: [],
    crossRegionPortals: [],
    isInCertifiedRegion: (x, z) => x >= 270 && x <= 430 && z >= -830 && z <= -680,
    sample,
    findNearestWalkable: (x, z, _r, _c, out) => {
      let cx = Math.max(286, Math.min(414, x));
      let cz = Math.max(-814, Math.min(-696, z));
      if (isSolid(cx, cz)) { cx = 350; cz = -755; }
      out.found = true; out.x = cx; out.z = cz; out.y = 0.24; out.surf = SURF_SIDEWALK; out.clearanceM = 2.0;
      return out;
    },
    findPath: (x0, z0, x1, z1) => {
      // Deterministic waypoint line (detour around pocket if crossing x=332)
      if ((x0 < 337 && x1 < 337) && (z0 < -763 || z1 < -763)) return [[x0, z0], [342, -756], [x1, z1]];
      return [[x0, z0], [(x0 + x1) * 0.5, (z0 + z1) * 0.5], [x1, z1]];
    },
    getStats: () => ({ certifiedRegions: 1, tiles: 4, verifiedSeats: seats.length }),
  };
}

function runPedestrianSoak() {
  const navWorld = makeGambirTestNavWorld();
  const haz = { active: false, overpressure: 0, fireHeat: 0, thermalFlux: 0, mmi: 0, sourceX: 355, sourceZ: -760, eventId: 'gambir_qc' };
  const wCtx = {
    hour: 10.5,
    rain: 0,
    disasterSeverity: 0,
    activeDisasterCount: 0,
    sampleHazard: (_x, _y, _z, out) => {
      Object.assign(out, haz);
      return out;
    },
  };
  const CITY_INTEL = {
    items: [
      { id: 101, osmId: 'w117761389', name: 'Stasiun Gambir', kind: 'transit', x: 355, z: -760, outX: 1, outZ: 0, h: 16, area: 6000 },
      { id: 102, osmId: 'w_kfc_gmb', name: 'KFC Stasiun Gambir', kind: 'dining', x: 312, z: -726, outX: 1, outZ: 0, h: 8, area: 240 },
    ],
    hasFreeCapacity: () => true,
  };
  const ctx = {
    CFG: {},
    ENV: { hour: 10.5 },
    U: { uCel: { value: 0 } },
    state: { simT: 0 },
    WORLD_ANCHORS: { seats: navWorld.verifiedSeats, parkedVehicles: [] },
    worldSimRegistry: { portals: [{ id: 'reg_test_1', buildingId: 'w_reg_1', kind: 'office_lobby', x: 396, z: -745, outX: 394, outZ: -745, name: 'Kantor Gambir Test' }] },
    getGroundY: () => 0.24,
  };

  let sys;
  try {
    sys = createPedestrianSystem(ctx, { navWorld, wCtx, CITY_INTEL, population: 80 });
  } catch (err) {
    return { ok: false, error: err.message };
  }

  const PEDS = sys.PEDS;
  // Seed realistic carrier props + a trapped pocket walker + an idle needsReplan walker + seated checks
  const propCycle = [PROP_COFFEE, PROP_SUITCASE, PROP_SHOPPING, PROP_BRIEFCASE, PROP_TRAY, PROP_PARCEL];
  for (let i = 0; i < PEDS.length; i++) {
    const h = PEDS[i];
    if (!h) continue;
    h.active = true;
    h.x = h.prevX = 300 + (i % 10) * 10;
    h.z = h.prevZ = -802 + Math.floor(i / 10) * 10;
    h.y = h.prevY = 0.24;
    h.propType = propCycle[i % propCycle.length];
    h.propR = 0.8; h.propG = 0.4; h.propB = 0.2;
    if (i === 0) {
      // Simulate zombie waiting on replan budget
      h.needsReplan = true;
      h.wpLen = 0; h.wpIdx = 0;
      h.st = ST_WALK_SURFACE;
    }
    if (i === 1) {
      // Place inside U-shaped solid pocket facing closed north wall
      h.x = h.prevX = 332; h.z = h.prevZ = -768;
      h.yaw = Math.PI;
      h.goalX = 332; h.goalZ = -800;
      h.wpX = [332]; h.wpZ = [-800]; h.wpLen = 1; h.wpIdx = 0;
      h.st = ST_WALK_SURFACE;
    }
    if (i === 2 && navWorld.verifiedSeats[0]) {
      const s = navWorld.verifiedSeats[0];
      s.occ = h.id; h.seatRef = s;
      h.x = h.prevX = s.x; h.z = h.prevZ = s.z;
      h.st = ST_SEATED; h.sit = h.prevSit = 0.1; h.stT = 25;
    }
  }

  // --- Peacetime soak: 200 ticks (10.0s) ---
  const pStart = PEDS.map(h => ({ x: h.x, z: h.z }));
  const maxMove = new Float64Array(PEDS.length);
  for (let t = 0; t < 200; t++) {
    ctx.state.simT += 0.05;
    sys.stepPeds(0.05);
    for (let i = 0; i < PEDS.length; i++) {
      const dd = Math.hypot(PEDS[i].x - pStart[i].x, PEDS[i].z - pStart[i].z);
      if (dd > maxMove[i]) maxMove[i] = dd;
    }
  }
  let idleZombies = 0, trappedWalkers = 0, standingOnBench = 0, seatOverlapPairs = 0, seatedCount = 0;
  const seatOccMap = new Map();
  for (let i = 0; i < PEDS.length; i++) {
    const h = PEDS[i];
    if (!h.active) continue;
    if ((h.st === ST_WALK_SURFACE || h.st === ST_CROSS_ROAD) && !/wait|queue|rest|sit/i.test(h.intentKind || '')) {
      if (maxMove[i] < 0.15 && (h.speed <= 0.05 || h.needsReplan)) idleZombies++;
      else if (maxMove[i] < 0.50) trappedWalkers++;
    }
    if (h.st === ST_SEATED && h.seatRef) {
      seatedCount++;
      const sk = `${h.seatRef.x.toFixed(1)}_${h.seatRef.z.toFixed(1)}`;
      seatOccMap.set(sk, (seatOccMap.get(sk) || 0) + 1);
      if ((h.sit || 0) < 0.72) standingOnBench++;
    }
  }
  for (const c of seatOccMap.values()) if (c > 1) seatOverlapPairs += (c - 1);
  const peaceAudit = sys.getAudit();

  // Measure the final four seconds after flight and initial bracing.
  const carriersBefore = PEDS.filter(h => h.active && h.propType > 0).length;
  haz.active = true;
  haz.overpressure = 0.28;
  haz.fireHeat = 0.22;
  haz.thermalFlux = 0.30;
  haz.mmi = 6.2;
  wCtx.disasterSeverity = 0.85;
  wCtx.activeDisasterCount = 1;
  const dStart = new Array(PEDS.length);
  for (let t = 0; t < 240; t++) {
    ctx.state.simT += 0.05;
    // Fade blast wave after 2s so surviving runners flee cleanly
    if (t === 40) { haz.overpressure = 0.05; haz.thermalFlux = 0.05; haz.fireHeat = 0.05; }
    sys.stepPeds(0.05);
    for (let i = 0; i < PEDS.length; i++) {
      const h=PEDS[i];
      if(t<160 || !h.active || h._physActive || !['sprint','stumble','injured_limp'].includes(h.disasterPose)){
        dStart[i]=null;
      } else if(!dStart[i]) dStart[i]={x:h.x,z:h.z,turn:h.turnAccum,t};
    }
  }
  const disAudit = sys.getAudit();
  const carriersDuringDis = PEDS.filter(h => h.active && h.propType > 0).length;
  let trappedRunners = 0, sampledRunners = 0, spinningRunners = 0;
  for (let i = 0; i < PEDS.length; i++) {
    const h = PEDS[i];
    if (!h.active || h._disintegrated || h._disState === 'casualty' || h._physActive) continue;
    const start=dStart[i];
    if(!start || start.t>169) continue;
    sampledRunners++;
    if(Math.hypot(h.x-start.x,h.z-start.z)<.8){
      trappedRunners++;
      if(h.turnAccum-start.turn>5) spinningRunners++;
    }
  }

  // --- Reset check ---
  haz.active = false; haz.overpressure = haz.fireHeat = haz.thermalFlux = haz.mmi = 0;
  wCtx.disasterSeverity = 0; wCtx.activeDisasterCount = 0;
  sys.resetDisasterStates();
  const carriersAfterReset = PEDS.filter(h => h.active && h.propType > 0).length;

  return {
    ok: true,
    population: PEDS.length,
    catalogVenues: sys.catalog.venues.length,
    idleZombies,
    trappedWalkers,
    standingOnBench,
    seatOverlapPairs,
    seatedCount,
    seatsUsed: peaceAudit.seatsUsed,
    trapEscapesPeace: peaceAudit.trapEscapes ?? null,
    carriersBefore,
    carriersDuringDis,
    carriersAfterReset,
    propsDropped: disAudit.propsDropped ?? null,
    trapEscapesDis: disAudit.trapEscapes ?? null,
    disReacting: disAudit.disasterReacting ?? 0,
    sampledRunners, trappedRunners, spinningRunners,
  };
}

const geo = measureWorldGeometry();
const sim = runPedestrianSoak();

console.log(`\n=== GAMBIR DETERMINISTIC QC [${label}] ===`);
console.log(`Terrain Config: carve=${geo.terrainConfig.carveSub}, relief=${geo.terrainConfig.reliefSub}, flat=${geo.terrainConfig.flatSub}, steepThr=${geo.terrainConfig.steepThr}`);
console.log(`Sliver Rule: area < ${geo.sliverRule.sliverArea} m^2 && h <= ${geo.sliverRule.sliverH} m (purged ${geo.purgedSlivers} / ${geo.totalB} buildings)`);
console.log(`Roof Policy: cloth=${geo.roofPolicy.hasRandomCloth}, pot=${geo.roofPolicy.hasRandomPot}, randomRoll=${geo.roofPolicy.hasRandomRoofRoll}, reusableKit=${geo.roofPolicy.usesReusableRoofKit}`);
console.log(`Triangles (est.): total=${geo.totalEstTris.toLocaleString()} | terrain=${geo.terrainTris.toLocaleString()} | bldgWalls=${geo.buildingWallTris.toLocaleString()} | roofClutter=${geo.estRoofClutterTris.toLocaleString()} | roads=${geo.roadTris.toLocaleString()}`);
console.log('Pedestrian Soak:', JSON.stringify(sim));

if (strict) {
  const fails = [];
  if (!sim.ok) fails.push(`sim failed: ${sim.error}`);
  if (sim.idleZombies > 0) fails.push(`idleZombies=${sim.idleZombies}`);
  if (sim.standingOnBench > 0) fails.push(`standingOnBench=${sim.standingOnBench}`);
  if (sim.seatOverlapPairs > 0) fails.push(`seatOverlapPairs=${sim.seatOverlapPairs}`);
  if (sim.trappedWalkers > 2) fails.push(`trappedWalkers=${sim.trappedWalkers}`);
  if (!sim.sampledRunners || sim.spinningRunners || sim.trappedRunners > 2) fails.push(`runners=${sim.sampledRunners}, trapped=${sim.trappedRunners}, spinning=${sim.spinningRunners}`);
  if ((sim.trapEscapesPeace || 0) > 12) fails.push(`spin-loop trapEscapesPeace=${sim.trapEscapesPeace} > 12`);
  if (!(sim.propsDropped > 0)) fails.push(`propsDropped=${sim.propsDropped}`);
  if (sim.carriersAfterReset < sim.carriersBefore) fails.push(`props not restored on reset (${sim.carriersAfterReset} < ${sim.carriersBefore})`);
  if (!geo.roofPolicy.usesReusableRoofKit) fails.push('reusable roof kits not active');
  if (geo.roofPolicy.hasRandomCloth || geo.roofPolicy.hasRandomPot || geo.roofPolicy.hasRandomRoofRoll) fails.push('random roof clutter still present');
  if (fails.length) {
    console.error(`STRICT GAMBIR QC: FAIL (${fails.join('; ')})`);
    process.exit(1);
  }
  console.log('STRICT GAMBIR QC: PASS');
}
