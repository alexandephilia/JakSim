import * as THREE from 'three';
import { put3DText, mk3DChannelMat } from './text-3d.js';
import { planMinimarket } from './minimarket-plan.js';

const NULL_LMK = { put() {} };

/* 3D Indomaret / Alfamart / Alfamidi stores: extruded logo panels and channel letters that light at night, a blade sign on
   ruko-sized units and a traffic-facing pylon on lots with a yard. h: { shop, yard, umbrella, stringLights, tin } from street-lots. */
export function createMinimarketKit(ctx, K, h) {
  const { LMK, box, cyl, lampLM, patch, rep, stoneLM } = ctx;
  const { glass, iron, outFrame, solid, white, upright } = K, tin = h.tin;
  const red = solid(0xc8222b, 'mmRed', 0.42), blue = solid(0x0d5bb0, 'mmBlue', 0.42), yellow = solid(0xf0b90f, 'mmYellow', 0.46);
  const steel = solid(0x6c7278, 'mmSteel', 0.38, 0.55), soffit = solid(0xeeeeea, 'mmSoffit', 0.5), tile = solid(0xd9d7d0, 'mmTile', 0.32), dark = solid(0x24272b, 'mmDark', 0.5);
  const ch = (key, hex, glow, o) => mk3DChannelMat(patch, rep, key, hex, glow, o);
  const lBlue = ch('mmLBlue', 0x1257c4, 'vec3(0.35, 0.62, 1.45)', { nightGlow: 1.7 }), lRed = ch('mmLRed', 0xd61027, 'vec3(1.45, 0.28, 0.25)', { nightGlow: 1.7 });
  const lYel = ch('mmLYel', 0xefcf00, 'vec3(1.4, 1.1, 0.3)', { nightGlow: 1.4 }), boxFace = ch('mmBoxFace', 0xf7f6f1, 'vec3(1.15, 1.15, 1.1)', { dayGlow: 0.2, nightGlow: 0.62, roughness: 0.4, metalness: 0.05 });

  /* Rounded panel in the frame's (u, y) plane, extruded towards +v from v0 */
  const rounded = (cu, cy, w, hh, r, seg = 5) => {
    const pts = [], q = Math.min(r, w / 2, hh / 2);
    for (const [ox, oy, a0] of [[w / 2 - q, hh / 2 - q, 0], [-w / 2 + q, hh / 2 - q, Math.PI / 2], [-w / 2 + q, -hh / 2 + q, Math.PI], [w / 2 - q, -hh / 2 + q, Math.PI * 1.5]]) {
      for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * Math.PI / 2; pts.push([cu + ox + Math.cos(a) * q, cy + oy + Math.sin(a) * q]); }
    }
    return pts;
  };
  const word = (mat, t, fr, u, v, y, hgt, fid, italic = 0.22) => {
    const [x, z] = fr.P(u, v); return put3DText(LMK, mat, t, x, y, z, fr.v[0], fr.v[1], hgt, 0.09, fid, 0.05, 0.04, { italic });
  };
  const width = (t, hgt) => put3DText(NULL_LMK, null, t, 0, 0, 0, 0, 1, hgt, 0.09, -1, 0.05, 0.04, { italic: 0.22 });

  /* Logo plate: white rounded lightbox, 3D wordmark proud of it. Face looks along fr.v. w: plate width. */
  const logo = (fam, brand, fr, u, v, y, w, fid) => {
    const hh = w * (fam === 'alfamart' ? 0.34 : 0.4);
    LMK.put(boxFace, upright(fr, rounded(u, y + hh / 2, w, hh, hh * 0.45), 0.14, v - 0.14), fid);
    if (fam === 'indomaret') {
      const th = hh * 0.42; let tw = width('Indomaret', th); const k = Math.min(1, (w * 0.82) / tw);
      word(lBlue, 'Indomaret', fr, u, v + 0.01, y + hh * 0.36, th * k, fid);
      for (const [m, dy] of [[lRed, 0.2], [lYel, 0.12]]) LMK.put(m, box(fr, u, v + 0.03, y + hh * dy, w * 0.66, hh * 0.06, 0.06), fid);
    } else {
      const tail = brand === 'alfamidi' ? 'midi' : 'mart', th0 = hh * 0.46, wa = width('Alfa', th0), wb = width(tail, th0), k = Math.min(1, (w * 0.84) / (wa + wb + th0 * 0.05));
      const th = th0 * k, a = wa * k, b = wb * k, u0 = u - (a + b) / 2;
      word(lBlue, 'Alfa', fr, u0 + a / 2, v + 0.01, y + hh * 0.27, th, fid);
      word(lRed, tail, fr, u0 + a + b / 2 + th * 0.04, v + 0.01, y + hh * 0.27, th, fid);
    }
    return hh;
  };
  /* Same plate on both faces of a cabinet whose centre is (x, z) and whose faces look along ±n */
  const cabinet = (fam, brand, x, z, n, y, w, hgt, depth, fid, frameMat) => {
    const f = outFrame(x, z, n[0], n[1]);
    LMK.put(frameMat, box(f, 0, 0, y, w + 0.24, hgt + 0.24, depth), fid);
    for (const s of [1, -1]) {
      const g = outFrame(...f.P(0, s * depth / 2), n[0] * s, n[1] * s), hh = w * (fam === 'alfamart' ? 0.34 : 0.4);
      logo(fam, brand, g, 0, 0.02, y + (hgt - hh) / 2 + 0.12, w, fid);
    }
  };

  const fasciaBands = fam => fam === 'alfamart' ? [[red, 0.82], [yellow, 0.3], [white, 0.06]] : [[blue, 0.52], [yellow, 0.22], [red, 0.3]];

  return function buildMinimarket(l, fr, L, seed, fid) {
    const p = planMinimarket(l, L), { su, sw, sd, sv, front } = L, fam = p.family;
    const GF = p.variant === 'flagship' ? 4.2 : 3.6, H = p.variant === 'flagship' ? (fam === 'alfamart' ? 7.4 : 5.4) : 4.6;
    const put = h.shop(fr, L, H, white, fid, fam === 'alfamart' ? tin : dark);
    /* Bright shop ceiling seen through the glazing */
    put(lampLM, box(fr, su, front - sd / 2, GF - 0.3, sw - 1.2, 0.06, sd - 1.8));
    if (fam === 'alfamart' && p.variant === 'flagship') { put(white, box(fr, su, front - 0.2, H - 1.2, sw + 0.2, 1.2, 0.4)); for (let i = 0; i < Math.floor(sw / 2.4); i++) put(glass, box(fr, su - sw / 2 + 1.3 + i * 2.4, front + 0.02, GF + 0.9, 1.6, 1.4, 0.06)); }

    /* Fascia bands wrap the front and return along both flanks */
    let y = GF + (p.variant === 'flagship' ? 1.45 : 1.15);
    for (const [m, hh] of fasciaBands(fam)) {
      y -= hh;
      put(m, box(fr, su, front + 0.42, y, sw + 0.34, hh, 0.9));
      for (const s of [-1, 1]) put(m, box(fr, su + s * (sw / 2 + 0.1), front - 0.25, y, 0.18, hh, 1.4));
    }
    const fTop = GF + (p.variant === 'flagship' ? 1.45 : 1.15);
    const pw = Math.min(p.variant === 'flagship' ? 5.6 : 4.4, sw * 0.6), lh = pw * (fam === 'alfamart' ? 0.34 : 0.4);
    logo(fam, l.brand, fr, su, front + 0.9, Math.max(GF + 0.05, fTop - lh - 0.1), pw, fid);

    /* Canopy: Indomaret on columns, Alfamart cantilevered on knee brackets */
    const cd = p.variant === 'compact' ? 1.1 : fam === 'indomaret' ? 2.0 : 1.45;
    put(soffit, box(fr, su, front + cd / 2, GF - 0.22, sw + 0.3, 0.22, cd));
    put(lampLM, box(fr, su, front + cd * 0.55, GF - 0.25, sw * 0.82, 0.04, 0.22));
    if (fam === 'indomaret' && p.variant !== 'compact') {
      const n = Math.max(2, Math.round(sw / 3.2));
      for (let i = 0; i <= n; i++) { const [x, z] = fr.P(su - sw / 2 + 0.2 + i * (sw - 0.4) / n, front + cd - 0.2); put(stoneLM, cyl(x, z, -0.15, 0.55, 0.26, 0.26, 10)); put(steel, cyl(x, z, 0.4, GF - 0.62, 0.11, 0.11, 10)); }
    } else {
      for (const s of [-1, 1]) put(steel, upright(fr, [[su + s * (sw / 2 - 0.1) - 0.06, GF - 1.4], [su + s * (sw / 2 - 0.1) + 0.06, GF - 1.4], [su + s * (sw / 2 - 0.1) + 0.06, GF - 0.22], [su + s * (sw / 2 - 0.1) - 0.06, GF - 0.22]], cd - 0.15, front));
      for (const s of [-1, 1]) { const [x0, z0] = fr.P(su + s * (sw / 2 - 0.1), front + 0.1), [x1, z1] = fr.P(su + s * (sw / 2 - 0.1), front + cd - 0.2); const len = Math.hypot(x1 - x0, z1 - z0); const g = new THREE.CylinderGeometry(0.05, 0.05, Math.hypot(len, 1.15), 6).rotateX(Math.atan2(len, 1.15)).rotateY(-Math.atan2(z1 - z0, x1 - x0) + Math.PI / 2).translate((x0 + x1) / 2, GF - 0.8, (z0 + z1) / 2); put(steel, g); }
    }
    /* Veranda: tiled step, ramp, trolley bay, bins, gallon cage, ATM booth on the wider formats */
    put(tile, box(fr, su, front + cd / 2, -0.15, sw, 0.39, cd + 0.2));
    put(tile, box(fr, su + sw * 0.3, front + cd + 0.6, -0.15, 1.4, 0.3, 1.0));
    put(fam === 'alfamart' ? yellow : blue, cyl(...fr.P(su - sw / 2 + 0.6, front + cd - 0.35), 0.24, 0.85, 0.27, 0.24, 10));
    put(iron, box(fr, su + sw / 2 - 0.9, front + 0.55, 0.24, 1.2, 1.3, 0.7)); for (let i = 0; i < 3; i++) put(glass, cyl(...fr.P(su + sw / 2 - 1.3 + i * 0.4, front + 0.55), 0.3 + (i % 2) * 0.45, 0.42, 0.14, 0.14, 8));
    if (p.variant !== 'compact') {
      const au = su - sw / 2 + 1.6; put(white, box(fr, au, front + 0.4, 0.24, 1.4, 2.4, 1.0)); put(glass, box(fr, au, front + 0.92, 0.5, 1.1, 1.8, 0.06)); put(fam === 'alfamart' ? red : blue, box(fr, au, front + 0.93, 2.25, 1.3, 0.3, 0.05));
    }
    /* Rooftop: AC condensers and a water tank */
    for (let i = 0; i < Math.min(3, Math.floor(sw / 3.5)); i++) put(tin, box(fr, su - sw / 2 + 1.4 + i * 1.5, front - sd + 1.2, H, 1.0, 0.7, 0.45));

    if (p.terrace) {
      put(solid(0x6b4a2e, 'mmDeck', 0.7), box(fr, su - sw * 0.18, front + cd + 1.6, -0.12, sw * 0.5, 0.34, 2.6));
      for (let i = 0; i < Math.max(1, Math.floor(sw * 0.5 / 3.2)); i++) h.umbrella(fr, su - sw * 0.38 + i * 3.2, front + cd + 1.7, i % 2 ? white : solid(0x1f6b45, 'mmPointGreen', 0.6));
      h.stringLights(fr, su - sw * 0.42, su + sw * 0.06, front + cd + 0.4, GF - 0.4);
    }
    h.yard(l, fr, L, seed, { cars: p.variant === 'flagship' ? 3 : 2, bikes: p.variant === 'compact' ? 3 : 6 });

    if (p.blade) {
      /* Projecting blade on a bracket, faces along the street */
      const [x, z] = fr.P(p.blade.u, p.blade.v), n = [fr.u[0], fr.u[1]];
      put(steel, box(fr, p.blade.u, p.blade.v - 0.4, GF + 0.95, 0.08, 0.08, 1.1));
      cabinet(fam, l.brand, x, z, n, GF + 0.2, 1.05, 0.9, 0.24, fid, fam === 'alfamart' ? red : blue);
    }
    if (p.pylon) {
      const { u, v, h: PH, cantilever } = p.pylon, [x, z] = fr.P(u, v), n = [fr.u[0], fr.u[1]];
      LMK.put(stoneLM, box(fr, u, v, -0.15, 1.9, 0.6, 1.2), fid);
      const cw = PH > 7 ? 2.8 : 2.4, ch2 = cw * (fam === 'alfamart' ? 0.34 : 0.4) + 0.5;
      if (cantilever) {
        /* Alfamart L-pole: one mast at the planter, the cabinet hung from an arm reaching over the verge */
        const [mx, mz] = fr.P(u, v - 0.4); LMK.put(steel, cyl(mx, mz, 0.4, PH, 0.16, 0.13, 12), fid);
        LMK.put(steel, box(fr, u, v + 0.25, PH - 0.3, 0.18, 0.22, 1.5), fid);
        const [cx, cz] = fr.P(u, v + 0.9);
        cabinet(fam, l.brand, cx, cz, n, PH - 0.4 - ch2, cw, ch2, 0.42, fid, red);
        LMK.put(yellow, box(outFrame(cx, cz, n[0], n[1]), 0, 0, PH - 0.4 - ch2 - 0.32, cw + 0.24, 0.3, 0.46), fid);
      } else {
        /* Indomaret twin-post totem: cabinet on two posts, a lit service strip below */
        const pf = outFrame(x, z, n[0], n[1]);
        for (const s of [-1, 1]) LMK.put(steel, box(pf, s * (cw / 2 - 0.15), 0, 0.4, 0.22, PH - ch2, 0.22), fid);
        cabinet(fam, l.brand, x, z, n, PH - ch2, cw, ch2, 0.44, fid, blue);
        LMK.put(boxFace, box(pf, 0, 0, PH - ch2 - 0.75, cw - 0.2, 0.5, 0.3), fid);
        for (const [m, du] of [[lRed, -0.6], [lYel, 0], [lBlue, 0.6]]) LMK.put(m, box(pf, du * (cw / 2.4), 0, PH - ch2 - 0.68, 0.5, 0.36, 0.34), fid);
        if (p.variant === 'flagship') cabinet(fam, l.brand, x, z, n, PH - ch2 - 1.45, cw * 0.7, 0.62, 0.36, fid, solid(0x1f6b45, 'mmPointGreen', 0.6));
      }
    }
    return p;
  };
}
