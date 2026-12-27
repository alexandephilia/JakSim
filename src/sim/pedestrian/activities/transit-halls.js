import { transitAccessOpen } from '../mobility/transit-doors.js';

// Match once at catalog creation. Never infer a ticket hall from a nearby
// shop, an unmatched curb stop, or an entrance on a different deck.
function siteName(name) {
  return (name || '').toLowerCase().split('(')[0].replace(/\b(stasiun|station|terminal|krl|kai|bus|halte)\b/g,' ').replace(/\s+/g,' ').trim();
}

export function createTransitHalls(ctx, nav, catalog, activities, mobility, ledger) {
  const halls = new Map();
  function bind(portal, rail) {
    const name = siteName(portal.name);
    if (!name) return;
    // A large station's center can be inside the solid footprint and
    // therefore absent from the catalog of walkable street addresses.
    if (rail && portal.verified && portal.stationId) {
      const registry = ledger?.registry;
      const id = registry?.byOsmId?.get(portal.stationId);
      const aff = registry?.items?.[id];
      if (aff?.kind === 'station' && siteName(aff.name) === name) {
        halls.set(portal, { id, name: aff.name, aff, doors: [portal] });
        return;
      }
    }
    let best = 2.5;
    for (const v of catalog.venues) {
      if (!v.aff || !(rail ? /^(stasiun|station)\b/i : /^terminal\b/i).test(v.name) || siteName(v.name) !== name) continue;
      // The registered hall may have several certified street gates.
      // Use the actual gate as its entrance only for the matching station.
      if (rail && portal.verified && portal.stationId && v.aff.kind === 'station' &&
          (v.aff.osmId === portal.stationId || Math.hypot(v.aff.x - portal.platX, v.aff.z - portal.platZ) < 35)) {
        halls.set(portal, { ...v, doors: [portal] });
        return;
      }
      for (const door of v.doors) {
        const distance = Math.hypot(door.x - (portal.entryX ?? portal.x), door.z - (portal.entryZ ?? portal.z));
        if (distance >= best || Math.abs(door.y - (portal.entryY ?? portal.y)) > 0.72) continue;
        best = distance;
        halls.set(portal, v);
      }
    }
  }
  for (const p of nav.railPortals || []) bind(p, true);
  for (const p of nav.haltePortals || []) bind(p, false);

  function arrive(h, simT, fromHall = false) {
    const p = h.goalObj, rail = h.goalType === 'rail_station';
    if (!p || (!rail && h.goalType !== 'halte_tj')) return false;
    if (!transitAccessOpen(ctx, p, rail)) { h.needsReplan = true; return true; }
    const hall = halls.get(p);
    if (hall && !fromHall) {
      if (!ledger || !(h.citizenId >= 0) || !activities.enterBuildingPortal(h, hall, simT)) {
        h.needsReplan = true;
        return true;
      }
      h.currentActivity = `Di ruang tunggu ${hall.name}`;
      return true;
    }
    if (rail) mobility.beginRailWait(h, p);
    else mobility.beginHalteWait(h, p);
    h.currentActivity = h.waitReasonLabel;
    return true;
  }
  return { arrive };
}
