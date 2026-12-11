/* Gunawarman 35 (WOFF, 2023), Jl. Gunawarman No. 35, corner of Jl. Erlangga I. Host OSM w123696162.
   Evidence (2026-12-11):
     VERIFIED  ArchDaily 1038448 text + photos (Arti Pictures): corner turned with a radial curve, facade of
               20x20 cm sandblasted glass blocks glowing at night, cantilevered stair wrapped in a curved
               brick-tile shell with a round porthole, ground-floor restaurant behind timber-framed glazing,
               2F pilates/wellness, 3F office, basement parking, raised tiled planters with timber benches.
     VERIFIED  ArchDaily section A: basement parking, coffee shop, wellness, office, roof utilities.
     VERIFIED  Google Maps: "Monolog - Gunawarman", restaurant, Jl. Gunawarman No.35, pin inside w123696162.
     INFERRED  Exact plan outline (OSM footprint predates the 2023 building; ground plan scaled to it),
               ribbon window positions, stall count, street tree species.
     UNKNOWN   East elevation, roof plant layout beyond the plan's single utility zone. */
import * as THREE from 'three';
import { PLINTH_EMBED_Y } from '../arch/tectonic-kernel.js';

export const GUNAWARMAN_35 = Object.freeze({
  x0: -2188.5, x1: -2171.0, z0: 5674.0, z1: 5697.0, rCorner: 5.0,
  yGF: 0.45, yF2: 4.65, yF3: 8.15, yRoof: 11.65,
  drum: Object.freeze({ cx: -2187.2, cz: 5697.8, rx: 3.0, rz: 2.2, y0: 2.3, y1: 13.8 }),
  forecourt: Object.freeze({ x0: -2199.8, x1: -2189.0, z0: 5671.0, z1: 5700.5 }),
  noTreeRect: Object.freeze([-2200.2, -2168.0, 5669.0, 5701.0]),
});

const arcRing = (x0, x1, z0, z1, r, seg = 7) => {
  const pts = [[x1, z0], [x1, z1], [x0, z1]];
  for (let i = 0; i <= seg; i++) {
    const th = Math.PI + (Math.PI * 0.5) * i / seg;
    pts.push([x0 + r + r * Math.cos(th), z0 + r + r * Math.sin(th)]);
  }
  return pts;
};
const ellipseRing = (cx, cz, rx, rz, seg = 20) => Array.from({ length: seg }, (_, i) => {
  const th = (i / seg) * Math.PI * 2;
  return [cx + rx * Math.cos(th), cz + rz * Math.sin(th)];
});

export function buildGunawarman35(ctx, LMK, LK, M, fid) {
  const { frame, box, cyl, ext, hollowParapet, safeInset } = LK;
  const G = GUNAWARMAN_35, D = G.drum;
  const shell = arcRing(G.x0, G.x1, G.z0, G.z1, G.rCorner);
  const core = safeInset(shell, 0.5);
  const fW = frame(G.x0, (G.z0 + G.z1) * 0.5, Math.PI * 0.5);

  LMK.put(M.stoneDark, ext([shell], PLINTH_EMBED_Y, G.yGF), fid);
  /* Ground floor: restaurant glazing pulled 0.5 m behind the glass-block soffit, timber mullions on a 1.8 m rhythm. */
  LMK.put(M.glassWarm, ext([core], G.yGF, G.yF2), fid);
  for (const e of LK.edges(shell, 1.0)) {
    const n = Math.max(1, Math.round(e.l / 1.8)), sp = e.l / n;
    for (let k = 0; k <= n; k++) LMK.put(M.timber, box(e.fr, k * sp, 0.42, G.yGF, 0.12, G.yF2 - G.yGF - 0.3, 0.16), fid);
    LMK.put(M.timber, box(e.fr, e.l * 0.5, 0.42, G.yF2 - 0.55, e.l, 0.14, 0.16), fid);
  }
  /* Upper floors: the glass-block skin is the wall; ribbon windows are cut by splitting the skin into bands. */
  LMK.put(M.slab, hollowParapet(shell, G.yF2 - 0.3, G.yF2 + 0.05, 0.0, 1.2), fid);
  LMK.put(M.glassBlock, hollowParapet(shell, G.yF2 + 0.05, G.yF2 + 1.0, 0.0, 0.32), fid);
  LMK.put(M.glassBlock, hollowParapet(shell, G.yF2 + 2.65, G.yF3 + 1.0, 0.0, 0.32), fid);
  LMK.put(M.glassBlock, hollowParapet(shell, G.yF3 + 2.65, G.yRoof + 0.85, 0.0, 0.32), fid);
  LMK.put(M.glassDark, ext([safeInset(shell, 0.78)], G.yF2 + 0.05, G.yRoof), fid);
  /* Ribbon windows: solid glass-block infill except where the photographed timber-framed openings sit. */
  const ribbons = [
    { y: G.yF2 + 1.0, z0: G.z0 + 8.0, z1: G.z0 + 15.5 },
    { y: G.yF3 + 1.0, z0: G.z0 + 12.5, z1: G.z1 - 1.5 },
  ];
  for (const rb of ribbons) {
    const h = 1.65;
    LMK.put(M.glassBlock, box(fW, (G.z0 + G.rCorner + rb.z0) * 0.5 - (G.z0 + G.z1) * 0.5, -0.16, rb.y, rb.z0 - G.z0 - G.rCorner, h, 0.32), fid);
    LMK.put(M.glassBlock, box(fW, (rb.z1 + G.z1) * 0.5 - (G.z0 + G.z1) * 0.5, -0.16, rb.y, G.z1 - rb.z1, h, 0.32), fid);
    const um = (rb.z0 + rb.z1) * 0.5 - (G.z0 + G.z1) * 0.5, L = rb.z1 - rb.z0;
    LMK.put(M.timber, box(fW, um, 0.0, rb.y - 0.06, L + 0.12, 0.12, 0.5), fid);
    LMK.put(M.timber, box(fW, um, 0.0, rb.y + h - 0.06, L + 0.12, 0.12, 0.5), fid);
    for (const s of [-1, 1]) LMK.put(M.timber, box(fW, um + s * L * 0.5, 0.0, rb.y, 0.12, h, 0.5), fid);
  }
  /* Curved corner, north, east and south faces keep the skin closed between bands. */
  for (const rb of ribbons) {
    const arcOnly = arcRing(G.x0, G.x1, G.z0, G.z1, G.rCorner).slice(3);
    const ringN = [...arcOnly, [G.x1, G.z0], [G.x1, G.z0 + 0.32], ...arcOnly.map(([x, z]) => {
      const dx = x - (G.x0 + G.rCorner), dz = z - (G.z0 + G.rCorner), l = Math.hypot(dx, dz) || 1;
      return [x - dx / l * 0.32, z - dz / l * 0.32];
    }).reverse()];
    LMK.put(M.glassBlock, ext([ringN], rb.y, rb.y + 1.65), fid);
    LMK.put(M.glassBlock, box(frame(G.x1, (G.z0 + G.z1) * 0.5, Math.PI * 0.5), 0, 0.16, rb.y, G.z1 - G.z0 - 0.64, 1.65, 0.32), fid);
    LMK.put(M.glassBlock, box(frame((G.x0 + G.x1) * 0.5, G.z1, 0), 0, -0.16, rb.y, G.x1 - G.x0, 1.65, 0.32), fid);
  }
  LMK.put(M.roof, ext([safeInset(shell, 0.3)], G.yRoof - 0.2, G.yRoof + 0.12), fid);
  LMK.put(M.white, hollowParapet(shell, G.yRoof + 0.85, G.yRoof + 0.93, 0.02, 0.36), fid);
  for (const e of LK.edges(shell, 1.0)) {
    for (let s = 0.2; s < e.l; s += 1.6) LMK.put(M.white, box(e.fr, s, 0.16, G.yRoof + 0.93, 0.05, 0.9, 0.05), fid);
    LMK.put(M.white, box(e.fr, e.l * 0.5, 0.16, G.yRoof + 1.83, e.l, 0.06, 0.08), fid);
  }
  LMK.put(M.white, box(frame(G.x1 - 3.0, G.z0 + 3.6, 0), 0, 0, G.yRoof + 0.12, 3.4, 2.7, 4.2), fid);
  LMK.put(M.metal, box(frame(G.x1 - 7.5, G.z1 - 6.0, 0), 0, 0, G.yRoof + 0.12, 4.0, 1.1, 2.4), fid);

  /* Stair drum: tile-clad elliptical shell lifted off the ground on a recessed base, porthole facing the street. */
  const drumR = ellipseRing(D.cx, D.cz, D.rx, D.rz);
  LMK.put(M.tile, ext([drumR], D.y0, D.y1), fid);
  LMK.put(M.tile, ext([ellipseRing(D.cx + 0.3, D.cz, D.rx - 0.9, D.rz - 0.7)], PLINTH_EMBED_Y, D.y0 + 0.05), fid);
  LMK.put(M.tileDark, ext([ellipseRing(D.cx, D.cz, D.rx + 0.04, D.rz + 0.04)], D.y0 - 0.12, D.y0 + 0.02), fid);
  const pw = [D.cx - D.rx - 0.02, D.cz];
  LMK.put(M.tileDark, new THREE.CylinderGeometry(0.62, 0.62, 0.16, 16).rotateZ(Math.PI * 0.5).translate(pw[0], 6.4, pw[1]), fid);
  LMK.put(M.glassDark, new THREE.CylinderGeometry(0.48, 0.48, 0.2, 16).rotateZ(Math.PI * 0.5).translate(pw[0] - 0.02, 6.4, pw[1]), fid);

  /* Street frontage: tiled planters with timber benches, paved forecourt, parking bays, bollards, street trees. */
  const F = G.forecourt, fF = frame((F.x0 + F.x1) * 0.5, (F.z0 + F.z1) * 0.5, Math.PI * 0.5);
  LMK.put(M.paving, box(fF, 0, 0, PLINTH_EMBED_Y, F.z1 - F.z0, 0.37, F.x1 - F.x0), fid);
  for (const [z0, z1] of [[G.z0 + G.rCorner + 0.4, G.z0 + 13.0], [G.z0 + 14.6, G.z1 - 4.4]]) {
    const fP = frame(G.x0 - 1.0, (z0 + z1) * 0.5, Math.PI * 0.5);
    LMK.put(M.tile, box(fP, 0, 0, 0.22, z1 - z0, 0.78, 1.2), fid);
    LMK.put(M.timber, box(fP, 0, 0.72, 0.22, z1 - z0, 0.46, 0.42), fid);
    LMK.put(M.leaf, box(fP, 0, 0, 1.0, z1 - z0 - 0.3, 0.38, 0.9), fid);
  }
  for (let k = 0; k < 4; k++) {
    const z = G.z0 + 3.0 + k * 5.6;
    const fS = frame(F.x0 + 5.6, z, 0);
    for (const s of [-1, 1]) LMK.put(M.white, box(fS, 0, s * 1.25, 0.225, 5.0, 0.012, 0.1), fid);
    LMK.put(M.stoneDark, box(fS, 2.3, 0, 0.225, 0.2, 0.14, 1.7), fid);
  }
  for (const z of [F.z0 + 0.6, F.z0 + 1.8, F.z1 - 1.8, F.z1 - 0.6]) LMK.put(M.metal, cyl(F.x0 + 0.35, z, 0.22, 0.9, 0.09, 0.09, 8), fid);
}

export function gunawarman35Site() {
  const G = GUNAWARMAN_35, F = G.forecourt;
  return {
    trees: [[F.x0 - 1.1, G.z0 + 1.0, 7, 0.82, 0.4, 2], [F.x0 - 1.1, G.z0 + 14.0, 7, 0.82, 0.4, 2]],
    lamps: [[F.x0 + 5, G.z0 + 8, 18], [G.x0 - 2, G.z1 - 2, 14]],
    noTreeRect: G.noTreeRect,
  };
}
