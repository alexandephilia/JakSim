/**
 * Modular Traffic Contracts & 8 Non-Negotiable Vehicle/Transit Invariants
 * (`src/sim/traffic/contracts/invariants.js`).
 *
 * Mirrors `src/sim/pedestrian/contracts/invariants.js` so vehicles, TransJakarta,
 * Mikrotrans, and parking obey the exact same empirical correctness-before-density
 * discipline across Gambir Validation Region #1 and future Jakarta slices.
 *
 * Pure ES Module — Zero Three.js, Deterministic.
 */

export const TRAFFIC_MODES = Object.freeze([
  'private_car', 'private_moto', 'ojol', 'taxi', 'transjakarta', 'mikrotrans', 'freight', 'emergency',
]);

export const TRAFFIC_INVARIANT_NAMES = Object.freeze([
  'zeroPhantomStops',
  'zeroSameEdgeOverlaps',
  'zeroInvalidLhtTurns',
  'zeroJunctionDeadlocks',
  'apillSignalCompliance',
  'crosswalkPedestrianYield',
  'vehicleOwnershipConserved',
  'clockIndependence',
]);

/**
 * Evaluate the 8 Traffic Architecture Invariants against live telemetry from
 * `traffic.js` (`__tollTrafficAudit`), `junctionController`, `vehicleLedger`, and `worldContext`.
 */
export function evaluateTrafficInvariants(audit, opts = {}) {
  const phantomStopped = audit?.phantomStopped ?? audit?.unknownStops ?? 0;
  const overlaps       = audit?.satOverlaps ?? audit?.sameEdgeOverlaps ?? 0;
  const wrongWay       = audit?.wrongWayCount ?? 0;
  const deadlocks      = audit?.unresolvedDeadlocks ?? 0;
  const signalViol     = audit?.signalViolations ?? 0;
  const pedStrikes     = audit?.crosswalkStrikes ?? 0;
  const vehCount       = audit?.activeVehicles ?? audit?.totalVehicles ?? 0;
  const simMoving      = opts.simTimeAdvanced === undefined ? true : (opts.simTimeAdvanced > 0);
  const ownedConserved = (audit?.orphanedVehicles ?? 0) === 0;

  const inv = {
    zeroPhantomStops: phantomStopped === 0,
    zeroSameEdgeOverlaps: overlaps === 0,
    zeroInvalidLhtTurns: wrongWay === 0,
    zeroJunctionDeadlocks: deadlocks === 0,
    apillSignalCompliance: signalViol === 0,
    crosswalkPedestrianYield: pedStrikes === 0,
    vehicleOwnershipConserved: ownedConserved,
    clockIndependence: simMoving,
    counts: {
      activeVehicles: vehCount,
      phantomStopped,
      overlaps,
      wrongWay,
      deadlocks,
      signalViol,
      pedStrikes,
    },
  };
  const passed = TRAFFIC_INVARIANT_NAMES.filter(k => inv[k]).length;
  inv.passed = `${passed}/${TRAFFIC_INVARIANT_NAMES.length}`;
  return inv;
}
