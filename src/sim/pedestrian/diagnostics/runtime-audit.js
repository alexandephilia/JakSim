/**
 * Zero-Exclusion Runtime Diagnostics & 8-Invariant Audit Telemetry.
 */
import { evaluatePedestrianInvariants } from '../contracts/invariants.js';
import { REGIONAL_CONNECTIVITY_GRAPH } from '../spatial/regional-graph.js';

export function createPedestrianStats() {
  return {
    activeHumans: 0,
    spawnShortfall: 0,
    presentationMutations: 0,
    outdoorHumans: 0,
    indoorHumans: 0,
    outsideCertifiedRegion: 0,
    buswayIntrusions: 0,
    carriagewayIntrusions: 0,
    solidClips: 0,
    floatingCount: 0,
    overlapPairs: 0,
    livelockSpins: 0,
    silentTeleports: 0,
    adaptiveReplans: 0,
    crossRegionArrivals: 0,
    crossRegionDepartures: 0,
    buildingEntries: 0,
    buildingExits: 0,
    crosswalkCrossings: 0,
    yellowLightSprints: 0,
    overtakes: 0,
    queuedPeds: 0,
    disasterReacting: 0,
    disintegrated: 0,
    ballisticLaunches: 0,
    burningIgnitions: 0,
    indoorEvacuations: 0,
    disasterDriverEgress: 0,
    citizenEventParticipants: 0,
    prayerTrips: 0,
    transitBoardings: 0,
    transitAlightings: 0,
    railArrivalWaves: 0,
    dropoffArrivals: 0,
    parkingTransfers: 0,
    parkingDepartures: 0,
    parkingArrivals: 0,
    seatsUsed: 0,
    propsDropped: 0,
    trapEscapes: 0,
    pathPlans: 0,
    pathFails: 0,
    stepRejects: 0,
    simTimeAdvanced: 0,
    lastStepMs: 0,
  };
}

export function buildPedestrianAudit({ PEDS, navWorld, spatialHash, catalog, stats, presenter, lastDt = 0.05 }) {
  const byState = {};
  const byRole = {};
  const byIntent = {};
  const byPace = {};
  let crossRegionActive = 0, backpackCount = 0, propCarriers = 0;
  let voidPullCount = 0, voidAbsorbedCount = 0, casualtyCount = 0;

  for (let i = 0; i < PEDS.length; i++) {
    const h = PEDS[i];
    if (!h || !h.active) continue;
    if (h._inVoidPull) voidPullCount++;
    if (h._absorbedByVoid) voidAbsorbedCount++;
    if (h._disState === 'casualty' || h._disintegrated) casualtyCount++;
    byState[h.st] = (byState[h.st] || 0) + 1;
    byRole[h.role] = (byRole[h.role] || 0) + 1;
    byIntent[h.intentKind] = (byIntent[h.intentKind] || 0) + 1;
    if (h.paceTrait) byPace[h.paceTrait] = (byPace[h.paceTrait] || 0) + 1;
    if (h.crossRegionOrigin) crossRegionActive++;
    if (h.hasBackpack) backpackCount++;
    if (h.propType > 0) propCarriers++;
  }

  const invariants = evaluatePedestrianInvariants(PEDS, navWorld, spatialHash, stats, lastDt);
  const passedInvariants = [
    invariants.identityPersistence,
    invariants.spatialContinuity,
    invariants.physicalOccupancy,
    invariants.adaptiveNavigation,
    invariants.semanticAwareness,
    invariants.autonomousIntent,
    invariants.clockIndependence,
    invariants.renderIndependence,
  ].filter(Boolean).length;

  return {
    engine: 'modular_pedestrian_v2',
    validationRegion: 'gambir_core',
    legacyHumanEngineRemoved: true,
    fallbackSpawningDisabled: true,
    certifiedRegions: navWorld.getStats().certifiedRegions,
    regionalGraphEdges: REGIONAL_CONNECTIVITY_GRAPH.edges.length,
    invariantsPassed: `${passedInvariants}/8`,
    invariants,
    ...stats,
    crossRegionActive,
    backpackCount,
    propCarriers,
    voidPullCount,
    voidAbsorbedCount,
    casualtyCount,
    gambirVenuesVerified: catalog.venues.length,
    gambirLandmarksVerified: catalog.landmarks.length,
    gambirParkingVerified: catalog.parking.length,
    byState,
    byRole,
    byIntent,
    byPace,
    presenter: presenter?.getStats?.() || null,
    navWorld: navWorld.getStats(),
  };
}
