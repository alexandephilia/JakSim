import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { put3DText } from '../landmarks/text-3d.js';
import { srgbToLinear } from './material-roles.js';

/* Brand-atlas ids whose flat lightbox face becomes a sculpted 3D logo (realworld-registry rows 0-3, 41, 42). */
export const MINIMARKET_LOGO_IDS = Object.freeze({
  0: { family: 'indomaret', tail: '' }, 1: { family: 'indomaret', tail: 'Point' }, 42: { family: 'indomaret', tail: '', pylon: true },
  2: { family: 'alfamart', tail: 'mart' }, 3: { family: 'alfamart', tail: 'midi' }, 41: { family: 'alfamart', tail: 'mart', pylon: true },
});

const HEX = { white: 0xf7f6f1, blue: 0x1257c4, red: 0xd61027, yellow: 0xefcf00, green: 0x1f8a3b, rim: 0xc9ccd0 };
const lin = hex => [srgbToLinear(((hex >> 16) & 255) / 255), srgbToLinear(((hex >> 8) & 255) / 255), srgbToLinear((hex & 255) / 255)];

function paint(g, hex) {
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const [r, gg, b] = lin(hex), n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = r; c[i * 3 + 1] = gg; c[i * 3 + 2] = b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/* Rounded slab in the XY plane, z from z0 to z0 + d */
function slab(cx, cy, w, h, r, z0, d) {
  const q = Math.min(r, w / 2, h / 2), s = new THREE.Shape(), x0 = cx - w / 2, y0 = cy - h / 2;
  s.moveTo(x0 + q, y0); s.lineTo(x0 + w - q, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + q); s.lineTo(x0 + w, y0 + h - q);
  s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - q, y0 + h); s.lineTo(x0 + q, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - q); s.lineTo(x0, y0 + q); s.quadraticCurveTo(x0, y0, x0 + q, y0);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, z0);
}

/* Glyph runs collected from put3DText, facing +z, baseline at y, centred on x */
function letters(text, x, y, z, h, out, hex) {
  const sink = { put: (_m, g) => out.push(paint(g, hex)) };
  put3DText(sink, null, text, x, y, z, 0, 1, h, h * 0.22, -1, 0.05, 0.004, { italic: 0.22 });
}
const NULL_SINK = { put() {} };
const textWidth = (text, h) => put3DText(NULL_SINK, null, text, 0, 0, 0, 0, 1, h, h * 0.22, -1, 0.05, 0.004, { italic: 0.22 });

/* Unit logo: 1 wide, aspect tall, centred on the origin, looking along +z, its back plate starting at z = 0. */
function unitLogo(spec, aspect) {
  const parts = [], H = aspect, top = H / 2;
  parts.push(paint(slab(0, 0, 1, H, H * 0.22, -0.06, 0.06), HEX.rim));
  parts.push(paint(slab(0, 0, 0.95, H - 0.05, H * 0.2, -0.02, 0.03), HEX.white));
  if (spec.family === 'indomaret') {
    const th0 = H * 0.36, k = Math.min(1, 0.8 / textWidth('Indomaret', th0)), th = th0 * k;
    const y = spec.tail ? top - H * 0.52 : top - H * 0.6;
    letters('Indomaret', spec.tail ? -0.05 : 0, y, 0.008, th, parts, HEX.blue);
    for (const [hex, yy] of [[HEX.red, y - H * 0.11], [HEX.yellow, y - H * 0.2]]) parts.push(paint(slab(spec.tail ? -0.05 : 0, yy, 0.64, H * 0.06, 0.01, 0.008, 0.012), hex));
    if (spec.tail) { parts.push(paint(slab(0.33, -top + H * 0.2, 0.24, H * 0.2, 0.03, 0.008, 0.012), HEX.green)); letters('Point', 0.33, -top + H * 0.13, 0.02, H * 0.13, parts, HEX.white); }
  } else {
    const th0 = H * 0.4, wa = textWidth('Alfa', th0), wb = textWidth(spec.tail, th0), k = Math.min(1, 0.82 / (wa + wb + 0.02)), th = th0 * k, a = wa * k, b = wb * k, u0 = -(a + b) / 2;
    const y = top - H * 0.58;
    letters('Alfa', u0 + a / 2, y, 0.008, th, parts, HEX.blue);
    letters(spec.tail, u0 + a + b / 2 + 0.01, y, 0.008, th, parts, HEX.red);
    parts.push(paint(slab(0, -top + H * 0.16, 0.86, H * 0.08, 0.01, 0.008, 0.012), HEX.red));
    parts.push(paint(slab(0, -top + H * 0.07, 0.86, H * 0.05, 0.01, 0.008, 0.012), HEX.yellow));
  }
  /* Back plate rests on the lightbox face: nothing sinks into the fascia or the wall behind it. */
  return mergeGeometries(parts).translate(0, 0, 0.06);
}

const CACHE = new Map();
/* World-space 3D logo for a brand-sign slot (x, y, z centre, yaw ang, face sw x sh), or null for other brands. */
export function minimarketLogoGeo(brandId, x, y, z, ang, sw, sh) {
  const spec = MINIMARKET_LOGO_IDS[brandId];
  if (!spec || !(sw > 0) || !(sh > 0)) return null;
  const aspect = Math.round((sh / sw) * 20) / 20 || 0.5, key = brandId + '|' + aspect;
  let unit = CACHE.get(key);
  if (!unit) { unit = unitLogo(spec, aspect); CACHE.set(key, unit); }
  return unit.clone().scale(sw, sw, sw).rotateY(ang).translate(x, y, z);
}
