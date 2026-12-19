/**
 * Modular Pedestrian Simulation Engine Composition Root (`src/sim/pedestrian/index.js`).
 *
 * Composes all 10 clean subsystems under `src/sim/pedestrian/`:
 *   - contracts/    (8-state enum, prop sockets, 8-invariant verifier)
 *   - spatial/      (global 128 m NavField + SDF, regional connectivity graph, dual-scale spatial hash)
 *   - navigation/   (adaptive route memory, global tile A* with failed-cell penalties)
 *   - cognition/    (semantic destination catalog, autonomous ToD intent planner)
 *   - locomotion/   (zero-spin steering/yield, Single Motion Commit Authority)
 *   - lifecycle/    (render-independent persistent citizen population & rich Jakarta variety)
 *   - activities/   (verified building portals, grounded seating, crosswalk signal/gap gates)
 *   - mobility/     (live TransJakarta busway, Gambir/Juanda rail, parking & regional border transfers)
 *   - rendering/    (GPU-parity bone-socket prop solver, read-only BAT presenter, 3D nav overlay)
 *   - diagnostics/  (8-invariant runtime audit & query-gated live QA HUD)
 *
 * Pure ES Module — Zero Three.js, Deterministic Seeded PRNG, Zero God-File Spaghetti!
 */
import { clamp } from '../unified-agent-kernel.js';
import {
  CLIP_IDLE,
  CLIP_WALK,
  CLIP_JOG,
  CLIP_STAIR_UP,
  CLIP_STAIR_DN,
  CLIP_SIT,
  CLIP_DUCK_COVER,
  UPPER_NONE,
  UPPER_PHONE,
  UPPER_UMBRELLA,
  UPPER_TAP_CARD,
  UPPER_CARRY_TRAY,
  UPPER_LUGGAGE_PULL,
  UPPER_FOOD_DRINK,
} from '../human-rig-bat.js';
import { resetHazardSample } from '../world-context.js';
import { WAIT_NONE, WAIT_CROSSWALK_SIGNAL, WAIT_CROSSWALK_GAP, WAIT_TRANSIT_ARRIVAL } from '../citizen-ledger.js';

import {
  ST_INDOOR,
  ST_WALK_SURFACE,
  ST_CROSS_ROAD,
  ST_CLIMB_LINK,
  ST_WAIT_GATE,
  ST_SEATED,
  ST_BOARDING_TRANSIT,
  ST_IN_VEHICLE,
  SURF_SOLID,
  PROP_SUITCASE,
  PROP_COFFEE,
  PROP_TRAY,
  PROP_PARCEL,
  PROP_PHONE,
  MAX_STEP_SPEED_MPS,
  TELEPORT_EPS_M,
} from './contracts/states.js';
import { countPhysicalOccupancyOverlaps } from './contracts/invariants.js';
import { createPedestrianSpatialHash } from './spatial/spatial-hash.js';
import { createPedestrianPathPlanner } from './navigation/path-planner.js';
import { createSemanticCatalog } from './cognition/semantic-catalog.js';
import { createIntentPlanner } from './cognition/intent-planner.js';
import { computeSteerCommand } from './locomotion/steering-avoidance.js';
import { createMotionCommitter } from './locomotion/motion-commit.js';
import { createPopulationManager } from './lifecycle/population-manager.js';
import { createActivityRunner } from './activities/activity-runner.js';
import { createTransitHandoff } from './mobility/transit-handoff.js';
import { createPedestrianStats, buildPedestrianAudit } from './diagnostics/runtime-audit.js';

function _makeMulberry(seed = 0x47414d42) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createPedestrianSystem(ctx, deps) {
  const { navWorld, wCtx, CITY_INTEL, citizenLedger, localCrowdNav, presenter, PED_SPATIAL } = deps;
  const rng = _makeMulberry(0x47414d42);

  const urlPop = (typeof location !== 'undefined' && location.search)
    ? Number(new URLSearchParams(location.search).get('gambirPop') || 0)
    : 0;
  const targetPopulation = urlPop > 0
    ? Math.min(800, Math.max(10, urlPop | 0))
    : (deps.population ?? (ctx.CFG?.mobileLite ? 220 : 420));

  const stats = createPedestrianStats();
  const spatialHash = createPedestrianSpatialHash();
  const catalog = createSemanticCatalog(ctx, navWorld, CITY_INTEL);
  const pathPlanner = createPedestrianPathPlanner(navWorld, stats);
  const activities = createActivityRunner({ ctx, navWorld, citizenLedger, localCrowdNav, spatialHash, wCtx, stats, rng });
  const mobility = createTransitHandoff({ ctx, navWorld, citizenLedger, spatialHash, stats, rng });
  const intentPlanner = createIntentPlanner({
    ctx, navWorld, catalog, pathPlanner, wCtx, rng,
    releaseSeat: activities.releaseSeat,
    releaseParkingReservation: mobility.releaseParkingReservation,
  });
  const committer = createMotionCommitter({ navWorld, localCrowdNav, spatialHash, stats });
  const population = createPopulationManager({
    ctx, navWorld, CITY_INTEL, citizenLedger, catalog, pathPlanner, intentPlanner, spatialHash, stats, rng, targetPopulation,
  });

  const PEDS = population.PEDS;
  const PED_TILES = spatialHash.PED_TILES;
  const _smpNow = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, gradX: 0, gradZ: 0, isBusway: false, isRoad: false, isCrosswalk: false, isElevated: false };
  const _smpTry = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, gradX: 0, gradZ: 0, isBusway: false, isRoad: false, isCrosswalk: false, isElevated: false };
  const _steerOut = { dirX: 1, dirZ: 0, speedScale: 1.0 };
  const _hazTmp = resetHazardSample({});
  let _lastDt = 0.05;

  function _onGoalReached(h, simT) {
    h.tripsDone++;
    const gt = h.goalType;
    const obj = h.goalObj;

    if (gt === 'building' && obj?.aff) {
      if (!activities.enterBuildingPortal(h, obj, simT)) {
        intentPlanner.assignNextGoal(h, simT);
      }
      return;
    }
    if (gt === 'seat' && h.seatRef) {
      if (!activities.beginSeatedRest(h)) intentPlanner.assignNextGoal(h, simT);
      return;
    }
    if (gt === 'halte_tj' && obj) {
      mobility.beginHalteWait(h, obj);
      return;
    }
    if (gt === 'rail_station' && obj) {
      mobility.beginRailWait(h, obj);
      return;
    }
    if (gt === 'parking' && obj) {
      if (!mobility.beginParkingTransfer(h, obj, simT)) {
        intentPlanner.assignNextGoal(h, simT);
      }
      return;
    }
    if (gt === 'border_exit' && obj) {
      mobility.beginCrossRegionDeparture(h, obj);
      return;
    }
    activities.pauseAtLandmark(h);
  }

  function stepPeds(dt) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const safeDt = dt > 0 ? Math.min(0.10, dt) : 0;
    if (safeDt > 0) {
      _lastDt = safeDt;
      stats.simTimeAdvanced += safeDt;
    }
    const simT = ctx.state?.simT || stats.simTimeAdvanced;
    const rainFn = ctx.rainAtSafe;
    const writeReal = (ctx.U?.uCel?.value ?? 0) <= 0.35;

    if (PED_SPATIAL) PED_SPATIAL.clear();
    if (presenter) presenter.beginFrame();
    ctx._navDebugOverlay?.refresh?.(false);

    // Rebuild dual-scale spatial hash BEFORE steering & physical occupancy checks
    spatialHash.rebuild(PEDS);

    // SimCity Closed-Loop Bay Arrivals: step newly parked drivers out of car doors onto NavField!
    mobility.consumeBayArrivals(PEDS, simT, (emergedPed) => {
      intentPlanner.assignNextGoal(emergedPed, simT);
    });

    let outdoorCnt = 0, indoorCnt = 0;
    let liveBusway = 0, liveCarriageway = 0, liveSolid = 0, liveOutside = 0, liveFloating = 0;
    let pathBudget = 6; // Bounded per-tick A* cap keeps stepMs smooth even at 420+ humans!

    const _tryAssign = (h) => {
      if (pathBudget > 0) {
        pathBudget--;
        h.needsReplan = false;
        intentPlanner.assignNextGoal(h, simT);
      } else {
        h.needsReplan = true;
      }
    };

    for (let i = 0; i < PEDS.length; i++) {
      const h = PEDS[i];
      if (!h || !h.active || h._absorbedByVoid || h._inVoidPull) continue;

      h._portalTransitionTick = false;
      h.prevX = h.x; h.prevY = h.y; h.prevZ = h.z;
      h.prevYaw = h.yaw; h.prevMv = h.mv; h.prevStride = h.stride;
      h.prevSit = h.sit; h.prevUmb = h.umb; h.prevAnimPhase = h.animPhase;

      if (h.st === ST_INDOOR) {
        indoorCnt++;
        h.stT -= safeDt;
        if (h.stT <= 0 && activities.exitBuildingPortal(h, simT)) {
          _tryAssign(h);
        }
        continue;
      }

      if (h.st === ST_IN_VEHICLE) {
        indoorCnt++;
        h.stT -= safeDt;
        if (h.stT <= 0 && mobility.completeVehicleOrRegionalTrip(h)) {
          _tryAssign(h);
        }
        continue;
      }

      outdoorCnt++;
      wCtx?.sampleHazard?.(h.x, h.y, h.z, _hazTmp);
      const inDisaster = _hazTmp.severity > 0.25 || _hazTmp.overpressure > 0.20 || _hazTmp.thermalFlux > 0.35;
      const localRain = typeof rainFn === 'function' ? rainFn(h.x, h.z) : (wCtx?.rain || 0);
      const wantUmb = localRain > 0.14 && h.st !== ST_SEATED && !inDisaster ? 1.0 : 0.0;
      h.umb += (wantUmb - h.umb) * Math.min(1, safeDt * 4.5);

      if (h.st === ST_SEATED) {
        h.stT -= safeDt;
        h.mv = 0; h.speed = 0; h.vx = 0; h.vz = 0;
        h.sit += (1.0 - h.sit) * Math.min(1, safeDt * 6.0);
        h.clipA = CLIP_SIT; h.clipB = CLIP_SIT; h.clipBlend = 0;
        h.upperClip = UPPER_NONE; h.upperWeight = 0;
        h.animPhase = (h.animPhase + safeDt * 0.25) % 1;
        if (h.stT <= 0 || localRain > 0.40 || inDisaster) {
          activities.standUpFromSeat(h);
          _tryAssign(h);
        }
      } else if (h.st === ST_WAIT_GATE) {
        h.stT += safeDt;
        h.mv = 0; h.speed = 0; h.vx = 0; h.vz = 0;
        h.sit *= Math.max(0, 1 - safeDt * 6.0);
        h.clipA = CLIP_IDLE; h.clipB = CLIP_IDLE; h.clipBlend = 0;
        h.upperClip = h.umb > 0.3 ? UPPER_UMBRELLA
          : h.propType === PROP_PHONE ? UPPER_PHONE
          : h.propType === PROP_COFFEE ? UPPER_FOOD_DRINK
          : ((h.id % 4 === 0 && h.propType === 0) ? UPPER_PHONE : UPPER_NONE);
        h.upperWeight = h.upperClip > 0 ? 0.92 : 0;
        h.animPhase = (h.animPhase + safeDt * 0.35) % 1;

        if (h.waitReasonCode === WAIT_CROSSWALK_SIGNAL || h.waitReasonCode === WAIT_CROSSWALK_GAP) {
          const dx = h.waitTargetX - h.x, dz = h.waitTargetZ - h.z;
          const dl = Math.hypot(dx, dz) || 1;
          const gate = activities.isCrosswalkSafeToEnter(h.x, h.z, dx / dl, dz / dl);
          if (gate.allow || h.stT >= 8.5) {
            h.st = ST_CROSS_ROAD;
            h.stT = 0;
            h.waitReasonCode = WAIT_NONE;
            h.waitReasonLabel = '';
            stats.crosswalkCrossings++;
          }
        } else if (h.waitReasonCode === WAIT_TRANSIT_ARRIVAL) {
          if (mobility.tryBoardWaitingTransit(h)) {
            h.upperClip = UPPER_TAP_CARD; h.upperWeight = 1.0;
          } else if (h.stT >= h.waitMaxT) {
            h.st = ST_WALK_SURFACE;
            h.waitReasonCode = WAIT_NONE;
            _tryAssign(h);
          }
        } else if (h.stT >= h.waitMaxT) {
          h.st = ST_WALK_SURFACE;
          h.waitReasonCode = WAIT_NONE;
          _tryAssign(h);
        }
      } else if (h.st === ST_BOARDING_TRANSIT) {
        h.stT -= safeDt;
        h.mv = 0.5;
        h.clipA = CLIP_WALK; h.clipB = CLIP_WALK;
        h.upperClip = UPPER_TAP_CARD; h.upperWeight = 1.0;
        h.animPhase = (h.animPhase + safeDt * 1.1) % 1;
        if (h.stT <= 0) {
          mobility.finishBoarding(h);
        }
      } else if (h.st === ST_CLIMB_LINK) {
        const du = (1.05 * safeDt) / Math.max(0.5, h.climbLen);
        h.climbU = Math.min(1, h.climbU + du);
        h.x = h.climbX0 + (h.climbX1 - h.climbX0) * h.climbU;
        h.y = h.climbY0 + (h.climbY1 - h.climbY0) * h.climbU;
        h.z = h.climbZ0 + (h.climbZ1 - h.climbZ0) * h.climbU;
        h.clipA = h.climbY1 >= h.climbY0 ? CLIP_STAIR_UP : CLIP_STAIR_DN;
        h.clipB = h.clipA;
        h.mv = 1.0;
        h.animPhase = (h.animPhase + safeDt * 1.25) % 1;
        if (h.climbU >= 1) h.st = ST_WALK_SURFACE;
      } else {
        // WALK_SURFACE & CROSS_ROAD
        h.sit *= Math.max(0, 1 - safeDt * 6.0);
        if (h.needsReplan) {
          if (pathBudget > 0) { pathBudget--; h.needsReplan = false; intentPlanner.assignNextGoal(h, simT); }
          else { h.mv = 0; h.speed = 0; h.vx = 0; h.vz = 0; h.clipA = CLIP_IDLE; h.clipB = CLIP_IDLE; }
        } else if (h.wpIdx >= h.wpLen) {
          _onGoalReached(h, simT);
        } else {
          let wx = h.wpX[h.wpIdx], wz = h.wpZ[h.wpIdx];
          let dx = wx - h.x, dz = wz - h.z;
          let distWp = Math.hypot(dx, dz);
          const reachR = (h.wpIdx === h.wpLen - 1) ? 1.45 : 1.15;
          if (distWp <= reachR) {
            h.wpIdx++;
            if (h.wpIdx >= h.wpLen) { _onGoalReached(h, simT); distWp = 0; }
            else { wx = h.wpX[h.wpIdx]; wz = h.wpZ[h.wpIdx]; dx = wx - h.x; dz = wz - h.z; distWp = Math.hypot(dx, dz); }
          }

          if (distWp > 1e-4 && (h.st === ST_WALK_SURFACE || h.st === ST_CROSS_ROAD)) {
            const rawDirX = dx / distWp, rawDirZ = dz / distWp;
            navWorld.sample(h.x, h.z, h.y, _smpNow);
            navWorld.sample(h.x + rawDirX * 0.75, h.z + rawDirZ * 0.75, h.y, _smpTry);

            if (h.st === ST_WALK_SURFACE && !_smpNow.isCrosswalk && _smpTry.isCrosswalk && distWp > 1.8) {
              // Verify we are genuinely crossing the street rather than brushing parallel along a curb
              navWorld.sample(h.x + rawDirX * 2.1, h.z + rawDirZ * 2.1, h.y, _smpTry);
              if (_smpTry.isCrosswalk || _smpTry.isRoad) {
                const gate = activities.isCrosswalkSafeToEnter(h.x, h.z, rawDirX, rawDirZ);
                if (!gate.allow) {
                  h.st = ST_WAIT_GATE; h.stT = 0;
                  h.waitReasonCode = gate.code; h.waitReasonLabel = gate.label;
                  h.waitTargetX = wx; h.waitTargetZ = wz;
                  h.mv = 0; h.speed = 0; h.vx = 0; h.vz = 0;
                } else {
                  h.st = ST_CROSS_ROAD;
                  stats.crosswalkCrossings++;
                }
              }
            }

            if (h.st === ST_WALK_SURFACE || h.st === ST_CROSS_ROAD) {
              computeSteerCommand(h, rawDirX, rawDirZ, _smpNow, spatialHash, safeDt, _steerOut);
              const baseSpd = h.st === ST_CROSS_ROAD
                ? Math.max(h.baseSpd, 1.58)
                : (inDisaster ? 2.85 : (localRain > 0.25 ? h.baseSpd * 1.15 : h.baseSpd));
              const wantSpd = baseSpd * _steerOut.speedScale;
              const allowXw = (h.st === ST_CROSS_ROAD) || _smpNow.isCrosswalk;
              const moved = committer.commitStep(h, _steerOut.dirX, _steerOut.dirZ, wantSpd, safeDt, allowXw);

              if (moved && (h._lastStepFwdDot ?? 1) >= 0.55) {
                h.blockedT = 0;
                navWorld.sample(h.x, h.z, h.y, _smpNow);
                if (h.st === ST_CROSS_ROAD && !_smpNow.isCrosswalk && _smpNow.walkable) {
                  h.st = ST_WALK_SURFACE;
                }
              } else {
                h.blockedT += safeDt;
              }

              // Fast Zero-Rubber-Banding Progress & Detour Recovery (0.55s blocked/creep -> clean A* detour!)
              const curGoalD = Math.hypot(h.goalX - h.x, h.goalZ - h.z);
              const netDisp = Math.hypot(h.x - h.progRefX, h.z - h.progRefZ);
              if (h.progGoalD - curGoalD >= 1.0 || netDisp >= 2.8) {
                h.progGoalD = curGoalD;
                h.progRefX = h.x; h.progRefZ = h.z;
                h.progT = simT;
                h.turnAccum = 0;
              } else if (h.blockedT >= 0.55 || (simT - h.progT >= 2.6 && netDisp < 1.0) || (h.turnAccum > 6.0 && netDisp < 1.4)) {
                if (h.turnAccum > 6.0 && netDisp < 1.4) stats.livelockSpins++;
                h.blockedT = 0;
                h.turnAccum = 0;
                h.dodgeLockT = 0;
                h.progT = simT;
                const detoured = pathBudget > 0 && pathPlanner.replanAroundObstacle(h, simT, 2.2);
                if (detoured) {
                  pathBudget--;
                } else {
                  if (h.goalType === 'building' && h.goalObj && h.routeMem) {
                    h.routeMem.markFailedPortal(h.goalObj.id, simT, 30);
                  }
                  _tryAssign(h);
                }
              }

              // Stride-locked animation + exact prop-matched upper overlay
              h.mv = clamp(h.speed / 1.35, 0, 1.8);
              h.stride += (h.speed * safeDt / 0.68) * Math.PI;
              const isJog = h.speed > 2.05;
              h.clipA = inDisaster ? CLIP_DUCK_COVER : (h.speed < 0.08 ? CLIP_IDLE : isJog ? CLIP_JOG : CLIP_WALK);
              h.clipB = h.clipA;
              h.clipBlend = 0;
              h.animPhase = (h.animPhase + (h.speed * safeDt) / (isJog ? 1.55 : 1.32)) % 1;
              h.upperClip = h.umb > 0.3 ? UPPER_UMBRELLA
                : h.propType === PROP_SUITCASE ? UPPER_LUGGAGE_PULL
                : h.propType === PROP_COFFEE ? UPPER_FOOD_DRINK
                : (h.propType === PROP_TRAY || h.propType === PROP_PARCEL) ? UPPER_CARRY_TRAY
                : h.propType === PROP_PHONE ? UPPER_PHONE
                : UPPER_NONE;
              h.upperWeight = h.upperClip > 0 ? 0.92 : 0;
            }
          }
        }
      }

      // Sync persistent ledger & publish live pedestrian for vehicle yielding
      if (citizenLedger && h.citizenId >= 0) {
        citizenLedger.posX[h.citizenId] = h.x;
        citizenLedger.posZ[h.citizenId] = h.z;
      }
      if (PED_SPATIAL) {
        PED_SPATIAL.insert(h.x, h.y, h.z, h.vx, h.vz, 0.40, h.st === ST_CROSS_ROAD ? 1 : 0);
      }

      // Continuous zero-exclusion runtime invariant telemetry on EVERY outdoor human!
      if (!h._portalTransitionTick && safeDt > 0) {
        const jumpD = Math.hypot(h.x - h.prevX, h.z - h.prevZ);
        if (jumpD > MAX_STEP_SPEED_MPS * Math.max(safeDt, 0.05) + TELEPORT_EPS_M) stats.silentTeleports++;
      }
      navWorld.sample(h.x, h.z, h.y, _smpNow);
      if (!navWorld.isInCertifiedRegion(h.x, h.z)) liveOutside++;
      if (_smpNow.isBusway) liveBusway++;
      else if (_smpNow.isRoad && h.st !== ST_CROSS_ROAD) liveCarriageway++;
      else if (_smpNow.surf === SURF_SOLID) liveSolid++;
      if (Math.abs(h.y - _smpNow.y) > 0.35 && h.st !== ST_CLIMB_LINK) liveFloating++;

      if (presenter && writeReal) presenter.pushHuman(h);
    }

    // Exact live physical occupancy overlap count (post-step)
    spatialHash.rebuild(PEDS);
    stats.overlapPairs = countPhysicalOccupancyOverlaps(PEDS, spatialHash);
    stats.activeHumans = PEDS.length;
    stats.outdoorHumans = outdoorCnt;
    stats.indoorHumans = indoorCnt;
    stats.outsideCertifiedRegion = liveOutside;
    stats.buswayIntrusions += liveBusway;
    stats.carriagewayIntrusions += liveCarriageway;
    stats.solidClips += liveSolid;
    stats.floatingCount = liveFloating;
    stats.lastStepMs = +(((typeof performance !== 'undefined' ? performance.now() : 0) - t0)).toFixed(3);

    if (dt === 0 && presenter) presenter.interpolate(1.0);
  }

  function getAudit() {
    return buildPedestrianAudit({ PEDS, navWorld, spatialHash, catalog, stats, presenter, lastDt: _lastDt });
  }

  return {
    PEDS,
    PED_TILES,
    stepPeds,
    getPedById: population.getPedById,
    getAudit,
    stats,
    spatialHash,
    catalog,
    gambirVenues: catalog.venues,
    gambirLandmarks: catalog.landmarks,
  };
}

export * from './contracts/states.js';
export * from './contracts/invariants.js';
export * from './spatial/regional-graph.js';
