import { SIDEWALK_STRIP_M, FRONT_ACCESS, FRONT_CONFIDENCE_MIN_STREET } from '../buildings/civic-taxonomy.js';

/**
 * Single source of truth for the ground a parcel claims in front of its street wall.
 *
 * `parcel-composer.js` paves it, `street-furniture.js` keeps public props out of it, and
 * `trees-wind-bakes.js` keeps procedural trees out of it. All three must agree on the same strip,
 * so none of them may compute its own depth.
 */

/** Deepest forecourt each parcel family may pave, measured from the street wall. */
export const APRON_MAX_DEPTH_M = Object.freeze({
  institutional: 12.0,
  commercial: 9.8,
  ruko: 7.2,
  house: 9.6,
});

/** Paving stops this far short of the public edge so curb, drain and kanstin have room. */
export const APRON_EDGE_GAP_M = 0.36;
export const APRON_MIN_DEPTH_M = 1.25;
export const SIDE_YARD_MAX_DEPTH_M = 5.6;

const INSTITUTIONAL_TYPES = new Set(['institusi', 'kantor', 'hotel', 'apartemen']);

/** Which apron family a building belongs to, or null when it never owns a forecourt. */
export function apronFamilyOf(typ, rec) {
  if ((rec && (rec.civicKind > 0 || rec.hasCompoundYard)) || INSTITUTIONAL_TYPES.has(typ)) return 'institutional';
  if (typ === 'komersial') return 'commercial';
  if (typ === 'ruko') return 'ruko';
  if (typ === 'rumah') return 'house';
  return rec && rec.ownsFullApron ? 'ruko' : null;
}

/** Wall-to-public-edge depth that is private land: the raised public sidewalk strip is never part of a parcel. */
export function privateClearOf(rec) {
  return Math.max(0, (rec.frontClearM || 0) - (rec.publicStripM || 0));
}

export function apronDepth(family, privateClearM) {
  const cap = APRON_MAX_DEPTH_M[family];
  if (!cap) return 0;
  const d = Math.min(cap, privateClearM - APRON_EDGE_GAP_M);
  return d >= APRON_MIN_DEPTH_M ? d : 0;
}

/**
 * World-space strips `{ ax, az, tx, tz, nx, nz, l, depth, sec }` a ground building claims along its street
 * frontage: every edge of the canonical front run, plus the secondary street edge of a corner lot.
 * `rec` is a ParcelStore record; returns `out` (cleared and refilled) so hot loops stay allocation-light.
 */
export function parcelApronStrips(ring, typ, rec, out = []) {
  out.length = 0;
  const n = ring.length;
  if (!rec || rec.frontEdge >= n) return out;
  const hasRoad = rec.roadClass === undefined || rec.roadClass > 0;
  const hasAccess = rec.frontAccess === undefined || rec.frontAccess !== FRONT_ACCESS.NONE;
  const trustedConf = !Number.isFinite(rec.frontConfidence) || rec.frontConfidence >= FRONT_CONFIDENCE_MIN_STREET;
  if (!hasRoad || !hasAccess || !trustedConf) return out;
  const family = apronFamilyOf(typ, rec);
  const depth = apronDepth(family, privateClearOf(rec));
  const push = (k, d, sec = false) => {
    const a = ring[k], b = ring[(k + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 0.4) return;
    const tx = dx / l, tz = dz / l;
    out.push({ ax: a[0], az: a[1], tx, tz, nx: tz, nz: -tx, l, depth: d, sec });
  };
  if (depth > 0) {
    const prev = rec.frontRunPrev | 0, next = rec.frontRunNext | 0;
    if (prev + next < n) for (let q = -prev; q <= next; q++) push((rec.frontEdge + q + n) % n, depth);
    else push(rec.frontEdge, depth);
  }
  if (family && rec.isCorner && rec.secondEdge < n && rec.secondEdge !== rec.frontEdge) {
    // The record carries no sidewalk width for the side street, so assume one: a side yard that stops short
    // of a real sidewalk is harmless, one that swallows it strips the public street of its furniture.
    const sd = Math.min(SIDE_YARD_MAX_DEPTH_M, (rec.secondClearM || 0) - SIDEWALK_STRIP_M - APRON_EDGE_GAP_M);
    if (sd >= APRON_MIN_DEPTH_M) push(rec.secondEdge, sd, true);
  }
  return out;
}

/**
 * Deterministic boot-time sterile strip list (front aprons + corner side-streets + standalone public side/rear yards)
 * so `street-furniture.js` reserves ALL parcel domains BEFORE placing props (fixes dead lazy exclusions!).
 */
export function parcelSterileStrips(ring, typ, rec, out = []) {
  parcelApronStrips(ring, typ, rec, out);
  const n = ring.length;
  if (!rec || rec.frontEdge >= n) return out;
  const isPublic = typ === 'komersial' || typ === 'kantor' || typ === 'hotel' || typ === 'apartemen' || typ === 'institusi' || (rec.civicKind || 0) > 0;
  if (!isPublic && !rec.isStandalone) return out;
  const fk = rec.frontEdge;
  const addEdge = (k, clrM, cap) => {
    if (k < 0 || k >= n || k === fk || (rec.isCorner && k === rec.secondEdge)) return;
    const eff = Math.min(cap, Math.max(0, Math.min(clrM - 0.45, clrM < 9.0 ? clrM * 0.48 : cap)));
    if (eff < 1.35) return;
    const a = ring[k], b = ring[(k + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 4.5) return;
    const tx = dx / l, tz = dz / l;
    out.push({ ax: a[0], az: a[1], tx, tz, nx: tz, nz: -tx, l, depth: eff, sec: true });
  };
  if (rec.sideClearR > 1.8) addEdge((fk + 1) % n, rec.sideClearR, isPublic ? 4.8 : 3.2);
  if (rec.sideClearL > 1.8) addEdge((fk - 1 + n) % n, rec.sideClearL, isPublic ? 4.8 : 3.2);
  return out;
}
