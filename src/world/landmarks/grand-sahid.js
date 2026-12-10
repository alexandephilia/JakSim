import * as THREE from 'three';
import { put3DText, mk3DChannelMat, build3DChannelTextGeo } from './text-3d.js';
import {
  buildRecessedOrganicPool, buildResortPoolDeckFurniture, buildJogloGazebo, createArchPoolWaterMat,
  putRecessedFacadeRing, putMiteredBasePlinth, putMiteredParapetCrown,
} from './tectonic-grammar.js';
import { registerParcelExclusion } from '../arch/parcel-ledger.js';
import {
  SAHID_IDS, SAHID_RINGS, PODIUM_H, SLAB, EXT, YWING, BALLROOM, SOUTH_BLOCK, COURT, CANOPY, FRONTAGE, FORECOURT,
  SAHID_TREES, SAHID_NO_TREE_RECTS, inPoly, signedDist, yArmEnds, canopyColumns,
} from './grand-sahid-plan.js';

/** Bespoke ownership for Grand Sahid Jaya; evidence, positions and conflicts live in grand-sahid-plan.js. */
export const GRAND_SAHID_CURATION = {
  w506869238: { n: 'Grand Sahid Jaya', h: 70.7, st: 3, t: 'hotel', own: true, note: 'Grand Sahid Jaya (Jl. Jend. Sudirman Kav. 86): white hotel slab with a punched grid and arched top row on the north face, scalloped balcony cells on the south face, blank end wall to Sudirman, GRAND SAHID JAYA crown lettering, five-storey extension wing with helipad, Y-shaped maroon-roofed block, pool court with SJ monogram and joglo gazebos.' },
};

const area2 = rg => { let a = 0; for (let i = 0; i < rg.length; i++) { const p = rg[i], q = rg[(i + 1) % rg.length]; a += p[0] * q[1] - q[0] * p[1]; } return a; };
const ccw = rg => (area2(rg) < 0 ? rg.slice().reverse() : rg.slice());

export function prepareGrandSahid(ctx) {
  /* ---- Planting and exclusions ---- */
  const noTree = ctx.CUSTOM_NO_TREE_RECTS || (ctx.CUSTOM_NO_TREE_RECTS = []);
  for (const r of SAHID_NO_TREE_RECTS) noTree.push([...r]);
  for (const [x, z, sp, sc, yBase] of SAHID_TREES) ctx.state.EXTRA_TREES.push([x, z, sp, sc, 1.0, 3, yBase]);
  registerParcelExclusion(ctx, -840, 2994, 26, 32, 0, 'gs_pool_court');
  registerParcelExclusion(ctx, CANOPY.cx, CANOPY.cz, 12, 12, 0, 'gs_dropoff');
  registerParcelExclusion(ctx, FRONTAGE.sign.cx, FRONTAGE.sign.cz, 5, 5, 0, 'gs_sign');
  for (const id of [SAHID_IDS.slab, SAHID_IDS.ext, SAHID_IDS.ballroom]) ctx.LMSKIP?.add(id);
  if (!ctx.getB('w506869238')) return;
  const { frame, safeInset } = ctx.LK;
  const C = COURT, yD = C.deckY;
  const shrubs = window.__EXTRA_SHRUBS || (window.__EXTRA_SHRUBS = []);
  if (safeInset(ccw(C.poly), 0.35)) {
    for (const [ia, ib, inset] of [[1, 2, 1.0], [5, 6, 1.0]]) {
      const A = C.poly[ia], B = C.poly[ib], L = Math.hypot(B[0] - A[0], B[1] - A[1]) - 3;
      const ef = frame((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, Math.atan2(B[1] - A[1], B[0] - A[0]));
      const sd = inPoly(ef.P(0, 2), C.poly) ? 1 : -1, v = sd * (inset + 1.1);
      for (let k = 0; k < Math.floor(L / 1.0); k++) {
        const [sx2, sz2] = ef.P(-L / 2 + 0.5 + k * 1.0, v + (k % 2 ? 0.45 : -0.45)), alt = k % 5;
        const col = alt === 2 ? [0.6, 0.14, 0.22] : alt === 4 ? [0.72, 0.62, 0.2] : [0.13, 0.38 + 0.04 * (k % 3), 0.15];
        shrubs.push([sx2, yD + 0.5, sz2, k * 0.9, 0.9, alt === 2 ? 0.85 : 1.05, 0.85, ...col]);
      }
    }
  }
  {
    const a = C.poly[C.poly.length - 1], b = C.poly[0], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ef = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0])), stepW = C.steps.w;
    const side = inPoly(ef.P(0, 1), C.poly) ? 1 : -1;
    for (const s of [-1, 1]) {
      const segL = (L - stepW) / 2 - 0.6, uc = s * (stepW / 2 + 0.3 + segL / 2);
      for (let k = 0; k < Math.floor(segL / 0.9); k++) {
        const [sx2, sz2] = ef.P(uc - segL / 2 + 0.45 + k * 0.9, side * 1.0), red = k % 3 === 1;
        shrubs.push([sx2, yD + 0.55, sz2, k * 0.7, 0.85, red ? 0.7 : 0.9, 0.75, ...(red ? [0.55, 0.12, 0.18] : [0.16, 0.42, 0.17])]);
      }
    }
  }
  {
    const F = FRONTAGE.planter, L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]);
    const pf = frame((F.a[0] + F.b[0]) / 2, (F.a[1] + F.b[1]) / 2, Math.atan2(F.b[1] - F.a[1], F.b[0] - F.a[0]));
    for (let k = 0; k < Math.floor(L / 0.8); k++) {
      const [sx2, sz2] = pf.P(-L / 2 + 0.4 + k * 0.8, 0), alt = k % 4;
      const col = alt === 1 ? [0.56, 0.13, 0.2] : alt === 3 ? [0.62, 0.55, 0.18] : [0.15, 0.4, 0.16];
      shrubs.push([sx2, F.h + 0.05, sz2, k * 1.1, 0.8, alt === 1 ? 0.95 : 0.7, 0.75, ...col]);
    }
  }
}

export function initGrandSahid(ctx, prepared = false) {
  if (!prepared) prepareGrandSahid(ctx);
  const { LMK, LK, addDet, archSolidPBR, archGlassPBR, patch, rep, matLeafD, matLeafL, w1PO } = ctx;
  const { frame, box, cyl, ext, hip, safeInset, offR } = LK;

  const solid = (hex, key, rough = 0.6, metal = 0.04, scale = 0.38, wetK = 0.22) =>
    archSolidPBR(new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal }), key, { scale, wetK });
  const M = {
    white: solid(0xefece4, 'gsWhite', 0.55, 0.03, 0.34, 0.2),
    trim: solid(0xdcd8cf, 'gsTrim', 0.45, 0.12),
    sill: solid(0xf7f5ef, 'gsSill', 0.5, 0.04),
    roof: solid(0x8a8e92, 'gsRoof', 0.85, 0.02),
    plant: solid(0xb9b4a8, 'gsPlant', 0.7, 0.2),
    steel: solid(0x1c1d20, 'gsSteel', 0.4, 0.55),
    maroon: solid(0x864040, 'gsMaroon', 0.6, 0.04, 0.5, 0.3),
    terra: solid(0xb8674b, 'gsTerra', 0.7, 0.02, 0.5, 0.3),
    ridge: solid(0x5a2626, 'gsRidge', 0.55, 0.06),
    paverG: solid(0xa9aaa6, 'gsPaverG', 0.85, 0.02, 0.5, 0.3),
    asphalt: solid(0x55585b, 'gsForecourt', 0.88, 0.02, 0.5, 0.4),
    unit: solid(0xd2d3cf, 'gsUnit', 0.5, 0.3),
    slate: solid(0x4a4d52, 'gsSlate', 0.66, 0.06, 0.5, 0.3),
    shingle: solid(0x3a2e28, 'gsShingle', 0.8, 0.02, 0.6, 0.3),
    red: solid(0xa3262c, 'gsRedTrim', 0.45, 0.1),
    granite: solid(0x26262a, 'gsGranite', 0.24, 0.1, 0.4, 0.12),
    stone: solid(0xc9bfae, 'gsStone', 0.82, 0.02, 0.5, 0.3),
    travertine: solid(0xdfd3ba, 'gsTravertine', 0.7, 0.02, 0.44, 0.28),
    teak: solid(0x76492a, 'gsTeak', 0.66, 0.02),
    cushion: solid(0xf2efe6, 'gsCushion', 0.9, 0.0),
    poolTile: solid(0x1f5f86, 'gsPoolTile', 0.32, 0.04),
    poolMark: solid(0xf1f4f4, 'gsPoolMark', 0.4, 0.02),
    padDeck: solid(0x5f6b5c, 'gsPadDeck', 0.8, 0.04),
    padLine: solid(0xf3f3ee, 'gsPadLine', 0.6, 0.0),
    padYel: solid(0xe0b521, 'gsPadYel', 0.55, 0.02),
    net: archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x24282a, roughness: 0.6, metalness: 0.3, transparent: true, opacity: 0.45, depthWrite: false }), 'gsNet', { scale: 0.4 }),
    soil: solid(0x4a3626, 'gsSoil', 0.95, 0.0, 0.6, 0.4),
    darkGlass: archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1d252c, roughness: 0.05, metalness: 0.3, ...w1PO }), 'gsDarkGlass', { floorH: 4.1, bayW: 3.0, envBoost: 1.7, nightLit: 1.3, warmTint: true }),
    roomGlass: archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x343c40, roughness: 0.07, metalness: 0.16, ...w1PO }), 'gsRoomGlass', { floorH: SLAB.floorH, bayW: 1.7, envBoost: 1.4, nightLit: 1.7, warmTint: true }),
    glow: archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffd9a0, emissiveIntensity: 0.6, roughness: 0.4 }), 'gsGlow', { scale: 0.4 }),
  };
  const gold = mk3DChannelMat(patch, rep, 'gsGold', 0xd6ad55, 'vec3(1.25, 0.98, 0.5)', { metalness: 0.78, roughness: 0.26, dayGlow: 0.05, nightGlow: 1.3 });
  const poolWater = createArchPoolWaterMat(ctx);
  const UP = new THREE.Vector3(0, 1, 0);
  /* Facade basis for flat shapes drawn as (along-face, -outward) and extruded upward; det +1 so winding holds. */
  const plateBasis = (u, v) => new THREE.Matrix4().makeBasis(new THREE.Vector3(u[0], 0, u[1]), new THREE.Vector3(-v[0], 0, -v[1]), UP);
  /* Vertical shapes drawn as (along-face, up) and extruded outward along n. */
  const faceBasis = (nx, nz) => new THREE.Matrix4().makeBasis(new THREE.Vector3(nz, 0, -nx), UP, new THREE.Vector3(nx, 0, nz));


  const slabRing = ccw(SAHID_RINGS.slab), extRing = ccw(SAHID_RINGS.ext), ballRing = ccw(SAHID_RINGS.ballroom);
  const yRoof = ccw(YWING.roof), yWalls = safeInset(yRoof, YWING.eave) || yRoof;
  const S = SLAB, sf = frame(S.cx, S.cz, S.ang), hL = S.L / 2, hW = S.W / 2;
  const slabRect = [sf.P(-hL, -hW), sf.P(hL, -hW), sf.P(hL, hW), sf.P(-hL, hW)];

  addDet('w506869238', ({ fid, ring }) => {
    const pod = ccw(ring), H = PODIUM_H;

    /* ================= Podium: two storeys of dark glazing behind white piers (SV Sudirman) ================= */
    putMiteredBasePlinth(LMK, LK, { plinth: M.granite, coping: M.trim }, pod, 0, 0.7, fid, { outBot: 0.18, outTop: 0.06 });
    putRecessedFacadeRing(LMK, LK, { wall: M.white, glass: M.darkGlass, slab: M.white, winFrame: M.trim }, pod, 0, 0, 0.7, H - 0.9, fid,
      { floorH: 4.1, bayW: 4.2, recess: 0.6, spandrelH: 0.9, pierW: 0.8, cornerPierW: 1.1, openingMode: 'framed', minEdge: 3.5 });
    LMK.put(M.white, ext([pod], H - 0.9, H), fid);
    /* Parapet only on podium edges open to the sky: where a taller mass rises from the edge the wall belongs to it. */
    const tall = [slabRect, extRing, ballRing];
    for (const e of LK.edges(pod, 0.6)) {
      const mid = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2];
      if (tall.some(rg => signedDist(mid, rg) < 0.7)) continue;
      const s = inPoly([mid[0] + e.fr.v[0] * 0.3, mid[1] + e.fr.v[1] * 0.3], pod) ? 1 : -1;
      LMK.put(M.white, box(e.fr, e.l / 2, s * 0.15, H - 0.05, e.l, 0.95, 0.3), fid);
      LMK.put(M.trim, box(e.fr, e.l / 2, s * 0.15, H + 0.9, e.l + 0.06, 0.1, 0.44), fid);
    }

    /* ================= Hotel slab (Original Wing) ================= */
    const y0 = H, yTyp = H + S.nTyp * S.floorH, yTop = yTyp + S.topH, yCrown = S.H;
    const recN = 0.55, balD = 1.6;
    /* glazed room line: shallow reveal behind the north grid, balcony depth behind the south cells */
    LMK.put(M.roomGlass, box(sf, 0, (-hW + recN + hW - balD) / 2, y0, S.L - 1.0, yTop - y0, S.W - recN - balD), fid);
    /* blank end walls (ESE VERIFIED, WNW not seen) */
    for (const s of [-1, 1]) LMK.put(M.white, box(sf, s * (hL - 0.6), 0, y0, 1.2, yTop - y0, S.W), fid);
    /* north face: piers, spandrels and projecting sills (VERIFIED punched grid) */
    const faceL = S.L - 2.4, nB = Math.round(faceL / S.bayW), bw = faceL / nB;
    for (let k = 0; k <= nB; k++) LMK.put(M.white, box(sf, -faceL / 2 + k * bw, -hW + recN / 2, y0, 0.72, yTop - y0, recN), fid);
    for (let f = 0; f < S.nTyp; f++) {
      const y = y0 + f * S.floorH;
      LMK.put(M.white, box(sf, 0, -hW + recN / 2, y, faceL, 1.0, recN), fid);
      LMK.put(M.sill, box(sf, 0, -hW + recN / 2 - 0.08, y + 0.96, faceL, 0.1, recN + 0.16), fid);
      LMK.put(M.trim, box(sf, 0, -hW + recN - 0.02, y + S.floorH - 0.24, faceL, 0.24, 0.1), fid);
    }
    /* top floor: round-headed arched windows set in a solid band (VERIFIED SV heading 235) */
    {
      const nx = -sf.v[0], nz = -sf.v[1], fb = faceBasis(nx, nz), aw = bw - 0.72, archW = Math.min(1.9, aw - 0.5), rA = archW / 2;
      for (let k = 0; k < nB; k++) {
        const sh = new THREE.Shape();
        sh.moveTo(-aw / 2, 0); sh.lineTo(aw / 2, 0); sh.lineTo(aw / 2, S.topH); sh.lineTo(-aw / 2, S.topH); sh.lineTo(-aw / 2, 0);
        const hole = new THREE.Path(), ySp = 2.35;
        hole.moveTo(-rA, 0.75); hole.lineTo(rA, 0.75); hole.lineTo(rA, ySp);
        for (let j = 1; j < 12; j++) { const t = (j / 12) * Math.PI; hole.lineTo(rA * Math.cos(t), ySp + rA * Math.sin(t)); }
        hole.lineTo(-rA, ySp); hole.lineTo(-rA, 0.75);
        sh.holes.push(hole);
        const g = new THREE.ExtrudeGeometry(sh, { depth: recN, bevelEnabled: false, curveSegments: 1 });
        const [px, pz] = sf.P(-faceL / 2 + (k + 0.5) * bw, -hW + recN);
        g.applyMatrix4(fb).translate(px, yTyp, pz);
        g.deleteAttribute('uv');
        LMK.put(M.white, g, fid);
        LMK.put(M.sill, box(sf, -faceL / 2 + (k + 0.5) * bw, -hW + recN / 2 - 0.1, yTyp + 0.66, archW + 0.3, 0.12, recN + 0.2), fid);
      }
    }
    /* south face: concave scalloped balcony cells (VERIFIED form), one plate and one balustrade per floor */
    {
      const sag = 0.75, nS = 10, pierHalf = 0.28;
      const outline = [];
      for (let k = nB - 1; k >= 0; k--) {
        const uR = -faceL / 2 + (k + 1) * bw, uL = -faceL / 2 + k * bw, uc = (uR + uL) / 2, half = bw / 2 - pierHalf;
        outline.push([uR, balD], [uR - pierHalf, balD]);
        for (let j = 1; j < nS; j++) { const u = uR - pierHalf - (j / nS) * 2 * half, t = (u - uc) / half; outline.push([u, balD - sag * (1 - t * t)]); }
        outline.push([uL + pierHalf, balD]);
      }
      outline.push([-faceL / 2, balD]);
      const pb = plateBasis(sf.u, sf.v);
      const plate = new THREE.Shape(), rail = new THREE.Shape();
      plate.moveTo(-faceL / 2, 0); plate.lineTo(faceL / 2, 0);
      for (const [u, w] of outline) plate.lineTo(u, -w);
      rail.moveTo(outline[0][0], -outline[0][1]);
      for (const [u, w] of outline) rail.lineTo(u, -w);
      for (let i = outline.length - 1; i >= 0; i--) rail.lineTo(outline[i][0], -(outline[i][1] - 0.14));
      const [ox, oz] = sf.P(0, hW - balD);
      const plateG = new THREE.ExtrudeGeometry(plate, { depth: 0.24, bevelEnabled: false, curveSegments: 1 }).applyMatrix4(pb);
      const railG = new THREE.ExtrudeGeometry(rail, { depth: 1.05, bevelEnabled: false, curveSegments: 1 }).applyMatrix4(pb);
      plateG.deleteAttribute('uv'); railG.deleteAttribute('uv');
      for (let f = 0; f <= S.nTyp; f++) {
        const y = y0 + f * S.floorH;
        LMK.put(M.white, plateG.clone().translate(ox, y, oz), fid);
        LMK.put(M.white, railG.clone().translate(ox, y + 0.24, oz), fid);
      }
      plateG.dispose(); railG.dispose();
      for (let k = 0; k <= nB; k++) LMK.put(M.white, box(sf, -faceL / 2 + k * bw, hW - balD / 2, y0, 2 * pierHalf, yTop - y0, balD), fid);
    }
    /* crown band, cornice and parapet; flat roof with plant (SAT: beige plant room, grey units) */
    LMK.put(M.trim, box(sf, 0, 0, yTop - 0.05, S.L + 0.5, 0.4, S.W + 0.5), fid);
    LMK.put(M.white, box(sf, 0, 0, yTop + 0.35, S.L, yCrown - 1.1 - yTop - 0.35, S.W), fid);
    const crownRing = slabRect;
    LMK.put(M.white, LK.hollowParapet(crownRing, yCrown - 1.1, yCrown, 0, 0.35), fid);
    LMK.put(M.trim, LK.hollowParapet(crownRing, yCrown, yCrown + 0.12, 0.08, 0.5), fid);
    LMK.put(M.roof, box(sf, 0, 0, yCrown - 1.12, S.L - 0.7, 0.06, S.W - 0.7), fid);
    const yR = yCrown - 1.06;
    LMK.put(M.plant, box(sf, -9, 0.5, yR, 10.5, 4.2, 7.2), fid);
    LMK.put(M.trim, box(sf, -9, 0.5, yR + 4.2, 11.1, 0.18, 7.8), fid);
    LMK.put(M.plant, box(sf, 12, -1, yR, 6.8, 3.0, 5.6), fid);
    for (const u of [22, 26.4]) {
      const [cx2, cz2] = sf.P(u, 2.2);
      LMK.put(M.plant, box(frame(cx2, cz2, S.ang), 0, 0, yR, 3.6, 2.6, 3.6), fid);
      LMK.put(M.steel, cyl(cx2, cz2, yR + 2.6, 0.5, 1.45, 1.45, 14), fid);
      LMK.put(M.steel, cyl(cx2, cz2, yR + 3.1, 0.12, 0.25, 0.25, 8), fid);
    }
    for (let k = 0; k < 6; k++) LMK.put(M.steel, box(sf, -26 + k * 2.6, -3.5, yR, 1.9, 1.5, 1.0), fid);
    /* GRAND SAHID JAYA channel letters on the north crown (VERIFIED text; face, colour, size INFERRED; logo UNKNOWN) */
    {
      const nx = -sf.v[0], nz = -sf.v[1], [wx, wz] = sf.P(0, -hW - 0.02);
      put3DText(LMK, gold, S.sign.text, wx, yTop + 0.75, wz, nx, nz, S.sign.charH, 0.22, fid, 0.16, 0.08);
    }

    /* window-cleaning (BMU) track around the slab roof, machine parked at the WNW end (PROPOSED, standard for a slab this tall) */
    for (const sv of [-1, 1]) LMK.put(M.steel, box(sf, 0, sv * (hW - 1.4), yR, S.L - 3.2, 0.18, 0.16), fid);
    for (const su of [-1, 1]) LMK.put(M.steel, box(sf, su * (hL - 1.6), 0, yR, 0.16, 0.18, S.W - 2.8), fid);
    LMK.put(M.unit, box(sf, -hL + 4.2, -hW + 1.4, yR + 0.18, 2.6, 1.6, 1.8), fid);
    LMK.put(M.steel, box(sf, -hL + 4.2, -hW + 1.4 - 1.6, yR + 1.5, 0.3, 0.3, 4.0), fid);

    /* ---- podium roofs ---- */
    const masses = [slabRect, extRing, ballRing, yWalls];
    const onOpenRoof = (p, m = 1.2) => signedDist(p, pod) < -m && masses.every(rg => signedDist(p, rg) > m);
    /* east triangle between the Y block and the forecourt: light grey pavers on pedestals (SAT grid) */
    {
      const tf = frame(-791, 3012, S.ang), t = 2.9;
      for (let i = -6; i <= 6; i++) for (let j = -7; j <= 7; j++) {
        const p = tf.P(i * 3, j * 3);
        if (onOpenRoof(p, 1.5) && onOpenRoof(tf.P(i * 3 + 1.5, j * 3 + 1.5), 0.9) && onOpenRoof(tf.P(i * 3 - 1.5, j * 3 - 1.5), 0.9)) {
          LMK.put(M.paverG, box(tf, i * 3, j * 3, H + 0.02, t, 0.08, t), fid);
        }
      }
    }
    /* south roof between the slab and the terracotta block: rows of condensers and two exhaust stacks (INFERRED from SAT light boxes) */
    for (let k = 0; k < 7; k++) for (const v of [12.2, 15.0]) {
      const p = sf.P(-26 + k * 3.1, v);
      if (!onOpenRoof(p, 1.3)) continue;
      LMK.put(M.steel, box(sf, -26 + k * 3.1, v, H + 0.02, 2.2, 0.16, 1.5), fid);
      LMK.put(M.unit, box(sf, -26 + k * 3.1, v, H + 0.18, 2.0, 1.15, 1.2), fid);
      LMK.put(M.steel, cyl(...p, H + 1.33, 0.06, 0.42, 0.42, 10), fid);
    }
    for (const u of [-3, 2]) {
      const p = sf.P(u, 13.5);
      if (!onOpenRoof(p, 1.3)) continue;
      LMK.put(M.unit, box(sf, u, 13.5, H, 1.6, 1.4, 1.6), fid);
      LMK.put(M.steel, cyl(...p, H + 1.4, 1.6, 0.35, 0.35, 10), fid);
    }

    /* ================= Extension Wing: five storeys, helipad over a planted roof ================= */
    const eTop = EXT.h - 1.0;
    putRecessedFacadeRing(LMK, LK, { wall: M.white, glass: M.roomGlass, slab: M.white, winFrame: M.trim }, extRing, 0, 0, H, eTop, fid,
      { floorH: EXT.floorH, bayW: 3.4, recess: 0.5, spandrelH: 1.0, pierW: 0.7, cornerPierW: 1.1, openingMode: 'framed', minEdge: 3.0 });
    putMiteredParapetCrown(LMK, LK, { wall: M.white, coping: M.trim, roof: M.roof }, extRing, eTop, 1.0, fid, { wallThick: 0.4, corniceOut: 0.25 });
    const green = safeInset(extRing, 0.6);
    if (green) LMK.put(matLeafL, ext([green], eTop - 0.06, eTop + 0.12), fid);
    {
      const Hp = EXT.helipad, pf = frame(Hp.cx, Hp.cz, S.ang), yPad = eTop + 1.3, hs = Hp.size / 2;
      for (const su of [-1, 0, 1]) for (const sv of [-1, 0, 1]) LMK.put(M.steel, box(pf, su * (hs - 1), sv * (hs - 1), eTop - 0.1, 0.36, yPad - eTop - 0.1, 0.36), fid);
      LMK.put(M.padDeck, box(pf, 0, 0, yPad - 0.3, Hp.size, 0.3, Hp.size), fid);
      for (const s of [-1, 1]) {
        LMK.put(M.padLine, box(pf, 0, s * (hs - 0.45), yPad, Hp.size - 0.6, 0.02, 0.3), fid);
        LMK.put(M.padLine, box(pf, s * (hs - 0.45), 0, yPad, 0.3, 0.02, Hp.size - 0.6), fid);
        LMK.put(M.padLine, box(pf, s * 1.3, 0, yPad, 0.55, 0.03, 4.0), fid);
        /* sloped safety net around the deck edge */
        LMK.put(M.net, box(pf, 0, s * (hs + 0.75), yPad - 0.45, Hp.size + 3, 0.04, 1.5), fid);
        LMK.put(M.net, box(pf, s * (hs + 0.75), 0, yPad - 0.45, 1.5, 0.04, Hp.size), fid);
      }
      LMK.put(M.padLine, box(pf, 0, 0, yPad, 2.1, 0.03, 0.5), fid);
      const ringG = new THREE.RingGeometry(4.4, 4.75, 40).rotateX(-Math.PI / 2).translate(Hp.cx, yPad + 0.025, Hp.cz);
      ringG.deleteAttribute('uv');
      LMK.put(M.padYel, ringG, fid);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2, [lx, lz] = pf.P(Math.cos(a) * (hs - 0.2), Math.sin(a) * (hs - 0.2));
        if (Math.abs(Math.cos(a)) > 0.72 || Math.abs(Math.sin(a)) > 0.72) LMK.put(M.glow, cyl(lx, lz, yPad, 0.12, 0.09, 0.11, 6), fid);
      }
      /* access stair from the roof up to the deck on its south side */
      for (let k = 0; k < 6; k++) LMK.put(M.steel, box(pf, -hs + 2.5, hs + 0.6 + k * 0.28, eTop + 0.02, 1.2, yPad - eTop - 0.2 - k * 0.2, 0.28), fid);
    }

    /* ================= Ballroom block: dark grey hip roof (SAT) ================= */
    putRecessedFacadeRing(LMK, LK, { wall: M.white, glass: M.darkGlass, slab: M.white, winFrame: M.trim }, ballRing, 0, 0, H, BALLROOM.eaveH, fid,
      { floorH: 3.6, bayW: 6.0, recess: 0.4, spandrelH: 2.4, pierW: 1.1, cornerPierW: 1.4, openingMode: 'ribbon', minEdge: 4 });
    LMK.put(M.white, ext([ballRing], BALLROOM.eaveH - 0.4, BALLROOM.eaveH), fid);
    {
      const R = BALLROOM.hipRect, cx2 = (R.x0 + R.x1) / 2, cz2 = (R.z0 + R.z1) / 2, bf = frame(cx2, cz2, Math.PI / 2), o = 0.9;
      LMK.put(M.slate, hip(bf, -(R.z1 - R.z0) / 2 - o, (R.z1 - R.z0) / 2 + o, -(R.x1 - R.x0) / 2 - o, (R.x1 - R.x0) / 2 + o, BALLROOM.eaveH, BALLROOM.eaveH + BALLROOM.rise), fid);
      LMK.put(M.trim, box(bf, 0, 0, BALLROOM.eaveH - 0.25, R.z1 - R.z0 + 2 * o, 0.3, R.x1 - R.x0 + 2 * o), fid);
    }

    /* ================= South block: terracotta hip (SAT) ================= */
    {
      const B = SOUTH_BLOCK, rect = ccw([sf.P(B.u0, B.v0), sf.P(B.u1, B.v0), sf.P(B.u1, B.v1), sf.P(B.u0, B.v1)]);
      putRecessedFacadeRing(LMK, LK, { wall: M.white, glass: M.roomGlass, slab: M.white, winFrame: M.trim }, rect, 0, 0, H, B.eaveH, fid,
        { floorH: 3.4, bayW: 3.6, recess: 0.45, spandrelH: 1.0, pierW: 0.7, openingMode: 'framed', minEdge: 3 });
      const [bx, bz] = sf.P((B.u0 + B.u1) / 2, (B.v0 + B.v1) / 2), bfr = frame(bx, bz, S.ang), o = 0.9, hu = (B.u1 - B.u0) / 2, hv = (B.v1 - B.v0) / 2;
      LMK.put(M.trim, box(bfr, 0, 0, B.eaveH - 0.2, 2 * (hu + o), 0.25, 2 * (hv + o)), fid);
      LMK.put(M.terra, hip(bfr, -hu - o, hu + o, -hv - o, hv + o, B.eaveH + 0.05, B.eaveH + B.rise), fid);
    }

    /* ================= Y block: framed storeys, white eave plate, maroon hipped arms (SAT) ================= */
    putRecessedFacadeRing(LMK, LK, { wall: M.white, glass: M.roomGlass, slab: M.white, winFrame: M.trim }, yWalls, 0, 0, H, YWING.eaveH, fid,
      { floorH: YWING.floorH, bayW: 3.4, recess: 0.5, spandrelH: 1.0, pierW: 0.7, cornerPierW: 1.0, openingMode: 'framed', minEdge: 3 });
    LMK.put(M.white, ext([yRoof], YWING.eaveH, YWING.eaveH + 0.32), fid);
    for (const arm of yArmEnds()) {
      const [hx, hz] = YWING.hub, dx = arm.mid[0] - hx, dz = arm.mid[1] - hz, len = Math.hypot(dx, dz);
      const w = Math.hypot(arm.b[0] - arm.a[0], arm.b[1] - arm.a[1]), af = frame(hx, hz, Math.atan2(dz, dx));
      const yRg = YWING.eaveH + 0.3 + YWING.rise * (w / 16);
      LMK.put(M.maroon, hip(af, -w * 0.45, len, -w / 2, w / 2, YWING.eaveH + 0.3, yRg), fid);
      /* ridge cap from the hub to where the hip end starts */
      LMK.put(M.ridge, box(af, (len - w / 2) / 2 - 0.2, 0, yRg - 0.08, len - w / 2 + 0.4, 0.2, 0.34), fid);
    }

    /* ================= Pool court on a raised terrace ================= */
    const C = COURT, yD = C.deckY, deck = safeInset(ccw(C.poly), 0.35);
    const pa = S.ang + Math.PI / 2, P = C.pool, pfr = frame(P.cx, P.cz, pa);
    const ctrl = [];
    for (const [a, b] of [[1, 0], [1, 0.7], [0.82, 1], [0, 1], [-0.82, 1], [-1, 0.7], [-1, 0], [-1, -0.7], [-0.82, -1], [0, -1], [0.82, -1], [1, -0.7]]) ctrl.push(pfr.P(a * P.L / 2, b * P.W / 2));
    const poolRing = buildRecessedOrganicPool(LMK, LK, ctrl, yD, { samples: 64, copingW: 0.6, copingH: 0.12, basinDepth: 1.0 },
      { coping: M.travertine, copingLight: M.sill, basin: M.poolTile, water: poolWater, soil: matLeafD, wood: M.teak, dark: M.steel }, fid);
    {
      /* SJ monogram laid in white tile on the pool floor (VERIFIED SAT), reading along the slab axis */
      const mono = build3DChannelTextGeo(P.monogram, 0, 0, 0, 0, 1, { charH: 3.0, depth: 0.04, embed: 0, maxWidth: P.W - 3.0 });
      if (mono) {
        mono.geo.translate(0, -mono.charH / 2, 0).rotateX(-Math.PI / 2).rotateY(-S.ang).translate(P.cx, yD - 1.0 + 0.23, P.cz);
        LMK.put(M.poolMark, mono.geo, fid);
      }
    }
    const K = C.kidsPool, kctrl = [];
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, r = K.r * (k % 2 ? 0.86 : 1.08); kctrl.push([K.cx + Math.cos(a) * r, K.cz + Math.sin(a) * r * 0.9]); }
    const kidRing = buildRecessedOrganicPool(LMK, LK, kctrl, yD, { samples: 32, copingW: 0.45, copingH: 0.12, basinDepth: 0.5 },
      { coping: M.travertine, basin: M.poolTile, water: poolWater }, fid);
    /* terrace slab with the two basins cut through it; tiled linings form the basin walls */
    if (deck) {
      const holes = [];
      for (const [rg, cw] of [[poolRing, 0.6], [kidRing, 0.45]]) {
        if (!rg) continue;
        const h = offR(rg, cw * 0.5) || rg;
        holes.push(h.slice().reverse());
        LMK.put(M.poolTile, LK.hollowParapet(h, yD - (rg === poolRing ? 1.0 : 0.5), yD - 0.02, 0, cw * 0.5 + 0.12), fid);
      }
      LMK.put(M.travertine, ext([deck, ...holes], -0.15, yD), fid);
      LMK.put(M.stone, LK.hollowParapet(deck, -0.15, yD + 0.06, 0.06, 0.3), fid);
      /* planting bed along the west edge (SAT green strip) and a low bed against the slab face */
      for (const [ia, ib, inset] of [[1, 2, 1.0], [5, 6, 1.0]]) {
        const A = C.poly[ia], B = C.poly[ib], L = Math.hypot(B[0] - A[0], B[1] - A[1]) - 3;
        const ef = frame((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, Math.atan2(B[1] - A[1], B[0] - A[0]));
        const sd = inPoly(ef.P(0, 2), C.poly) ? 1 : -1, v = sd * (inset + 1.1);
        LMK.put(M.stone, box(ef, 0, v, yD - 0.05, L, 0.5, 2.2), fid);
        LMK.put(M.soil, box(ef, 0, v, yD + 0.45, L - 0.3, 0.05, 1.9), fid);

      }
    }
    for (const su of [-1, 1]) for (const k of [-1, 0, 1]) {
      const [lx, lz] = pfr.P(k * 4.4, su * (P.W / 2 + 2.0)), n = [-su * pfr.v[0], -su * pfr.v[1]];
      buildResortPoolDeckFurniture(LMK, LK, frame(lx, lz, Math.atan2(-n[0], n[1])), { kind: 'loungerPair', yDeck: yD },
        { wood: M.teak, cushion: M.cushion, stone: M.travertine, canopy: M.cushion, dark: M.steel }, fid);
    }
    for (const g of C.gazebos) {
      buildJogloGazebo(LMK, LK, frame(g.cx, g.cz, S.ang), yD, { w: g.w, d: g.d },
        { plinth: M.stone, wood: M.teak, roof: M.shingle, ridge: M.granite }, fid);
    }
    /* open north edge: planter wall with hedge, PROPOSED steps down to grade */
    {
      const a = C.poly[C.poly.length - 1], b = C.poly[0], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ef = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0])), stepW = C.steps.w;
      const side = inPoly(ef.P(0, 1), C.poly) ? 1 : -1;
      for (const s of [-1, 1]) {
        const segL = (L - stepW) / 2 - 0.6, uc = s * (stepW / 2 + 0.3 + segL / 2);
        LMK.put(M.stone, box(ef, uc, side * 1.0, yD - 0.1, segL, 0.65, 0.9), fid);
        LMK.put(M.soil, box(ef, uc, side * 1.0, yD + 0.5, segL - 0.2, 0.06, 0.7), fid);

      }
      for (let k = 0; k < 6; k++) LMK.put(M.stone, box(ef, 0, -side * (0.15 + k * 0.32), -0.15, stepW, yD + 0.15 - k * 0.2, 0.32), fid);
    }

    /* ================= Forecourt along the podium east face (SAT: parked cars) ================= */
    {
      const Fc = FORECOURT, L = Math.hypot(Fc.b[0] - Fc.a[0], Fc.b[1] - Fc.a[1]), t = [(Fc.b[0] - Fc.a[0]) / L, (Fc.b[1] - Fc.a[1]) / L];
      const n = [t[1], -t[0]];
      const out = inPoly([Fc.a[0] + t[0] * L / 2 + n[0], Fc.a[1] + t[1] * L / 2 + n[1]], pod) ? -1 : 1;
      const ff = frame((Fc.a[0] + Fc.b[0]) / 2, (Fc.a[1] + Fc.b[1]) / 2, Math.atan2(t[1], t[0]));
      const vo = s0 => -out * s0; /* frame v is the left normal; the forecourt lies on the outer side */
      LMK.put(M.asphalt, box(ff, 0, vo(Fc.depth / 2 + 0.1), -0.1, L, 0.19, Fc.depth - 0.2), fid);
      LMK.put(M.granite, box(ff, 0, vo(Fc.depth), -0.1, L, 0.24, 0.22), fid);
      /* bays on the north half, clear of the canopy columns */
      const uStop = -L / 2 + 10;
      for (let u = -L / 2 + 0.6; u <= uStop + 1e-6; u += Fc.bayW) LMK.put(M.padLine, box(ff, u, vo(Fc.depth - 3.2), 0.09, 0.12, 0.012, 5.0), fid);
      for (let u = -L / 2 + 0.6; u < uStop; u += Fc.bayW) LMK.put(M.granite, box(ff, u + Fc.bayW / 2, vo(Fc.depth - 5.4), 0.09, 0.9, 0.12, 0.25), fid);
    }

    /* ================= Drop-off canopy with red fascia trim (SV) ================= */
    {
      const cf = frame(CANOPY.cx, CANOPY.cz, CANOPY.ang), yC = CANOPY.h, hl = CANOPY.len / 2, hd = CANOPY.depth / 2;
      for (const { p } of canopyColumns()) {
        LMK.put(M.granite, cyl(p[0], p[1], -0.15, 0.75, 0.42, 0.42, 12), fid);
        LMK.put(M.white, cyl(p[0], p[1], 0.6, yC - 0.6, 0.3, 0.3, 12), fid);
      }
      LMK.put(M.white, box(cf, 0, 0, yC, CANOPY.len, 0.55, CANOPY.depth), fid);
      LMK.put(M.white, box(cf, 0, -hd + 0.2, yC + 0.55, CANOPY.len, 0.45, 0.4), fid);
      for (const s of [-1, 1]) LMK.put(M.white, box(cf, s * (hl - 0.2), 0, yC + 0.55, 0.4, 0.45, CANOPY.depth), fid);
      LMK.put(M.red, box(cf, 0, -hd - 0.02, yC + 0.2, CANOPY.len + 0.06, 0.3, 0.06), fid);
      for (const s of [-1, 1]) LMK.put(M.red, box(cf, s * (hl + 0.02), 0, yC + 0.2, 0.06, 0.3, CANOPY.depth + 0.06), fid);
      for (let i = -2; i <= 2; i++) for (const v of [-hd / 2, hd / 4]) LMK.put(M.glow, box(cf, i * 3.2, v, yC - 0.03, 0.6, 0.04, 0.6), fid);
      /* raised walk between the podium glazing and the drop-off kerb */
      LMK.put(M.stone, box(cf, 0, hd - 0.9, -0.1, CANOPY.len + 4, 0.26, 2.8), fid);
      LMK.put(M.granite, box(cf, 0, hd - 2.35, -0.1, CANOPY.len + 4, 0.28, 0.2), fid);
    }

    /* ================= Sudirman frontage: planter barrier and the low name sign (SV) ================= */
    {
      const F = FRONTAGE.planter, L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]);
      const pf = frame((F.a[0] + F.b[0]) / 2, (F.a[1] + F.b[1]) / 2, Math.atan2(F.b[1] - F.a[1], F.b[0] - F.a[0]));
      LMK.put(M.white, box(pf, 0, 0, -0.15, L, F.h + 0.15, F.w), fid);
      LMK.put(M.trim, box(pf, 0, 0, F.h, L + 0.06, 0.06, F.w + 0.06), fid);
      LMK.put(M.soil, box(pf, 0, 0, F.h + 0.02, L - 0.3, 0.06, F.w - 0.24), fid);

      const G = FRONTAGE.sign, along = [F.b[0] - F.a[0], F.b[1] - F.a[1]].map(c => c / L);
      const gf = frame(G.cx, G.cz, Math.atan2(along[1], along[0]));
      /* lettered on both faces: toward Sudirman and toward the drive */
      const nx = gf.v[0], nz = gf.v[1];
      LMK.put(M.stone, box(gf, 0, 0, -0.15, G.len + 0.8, 0.45, 1.5), fid);
      LMK.put(M.granite, box(gf, 0, 0, 0.3, G.len, 1.15, 0.7), fid);
      LMK.put(M.trim, box(gf, 0, 0, 1.45, G.len + 0.1, 0.08, 0.8), fid);
      const [wx, wz] = [G.cx + nx * 0.36, G.cz + nz * 0.36];
      put3DText(LMK, gold, G.text, wx, 0.66, wz, nx, nz, 0.4, 0.06, fid, 0.15, 0.04);
      const [bx, bz] = [G.cx - nx * 0.36, G.cz - nz * 0.36];
      put3DText(LMK, gold, G.text, bx, 0.66, bz, -nx, -nz, 0.4, 0.06, fid, 0.15, 0.04);
    }
  });

}
