import { kempinskiParkingConflict } from '../world/landmarks/hotel-indonesia-frontage.js';
/**
 * Parked vehicles share the moving-traffic models through WORLD_ANCHORS.parkedVehicles, so a car in a lot is the same car as on the road.
 * Pure data: no three import, safe for the Node compilers.
 */

import { intersectsHIIsland } from '../world/hi-island-keepout.js';

import { groundPlacementConflict } from '../world/gambir-ground-admission.js';
import { getRoadCorridorIntel } from '../world/road-corridor-intel.js';

const SIDEWALK_PARKING_CLS = new Set(['trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'busway']);
const LOCAL_PARKING_CLS = new Set(['residential', 'unclassified']);

// Global 9-point vehicle-OBB guard: reject any ground-level parked vehicle whose full dressed
// body (±l along nose, ±w across flank) intrudes onto a ground carriageway or raised sidewalk.
export function blockedRoadSidewalkParking(ctx, x, z, yaw = 0, kind = 'car', y = 0) {
  if (!ctx || y > 1.5) return false;
  const ri = ctx.roadIntel || ctx.roadIntelligence || (Array.isArray(ctx.ROADS) && ctx.ROADS.length ? getRoadCorridorIntel(ctx) : null);
  if (!ri || typeof ri.queryGroundRoad !== 'function') return false;
  let l = 2.64, w = 1.11;
  if (kind?.startsWith('moto')) { l = 1.0; w = 0.37; }
  else if (kind?.startsWith('truck')) { l = 4.16; w = 1.37; }
  else if (kind?.startsWith('bus') || kind === 'coach') { l = 5.97; w = 1.31; }
  else if (kind === 'bajaj') { l = 1.45; w = 0.74; }
  const nx = Math.cos(yaw), nz = -Math.sin(yaw);
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  const qOpts = { maxDist: 4.5, driveOnly: true };
  for (let i = 0; i < 9; i++) {
    const fl = i === 0 ? 0 : (i <= 2 ? l : (i <= 4 ? -l : (i === 5 ? l : (i === 6 ? -l : 0))));
    const fw = i === 0 ? 0 : (i === 1 || i === 3 || i === 7 ? w : (i === 2 || i === 4 || i === 8 ? -w : 0));
    const px = x + nx * fl + sx * fw;
    const pz = z + nz * fl + sz * fw;
    const hit = ri.queryGroundRoad(px, pz, qOpts);
    if (!hit) continue;
    const cls = hit.cls || '';
    const minClear = cls === 'motorway' || cls === 'motorway_link' ? 2.20
      : SIDEWALK_PARKING_CLS.has(cls) ? 2.05
      : LOCAL_PARKING_CLS.has(cls) ? 0.55
      : 0.22;
    if (hit.edgeClearance < minClear) return true;
  }
  return false;
}

// Half extents in metres, +X nose. Reserve the whole possible dressed body:
// standard cars may be redressed as an MPV/SUV and occupied bays may change subtype.
// Checks are on parked objects only; never alter vehicle lanes or moving/wreck poses.
export function blockedHIParking(ctx,x,z,yaw=0,kind='car',y=0) {
  let l=2.64,w=1.11;
  if(kind?.startsWith('moto')) {l=1;w=.37;}
  else if(kind?.startsWith('truck')) {l=4.16;w=1.37;}
  else if(kind?.startsWith('bus') || kind==='coach') {l=5.97;w=1.31;}
  else if(kind==='bajaj') {l=1.45;w=.74;}
  return intersectsHIIsland(ctx,x,z,l,w,yaw) || kempinskiParkingConflict(ctx,x,z,y,l,w,yaw) || groundPlacementConflict(ctx,x,z,y,l,w,yaw) || blockedRoadSidewalkParking(ctx,x,z,yaw,kind,y);
}

// All legacy producers append to this same array; there is no per-frame sweep and
// no filtering/remapping of already-issued bay indices. Other Array methods keep
// their normal semantics, including returning plain Arrays from slice/filter.
export function createParkingAnchors(ctx) {
  const a=[];
  Object.defineProperty(a,'push',{value:function(...records) {
    for(const r of records) if(r && !blockedHIParking(ctx,r.x,r.z,r.yaw||0,r.kind,r.y??0))Array.prototype.push.call(this,r);
    return this.length;
  }});
  return a;
}

/* Linear-light body colours, weighted the way Jakarta traffic reads: neutrals lead, then reds, blues and the bright city-car shades. */
const hex = h => [16, 8, 0].map(s => { const c = ((h >> s) & 255) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export const CAR_HEX = [
  '#e4e3de', '#dcdcd8', '#191b1f', '#22252a', '#9aa1a8', '#7d858d', '#565d65', '#4a4f57',
  '#a3201f', '#8a1a24', '#c4372a', '#1f4f94', '#17345f', '#2f6f9f', '#b5541f', '#d98a1e', '#6d5a45', '#b3a78e', '#3f5a49', '#5a2a3f',
];
const COLORS = CAR_HEX.map(c => hex(parseInt(c.slice(1), 16)));
const LUX = ['#15171b', '#e4e3de', '#2d3138', '#5a5148'].map(c => hex(parseInt(c.slice(1), 16)));
const KINDS = ['car', 'car', 'car', 'hatch', 'hatch', 'hatch', 'suv', 'suv', 'sedan', 'mpvLux', 'evMicro', 'pickup'];
export const DAMKAR_ROW = 2, GOJEK_ROW = 18, GRAB_ROW = 19, POLICE_ROW = 10, AMBULANCE_ROW = 11, BLUEBIRD_ROW = 12, MIKRO_ROW = 17;

const hash = (x, z, k) => { const s = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };

/** Give a generic parked car its model, colour and stickers from its position. Bikes, taxis and service vehicles keep what they were given. */
export function dressParked(p) {
  if (p.dressed) return p;
  p.dressed = true;
  if (p.kind === 'patwal' || p.kind === 'ambulance' || p.kind === 'truckFire') {
    p.fleet = p.kind === 'patwal' ? POLICE_ROW : p.kind === 'truckFire' ? DAMKAR_ROW : AMBULANCE_ROW;
    p.r = p.g = p.b = 1;
    return p;
  }
  if (p.kind === 'mikro') { p.fleet = MIKRO_ROW; return p; }
  if (p.kind !== 'car' && p.kind !== 'suv') return p;
  const kind = KINDS[Math.floor(hash(p.x, p.z, 1) * KINDS.length)], pal = kind === 'mpvLux' ? LUX : COLORS, t = hash(p.x, p.z, 3);
  if (p.kind === 'car' && t < 0.05) { p.kind = 'taxi'; p.fleet = BLUEBIRD_ROW; [p.r, p.g, p.b] = hex(0x1982d8); return p; }
  p.kind = kind; [p.r, p.g, p.b] = pal[Math.floor(hash(p.x, p.z, 2) * pal.length)];
  if (kind === 'car' || kind === 'hatch') p.fleet = t < 0.13 ? GOJEK_ROW : t < 0.21 ? GRAB_ROW : -1;
  return p;
}

/** Park one vehicle: `ry` is the three.js yaw of its nose (+X), `y` the surface under its tyres. Same spot twice is one vehicle. Returns false where no world exists (Node compile). */
export function parkVehicle(ctx, x, z, ry, y = 0.12, kind = 'car', rgb = null, opts = null) {
  const A = ctx && ctx.WORLD_ANCHORS; if (!A || !Number.isFinite(x + z + ry + y)) return false;
  // Handled, intentionally absent: returning false makes several parcel kits bake a fallback car.
  if (blockedHIParking(ctx,x,z,ry,kind,y)) return true;
  const list = A.parkedVehicles ||= [], seen = A.parkedKeys ||= new Set();
  const key = `${Math.round(x * 2)},${Math.round(z * 2)},${Math.round(y * 2)}`;
  if (!seen.has(key)) {
    seen.add(key);
    const vacated = opts?.occupied === false;
    const bayIdx = list.length;
    const rec = {
      x, y, z, yaw: ry, kind,
      ...(rgb && { r: rgb[0], g: rgb[1], b: rgb[2] }),
      ...(vacated && { _vacated: true, isEmptyStall: true }),
    };
    list.push(rec);
    if (ctx.worldSimRegistry?.emitParkingBay) {
      ctx.worldSimRegistry.emitParkingBay({
        id: opts?.bayId ?? `park_bay_${bayIdx}`,
        owner: opts?.owner,
        bayIdx,
        x, y, z, yaw: ry, kind,
        occupied: !vacated,
        accessible: false,
      });
    }
  }
  return true;
}

/** Producers append parked anchors as parcels stream in. Preserve insertion order:
 * the renderer uses each car's cell ordinal for its deterministic ojol subset.
 * Rebuild on new source, shrink or replaced tail; callers editing interiors
 * in place must invalidate explicitly by passing null before the next sync. */
export function createParkedGrid() {
  const grid = new Map();
  let source = null, indexed = 0, tail;
  return function sync(list) {
    if (!list || source !== list || list.length < indexed || (indexed && list[indexed - 1] !== tail)) {
      grid.clear();
      source = list;
      indexed = 0;
      tail = undefined;
    }
    if (!list || indexed === list.length) return grid;
    for (; indexed < list.length; indexed++) {
      const p = list[indexed];
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
      const key = ((Math.floor(p.x / 240) + 1024) << 12) | (Math.floor(p.z / 240) + 1024);
      let bucket = grid.get(key);
      if (!bucket) { bucket = []; grid.set(key, bucket); }
      bucket.push(dressParked(p));
    }
    tail = list[indexed - 1];
    return grid;
  };
}
