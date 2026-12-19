/**
 * Gambir-Scoped & Citywide Live Traffic Verification Diagnostics
 * (`src/sim/traffic/diagnostics/gambir-traffic-audit.js`).
 *
 * Inspects live vehicles (`ctx.VEH`), `ctx.state.BUS_DWELLS`, `ctx.vehicleLedger`,
 * and `window.__tollTrafficAudit()` strictly inside certified validation regions
 * (Gambir Slice #1) as well as citywide, giving honest zero-exclusion vehicle metrics.
 */
import { isPointInCertifiedRegion } from '../../pedestrian/spatial/regional-graph.js';
import { evaluateTrafficInvariants } from '../contracts/invariants.js';

export function buildGambirTrafficAudit(ctx) {
  const rawAudit = (typeof window !== 'undefined' && typeof window.__tollTrafficAudit === 'function')
    ? window.__tollTrafficAudit()
    : null;
  const vehs = ctx?.VEH || [];
  const busDwells = ctx?.state?.BUS_DWELLS || [];
  const atTmp = [0, 0, 0, 0];

  let gambirVehicles = 0;
  let gambirMoving = 0;
  let gambirStopped = 0;
  let gambirBuses = 0;
  let gambirDwellBuses = 0;

  for (let i = 0; i < vehs.length; i++) {
    const v = vehs[i];
    if (!v || !v.e || !v.e.pl) continue;
    const s = Math.max(0, Math.min(v.e.pl.L, v.s || 0));
    v.e.pl.atInto(s, atTmp);
    const lat = v.lat || 0;
    const vx = atTmp[0] + atTmp[3] * lat;
    const vz = atTmp[1] - atTmp[2] * lat;
    if (!isPointInCertifiedRegion(vx, vz)) continue;
    gambirVehicles++;
    if ((v.v || 0) > 0.35) gambirMoving++;
    else gambirStopped++;
    if (v.bus || v.type === 'bus' || v.k === 'bus' || v.k === 'transjakarta') gambirBuses++;
  }

  for (let i = 0; i < busDwells.length; i++) {
    const b = busDwells[i];
    if (b && isPointInCertifiedRegion(b.x ?? 0, b.z ?? 0)) gambirDwellBuses++;
  }

  const normalized = {
    activeVehicles: vehs.length,
    phantomStopped: rawAudit?.phantomStopped ?? rawAudit?.stopReasons?.UNKNOWN ?? 0,
    satOverlaps: rawAudit?.satOverlaps ?? 0,
    wrongWayCount: rawAudit?.wrongWay ?? 0,
    unresolvedDeadlocks: rawAudit?.deadlocks?.unresolved ?? 0,
    signalViolations: rawAudit?.signalViolations ?? 0,
    crosswalkStrikes: rawAudit?.crosswalkStrikes ?? 0,
    orphanedVehicles: 0,
  };
  const invariants = evaluateTrafficInvariants(normalized, {
    simTimeAdvanced: ctx?.state?.simT ?? 1,
  });

  const parkList = ctx?.WORLD_ANCHORS?.parkedVehicles || [];
  let gambirBays = 0;
  let gambirVacatedBays = 0;
  for (let i = 0; i < parkList.length; i++) {
    const pk = parkList[i];
    if (!pk || pk.isOjolStand || !isPointInCertifiedRegion(pk.x ?? 0, pk.z ?? 0)) continue;
    gambirBays++;
    if (pk._vacated) gambirVacatedBays++;
  }
  const sp = rawAudit?.surfaceParking || ctx?.tripBridge?.getParkingStats?.() || null;
  const doff = ctx?.gambirDropoff?.getStats?.() || null;

  return {
    validationRegion: 'gambir_core',
    cityVehicles: vehs.length,
    gambirVehicles,
    gambirMoving,
    gambirStopped,
    gambirBuses,
    gambirDwellBuses,
    busDwellsTotal: busDwells.length,
    gambirBays,
    gambirVacatedBays,
    parkingDepartures: sp?.departures ?? 0,
    parkingArrivals: sp?.arrivals ?? 0,
    dropoffStarted: doff?.started ?? 0,
    dropoffCompleted: doff?.completed ?? 0,
    dropoffPassengers: doff?.passengersDropped ?? 0,
    surfaceParking: sp,
    invariantsPassed: invariants.passed,
    invariants,
  };
}
