import { parkVehicle } from '../../sim/parked-cars.js';
import * as THREE from 'three';
import {
  PLINTH_EMBED_Y,
  BRAND_ATLAS_ASPECT,
  fitBrandSign,
  localBox,
  localCyl,
  mergeParts,
  createRoofPlacer,
} from '../arch/tectonic-kernel.js';
import { resolveRealWorldCivic } from '../arch/realworld-registry.js';
import { MAT_ROLE } from '../arch/material-roles.js';
import { registerParcelExclusion } from '../arch/parcel-ledger.js';
import {
  buildAnchoredCanopy,
  buildRecessedStorefrontBay,
  buildGuardhousePost,
  buildPerimeterWallAndDivider,
  buildMotoShelterBay,
} from '../arch/component-builders.js';
import {
  emitApronQuad,
  emitLocalQuad,
  emitRoadsideDrainAndCurb,
} from './parcel-composer.js';
import {
  CIVIC_KIND,
  COMPOUND_ROLE,
} from './civic-taxonomy.js';
import {
  build3DChannelTextGeo,
  build3DCivicEmblemGeo,
} from '../landmarks/text-3d.js';
import {
  civicKindToServiceDomain,
  registerServiceStationAnchor,
} from '../../data/public-facilities-registry.js';
import {
  emitStreetParcelBridge,
  registerStreetParcelLink,
} from '../arch/street-parcel-connector.js';

/**
 * 10 Non-Generic, Multi-Variant, Host-Driven Indonesian Civic & Public Building Kits.
 * Covers ALL ~5,500+ JKP3-classified civic sites across Jakarta with ZERO new shader keys:
 *   1. POLISI (Polsek / Polres / Polda)
 *   2. DAMKAR (Pemadam Kebakaran / Gulkarmat)
 *   3. PUSKESMAS & KLINIK_APOTEK
 *   4. RUMAH_SAKIT (RSUD / RS Swasta)
 *   5. KELURAHAN & KEMENTERIAN (Pemprov / Dinas / Balai RW)
 *   6. SEKOLAH (SDN / SMPN / SMAN / SMKN / Madrasah) & KAMPUS
 *   7. MASJID & MUSHOLLA (Tajug Betawi, Ribbed Dome + Minaret, Compact Musholla)
 *   8. GEREJA & VIHARA_PURA
 *   9. PASAR (Pasar Rakyat / PD Pasar Jaya)
 *  10. SPBU (Multi-Brand Pertamina / Shell / BP / Vivo)
 */

const WHITE = [0.92, 0.91, 0.88];
const CREAM = [0.89, 0.85, 0.76];
const DARK = [0.20, 0.22, 0.25];
const STEEL = [0.64, 0.66, 0.70];
const RED_ID = [0.82, 0.14, 0.14];
const GOLD_ID = [0.86, 0.68, 0.18];
const NAVY_POLRI = [0.10, 0.18, 0.34];
const EMERALD_DKI = [0.09, 0.48, 0.30];
const TEAL_MED = [0.08, 0.44, 0.54];
const TERRACOTTA = [0.66, 0.30, 0.18];

function emitParts(sink, bucket, parts, anchor, opts = {}) {
  if (!parts || !parts.length) return;
  const g = mergeParts(parts);
  if (g) sink.emit(bucket, g, anchor, opts);
}

function anchorAt(ef, u, y, o) {
  const [wx, wz] = ef.P(u, o);
  return [wx, (ef.yBase || 0) + y, wz];
}

function frameBox(ef, u, yBot, o, w, h, d) {
  return ef.toWorldGeo(localBox(w, h, d, u, yBot + h * 0.5, o), 0, 0, 0);
}

function frameCyl(ef, u, yBot, o, rBot, rTop, h, segs = 8) {
  return ef.toWorldGeo(localCyl(rTop, rBot, h, segs, u, yBot + h * 0.5, o), 0, 0, 0);
}

/** Extract concise uppercase Indonesian 3D channel lettermark text from real OSM name `r.n`. */
export function formatCivicChannelLabel(civicKind, rawName = '') {
  let s = String(rawName || '').trim().replace(/\s+/g, ' ');
  if (s) {
    s = s.replace(/^Kantor Polisi Sektor(\s+Metro)?\s+/i, 'POLSEK ')
      .replace(/^Polsek(\s+Metro)?\s+/i, 'POLSEK ')
      .replace(/^Polres(\s+Metro)?\s+/i, 'POLRES ')
      .replace(/^Pos Pemadam Kebakaran\s+/i, 'DAMKAR ')
      .replace(/^Suku Dinas Pemadam Kebakaran\s+/i, 'DAMKAR ')
      .replace(/^Puskesmas(\s+Kecamatan|\s+Kelurahan)?\s+/i, 'PUSKESMAS ')
      .replace(/^Rumah Sakit Umum Daerah\s+/i, 'RSUD ')
      .replace(/^Rumah Sakit Umum\s+/i, 'RSU ')
      .replace(/^Rumah Sakit\s+/i, 'RS ')
      .replace(/^Kantor(\s+Lurah|\s+Kelurahan)\s+/i, 'KELURAHAN ')
      .replace(/^Kantor\s+Kecamatan\s+/i, 'KECAMATAN ')
      .replace(/^Sekolah Dasar Negeri\s+/i, 'SDN ')
      .replace(/^SD Negeri\s+/i, 'SDN ')
      .replace(/^SMP Negeri\s+/i, 'SMPN ')
      .replace(/^SMA Negeri\s+/i, 'SMAN ')
      .replace(/^SMK Negeri\s+/i, 'SMKN ')
      .replace(/^Masjid\s+Jami'?e?\s+/i, 'MASJID ')
      .replace(/\s+Pagi$/i, '')
      .replace(/\s+Jakarta(\s+Pusat|\s+Barat|\s+Selatan|\s+Timur|\s+Utara)?$/i, '')
      .replace(/[^A-Za-z0-9 &'.-]/g, '')
      .trim()
      .toUpperCase();
    if (s.length > 18) {
      const words = s.split(' ');
      let out = words[0];
      for (let wi = 1; wi < words.length; wi++) {
        if ((out + ' ' + words[wi]).length <= 18) out += ' ' + words[wi];
        else break;
      }
      s = out.slice(0, 18).trim();
    }
    if (s.length >= 3) return s;
  }
  switch (civicKind) {
    case CIVIC_KIND.POLISI: return 'POLSEK';
    case CIVIC_KIND.DAMKAR: return 'DAMKAR';
    case CIVIC_KIND.PUSKESMAS: return 'PUSKESMAS';
    case CIVIC_KIND.KLINIK_APOTEK: return 'KLINIK';
    case CIVIC_KIND.RUMAH_SAKIT: return 'IGD RS';
    case CIVIC_KIND.KELURAHAN: return 'KELURAHAN';
    case CIVIC_KIND.KEMENTERIAN: return 'KEMENTERIAN';
    case CIVIC_KIND.SEKOLAH: return 'SEKOLAH';
    case CIVIC_KIND.KAMPUS: return 'KAMPUS';
    case CIVIC_KIND.MASJID: return 'MASJID';
    case CIVIC_KIND.GEREJA: return 'GEREJA';
    case CIVIC_KIND.VIHARA_PURA: return 'VIHARA';
    case CIVIC_KIND.PASAR: return 'PASAR JAYA';
    case CIVIC_KIND.SPBU: return 'PERTAMINA';
    default: return '';
  }
}

function resolveCivicEmblemKind(civicKind, rawName = '') {
  const nm = String(rawName || '').toLowerCase();
  switch (civicKind) {
    case CIVIC_KIND.POLISI: return 'polri_shield';
    case CIVIC_KIND.DAMKAR: return 'damkar_shield';
    case CIVIC_KIND.PUSKESMAS:
    case CIVIC_KIND.KLINIK_APOTEK:
    case CIVIC_KIND.RUMAH_SAKIT: return 'medical_cross_ring';
    case CIVIC_KIND.KELURAHAN:
    case CIVIC_KIND.KEMENTERIAN: return 'jaya_crest';
    case CIVIC_KIND.SEKOLAH:
    case CIVIC_KIND.KAMPUS: return 'edu_crest';
    case CIVIC_KIND.MASJID: return 'crescent_star';
    case CIVIC_KIND.GEREJA: return 'latin_cross';
    case CIVIC_KIND.VIHARA_PURA: return 'dharma_lotus';
    case CIVIC_KIND.SPBU:
      if (/shell/.test(nm)) return 'shell_pecten';
      if (/\bbp\b|akr/.test(nm)) return 'bp_helios';
      return 'pertamina_p';
    default: return 'jaya_crest';
  }
}

/**
 * Mount a TRUE 3D sculpted emblem + 3D extruded channel lettermark flush onto any host fascia/signboard
 * along `ef` outward normal, strictly clamped inside `maxSpanW` (zero flat text decals!).
 */
function emit3DMarkAndLetters(sink, ef, {
  uCenter = 0, yCenter = 3.8, oFace = 2.0, maxSpanW = 8.0, charH = 0.36,
  emblemKind = null, emblemCol = GOLD_ID, text = '', textCol = [0.97, 0.97, 0.95], minZ = 0.42,
}) {
  const [nx, nz] = ef.n;
  const embSize = emblemKind ? Math.min(0.62, charH * 1.48) : 0;
  const gap = embSize > 0 ? embSize * 0.42 : 0;
  const availTextW = Math.max(1.2, maxSpanW - embSize - gap - 0.35);

  let textW = 0;
  let textRes = null;
  if (text) {
    // Measure + build 3D channel text at provisional center, then shift if paired with left-side 3D emblem
    const shiftRight = embSize > 0 ? (embSize + gap) * 0.5 : 0;
    const [tx, tz] = ef.P(uCenter + shiftRight, oFace);
    textRes = build3DChannelTextGeo(text, tx, (ef.yBase || 0) + yCenter - charH * 0.46, tz, nx, nz, {
      maxWidth: availTextW, charH, depth: 0.085, embed: 0.055, track: 0.13,
    });
    if (textRes && textRes.geo) {
      textW = textRes.width;
      sink.emit('metal', textRes.geo, [tx, (ef.yBase || 0) + yCenter, tz], {
        rgb: textCol, matRole: MAT_ROLE.PAINTED_STEEL, minZ,
      });
    }
  }
  if (emblemKind && embSize > 0.15) {
    const embU = textW > 0 ? (uCenter - textW * 0.5 - gap * 0.45) : uCenter;
    const [ex, ez] = ef.P(embU, oFace);
    const embGeo = build3DCivicEmblemGeo(emblemKind, ex, (ef.yBase || 0) + yCenter, ez, nx, nz, embSize, 0.095, 0.055);
    if (embGeo) {
      sink.emit('metal', embGeo, [ex, (ef.yBase || 0) + yCenter, ez], {
        rgb: emblemCol, matRole: MAT_ROLE.PAINTED_STEEL, minZ,
      });
    }
  }
}

function uRangeToFrame(ef, u0, u1) {
  const f0 = ef.uOf(u0), f1 = ef.uOf(u1);
  return f0 <= f1 ? [f0, f1] : [f1, f0];
}

/** Build a closed sloped pyramidal / hipped roof tier in world coords (zero open underside!). */
function makeWorldPyramidalRoof(cx, yBase, cz, hw, hd, rise, ridgeHalfX, ang) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const toW = (lx, ly, lz) => [cx + ca * lx + sa * lz, yBase + ly, cz - sa * lx + ca * lz];
  const fl = toW(-hw, 0, hd), fr = toW(hw, 0, hd), br = toW(hw, 0, -hd), bl = toW(-hw, 0, -hd);
  const rl = toW(-ridgeHalfX, rise, 0), rr = toW(ridgeHalfX, rise, 0);
  const pos = [];
  const tri = (a, b, c) => pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  if (ridgeHalfX > 0.02) {
    tri(fl, fr, rr); tri(fl, rr, rl);
    tri(br, bl, rl); tri(br, rl, rr);
    tri(fr, br, rr); tri(bl, fl, rl);
  } else {
    tri(fl, fr, rl); tri(fr, br, rl);
    tri(br, bl, rl); tri(bl, fl, rl);
  }
  // Closed underside soffit
  tri(fl, bl, br); tri(fl, br, fr);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Build an Indonesian ribbed mosque dome (faceted onion/hemisphere profile + closed base cap). */
function makeWorldRibbedDome(cx, yBase, cz, rad, height) {
  const segs = 18, rings = 7;
  const pos = [];
  const tri = (a, b, c) => pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  const ringPts = [];
  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    // Slight tulip swell at lower 30% characteristic of Indonesian kubah masjid
    const rScale = r === rings ? 0.001 : Math.sin((1 - t * 0.92) * Math.PI * 0.52) * (1 + 0.08 * Math.sin(t * Math.PI));
    const y = yBase + height * Math.pow(t, 0.88);
    const pts = [];
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const rib = 1.0 + (s % 2 === 0 ? 0.028 : -0.015) * Math.sin(t * Math.PI);
      pts.push([cx + Math.cos(a) * rad * rScale * rib, y, cz + Math.sin(a) * rad * rScale * rib]);
    }
    ringPts.push(pts);
  }
  const apex = [cx, yBase + height * 1.04, cz];
  const baseC = [cx, yBase, cz];
  for (let r = 0; r < rings - 1; r++) {
    const aR = ringPts[r], bR = ringPts[r + 1];
    for (let s = 0; s < segs; s++) {
      const s1 = (s + 1) % segs;
      tri(aR[s1], aR[s], bR[s]);
      tri(aR[s1], bR[s], bR[s1]);
    }
  }
  const topR = ringPts[rings - 1];
  const botR = ringPts[0];
  for (let s = 0; s < segs; s++) {
    const s1 = (s + 1) % segs;
    tri(topR[s1], topR[s], apex);
    tri(botR[s], botR[s1], baseC);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Build grounded 8.2m Indonesian Tiang Bendera Merah Putih on a 3-step ceremony pedestal. */
function buildFlagpoleMerahPutih(sink, ef, uEf, oPos, minZ = 0.45) {
  const anchor = anchorAt(ef, uEf, 0, oPos);
  const concP = [
    frameBox(ef, uEf, PLINTH_EMBED_Y, oPos, 1.50, 0.34, 1.50),
    frameBox(ef, uEf, 0.19, oPos, 1.12, 0.22, 1.12),
    frameBox(ef, uEf, 0.41, oPos, 0.72, 0.22, 0.72),
  ];
  const poleP = [
    frameCyl(ef, uEf, 0.56, oPos, 0.065, 0.042, 7.60, 8),
    frameCyl(ef, uEf, 8.16, oPos, 0.085, 0.02, 0.18, 8),
  ];
  // Waving Indonesian flag (Merah on top, Putih on bottom)
  const redP = [frameBox(ef, uEf + 0.68, 7.55, oPos, 1.28, 0.40, 0.035)];
  const whtP = [frameBox(ef, uEf + 0.68, 7.15, oPos, 1.28, 0.40, 0.035)];
  emitParts(sink, 'conc', concP, anchor, { rgb: WHITE, matRole: MAT_ROLE.CONCRETE, minZ });
  emitParts(sink, 'metal', poleP, anchor, { rgb: [0.94, 0.94, 0.92], matRole: MAT_ROLE.PAINTED_STEEL, minZ });
  emitParts(sink, 'prop', redP, anchor, { rgb: RED_ID, matRole: MAT_ROLE.PAINTED_STEEL, minZ });
  emitParts(sink, 'prop', whtP, anchor, { rgb: [0.96, 0.96, 0.94], matRole: MAT_ROLE.PAINTED_STEEL, minZ });
}

/** Build grounded institutional monument sign (Papan Nama Instansi) with official logo plaque + 3D channel letters! */
function buildCivicMonumentSign(
  sink, ef, uEf, oPos, headerCol, bodyCol = WHITE, minZ = 0.50,
  label = '', emblemKind = null, emblemCol = GOLD_ID, officialAtlasId = null, BRAND_SIGNS = null,
) {
  const anchor = anchorAt(ef, uEf, 0, oPos);
  const baseP = [
    frameBox(ef, uEf, PLINTH_EMBED_Y, oPos, 3.20, 0.58, 0.62),
    frameBox(ef, uEf - 1.38, 0.40, oPos, 0.28, 1.98, 0.34),
    frameBox(ef, uEf + 1.38, 0.40, oPos, 0.28, 1.98, 0.34),
  ];
  const boardP = [frameBox(ef, uEf, 0.68, oPos, 2.52, 1.32, 0.16)];
  const capP = [
    frameBox(ef, uEf, 2.00, oPos, 3.16, 0.38, 0.44),
    frameBox(ef, uEf, 1.82, oPos, 2.56, 0.18, 0.22),
  ];
  emitParts(sink, 'conc', baseP, anchor, { rgb: [0.38, 0.40, 0.44], matRole: MAT_ROLE.CONCRETE, minZ });
  emitParts(sink, 'metal', boardP, anchor, { rgb: bodyCol, matRole: MAT_ROLE.PAINTED_STEEL, minZ });
  emitParts(sink, 'metal', capP, anchor, { rgb: headerCol, matRole: MAT_ROLE.PAINTED_STEEL, minZ });
  if (Number.isFinite(officialAtlasId) && BRAND_SIGNS && BRAND_SIGNS.length < 24000) {
    const { sw, sh } = fitBrandSign(2.36, 1.18, BRAND_ATLAS_ASPECT);
    const signAng = Math.atan2(ef.n[0], ef.n[1]);
    // Mount official institutional crest plaque on BOTH front & back faces of monument sign (360-degree readable!)
    const [sxF, szF] = ef.P(uEf, oPos + 0.098);
    BRAND_SIGNS.push([sxF, (ef.yBase || 0) + 1.34, szF, signAng, sw, sh, officialAtlasId]);
    if (BRAND_SIGNS.length < 24000) {
      const [sxB, szB] = ef.P(uEf, oPos - 0.098);
      BRAND_SIGNS.push([sxB, (ef.yBase || 0) + 1.34, szB, signAng + Math.PI, sw, sh, officialAtlasId]);
    }
    if (label) {
      emit3DMarkAndLetters(sink, ef, {
        uCenter: uEf, yCenter: 2.19, oFace: oPos + 0.22, maxSpanW: 2.90, charH: 0.20,
        emblemKind: null, emblemCol, text: label, textCol: WHITE, minZ: minZ + 0.04,
      });
    }
  } else if (label || emblemKind) {
    emit3DMarkAndLetters(sink, ef, {
      uCenter: uEf, yCenter: 1.34, oFace: oPos + 0.08, maxSpanW: 2.30, charH: 0.24,
      emblemKind, emblemCol, text: label, textCol: headerCol, minZ: minZ + 0.04,
    });
  }
}

/** Build authentic Indonesian School / Campus Gapura entrance arch with twin stepped piers + official crest! */
function buildSchoolGapuraGate(sink, ef, uCenter, oPos, gateW, accentCol, label, officialAtlasId = null, BRAND_SIGNS = null, minZ = 0.48) {
  const half = Math.max(2.2, Math.min(4.0, gateW * 0.5));
  const pierH = 4.35;
  const anchor = anchorAt(ef, uCenter, 0, oPos);
  const piers = [
    frameBox(ef, uCenter - half, PLINTH_EMBED_Y, oPos, 0.78, 0.62, 0.78),
    frameBox(ef, uCenter - half, 0.44, oPos, 0.58, pierH - 0.44, 0.58),
    frameBox(ef, uCenter + half, PLINTH_EMBED_Y, oPos, 0.78, 0.62, 0.78),
    frameBox(ef, uCenter + half, 0.44, oPos, 0.58, pierH - 0.44, 0.58),
    frameBox(ef, uCenter, pierH - 0.52, oPos, half * 2 + 0.96, 0.74, 0.56),
  ];
  const crown = [
    frameBox(ef, uCenter, pierH + 0.20, oPos, half * 2 + 1.24, 0.22, 0.72),
    frameBox(ef, uCenter - half, pierH + 0.22, oPos, 0.86, 0.34, 0.86),
    frameBox(ef, uCenter + half, pierH + 0.22, oPos, 0.86, 0.34, 0.86),
  ];
  emitParts(sink, 'conc', piers, anchor, { rgb: CREAM, matRole: MAT_ROLE.CONCRETE, minZ });
  emitParts(sink, 'metal', crown, anchor, { rgb: accentCol, matRole: MAT_ROLE.PAINTED_STEEL, minZ });
  if (label) {
    emit3DMarkAndLetters(sink, ef, {
      uCenter, yCenter: pierH - 0.14, oFace: oPos + 0.28, maxSpanW: Math.max(2.8, half * 2 - 0.5), charH: 0.28,
      emblemKind: 'edu_crest', emblemCol: GOLD_ID, text: label, textCol: accentCol, minZ: minZ + 0.04,
    });
  }
  if (Number.isFinite(officialAtlasId) && BRAND_SIGNS && BRAND_SIGNS.length < 24000) {
    const { sw, sh } = fitBrandSign(1.08, 0.54, BRAND_ATLAS_ASPECT);
    const gAng = Math.atan2(ef.n[0], ef.n[1]);
    for (const sd of [-1, 1]) {
      if (BRAND_SIGNS.length >= 24000) break;
      const [sx, sz] = ef.P(uCenter + sd * half, oPos + 0.31);
      BRAND_SIGNS.push([sx, (ef.yBase || 0) + 2.45, sz, gAng, sw, sh, officialAtlasId]);
    }
  }
}

/** Build 3D Medical Cross emblem mounted flush onto a canopy fascia or wall. */
function buildMedicalCrossEmblem(sink, ef, uEf, yCenter, oFace, size = 0.92, col = RED_ID, minZ = 0.48) {
  const anchor = anchorAt(ef, uEf, yCenter, oFace);
  const bar = size * 0.30;
  const parts = [
    frameBox(ef, uEf, yCenter - size * 0.5, oFace + 0.04, bar, size, 0.12),
    frameBox(ef, uEf, yCenter - bar * 0.5, oFace + 0.04, size, bar, 0.12),
  ];
  emitParts(sink, 'metal', parts, anchor, { rgb: col, matRole: MAT_ROLE.PAINTED_STEEL, minZ });
}

/**
 * TIER A (MACRO OVERVIEW): Emit iconic Indonesian civic rooftop silhouettes visible from city overview!
 * Covers Masjid (Tajug Betawi / Ribbed Dome + Minaret / Musholla), Gereja (Bell Tower + Cross),
 * Vihara (Upturned Crimson-Gold Eaves), Damkar (Hose/Watch Tower), RSUD (Helipad + Red Cross),
 * Polisi (Polri Navy-Gold Crown + Comms Mast), Pasar (Clerestory Monitor Roof), & Kelurahan/Kementerian.
 */
export function emitCivicMacro({ B, bld, env, civicKind, hs, sink }) {
  if (!civicKind || !B.top || B.top.length < 3) return false;
  const { areaR, inRing } = env;
  const { r, top, holes = [], machRing = null } = B;
  // Never superimpose a second pyramidal/monitor roof cap on a building that already has a sloped hip/gable roof
  // (Exception: DAMKAR's tall red-white hose/watchtower rises cleanly above pitched fire-station roofs too!)
  if ((r.hasPitch || r.civRoof || r.rf === 1) && civicKind !== CIVIC_KIND.DAMKAR) return false;
  const H = r.h || 6;
  const At = Math.abs(areaR(top));
  if (At < 28) return false;
  const rp = createRoofPlacer(top, holes, machRing, inRing, hs, 1.2);
  const { oa, uLen, vLen, pickSafeBox } = rp;
  const add = (u, x, y, z, ang, sx, sy, sz, col) => bld.addPrim(u, x, y, z, ang, sx, sy, sz, col);

  // 1) MASJID & MUSHOLLA (3 non-generic Indonesian variants!)
  if (civicKind === CIVIC_KIND.MASJID) {
    const pickV = hs(91), variant = At < 115 ? 2 : pickV < 0.26 ? 0 : pickV < 0.4 ? 3 : pickV < 0.52 ? 4 : pickV < 0.64 ? 5 : 1; // 0 tajug, 1 ribbed dome, 2 musholla, 3 Ottoman cascade, 4 modern lattice cube, 5 gold onion domes
    const wantFrac = variant === 1 ? 0.52 : variant >= 3 ? 0.66 : 0.78;
    const core = pickSafeBox(Math.min(uLen * wantFrac, 14), Math.min(vLen * wantFrac, 14), 2.2, 2.2, true, 0.8);
    if (!core) return false;
    const cx = core.cx, cz = core.cz, ang = -core.ang;
    const anchor = [cx, H, cz];
    const span = Math.min(core.pw, core.pd);

    if (variant === 0) {
      // Variant A: Traditional Betawi / Javanese 3-Tier Tajug Pyramidal Roof + Mustaka Finial
      const hw0 = Math.min(core.pw * 0.48, 8.2), hd0 = Math.min(core.pd * 0.48, 8.2);
      const roofCol = hs(92) < 0.5 ? [0.16, 0.46, 0.28] : [0.58, 0.28, 0.17];
      const tiers = [
        makeWorldPyramidalRoof(cx, H - 0.06, cz, hw0, hd0, 1.55, 0, ang),
        makeWorldPyramidalRoof(cx, H + 1.38, cz, hw0 * 0.70, hd0 * 0.70, 1.45, 0, ang),
        makeWorldPyramidalRoof(cx, H + 2.74, cz, hw0 * 0.42, hd0 * 0.42, 1.65, 0, ang),
      ];
      emitParts(sink, 'conc', tiers, anchor, { rgb: roofCol, matRole: MAT_ROLE.CONCRETE, minZ: 0.25, isRoof: true });
      add('cyl', cx, H + 4.35, cz, 0, 0.22, 1.15, 0.22, GOLD_ID);
    } else if (variant === 1) {
      // Variant B: Modern Ribbed Dome + Clerestory Drum + Corner Octagonal Minaret
      const domeR = Math.max(1.8, Math.min(span * 0.46, 5.6));
      const drumH = Math.max(1.1, domeR * 0.34);
      const domePalettes = [[0.14, 0.52, 0.32], [0.80, 0.66, 0.26], [0.14, 0.48, 0.56], [0.76, 0.80, 0.84]];
      const domeCol = domePalettes[Math.floor(hs(93) * domePalettes.length)];
      // Octagonal base drum with clerestory collar
      const drumG = new THREE.CylinderGeometry(domeR * 1.04, domeR * 1.08, drumH, 8);
      drumG.translate(cx, H + drumH * 0.5 - 0.05, cz);
      sink.emit('conc', (drumG.index ? drumG.toNonIndexed() : drumG), anchor, { rgb: CREAM, matRole: MAT_ROLE.CONCRETE, minZ: 0.25, isRoof: true });
      const domeG = makeWorldRibbedDome(cx, H + drumH - 0.10, cz, domeR * 1.02, domeR * 1.08);
      sink.emit('metal', domeG, anchor, { rgb: domeCol, matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.20, isRoof: true });
      add('cyl', cx, H + drumH + domeR * 1.02, cz, 0, 0.18, 1.35, 0.18, GOLD_ID);

      // Corner Octagonal Minaret on mosques >= 165 m²
      if (At >= 165) {
        const mPt = rp.pick(99, 1.15, 1.15, true, 0.8);
        if (mPt) {
          const minH = Math.min(12.5, Math.max(6.8, H * 0.75 + 4.0));
          const shaft = new THREE.CylinderGeometry(0.72, 0.96, minH, 8);
          shaft.translate(mPt[0], H + minH * 0.5 - 0.10, mPt[1]);
          const balc = new THREE.CylinderGeometry(1.18, 0.92, 0.68, 8);
          balc.translate(mPt[0], H + minH * 0.72, mPt[1]);
          const lantern = new THREE.CylinderGeometry(0.62, 0.68, 1.65, 8);
          lantern.translate(mPt[0], H + minH + 0.72, mPt[1]);
          emitParts(sink, 'conc', [(shaft.index ? shaft.toNonIndexed() : shaft), (balc.index ? balc.toNonIndexed() : balc), (lantern.index ? lantern.toNonIndexed() : lantern)], [mPt[0], H, mPt[1]], { rgb: WHITE, matRole: MAT_ROLE.CONCRETE, minZ: 0.22, isRoof: true });
          const mDome = makeWorldRibbedDome(mPt[0], H + minH + 1.48, mPt[1], 0.72, 1.05);
          sink.emit('metal', mDome, [mPt[0], H, mPt[1]], { rgb: domeCol, matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.22, isRoof: true });
        }
      }
    } else if (variant >= 3) {
      const place = (du, dv) => [cx + Math.cos(core.ang) * du - Math.sin(core.ang) * dv, cz + Math.sin(core.ang) * du + Math.cos(core.ang) * dv];
      const solid = (g, rgb, metal = false) => sink.emit(metal ? 'metal' : 'conc', g.index ? g.toNonIndexed() : g, anchor, { rgb, matRole: metal ? MAT_ROLE.PAINTED_STEEL : MAT_ROLE.CONCRETE, minZ: 0.22, isRoof: true });
      const drum = (x, z, y, r, h, rgb) => solid(new THREE.CylinderGeometry(r, r * 1.05, h, 10).translate(x, y + h / 2, z), rgb);
      const finial = (x, y, z, h) => add('cyl', x, y, z, 0, 0.14, h, 0.14, GOLD_ID);
      const hu = core.pw / 2, hv = core.pd / 2, R = span * 0.28;
      if (variant === 3) {
        const col = hs(93) < 0.5 ? [0.46, 0.55, 0.6] : [0.2, 0.42, 0.5];
        drum(cx, cz, H - 0.1, R * 1.1, R * 0.7, CREAM); solid(makeWorldRibbedDome(cx, H + R * 0.55, cz, R * 1.08, R * 0.9), col, true); finial(cx, H + R * 1.42, cz, 1.4);
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const [x, z] = place(a * hu * 0.56, b * hv * 0.56); solid(makeWorldRibbedDome(x, H - 0.05, z, R * 0.62, R * 0.55), col, true); }
        for (const [a, b] of [[1, 1], [-1, -1]]) { const [x, z] = place(a * hu * 0.88, b * hv * 0.88), h = Math.min(13, H + 5); drum(x, z, H - 0.1, 0.42, h, WHITE); drum(x, z, H + h * 0.7, 0.72, 0.4, CREAM); solid(new THREE.ConeGeometry(0.52, 2.2, 10).translate(x, H + h + 1, z), col, true); }
      } else if (variant === 4) {
        add('rbox', cx, H - 0.1, cz, ang, core.pw * 0.86, 2.5, core.pd * 0.86, WHITE);
        for (let k = -4; k <= 4; k++) for (const s of [-1, 1]) { const [x, z] = place(k / 4.4 * hu * 0.84, s * hv * 0.88), [x2, z2] = place(s * hu * 0.88, k / 4.4 * hv * 0.84); add('rbox', x, H, z, ang, 0.16, 2.4, 0.24, GOLD_ID); add('rbox', x2, H, z2, ang, 0.24, 2.4, 0.16, GOLD_ID); }
        add('rbox', cx, H + 2.4, cz, ang, core.pw * 0.92, 0.3, core.pd * 0.92, DARK); drum(cx, cz, H + 2.7, R * 0.7, 0.7, WHITE); solid(makeWorldRibbedDome(cx, H + 3.35, cz, R * 0.68, R * 0.6), [0.78, 0.8, 0.82], true); finial(cx, H + 3.3 + R * 0.6, cz, 1.3);
        const [x, z] = place(hu * 0.8, hv * 0.8), h = Math.min(12, H + 4.5); add('rbox', x, H, z, ang, 1, h, 1, WHITE); add('rbox', x, H + h, z, ang, 1.2, 0.25, 1.2, GOLD_ID); finial(x, H + h, z, 1.6);
      } else {
        const onion = (x, z, y, r) => { drum(x, z, y, r * 0.8, r * 0.6, CREAM); const g = new THREE.LatheGeometry([[0.78, 0], [1.02, 0.28], [1.04, 0.55], [0.84, 0.95], [0.42, 1.35], [0.12, 1.62], [0, 1.85]].map(([a, b]) => new THREE.Vector2(a * r, b * r)), 14).translate(x, y + r * 0.55, z); g.deleteAttribute('uv'); solid(g, [0.82, 0.64, 0.2], true); finial(x, y + r * 2.3, z, r * 0.6 + 0.4); };
        onion(cx, cz, H - 0.1, R); for (const a of [-1, 1]) for (const b of [-1, 1]) { const [x, z] = place(a * hu * 0.78, b * hv * 0.78); onion(x, z, H - 0.1, Math.max(0.5, R * 0.34)); }
        const [x, z] = place(hu * 0.86, 0), h = Math.min(12, H + 4); drum(x, z, H - 0.1, 0.55, h, CREAM); onion(x, z, H + h - 0.1, 0.62);
      }
    } else {
      // Variant C: Refined 2-Tier Betawi/Javanese Tajug Pyramidal Roof (ZERO primitive cartoon sphere cupolas!)
      const hw0 = Math.min(core.pw * 0.47, 5.4), hd0 = Math.min(core.pd * 0.47, 5.4);
      const roofCol = hs(94) < 0.55 ? [0.54, 0.28, 0.18] : [0.24, 0.32, 0.30];
      const tiers = [
        makeWorldPyramidalRoof(cx, H - 0.06, cz, hw0, hd0, 1.25, 0, ang),
        makeWorldPyramidalRoof(cx, H + 1.12, cz, hw0 * 0.56, hd0 * 0.56, 1.32, 0, ang),
      ];
      emitParts(sink, 'conc', tiers, anchor, { rgb: roofCol, matRole: MAT_ROLE.CONCRETE, minZ: 0.25, isRoof: true });
      add('cyl', cx, H + 2.40, cz, 0, 0.12, 0.85, 0.12, GOLD_ID);
    }
    return true;
  }

  // 2) GEREJA: Steep Gable Roof Crown + Front Bell Tower + 3D Latin Cross Spire
  if (civicKind === CIVIC_KIND.GEREJA) {
    const core = pickSafeBox(Math.min(uLen * 0.80, 18), Math.min(vLen * 0.80, 16), 3.0, 3.0, true, 0.9);
    if (!core) return false;
    const ang = -core.ang, look = hs(98);
    if (look > 0.4) {
      const place = (du, dv) => [core.cx + Math.cos(core.ang) * du - Math.sin(core.ang) * dv, core.cz + Math.sin(core.ang) * du + Math.cos(core.ang) * dv], hu = core.pw / 2, hv = core.pd / 2, anchor = [core.cx, H, core.cz];
      const cross = (x, z, y, s) => { add('rbox', x, y, z, ang, 0.2 * s, 2.4 * s, 0.2 * s, WHITE); add('rbox', x, y + 1.5 * s, z, ang, 0.2 * s, 0.2 * s, 1.3 * s, WHITE); };
      const nave = (rise, rgb) => sink.emit('conc', makeWorldPyramidalRoof(core.cx, H - 0.06, core.cz, hu, hv * 0.9, rise, hu * 0.96, ang), anchor, { rgb, matRole: MAT_ROLE.CONCRETE, minZ: 0.25, isRoof: true });
      if (look < 0.72) { /* neo-gothic pair of spires */
        nave(Math.min(5.5, hv * 1.1), [0.3, 0.32, 0.36]);
        for (const s of [-1, 1]) { const [x, z] = place(hu * 0.84, s * hv * 0.66), tH = Math.min(8, H * 0.5 + 3); add('rbox', x, H - 0.1, z, ang, 1.8, tH, 1.8, CREAM); sink.emit('conc', makeWorldPyramidalRoof(x, H + tH - 0.1, z, 1.1, 1.1, 4.6, 0, ang), anchor, { rgb: [0.3, 0.32, 0.36], matRole: MAT_ROLE.CONCRETE, minZ: 0.25, isRoof: true }); cross(x, z, H + tH + 4.2, 0.7); }
      } else { /* modern steep A-frame with a free-standing cross wall */
        nave(Math.min(9, hv * 1.9), hs(99) < 0.5 ? [0.46, 0.28, 0.2] : [0.36, 0.4, 0.44]);
        const [x, z] = place(hu * 0.9, hv * 0.8); add('rbox', x, H - 0.1, z, ang, 0.5, 8.5, 2, WHITE); cross(x, z, H + 8.3, 1);
      }
      return true;
    }
    const roofG = makeWorldPyramidalRoof(core.cx, H - 0.06, core.cz, core.pw * 0.48, core.pd * 0.48, Math.min(4.2, Math.max(2.0, core.pd * 0.28)), core.pw * 0.32, ang);
    sink.emit('conc', roofG, [core.cx, H, core.cz], { rgb: hs(95) < 0.5 ? [0.36, 0.38, 0.42] : TERRACOTTA, matRole: MAT_ROLE.CONCRETE, minZ: 0.25, isRoof: true });
    // Bell tower + crisp 3D Cross
    const tBox = pickSafeBox(2.6, 2.6, 1.8, 1.8, true, 0.9) || core;
    const tH = Math.min(9.5, Math.max(4.8, H * 0.55 + 2.8));
    add('rbox', tBox.cx, H - 0.1, tBox.cz, ang, 2.1, tH, 2.1, CREAM);
    add('rbox', tBox.cx, H + tH - 0.1, tBox.cz, ang, 2.35, 0.32, 2.35, DARK);
    // 3D Latin Cross
    const cyCross = H + tH + 0.22;
    add('rbox', tBox.cx, cyCross, tBox.cz, ang, 0.24, 2.65, 0.24, GOLD_ID);
    add('rbox', tBox.cx, cyCross + 1.65, tBox.cz, ang, 1.55, 0.24, 0.24, GOLD_ID);
    return true;
  }

  // 3) VIHARA / KLENTENG / PURA: Multi-Tier Crimson-Gold Upturned Roof
  if (civicKind === CIVIC_KIND.VIHARA_PURA) {
    const core = pickSafeBox(Math.min(uLen * 0.82, 16), Math.min(vLen * 0.82, 14), 2.8, 2.8, true, 0.8);
    if (!core) return false;
    const ang = -core.ang;
    const r1 = makeWorldPyramidalRoof(core.cx, H - 0.06, core.cz, core.pw * 0.49, core.pd * 0.49, 1.75, core.pw * 0.24, ang);
    const r2 = makeWorldPyramidalRoof(core.cx, H + 1.62, core.cz, core.pw * 0.32, core.pd * 0.32, 1.55, core.pw * 0.16, ang);
    emitParts(sink, 'conc', [r1, r2], [core.cx, H, core.cz], { rgb: [0.68, 0.14, 0.13], matRole: MAT_ROLE.CONCRETE, minZ: 0.25, isRoof: true });
    add('rbox', core.cx, H + 3.12, core.cz, ang, core.pw * 0.36, 0.28, 0.28, GOLD_ID);
    return true;
  }

  // 4) DAMKAR (Pemadam Kebakaran): Tall Red-White Hose Drying & Watch Tower + Strobe
  if (civicKind === CIVIC_KIND.DAMKAR) {
    const tBox = pickSafeBox(3.4, 3.4, 1.6, 1.6, true, 0.65);
    if (tBox) {
      const ang = -tBox.ang;
      const tH = Math.max(5.8, Math.min(9.2, H * 0.8 + 4.2));
      add('rbox', tBox.cx, H - 0.1, tBox.cz, ang, tBox.pw, tH, tBox.pd, WHITE);
      add('rbox', tBox.cx, H + tH - 1.45, tBox.cz, ang, tBox.pw + 0.18, 0.65, tBox.pd + 0.18, RED_ID);
      add('rbox', tBox.cx, H + tH, tBox.cz, ang, tBox.pw + 0.35, 0.32, tBox.pd + 0.35, RED_ID);
      add('cyl', tBox.cx, H + tH + 0.32, tBox.cz, 0, 0.26, 0.55, 0.26, [0.95, 0.16, 0.14]);
    }
    return true;
  }

  // 5) RUMAH SAKIT & PUSKESMAS: Emergency Helipad (RS H >= 20m) + High-Contrast Red Cross Roof Marker
  if (civicKind === CIVIC_KIND.RUMAH_SAKIT || civicKind === CIVIC_KIND.PUSKESMAS) {
    if (civicKind === CIVIC_KIND.RUMAH_SAKIT && H >= 20 && At >= 260) {
      const hBox = pickSafeBox(11.4, 11.4, 10.6, 10.6, true, 1.6);
      if (hBox) add('heli', hBox.cx, H + 0.05, hBox.cz, -hBox.ang, 10.8, 1, 10.8, [1, 1, 1]);
    }
    const cBox = pickSafeBox(4.2, 4.2, 2.0, 2.0, true, 0.85);
    if (cBox) {
      const ang = -cBox.ang;
      const sz = Math.min(3.6, Math.min(cBox.pw, cBox.pd));
      add('rbox', cBox.cx, H, cBox.cz, ang, sz, 0.16, sz, WHITE);
      add('rbox', cBox.cx, H + 0.16, cBox.cz, ang, sz * 0.68, 0.12, sz * 0.22, RED_ID);
      add('rbox', cBox.cx, H + 0.16, cBox.cz, ang, sz * 0.22, 0.12, sz * 0.68, RED_ID);
    }
    return true;
  }

  // 6) PASAR RAKYAT / COMMERCIAL HALLS: 4 Contextual Jakarta Market Roof Sets (zero copy-paste center hats!)
  if (civicKind === CIVIC_KIND.PASAR) {
    const mBox = pickSafeBox(Math.min(uLen * 0.86, 42), Math.min(vLen * 0.78, 22), 4.5, 3.2, true, 0.95);
    if (mBox) {
      const ang = -mBox.ang, ca = Math.cos(ang), sa = Math.sin(ang);
      const putM = (lu, dy, lv, sx, sy, sz, col) =>
        add('rbox', mBox.cx + ca * lu + sa * lv, H + dy, mBox.cz - sa * lu + ca * lv, ang, sx, sy, sz, col);
      const variant = Math.floor(hs(96) * 4) % 4;
      const roofPal = [
        [0.32, 0.36, 0.42], // weathered zinc slate
        [0.48, 0.30, 0.22], // muted terracotta steel
        [0.24, 0.40, 0.46], // coastal teal galvanized
        [0.36, 0.42, 0.36], // muted sage corrugated
      ];
      const rCol = roofPal[Math.floor(hs(97) * roofPal.length) % roofPal.length];
      if (variant === 0) {
        // Set A: Multi-bay sawtooth daylight market sheds spanning roof width
        const nBays = Math.max(2, Math.min(5, Math.floor(mBox.pw / 5.5)));
        const bayW = (mBox.pw - 0.8) / nBays;
        const parts = [];
        for (let bi = 0; bi < nBays; bi++) {
          const lu = -mBox.pw * 0.5 + 0.4 + (bi + 0.5) * bayW;
          const bx = mBox.cx + ca * lu, bz = mBox.cz - sa * lu;
          parts.push(makeWorldPyramidalRoof(bx, H + 0.12, bz, bayW * 0.46, mBox.pd * 0.47, 1.35, bayW * 0.32, ang));
          putM(lu - bayW * 0.36, 0, 0, 0.24, 0.92, mBox.pd * 0.88, [0.22, 0.28, 0.34]);
        }
        emitParts(sink, 'metal', parts, [mBox.cx, H, mBox.cz], { rgb: rCol, matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.25, isRoof: true });
      } else if (variant === 1) {
        // Set B: Twin parallel longitudinal ventilated clerestory ridges + perimeter exhaust fans
        const parts = [];
        for (const sv of [-0.26, 0.26]) {
          const lv = sv * mBox.pd;
          const bx = mBox.cx + sa * lv, bz = mBox.cz + ca * lv;
          putM(0, 0, lv, mBox.pw * 0.86, 0.95, mBox.pd * 0.22, [0.38, 0.40, 0.44]);
          parts.push(makeWorldPyramidalRoof(bx, H + 0.92, bz, mBox.pw * 0.46, mBox.pd * 0.16, 0.88, mBox.pw * 0.40, ang));
        }
        emitParts(sink, 'metal', parts, [mBox.cx, H, mBox.cz], { rgb: rCol, matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.25, isRoof: true });
        for (const su of [-0.36, 0, 0.36]) add('tank', mBox.cx + ca * (su * mBox.pw), H + 0.06, mBox.cz - sa * (su * mBox.pw), ang, 0.95, 0.58, 0.95, STEEL);
      } else if (variant === 2) {
        // Set C: Wide stepped barrel-vault metal hall crown + recessed maintenance walkway
        putM(0, 0, 0, mBox.pw * 0.92, 0.34, mBox.pd * 0.86, [0.36, 0.38, 0.41]);
        putM(0, 0.34, 0, mBox.pw * 0.88, 0.58, mBox.pd * 0.68, rCol);
        putM(0, 0.92, 0, mBox.pw * 0.84, 0.46, mBox.pd * 0.44, [rCol[0] * 1.08, rCol[1] * 1.08, rCol[2] * 1.08]);
        putM(0, 1.38, 0, mBox.pw * 0.78, 0.22, mBox.pd * 0.18, [0.22, 0.32, 0.40]);
      } else {
        // Set D: Full-span low-pitched market hall hip roof + linear ridge vent
        const fullRoof = makeWorldPyramidalRoof(mBox.cx, H - 0.04, mBox.cz, mBox.pw * 0.49, mBox.pd * 0.49, Math.min(2.4, 0.95 + mBox.pd * 0.10), mBox.pw * 0.36, ang);
        sink.emit('metal', fullRoof, [mBox.cx, H, mBox.cz], { rgb: rCol, matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.25, isRoof: true });
        putM(0, Math.min(2.35, 0.90 + mBox.pd * 0.10), 0, mBox.pw * 0.66, 0.32, 0.68, [0.30, 0.33, 0.37]);
      }
    }
    return true;
  }

  // 7) POLISI: Polri Navy-Gold Crown + Radio Comms Mast
  if (civicKind === CIVIC_KIND.POLISI) {
    const pBox = pickSafeBox(Math.min(uLen * 0.70, 14), Math.min(vLen * 0.70, 12), 2.8, 2.4, true, 1.0);
    if (pBox) {
      const ang = -pBox.ang;
      const roofG = makeWorldPyramidalRoof(pBox.cx, H - 0.04, pBox.cz, pBox.pw * 0.48, pBox.pd * 0.48, Math.min(2.6, 1.2 + pBox.pd * 0.12), pBox.pw * 0.28, ang);
      sink.emit('conc', roofG, [pBox.cx, H, pBox.cz], { rgb: NAVY_POLRI, matRole: MAT_ROLE.CONCRETE, minZ: 0.28, isRoof: true });
      add('cyl', pBox.cx + 0.6, H + 1.5, pBox.cz, 0, 0.08, 4.8, 0.08, STEEL);
    }
    return true;
  }

  // 8) SEKOLAH / KELURAHAN / KEMENTERIAN: Pitched Terracotta / Nusantara Limasan Crown on Low/Mid-Rise
  if ((civicKind === CIVIC_KIND.SEKOLAH || civicKind === CIVIC_KIND.KELURAHAN) && H <= 15 && r.rf === 0) {
    const sBox = pickSafeBox(Math.min(uLen * 0.80, 22), Math.min(vLen * 0.76, 12), 3.4, 2.6, true, 0.9);
    if (sBox) {
      const ang = -sBox.ang;
      const rCol = civicKind === CIVIC_KIND.KELURAHAN ? [0.56, 0.24, 0.16] : (hs(97) < 0.65 ? TERRACOTTA : [0.22, 0.38, 0.56]);
      const roofG = makeWorldPyramidalRoof(sBox.cx, H - 0.04, sBox.cz, sBox.pw * 0.49, sBox.pd * 0.49, Math.min(2.8, 1.3 + sBox.pd * 0.14), sBox.pw * 0.34, ang);
      sink.emit('conc', roofG, [sBox.cx, H, sBox.cz], { rgb: rCol, matRole: MAT_ROLE.CONCRETE, minZ: 0.28, isRoof: true });
    }
    return true;
  }

  return false;
}

/**
 * TIER B (STREET-LEVEL FACADE + ENTRANCE + COMPOUND YARD):
 * Emits authentic Indonesian civic facade grammar on each edge AND full compound
 * entrance/yard/props on the canonical front edge (respecting compoundRole so annexes match cleanly!).
 */
export function emitCivicFacadeEdge({ civicKind, at, ef, sink, l, y0, y1, mh, H, fl, cells, rows, ww, wh, frames, conc, hs, isCanonFront }) {
  if (!civicKind) return false;

  // 1) DAMKAR: Tall red-white fire apparatus folding bay doors on ground front + red upper trim!
  if (civicKind === CIVIC_KIND.DAMKAR) {
    frames();
    if (isCanonFront && l >= 4.2 && mh < 0.5) {
      const nBays = Math.max(1, Math.min(4, Math.floor((l - 0.8) / 3.6)));
      const bayPitch = (l - 1.0) / nBays;
      const doorW = Math.min(3.35, Math.max(2.2, bayPitch - 0.48));
      const doorH = Math.min(3.95, Math.max(2.8, H - 0.75));
      const anchor = anchorAt(ef, 0, 0, 0);
      const redTrim = [], steelDoors = [], doorSlats = [], hazard = [];
      for (let i = 0; i < nBays; i++) {
        const uE = 0.5 + (i + 0.5) * bayPitch;
        const uF = ef.uOf(uE);
        // Deep apparatus bay cavity + crimson folding steel shutter + horizontal louver ribs + yellow-black safety jambs
        steelDoors.push(frameBox(ef, uF, 0.02, 0.03, doorW, doorH, 0.14));
        for (let sy = 0.55; sy < doorH - 0.25; sy += 0.62) {
          doorSlats.push(frameBox(ef, uF, sy, 0.10, doorW - 0.14, 0.08, 0.06));
        }
        redTrim.push(frameBox(ef, uF, doorH + 0.02, 0.10, doorW + 0.48, 0.46, 0.30));
        hazard.push(frameBox(ef, uF - doorW * 0.5 - 0.14, 0.0, 0.08, 0.24, doorH, 0.22));
        hazard.push(frameBox(ef, uF + doorW * 0.5 + 0.14, 0.0, 0.08, 0.24, doorH, 0.22));
      }
      emitParts(sink, 'metal', steelDoors, anchor, { rgb: [0.76, 0.13, 0.12], matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.44 });
      emitParts(sink, 'metal', doorSlats, anchor, { rgb: [0.92, 0.90, 0.86], matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.52 });
      emitParts(sink, 'metal', redTrim, anchor, { rgb: RED_ID, matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.44 });
      emitParts(sink, 'prop', hazard, anchor, { rgb: [0.94, 0.78, 0.10], matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.52 });
    }
    at('box', l / 2, -0.02, y1 - 0.48, l + 0.35, 0.48, 0.42, RED_ID);
    return true;
  }

  // 2) POLISI: Cream plaster + Polri Navy/Gold fascia bands + vertical pilasters
  if (civicKind === CIVIC_KIND.POLISI) {
    frames();
    for (const [u] of cells) for (const [yc] of rows) at('box', u, -0.04, yc + wh / 2 + 0.14, ww + 0.55, 0.12, 0.46, CREAM);
    for (let u = 0.6; u < l - 0.4; u += 4.2) at('box', u, -0.02, y0, 0.38, y1 - y0, 0.34, CREAM);
    at('box', l / 2, -0.02, y1 - 0.58, l + 0.38, 0.44, 0.52, NAVY_POLRI);
    at('box', l / 2, 0.02, y1 - 0.18, l + 0.44, 0.14, 0.58, GOLD_ID);
    return true;
  }

  // 3) PUSKESMAS & KLINIK_APOTEK: Crisp Emerald-White / Teal-White horizontal medical fins
  if (civicKind === CIVIC_KIND.PUSKESMAS || civicKind === CIVIC_KIND.KLINIK_APOTEK) {
    const accent = civicKind === CIVIC_KIND.PUSKESMAS ? EMERALD_DKI : (hs(82) < 0.5 ? TEAL_MED : [0.08, 0.32, 0.66]);
    frames();
    for (let fy = y0 + fl; fy < y1 - 0.4; fy += fl) {
      at('box', l / 2, -0.02, fy - 0.24, l + 0.36, 0.26, 0.62, WHITE);
      at('box', l / 2, 0.06, fy - 0.10, l + 0.40, 0.10, 0.66, accent);
    }
    at('box', l / 2, -0.02, y1 - 0.48, l + 0.44, 0.48, 0.68, accent);
    return true;
  }

  // 4) RUMAH SAKIT: Continuous crisp horizontal sun-breaker fins + vertical service pilasters
  if (civicKind === CIVIC_KIND.RUMAH_SAKIT) {
    frames();
    for (let fy = y0 + fl; fy < y1 - 0.4; fy += fl) {
      at('box', l / 2, -0.02, fy - 0.28, l + 0.42, 0.30, 0.88, WHITE);
    }
    for (let u = 0.8; u < l - 0.6; u += 4.8) at('box', u, -0.02, y0, 0.36, y1 - y0, 0.44, [0.84, 0.86, 0.88]);
    at('box', l / 2, -0.02, y1 - 0.65, l + 0.50, 0.65, 0.72, [0.10, 0.42, 0.64]);
    return true;
  }

  // 5) SEKOLAH & KAMPUS: Open exterior `selasar` corridor galleries with columns & painted balustrades!
  if (civicKind === CIVIC_KIND.SEKOLAH || civicKind === CIVIC_KIND.KAMPUS) {
    const pal = civicKind === CIVIC_KIND.KAMPUS
      ? { wall: [0.84, 0.82, 0.78], rail: [0.34, 0.36, 0.40], trim: [0.64, 0.28, 0.20] }
      : [
          { wall: CREAM, rail: [0.76, 0.34, 0.22], trim: TERRACOTTA }, // Classic SDN cream-terracotta
          { wall: WHITE, rail: [0.16, 0.42, 0.68], trim: [0.14, 0.36, 0.60] }, // SMPN white-blue
          { wall: [0.88, 0.90, 0.84], rail: [0.16, 0.50, 0.30], trim: EMERALD_DKI }, // Madrasah / green school
          { wall: [0.92, 0.90, 0.82], rail: [0.78, 0.58, 0.16], trim: [0.58, 0.34, 0.18] }, // Warm ochre school
        ][Math.floor(hs(84) * 4)];
    frames();
    const galleryD = 0.78;
    for (let fy = y0 + fl; fy < y1 - 0.35; fy += fl) {
      // Corridor floor slab + waist-high painted balustrade rail
      at('box', l / 2, 0.0, fy - 0.14, l + 0.24, 0.18, galleryD, pal.wall);
      at('box', l / 2, galleryD * 0.42, fy + 0.04, l + 0.20, 0.88, 0.12, pal.rail);
      at('box', l / 2, galleryD * 0.42, fy + 0.92, l + 0.26, 0.09, 0.18, WHITE);
    }
    // Exterior selasar columns rhythm every ~3.6m
    for (let u = 0.5; u < l - 0.3; u += 3.6) {
      at('box', u, galleryD * 0.38, y0, 0.28, y1 - y0, 0.28, pal.wall);
    }
    at('box', l / 2, 0.02, y1 - 0.36, l + 0.58, 0.36, 0.92, pal.trim);
    return true;
  }

  // 6) MASJID & MUSHOLLA: Serambi veranda columns + refined architectural plaster/stone trim (zero garish neon-green plastic!)
  if (civicKind === CIVIC_KIND.MASJID) {
    const accent = hs(85) < 0.55 ? [0.34, 0.42, 0.36] : [0.64, 0.54, 0.34];
    const serD = 0.72;
    const bay = Math.max(2.6, Math.min(3.8, l / Math.max(2, Math.round(l / 3.2))));
    for (let u = 0.45; u <= l - 0.35; u += bay) {
      at('box', u, serD * 0.40, y0, 0.34, y1 - y0, 0.34, WHITE);
      at('box', u, serD * 0.40, y0, 0.44, 0.38, 0.44, accent);
    }
    for (let fy = y0 + Math.max(3.2, fl); fy <= y1; fy += Math.max(3.2, fl)) {
      at('box', l / 2, serD * 0.35, fy - 0.42, l + 0.28, 0.42, 0.36, WHITE);
      at('box', l / 2, serD * 0.42, fy - 0.14, l + 0.36, 0.16, 0.44, accent);
    }
    at('box', l / 2, 0.0, y1 - 0.46, l + 0.48, 0.46, 0.72, accent);
    return true;
  }

  // 7) GEREJA & VIHARA_PURA: Tall lancet stone pilasters vs crimson-gold colonnade
  if (civicKind === CIVIC_KIND.GEREJA || civicKind === CIVIC_KIND.VIHARA_PURA) {
    const isVihara = civicKind === CIVIC_KIND.VIHARA_PURA;
    const pCol = isVihara ? [0.72, 0.14, 0.13] : CREAM;
    const tCol = isVihara ? GOLD_ID : [0.46, 0.44, 0.42];
    frames();
    for (let u = 0.5; u < l - 0.4; u += 3.2) {
      at('box', u, 0.02, y0, 0.34, y1 - y0, 0.36, pCol);
    }
    at('box', l / 2, 0.02, y1 - 0.48, l + 0.62, 0.48, 0.88, tCol);
    return true;
  }

  // 8) PASAR RAKYAT: Industrial blue/green PD Pasar Jaya fascia + continuous stall awning
  if (civicKind === CIVIC_KIND.PASAR) {
    const pCol = hs(86) < 0.5 ? [0.12, 0.44, 0.72] : [0.14, 0.52, 0.30];
    frames();
    if (mh < 0.5 && y0 < 0.5) {
      at('box', l / 2, 0.52, Math.min(3.35, y1 - 0.5), l + 0.10, 0.14, 1.35, [0.52, 0.56, 0.60]);
      at('box', l / 2, 0.02, Math.min(3.48, y1 - 0.35), l + 0.24, 0.48, 0.32, pCol);
    }
    at('box', l / 2, -0.02, y1 - 0.55, l + 0.44, 0.55, 0.66, pCol);
    return true;
  }

  // 9) KELURAHAN & KEMENTERIAN: Formal symmetrical pilasters + Betawi gigi balang / ministerial cornice
  if (civicKind === CIVIC_KIND.KELURAHAN || civicKind === CIVIC_KIND.KEMENTERIAN) {
    const isMin = civicKind === CIVIC_KIND.KEMENTERIAN;
    const pCol = isMin ? [0.84, 0.82, 0.77] : CREAM;
    const trimCol = isMin ? [0.24, 0.28, 0.34] : [0.14, 0.48, 0.30];
    frames();
    for (let u = 0.7; u < l - 0.5; u += (isMin ? 4.4 : 3.6)) {
      at('box', u, -0.02, y0, isMin ? 0.46 : 0.34, y1 - y0, isMin ? 0.52 : 0.36, pCol);
    }
    for (const [u] of cells) for (const [yc] of rows) at('box', u, -0.04, yc + wh / 2 + 0.14, ww + 0.55, 0.12, 0.48, pCol);
    at('box', l / 2, -0.02, y1 - 0.52, l + 0.54, 0.52, 0.80, trimCol);
    if (!isMin) {
      // Betawi gigi balang gold accent teeth along Kelurahan eave
      for (let u = 0.8; u < l - 0.8; u += 1.1) at('box', u, 0.36, y1 - 0.62, 0.36, 0.24, 0.14, GOLD_ID);
    }
    return true;
  }

  // 10) SPBU: Multi-brand color fascia band matched to OSM name
  if (civicKind === CIVIC_KIND.SPBU) {
    at('box', l / 2, -0.02, y1 - 0.68, l + 0.42, 0.68, 0.52, RED_ID);
    at('box', l / 2, 0.04, y1 - 0.22, l + 0.46, 0.18, 0.56, [0.06, 0.38, 0.72]);
    return true;
  }

  return false;
}

/**
 * TIER B ENTRANCE & COMPOUND YARD COMPOSER:
 * Anchors authentic Indonesian civic canopies, recessed lobbies, Tiang Bendera Merah Putih,
 * Papan Nama Instansi, compound gates/fences, Pos Penjagaan, Damkar turnout aprons + fire trucks,
 * RSUD/Puskesmas IGD porticos + ambulances, Sekolah upacara courtyards, and Masjid serambi plazas.
 */
export function emitCivicEntranceAndCompound({ B, civicKind, effectiveName = '', frame, efFront, ledger, sink, bld, ctx, hs, BRAND_SIGNS = null }) {
  if (!civicKind || !frame || frame.mh > 0.5 || !efFront) return false;
  const { r } = B;
  const rawCivicName = String(effectiveName || r.n || r._parcelPlaceName || frame.placeName || '').trim();
  const civicProfile = resolveRealWorldCivic(rawCivicName, civicKind);
  const officialAtlasId = civicProfile ? civicProfile.atlasId : null;
  const l = frame.l;
  const H = r.h || 6;
  const mh = frame.mh || 0;
  const m = l * 0.5;
  const rClr = frame.frontClearM || 3.0;
  const fullRoadClr = Math.max(rClr, Number(frame.roadClearM || rClr));
  // Never demote an explicitly verified/named Damkar, Polsek, Puskesmas, Klinik, RSUD, or wide-courtyard School into an anonymous annex wing!
  const isNamedPrimaryService = !!(r._verifiedCivic || (rawCivicName && (
    civicKind === CIVIC_KIND.DAMKAR || civicKind === CIVIC_KIND.POLISI
    || civicKind === CIVIC_KIND.PUSKESMAS || civicKind === CIVIC_KIND.KLINIK_APOTEK || civicKind === CIVIC_KIND.RUMAH_SAKIT
  )) || (civicKind === CIVIC_KIND.SEKOLAH && rClr >= 3.8 && l >= 8.0));
  const isSecondaryWing = frame.compoundRole === COMPOUND_ROLE.SECONDARY_WING && !isNamedPrimaryService;
  const apronD = Math.min(11.5, Math.max(0, rClr - 0.38));

  // Register compound apron exclusion so street furniture never invades civic forecourts!
  if (ctx && apronD >= 1.4) {
    const [fcx, fcz] = frame.P(m, apronD * 0.5);
    registerParcelExclusion(ctx, fcx, fcz, l * 0.5 + 0.35, apronD * 0.5 + 0.35, frame.ang, `civic_${civicKind}`);
    if (ctx.worldSimRegistry?.emitWalkSurface && r?.id) {
      ctx.worldSimRegistry.emitWalkSurface({
        id: `civic_apron_${r.id}`, owner: r.id, surface: 'plaza',
        x0: fcx - l * 0.45, z0: fcz - apronD * 0.45, x1: fcx + l * 0.45, z1: fcz + apronD * 0.45, y: mh + 0.24,
      });
    }
  }
  if (!isSecondaryWing && r?.id) {
    const [cx, cz] = frame.P(m, 0.05);
    const [ox, oz] = frame.P(m, Math.min(2.4, Math.max(0.85, rClr * 0.5)));
    if (ctx?.worldSimRegistry?.emitPortal) {
      ctx.worldSimRegistry.emitPortal({
        id: `civic_${r.id}`, owner: r.id, kind: 'civic',
        x: cx, y: mh + 0.24, z: cz, outX: ox, outZ: oz, widthM: 3.6,
      });
    }
    const svcDomain = civicKindToServiceDomain(civicKind);
    if (ctx && svcDomain) {
      registerServiceStationAnchor(ctx, {
        id: r.id, kind: svcDomain, civicKind,
        name: rawCivicName || formatCivicChannelLabel(civicKind, rawCivicName),
        x: cx, z: cz, outX: ox, outZ: oz,
        source: r._verifiedCivic?.source || 'osm_parcel',
        provenance: r._verifiedCivic?.provenance || (rawCivicName ? 'verified' : 'named'),
      });
    }
  }

  // Secondary annex wings inside multi-building compounds get clean cool paving & modest canopy only (no duplicate main gates/flagpoles!)
  if (isSecondaryWing) {
    if (apronD >= 1.5 && l >= 4.0) {
      emitApronQuad(frame, bld, 0.08, l - 0.08, 0.04, Math.min(6.0, apronD), 0.023, [0.90, 0.92, 0.94], 0, 0, 3.8);
    }
    return true;
  }

  // Determine per-typology apron surface, canopy theme, and operational compound elements
  const spbuName = rawCivicName.toLowerCase();
  const spbuColors = /shell/.test(spbuName)
    ? { c1: [0.94, 0.78, 0.08], c2: [0.84, 0.14, 0.12] }
    : /\bbp\b|akr/.test(spbuName)
      ? { c1: [0.08, 0.58, 0.24], c2: [0.94, 0.82, 0.10] }
      : /vivo/.test(spbuName)
        ? { c1: [0.08, 0.42, 0.78], c2: [0.16, 0.72, 0.88] }
        : { c1: [0.84, 0.14, 0.14], c2: [0.06, 0.38, 0.74] }; // Pertamina default

  // 1) Grounded Multi-Material Compound Paving (Charcoal Asphalt Driveways / Basalt Granite Plazas / Cool Conblock + Framed Green Tropical Lawn Beds!)
  if (apronD >= 1.2 && l >= 3.5) {
    const surfTile = (civicKind === CIVIC_KIND.SPBU || civicKind === CIVIC_KIND.PASAR || civicKind === CIVIC_KIND.POLISI || (civicKind === CIVIC_KIND.SEKOLAH && apronD >= 5.0)) ? 2
      : (civicKind === CIVIC_KIND.DAMKAR) ? 1
      : (civicKind === CIVIC_KIND.KEMENTERIAN || civicKind === CIVIC_KIND.RUMAH_SAKIT || civicKind === CIVIC_KIND.MASJID) ? 3
      : 0;
    const isGranite = surfTile === 3;
    const baseTint = surfTile === 2 ? [0.95, 0.96, 0.98] : [0.91, 0.93, 0.95];
    emitApronQuad(frame, bld, 0.08, l - 0.08, 0.04, apronD, 0.024, baseTint, surfTile, isGranite ? 0.3 : 0, surfTile === 2 ? 4.8 : 4.0, 0, isGranite ? 0.72 : null);
    frame._hadParcelPad = true;
    // Framed flanking tropical front lawn beds on civic compounds (skip Damkar turnout & SPBU pump forecourt!)
    if (civicKind !== CIVIC_KIND.DAMKAR && civicKind !== CIVIC_KIND.SPBU && civicKind !== CIVIC_KIND.PASAR && apronD >= 3.2 && l >= 8.5) {
      const lw = Math.min(2.8, Math.max(1.1, l * 0.18));
      emitApronQuad(frame, bld, 0.12, 0.12 + lw, 0.14, apronD - 0.72, 0.029, [0.95, 1.00, 0.94], 4, 0, 2.4);
      emitApronQuad(frame, bld, l - 0.12 - lw, l - 0.12, 0.14, apronD - 0.72, 0.029, [0.95, 1.00, 0.94], 4, 0, 2.4);
    }
    const cutHalf = civicKind === CIVIC_KIND.DAMKAR ? Math.min(l * 0.45, 7.5) : Math.min(l * 0.34, 4.0);
    const curbStyle = (civicKind === CIVIC_KIND.DAMKAR || civicKind === CIVIC_KIND.POLISI || civicKind === CIVIC_KIND.PASAR) ? 'yw' : 'bw';
    if (apronD >= 1.6) emitRoadsideDrainAndCurb(frame, bld, 0.08, l - 0.08, apronD, m - cutHalf, m + cutHalf, curbStyle);
  } else if (l >= 3.0) {
    const tightD = Math.max(0.45, Math.min(1.10, rClr > 0.3 ? rClr - 0.18 : 0.75));
    emitApronQuad(frame, bld, 0.06, l - 0.06, 0.02, tightD, 0.022, [0.89, 0.91, 0.93], 1, 0, 3.2);
    frame._hadParcelPad = true;
  }

  const civicLabel = formatCivicChannelLabel(civicKind, rawCivicName);
  const emblemKind = resolveCivicEmblemKind(civicKind, rawCivicName);

  // 2) DAMKAR: Zero-gap concrete turnout apron bridging straight onto asphalt + yellow hazard stripes + 3D DAMKAR Header + Fire Truck!
  if (civicKind === CIVIC_KIND.DAMKAR) {
    const turnoutD = Math.min(8.5, Math.max(apronD, fullRoadClr - 0.45));
    ledger.reserveForce(0.5, l - 0.5, 0.0, Math.max(turnoutD, 1.5), 'damkar_turnout');
    // Bridge the full fire-bay frontage directly across publicStripM to the asphalt carriageway (ZERO grass moat!)
    const brD = emitStreetParcelBridge(frame, bld, {
      apronD: Math.max(0.4, apronD),
      driveU0: 0.25,
      driveU1: l - 0.25,
      vergeTile: 1,
      driveTile: 1,
      driveTint: [0.84, 0.85, 0.86],
    });
    registerStreetParcelLink(ctx, frame, { kind: 'damkar', doorU: m, hasDriveway: true, walkHalfW: l * 0.45 });
    // High-visibility yellow-black turnout apron border strip right at the bay turnout threshold
    if (turnoutD >= 1.4 && l >= 4.2) {
      const stripO = Math.min(turnoutD - 0.20, Math.max(1.1, (brD.bridgeEndM || turnoutD) - 0.35));
      emitLocalQuad(frame, bld, 0.35, l - 0.35, Math.max(0.35, stripO - 0.32), stripO, 0.029, [0.94, 0.78, 0.12], 0, 1, 1);
    }
    // Red overhead header fascia + 3D DAMKAR lettering + red roof siren beacons
    const hdrY = Math.min(Math.max(3.6, H - 0.55), 4.55);
    const hdrAnc = anchorAt(efFront, efFront.uOf(m), hdrY, 0.16);
    emitParts(sink, 'metal', [
      frameBox(efFront, efFront.uOf(m), hdrY - 0.36, 0.12, Math.min(l - 0.4, 11.5), 0.72, 0.24),
    ], hdrAnc, { rgb: RED_ID, matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.40 });
    emitParts(sink, 'metal', [
      frameBox(efFront, efFront.uOf(m) - Math.min(l * 0.32, 3.2), hdrY + 0.40, 0.18, 0.28, 0.28, 0.24),
      frameBox(efFront, efFront.uOf(m) + Math.min(l * 0.32, 3.2), hdrY + 0.40, 0.18, 0.28, 0.28, 0.24),
    ], hdrAnc, { rgb: [0.98, 0.18, 0.12], matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.42 });
    emit3DMarkAndLetters(sink, efFront, {
      uCenter: efFront.uOf(m), yCenter: hdrY, oFace: 0.26,
      maxSpanW: Math.min(l - 1.0, 9.5), charH: 0.42,
      emblemKind: 'damkar_shield', emblemCol: GOLD_ID, text: civicLabel, textCol: [0.98, 0.98, 0.96], minZ: 0.40,
    });
    // Unified Sculpted Damkar Gulkarmat 112 Fire Engine (`VGEO.truckFire` via `parkVehicle` — ZERO duplicate primitive boxes!)
    // Deep forecourt (>= 8.2m): park nose-out toward street; tight bay turnout (3.0..8.2m): park parallel cleanly inside apron.
    if (turnoutD >= 3.0 && l >= 8.2) {
      const noseOut = turnoutD >= 8.2;
      const tu = noseOut ? Math.min(l - 2.0, m + (l >= 10.0 ? 1.8 : 0.0)) : m;
      const to = noseOut ? 4.35 : Math.max(1.55, Math.min(turnoutD - 1.35, 2.35));
      const [fx, fz] = frame.P(tu, to);
      const fireYaw = noseOut
        ? Math.atan2(-(frame.n[1] || 0), frame.n[0] || 1)
        : Math.atan2(-(frame.t[1] || 0), frame.t[0] || 1);
      parkVehicle(ctx, fx, fz, fireYaw, mh + 0.04, 'truckFire');
    }
    if (turnoutD >= 2.0 && l >= 5.2) {
      buildCivicMonumentSign(sink, efFront, efFront.uOf(Math.max(1.4, l - 1.6)), Math.min(Math.max(apronD, 1.8) - 0.55, 2.0), RED_ID, WHITE, 0.46, civicLabel, 'damkar_shield', GOLD_ID, officialAtlasId, BRAND_SIGNS);
      const [hx, hz] = frame.P(Math.min(1.1, l * 0.18), Math.min(Math.max(apronD, 1.5) - 0.45, 1.5));
      bld.addPrim('streetHydrantBox', hx, mh, hz, frame.ang, 1, 1, 1, [0.88, 0.14, 0.14]);
    }
    return true;
  }

  // 3) SPBU: Multi-brand canopy + TRUE 3D Shaped Brand Emblem + 3D Brand Channel Letters + pump islands + price totem
  if (civicKind === CIVIC_KIND.SPBU) {
    if (apronD >= 3.2 && l >= 7.0) {
      const cW = Math.min(14.5, l * 0.78);
      const cD = Math.min(6.4, apronD - 1.1);
      ledger.reserveForce(m - cW * 0.5, m + cW * 0.5, 0, cD + 0.5, 'canopy');
      buildAnchoredCanopy(sink, efFront, {
        uCenter: efFront.uOf(m), width: cW, ySoffit: 4.45, fasciaH: 0.78, depth: cD,
        support: 'columns', fasciaCol: spbuColors.c1, soffitCol: WHITE, steelCol: spbuColors.c2,
        plinthCol: [0.36, 0.37, 0.40], minZ: 0.42,
      });
      const spbuBrandText = /shell/.test(spbuName) ? 'SHELL' : /\bbp\b|akr/.test(spbuName) ? 'BP' : /vivo/.test(spbuName) ? 'VIVO' : 'PERTAMINA';
      emit3DMarkAndLetters(sink, efFront, {
        uCenter: efFront.uOf(m), yCenter: 4.45 + 0.39, oFace: cD,
        maxSpanW: Math.max(2.4, cW - 1.0), charH: 0.44,
        emblemKind, emblemCol: [0.98, 0.98, 0.96], text: spbuBrandText, textCol: [0.98, 0.98, 0.96], minZ: 0.38,
      });
      // Fuel dispenser islands underneath canopy
      const nIsl = Math.min(3, Math.max(1, Math.floor(cW / 4.2)));
      const islO = Math.min(cD * 0.56, apronD - 1.5);
      const islParts = [], dispParts = [];
      for (let i = 0; i < nIsl; i++) {
        const iu = m + (i - (nIsl - 1) * 0.5) * 3.8;
        const iuF = efFront.uOf(iu);
        islParts.push(frameBox(efFront, iuF, PLINTH_EMBED_Y, islO, 0.95, 0.32, 2.40));
        dispParts.push(frameBox(efFront, iuF, 0.17, islO, 0.62, 1.55, 0.96));
      }
      const anc = anchorAt(efFront, 0, 0, islO);
      emitParts(sink, 'conc', islParts, anc, { rgb: [0.76, 0.76, 0.74], matRole: MAT_ROLE.CONCRETE, minZ: 0.50 });
      emitParts(sink, 'metal', dispParts, anc, { rgb: spbuColors.c1, matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.50 });
      // Roadside price totem + official SPBU brand logo plaque!
      if (l >= 9.0) {
        const totU = efFront.uOf(1.4);
        const totO = Math.min(apronD - 0.85, 4.6);
        const totAnc = anchorAt(efFront, totU, 0, totO);
        emitParts(sink, 'metal', [frameBox(efFront, totU, PLINTH_EMBED_Y, totO, 1.25, 5.20, 0.36)], totAnc, { rgb: spbuColors.c1, matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.45 });
        emitParts(sink, 'metal', [frameBox(efFront, totU, 4.10, totO, 1.32, 0.95, 0.42)], totAnc, { rgb: spbuColors.c2, matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.45 });
        if (Number.isFinite(officialAtlasId) && BRAND_SIGNS && BRAND_SIGNS.length < 24000) {
          const { sw, sh } = fitBrandSign(1.20, 0.60, BRAND_ATLAS_ASPECT);
          const [sx, sz] = efFront.P(totU, totO + 0.22);
          BRAND_SIGNS.push([sx, (efFront.yBase || 0) + 4.58, sz, Math.atan2(efFront.n[0], efFront.n[1]), sw, sh, officialAtlasId]);
        }
      }
    }
    return true;
  }

  // 4) Typology-Specific Entrance Portico Canopy + Recessed Lobby Bay
  const canCfg = civicKind === CIVIC_KIND.POLISI
    ? { fascia: NAVY_POLRI, soffit: CREAM, steel: GOLD_ID, yS: 3.65, fH: 0.58, maxW: 11.5, maxD: 3.6, sup: 'columns', cross: false }
    : civicKind === CIVIC_KIND.RUMAH_SAKIT
      ? { fascia: RED_ID, soffit: WHITE, steel: WHITE, yS: 4.15, fH: 0.66, maxW: 15.0, maxD: 5.2, sup: 'columns', cross: true, crossCol: WHITE }
      : civicKind === CIVIC_KIND.PUSKESMAS
        ? { fascia: EMERALD_DKI, soffit: WHITE, steel: WHITE, yS: 3.55, fH: 0.56, maxW: 10.5, maxD: 3.4, sup: 'columns', cross: true, crossCol: RED_ID }
        : civicKind === CIVIC_KIND.KLINIK_APOTEK
          ? { fascia: TEAL_MED, soffit: WHITE, steel: DARK, yS: 3.40, fH: 0.50, maxW: 8.5, maxD: 2.6, sup: 'tension_rods', cross: true, crossCol: RED_ID }
          : civicKind === CIVIC_KIND.KELURAHAN
            ? { fascia: EMERALD_DKI, soffit: CREAM, steel: CREAM, yS: 3.60, fH: 0.54, maxW: 11.0, maxD: 3.6, sup: 'columns', cross: false }
            : civicKind === CIVIC_KIND.KEMENTERIAN
              ? { fascia: [0.22, 0.26, 0.32], soffit: CREAM, steel: WHITE, yS: 4.40, fH: 0.62, maxW: 16.5, maxD: 5.0, sup: 'columns', cross: false }
              : civicKind === CIVIC_KIND.MASJID
                ? { fascia: EMERALD_DKI, soffit: CREAM, steel: WHITE, yS: 3.60, fH: 0.50, maxW: 11.0, maxD: 3.2, sup: 'columns', cross: false }
                : civicKind === CIVIC_KIND.GEREJA
                  ? { fascia: CREAM, soffit: [0.46, 0.34, 0.22], steel: CREAM, yS: 3.85, fH: 0.52, maxW: 9.5, maxD: 3.0, sup: 'columns', cross: false }
                  : civicKind === CIVIC_KIND.VIHARA_PURA
                    ? { fascia: [0.74, 0.14, 0.13], soffit: GOLD_ID, steel: [0.74, 0.14, 0.13], yS: 3.60, fH: 0.54, maxW: 10.0, maxD: 3.2, sup: 'columns', cross: false }
                    : civicKind === CIVIC_KIND.PASAR
                      ? { fascia: [0.12, 0.44, 0.72], soffit: STEEL, steel: DARK, yS: 3.65, fH: 0.56, maxW: 14.0, maxD: 3.0, sup: 'tension_rods', cross: false }
                      : { fascia: TERRACOTTA, soffit: CREAM, steel: CREAM, yS: 3.55, fH: 0.48, maxW: 11.0, maxD: 3.2, sup: 'columns', cross: false }; // SEKOLAH / KAMPUS

  if (l >= 4.0 && apronD >= 1.15 && !ledger.hasKind('canopy')) {
    const pW = Math.min(canCfg.maxW, l * 0.66);
    const cD = Math.min(canCfg.maxD, Math.max(1.05, apronD - 0.55));
    const ySoffit = Math.min(canCfg.yS, Math.max(2.90, H - canCfg.fH - 0.35));
    ledger.reserveForce(m - pW * 0.52, m + pW * 0.52, 0, cD + 0.45, 'canopy');
    ledger.reserveForce(m - Math.max(2.4, pW * 0.32), m + Math.max(2.4, pW * 0.32), 0, Math.max(cD + 0.8, apronD - 0.35), 'entry_corridor');
    buildAnchoredCanopy(sink, efFront, {
      uCenter: efFront.uOf(m), width: pW, ySoffit, fasciaH: canCfg.fH, depth: cD,
      support: canCfg.sup, fasciaCol: canCfg.fascia, soffitCol: canCfg.soffit,
      steelCol: canCfg.steel, plinthCol: [0.36, 0.37, 0.40], minZ: 0.44,
    });
    // High-contrast 3D Medical Cross plaque on Puskesmas / Klinik / RS canopies & Blue-Red Beacon on Polri canopies!
    if (canCfg.cross) {
      const crU = efFront.uOf(m - pW * 0.38);
      const crY = ySoffit + canCfg.fH * 0.52;
      const crAnc = anchorAt(efFront, crU, crY, cD + 0.04);
      emitParts(sink, 'conc', [frameBox(efFront, crU, crY - 0.46, cD + 0.02, 0.96, 0.92, 0.12)], crAnc, { rgb: WHITE, matRole: MAT_ROLE.CONCRETE, minZ: 0.42 });
      buildMedicalCrossEmblem(sink, efFront, crU, crY, cD + 0.08, 0.72, canCfg.crossCol || RED_ID, 0.42);
    } else if (civicKind === CIVIC_KIND.POLISI) {
      const bY = ySoffit + canCfg.fH + 0.04;
      const bAnc = anchorAt(efFront, efFront.uOf(m), bY, cD);
      emitParts(sink, 'metal', [frameBox(efFront, efFront.uOf(m) - 0.38, bY, cD - 0.08, 0.68, 0.20, 0.22)], bAnc, { rgb: [0.10, 0.42, 0.96], matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.42 });
      emitParts(sink, 'metal', [frameBox(efFront, efFront.uOf(m) + 0.38, bY, cD - 0.08, 0.68, 0.20, 0.22)], bAnc, { rgb: [0.92, 0.14, 0.14], matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.42 });
    }
    // TRUE 3D Shaped Architectural Emblem + 3D Extruded Channel Letters mounted flush on entrance canopy fascia!
    const embColor = (civicKind === CIVIC_KIND.POLISI || civicKind === CIVIC_KIND.KELURAHAN || civicKind === CIVIC_KIND.KEMENTERIAN || civicKind === CIVIC_KIND.MASJID || civicKind === CIVIC_KIND.GEREJA || civicKind === CIVIC_KIND.VIHARA_PURA)
      ? GOLD_ID
      : (civicKind === CIVIC_KIND.RUMAH_SAKIT ? [0.98, 0.98, 0.96] : RED_ID);
    const letterColor = (civicKind === CIVIC_KIND.GEREJA) ? [0.22, 0.20, 0.18] : (civicKind === CIVIC_KIND.POLISI ? GOLD_ID : [0.98, 0.98, 0.96]);
    emit3DMarkAndLetters(sink, efFront, {
      uCenter: efFront.uOf(m), yCenter: ySoffit + canCfg.fH * 0.52, oFace: cD,
      maxSpanW: Math.max(2.2, pW - 0.85), charH: Math.min(0.36, canCfg.fH * 0.64),
      emblemKind, emblemCol: embColor, text: civicLabel, textCol: letterColor, minZ: 0.42,
    });
    // Mount official institutional crest plaque cleanly on canopy side return (always visible on oblique angles!)
    if (Number.isFinite(officialAtlasId) && cD >= 1.55 && BRAND_SIGNS && BRAND_SIGNS.length < 24000) {
      const { sw, sh } = fitBrandSign(Math.min(cD * 0.72, 1.32), Math.max(0.42, canCfg.fH * 0.88), BRAND_ATLAS_ASPECT);
      const sideAng = Math.atan2(efFront.n[0], efFront.n[1]) + Math.PI * 0.5;
      const [rsx, rsz] = efFront.P(efFront.uOf(m) + pW * 0.5 + 0.025, cD * 0.52);
      BRAND_SIGNS.push([rsx, (efFront.yBase || 0) + ySoffit + canCfg.fH * 0.5, rsz, sideAng, sw, sh, officialAtlasId]);
      if (BRAND_SIGNS.length < 24000) {
        const [lsx, lsz] = efFront.P(efFront.uOf(m) - pW * 0.5 - 0.025, cD * 0.52);
        BRAND_SIGNS.push([lsx, (efFront.yBase || 0) + ySoffit + canCfg.fH * 0.5, lsz, sideAng + Math.PI, sw, sh, officialAtlasId]);
      }
    }
    // Recessed aluminum lobby glazing under entrance canopy
    if (pW >= 4.2 && ySoffit >= 3.1 && civicKind !== CIVIC_KIND.PASAR) {
      buildRecessedStorefrontBay(sink, efFront, {
        uCenter: efFront.uOf(m), width: Math.min(pW - 0.8, 7.2), yBot: 0.14, height: Math.min(2.80, ySoffit - 0.26),
        bayPitch: 1.45, pierW: 0.32, pierDepth: 0.48, frameCol: DARK, pierCol: CREAM, minZ: 0.52,
      });
    }
  } else if (l >= 3.2 && (civicKind === CIVIC_KIND.POLISI || civicKind === CIVIC_KIND.PUSKESMAS || civicKind === CIVIC_KIND.KLINIK_APOTEK || civicKind === CIVIC_KIND.RUMAH_SAKIT)) {
    // Tight-setback wall-mounted civic header board + 3D Medical Cross / Polri emblem (never anonymous on narrow streets!)
    const fW = Math.min(l - 0.5, 6.8);
    const fY = Math.min(Math.max(3.1, H - 0.55), 3.85);
    const anc = anchorAt(efFront, efFront.uOf(m), fY, 0.12);
    emitParts(sink, 'metal', [frameBox(efFront, efFront.uOf(m), fY - 0.32, 0.08, fW, 0.64, 0.18)], anc, { rgb: canCfg.fascia, matRole: MAT_ROLE.PAINTED_STEEL, minZ: 0.42 });
    emit3DMarkAndLetters(sink, efFront, {
      uCenter: efFront.uOf(m), yCenter: fY, oFace: 0.20,
      maxSpanW: Math.max(1.8, fW - 0.6), charH: 0.30,
      emblemKind, emblemCol: civicKind === CIVIC_KIND.POLISI ? GOLD_ID : RED_ID,
      text: civicLabel, textCol: civicKind === CIVIC_KIND.POLISI ? GOLD_ID : [0.98, 0.98, 0.96], minZ: 0.42,
    });
    if (canCfg.cross) {
      buildMedicalCrossEmblem(sink, efFront, efFront.uOf(m - fW * 0.42), fY, 0.20, 0.68, canCfg.crossCol || RED_ID, 0.42);
    }
  }

  // 5) Compound Infrastructure: Tiang Bendera Merah Putih, Pos Penjagaan, Monument Sign, Perimeter Fence, & Context Vehicles!
  const needsFlagpole = civicKind === CIVIC_KIND.POLISI || civicKind === CIVIC_KIND.KELURAHAN
    || civicKind === CIVIC_KIND.KEMENTERIAN || civicKind === CIVIC_KIND.SEKOLAH || civicKind === CIVIC_KIND.KAMPUS;

  if (needsFlagpole && apronD >= 2.6 && l >= 6.5) {
    const fO = Math.min(apronD - 1.05, Math.max(1.8, apronD * 0.56));
    const fU = ledger.findFreeSlotU(1.6, fO - 0.85, fO + 0.85, 1.2, l - 1.2, 0.25, 0.20);
    if (fU !== null && ledger.tryReserve(fU - 0.85, fU + 0.85, fO - 0.85, fO + 0.85, 'flagpole', 0.10)) {
      buildFlagpoleMerahPutih(sink, efFront, efFront.uOf(fU), fO, 0.44);
    }
  }

  // School Upacara / Futsal / Basketball Court Markings + Twin Hoops when forecourt exists
  if (civicKind === CIVIC_KIND.SEKOLAH && apronD >= 4.2 && l >= 6.8) {
    const cW = Math.min(12.0, l - 1.4), cD = Math.min(4.8, Math.max(2.6, apronD - 1.8));
    const o1 = Math.max(3.4, apronD - 0.75);
    const o0 = Math.max(0.85, o1 - cD);
    emitLocalQuad(frame, bld, m - cW * 0.5, m + cW * 0.5, o0, o1, 0.027, [0.16, 0.46, 0.34], 0, 1, 1);
    emitLocalQuad(frame, bld, m - cW * 0.5, m + cW * 0.5, o0, o0 + 0.08, 0.031, WHITE, 0, 1, 1);
    emitLocalQuad(frame, bld, m - cW * 0.5, m + cW * 0.5, o1 - 0.08, o1, 0.031, WHITE, 0, 1, 1);
    emitLocalQuad(frame, bld, m - cW * 0.5, m - cW * 0.5 + 0.08, o0, o1, 0.031, WHITE, 0, 1, 1);
    emitLocalQuad(frame, bld, m + cW * 0.5 - 0.08, m + cW * 0.5, o0, o1, 0.031, WHITE, 0, 1, 1);
    emitLocalQuad(frame, bld, m - 0.04, m + 0.04, o0, o1, 0.031, WHITE, 0, 1, 1);
    const oMid = Math.min(o1 - 0.55, Math.max((o0 + o1) * 0.5, 3.65));
    for (const sd of [-1, 1]) {
      const hu = m + sd * (cW * 0.5 - 0.25);
      if (ledger.tryReserve(hu - 0.55, hu + 0.55, oMid - 0.55, oMid + 0.55, 'basket_hoop', 0.06)) {
        const [hx, hz] = frame.P(hu, oMid);
        bld.addPrim('basketHoop', hx, mh, hz, frame.ang + (sd < 0 ? Math.PI * 0.5 : -Math.PI * 0.5), 1, 1, 1, [1, 1, 1]);
      }
    }
  }

  // Papan Nama Instansi monument sign with official institutional crest near street curb
  const needsMonument = needsFlagpole || civicKind === CIVIC_KIND.PUSKESMAS || civicKind === CIVIC_KIND.RUMAH_SAKIT || civicKind === CIVIC_KIND.KLINIK_APOTEK;
  if (needsMonument && apronD >= 2.2 && l >= 6.5) {
    const sO = Math.min(apronD - 0.72, 3.6);
    const sU = ledger.findFreeSlotU(2.8, sO - 0.55, sO + 0.55, 1.4, l - 1.4, 0.80, 0.22);
    if (sU !== null && ledger.tryReserve(sU - 1.45, sU + 1.45, sO - 0.50, sO + 0.50, 'monument_sign', 0.10)) {
      buildCivicMonumentSign(sink, efFront, efFront.uOf(sU), sO, canCfg.fascia, WHITE, 0.46, civicLabel, emblemKind, GOLD_ID, officialAtlasId, BRAND_SIGNS);
    }
  }

  // Indonesian School / Campus Gapura Entrance Arch framing main entry driveway
  if ((civicKind === CIVIC_KIND.SEKOLAH || civicKind === CIVIC_KIND.KAMPUS) && apronD >= 4.0 && l >= 11.5) {
    const gO = apronD - 0.72;
    const gW = Math.min(l * 0.42, 6.4);
    buildSchoolGapuraGate(sink, efFront, efFront.uOf(m), gO, gW, canCfg.fascia, civicLabel, officialAtlasId, BRAND_SIGNS, 0.46);
  }

  // Guardhouse Post (Pos Penjagaan) on Polisi, Kementerian, Rumah Sakit, & large Sekolah/Kampus
  const needsGuard = (civicKind === CIVIC_KIND.POLISI || civicKind === CIVIC_KIND.KEMENTERIAN
    || civicKind === CIVIC_KIND.RUMAH_SAKIT || civicKind === CIVIC_KIND.KAMPUS) && apronD >= 4.4 && l >= 12.0;
  if (needsGuard && !ledger.hasKind('guardhouse')) {
    const gO = Math.min(apronD - 1.55, Math.max(2.3, apronD * 0.68));
    const gU = ledger.findFreeSlotU(2.6, gO - 1.25, gO + 1.25, 1.6, l - 1.6, 0.15, 0.20);
    if (gU !== null && ledger.tryReserve(gU - 1.30, gU + 1.30, gO - 1.25, gO + 1.25, 'guardhouse', 0.12)) {
      buildGuardhousePost(sink, efFront, { u: efFront.uOf(gU), o: gO, trimCol: canCfg.fascia });
    }
  }

  // Context-Accurate Civic Vehicles (Unified Sculpted Fleet via `parkVehicle` — ZERO primitive box fallbacks!)
  if ((civicKind === CIVIC_KIND.RUMAH_SAKIT || civicKind === CIVIC_KIND.PUSKESMAS) && apronD >= 3.0 && l >= 7.2) {
    const aO = Math.max(1.75, Math.min(apronD - 1.45, 3.0));
    const aU = ledger.findFreeSlotU(2.2, aO - 2.0, aO + 2.0, 1.2, l - 1.2, 0.78, 0.20);
    if (aU !== null && ledger.tryReserve(aU - 1.10, aU + 1.10, aO - 2.25, aO + 2.25, 'ambulance', 0.10)) {
      parkVehicle(ctx, ...frame.P(aU, aO), frame.ang - Math.PI / 2, mh + 0.04, 'ambulance');
    }
  } else if (civicKind === CIVIC_KIND.POLISI && apronD >= 2.6 && l >= 6.5) {
    const pO = Math.max(1.65, Math.min(apronD - 1.35, 2.8));
    const pU = ledger.findFreeSlotU(2.2, pO - 1.9, pO + 1.9, 1.2, l - 1.2, 0.76, 0.20);
    if (pU !== null && ledger.tryReserve(pU - 1.05, pU + 1.05, pO - 2.0, pO + 2.0, 'patwal', 0.10)) {
      const [px, pz] = frame.P(pU, pO);
      parkVehicle(ctx, px, pz, frame.ang - Math.PI / 2, mh + 0.04, 'patwal');
    }
  } else if (civicKind === CIVIC_KIND.KLINIK_APOTEK && apronD >= 2.0 && l >= 5.5) {
    const mO = Math.max(1.05, Math.min(apronD - 0.75, 1.8));
    const mU = ledger.findFreeSlotU(2.0, mO - 0.85, mO + 0.85, 1.0, l - 1.0, 0.78, 0.18);
    if (mU !== null && ledger.tryReserve(mU - 0.95, mU + 0.95, mO - 0.80, mO + 0.80, 'clinic_moto', 0.08)) {
      const [mx, mz] = frame.P(mU, mO);
      parkVehicle(ctx, mx, mz, frame.ang - Math.PI / 2, mh + 0.04, 'moto', [0.22, 0.24, 0.28]);
    }
  } else if ((civicKind === CIVIC_KIND.KAMPUS || civicKind === CIVIC_KIND.PASAR || civicKind === CIVIC_KIND.KELURAHAN) && apronD >= 4.4 && l >= 13.5 && !ledger.hasKind('moto_shelter')) {
    const shW = Math.min(4.6, l * 0.26);
    const shO = Math.min(apronD - 1.5, 2.5);
    const slotU = ledger.findFreeSlotU(shW, shO - 1.15, shO + 1.15, 1.2, l - 1.2, 0.82, 0.22);
    if (slotU !== null && ledger.tryReserve(slotU - shW * 0.5, slotU + shW * 0.5, shO - 1.15, shO + 1.15, 'moto_shelter', 0.12)) {
      buildMotoShelterBay(sink, efFront, { uCenter: efFront.uOf(slotU), o: shO, width: shW, depth: 2.1 });
      const [mx, mz] = frame.P(slotU, shO + 0.08);
      const mYaw = frame.ang + 0.15, mc = Math.cos(mYaw), ms = Math.sin(mYaw), mRy = mYaw - Math.PI / 2;
      parkVehicle(ctx, mx - 0.46 * mc + 0.04 * ms, mz + 0.46 * ms + 0.04 * mc, mRy + 0.22, mh + 0.04, 'moto', [0.22, 0.24, 0.28]);
      parkVehicle(ctx, mx + 0.44 * mc - 0.04 * ms, mz - 0.44 * ms - 0.04 * mc, mRy - 0.16, mh + 0.04, 'moto', [0.76, 0.22, 0.20]);
    }
  }

  // Tactical Barriers (Polisi / Kementerian), Boom Gates (RS / Polisi / Gov), Hydrants & 3-Layer Tropical Planters!
  if ((civicKind === CIVIC_KIND.POLISI || civicKind === CIVIC_KIND.KEMENTERIAN) && apronD >= 3.8 && l >= 10.0) {
    const bO = apronD - 1.15;
    for (const sd of [-1, 1]) {
      const bu = m + sd * Math.min(3.6, l * 0.26);
      if (bu > 1.2 && bu < l - 1.2 && ledger.tryReserve(bu - 0.85, bu + 0.85, bO - 0.45, bO + 0.45, 'tactical_barrier', 0.08)) {
        const [bx, bz] = frame.P(bu, bO);
        bld.addPrim('tacticalBarrier', bx, mh, bz, frame.ang, 1, 1, 1, civicKind === CIVIC_KIND.POLISI ? [0.84, 0.14, 0.14] : [0.94, 0.58, 0.10]);
      }
    }
  }
  if (civicKind === CIVIC_KIND.RUMAH_SAKIT && apronD >= 3.4 && l >= 10.0) {
    const hU = Math.min(l - 1.2, m + Math.min(5.2, l * 0.34));
    const hO = Math.min(apronD - 0.85, 2.2);
    if (ledger.tryReserve(hU - 0.5, hU + 0.5, hO - 0.5, hO + 0.5, 'hydrant', 0.08)) {
      const [hx, hz] = frame.P(hU, hO);
      bld.addPrim('streetHydrantBox', hx, mh, hz, frame.ang, 1, 1, 1, [0.84, 0.14, 0.14]);
    }
  }
  // Layered Flowering Tropical Planters & Trimmed Hedges flanking civic lawns (zero tree-clearance conflict!)
  if (civicKind !== CIVIC_KIND.DAMKAR && civicKind !== CIVIC_KIND.SPBU && civicKind !== CIVIC_KIND.PASAR && apronD >= 2.8 && l >= 7.5) {
    const pO = Math.min(apronD - 1.15, Math.max(1.25, apronD * 0.42));
    for (const sd of [-1, 1]) {
      const pu = m + sd * Math.min(l * 0.36, Math.max(3.2, l * 0.32));
      if (pu > 1.1 && pu < l - 1.1 && ledger.tryReserve(pu - 0.90, pu + 0.90, pO - 0.45, pO + 0.45, 'civic_planter', 0.08)) {
        const [px, pz] = frame.P(pu, pO);
        const bloomCol = civicKind === CIVIC_KIND.RUMAH_SAKIT ? [0.94, 0.92, 0.88]
          : civicKind === CIVIC_KIND.SEKOLAH ? [0.96, 0.72, 0.16]
          : [0.90, 0.22, 0.46];
        bld.addPrim('flowerPlanter', px, mh, pz, frame.ang, 1.05, 1.0, 1.0, bloomCol);
      }
    }
  }

  // Compound Perimeter Fence Wall flanking the entry gate (keeps yards distinct from public street!)
  if (apronD >= 3.4 && l >= 10.0 && civicKind !== CIVIC_KIND.PASAR && civicKind !== CIVIC_KIND.KLINIK_APOTEK) {
    const fO = apronD - 0.65;
    const gateHalf = Math.min(l * 0.28, 3.6);
    for (const [s0, s1] of [[0.45, m - gateHalf], [m + gateHalf, l - 0.45]]) {
      if (s1 - s0 < 2.2) continue;
      if (ledger.tryReserve(s0, s1, fO - 0.30, fO + 0.30, 'perimeter_fence', 0.08)) {
        const [fu0, fu1] = uRangeToFrame(efFront, s0, s1);
        buildPerimeterWallAndDivider(sink, efFront, { u0: fu0, u1: fu1, o: fO, kind: 'compound_fence' });
      }
    }
  }

  // Zero-gap street-to-compound driveway & pedestrian bridge across publicStripM (eliminates green grass moat!)
  const gateHalf = Math.min(l * 0.34, 4.0);
  const brCiv = emitStreetParcelBridge(frame, bld, {
    apronD: Math.max(0.45, apronD),
    driveU0: m - gateHalf,
    driveU1: m + gateHalf,
    pedU: m,
    pedHalfW: Math.min(2.0, gateHalf * 0.6),
    vergeTile: 0,
  });
  registerStreetParcelLink(ctx, frame, { kind: `civic_${civicKind}`, doorU: m, hasDriveway: brCiv.hasDriveway });

  return true;
}
