import {createCrosswalkOccupancy} from '../spatial/crosswalk-interaction.js';
import {createContactMarks} from './rendering/contact-marks.js';
import {createWitnessResponse} from './cognition/witness.js';
import { createImpactJoints } from './locomotion/impact-joints.js';
import { createEscapeRouter } from './navigation/escape-route.js';
import { applyLocalCover } from './cognition/blast-reflex.js';
import { resetHazardSample } from '../world-context.js';
import { HEALTH_CASUALTY, HEALTH_INCAPACITATED, WAIT_NONE, WAIT_CROSSWALK_SIGNAL, WAIT_CROSSWALK_GAP, WAIT_TRANSIT_ARRIVAL } from '../citizen-ledger.js';
import {
  ST_INDOOR, ST_WALK_SURFACE, ST_CROSS_ROAD, ST_CLIMB_LINK, ST_WAIT_GATE,
  ST_SEATED, ST_BOARDING_TRANSIT, ST_IN_VEHICLE, INTENT_EVACUATE,
  SURF_SOLID, MAX_STEP_SPEED_MPS, TELEPORT_EPS_M,
} from './contracts/states.js';
import { countPhysicalOccupancyOverlaps } from './contracts/invariants.js';
import { createPedestrianSpatialHash } from './spatial/spatial-hash.js';
import { createPedestrianPathPlanner } from './navigation/path-planner.js';
import { createSemanticCatalog } from './cognition/semantic-catalog.js';
import { createIntentPlanner } from './cognition/intent-planner.js';
import { stepCitizenNeeds, evaluateLocomotionTempo } from './cognition/utility-brain.js';
import { evaluateCitizenDisasterReaction } from './cognition/disaster-brain.js';
import { commitCitizenTrauma } from './lifecycle/trauma.js';
import { stepCitizenDisasterPhysics, resetCitizenDisasterPhysics } from './locomotion/disaster-physics.js';
import { computeSteerCommand, steerPastObstacle } from './locomotion/steering-avoidance.js';
import { createMotionCommitter } from './locomotion/motion-commit.js';
import { stepPhysicsGait } from './locomotion/gait-physics.js';
import { isMacroCruise, stepCadence } from './locomotion/step-cadence.js';
import { createDroppedPropPool, shouldDropPropInDisaster, dropCitizenProp, stepDroppedProps, clearDroppedProps, pickLocalOpenWalkDir, beginStickyEscape, stepStickyEscape, stepBenchRepulsion } from './locomotion/prop-drop-and-escape.js';
import { createPopulationManager } from './lifecycle/population-manager.js';
import { createTransitHalls } from './activities/transit-halls.js';
import { createActivityRunner, createGoalArrival } from './activities/activity-runner.js';
import { createEventParticipationHook } from './activities/event-participation.js';
import { createSpatialQueueManager } from './activities/queue-slots.js';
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
  const urlPop = (typeof location !== 'undefined' && location.search) ? Number(new URLSearchParams(location.search).get('gambirPop') || 0) : 0;
  const targetPopulation = urlPop > 0 ? Math.min(2000, Math.max(10, urlPop | 0)) : (deps.population ?? (ctx.CFG?.mobileLite ? 500 : 1400));
  const stats = createPedestrianStats(), joints = createImpactJoints();
  const spatialHash = createPedestrianSpatialHash(), crossings = createCrosswalkOccupancy(navWorld);
  const catalog = createSemanticCatalog(ctx, navWorld, CITY_INTEL);
  const pathPlanner = createPedestrianPathPlanner(navWorld, stats, ctx.roadAwareness || null);
  const activities = createActivityRunner({ ctx, navWorld, citizenLedger, localCrowdNav, spatialHash, wCtx, stats, rng });
  const eventHook = createEventParticipationHook({ ctx, navWorld, spatialHash });
  const queueManager = createSpatialQueueManager(navWorld);
  const mobility = createTransitHandoff({ ctx, navWorld, citizenLedger, spatialHash, stats, rng });
  const intentPlanner = createIntentPlanner({ ctx, navWorld, catalog, pathPlanner, wCtx, stats, rng, releaseSeat: activities.releaseSeat, releaseParkingReservation: mobility.releaseParkingReservation });
  const committer = createMotionCommitter({ ctx, navWorld, localCrowdNav, spatialHash, stats });
  const escape = createEscapeRouter(ctx,navWorld,localCrowdNav,spatialHash,stats);
  const population = createPopulationManager({ ctx, navWorld, CITY_INTEL, citizenLedger, catalog, pathPlanner, intentPlanner, spatialHash, stats, rng, targetPopulation });
  const halls = createTransitHalls(ctx, navWorld, catalog, activities, mobility, citizenLedger);
  const PEDS = population.PEDS, PED_TILES = spatialHash.PED_TILES;
  const marks=ctx.contactMarks=createContactMarks(ctx);
  const witnessResponse=createWitnessResponse(spatialHash,ctx,stats);
  const _smpNow = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, gradX: 0, gradZ: 0, isBusway: false, isRoad: false, isCrosswalk: false, isElevated: false };
  const _smpTry = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, gradX: 0, gradZ: 0, isBusway: false, isRoad: false, isCrosswalk: false, isElevated: false };
  const _steerOut = { dirX: 1, dirZ: 0, speedScale: 1.0 };
  const _tempoOut = { wantSpd: 1.25, isJogging: false, isSprinting: false, hasteMode: 'none' };
  const _disOut = { active: false, pose: 'none', speedCap: 0, fleeDirX: 0, fleeDirZ: 0, shelterPref: 'none', facingYaw: NaN, isImmobilized: false };
  const _fleeDir = { x: 1, z: 0 }, _benchF = { x: 0, z: 0 }, _hazTmp = resetHazardSample({});
  const droppedProps = createDroppedPropPool(); presenter?.setDroppedProps?.(droppedProps);
  let _lastDt = 0.05, _simTick = 0;

  const _onGoalReached=createGoalArrival(activities,halls,mobility,intentPlanner);

  function stepPeds(dt) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const tickDt = dt > 0 ? Math.min(0.10, dt) : 0;
    if (tickDt > 0) { _lastDt = tickDt; _simTick++; stats.simTimeAdvanced += tickDt; }
    const simT = ctx.state?.simT || stats.simTimeAdvanced;
    const hourNow = wCtx?.hour ?? ctx.ENV?.hour ?? 10.5;
    const rainFn = ctx.rainAtSafe;
    const writeReal = (ctx.U?.uCel?.value ?? 0) <= 0.35;

    crossings.begin(); if (PED_SPATIAL) PED_SPATIAL.clear();
    joints.begin();
    if (presenter) presenter.beginFrame();
    stepDroppedProps(droppedProps, navWorld, tickDt, ctx.disaster);
    ctx._navDebugOverlay?.refresh?.(false);


    let outdoorCnt = 0, indoorCnt = 0, liveDisasterReacting = 0;
    let liveBusway = 0, liveCarriageway = 0, liveSolid = 0, liveOutside = 0, liveFloating = 0;
    const hasCityDis = !!(wCtx?.disasterSeverity > 0.01 || wCtx?.activeDisasterCount > 0 || ctx.disaster?.alien?.hasActive?.() || ctx.disaster?.quake?.main || ctx.disaster?.projectiles?.length || ctx.disaster?.ledger?.impacts?.length);
    const astarCap = hasCityDis ? 14 : 6;
    pathPlanner.beginTick(astarCap);
    escape.beginTick(); marks.age(simT);
    let pathBudget = Math.max(astarCap, Math.ceil(PEDS.length / (hasCityDis ? 100 : 220)));
    const queuePressure = Math.min(1, (queueManager.getStats().queuedPeds || 0) / 28);

    const _tryAssign = (h) => {
      if (!pathPlanner.hasBudget()) pathBudget=0;
      if (pathBudget > 0) {
        pathBudget--;
        h.needsReplan = false;
        intentPlanner.assignNextGoal(h, simT, queuePressure);
      } else {
        if(h.st===ST_WALK_SURFACE){
          activities.releaseSeat(h);
          mobility.releaseParkingReservation(h);
          h.wpIdx=h.wpLen=0;
          h.goalType=h.goalObj=null;
        }
        h.needsReplan = true;
      }
    };

    mobility.consumeBayArrivals(PEDS, simT, _tryAssign);
    mobility.prepareArrivals(PEDS);
    // Rotate first access to the finite A* budget without reordering citizen IDs.
    const first = (_simTick * 37) % Math.max(1,PEDS.length);
    for (let i = 0; i < PEDS.length; i++) {
      const h = PEDS[(first+i)%PEDS.length];
      if (!h) continue;
      if (!h.active || h._absorbedByVoid || h._disintegrated) {
        if (h._absorbedByVoid && h.healthState !== HEALTH_CASUALTY) {
          h.healthState = HEALTH_CASUALTY; commitCitizenTrauma(h, 'absorbed', 0, citizenLedger, activities, queueManager, mobility, eventHook);
        }
        if (h._eventTask) eventHook.releasePed(h);
        if (h.railTrainId != null || h.busId != null) mobility.releaseRider(h);
        continue;
      }
      h._portalTransitionTick = false;
      if (h.st === ST_INDOOR) {
        h.prevX = h.x; h.prevY = h.y; h.prevZ = h.z;
        stepCitizenNeeds(h, tickDt, hourNow); indoorCnt++; h.stT -= tickDt; wCtx?.sampleHazard?.(h.x, h.y, h.z, _hazTmp);
        const hzIn = _hazTmp.mmi >= 4.2 || _hazTmp.groundPga >= 0.10 || _hazTmp.fireHeat >= 0.28 || _hazTmp.overpressure >= 0.18 || !!ctx.disaster?.quake?.main?.shaking || h.insideAff?.destroyed || h.insideAff?.burning || h.insideAff?.contaminated;
        const forceEvac = hzIn && (h.stT > 0.35 ? (h.stT = Math.min(h.stT, 0.25 * ((h.id % 6) + 1)), false) : true);
        if ((h.stT <= 0 || forceEvac) && activities.exitBuildingPortal(h, simT)) {
          if (hzIn) { stats.indoorEvacuations++; evaluateCitizenDisasterReaction(h, _hazTmp, ctx, tickDt, _disOut); if (!intentPlanner.assignDisasterEvacuationGoal(h, _disOut, simT)) { h.intentKind = INTENT_EVACUATE; h.goalType = 'evacuate'; h.wpLen = 0; h.wpIdx = 0; h.needsReplan = false; } }
          else if (!halls.arrive(h, simT, true)) _tryAssign(h);
        }
        population.publishPose(h);
        continue;
      }
      if (h.st === ST_IN_VEHICLE) {
        h.prevX = h.x; h.prevY = h.y; h.prevZ = h.z;
        stepCitizenNeeds(h, tickDt, hourNow); indoorCnt++;
        if (h.railTrainId != null || h.busId != null) {
          if (mobility.stepRider(h, tickDt)) _tryAssign(h);
        } else if (h.drivenVehUid >= 0) mobility.stepDriver(h);
        else {
          h.stT -= tickDt;
          if (h.stT <= 0 && mobility.completeVehicleOrRegionalTrip(h)) _tryAssign(h);
        }
        population.publishPose(h);
        continue;
      }
      const subTick = h.st === ST_SEATED ? 0 : stepCadence(h, _simTick, tickDt, isMacroCruise(h, hasCityDis));
      if (subTick) {
        outdoorCnt++;
        if (h.st === ST_CROSS_ROAD || h.st === ST_WALK_SURFACE) crossings.occupy(h.x,h.z,h.y);
        if (PED_SPATIAL) PED_SPATIAL.insert(h.x, h.y, h.z, h.vx, h.vz, 0.40, h.st === ST_CROSS_ROAD ? 1 : 0);
        if (presenter && writeReal) population.present(presenter, h, subTick);
        continue;
      }
      h.prevX = h.x; h.prevY = h.y; h.prevZ = h.z; h.prevYaw = h.yaw; h.prevMv = h.mv; h.prevStride = h.stride; h.prevSit = h.sit; h.prevUmb = h.umb; h.prevAnimPhase = h.animPhase;
      const safeDt = h.st === ST_SEATED ? tickDt : (h._lastStepDt || tickDt);
      stepCitizenNeeds(h, safeDt, hourNow);

      outdoorCnt++;
      wCtx?.sampleHazard?.(h.x, h.y, h.z, _hazTmp);
      applyLocalCover(h,_hazTmp,ctx.disaster);
      const localRain = typeof rainFn === 'function' ? rainFn(h.x, h.z) : (wCtx?.rain || 0);
      const physMode = stepCitizenDisasterPhysics(h, _hazTmp, ctx, navWorld, safeDt, localRain, stats);
      const inPhys = physMode === 'void_pull' || physMode === 'disintegrated' || physMode === 'ballistic' || physMode === 'disintegrating';
      let inDisaster = inPhys;
      if (inPhys) {
        liveDisasterReacting++;
        stepPhysicsGait(h, safeDt, { inDisaster: true, disasterPose: h.disasterPose });
      } else {
        evaluateCitizenDisasterReaction(h, _hazTmp, ctx, safeDt, _disOut);
        if (h._disState === 'casualty') h.healthState = HEALTH_CASUALTY;
        if (physMode === 'burning' && h.healthState < HEALTH_INCAPACITATED) { _disOut.active = true; _disOut.pose = 'sprint'; _disOut.speedCap = 3.35; _disOut.isImmobilized = false; }
        witnessResponse(h,_disOut,_hazTmp,safeDt,_simTick,hasCityDis);
        inDisaster = _disOut.active;
        if (inDisaster) liveDisasterReacting++;
      }
      joints.update(h,ctx.CAM?.cur,safeDt,stats,ctx,navWorld,physMode,h.healthState===HEALTH_CASUALTY);
      commitCitizenTrauma(h, physMode, _hazTmp.eventId, citizenLedger, activities, queueManager, mobility, eventHook);
      if (physMode === 'disintegrated') { population.publishPose(h); continue; }
      if ((inDisaster || inPhys) && shouldDropPropInDisaster(h, _hazTmp, physMode, inDisaster)) dropCitizenProp(h, _hazTmp, droppedProps, stats);
      const wantUmb = localRain > 0.14 && h.st !== ST_SEATED && !inDisaster ? 1.0 : 0.0;
      h.umb += (wantUmb - h.umb) * Math.min(1, safeDt * 4.5);
      if (inDisaster && h.st === ST_BOARDING_TRANSIT) {
        mobility.abortBoarding(h);
        h.st = ST_WALK_SURFACE; h.wpLen = h.wpIdx = 0; h.needsReplan = false;
      }
      if (!inPhys && inDisaster) {
        if (h.st === ST_SEATED) { activities.standUpFromSeat(h); h.wpLen = h.wpIdx = 0; h.needsReplan = false; h.intentKind = INTENT_EVACUATE; h.goalType = 'evacuate'; }
        else if (h.st === ST_WAIT_GATE) { queueManager.releasePed(h); h.st = ST_WALK_SURFACE; h.waitReasonCode = WAIT_NONE; h.waitReasonLabel = ''; if (h.intentKind !== INTENT_EVACUATE) { h.wpLen = h.wpIdx = 0; h.needsReplan = false; } }
      }

      if (inPhys) {
        // Physics owns x/y/z/tumble; skip sidewalk steering & ground-violation audit below
      } else if (h.st === ST_SEATED) {
        h.stT -= safeDt; h.speed = h.vx = h.vz = h._lastStepDist = h._lastStepDy = 0;
        h.sit += (1.0 - h.sit) * Math.min(1, safeDt * 6.0);
        stepPhysicsGait(h, safeDt, { isSeated: true });
        if (h.stT <= 0 || localRain > 0.40) { activities.standUpFromSeat(h); _tryAssign(h); }
      } else if (h.st === ST_WAIT_GATE) {
        h.stT += safeDt; h.speed = h.vx = h.vz = h._lastStepDist = h._lastStepDy = 0;
        h.sit *= Math.max(0, 1 - safeDt * 6.0);
        queueManager.stepQueuedPed(h, safeDt, spatialHash);
        if (h.waitReasonCode === WAIT_CROSSWALK_SIGNAL || h.waitReasonCode === WAIT_CROSSWALK_GAP) {
          const dx = h.waitTargetX - h.x, dz = h.waitTargetZ - h.z, dl = Math.hypot(dx, dz) || 1;
          const gate = activities.isCrosswalkSafeToEnter(h.x, h.z, dx / dl, dz / dl);
          if (gate.allow) {
            queueManager.releasePed(h); h.st = ST_CROSS_ROAD; h.stT = 0;
            h.waitReasonCode = WAIT_NONE; h.waitReasonLabel = ''; h._yellowSprintLogged = false; stats.crosswalkCrossings++;
          }
        } else if (h.waitReasonCode === WAIT_TRANSIT_ARRIVAL) {
          if (mobility.tryBoardWaitingTransit(h)) queueManager.releasePed(h);
          else if (h.stT >= h.waitMaxT) { queueManager.releasePed(h); h.st = ST_WALK_SURFACE; h.waitReasonCode = WAIT_NONE; _tryAssign(h); }
        } else if (h.stT >= h.waitMaxT) {
          queueManager.releasePed(h); h.st = ST_WALK_SURFACE; h.waitReasonCode = WAIT_NONE; _tryAssign(h);
        }
        stepPhysicsGait(h, safeDt, { isBoarding: h.st === ST_BOARDING_TRANSIT, isWaiting: h.speed < 0.12, actualDs: h._lastStepDist });
      } else if (h.st === ST_BOARDING_TRANSIT) {
        h.stT -= safeDt;
        mobility.approachEntrance(h, safeDt, committer);
        stepPhysicsGait(h, safeDt, { isBoarding: true, inDisaster, disasterPose: _disOut.pose });
        if (h.stT <= 0) {
          mobility.finishBoarding(h);
        }
      } else if (h.st === ST_CLIMB_LINK) {
        const du = (1.05 * safeDt) / Math.max(0.5, h.climbLen);
        const prevY = h.y;
        h.climbU = Math.min(1, h.climbU + du);
        h.x = h.climbX0 + (h.climbX1 - h.climbX0) * h.climbU;
        h.y = h.climbY0 + (h.climbY1 - h.climbY0) * h.climbU;
        h.z = h.climbZ0 + (h.climbZ1 - h.climbZ0) * h.climbU;
        h.speed = 1.05;
        h._lastStepDist = Math.hypot(h.x - h.prevX, h.z - h.prevZ);
        h._lastStepDy = h.y - prevY;
        stepPhysicsGait(h, safeDt, { isClimbing: true, climbDir: h.climbY1 >= h.climbY0 ? 1 : -1, inDisaster, disasterPose: _disOut.pose });
        if (h.climbU >= 1) h.st = ST_WALK_SURFACE;
      } else {
        // WALK_SURFACE & CROSS_ROAD
        h.sit *= Math.max(0, 1 - safeDt * 6.0);
        if (inDisaster && _disOut.isImmobilized) {
          h.speed = 0; h.vx = 0; h.vz = 0; h._lastStepDist = 0; h._lastStepDy = 0;
          if (Number.isFinite(_disOut.facingYaw)) h.yaw = _disOut.facingYaw;
          stepPhysicsGait(h, safeDt, { inDisaster: true, disasterPose: _disOut.pose });
        } else if (eventHook.evaluatePedEventStep(h, safeDt, inDisaster)) {
          h._lastStepDist = Math.hypot(h.x - h.prevX, h.z - h.prevZ);
          h._lastStepDy = h.y - h.prevY;
          stepPhysicsGait(h, safeDt, { isWaiting: h.speed < 0.08, inDisaster, disasterPose: _disOut.pose, actualDs: h._lastStepDist });
        } else if (inDisaster) {
          escape.update(h,_disOut,safeDt,simT);
          h.needsReplan = false;
          if (h._evacPlanCD > 0) h._evacPlanCD = Math.max(0, h._evacPlanCD - safeDt);
          if (!h._roadExit && h.wpIdx >= h.wpLen && pathBudget > 0 && pathPlanner.hasBudget() && !(h._evacPlanCD > 0)) {
            pathBudget--; if (!intentPlanner.assignDisasterEvacuationGoal(h, _disOut, simT)) h._evacPlanCD = 1.6;
          }
          h.intentKind = INTENT_EVACUATE;
          let rawDirX = 0, rawDirZ = 0;
          if (h.wpIdx < h.wpLen) {
            let dx = h.wpX[h.wpIdx] - h.x, dz = h.wpZ[h.wpIdx] - h.z, dWp = Math.hypot(dx, dz);
            if (dWp <= (h._escapePath ? .12 : h.wpIdx === h.wpLen - 1 ? 1.45 : 1.15)) {
              h.wpIdx++;
              if (h.wpIdx >= h.wpLen) { _onGoalReached(h, simT, true, _disOut); dWp = 0; }
              else { dx = h.wpX[h.wpIdx] - h.x; dz = h.wpZ[h.wpIdx] - h.z; dWp = Math.hypot(dx, dz); }
            }
            if (dWp > 1e-4 && (h.st === ST_WALK_SURFACE || h.st === ST_CROSS_ROAD)) { rawDirX = dx / dWp; rawDirZ = dz / dWp; }
          }
          if (rawDirX === 0 && rawDirZ === 0 && (h.st === ST_WALK_SURFACE || h.st === ST_CROSS_ROAD)) {
            intentPlanner.pickTacticalFleeDir(h, _disOut.fleeDirX, _disOut.fleeDirZ, safeDt, _fleeDir);
            rawDirX = _fleeDir.x; rawDirZ = _fleeDir.z;
          }
          if (h.st === ST_WALK_SURFACE || h.st === ST_CROSS_ROAD) {
            navWorld.sample(h.x, h.z, h.y, _smpNow); navWorld.sample(h.x + rawDirX * 0.75, h.z + rawDirZ * 0.75, h.y, _smpTry);
            if (h.st === ST_WALK_SURFACE && _smpTry.isCrosswalk) h.st = ST_CROSS_ROAD;
            computeSteerCommand(h, rawDirX, rawDirZ, _smpNow, spatialHash, safeDt, _steerOut, null);
            evaluateLocomotionTempo(h, { inDisaster: true, disasterSpeedCap: _disOut.speedCap, localRain }, _tempoOut);
            const moved = escape.move(h,committer,_steerOut,rawDirX,rawDirZ,_tempoOut.wantSpd,safeDt);
            if (moved && (h._lastStepFwdDot ?? 1) >= 0.45) {
              h.blockedT = 0; navWorld.sample(h.x, h.z, h.y, _smpNow);
              if (h.st === ST_CROSS_ROAD && !_smpNow.isCrosswalk && _smpNow.walkable) h.st = ST_WALK_SURFACE;
            } else h.blockedT += safeDt;
            stepPhysicsGait(h, safeDt, { inDisaster: true, disasterPose: _disOut.pose, isJogging: _tempoOut.isJogging, isSprinting: _tempoOut.isSprinting, actualDs: h._lastStepDist, stepDy: h._lastStepDy });
          }
        } else if (h._escHoldT > 0) {
          stepStickyEscape(h, committer, navWorld, safeDt, 1.05, false);
          stepPhysicsGait(h, safeDt, { actualDs: h._lastStepDist, stepDy: h._lastStepDy });
          if (h._escHoldT <= 0) { h.progRefX = h.x; h.progRefZ = h.z; h.progT = simT; _tryAssign(h); }
        } else if (h.needsReplan || !h.wpLen) {
          if (!(h._routeRetryAt > simT)) _tryAssign(h);
          if (h.needsReplan && h.st===ST_WALK_SURFACE && !h.wpLen && !h.seatRef && !(h.reservedBayIdx>=0)) escape.approach(h,simT);
          h.speed = h.vx = h.vz = h._lastStepDist = h._lastStepDy = 0;
          stepPhysicsGait(h, safeDt, { isWaiting: true, inDisaster, disasterPose: _disOut.pose });
        } else if (h.wpIdx >= h.wpLen) {
          _onGoalReached(h, simT);
        } else {
          let wx = h.wpX[h.wpIdx], wz = h.wpZ[h.wpIdx];
          let dx = wx - h.x, dz = wz - h.z;
          let distWp = Math.hypot(dx, dz);
          const reachR = h.goalType==='approach' && h.wpLen>1 ? .18 : (h.wpIdx === h.wpLen - 1) ? 1.45 : 1.15;
          if (distWp <= reachR) {
            h.wpIdx++;
            if (h.wpIdx >= h.wpLen) { _onGoalReached(h, simT); distWp = 0; }
            else { wx = h.wpX[h.wpIdx]; wz = h.wpZ[h.wpIdx]; dx = wx - h.x; dz = wz - h.z; distWp = Math.hypot(dx, dz); }
          }

          if (distWp > 1e-4 && (h.st === ST_WALK_SURFACE || h.st === ST_CROSS_ROAD)) {
            const rawDirX = dx / distWp, rawDirZ = dz / distWp;
            navWorld.sample(h.x, h.z, h.y, _smpNow);
            navWorld.sample(h.x + rawDirX * 0.75, h.z + rawDirZ * 0.75, h.y, _smpTry);

            if (h.st === ST_WALK_SURFACE && !_smpNow.isCrosswalk && _smpTry.isCrosswalk) {
              const gate = activities.isCrosswalkSafeToEnter(h.x, h.z, rawDirX, rawDirZ);
              if (!gate.allow) {
                h.st = ST_WAIT_GATE; h.stT = 0;
                h.waitReasonCode = gate.code; h.waitReasonLabel = gate.label;
                h.waitTargetX = wx; h.waitTargetZ = wz;
                h.speed = 0; h.vx = 0; h.vz = 0; h._lastStepDist = 0;
                stepPhysicsGait(h, safeDt, { isWaiting: true, inDisaster });
              } else {
                h.st = ST_CROSS_ROAD;
                h._yellowSprintLogged = false;
                stats.crosswalkCrossings++;
              }
            }
            if (h.st === ST_WALK_SURFACE || h.st === ST_CROSS_ROAD) {
              const buddyPed = (h.buddyId >= 0 && h.buddyId < PEDS.length) ? PEDS[h.buddyId] : null;
              const wasOvt = Boolean(h._isOvertaking);
              computeSteerCommand(h, rawDirX, rawDirZ, _smpNow, spatialHash, safeDt, _steerOut, buddyPed, localCrowdNav);
              if (stepBenchRepulsion(h, navWorld.verifiedSeats, _benchF)) { const bx = _steerOut.dirX + _benchF.x * 0.65, bz = _steerOut.dirZ + _benchF.z * 0.65, bl = Math.hypot(bx, bz); if (bl > 1e-4) { _steerOut.dirX = bx / bl; _steerOut.dirZ = bz / bl; } }
              if(h.st===ST_WALK_SURFACE && !_smpNow.isCrosswalk && Math.hypot(wx-h.x,wz-h.z)>1.2)
                steerPastObstacle(h,navWorld,ctx.disaster,_smpTry,_smpTry,_steerOut,safeDt);
              if (h._isOvertaking && !wasOvt) stats.overtakes++;

              let crosswalkUrgent = false;
              if (h.st === ST_CROSS_ROAD) crosswalkUrgent = activities.queryMidCrosswalkUrgency(h.x, h.z).urgent;
              let catchingTransit = false;
              if (h.goalType === 'rail_station' && h.goalObj) {
                catchingTransit = Boolean(mobility.findArrivingTrainNear(h.goalObj));
              } else if (h.goalType === 'halte_tj' && h.goalObj) {
                catchingTransit = Boolean(mobility.findArrivingBusNear(h.goalObj));
              }
              evaluateLocomotionTempo(h, { inDisaster, disasterSpeedCap: _disOut.speedCap, localRain, crosswalkUrgent, catchingTransit, buddyPed }, _tempoOut);
              if (_tempoOut.hasteMode === 'yellow_sprint' && !h._yellowSprintLogged) {
                h._yellowSprintLogged = true;
                stats.yellowLightSprints++;
              }

              const pace = h.st===ST_WALK_SURFACE && !_tempoOut.isSprinting && !_tempoOut.isJogging && !h._injured ? 1.16 : 1;
              const wantSpd = _tempoOut.wantSpd * _steerOut.speedScale * pace;
              const allowXw = (h.st === ST_CROSS_ROAD) || _smpNow.isCrosswalk;
              const moved = committer.commitStep(h, _steerOut.dirX, _steerOut.dirZ, wantSpd, safeDt, allowXw);

              if (moved && (h._lastStepFwdDot ?? 1) >= 0.55) {
                h.blockedT = 0;
                navWorld.sample(h.x, h.z, h.y, _smpNow);
                if (h.st === ST_CROSS_ROAD && !_smpNow.isCrosswalk && _smpNow.walkable) {
                  h.st = ST_WALK_SURFACE;
                  h._yellowSprintLogged = false;
                }
              } else if (!_steerOut.yielding) {
                h.blockedT += safeDt;
              }

              const curGoalD = Math.hypot(h.goalX - h.x, h.goalZ - h.z);
              const netDisp = Math.hypot(h.x - h.progRefX, h.z - h.progRefZ);
              if (h.progGoalD - curGoalD >= 1.0 || netDisp >= 2.8) {
                h.progGoalD = curGoalD; h.progRefX = h.x; h.progRefZ = h.z; h.progT = simT; h.turnAccum = 0;
              } else if (h.blockedT >= 0.55 || (simT - h.progT >= 2.6 && netDisp < 1.0) || (h.turnAccum > 6.0 && netDisp < 1.4)) {
                if (h.turnAccum > 6.0 && netDisp < 1.4) stats.livelockSpins++;
                h.blockedT = 0; h.turnAccum = 0; h.dodgeLockT = 0; h.progT = simT;
                if(h.goalType==='approach'){
                  h.wpLen=h.wpIdx=0;
                  h.needsReplan=true;
                  h._localRetryAt=simT+.35;
                } else if (pathBudget > 0 && pathPlanner.replanAroundObstacle(h, simT, 2.2)) {
                  pathBudget--;
                } else {
                  if (h.goalType === 'building' && h.goalObj && h.routeMem) h.routeMem.markFailedPortal(h.goalObj.id, simT, 30);
                  if (beginStickyEscape(h, navWorld, -rawDirX, -rawDirZ, _fleeDir, stats, simT, true)) { h.wpLen = h.wpIdx = 0; }
                  else _tryAssign(h);
                }
              }

              stepPhysicsGait(h, safeDt, {
                inDisaster, disasterPose: _disOut.pose,
                isJogging: _tempoOut.isJogging, isSprinting: _tempoOut.isSprinting,
                actualDs: h._lastStepDist, stepDy: h._lastStepDy,
              });
            }
          }
        }
      }

      population.publishPose(h);
      if (h.st === ST_IN_VEHICLE || h.st === ST_INDOOR) continue;
      if (h.st === ST_CROSS_ROAD || h.st === ST_WALK_SURFACE) crossings.occupy(h.x,h.z,h.y);
      if (PED_SPATIAL) {
        PED_SPATIAL.insert(h.x, h.y, h.z, h.vx, h.vz, 0.40, h.st === ST_CROSS_ROAD ? 1 : 0);
      }

      if (!inPhys && h._disState !== 'casualty') {
        if (!h._portalTransitionTick && safeDt > 0 && Math.hypot(h.x - h.prevX, h.z - h.prevZ) > MAX_STEP_SPEED_MPS * Math.max(safeDt, 0.05) + TELEPORT_EPS_M) stats.silentTeleports++;
        navWorld.sample(h.x, h.z, h.y, _smpNow);
        if (!navWorld.isInCertifiedRegion(h.x, h.z)) liveOutside++;
        if (_smpNow.isBusway) liveBusway++;
        else if (_smpNow.isRoad && h.st !== ST_CROSS_ROAD) liveCarriageway++;
        else if (_smpNow.surf === SURF_SOLID) liveSolid++;
        if (Math.abs(h.y - _smpNow.y) > 0.35 && h.st !== ST_CLIMB_LINK) liveFloating++;
      }

      if (presenter && writeReal) population.present(presenter, h, 0);
    }

    spatialHash.rebuild(PEDS);
    if ((_simTick & 7) === 0) stats.overlapPairs = countPhysicalOccupancyOverlaps(PEDS, spatialHash);
    stats.activeHumans = PEDS.length;
    stats.outdoorHumans = outdoorCnt;
    stats.indoorHumans = indoorCnt;
    stats.outsideCertifiedRegion = liveOutside;
    stats.buswayIntrusions += liveBusway;
    stats.carriagewayIntrusions += liveCarriageway;
    stats.solidClips += liveSolid;
    stats.floatingCount = liveFloating;
    stats.queuedPeds = queueManager.getStats().queuedPeds;
    stats.disasterReacting = liveDisasterReacting;
    stats.citizenEventParticipants = eventHook.getActiveCount();
    stats.lastStepMs = +(((typeof performance !== 'undefined' ? performance.now() : 0) - t0)).toFixed(3);

    if (dt === 0 && presenter) presenter.interpolate(1.0);
  }

  const getAudit = () => buildPedestrianAudit({ PEDS, navWorld, spatialHash, catalog, stats, presenter, lastDt: _lastDt });

  function resetDisasterStates() {
    crossings.begin(); marks.reset(); joints.reset(); stats.witnessReports = stats.jointActivations = 0;
    clearDroppedProps(droppedProps);
    for (let i = 0; i < PEDS.length; i++) resetCitizenDisasterPhysics(PEDS[i], navWorld);
    stats.outsideCertifiedRegion = stats.buswayIntrusions = stats.carriagewayIntrusions = stats.solidClips = stats.floatingCount = stats.silentTeleports = stats.livelockSpins = stats.disintegrated = stats.ballisticLaunches = stats.burningIgnitions = stats.indoorEvacuations = stats.disasterDriverEgress = stats.propsDropped = stats.trapEscapes = 0;
  }
  return {
    PEDS, PED_TILES, stepPeds, getPedById: population.getPedById, getAudit, resetDisasterStates,
    stats, spatialHash, catalog, gambirVenues: catalog.venues, gambirLandmarks: catalog.landmarks,
  };
}

export * from './contracts/states.js';
export * from './contracts/invariants.js';
export * from './spatial/regional-graph.js';
