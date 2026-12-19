/**
 * Zero-Exclusion Runtime Diagnostics & 8-Invariant Audit Telemetry.
 */
import { evaluatePedestrianInvariants } from '../contracts/invariants.js';
import { REGIONAL_CONNECTIVITY_GRAPH } from '../spatial/regional-graph.js';

export function createPedestrianStats() {
  return {
    activeHumans: 0,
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
    transitBoardings: 0,
    transitAlightings: 0,
    parkingTransfers: 0,
    parkingDepartures: 0,
    parkingArrivals: 0,
    seatsUsed: 0,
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
  let crossRegionActive = 0;
  let backpackCount = 0;
  let propCarriers = 0;

  for (let i = 0; i < PEDS.length; i++) {
    const h = PEDS[i];
    if (!h || !h.active) continue;
    byState[h.st] = (byState[h.st] || 0) + 1;
    byRole[h.role] = (byRole[h.role] || 0) + 1;
    byIntent[h.intentKind] = (byIntent[h.intentKind] || 0) + 1;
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
    gambirVenuesVerified: catalog.venues.length,
    gambirLandmarksVerified: catalog.landmarks.length,
    gambirParkingVerified: catalog.parking.length,
    byState,
    byRole,
    byIntent,
    presenter: presenter?.getStats?.() || null,
    navWorld: navWorld.getStats(),
  };
}
