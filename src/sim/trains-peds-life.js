import { createVehicleSnapshot } from './vehicle-snapshot.js';
import * as THREE from 'three';
import { createRegionalIntelligence } from './regional-intelligence.js';
import { ensureWorldSimRegistry } from '../world/arch/world-sim-registry.js';
import { createWorldSpatialIndex } from './world-spatial-index.js';
import { createRoadSpatialAwareness } from './spatial/road-spatial-awareness.js';
import { createWorldStateStore } from './world-state-store.js';
import {
  CitywideAffordanceRegistry,
  isDepotStation,
} from './citywide-world-intelligence.js';
import { createWorldContext, bindCitySchedBridge } from './world-context.js';
import { createTripTransactionManager } from './trip-transactions.js';
import {
  createCitizenLedger,
  LIVING_DESKTOP_CITIZENS,
  LIVING_MOBILE_CITIZENS,
  DEFAULT_DESKTOP_ACTIVE_SLOTS,
  DEFAULT_MOBILE_ACTIVE_SLOTS,
} from './citizen-ledger.js';
import { createPopulationField } from './population-field.js';
import { createBuildingOccupancyGpu, computeBuildingOccTexel } from './building-occupancy-gpu.js';
import {
  createLocalCrowdNavigator,
  PED_VERTICAL_SLAB_M,
} from './local-crowd-nav.js';
import { initRailEngine } from './rail/rail-engine.js';
import { buildRailAudit } from './rail/audit.js';
import { createNavWorldTiles } from './pedestrian/spatial/nav-field-tiles.js';
import { createHumanPresenter } from './pedestrian/rendering/presenter.js';
import { createNavDebugOverlay } from './pedestrian/rendering/nav-debug-overlay.js';
import { createPedestrianSystem } from './pedestrian/index.js';
import { attachPedestrianAuditHud } from './pedestrian/diagnostics/audit-hud.js';
import { setCertifiedRegionActive } from './pedestrian/spatial/regional-graph.js';
import { createWorldEventDirector } from './events/world-event-director.js';
import { registerTrafficIncidentHandlers } from './events/traffic-incidents.js';
import { registerVenueLifeHandlers } from './events/venue-life-events.js';
import { registerCitizenEventHandlers } from './events/citizen-random-events.js';
import { buildGambirTrafficAudit } from './traffic/diagnostics/gambir-traffic-audit.js';
import { initAmbientCityLife } from './ambient-city-life.js';
export async function initTrainsPedsLife(ctx) {
  const { CFG, CITY_SCHED, REC, STOPS, WORLD_ANCHORS, centroid, inBld, loaderSet, pts2, roadNear, scene, tick0 } = ctx;

  /* ---- Layer 0 & Layer 2: Authoritative World Registry + WorldContext ---- */
  const worldSimRegistry = ensureWorldSimRegistry(ctx);
  const wCtx = ctx.worldContext || (ctx.worldContext = createWorldContext({
    hour: ctx.ENV?.hour ?? 9.0,
    dayMode: CITY_SCHED?.dayMode ?? 0,
  }));
  if (CITY_SCHED) bindCitySchedBridge(CITY_SCHED, wCtx);
  const txMgr = ctx.tripTransactions || (ctx.tripTransactions = createTripTransactionManager(ctx, {
    existingHailPool: ctx.tripBridge?.expandHailPool?.(128) || null,
    rideHailSlots: 128,
  }));

  /* ---- Layer 4A: Extracted Indonesian Rail Engine (KRL / KAI / MRT / LRT) ---- */
  const {
    TRAINS, RAIL_STATIONS, TRAIN_MESHES, railCrossings, stepTrain, trainAt, trainAtInto,
  } = await initRailEngine(ctx, { wCtx, txMgr });

  /* ---- Layer 3: Authoritative Ledgers, Affordances, Population Field & Living Windows ---- */
  loaderSet('Peta navigasi dunia & warga Gambir…', 0.82);
  await tick0();

  const HALTE_DECKS = WORLD_ANCHORS?.halteDecks || [];
  const PKL_DATA = (typeof window !== 'undefined' && window.__PKL_SPOTS) ? window.__PKL_SPOTS : [];
  const PASSENGER_RAIL_STATIONS = RAIL_STATIONS.filter(st => !isDepotStation(st));

  const CITY_INTEL = new CitywideAffordanceRegistry(256,ctx);
  CITY_INTEL.ingestBuildings(ctx.MODB || [], ctx.PARCEL_STORE || null);
  if (typeof CITY_INTEL.ingestBespokeBuildings === 'function') {
    CITY_INTEL.ingestBespokeBuildings(ctx.WORLD_B_EXTRA_BLDG || [], ctx.PARCEL_STORE || null, { bespokeIds: ctx.BESPOKE_DET_IDS || null });
    const rawBldgs = REC?.b;
    if (rawBldgs && rawBldgs.length && typeof pts2 === 'function') {
      const hpRecovered = [];
      for (let i = 0; i < rawBldgs.length; i++) {
        const r = rawBldgs[i];
        if (!r || !r.hp || !r.r || !r.r[0]) continue;
        if (r.id && CITY_INTEL.byOsmId.has(r.id)) continue;
        const ring = pts2(r.r[0]);
        if (!ring || ring.length < 3) continue;
        const c = typeof centroid === 'function' ? centroid(ring) : [ring[0][0], ring[0][1]];
        let area2 = 0;
        for (let k = 0; k < ring.length; k++) {
          const a = ring[k], b = ring[(k + 1) % ring.length];
          area2 += a[0] * b[1] - b[0] * a[1];
        }
        hpRecovered.push({ r, ring, c, A: Math.max(80, Math.abs(area2) * 0.5), isBespoke: true });
      }
      if (hpRecovered.length) {
        CITY_INTEL.ingestBespokeBuildings(hpRecovered, ctx.PARCEL_STORE || null, { bespokeIds: ctx.BESPOKE_DET_IDS || null });
      }
    }
  }
  {
    const OPEN_CODES = new Set(['pk', 'pv', 'pi', 'pl', 'rg', 'gd', 'gr']);
    const areaRecs = [];
    const rawAreas = REC?.a || [];
    for (let i = 0; i < rawAreas.length; i++) {
      const a = rawAreas[i];
      if (!a || !OPEN_CODES.has(a.t) || !Array.isArray(a.r) || !a.r.length) continue;
      const rings = pts2 ? a.r.map(pts2) : a.r;
      if (!rings.length || !rings[0] || rings[0].length < 3) continue;
      areaRecs.push({ id: a.id || `area_${i}`, t: a.t, n: a.n || '', rings });
    }
    CITY_INTEL.ingestOpenSpaces(areaRecs, {
      greenPolys: ctx.GREEN || [],
      isBlockedPoint: (x, z) => Boolean((inBld && inBld(x, z, 0.45)) || (roadNear && roadNear(x, z, -1, 0.35))),
    });
  }
  CITY_INTEL.ingestWorldVenues(WORLD_ANCHORS?.venues || []);
  CITY_INTEL.ingestInteractions(WORLD_ANCHORS?.interactions || []);
  CITY_INTEL.ingestTransit(HALTE_DECKS, PASSENGER_RAIL_STATIONS, STOPS || []);
  CITY_INTEL.ingestPklSpots(WORLD_ANCHORS?.pklSpots || []);
  ctx.CITY_INTEL = CITY_INTEL;
  ctx.CITY_INTELLIGENCE = CITY_INTEL;
  ctx.cityIntel = CITY_INTEL;
  if (WORLD_ANCHORS) WORLD_ANCHORS.buildingPortals = CITY_INTEL.items;

  await tick0();
  const MAX_ACTIVE_SLOTS = CFG.mobileLite ? Math.max(DEFAULT_MOBILE_ACTIVE_SLOTS, 640) : Math.max(DEFAULT_DESKTOP_ACTIVE_SLOTS, 1600);
  const CITIZEN_CAPACITY = CFG.mobileLite ? Math.min(LIVING_MOBILE_CITIZENS, 32000) : Math.min(LIVING_DESKTOP_CITIZENS, 80000);
  const worldStore = ctx.worldStore || (ctx.worldStore = createWorldStateStore({ maxLeases: CFG.mobileLite ? 16384 : 65536 }));
  worldStore.buildings = CITY_INTEL;
  worldStore.trips = txMgr;
  worldStore.worldContext = wCtx;

  const populationField = createPopulationField().build(CITY_INTEL);
  ctx.populationField = populationField;
  if (typeof window !== 'undefined') window.__populationAudit = () => populationField.getAudit();

  const citizenLedger = createCitizenLedger({
    capacity: CITIZEN_CAPACITY,
    maxActiveSlots: MAX_ACTIVE_SLOTS,
    registry: CITY_INTEL,
    worldStore,
  });
  citizenLedger.seedCitywide(CITY_INTEL, wCtx);
  ctx.citizenLedger = citizenLedger;
  worldStore.citizens = citizenLedger;

  const bldgOccGpu = createBuildingOccupancyGpu(ctx, CITY_INTEL);
  populationField.scheduleFn = computeBuildingOccTexel;
  ctx.bldgOccGpu = bldgOccGpu;
  if (typeof window !== 'undefined') window.__bldgOccAudit = () => bldgOccGpu.getAudit();
  bldgOccGpu.update(wCtx, 0);

  /* ---- Layer 1: Unified Cross-Domain Spatial Substrate ---- */
  const localCrowdNav = createLocalCrowdNavigator({
    maxAgents: 1,
    useWorker: false,
  });
  localCrowdNav.obstacles.sampleHazardField = (x, y, z, out) => wCtx.sampleHazard(x, y, z, out);
  localCrowdNav.syncObstacles({
    trees: { list: ctx.TREES || [], culled: ctx.treeWind?.culled },
    packed: WORLD_ANCHORS?.streetObstacles || null,
  });
  if (WORLD_ANCHORS?._dynObsCircles?.length || WORLD_ANCHORS?._dynObsCaps?.length) {
    localCrowdNav.ingestPackedObstacles({ circles: WORLD_ANCHORS._dynObsCircles || null, capsules: WORLD_ANCHORS._dynObsCaps || null, tag: 0 });
    WORLD_ANCHORS._dynObsCircDrained = WORLD_ANCHORS._dynObsCircles?.length || 0;
    WORLD_ANCHORS._dynObsCapDrained = WORLD_ANCHORS._dynObsCaps?.length || 0;
  }
  ctx.localCrowdNav = localCrowdNav;

  /* Zero-GC 12 m Live Pedestrian Spatial Hash readable by `traffic.js` in O(1) */
  const _PED_SP_CELL = 12.0;
  const _PED_SP_INV = 1.0 / _PED_SP_CELL;
  const _PED_SP_BUCKETS = 2048;
  const _PED_SP_MASK = _PED_SP_BUCKETS - 1;
  const _PED_SP_CAP = MAX_ACTIVE_SLOTS + 64;
  const _pedSpHead = new Int32Array(_PED_SP_BUCKETS).fill(-1);
  const _pedSpNext = new Int32Array(_PED_SP_CAP).fill(-1);
  const _pedSpX = new Float32Array(_PED_SP_CAP);
  const _pedSpY = new Float32Array(_PED_SP_CAP);
  const _pedSpZ = new Float32Array(_PED_SP_CAP);
  const _pedSpVx = new Float32Array(_PED_SP_CAP);
  const _pedSpVz = new Float32Array(_PED_SP_CAP);
  const _pedSpR = new Float32Array(_PED_SP_CAP);
  const _pedSpRoad = new Uint8Array(_PED_SP_CAP);
  let _pedSpCount = 0;
  const _pedSpHash = (gx, gz) => (((gx * 73856093) ^ (gz * 19349663)) >>> 0) & _PED_SP_MASK;
  const PED_SPATIAL = {
    get count() { return _pedSpCount; },
    clear() { _pedSpHead.fill(-1); _pedSpCount = 0; },
    insert(x, y, z, vx = 0, vz = 0, r = 0.40, onRoad = 0) {
      if (_pedSpCount >= _PED_SP_CAP) return;
      const idx = _pedSpCount++;
      _pedSpX[idx] = x; _pedSpY[idx] = y; _pedSpZ[idx] = z;
      _pedSpVx[idx] = vx; _pedSpVz[idx] = vz; _pedSpR[idx] = r;
      _pedSpRoad[idx] = onRoad ? 1 : 0;
      const h = _pedSpHash(Math.floor(x * _PED_SP_INV), Math.floor(z * _PED_SP_INV));
      _pedSpNext[idx] = _pedSpHead[h];
      _pedSpHead[h] = idx;
    },
    queryCorridor(cx, cy, cz, hx, hz, fwdMin, fwdMax, halfW, out, onRoadOnly = false) {
      const res = out || { hit: false, minFwd: 1e9, pedX: 0, pedZ: 0 };
      res.hit = false; res.minFwd = 1e9; res.pedX = 0; res.pedZ = 0;
      if (_pedSpCount === 0) return res;
      const x1 = cx + hx * fwdMax, z1 = cz + hz * fwdMax;
      const x0 = cx + hx * fwdMin, z0 = cz + hz * fwdMin;
      const pad = halfW + 1.1;
      const gx0 = Math.floor((Math.min(x0, x1) - pad) * _PED_SP_INV);
      const gx1 = Math.floor((Math.max(x0, x1) + pad) * _PED_SP_INV);
      const gz0 = Math.floor((Math.min(z0, z1) - pad) * _PED_SP_INV);
      const gz1 = Math.floor((Math.max(z0, z1) + pad) * _PED_SP_INV);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          let i = _pedSpHead[_pedSpHash(gx, gz)];
          while (i !== -1) {
            if ((!onRoadOnly || _pedSpRoad[i]) && Math.abs(_pedSpY[i] - cy) <= PED_VERTICAL_SLAB_M) {
              const rx = _pedSpX[i] - cx, rz = _pedSpZ[i] - cz;
              const fwd = rx * hx + rz * hz;
              const pr = _pedSpR[i];
              if (fwd >= fwdMin - pr && fwd <= fwdMax + pr) {
                const lat = Math.abs(-rx * hz + rz * hx);
                const rx1 = rx + _pedSpVx[i] * 0.45, rz1 = rz + _pedSpVz[i] * 0.45;
                const lat1 = Math.abs(-rx1 * hz + rz1 * hx);
                const effW = halfW + pr;
                if (lat <= effW || (lat1 <= effW && (rx1 * hx + rz1 * hz) >= fwdMin - pr && (rx1 * hx + rz1 * hz) <= fwdMax + pr)) {
                  const fEdge = Math.max(0, fwd - pr);
                  if (fEdge < res.minFwd) {
                    res.hit = true; res.minFwd = fEdge; res.pedX = _pedSpX[i]; res.pedZ = _pedSpZ[i];
                  }
                }
              }
            }
            i = _pedSpNext[i];
          }
        }
      }
      return res;
    },
  };
  ctx.PED_SPATIAL = PED_SPATIAL;

  const regionsParam = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('regions') : null;
  if (regionsParam === 'all') setCertifiedRegionActive('all', true);
  else if (typeof location !== 'undefined' && regionsParam !== 'gambir') {
    for (const rid of ['thamrin_hi', 'tanah_abang_cideng', 'menteng_cikini']) setCertifiedRegionActive(rid, true);
  }
  const roadAwareness = createRoadSpatialAwareness(ctx);
  ctx.roadAwareness = roadAwareness;
  if (typeof window !== 'undefined') {
    window.__roadSpatialAudit = () => {
      const audit = roadAwareness.getAudit();
      const qOut = roadAwareness.queryRoadContext(-732.8, 203.5, 0.24, {});
      const rX = new Float64Array(48), rZ = new Float64Array(48);
      const rMeta = { streets: null, totalDistM: 0, crossingCount: 0, nodesExpanded: 0 };
      const rPts = roadAwareness.planCorridorRoute(-732.8, 203.5, -510, -334, rX, rZ, 48, { outMeta: rMeta });
      return {
        ...audit,
        sampleKebonKacangContext: {
          streetName: qOut.streetName,
          corridorRole: qOut.corridorRoleName,
          pedPriority: qOut.pedPriorityScore,
          distToCurbM: Number.isFinite(qOut.distToCurbM) ? +qOut.distToCurbM.toFixed(2) : null,
          distToJunctionM: Number.isFinite(qOut.distToJunctionM) ? +qOut.distToJunctionM.toFixed(2) : null,
          nearestCrossingDistM: Number.isFinite(qOut.nearestCrossingDistM) ? +qOut.nearestCrossingDistM.toFixed(2) : null,
          regionId: qOut.regionId,
        },
        sampleRouteKebonKacangToPatungKuda: {
          waypoints: rPts,
          totalDistM: +rMeta.totalDistM.toFixed(1),
          crossingCount: rMeta.crossingCount,
          nodesExpanded: rMeta.nodesExpanded,
          streets: (rMeta.streets || []).slice(0, 10),
        },
      };
    };
  }
  const navWorld = createNavWorldTiles(ctx, { maxTiles: CFG.mobileLite ? 256 : 640 });
  ctx.navWorld = navWorld;
  const worldSpatialIndex = createWorldSpatialIndex({ worldSimRegistry, navWorld, localCrowdNav, wCtx, roadAwareness });
  ctx.worldSpatialIndex = worldSpatialIndex;
  ctx.refreshCityIntelligence = createRegionalIntelligence(ctx);

  const _navSmpTmp = { walkable: false, surf: 0, y: 0.24, clearanceM: 0, gradX: 0, gradZ: 0 };
  ctx.sampleWalkSurfaceY = (x, z, baseY = 0.24, refY = NaN) => {
    navWorld.sample(x, z, Number.isFinite(refY) ? refY : baseY, _navSmpTmp);
    return _navSmpTmp.walkable ? _navSmpTmp.y : baseY;
  };
  const navDebugOverlay = createNavDebugOverlay(scene, navWorld, ctx);
  ctx._navDebugOverlay = navDebugOverlay;
  if (typeof window !== 'undefined') {
    window.__setNavDebug = (flag) => navDebugOverlay.setEnabled(flag);
    if (typeof location !== 'undefined' && /[?&]navDebug=1/.test(location.search)) {
      navDebugOverlay.setEnabled(true);
    }
  }

  /* ---- Layer 4B: Modular 10-Subsystem Pedestrian Engine & Read-Only Presenter ---- */
  const presenter = createHumanPresenter(ctx, { maxPeds: MAX_ACTIVE_SLOTS });
  const humanSim = createPedestrianSystem(ctx, {
    navWorld, wCtx, CITY_INTEL, citizenLedger, localCrowdNav, presenter, PED_SPATIAL,
  });
  ctx.humanSim = humanSim;
  const PEDS = humanSim.PEDS;
  const PED_TILES = humanSim.PED_TILES;
  ctx.PED_TILES = PED_TILES;

  /* Strictly disabled legacy extraPeds sink — ZERO fallback SPBU/legacy human spawns! */
  const extraPeds = { begin() { return null; }, push() {} };

  /* ---- Layer 4C: Ambient Non-Human City Life (Birds, Animals, PKL Glows, CFD Bikes) ---- */
  const ambient = initAmbientCityLife(ctx, {
    wCtx, worldStore, CITY_INTEL, citizenLedger, localCrowdNav,
    umbMat: presenter.umbMat, PEDS, PKL_DATA,
  });

  /* ---- Live Vehicle OBB Packer for Cross-Domain Pedestrian Avoidance ---- */
  const snapshot = createVehicleSnapshot(ctx, localCrowdNav);
  ctx.vehicleSnapshot = snapshot;

  /* ---- Unified Disaster -> Layer 0/1/3 Reactivity Bridge ---- */
  let _boundDisasterMob = null;
  let _hadActiveDisaster = false;
  function _ensureDisasterHooksBound() {
    const mob = ctx.disaster?.mobility || ctx.disasterMobility;
    if (!mob || mob === _boundDisasterMob || typeof mob.on !== 'function') return;
    _boundDisasterMob = mob;
    mob.on('onBuildingDamaged', (info) => {
      if (!info) return;
      const causeX = info.causePos?.x ?? info.doorway?.x ?? 0;
      const causeZ = info.causePos?.z ?? info.doorway?.z ?? 0;
      const displaced = (info.allDisplaced && info.allDisplaced.length)
        ? info.allDisplaced
        : ((info.evacuated && info.evacuated.length) ? info.evacuated : null);
      citizenLedger.onBuildingDamaged?.(info.osmId, info.state, causeX, causeZ, info.eventId || 1, displaced);
      const affId = CITY_INTEL.byOsmId?.get(info.osmId);
      if (affId !== undefined) {
        populationField.onAffordanceDamaged(affId, info.state, wCtx, info.state >= 3 ? 0.1 : info.state === 2 ? 0.015 : 0);
      }
      bldgOccGpu.markDirty();
      if (info.state >= 3 && info.doorway) {
        const dx = info.doorway.x, dz = info.doorway.z;
        worldSpatialIndex.applyDisasterBlockZone(info.osmId || `dmg_${Math.round(dx)}_${Math.round(dz)}`, dx - 9, dz - 9, dx + 9, dz + 9, info.state, 'collapsed_building');
      }
    });
  }

  let _macroAcc = 0;
  let _occAcc = 0;
  function stepPeds(dt) {
    const simDt = dt > 0 ? dt : 0;
    wCtx.simTime = (wCtx.simTime || 0) + simDt;
    if (ctx.state) ctx.state.simT = wCtx.simTime;

    _ensureDisasterHooksBound();
    const hasDis = !!(wCtx.disasterSeverity > 0.01 || wCtx.activeDisasterCount > 0 || ctx.disaster?.alien?.hasActive?.()
      || ctx.disaster?.quake?.main || ctx.disaster?.projectiles?.length || ctx.disaster?.ledger?.impacts?.length);
    if (hasDis) {
      _hadActiveDisaster = true;
    } else if (_hadActiveDisaster) {
      _hadActiveDisaster = false;
      citizenLedger.resetDisasters?.(wCtx.simTime);
      CITY_INTEL.resetDestruction?.();
      populationField.resetDisasters();
      bldgOccGpu.markDirty();
      worldSpatialIndex.clearDisasterBlockZones();
      humanSim.resetDisasterStates?.();
    }

    _macroAcc += simDt;
    // Advance bounded route/peak work on pedestrian ticks, not just the 450 ms macro clock.
    if (dt === 0 || _macroAcc >= 0.45 || !populationField.ready || !populationField.referencePeak) {
      _macroAcc = 0;
      populationField.update(wCtx);
    }
    _occAcc += simDt;
    if (dt === 0 || _occAcc >= 0.50) {
      const oDt = dt === 0 ? 0 : _occAcc;
      _occAcc = 0;
      bldgOccGpu.update(wCtx, oDt);
    }

    snapshot.publish();
    txMgr.beginBusFrame(ctx.state.BUS_DWELLS, null, simDt);
    txMgr.beginRailFrame(TRAINS, simDt);
    humanSim.stepPeds(simDt);
  }

  function interpolatePeds(alpha = 1.0) {
    presenter.interpolate(alpha);
  }

  /* ---- World Event Director (incidents, sports courts, GBK mega-events) ---- */
  const worldEvents = ctx.worldEvents || createWorldEventDirector({ ctx });
  registerTrafficIncidentHandlers(worldEvents);
  const venueEvents = registerVenueLifeHandlers(worldEvents, ctx);
  registerCitizenEventHandlers(worldEvents, ctx);
  if (typeof location !== 'undefined' && location.search) {
    const qs = new URLSearchParams(location.search);
    const evMode = qs.get('event');
    if (evMode) {
      CITY_SCHED.eventMode = evMode;
      venueEvents.syncEventMode(evMode);
    }
  }
  ctx.worldEvents = worldEvents;
  ctx.venueEvents = venueEvents;
  ctx.resources?.createScope?.('human-rig')?.trackCleanup?.(() => {
    venueEvents.dispose();
    presenter.dispose();
    navDebugOverlay.dispose();
    worldSpatialIndex.dispose();
    bldgOccGpu.dispose();
    if (ctx.vehicleSnapshot === snapshot) ctx.vehicleSnapshot = null;
    localCrowdNav.dispose();
  });

  /* ---- Runtime Audits & Query-Gated Validation HUD ---- */
  ctx.getPedById = humanSim.getPedById;
  if (typeof window !== 'undefined') {
    window.__getPedById = humanSim.getPedById;
    window.__gambirHumanAudit = () => humanSim.getAudit();
    window.__worldSimAudit = () => worldSpatialIndex.getAudit();
    window.__gambirTrafficAudit = () => buildGambirTrafficAudit(ctx);
    window.__npcAudit = () => {
      const ha = humanSim.getAudit();
      return {
        ...ha,
        totalPeds: citizenLedger.count,
        totalCitizens: citizenLedger.count,
        activePeds: PEDS.length,
        staticDecorativePeds: 0,
        unifiedLedgerOnly: true,
        pedMeshCount: presenter.pedMesh.count,
        mesoCrowdCount: presenter.pedMesoMesh.count,
        contactShadowsCount: presenter.pedShadowMesh.count,
        totalVisiblePeds: presenter.pedMesh.count + presenter.pedMesoMesh.count,
        humanRigBat: true,
        strideLocked: true,
        roleScaleShrinking: false,
        duplicateHumanMeshes: 0,
        urbanLife: {
          propsRendered: presenter.propCounts,
          bldgOccGpu: bldgOccGpu.getAudit(),
        },
        worldContext: wCtx.snapshot(),
        birds: ambient.BIRDS.length,
      };
    };
    window.__livingWorldAudit = () => {
      const cit = citizenLedger.getStats();
      const veh = ctx.vehicleLedger ? ctx.vehicleLedger.getAudit() : { count: 0 };
      const ani = ambient.animalLedger.getAudit();
      return {
        population: {
          totalCitizens: cit.totalCitizens,
          activeGambirHumans: PEDS.length,
          visPeds: presenter.pedMesh.count + presenter.pedMesoMesh.count,
          memoryMB: cit.memoryMB,
        },
        worldSim: worldSpatialIndex.getAudit(),
        gambirHuman: humanSim.getAudit(),
        gambirTraffic: buildGambirTrafficAudit(ctx),
        vehicles: veh,
        animals: { ...ani, visibleAnimals: ambient.animalMesh.count, visibleLeashes: ambient.leashMesh.count },
        macroVisible: { peds: 0, vehicles: ctx.vehMacroMesh?.visible ? (ctx.vehMacroMesh.count || 0) : 0 },
        fps: ctx.state?.fps ? Math.round(ctx.state.fps) : 0,
        hour: +(ctx.ENV?.hour ?? 0).toFixed(2),
      };
    };
    window.__railAudit = () => buildRailAudit(TRAINS, RAIL_STATIONS, railCrossings, txMgr);

    attachPedestrianAuditHud(ctx, {
      navDebugOverlay,
      getAudit: humanSim.getAudit,
      getWorldAudit: worldSpatialIndex.getAudit,
      getTrafficAudit: () => buildGambirTrafficAudit(ctx),
      presenter,
      trains: TRAINS,
    });
  }

  const _pedY = new THREE.Vector3(0, 1, 0);
  Object.assign(ctx, {
    BIRDS: ambient.BIRDS,
    CFD_BIKES: ambient.CFD_BIKES,
    PEDS,
    PED_SPATIAL,
    pedestrianSystem: humanSim,
    RAIL_STATIONS,
    TRAINS,
    TRAIN_MESHES,
    _pedY,
    cfdBikeMesh: ambient.cfdBikeMesh,
    extraPeds,
    interpolateLivingCity: ambient.interpolateLivingCity,
    interpolatePeds,
    ojolQueueMesh: ambient.ojolQueueMesh,
    pedBagMesh: presenter.pedBagMesh,
    pedGearMesh: presenter.pedGearMesh,
    pedMesh: presenter.pedMesh,
    pedMesoMesh: presenter.pedMesoMesh,
    pedPropMeshes: presenter.allPropMeshes,
    pedShadowMesh: presenter.pedShadowMesh,
    pedTrayMesh: presenter.pedTrayMesh,
    pklGlowMesh: ambient.pklGlowMesh,
    railCrossings,
    stepBirds: ambient.stepBirds,
    stepLivingCity: ambient.stepLivingCity,
    stepPeds,
    stepTrain,
    trainAt,
    trainAtInto,
    umbMesh: presenter.umbMesh,
  });
}
