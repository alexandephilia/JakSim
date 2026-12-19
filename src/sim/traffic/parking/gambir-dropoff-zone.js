/**
 * Stasiun Gambir Canopy Taxi/Car Drop-Off & Pick-Up Zone Controller
 * (`src/sim/traffic/parking/gambir-dropoff-zone.js`).
 *
 * Anchors directly to Stasiun Gambir's verified OSM internal canopy driveway edges:
 *   - `w557219812` (East Hall Canopy Drop-Off Driveway)
 *   - `w201183557` (West Hall / Medan Merdeka Timur Drop-Off Loop)
 *
 * Eligible arriving taxis, ojol, and private cars driving on lane 0 pull smoothly to a
 * stop at the canopy curb, dwell 5.5..8.5 s (`STOP_RIDE_HAIL_BOARD` causal stop reason ->
 * zero phantom stops!), emit a real passenger drop-off event into `surfaceParking.pushArrival`
 * so a persistent citizen steps onto Stasiun Gambir plaza, then depart cleanly via South Gate.
 *
 * Pure ES Module — Zero Three.js, deterministic, zero hot-loop heap allocations.
 */
import { STOP_RIDE_HAIL_BOARD, STOP_NONE } from '../../vehicle-ledger.js';
import gambirComplexPilot from '../../../../sites/gambir-complex-pilot.json' with { type: 'json' };

export const GAMBIR_DROPOFF_SPECS = Object.freeze(
  gambirComplexPilot.semantic.dropoffCanopies.map(c => Object.freeze({
    id: c.id,
    wayId: c.wayId,
    targetX: c.x,
    targetZ: c.z,
    plazaX: c.plazaX,
    plazaZ: c.plazaZ,
    cap: c.capacity,
  }))
);

const _ptTmp = [0, 0, 0, 0];

export function createGambirDropoffZone() {
  const _zonesByEdge = new Map(); // edgeId -> ZoneRecord
  const _zones = [];
  const stats = {
    zonesBound: 0,
    started: 0,
    completed: 0,
    passengersDropped: 0,
  };

  function bindEdges(edges) {
    _zonesByEdge.clear();
    _zones.length = 0;
    stats.zonesBound = 0;
    if (!edges || !edges.length) return stats;

    for (let si = 0; si < GAMBIR_DROPOFF_SPECS.length; si++) {
      const spec = GAMBIR_DROPOFF_SPECS[si];
      for (let ei = 0; ei < edges.length; ei++) {
        const e = edges[ei];
        if (!e || e.bus || e.isToll || !e.pl || e.pl.L < 12) continue;
        if (e.r?.id !== spec.wayId) continue;

        // Sample closest arc-length `s` along the real OSM driveway to the station canopy door
        const steps = Math.max(8, Math.min(48, Math.ceil(e.pl.L / 6)));
        let bestS = e.pl.L * 0.5, bestD2 = Infinity, bestX = spec.targetX, bestZ = spec.targetZ;
        for (let k = 1; k < steps; k++) {
          const s = (k / steps) * e.pl.L;
          e.pl.atInto(s, _ptTmp);
          const dx = _ptTmp[0] - spec.targetX, dz = _ptTmp[1] - spec.targetZ;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestD2) { bestD2 = d2; bestS = s; bestX = _ptTmp[0]; bestZ = _ptTmp[1]; }
        }
        const rec = {
          spec,
          edgeId: e.i,
          stopS: bestS,
          x: bestX,
          z: bestZ,
          plazaX: spec.plazaX,
          plazaZ: spec.plazaZ,
          activeUids: new Set(),
        };
        _zonesByEdge.set(e.i, rec);
        _zones.push(rec);
        stats.zonesBound++;
      }
    }
    return stats;
  }

  /**
   * Step a lane-0 vehicle passing a Stasiun Gambir canopy drop-off driveway.
   * Returns `true` if the vehicle is actively braking/dwelling at the drop-off curb.
   */
  function stepVehicleDropoff(v, e, dt, simT, surfaceParking) {
    if (!v || !e || v.portal || v._wreck || v._wantPark) return false;
    const zone = _zonesByEdge.get(e.i);
    if (!zone) {
      if (v._dropoffZoneEdge >= 0) {
        const oldZ = _zonesByEdge.get(v._dropoffZoneEdge);
        if (oldZ) oldZ.activeUids.delete(v.uid);
        v._dropoffZoneEdge = -1;
        v._dropoffDwellT = 0;
      }
      return false;
    }
    if (v.type === 'bus' || v.type === 'coach' || v.type === 'truck' || v.type === 'container') return false;

    // Active drop-off dwell in progress
    if ((v._dropoffDwellT || 0) > 0) {
      v._dropoffDwellT -= dt;
      v.v = 0;
      v.acc = 0;
      v.brake = 0.85;
      v._blinkDir = -1;
      if (Number.isFinite(v._dropoffLockS)) v.s = v._dropoffLockS;
      v.stopReason = STOP_RIDE_HAIL_BOARD;
      v.dwellGlow = 0.9;

      if (!v._dropoffEmitted && v._dropoffDwellT <= (v._dropoffDur || 6.5) * 0.55) {
        v._dropoffEmitted = true;
        stats.passengersDropped++;
        surfaceParking?.pushArrival?.({
          bayIdx: -1,
          x: zone.x,
          y: e.yat ? e.yat(zone.stopS) : 0.24,
          z: zone.z,
          yaw: v.yaw || 0,
          doorX: zone.plazaX,
          doorZ: zone.plazaZ,
          kind: 'dropoff',
          driver: null,
          dest: { x: zone.plazaX, z: zone.plazaZ },
          emergency: false,
          insidePortal: false,
          isDropoff: true,
        });
      }

      if (v._dropoffDwellT <= 0) {
        zone.activeUids.delete(v.uid);
        v._dropoffDwellT = 0;
        v._dropoffZoneEdge = -1;
        v._dropoffCooldownUntil = simT + 95;
        v.dwellGlow = 0;
        v.stopReason = STOP_NONE;
        stats.completed++;
      }
      return true;
    }

    if ((v._dropoffCooldownUntil || 0) > simT) return false;
    // Deterministic share of arriving cars/taxis/motos stop at the Gambir drop-off canopy
    const isDropoffCandidate = (v.sub === 'taxi' || v.isOjol || (((v.uid * 2654435761) >>> 0) % 100) < 35);
    if (!isDropoffCandidate) return false;
    if (zone.activeUids.size >= zone.spec.cap) return false;

    const ds = zone.stopS - v.s;
    if (ds > 2.4 && ds <= 26.0) {
      v._blinkDir = -1;
      const vCap = Math.max(1.4, Math.sqrt(1.8 + 5.2 * Math.max(0, ds - 1.5)));
      if (v.v > vCap) v.v = vCap;
      return true;
    }
    if (ds >= -2.2 && ds <= 2.4 && v.v <= 7.5) {
      const dur = 5.5 + ((v.uid * 1664525) >>> 24) / 255 * 3.0;
      v._dropoffDwellT = dur;
      v._dropoffDur = dur;
      v._dropoffLockS = v.s;
      v._dropoffEmitted = false;
      v._dropoffZoneEdge = e.i;
      v.v = 0;
      v.brake = 0.85;
      v._blinkDir = -1;
      v.stopReason = STOP_RIDE_HAIL_BOARD;
      zone.activeUids.add(v.uid);
      stats.started++;
      return true;
    }
    return false;
  }

  function getStats() {
    return { ...stats };
  }

  return { bindEdges, stepVehicleDropoff, getStats, zones: _zones };
}
