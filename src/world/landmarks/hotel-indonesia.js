import * as THREE from 'three';
import { put3DText, measure3DText } from './text-3d.js';
import { putRecessedFacadeRing, putMiteredParapetCrown } from './tectonic-grammar.js';
import {
  HI_SLAB, HI_WING, HI_TERRACE, HI_LOBBY, HI_PORTE, HI_PODIUM, HI_NO_TREE_RECTS, rectRing, hiSlabRoof, hiWingRoof, slabFloors, wingVaults,
} from './hotel-indonesia-plan.js';
import { registerParcelExclusion } from '../arch/parcel-ledger.js';

/* Hotel Indonesia Kempinski on its OSM footprint; layout and evidence in hotel-indonesia-plan.js. */
export function buildHotelIndonesia(ctx, M, fid) {
  const { LMK, LK, archSolidPBR, orient } = ctx;
  const { frame, box, cyl, ext, tris, quad, hollowParapet } = LK;
  const pbr = (color, roughness, metalness, key, scale = 0.38) =>
    archSolidPBR(new THREE.MeshStandardMaterial({ color, roughness, metalness }), key, { scale, wetK: 0.22 });
  const mTanStone = pbr(0xc9b596, 0.78, 0.03, 'hiTanStn', 0.5);
  const mSeam = pbr(0x8e9295, 0.44, 0.5, 'hiSeam', 0.3);
  const mMembrane = pbr(0x6d6f70, 0.86, 0.02, 'hiMembr', 0.5);
  const mDome = pbr(0xe9e7e1, 0.55, 0.04, 'hiDomeW', 0.4);
  const put = (m, g) => LMK.put(m, g, fid);
  const ccw = (rg) => orient([rg])[0];
  const X = frame(0, 0, 0);
  /* Axis-aligned box from world bounds. */
  const bx = (m, x0, x1, z0, z1, y0, y1) => put(m, box(X, (x0 + x1) / 2, (z0 + z1) / 2, y0, x1 - x0, y1 - y0, z1 - z0));

  /* ---- Main slab: 14 storeys, teal ribbon glazing behind thin white floor edges, solid tan stone end walls. ---- */
  const S = HI_SLAB, yS = hiSlabRoof(), gIn = 0.62, eW = S.endWall;
  bx(M.lobbyGlass, S.x0 + 1.2, S.x1 - 1.2, S.z0 + eW, S.z1 - eW, -0.1, S.ground);
  bx(M.glass, S.x0 + gIn, S.x1 - gIn, S.z0 + eW, S.z1 - eW, S.ground, yS);
  for (const y of slabFloors()) bx(M.white, S.x0, S.x1, S.z0 + eW, S.z1 - eW, y - 0.16, y + 0.16);
  for (const [xg, s] of [[S.x0 + gIn, -1], [S.x1 - gIn, 1]]) {
    for (let z = S.z0 + eW + 1.8; z < S.z1 - eW - 0.4; z += 1.8) bx(M.dark, xg - 0.06 + s * 0.06, xg + 0.06 + s * 0.06, z - 0.05, z + 0.05, S.ground, yS);
    /* Ground-floor stone piers carry the first floor edge; the lobby glass sits behind them. */
    for (let z = S.z0 + eW + 3.0; z < S.z1 - eW - 1; z += 6.0) bx(mTanStone, xg - 0.35, xg + 0.35, z - 0.4, z + 0.4, -0.15, S.ground);
  }
  for (const [z0, z1] of [[S.z0, S.z0 + eW], [S.z1 - eW, S.z1]]) bx(mTanStone, S.x0 - 0.25, S.x1 + 0.25, z0, z1, -0.15, yS + S.parapet + 0.5);
  {
    const roof = ccw(rectRing({ x0: S.x0, x1: S.x1, z0: S.z0 + eW, z1: S.z1 - eW }));
    put(mMembrane, ext([roof], yS - 0.2, yS + 0.12));
    put(M.white, hollowParapet(roof, yS, yS + S.parapet, 0, 0.35));
    /* Roof plant: lift motor room on the core, two louvred cooling towers and a service walkway between them. */
    const cx = (S.x0 + S.x1) / 2;
    bx(mTanStone, cx - 4.2, cx + 4.2, 1281, 1297, yS + 0.12, yS + 4.4);
    bx(M.white, cx - 4.5, cx + 4.5, 1280.7, 1297.3, yS + 4.4, yS + 4.75);
    for (const zc of [1256, 1264.5]) {
      bx(M.louver, cx - 3.3, cx + 3.3, zc - 3.3, zc + 3.3, yS + 0.12, yS + 3.6);
      bx(M.dark, cx - 3.4, cx + 3.4, zc - 3.4, zc + 3.4, yS + 3.6, yS + 3.8);
      for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) put(M.dark, cyl(cx + dx, zc + dz, yS + 3.8, 0.7, 1.25, 1.25, 12));
    }
    bx(M.grating, cx - 0.6, cx + 0.6, 1268.5, 1280.7, yS + 0.12, yS + 0.28);
  }

  /* ---- White south wing: punched window grid, stone east end wall carrying KEMPINSKI, segmented vaulted roof. ---- */
  const W = HI_WING, yW = hiWingRoof(), EW = W.endWall;
  const wingRing = ccw(rectRing({ x0: W.x0, x1: EW.x0, z0: W.z0, z1: W.z1 }));
  bx(M.lobbyGlass, W.x0 + 0.8, EW.x0, W.z0 + 0.8, W.z1 - 0.8, -0.1, W.ground);
  for (let x = W.x0 + 4; x < EW.x0 - 1; x += 5.4) for (const z of [W.z0 + 0.5, W.z1 - 0.5]) bx(mTanStone, x - 0.35, x + 0.35, z - 0.35, z + 0.35, -0.15, W.ground);
  putRecessedFacadeRing(LMK, LK, { wall: M.cream, glass: M.glass, slab: M.white, winFrame: M.white }, wingRing, 0, 0, W.ground, yW, fid,
    { floorH: W.floorH, bayW: 3.6, recess: 0.5, spandrelH: 1.25, pierW: 0.62, cornerPierW: 1.0, openingMode: 'framed' });
  putMiteredParapetCrown(LMK, LK, { wall: M.white, coping: M.white, roof: mMembrane }, wingRing, yW, 0.9, fid, { wallThick: 0.4, corniceOut: 0.22 });
  for (const v of wingVaults()) {
    const span = v.x1 - v.x0 - 0.5, r = span / 2, sh = new THREE.Shape();
    sh.moveTo(-r, 0);
    for (let i = 1; i <= 16; i++) { const t = Math.PI * (1 - i / 16); sh.lineTo(r * Math.cos(t), W.vaultRise * Math.sin(t)); }
    const len = W.z1 - W.z0 - 1.6;
    const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false, curveSegments: 1 }).translate((v.x0 + v.x1) / 2, yW + 0.35, W.z0 + 0.8);
    put(mSeam, g);
    bx(M.white, v.x0 - 0.25, v.x0 + 0.25, W.z0 + 0.6, W.z1 - 0.6, yW, yW + 0.55);
  }
  bx(mTanStone, EW.x0, EW.x1, W.z0 - 0.4, W.z1 + 0.4, -0.15, EW.top);
  bx(M.white, EW.x0 - 0.1, EW.x1 + 0.1, W.z0 - 0.5, W.z1 + 0.5, EW.top, EW.top + 0.25);
  {
    const sg = W.sign, track = 0.24, fit = (W.z1 - W.z0 - 1.4) / measure3DText(sg.text, 1, track), charH = Math.min(sg.charH, fit);
    put3DText(LMK, M.letters, sg.text, EW.x1, EW.top - charH - 1.0, (W.z0 + W.z1) / 2, 1, 0, charH, sg.depth, fid, track, 0.05);
  }

  /* ---- Ramayana Terrace: two-storey white block with glass ground floor and a railed roof terrace. ---- */
  {
    const T = HI_TERRACE;
    bx(M.lobbyGlass, T.x0 + 0.6, T.x1 - 0.6, T.z0 + 0.6, T.z1, -0.1, 4.2);
    for (let x = T.x0 + 0.4; x <= T.x1 - 0.3; x += (T.x1 - T.x0 - 0.8) / 5) bx(M.white, x - 0.3, x + 0.3, T.z0 + 0.1, T.z0 + 0.7, -0.15, 4.2);
    bx(M.white, T.x0, T.x1, T.z0, T.z1, 4.2, T.h - 1.2);
    bx(M.glass, T.x0 + 0.5, T.x1 - 0.5, T.z0 - 0.05, T.z0 + 0.3, 4.9, T.h - 1.9);
    bx(M.white, T.x0 - 0.2, T.x1 + 0.2, T.z0 - 0.2, T.z1, T.h - 1.2, T.h - 0.8);
    bx(M.deck, T.x0 + 0.3, T.x1 - 0.3, T.z0 + 0.3, T.z1, T.h - 0.8, T.h - 0.7);
    for (const [a, b] of [[[T.x0 + 0.25, T.z0 + 0.25], [T.x1 - 0.25, T.z0 + 0.25]], [[T.x0 + 0.25, T.z0 + 0.25], [T.x0 + 0.25, T.z1]], [[T.x1 - 0.25, T.z0 + 0.25], [T.x1 - 0.25, T.z1]]]) {
      bx(M.railGlass, Math.min(a[0], b[0]) - 0.03, Math.max(a[0], b[0]) + 0.03, Math.min(a[1], b[1]) - 0.03, Math.max(a[1], b[1]) + 0.03, T.h - 0.7, T.h + 0.4);
    }
    for (let x = T.x0 + 3; x < T.x1 - 2; x += 5) {
      bx(mTanStone, x - 0.6, x + 0.6, T.z0 + 0.6, T.z0 + 1.8, T.h - 0.7, T.h - 0.1);
      put(M.leafD, new THREE.IcosahedronGeometry(0.75, 1).scale(1.1, 0.8, 1.1).translate(x, T.h + 0.35, T.z0 + 1.2));
    }
  }

  /* ---- East lobby on the drop-off lane and its porte-cochere. ---- */
  {
    const L = HI_LOBBY, P = HI_PORTE;
    bx(M.lobbyGlass, L.x0, L.x1 - 0.5, L.z0 + 0.4, L.z1 - 0.4, -0.1, L.h - 1.0);
    for (let z = L.z0 + 0.6; z <= L.z1 - 0.5; z += (L.z1 - L.z0 - 1.2) / 8) bx(mTanStone, L.x1 - 0.7, L.x1 - 0.1, z - 0.22, z + 0.22, -0.15, L.h - 1.0);
    bx(M.white, L.x0, L.x1, L.z0, L.z1, L.h - 1.0, L.h);
    put(mMembrane, ext([ccw(rectRing({ x0: L.x0 + 0.4, x1: L.x1 - 0.4, z0: L.z0 + 0.4, z1: L.z1 - 0.4 }))], L.h - 0.1, L.h + 0.05));
    bx(M.white, P.x0, P.x1, P.z0, P.z1, P.y, P.y + 0.55);
    bx(M.dark, P.x1 - 0.12, P.x1, P.z0, P.z1, P.y - 0.25, P.y + 0.75);
    bx(M.warmLed, P.x0 + 0.6, P.x1 - 0.6, P.z0 + 0.6, P.z1 - 0.6, P.y - 0.04, P.y);
    for (const z of P.cols) {
      put(mTanStone, cyl(P.colX, z, -0.15, P.y + 0.15, 0.36, 0.32, 12));
      put(M.dark, cyl(P.colX, z, -0.05, 0.5, 0.55, 0.5, 12));
    }
  }

  /* ---- Podium roof: membrane, oval drum with a white shell roof, pyramid skylight, screened plant yard. ---- */
  {
    const D = HI_PODIUM, yP = D.h, ring = ccw(D.ring);
    put(M.stone, ext([ring], -0.15, yP));
    putMiteredParapetCrown(LMK, LK, { wall: M.white, coping: M.white, roof: mMembrane }, ring, yP, 0.9, fid, { wallThick: 0.4, corniceOut: 0.15 });
    const o = D.oval, ell = [];
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2; ell.push([o.cx + o.rx * Math.cos(t), o.cz + o.rz * Math.sin(t)]); }
    put(M.white, ext([ccw(ell)], yP, yP + 1.6));
    put(mDome, new THREE.SphereGeometry(1, 40, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(o.rx + 0.15, o.rise, o.rz + 0.15).translate(o.cx, yP + 1.6, o.cz));
    const k = D.skylight, y0 = yP + 0.7, yr = y0 + k.rise;
    bx(M.white, k.cx - k.w / 2 - 0.4, k.cx + k.w / 2 + 0.4, k.cz - k.d / 2 - 0.4, k.cz + k.d / 2 + 0.4, yP, y0);
    const c = [[k.cx - k.w / 2, k.cz - k.d / 2], [k.cx + k.w / 2, k.cz - k.d / 2], [k.cx + k.w / 2, k.cz + k.d / 2], [k.cx - k.w / 2, k.cz + k.d / 2]];
    const ridge = [[k.cx - (k.w - k.d) / 2, k.cz], [k.cx + (k.w - k.d) / 2, k.cz]];
    const P3 = ([x, z], y) => [x, y, z];
    put(M.skyGlass, tris([...quad(P3(c[0], y0), P3(c[1], y0), P3(ridge[1], yr), P3(ridge[0], yr)), ...quad(P3(c[2], y0), P3(c[3], y0), P3(ridge[0], yr), P3(ridge[1], yr)),
      P3(c[3], y0), P3(c[0], y0), P3(ridge[0], yr), P3(c[1], y0), P3(c[2], y0), P3(ridge[1], yr)]));
    const rib = (a, b) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const g = new THREE.BoxGeometry(0.14, 0.14, l);
      g.lookAt(new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
      put(M.dark, g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.05, (a[2] + b[2]) / 2));
    };
    rib(P3(c[0], y0), P3(ridge[0], yr)); rib(P3(c[3], y0), P3(ridge[0], yr)); rib(P3(c[1], y0), P3(ridge[1], yr)); rib(P3(c[2], y0), P3(ridge[1], yr));
    rib(P3(ridge[0], yr), P3(ridge[1], yr));
    for (let i = 1; i < 4; i++) {
      const x = c[0][0] + k.w * i / 4, xr = Math.max(ridge[0][0], Math.min(ridge[1][0], x));
      rib([x, y0, c[0][1]], [xr, yr, k.cz]); rib([x, y0, c[3][1]], [xr, yr, k.cz]);
    }
    /* Plant yard between the drum and the skylight, behind a louvred screen. */
    bx(M.louver, -650.5, -622.5, 1302.5, 1303.0, yP, yP + 3.0);
    bx(M.louver, -650.5, -622.5, 1316.0, 1316.5, yP, yP + 3.0);
    for (let x = -647; x <= -626; x += 4.2) for (const z of [1306.5, 1312.0]) {
      bx(M.cream, x - 1.4, x + 1.4, z - 1.1, z + 1.1, yP, yP + 1.6);
      put(M.dark, cyl(x - 0.6, z, yP + 1.6, 0.25, 0.5, 0.5, 10));
      put(M.dark, cyl(x + 0.6, z, yP + 1.6, 0.25, 0.5, 0.5, 10));
    }
  }
  const noTree = ctx.CUSTOM_NO_TREE_RECTS || (ctx.CUSTOM_NO_TREE_RECTS = []);
  for (const r of HI_NO_TREE_RECTS) noTree.push([...r]);
  {
    const P = HI_PORTE;
    registerParcelExclusion(ctx, (P.x0 + P.x1) / 2, (P.z0 + P.z1) / 2, (P.x1 - P.x0) / 2 + 1, (P.z1 - P.z0) / 2 + 1, 0, 'hi_porte_cochere');
  }
  return { slabRoof: yS, wingRoof: yW };
}
