// Match actual vehicle doors to the certified portal registry, never to a
// camera position. A dwelling bus record is pooled and cannot be retained.
export function matchBusPortal(bus, portals) {
  let best = null, distance = bus.isCurb ? 20.5 : 18.5;
  for (const portal of portals) {
    for (const door of portal.doors) {
      if (door.deckId !== portal.deckId || (bus.vehType === 'mikro' && !door.isCurbStop)) continue;
      const d = Math.hypot(door.x - bus.x, door.z - bus.z)
        + (Boolean(door.isCurbStop) === Boolean(bus.isCurb) ? 0 : 4.5);
      if (d < distance) { distance = d; best = portal; }
    }
  }
  return best;
}

export function matchRailDoor(train, portal) {
  if (!train?.doorSpots?.length || !portal.verified || portal.svc !== train.service) return null;
  let best = null, distance = 58;
  for (const door of train.doorSpots) {
    if (!door || !Number.isFinite(door[1]) || !(Math.abs(Math.hypot(door[3], door[4]) - 1) < 0.001)) continue;
    if (Number.isFinite(portal.yPlat) && Math.abs(door[1] - portal.yPlat) > 1.2) continue;
    const d = Math.hypot(door[0] - portal.platX, door[2] - portal.platZ);
    if (d < distance) { distance = d; best = door; }
  }
  return best;
}

// Interior motion is mesoscopic. A blocked portal must not hold a vehicle
// after the passenger has already walked clear of its door.
export function stepDoorExit(h, state, dt, tx) {
  const exit = h.transitExit;
  if (!exit || exit.clear) return;
  if (!state?.alightingPeds.has(h.id)) {
    h.transitExit = null;
    return;
  }
  const rail = h.railTrainId != null;
  const clearance = rail ? 2.6 : 2.4;
  exit.distance = Math.min(clearance, exit.distance + 1.44 * dt);
  h.x = exit.x + exit.nx * exit.distance;
  h.z = exit.z + exit.nz * exit.distance;
  if (exit.distance < clearance) return;
  if (rail) tx.finishRailAlight(state.id, h.id);
  else tx.finishBusAlight(state.id, h.id);
  exit.clear = true;
}

// The street entrance and the vehicle door can be on separate levels.
const accessSample = {};
export function transitAccessOpen(ctx, p, rail) {
  if (!p || p.destroyed || p.isClosed || p.burning) return false;
  const x = p.entryX ?? p.x, z = p.entryZ ?? p.z, y = p.entryY ?? p.y ?? 0.24;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (ctx?.disaster?.blocked?.(x, z, 0.35, y)) return false;
  const field = ctx?.disaster?.hazardField;
  if (!field?.sampleHazard) return true;
  if (!safeLanding(field, x, y, z, rail && p.svc !== 'kai')) return false;
  // The entrance may be intact while the platform is burning. A platform
  // has its own height and must not reuse the ground obstruction test.
  if (!rail || !Number.isFinite(p.platX) || !Number.isFinite(p.platZ) || !Number.isFinite(p.yPlat)) return true;
  return safeLanding(field, p.platX, p.yPlat, p.platZ, p.svc !== 'kai');
}

function safeLanding(field, x, y, z, powered) {
  const hz = field.sampleHazard(x, y, z, accessSample);
  return !hz.blocked && !(hz.fireHeat >= 0.25 || hz.collapseRisk >= 0.35 || hz.waterDepth >= 0.45 ||
    (powered && hz.outage >= 0.5));
}
