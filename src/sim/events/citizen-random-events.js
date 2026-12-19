/**
 * Pluggable Event-Based Citizen Random Events Engine (`src/sim/events/citizen-random-events.js`).
 *
 * SimCity-style declarative citizen event factory plugging directly into `WorldEventDirector`
 * (`STAGING -> ACTIVE -> RESOLVING -> CLEARED`). Adding a future Jakarta social event
 * (e.g. demo di DPR, razia, tawuran, senam CFD, pasar kaget) requires ONLY a declarative
 * spec object — zero engine plumbing changes!
 *
 * Ships 3 authentic Gambir/Monas live events:
 *   1. `street_argument`     : Cekcok warga di trotoar Gambir (2 aggressor, 1 mediator, 4 HP bystanders)
 *   2. `civic_protest_rally` : Orasi & aksi damai Patung Kuda / Balai Kota (1 orator, 8 protesters, 2 satpam)
 *   3. `monas_street_busker` : Pengamen akustik Pelataran Monas/Gambir (1 busker + 5 penonton)
 *
 * Every spawned role slot is verified strictly walkable against `ctx.navWorld` so ZERO
 * participant ever clips a building wall, busway lane, or vehicle carriageway.
 *
 * Pure ES Module — Zero Three.js, deterministic seeded PRNG only.
 */
import { EVENT_RESOLVING, EVENT_CLEARED } from './world-event-director.js';
import { SURF_SOLID } from '../pedestrian/contracts/states.js';

export const AFF_CITIZEN_EVENT_ROLE = 'citizen_event_role';

const _snapTmp = { found: false, x: 0, z: 0, y: 0.24, surf: 0, clearanceM: 0 };
const _smpTmp  = { walkable: false, surf: 0, y: 0.24, isBusway: false, isRoad: false };

function _verifyWalkableSpot(navWorld, x, z, maxSearchM = 12) {
  if (!navWorld) return { x, z, y: 0.24 };
  navWorld.sample(x, z, 0.24, _smpTmp);
  if (_smpTmp.walkable && !_smpTmp.isBusway && !_smpTmp.isRoad && _smpTmp.surf !== SURF_SOLID
      && navWorld.isInCertifiedRegion(x, z)) {
    return { x, z, y: _smpTmp.y };
  }
  const ok = navWorld.findNearestWalkable(x, z, maxSearchM, 0.50, _snapTmp);
  if (ok.found && navWorld.isInCertifiedRegion(_snapTmp.x, _snapTmp.z)) {
    navWorld.sample(_snapTmp.x, _snapTmp.z, 0.24, _smpTmp);
    if (_smpTmp.walkable && !_smpTmp.isBusway && !_smpTmp.isRoad && _smpTmp.surf !== SURF_SOLID) {
      return { x: _snapTmp.x, z: _snapTmp.z, y: _smpTmp.y };
    }
  }
  return null;
}

function _buildRoleSlots(spec, anchorX, anchorZ, navWorld) {
  const slots = [];
  const roles = spec.roles || [];
  let slotIdx = 0;

  for (let ri = 0; ri < roles.length; ri++) {
    const rSpec = roles[ri];
    const count = Math.max(1, rSpec.count | 0);
    const rad = rSpec.radiusM ?? 2.0;
    const form = rSpec.formation || 'ring';
    const baseAngle = rSpec.baseAngle ?? 0;

    for (let k = 0; k < count; k++) {
      let sx = anchorX, sz = anchorZ;
      let faceX = anchorX, faceZ = anchorZ;

      if (form === 'center') {
        sx = anchorX; sz = anchorZ;
        faceX = anchorX + Math.cos(baseAngle) * 3.0;
        faceZ = anchorZ + Math.sin(baseAngle) * 3.0;
      } else if (form === 'face_pair') {
        const a = baseAngle + (k % 2) * Math.PI;
        sx = anchorX + Math.cos(a) * rad;
        sz = anchorZ + Math.sin(a) * rad;
      } else if (form === 'arc') {
        const span = rSpec.arcSpan ?? Math.PI * 0.95;
        const frac = count === 1 ? 0.5 : k / (count - 1);
        const a = baseAngle - span * 0.5 + frac * span;
        const rowOffset = (k >= 5) ? 1.05 : 0;
        sx = anchorX + Math.cos(a) * (rad + rowOffset);
        sz = anchorZ + Math.sin(a) * (rad + rowOffset);
      } else if (form === 'flank') {
        const side = (k % 2 === 0) ? -1 : 1;
        const a = baseAngle + side * (Math.PI * 0.42);
        sx = anchorX + Math.cos(a) * rad;
        sz = anchorZ + Math.sin(a) * rad;
      } else {
        // Default: full ring around center
        const a = baseAngle + (k / count) * Math.PI * 2;
        sx = anchorX + Math.cos(a) * rad;
        sz = anchorZ + Math.sin(a) * rad;
      }

      const verified = _verifyWalkableSpot(navWorld, sx, sz, 4.5);
      if (!verified) continue;

      // Enforce >= 0.72 m separation from already materialized slots
      let collides = false;
      for (let j = 0; j < slots.length; j++) {
        if (Math.hypot(slots[j].x - verified.x, slots[j].z - verified.z) < 0.72) {
          collides = true;
          break;
        }
      }
      if (collides) continue;

      const fdx = faceX - verified.x;
      const fdz = faceZ - verified.z;
      const faceYaw = (Math.hypot(fdx, fdz) > 0.05) ? Math.atan2(-fdz, fdx) : 0;

      slots.push({
        slotIdx: slotIdx++,
        role: rSpec.role,
        action: rSpec.action || 'chat',
        activity: rSpec.activity || spec.label,
        x: verified.x,
        z: verified.z,
        y: verified.y,
        faceYaw,
        claimedBy: -1,
      });
    }
  }
  return slots;
}

/**
 * Reusable declarative citizen event handler factory for `WorldEventDirector`.
 */
export function createCitizenEventHandler(spec) {
  return {
    id: spec.id,
    defaultCooldownS: spec.defaultCooldownS ?? 70,
    autoRoll: spec.autoRoll !== false,

    canTrigger: ({ ctx, wCtx, active }) => {
      if (wCtx && (wCtx.disasterSeverity > 0.20 || (wCtx.rain || 0) > 0.45)) return false;
      if (active.some((e) => e.type === spec.id)) return false;
      if (active.filter((e) => e.data?.isCitizenEvent).length >= 2) return false;
      if (spec.preferredHours && wCtx) {
        const hr = wCtx.hour ?? 12;
        const [h0, h1] = spec.preferredHours;
        if (hr < h0 || hr > h1) return false;
      }
      return Boolean(spec.spots?.length || ctx?.navWorld);
    },

    start: (ev, { ctx, rng, params }) => {
      const navWorld = ctx?.navWorld || null;
      let rawX = params?.x, rawZ = params?.z, spotName = spec.label;
      if (!Number.isFinite(rawX) || !Number.isFinite(rawZ)) {
        const spots = spec.spots || [];
        if (!spots.length) return false;
        const pick = spots[Math.floor(rng() * spots.length)];
        rawX = pick.x; rawZ = pick.z; spotName = pick.name || spec.label;
      }
      const center = _verifyWalkableSpot(navWorld, rawX, rawZ, 16);
      if (!center) return false;
      const liveEvs = ctx?.worldEvents?.activeEvents || [];
      if (liveEvs.some((ae) => ae.data?.isCitizenEvent && Math.hypot(ae.x - center.x, ae.z - center.z) < 12)) return false;

      const slots = _buildRoleSlots(spec, center.x, center.z, navWorld);
      if (slots.length < 2) return false;
      ev.x = center.x; ev.z = center.z;
      ev.radiusM = spec.radiusM ?? 34;
      ev.durationS = params?.durationS ?? spec.defaultDurationS ?? 38;
      ev.data = { isCitizenEvent: true, label: spec.label, spotName, slots, claimedCount: 0 };
      return true;
    },

    step: (ev, _dt, { ageS, wCtx, transition }) => {
      // Disasters or sudden heavy downpour disperse outdoor social events causally!
      if (wCtx && (wCtx.disasterSeverity > 0.22 || (wCtx.rain || 0) > 0.58)) {
        return EVENT_CLEARED;
      }
      if (ageS >= ev.durationS) {
        return EVENT_CLEARED;
      }
      if (ageS >= Math.max(4, ev.durationS - 3.0)) {
        transition(EVENT_RESOLVING);
      }
      return null;
    },

    getAffordances: (ev) => {
      if (ev.state !== 'ACTIVE' || !ev.data?.slots) return [];
      const slots = ev.data.slots;
      const out = [];
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i];
        if (s.claimedBy >= 0) continue;
        out.push({
          kind: AFF_CITIZEN_EVENT_ROLE,
          eventId: ev.id,
          eventType: spec.id,
          slotIdx: s.slotIdx,
          role: s.role,
          action: s.action,
          activity: s.activity,
          x: s.x,
          z: s.z,
          y: s.y,
          faceYaw: s.faceYaw,
          radiusM: ev.radiusM,
          onClaim: (pedId) => {
            if (s.claimedBy >= 0 && s.claimedBy !== pedId) return false;
            s.claimedBy = pedId;
            ev.data.claimedCount = slots.filter((sl) => sl.claimedBy >= 0).length;
            return true;
          },
          onRelease: (pedId) => {
            if (s.claimedBy === pedId) {
              s.claimedBy = -1;
              ev.data.claimedCount = slots.filter((sl) => sl.claimedBy >= 0).length;
            }
          },
        });
      }
      return out;
    },

    resolve: (ev) => {
      const slots = ev.data?.slots;
      if (slots) {
        for (let i = 0; i < slots.length; i++) slots[i].claimedBy = -1;
        ev.data.claimedCount = 0;
      }
    },
  };
}

export const GAMBIR_CITIZEN_EVENT_SPECS = Object.freeze([
  {
    id: 'street_argument',
    label: 'Cekcok Warga di Trotoar',
    defaultCooldownS: 58,
    defaultDurationS: 32,
    radiusM: 32,
    preferredHours: [7.0, 21.5],
    spots: [
      { x: 324, z: -764, name: 'Pelataran Barat Stasiun Gambir' },
      { x: 312, z: -726, name: 'KFC & Halte Stasiun Gambir' },
      { x: 92,  z: -338, name: 'Trotoar Balai Kota DKI' },
    ],
    roles: [
      { role: 'aggressor', count: 2, action: 'argue',       formation: 'face_pair', radiusM: 0.90, activity: 'Cekcok di trotoar Gambir' },
      { role: 'mediator',  count: 1, action: 'guard',       formation: 'flank',     radiusM: 1.40, activity: 'Melerai warga yang cekcok' },
      { role: 'bystander', count: 4, action: 'gawk_record', formation: 'ring',      radiusM: 2.85, activity: 'Menonton & merekam cekcok' },
    ],
  },
  {
    id: 'civic_protest_rally',
    label: 'Aksi Orasi Damai Patung Kuda',
    defaultCooldownS: 88,
    defaultDurationS: 46,
    radiusM: 42,
    preferredHours: [9.0, 17.5],
    spots: [
      { x: -555, z: -322, name: 'Trotoar Patung Kuda / BI' },
      { x: 95,   z: -336, name: 'Depan Balai Kota DKI' },
      { x: -456, z: -1258, name: 'Taman Pandang Istana' },
    ],
    roles: [
      { role: 'orator',    count: 1, action: 'cheer_protest', formation: 'center', radiusM: 0,    baseAngle: 0.2, activity: 'Berorasi menyampaikan aspirasi' },
      { role: 'protester', count: 7, action: 'cheer_protest', formation: 'arc',    radiusM: 2.55, baseAngle: 0.2, arcSpan: 2.35, activity: 'Mengikuti aksi damai' },
      { role: 'security',  count: 2, action: 'guard',         formation: 'flank',  radiusM: 3.45, baseAngle: 0.2, activity: 'Mengamankan jalannya aksi' },
    ],
  },
  {
    id: 'monas_street_busker',
    label: 'Pengamen Akustik Pelataran Monas',
    defaultCooldownS: 64,
    defaultDurationS: 42,
    radiusM: 36,
    preferredHours: [8.0, 21.0],
    spots: [
      { x: -42, z: -775, name: 'Pelataran Monas Selatan' },
      { x: 92,  z: -910, name: 'Pelataran Monas Timur' },
      { x: 342, z: -762, name: 'Plaza Stasiun Gambir' },
    ],
    roles: [
      { role: 'performer', count: 1, action: 'busk',        formation: 'center', radiusM: 0,    baseAngle: 1.5, activity: 'Mengamen akustik di pelataran' },
      { role: 'spectator', count: 3, action: 'chat',        formation: 'arc',    radiusM: 2.40, baseAngle: 1.5, arcSpan: 2.0, activity: 'Menikmati musik jalanan' },
      { role: 'recorder',  count: 2, action: 'gawk_record', formation: 'arc',    radiusM: 3.30, baseAngle: 1.5, arcSpan: 1.6, activity: 'Merekam pengamen Monas' },
    ],
  },
]);

export function registerCitizenEventHandlers(director, ctx = null) {
  if (!director) return [];
  const ids = [];
  for (let i = 0; i < GAMBIR_CITIZEN_EVENT_SPECS.length; i++) {
    ids.push(director.registerEventHandler(createCitizenEventHandler(GAMBIR_CITIZEN_EVENT_SPECS[i])));
  }
  const triggerFn = (type, params = {}) => director.triggerEvent(type, { force: true, ignoreCooldown: true, ...params });
  if (ctx) ctx.triggerCitizenEvent = triggerFn;
  if (typeof window !== 'undefined') window.__triggerCitizenEvent = triggerFn;
  return ids;
}
