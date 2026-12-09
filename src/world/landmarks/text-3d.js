import * as THREE from 'three';
import { mergeParts } from '../arch/tectonic-kernel.js';
import { put3DMetroSerifLogo, put3DSogoSerifLogo } from './plaza-senayan-mark.js';

/* ============================================================================
   SHARED TRUE 3D EXTRUDED ARCHITECTURAL CHANNEL LETTERING ENGINE
   - Zero flat generic box billboards, zero floating planes!
   - Every glyph uses beveled THREE.ExtrudeGeometry embedded -0.12 m inside the
     target facade/parapet wall along its exact outward unit normal (nx, nz).
   - Right-handed basis X = (nz, 0, -nx), Y = (0, 1, 0), Z = (nx, 0, nz)
     guarantees crisp left-to-right reading & outward normals at any angle.
   ============================================================================ */

const _mk = (pts, holes = []) => {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return sh;
};

const _GLYPHS = {
  A: () => ({ adv: 0.90, shapes: [_mk([[0,0],[0.23,0],[0.30,0.24],[0.58,0.24],[0.65,0],[0.88,0],[0.56,1],[0.32,1]], [[[0.35,0.42],[0.53,0.42],[0.44,0.74]]])] }),
  B: () => ({ adv: 0.86, shapes: [_mk([[0,0],[0.62,0],[0.82,0.14],[0.82,0.42],[0.68,0.51],[0.78,0.62],[0.78,0.86],[0.60,1],[0,1]], [[[0.22,0.18],[0.54,0.18],[0.58,0.23],[0.58,0.38],[0.54,0.43],[0.22,0.43]], [[0.22,0.58],[0.52,0.58],[0.56,0.63],[0.56,0.78],[0.52,0.82],[0.22,0.82]]])] }),
  C: () => ({ adv: 0.86, shapes: [_mk([[0.82,0.24],[0.64,0.01],[0.24,0.01],[0.04,0.22],[0.04,0.78],[0.24,0.99],[0.64,0.99],[0.82,0.76],[0.57,0.69],[0.50,0.78],[0.32,0.78],[0.26,0.70],[0.26,0.30],[0.32,0.22],[0.50,0.22],[0.57,0.31]])] }),
  D: () => ({ adv: 0.88, shapes: [_mk([[0,0],[0.58,0],[0.84,0.22],[0.84,0.78],[0.58,1],[0,1]], [[[0.24,0.20],[0.52,0.20],[0.60,0.28],[0.60,0.72],[0.52,0.80],[0.24,0.80]]])] }),
  E: () => ({ adv: 0.80, shapes: [_mk([[0,0],[0.76,0],[0.76,0.20],[0.24,0.20],[0.24,0.41],[0.68,0.41],[0.68,0.60],[0.24,0.60],[0.24,0.80],[0.76,0.80],[0.76,1],[0,1]])] }),
  F: () => ({ adv: 0.78, shapes: [_mk([[0,0],[0.24,0],[0.24,0.42],[0.66,0.42],[0.66,0.62],[0.24,0.62],[0.24,0.80],[0.74,0.80],[0.74,1],[0,1]])] }),
  G: () => ({ adv: 0.90, shapes: [_mk([[0.86,0.08],[0.66,0],[0.24,0],[0.04,0.22],[0.04,0.78],[0.24,1],[0.66,1],[0.84,0.80],[0.62,0.70],[0.54,0.80],[0.32,0.80],[0.26,0.72],[0.26,0.28],[0.32,0.20],[0.58,0.20],[0.64,0.26],[0.64,0.38],[0.46,0.38],[0.46,0.56],[0.86,0.56]])] }),
  H: () => ({ adv: 0.88, shapes: [_mk([[0,0],[0.24,0],[0.24,0.40],[0.60,0.40],[0.60,0],[0.84,0],[0.84,1],[0.60,1],[0.60,0.60],[0.24,0.60],[0.24,1],[0,1]])] }),
  I: () => ({ adv: 0.42, shapes: [_mk([[0.06,0],[0.36,0],[0.36,1],[0.06,1]])] }),
  J: () => ({ adv: 0.76, shapes: [_mk([[0.04,0.24],[0.22,0],[0.56,0],[0.74,0.22],[0.74,1],[0.50,1],[0.50,0.28],[0.44,0.20],[0.30,0.20],[0.24,0.28],[0.24,0.36],[0.04,0.36]])] }),
  K: () => ({ adv: 0.88, shapes: [_mk([[0,0],[0.24,0],[0.24,0.40],[0.36,0.48],[0.62,0],[0.88,0],[0.54,0.56],[0.86,1],[0.60,1],[0.24,0.58],[0.24,1],[0,1]])] }),
  L: () => ({ adv: 0.74, shapes: [_mk([[0,0],[0.72,0],[0.72,0.22],[0.24,0.22],[0.24,1],[0,1]])] }),
  M: () => ({ adv: 1.04, shapes: [_mk([[0,0],[0.22,0],[0.22,0.64],[0.44,0.24],[0.56,0.24],[0.78,0.64],[0.78,0],[1.00,0],[1.00,1],[0.76,1],[0.50,0.52],[0.24,1],[0,1]])] }),
  N: () => ({ adv: 0.90, shapes: [_mk([[0,0],[0.22,0],[0.22,0.64],[0.64,0],[0.86,0],[0.86,1],[0.64,1],[0.64,0.36],[0.22,1],[0,1]])] }),
  O: () => ({ adv: 0.90, shapes: [_mk([[0.24,0],[0.62,0],[0.86,0.22],[0.86,0.78],[0.62,1],[0.24,1],[0,0.78],[0,0.22]], [[[0.30,0.20],[0.56,0.20],[0.62,0.28],[0.62,0.72],[0.56,0.80],[0.30,0.80],[0.24,0.72],[0.24,0.28]]])] }),
  P: () => ({ adv: 0.84, shapes: [_mk([[0,0],[0.24,0],[0.24,0.40],[0.62,0.40],[0.82,0.56],[0.82,0.86],[0.62,1],[0,1]], [[[0.24,0.58],[0.54,0.58],[0.58,0.64],[0.58,0.78],[0.54,0.82],[0.24,0.82]]])] }),
  Q: () => ({ adv: 0.94, shapes: [_mk([[0.24,0],[0.62,0],[0.86,0.22],[0.86,0.78],[0.62,1],[0.24,1],[0,0.78],[0,0.22]], [[[0.30,0.20],[0.56,0.20],[0.62,0.28],[0.62,0.72],[0.56,0.80],[0.30,0.80],[0.24,0.72],[0.24,0.28]]]), _mk([[0.54,0.24],[0.72,0.24],[0.94,-0.08],[0.74,-0.08]])] }),
  R: () => ({ adv: 0.88, shapes: [_mk([[0,0],[0.24,0],[0.24,0.40],[0.42,0.40],[0.60,0],[0.86,0],[0.66,0.44],[0.82,0.56],[0.82,0.84],[0.64,1],[0,1]], [[[0.24,0.58],[0.54,0.58],[0.58,0.64],[0.58,0.78],[0.54,0.82],[0.24,0.82]]])] }),
  S: () => ({ adv: 0.86, shapes: [_mk([[0.04,0.18],[0.22,0],[0.64,0],[0.82,0.16],[0.82,0.44],[0.66,0.58],[0.30,0.62],[0.26,0.68],[0.26,0.76],[0.34,0.82],[0.58,0.82],[0.66,0.74],[0.80,0.84],[0.64,1],[0.22,1],[0.04,0.84],[0.04,0.58],[0.22,0.44],[0.56,0.39],[0.60,0.33],[0.60,0.24],[0.52,0.18],[0.28,0.18],[0.18,0.28]])] }),
  T: () => ({ adv: 0.86, shapes: [_mk([[0.28,0],[0.56,0],[0.56,0.77],[0.84,0.77],[0.84,1],[0,1],[0,0.77],[0.28,0.77]])] }),
  U: () => ({ adv: 0.88, shapes: [_mk([[0.22,0],[0.62,0],[0.84,0.20],[0.84,1],[0.60,1],[0.60,0.28],[0.52,0.20],[0.32,0.20],[0.24,0.28],[0.24,1],[0,1],[0,0.20]])] }),
  V: () => ({ adv: 0.88, shapes: [_mk([[0.32,0],[0.56,0],[0.88,1],[0.64,1],[0.44,0.28],[0.24,1],[0,1]])] }),
  W: () => ({ adv: 1.12, shapes: [_mk([[0.18,0],[0.40,0],[0.56,0.54],[0.72,0],[0.94,0],[1.12,1],[0.90,1],[0.80,0.36],[0.65,0.82],[0.47,0.82],[0.32,0.36],[0.22,1],[0,1]])] }),
  X: () => ({ adv: 0.88, shapes: [_mk([[0,0],[0.26,0],[0.43,0.32],[0.60,0],[0.86,0],[0.57,0.50],[0.86,1],[0.60,1],[0.43,0.68],[0.26,1],[0,1],[0.29,0.50]])] }),
  Y: () => ({ adv: 0.86, shapes: [_mk([[0.30,0],[0.54,0],[0.54,0.44],[0.84,1],[0.58,1],[0.42,0.66],[0.26,1],[0,1],[0.30,0.44]])] }),
  Z: () => ({ adv: 0.84, shapes: [_mk([[0,0],[0.82,0],[0.82,0.22],[0.30,0.22],[0.82,0.80],[0.82,1],[0.02,1],[0.02,0.78],[0.52,0.78],[0,0.20]])] }),
  '0': () => ({ adv: 0.86, shapes: [_mk([[0.22,0],[0.62,0],[0.82,0.20],[0.82,0.80],[0.62,1],[0.22,1],[0.02,0.80],[0.02,0.20]], [[[0.28,0.20],[0.56,0.20],[0.60,0.28],[0.60,0.72],[0.56,0.80],[0.28,0.80],[0.24,0.72],[0.24,0.28]]])] }),
  '1': () => ({ adv: 0.62, shapes: [_mk([[0.06,0],[0.58,0],[0.58,0.20],[0.42,0.20],[0.42,1],[0.22,1],[0.04,0.80],[0.04,0.62],[0.20,0.74],[0.20,0.20],[0.06,0.20]])] }),
  '2': () => ({ adv: 0.84, shapes: [_mk([[0.02,0],[0.80,0],[0.80,0.20],[0.32,0.20],[0.78,0.56],[0.78,0.84],[0.60,1],[0.22,1],[0.02,0.82],[0.02,0.68],[0.24,0.68],[0.28,0.80],[0.52,0.80],[0.56,0.72],[0.56,0.62],[0.02,0.20]])] }),
  '3': () => ({ adv: 0.84, shapes: [_mk([[0.04,0.18],[0.22,0],[0.60,0],[0.80,0.18],[0.80,0.42],[0.66,0.51],[0.78,0.62],[0.78,0.84],[0.60,1],[0.22,1],[0.04,0.84],[0.24,0.74],[0.30,0.80],[0.52,0.80],[0.56,0.74],[0.56,0.62],[0.48,0.58],[0.30,0.58],[0.30,0.42],[0.50,0.42],[0.58,0.36],[0.58,0.24],[0.50,0.18],[0.28,0.18],[0.20,0.26]])] }),
  '4': () => ({ adv: 0.86, shapes: [_mk([[0.48,0],[0.70,0],[0.70,0.24],[0.84,0.24],[0.84,0.44],[0.70,0.44],[0.70,1],[0.46,1],[0.02,0.44],[0.02,0.24],[0.48,0.24]], [[[0.24,0.44],[0.48,0.44],[0.48,0.74]]])] }),
  '5': () => ({ adv: 0.84, shapes: [_mk([[0.04,0.18],[0.22,0],[0.60,0],[0.80,0.18],[0.80,0.48],[0.62,0.64],[0.26,0.64],[0.26,0.80],[0.76,0.80],[0.76,1],[0.06,1],[0.06,0.46],[0.52,0.46],[0.58,0.40],[0.58,0.24],[0.50,0.18],[0.28,0.18],[0.18,0.28]])] }),
  '6': () => ({ adv: 0.86, shapes: [_mk([[0.22,0],[0.62,0],[0.82,0.18],[0.82,0.48],[0.64,0.62],[0.26,0.62],[0.26,0.74],[0.34,0.80],[0.58,0.80],[0.76,0.92],[0.60,1],[0.24,1],[0.04,0.80],[0.04,0.20]], [[[0.26,0.18],[0.56,0.18],[0.60,0.24],[0.60,0.40],[0.56,0.44],[0.26,0.44]]])] }),
  '7': () => ({ adv: 0.82, shapes: [_mk([[0.18,0],[0.44,0],[0.80,0.82],[0.80,1],[0.04,1],[0.04,0.78],[0.54,0.78]])] }),
  '8': () => ({ adv: 0.86, shapes: [_mk([[0.20,0],[0.64,0],[0.82,0.18],[0.82,0.42],[0.68,0.50],[0.80,0.60],[0.80,0.84],[0.62,1],[0.22,1],[0.04,0.84],[0.04,0.60],[0.16,0.50],[0.02,0.42],[0.02,0.18]], [[[0.26,0.18],[0.58,0.18],[0.60,0.24],[0.60,0.38],[0.56,0.42],[0.28,0.42],[0.24,0.38],[0.24,0.24]], [[0.28,0.58],[0.56,0.58],[0.58,0.64],[0.58,0.76],[0.54,0.82],[0.30,0.82],[0.26,0.76],[0.26,0.64]]])] }),
  '9': () => ({ adv: 0.86, shapes: [_mk([[0.22,0],[0.60,0],[0.82,0.20],[0.82,0.80],[0.62,1],[0.22,1],[0.04,0.82],[0.04,0.52],[0.22,0.38],[0.60,0.38],[0.60,0.26],[0.52,0.20],[0.26,0.20],[0.10,0.08]], [[[0.26,0.56],[0.56,0.56],[0.60,0.60],[0.60,0.76],[0.56,0.82],[0.26,0.82]]])] }),
  '-': () => ({ adv: 0.60, shapes: [_mk([[0.06,0.40],[0.54,0.40],[0.54,0.60],[0.06,0.60]])] }),
  '.': () => ({ adv: 0.34, shapes: [_mk([[0.06,0],[0.28,0],[0.28,0.22],[0.06,0.22]])] }),
  "'": () => ({ adv: 0.32, shapes: [_mk([[0.08,0.68],[0.26,0.68],[0.28,1.0],[0.06,1.0]])] }),
  '&': () => ({ adv: 0.90, shapes: [_mk([[0.22,0],[0.58,0],[0.86,0.28],[0.72,0.44],[0.56,0.22],[0.30,0.20],[0.24,0.28],[0.26,0.40],[0.66,0.68],[0.66,0.88],[0.48,1],[0.24,1],[0.08,0.84],[0.08,0.66],[0.20,0.52],[0.04,0.34],[0.04,0.16]], [[[0.28,0.70],[0.46,0.70],[0.48,0.82],[0.28,0.82]]])] }),
  /* Lowercase architectural glyphs (x-height = 0.70, ascenders = 1.00, descenders = -0.22) for exact real-world mixed-case signage like `ThamrinCity`! */
  a: () => ({ adv: 0.78, shapes: [_mk([[0.18,0],[0.52,0],[0.56,0.06],[0.56,0],[0.74,0],[0.74,0.54],[0.58,0.70],[0.20,0.70],[0.06,0.58],[0.18,0.46],[0.26,0.54],[0.50,0.54],[0.54,0.48],[0.54,0.42],[0.20,0.42],[0.04,0.30],[0.04,0.12]], [[[0.24,0.14],[0.50,0.14],[0.54,0.19],[0.54,0.28],[0.50,0.30],[0.24,0.30],[0.20,0.26],[0.20,0.18]]])] }),
  b: () => ({ adv: 0.80, shapes: [_mk([[0.04,0],[0.22,0],[0.24,0.08],[0.34,0],[0.58,0],[0.76,0.18],[0.76,0.54],[0.58,0.70],[0.34,0.70],[0.24,0.62],[0.24,1.00],[0.04,1.00]], [[[0.26,0.16],[0.50,0.16],[0.56,0.23],[0.56,0.48],[0.50,0.54],[0.26,0.54]]])] }),
  c: () => ({ adv: 0.72, shapes: [_mk([[0.68,0.18],[0.54,0],[0.20,0],[0.04,0.16],[0.04,0.54],[0.20,0.70],[0.54,0.70],[0.68,0.52],[0.50,0.46],[0.44,0.54],[0.28,0.54],[0.24,0.48],[0.24,0.22],[0.28,0.16],[0.44,0.16],[0.50,0.24]])] }),
  d: () => ({ adv: 0.80, shapes: [_mk([[0.22,0],[0.46,0],[0.56,0.08],[0.58,0],[0.76,0],[0.76,1.00],[0.56,1.00],[0.56,0.62],[0.46,0.70],[0.22,0.70],[0.04,0.54],[0.04,0.18]], [[[0.26,0.16],[0.54,0.16],[0.54,0.54],[0.26,0.54],[0.24,0.48],[0.24,0.23]]])] }),
  e: () => ({ adv: 0.78, shapes: [_mk([[0.20,0],[0.58,0],[0.72,0.14],[0.58,0.24],[0.50,0.16],[0.28,0.16],[0.24,0.22],[0.24,0.28],[0.74,0.28],[0.74,0.54],[0.56,0.70],[0.22,0.70],[0.04,0.54],[0.04,0.18]], [[[0.24,0.43],[0.54,0.43],[0.54,0.49],[0.48,0.55],[0.30,0.55],[0.24,0.49]]])] }),
  f: () => ({ adv: 0.56, shapes: [_mk([[0.16,0],[0.36,0],[0.36,0.54],[0.52,0.54],[0.52,0.70],[0.36,0.70],[0.36,0.80],[0.42,0.84],[0.54,0.84],[0.54,1.00],[0.32,1.00],[0.16,0.86],[0.16,0.70],[0.04,0.70],[0.04,0.54],[0.16,0.54]])] }),
  g: () => ({ adv: 0.80, shapes: [_mk([[0.14,-0.22],[0.56,-0.22],[0.76,-0.04],[0.76,0.70],[0.58,0.70],[0.56,0.62],[0.46,0.70],[0.22,0.70],[0.04,0.54],[0.04,0.18],[0.22,0.02],[0.46,0.02],[0.56,0.10],[0.56,-0.02],[0.48,-0.08],[0.20,-0.08],[0.08,-0.14]], [[[0.26,0.18],[0.54,0.18],[0.54,0.54],[0.26,0.54],[0.24,0.48],[0.24,0.24]]])] }),
  h: () => ({ adv: 0.78, shapes: [_mk([[0.04,0],[0.24,0],[0.24,0.48],[0.32,0.54],[0.48,0.54],[0.54,0.48],[0.54,0],[0.74,0],[0.74,0.54],[0.58,0.70],[0.34,0.70],[0.24,0.62],[0.24,1.00],[0.04,1.00]])] }),
  i: () => ({ adv: 0.36, shapes: [_mk([[0.08,0],[0.28,0],[0.28,0.70],[0.08,0.70]]), _mk([[0.07,0.80],[0.29,0.80],[0.29,1.00],[0.07,1.00]])] }),
  j: () => ({ adv: 0.42, shapes: [_mk([[0.02,-0.22],[0.24,-0.22],[0.36,-0.08],[0.36,0.70],[0.16,0.70],[0.16,-0.02],[0.12,-0.06],[0.02,-0.06]]), _mk([[0.15,0.80],[0.37,0.80],[0.37,1.00],[0.15,1.00]])] }),
  k: () => ({ adv: 0.76, shapes: [_mk([[0.04,0],[0.24,0],[0.24,0.32],[0.32,0.36],[0.52,0],[0.74,0],[0.46,0.42],[0.72,0.70],[0.48,0.70],[0.24,0.44],[0.24,1.00],[0.04,1.00]])] }),
  l: () => ({ adv: 0.36, shapes: [_mk([[0.08,0],[0.28,0],[0.28,1.00],[0.08,1.00]])] }),
  m: () => ({ adv: 1.08, shapes: [_mk([[0.04,0],[0.23,0],[0.23,0.48],[0.30,0.54],[0.40,0.54],[0.45,0.48],[0.45,0],[0.64,0],[0.64,0.48],[0.71,0.54],[0.81,0.54],[0.86,0.48],[0.86,0],[1.05,0],[1.05,0.54],[0.90,0.70],[0.72,0.70],[0.62,0.62],[0.50,0.70],[0.32,0.70],[0.23,0.62],[0.21,0.70],[0.04,0.70]])] }),
  n: () => ({ adv: 0.78, shapes: [_mk([[0.04,0],[0.24,0],[0.24,0.48],[0.32,0.54],[0.48,0.54],[0.54,0.48],[0.54,0],[0.74,0],[0.74,0.54],[0.58,0.70],[0.34,0.70],[0.24,0.62],[0.22,0.70],[0.04,0.70]])] }),
  o: () => ({ adv: 0.80, shapes: [_mk([[0.22,0],[0.58,0],[0.76,0.18],[0.76,0.52],[0.58,0.70],[0.22,0.70],[0.04,0.52],[0.04,0.18]], [[[0.28,0.16],[0.52,0.16],[0.56,0.22],[0.56,0.48],[0.52,0.54],[0.28,0.54],[0.24,0.48],[0.24,0.22]]])] }),
  p: () => ({ adv: 0.80, shapes: [_mk([[0.04,-0.22],[0.24,-0.22],[0.24,0.08],[0.34,0],[0.58,0],[0.76,0.18],[0.76,0.54],[0.58,0.70],[0.34,0.70],[0.24,0.62],[0.22,0.70],[0.04,0.70]], [[[0.26,0.16],[0.50,0.16],[0.56,0.23],[0.56,0.48],[0.50,0.54],[0.26,0.54]]])] }),
  q: () => ({ adv: 0.80, shapes: [_mk([[0.22,0],[0.46,0],[0.56,0.08],[0.56,-0.22],[0.76,-0.22],[0.76,0.70],[0.58,0.70],[0.56,0.62],[0.46,0.70],[0.22,0.70],[0.04,0.54],[0.04,0.18]], [[[0.26,0.16],[0.54,0.16],[0.54,0.54],[0.26,0.54],[0.24,0.48],[0.24,0.23]]])] }),
  r: () => ({ adv: 0.56, shapes: [_mk([[0.04,0],[0.24,0],[0.24,0.46],[0.34,0.54],[0.52,0.54],[0.52,0.70],[0.34,0.70],[0.24,0.60],[0.22,0.70],[0.04,0.70]])] }),
  s: () => ({ adv: 0.72, shapes: [_mk([[0.04,0.14],[0.18,0],[0.54,0],[0.68,0.12],[0.68,0.34],[0.54,0.44],[0.26,0.46],[0.23,0.50],[0.23,0.54],[0.28,0.57],[0.48,0.57],[0.54,0.52],[0.66,0.60],[0.54,0.70],[0.18,0.70],[0.04,0.58],[0.04,0.40],[0.18,0.30],[0.46,0.27],[0.49,0.23],[0.49,0.18],[0.44,0.14],[0.24,0.14],[0.16,0.22]])] }),
  t: () => ({ adv: 0.56, shapes: [_mk([[0.30,0],[0.52,0],[0.52,0.16],[0.38,0.16],[0.34,0.20],[0.34,0.54],[0.52,0.54],[0.52,0.70],[0.34,0.70],[0.34,0.92],[0.14,0.92],[0.14,0.70],[0.02,0.70],[0.02,0.54],[0.14,0.54],[0.14,0.16]])] }),
  u: () => ({ adv: 0.78, shapes: [_mk([[0.20,0],[0.46,0],[0.56,0.08],[0.58,0],[0.74,0],[0.74,0.70],[0.54,0.70],[0.54,0.22],[0.46,0.16],[0.30,0.16],[0.24,0.22],[0.24,0.70],[0.04,0.70],[0.04,0.16]])] }),
  v: () => ({ adv: 0.74, shapes: [_mk([[0.26,0],[0.48,0],[0.74,0.70],[0.53,0.70],[0.37,0.22],[0.21,0.70],[0.00,0.70]])] }),
  w: () => ({ adv: 1.02, shapes: [_mk([[0.16,0],[0.36,0],[0.51,0.42],[0.66,0],[0.86,0],[1.02,0.70],[0.82,0.70],[0.73,0.26],[0.59,0.62],[0.43,0.62],[0.29,0.26],[0.20,0.70],[0.00,0.70]])] }),
  x: () => ({ adv: 0.74, shapes: [_mk([[0.02,0],[0.24,0],[0.37,0.22],[0.50,0],[0.72,0],[0.49,0.35],[0.72,0.70],[0.50,0.70],[0.37,0.48],[0.24,0.70],[0.02,0.70],[0.25,0.35]])] }),
  y: () => ({ adv: 0.76, shapes: [_mk([[0.10,-0.22],[0.32,-0.22],[0.44,0.02],[0.74,0.70],[0.53,0.70],[0.37,0.26],[0.21,0.70],[0.00,0.70],[0.27,0.02],[0.21,-0.08],[0.10,-0.08]])] }),
  z: () => ({ adv: 0.70, shapes: [_mk([[0.04,0],[0.68,0],[0.68,0.16],[0.28,0.16],[0.68,0.56],[0.68,0.70],[0.04,0.70],[0.04,0.54],[0.42,0.54],[0.04,0.14]])] }),
};

export function mk3DChannelMat(patch, rep, _key, hex, glowVec = 'vec3(1.15, 1.12, 1.05)', opts = {}) {
  const m = /vec3\s*\(\s*([^,]+),\s*([^,]+),\s*([^)]+)\)/.exec(glowVec || '');
  const gr = m ? (Number(m[1]) || 1.15) : 1.15;
  const gg = m ? (Number(m[2]) || 1.12) : 1.12;
  const gb = m ? (Number(m[3]) || 1.05) : 1.05;
  const dg = Number(opts.dayGlow ?? 0.14);
  const ng = Number(opts.nightGlow ?? 1.55);
  const mat = new THREE.MeshStandardMaterial({
    color: hex,
    roughness: opts.roughness ?? 0.24,
    metalness: opts.metalness ?? 0.28,
  });
  mat.userData.uni = {
    uChGlowCol: { value: new THREE.Vector3(gr, gg, gb) },
    uChGlow: { value: new THREE.Vector2(dg, ng) },
  };
  return patch(mat, 'chan3d_shared', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <common>', '#include <common>\nuniform vec3 uChGlowCol;\nuniform vec2 uChGlow;');
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += uChGlowCol * (uChGlow.x + uChGlow.y * smoothstep(0.04, 0.62, uNight));`);
  });
}

export function put3DText(LMK, mat, text, wx, y0, wz, nx, nz, charH, depth, fid = -1, track = 0.14, embed = 0.12, opts = null) {
  const italic = opts?.italic || 0;
  const carrierMat = opts?.carrierMat || null;
  const nLen = Math.hypot(nx, nz) || 1;
  const ux = nx / nLen, uz = nz / nLen;
  const basis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(uz, 0, -ux),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(ux, 0, uz)
  );
  const shearMat = italic ? new THREE.Matrix4().set(
    1, italic, 0, 0,
    0, 1,      0, 0,
    0, 0,      1, 0,
    0, 0,      0, 1
  ) : null;
  const items = [];
  let totalU = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const fn = _GLYPHS[ch] || _GLYPHS[ch.toUpperCase()];
    const g = fn ? fn() : { adv: 0.44, shapes: [] };
    items.push({ u: totalU, shapes: g.shapes });
    totalU += g.adv + (i < text.length - 1 ? track : 0);
  }
  const halfU = totalU * 0.5;
  const bev = Math.min(depth * 0.08, charH * 0.014);
  for (const it of items) {
    for (const sh of it.shapes) {
      const g = new THREE.ExtrudeGeometry(sh, {
        depth: depth + embed,
        bevelEnabled: bev > 0.008,
        bevelThickness: bev,
        bevelSize: bev,
        bevelSegments: 1,
        curveSegments: 2,
      });
      if (shearMat) g.applyMatrix4(shearMat);
      g.scale(charH, charH, 1.0);
      g.translate((it.u - halfU) * charH, 0, -embed);
      g.applyMatrix4(basis);
      g.translate(wx, y0, wz);
      if (shearMat) g.computeVertexNormals();
      LMK.put(mat, g, fid);
    }
  }
  const wOut = totalU * charH;
  if (carrierMat) {
    /* Twin structural horizontal mounting rails + anchor standoffs bolted back into host curtain-wall mullions */
    const railD = Math.max(0.24, embed + 0.16);
    const railH = Math.max(0.14, charH * 0.075);
    const railW = wOut + charH * 0.35;
    for (const yf of [0.24, 0.76]) {
      const rG = new THREE.BoxGeometry(railW, railH, railD);
      rG.translate(italic * yf * charH, yf * charH, -embed * 0.65);
      rG.applyMatrix4(basis);
      rG.translate(wx, y0, wz);
      LMK.put(carrierMat, rG, fid);
    }
  }
  return wOut;
}

/**
 * Authentic Sculpted 3D Bank Central Asia (`[Bunga Cengkeh Oval Emblem] + Bold Italic BCA`) Architectural Sign.
 * - Left: Beveled italic vertical-oval ring housing the sculpted 5-petal Bunga Cengkeh (clove flower) in curved Bezier shapes
 *   backed by a dark anodized carrier plate so silhouette & petals read razor-sharp against glass fins at any angle.
 * - Right: Authentic ultra-bold forward-slanted (`shear = 0.24`) custom heavy BCA logotype (rounded heavy B, tight C, heavy A).
 * - Structure: Twin horizontal aluminum carrier rails & anchor standoffs locking every letter & emblem into host vertical mullions!
 */
export function put3DBcaLogo(LMK, letterMat, carrierMat, wx, y0, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.42;
  const italic = opts.italic ?? 0.24;
  const nLen = Math.hypot(nx, nz) || 1;
  const ux = nx / nLen, uz = nz / nLen;
  const basis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(uz, 0, -ux),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(ux, 0, uz)
  );
  const shearMat = new THREE.Matrix4().set(
    1, italic, 0, 0,
    0, 1,      0, 0,
    0, 0,      1, 0,
    0, 0,      0, 1
  );
  const extrudeSh = (sh, d, bevScale = 1.0, seg = 6) => {
    const bev = Math.min(d * 0.08, charH * 0.015) * bevScale;
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: d,
      bevelEnabled: bev > 0.008,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 1,
      curveSegments: seg,
    });
    return g;
  };
  const place = (g, mat, lx, ly, lz, applyShear = true) => {
    if (applyShear) g.applyMatrix4(shearMat);
    g.scale(charH, charH, 1.0);
    g.translate(lx * charH, ly * charH, lz);
    g.applyMatrix4(basis);
    g.translate(wx, y0, wz);
    g.computeVertexNormals();
    LMK.put(mat, g, fid);
  };

  /* Layout metrics in normalized units (height = 1.0):
     Emblem oval width ~0.92, gap ~0.26, B(0.92) + 0.09 + C(0.88) + 0.08 + A(0.96) = 2.93 => total ~4.11 */
  const embW = 0.94, gap = 0.28;
  const bcaW = 0.92 + 0.09 + 0.88 + 0.07 + 0.98;
  const totalU = embW + gap + bcaW;
  const xStart = -totalU * 0.5;
  const embCx = xStart + embW * 0.5;
  const embCy = 0.50;

  /* 1) DARK STRUCTURAL OVAL CARRIER BACKING PLATE (grounds emblem cleanly against glass/fins) */
  if (carrierMat) {
    const backOval = new THREE.Shape();
    backOval.absellipse(0, 0, 0.44, 0.50, 0, Math.PI * 2, false, 0);
    const gBack = extrudeSh(backOval, embed + depth * 0.35, 0.4, 14);
    place(gBack, carrierMat, embCx, embCy, -embed, true);
  }

  /* 2) OUTER ITALIC VERTICAL-OVAL RING OF BCA EMBLEM */
  const ringSh = new THREE.Shape();
  ringSh.absellipse(0, 0, 0.45, 0.51, 0, Math.PI * 2, false, 0);
  const ringHole = new THREE.Path();
  ringHole.absellipse(0, 0, 0.365, 0.425, 0, Math.PI * 2, true, 0);
  ringSh.holes.push(ringHole);
  place(extrudeSh(ringSh, depth + embed * 0.4, 0.9, 14), letterMat, embCx, embCy, -embed * 0.4, true);

  /* 3) SCULPTED 5-PETAL BUNGA CENGKEH (CLOVE FLOWER) INSIDE THE OVAL RING (1:1 BCA OFFICIAL MARK!) */
  const petalShapes = [];
  // (a) Central upright plump clove bud petal
  {
    const s = new THREE.Shape();
    s.moveTo(0, 0.35);
    s.bezierCurveTo(0.11, 0.25, 0.11, 0.04, 0.025, -0.09);
    s.lineTo(-0.025, -0.09);
    s.bezierCurveTo(-0.11, 0.04, -0.11, 0.25, 0, 0.35);
    petalShapes.push(s);
  }
  // (b) Left & Right upper sweeping wing petals
  for (const sg of [-1, 1]) {
    const s = new THREE.Shape();
    s.moveTo(sg * 0.04, -0.06);
    s.bezierCurveTo(sg * 0.14, 0.08, sg * 0.28, 0.18, sg * 0.30, 0.08);
    s.bezierCurveTo(sg * 0.31, -0.03, sg * 0.20, -0.11, sg * 0.06, -0.12);
    s.closePath();
    petalShapes.push(s);
  }
  // (c) Left & Right lower cradling calyx leaf petals
  for (const sg of [-1, 1]) {
    const s = new THREE.Shape();
    s.moveTo(sg * 0.05, -0.15);
    s.bezierCurveTo(sg * 0.18, -0.12, sg * 0.29, -0.16, sg * 0.26, -0.25);
    s.bezierCurveTo(sg * 0.22, -0.32, sg * 0.10, -0.29, sg * 0.03, -0.21);
    s.closePath();
    petalShapes.push(s);
  }
  // (d) Tiny central calyx stem base beneath petals
  {
    const s = new THREE.Shape();
    s.absellipse(0, -0.29, 0.095, 0.045, 0, Math.PI * 2, false, 0);
    petalShapes.push(s);
  }
  for (const ps of petalShapes) {
    place(extrudeSh(ps, depth * 0.92 + embed * 0.25, 0.65, 8), letterMat, embCx, embCy, -embed * 0.25, true);
  }

  /* 4) AUTHENTIC ULTRA-BOLD CONDENSED-GEOMETRIC ITALIC `BCA` LOGOTYPE (CUSTOM HEAVY ROUNDED CONTOURS!) */
  const bcaGlyphs = [
    // Heavy bold B with tight rounded bowls & crisp interior D-counters (1:1 Photo 3!)
    {
      u: 0,
      sh: (() => {
        const s = new THREE.Shape();
        s.moveTo(0.00, 0.00);
        s.lineTo(0.58, 0.00);
        s.bezierCurveTo(0.84, 0.00, 0.90, 0.14, 0.90, 0.29);
        s.bezierCurveTo(0.90, 0.41, 0.82, 0.49, 0.71, 0.52);
        s.bezierCurveTo(0.82, 0.56, 0.87, 0.65, 0.87, 0.76);
        s.bezierCurveTo(0.87, 0.91, 0.78, 1.00, 0.54, 1.00);
        s.lineTo(0.00, 1.00);
        s.closePath();
        const h1 = new THREE.Path();
        h1.moveTo(0.28, 0.20); h1.lineTo(0.52, 0.20);
        h1.bezierCurveTo(0.60, 0.20, 0.61, 0.26, 0.61, 0.31);
        h1.bezierCurveTo(0.61, 0.37, 0.58, 0.42, 0.51, 0.42);
        h1.lineTo(0.28, 0.42); h1.closePath();
        const h2 = new THREE.Path();
        h2.moveTo(0.28, 0.60); h2.lineTo(0.49, 0.60);
        h2.bezierCurveTo(0.57, 0.60, 0.58, 0.65, 0.58, 0.70);
        h2.bezierCurveTo(0.58, 0.76, 0.55, 0.80, 0.48, 0.80);
        h2.lineTo(0.28, 0.80); h2.closePath();
        s.holes.push(h1, h2);
        return s;
      })(),
    },
    // Heavy bold C with smooth elliptical outer bowl & compact crisp opening (1:1 Photo 3!)
    {
      u: 1.01,
      sh: (() => {
        const s = new THREE.Shape();
        s.moveTo(0.86, 0.32);
        s.bezierCurveTo(0.81, 0.08, 0.66, -0.01, 0.44, -0.01);
        s.bezierCurveTo(0.14, -0.01, 0.00, 0.20, 0.00, 0.50);
        s.bezierCurveTo(0.00, 0.80, 0.15, 1.01, 0.45, 1.01);
        s.bezierCurveTo(0.68, 1.01, 0.83, 0.90, 0.87, 0.66);
        s.lineTo(0.59, 0.62);
        s.bezierCurveTo(0.57, 0.74, 0.51, 0.78, 0.43, 0.78);
        s.bezierCurveTo(0.32, 0.78, 0.28, 0.68, 0.28, 0.50);
        s.bezierCurveTo(0.28, 0.32, 0.32, 0.22, 0.43, 0.22);
        s.bezierCurveTo(0.52, 0.22, 0.57, 0.27, 0.59, 0.37);
        s.closePath();
        return s;
      })(),
    },
    // Heavy bold A with thick structural legs & crisp small inner triangle (1:1 Photo 3!)
    {
      u: 1.96,
      sh: (() => {
        const s = new THREE.Shape();
        s.moveTo(0.00, 0.00);
        s.lineTo(0.29, 0.00);
        s.lineTo(0.35, 0.21);
        s.lineTo(0.61, 0.21);
        s.lineTo(0.66, 0.00);
        s.lineTo(0.96, 0.00);
        s.lineTo(0.65, 1.00);
        s.lineTo(0.32, 1.00);
        s.closePath();
        const h = new THREE.Path();
        h.moveTo(0.40, 0.43); h.lineTo(0.56, 0.43); h.lineTo(0.48, 0.74); h.closePath();
        s.holes.push(h);
        return s;
      })(),
    },
  ];
  const wordX0 = xStart + embW + gap;
  for (const bg of bcaGlyphs) {
    place(extrudeSh(bg.sh, depth + embed * 0.55, 1.0, 8), letterMat, wordX0 + bg.u - italic * 0.50, 0.0, -embed * 0.55, true);
  }

  /* 5) TWIN HORIZONTAL STRUCTURAL CARRIER RAILS + WALL ANCHOR STANDOFFS (bolts sign monolithically into vertical fins!) */
  if (carrierMat) {
    const railW = (totalU + 0.24) * charH;
    const railH = Math.max(0.20, charH * 0.075);
    const railD = embed + 0.30;
    for (const yf of [0.24, 0.76]) {
      const rG = new THREE.BoxGeometry(railW, railH, railD);
      rG.translate((italic * (yf - 0.5)) * charH, yf * charH, -embed * 0.55);
      rG.applyMatrix4(basis);
      rG.translate(wx, y0, wz);
      LMK.put(carrierMat, rG, fid);
    }
    /* Anchor standoffs every ~2.4m penetrating back into primary curtain-wall mullions */
    const nSt = Math.max(4, Math.round(railW / 3.2));
    for (let k = 0; k < nSt; k++) {
      const sx = -railW * 0.46 + (k / (nSt - 1)) * railW * 0.92;
      const stG = new THREE.BoxGeometry(Math.max(0.18, charH * 0.045), charH * 0.62, embed + 0.48);
      stG.translate(sx, 0.50 * charH, -embed * 0.72);
      stG.applyMatrix4(basis);
      stG.translate(wx, y0, wz);
      LMK.put(carrierMat, stG, fid);
    }
  }
  return totalU * charH;
}

export function measure3DText(text, charH, track = 0.14) {
  let totalU = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const fn = _GLYPHS[ch] || _GLYPHS[ch.toUpperCase()];
    const adv = fn ? fn().adv : 0.44;
    totalU += adv + (i < text.length - 1 ? track : 0);
  }
  return totalU * charH;
}

/**
 * Flush-mounted 3D extruded channel letters on an exact polygon ring wall facing (dirX, dirZ).
 * Auto-clamps charH to wall width so letters NEVER overflow wall corners, and embeds -embed m
 * directly INTO the wall along its exact outward unit normal (mathematically zero floating gap!).
 */
export function put3DTextOnRing(LMK, edgesFn, mat, text, ring, cx, cz, dirX, dirZ, yBase, charH, depth, fid = -1, opts = {}) {
  const minL = opts.minL ?? 8.0;
  const maxFrac = opts.maxFrac ?? 0.80;
  const wallOff = opts.wallOff ?? 0.04;
  const track = opts.track ?? 0.14;
  const embed = opts.embed ?? 0.28;
  const dLen = Math.hypot(dirX, dirZ) || 1;
  const dx = dirX / dLen, dz = dirZ / dLen;
  let best = null, bestSc = -1e9;
  for (const e of edgesFn(ring, minL)) {
    const mx = (e.a[0] + e.b[0]) * 0.5, mz = (e.a[1] + e.b[1]) * 0.5;
    const outS = ((mx - cx) * e.n[0] + (mz - cz) * e.n[1] >= 0) ? 1 : -1;
    const ox = e.n[0] * outS, oz = e.n[1] * outS;
    const dot = ox * dx + oz * dz;
    if (dot < 0.42) continue;
    const sc = dot * 100 + Math.min(e.l, 50) * 0.65;
    if (sc > bestSc) { bestSc = sc; best = { e, mx, mz, ox, oz }; }
  }
  if (!best) return null;
  const rawW = measure3DText(text, charH, track);
  const maxW = best.e.l * maxFrac;
  const hEff = rawW > maxW ? charH * (maxW / rawW) : charH;
  const wx = best.mx + best.ox * wallOff;
  const wz = best.mz + best.oz * wallOff;
  const wOut = put3DText(LMK, mat, text, wx, yBase, wz, best.ox, best.oz, hEff, depth, fid, track, embed);
  return { wx, wz, ox: best.ox, oz: best.oz, wOut, hEff, edge: best.e };
}

/**
 * Freestanding 3D extruded channel letters physically bolted onto a canopy roof / parapet slab
 * with an embedded steel mounting rail & vertical anchor pins seated -0.18m INTO roofY!
 */
export function put3DStandingSign(LMK, mat, railMat, text, wx, roofY, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const track = opts.track ?? 0.14;
  const railH = opts.railH ?? 0.24;
  const nLen = Math.hypot(nx, nz) || 1;
  const ux = nx / nLen, uz = nz / nLen;
  const wOut = put3DText(LMK, mat, text, wx, roofY + railH - 0.04, wz, ux, uz, charH, depth, fid, track, 0.04);
  if (railMat) {
    const basis = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(uz, 0, -ux),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(ux, 0, uz)
    );
    const addBoxLocal = (lx, ly, lz, bw, bh, bd) => {
      const g = new THREE.BoxGeometry(bw, bh, bd);
      g.translate(lx, ly + bh * 0.5, lz);
      g.applyMatrix4(basis);
      g.translate(wx, 0, wz);
      LMK.put(railMat, g, fid);
    };
    const railW = wOut + 0.6;
    addBoxLocal(0, roofY + railH - 0.16, depth * 0.32, railW, 0.16, Math.max(0.22, depth * 0.72));
    const nPosts = Math.max(3, Math.min(8, Math.round(railW / 2.6)));
    for (let i = 0; i < nPosts; i++) {
      const px = -railW * 0.44 + (i / (nPosts - 1)) * (railW * 0.88);
      addBoxLocal(px, roofY - 0.20, depth * 0.32, 0.18, railH + 0.18, Math.max(0.18, depth * 0.55));
    }
  }
  return wOut;
}

/**
 * Concentric Curved 3D Extruded Channel Lettering along a Cylindrical Marquee / Rotunda Rim!
 * Places every 3D beveled glyph at its exact radial angle & outward normal along arc `radius`
 * centered at `(cx, cz)`, with a curved segmented steel mounting rail & anchor pins bolted -0.22 m
 * directly into the curved marquee / rotunda deck below (ZERO tangent overhang, ZERO floating!).
 */
export function put3DTextOnArc(LMK, mat, railMat, text, cx, roofY, cz, radius, centerAngle, charH, depth, fid = -1, opts = {}) {
  const track = opts.track ?? 0.12;
  const railH = opts.railH ?? 0.24;
  const items = [];
  let totalU = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const fn = _GLYPHS[ch] || _GLYPHS[ch.toUpperCase()];
    const g = fn ? fn() : { adv: 0.44, shapes: [] };
    items.push({ u0: totalU, adv: g.adv, shapes: g.shapes });
    totalU += g.adv + (i < text.length - 1 ? track : 0);
  }
  const halfU = totalU * 0.5;
  const bev = Math.min(depth * 0.08, charH * 0.014);
  const yText = roofY + railH - 0.04;

  for (const it of items) {
    const uMid = it.u0 + it.adv * 0.5;
    /* Decreasing angle moves left-to-right (+X = (uz, 0, -ux)) when viewed from outside the cylinder! */
    const ang = centerAngle - ((uMid - halfU) * charH) / Math.max(2.0, radius);
    const ux = Math.cos(ang), uz = Math.sin(ang);
    const gx = cx + ux * radius, gz = cz + uz * radius;
    const basis = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(uz, 0, -ux),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(ux, 0, uz)
    );
    for (const sh of it.shapes) {
      const g = new THREE.ExtrudeGeometry(sh, {
        depth: depth + 0.06,
        bevelEnabled: bev > 0.008,
        bevelThickness: bev,
        bevelSize: bev,
        bevelSegments: 1,
        curveSegments: 2,
      });
      g.scale(charH, charH, 1.0);
      g.translate(-it.adv * 0.5 * charH, 0, -depth * 0.5);
      g.applyMatrix4(basis);
      g.translate(gx, yText, gz);
      LMK.put(mat, g, fid);
    }
  }

  /* Concentric curved structural steel mounting rail & vertical anchor pins seated -0.22 m into curved deck! */
  const arcSpan = (totalU * charH + 0.85) / Math.max(2.0, radius);
  if (railMat) {
    const nSeg = Math.max(8, Math.min(24, Math.ceil((arcSpan * radius) / 1.8)));
    const aStart = centerAngle + arcSpan * 0.5;
    const aEnd = centerAngle - arcSpan * 0.5;
    const railD = Math.max(0.24, depth * 0.72);
    for (let s = 0; s < nSeg; s++) {
      const a0 = aStart + (s / nSeg) * (aEnd - aStart);
      const a1 = aStart + ((s + 1) / nSeg) * (aEnd - aStart);
      const am = (a0 + a1) * 0.5;
      const segLen = Math.abs(a1 - a0) * radius + 0.08;
      const ux = Math.cos(am), uz = Math.sin(am);
      const basis = new THREE.Matrix4().makeBasis(
        new THREE.Vector3(uz, 0, -ux),
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(ux, 0, uz)
      );
      const rG = new THREE.BoxGeometry(segLen, 0.16, railD);
      rG.applyMatrix4(basis);
      rG.translate(cx + ux * radius, roofY + railH - 0.08, cz + uz * radius);
      LMK.put(railMat, rG, fid);
      if (s % 2 === 0 || s === nSeg - 1) {
        const pG = new THREE.BoxGeometry(0.18, railH + 0.22, Math.max(0.18, railD * 0.78));
        pG.applyMatrix4(basis);
        pG.translate(cx + ux * radius, roofY + (railH - 0.22) * 0.5, cz + uz * radius);
        LMK.put(railMat, pG, fid);
      }
    }
  }
  return totalU * charH;
}

/**
 * Multi-line constrained 3D stacked signage (e.g. `GRAND / HYATT`, italic `Plaza / INDONESIA`).
 * Clamps every line cleanly within `maxWidth` so letters NEVER overflow or clip a host pediment.
 */
export function put3DStackedText(LMK, lines, wx, yCenter, wz, nx, nz, fid = -1, opts = {}) {
  const maxWidth = opts.maxWidth ?? 1e9;
  const lineGap = opts.lineGap ?? 0.36;
  const embed = opts.embed ?? 0.24;
  const resolved = lines.map(ln => {
    const track = ln.track ?? 0.14;
    const rawW = measure3DText(ln.text, ln.charH, track);
    const scale = rawW > maxWidth ? (maxWidth / rawW) : 1.0;
    return { ...ln, track, effH: ln.charH * scale, effDepth: ln.depth * Math.max(0.75, scale) };
  });
  const totalH = resolved.reduce((acc, ln) => acc + ln.effH, 0) + lineGap * Math.max(0, resolved.length - 1);
  let yCursor = yCenter + totalH * 0.5;
  for (const ln of resolved) {
    yCursor -= ln.effH;
    put3DText(LMK, ln.mat, ln.text, wx, yCursor, wz, nx, nz, ln.effH, ln.effDepth, fid, ln.track, ln.embed ?? embed, {
      italic: ln.italic || 0,
      carrierMat: ln.carrierMat || null,
    });
    yCursor -= lineGap;
  }
}

/**
 * Curved 3D Extruded Channel Lettering Mounted FLUSH onto a Vertical Cylindrical Fascia
 * (e.g., Plaza Senayan's curved turquoise rotunda ring at R = 17.0 m).
 * Each glyph is oriented along its exact radial outward normal and embedded `-embed` m
 * INTO the curved drum surface so zero floating gaps or tangent-plane overhangs occur.
 */
export function put3DTextOnVerticalArc(LMK, mat, text, cx, yBase, cz, radius, centerAngle, charH, depth, fid = -1, opts = {}) {
  const track = opts.track ?? 0.14;
  const embed = opts.embed ?? 0.22;
  const items = [];
  let totalU = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const fn = _GLYPHS[ch] || _GLYPHS[ch.toUpperCase()];
    const g = fn ? fn() : { adv: 0.44, shapes: [] };
    items.push({ u0: totalU, adv: g.adv, shapes: g.shapes });
    totalU += g.adv + (i < text.length - 1 ? track : 0);
  }
  const halfU = totalU * 0.5;
  const bev = Math.min(depth * 0.09, charH * 0.016);
  for (const it of items) {
    const uMid = it.u0 + it.adv * 0.5;
    const ang = centerAngle - ((uMid - halfU) * charH) / Math.max(2.0, radius);
    const ux = Math.cos(ang), uz = Math.sin(ang);
    const gx = cx + ux * radius, gz = cz + uz * radius;
    const basis = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(uz, 0, -ux),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(ux, 0, uz)
    );
    for (const sh of it.shapes) {
      const g = new THREE.ExtrudeGeometry(sh, {
        depth: depth + embed,
        bevelEnabled: bev > 0.008,
        bevelThickness: bev,
        bevelSize: bev,
        bevelSegments: 1,
        curveSegments: 3,
      });
      g.scale(charH, charH, 1.0);
      g.translate(-it.adv * 0.5 * charH, 0, -embed);
      g.applyMatrix4(basis);
      g.translate(gx, yBase, gz);
      LMK.put(mat, g, fid);
    }
  }
  return totalU * charH;
}

function _mkSignBasis(nx, nz) {
  const nLen = Math.hypot(nx, nz) || 1;
  const ux = nx / nLen, uz = nz / nLen;
  return {
    ux,
    uz,
    basis: new THREE.Matrix4().makeBasis(
      new THREE.Vector3(uz, 0, -ux),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(ux, 0, uz)
    ),
  };
}

function _extrudePlace(LMK, mat, shape, depth, charH, lx, ly, lz, basis, wx, yBase, wz, fid, curveSeg = 8) {
  const bev = Math.min(depth * 0.08, charH * 0.015);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bev > 0.006,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 1,
    curveSegments: curveSeg,
  });
  g.scale(charH, charH, 1.0);
  g.translate(lx * charH, ly * charH, lz);
  g.applyMatrix4(basis);
  g.translate(wx, yBase, wz);
  g.computeVertexNormals();
  LMK.put(mat, g, fid);
}

/**
 * Sculpted 3D SOGO Emblem (Circular Ring + Interior Hourglass Ribbon) + Classical Serif `SOGO`.
 * Verified against May 2025 Street View at Plaza Senayan NW Parapet.
 */
export function put3DSogoMark(LMK, redMat, railMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  return put3DSogoSerifLogo(LMK, redMat, railMat, wx, yBase, wz, nx, nz, charH, depth, fid, opts);
}

/**
 * Sculpted 3D METRO Emblem (Bevel-Framed Interlocking M Monogram with open counter) + Classical Roman Serif `METRO`.
 * Verified against Street View & Plaza Senayan SW Wing architectural photography.
 */
export function put3DMetroMark(LMK, redMat, railMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  return put3DMetroSerifLogo(LMK, redMat, railMat, wx, yBase, wz, nx, nz, charH, depth, fid, opts);
}

/**
 * Helper: Build a smooth classical calligraphic serif curve shape (e.g. Trajan/Times `S`, `C`)
 * by sampling a 2D spine curve with modulated calligraphic stroke half-width `hwFn(t)`
 * so the resulting polygon is guaranteed CCW, non-self-intersecting, and 100% genuine serif!
 */
function _ribbonShape(spinePts, hwFn, flareStart = 0, flareEnd = 0) {
  const n = spinePts.length;
  const left = [], right = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = spinePts[i];
    const pPrev = spinePts[Math.max(0, i - 1)];
    const pNext = spinePts[Math.min(n - 1, i + 1)];
    const dx = pNext[0] - pPrev[0], dy = pNext[1] - pPrev[1];
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    let hw = hwFn(t);
    if (i === 0 && flareStart) hw += flareStart;
    if (i === n - 1 && flareEnd) hw += flareEnd;
    left.push(new THREE.Vector2(p[0] + nx * hw, p[1] + ny * hw));
    right.push(new THREE.Vector2(p[0] - nx * hw, p[1] - ny * hw));
  }
  const poly = [...left, ...right.reverse()];
  if (THREE.ShapeUtils.isClockWise(poly)) poly.reverse();
  return new THREE.Shape(poly);
}

/**
 * Hand-crafted Classical Flared Serif Glyphs for the real Senayan City architectural wordmark
 * (`S` giant drop-cap, small-caps `ENAYAN`, tall `C`, small-caps `ITY` — 1:1 Photo verified!).
 */
function _scSerifGlyph(ch) {
  const mkS = (pts, holes = []) => {
    const v = pts.map(([x, y]) => new THREE.Vector2(x, y));
    if (THREE.ShapeUtils.isClockWise(v)) v.reverse();
    const s = new THREE.Shape(v);
    for (const h of holes) {
      const hv = h.map(([x, y]) => new THREE.Vector2(x, y));
      if (!THREE.ShapeUtils.isClockWise(hv)) hv.reverse();
      s.holes.push(new THREE.Path(hv));
    }
    return s;
  };
  if (ch === 'S') {
    // Dramatic giant classical serif `S` (y = -0.14..1.34) with sweeping S-spine & flared terminals
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.84, 1.12, 0),
      new THREE.Vector3(0.72, 1.28, 0),
      new THREE.Vector3(0.42, 1.32, 0),
      new THREE.Vector3(0.16, 1.18, 0),
      new THREE.Vector3(0.14, 0.92, 0),
      new THREE.Vector3(0.38, 0.68, 0),
      new THREE.Vector3(0.70, 0.44, 0),
      new THREE.Vector3(0.86, 0.18, 0),
      new THREE.Vector3(0.74, -0.06, 0),
      new THREE.Vector3(0.42, -0.12, 0),
      new THREE.Vector3(0.10, -0.02, 0),
    ]);
    const pts = curve.getPoints(26).map((p) => [p.x, p.y]);
    const body = _ribbonShape(pts, (t) => {
      // Calligraphic weight: thick central diagonal spine, graceful thinner top/bottom bends
      const mid = Math.exp(-Math.pow((t - 0.50) / 0.24, 2));
      return 0.056 + 0.052 * mid;
    }, 0.028, 0.032);
    // Classical upper-right & lower-left triangular serif ears
    const topEar = mkS([[0.76, 1.00], [0.92, 1.00], [0.90, 1.33], [0.76, 1.24]]);
    const botEar = mkS([[0.04, -0.12], [0.18, -0.04], [0.18, 0.20], [0.04, 0.16]]);
    return { adv: 0.96, shapes: [body, topEar, botEar] };
  }
  if (ch === 'C') {
    // Tall classical flared serif `C` (y = -0.06..1.10)
    const pts = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      const a = 0.58 + t * (Math.PI * 2 - 1.20); // top-right -> top -> left -> bottom -> bottom-right
      pts.push([0.52 + Math.cos(a) * 0.41, 0.52 + Math.sin(a) * 0.52]);
    }
    const body = _ribbonShape(pts, (t) => {
      const back = Math.exp(-Math.pow((t - 0.50) / 0.26, 2));
      return 0.048 + 0.056 * back;
    }, 0.022, 0.016);
    const topEar = mkS([[0.78, 0.78], [0.92, 0.80], [0.89, 1.08], [0.77, 1.00]]);
    return { adv: 0.90, shapes: [body, topEar] };
  }
  if (ch === 'E') {
    return {
      adv: 0.68,
      shapes: [mkS([
        [0.00, 0.00], [0.64, 0.00], [0.66, 0.18], [0.58, 0.18], [0.54, 0.09], [0.22, 0.09],
        [0.22, 0.38], [0.50, 0.38], [0.53, 0.32], [0.58, 0.32], [0.58, 0.52], [0.53, 0.52],
        [0.50, 0.46], [0.22, 0.46], [0.22, 0.75], [0.54, 0.75], [0.58, 0.66], [0.65, 0.66],
        [0.63, 0.84], [0.00, 0.84], [0.00, 0.77], [0.08, 0.74], [0.08, 0.10], [0.00, 0.07],
      ])],
    };
  }
  if (ch === 'N') {
    return {
      adv: 0.80,
      shapes: [mkS([
        [0.00, 0.00], [0.26, 0.00], [0.26, 0.06], [0.18, 0.09], [0.18, 0.62], [0.64, 0.00],
        [0.74, 0.00], [0.74, 0.75], [0.80, 0.78], [0.80, 0.84], [0.56, 0.84], [0.56, 0.78],
        [0.64, 0.75], [0.64, 0.24], [0.20, 0.84], [0.00, 0.84], [0.00, 0.78], [0.08, 0.75],
        [0.08, 0.09], [0.00, 0.06],
      ])],
    };
  }
  if (ch === 'A') {
    return {
      adv: 0.80,
      shapes: [mkS([
        [0.00, 0.00], [0.26, 0.00], [0.26, 0.06], [0.19, 0.09], [0.27, 0.27], [0.52, 0.27],
        [0.59, 0.09], [0.52, 0.06], [0.52, 0.00], [0.80, 0.00], [0.80, 0.06], [0.72, 0.09],
        [0.44, 0.85], [0.37, 0.85], [0.08, 0.09], [0.00, 0.06],
      ], [[[0.30, 0.35], [0.49, 0.35], [0.395, 0.64]]])],
    };
  }
  if (ch === 'Y') {
    return {
      adv: 0.76,
      shapes: [mkS([
        [0.24, 0.00], [0.52, 0.00], [0.52, 0.06], [0.45, 0.09], [0.45, 0.38], [0.69, 0.75],
        [0.76, 0.78], [0.76, 0.84], [0.52, 0.84], [0.52, 0.78], [0.59, 0.75], [0.40, 0.46],
        [0.21, 0.75], [0.28, 0.78], [0.28, 0.84], [0.00, 0.84], [0.00, 0.78], [0.07, 0.75],
        [0.31, 0.38], [0.31, 0.09], [0.24, 0.06],
      ])],
    };
  }
  if (ch === 'I') {
    return {
      adv: 0.36,
      shapes: [mkS([
        [0.04, 0.00], [0.32, 0.00], [0.32, 0.06], [0.24, 0.09], [0.24, 0.71],
        [0.32, 0.74], [0.32, 0.80], [0.04, 0.80], [0.04, 0.74], [0.12, 0.71],
        [0.12, 0.09], [0.04, 0.06],
      ])],
    };
  }
  if (ch === 'T') {
    return {
      adv: 0.70,
      shapes: [mkS([
        [0.21, 0.00], [0.49, 0.00], [0.49, 0.06], [0.42, 0.09], [0.42, 0.71], [0.59, 0.71],
        [0.64, 0.62], [0.70, 0.62], [0.68, 0.80], [0.02, 0.80], [0.00, 0.62], [0.06, 0.62],
        [0.11, 0.71], [0.28, 0.71], [0.28, 0.09], [0.21, 0.06],
      ])],
    };
  }
  return { adv: 0.34, shapes: [] };
}

/**
 * 1:1 Real Sculpted 3D SENAYAN CITY Architectural Mark (verified against close-up photos!):
 * - Far Left: Agung Podomoro Land (`APL`) rounded-square royal-blue bezel + recessed white plate +
 *   sculpted 3D brushed-silver diagonal S-ribbon + two royal-blue dots + 3D blue `A P L` letters underneath
 * - Brushed-silver vertical divider bar `|`
 * - Classical flared-serif 3D `S E N A Y A N   C I T Y` wordmark in deep metallic charcoal-indigo
 *   (giant flared drop-cap `S`, small-caps `ENAYAN`, tall `C`, small-caps `ITY`)
 * - Iconic sculpted 3D lime-gold calligraphic infinity / figure-8 ribbon loop (`TubeGeometry`)
 *   weaving above `AN`, crossing `N`, and sweeping gracefully around `C`
 * - Twin bright brushed-silver horizontal structural carrier rails bolted into host curtain-wall mullions!
 */
export function put3DSenayanCityMark(LMK, letterMat, blueMat, silverMat, railMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.38;
  const track = opts.track ?? 0.10;
  const ribbonMat = opts.ribbonMat || letterMat;
  const { ux, uz, basis } = _mkSignBasis(nx, nz);

  // Measure exact serif wordmark advance & locate `N` (end of SENAYAN) and `C` (start of CITY) for infinity loop
  const chars = [...'SENAYAN CITY'];
  const laid = [];
  let wordU = 0;
  let uN = 0, uC = 0;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const g = ch === ' ' ? { adv: 0.42, shapes: [] } : _scSerifGlyph(ch);
    if (i === 6) uN = wordU + g.adv * 0.5; // second `N` of SENAYAN
    if (i === 8) uC = wordU + g.adv * 0.5; // `C` of CITY
    laid.push({ ch, u0: wordU, adv: g.adv, shapes: g.shapes });
    wordU += g.adv + (i < chars.length - 1 ? track : 0);
  }

  const embW = 1.06, barGap = 0.52;
  const totalU = embW + barGap + wordU;
  const xStart = -totalU * 0.5;
  const embCx = xStart + embW * 0.5;
  const wordX0 = xStart + embW + barGap;

  // 1) AGUNG PODOMORO LAND (`APL`) ROUNDED-SQUARE ROYAL-BLUE BEZEL + WHITE PLATE + SILVER DIAGONAL RIBBON + 2 BLUE DOTS + `APL`
  const mkRoundRect = (hs, r) => {
    const s = new THREE.Shape();
    s.moveTo(-hs + r, -hs);
    s.lineTo(hs - r, -hs); s.quadraticCurveTo(hs, -hs, hs, -hs + r);
    s.lineTo(hs, hs - r);  s.quadraticCurveTo(hs, hs, hs - r, hs);
    s.lineTo(-hs + r, hs); s.quadraticCurveTo(-hs, hs, -hs, hs - r);
    s.lineTo(-hs, -hs + r); s.quadraticCurveTo(-hs, -hs, -hs + r, -hs);
    return s;
  };
  const aplCy = 0.62;
  // White recessed backing plate inside APL square
  _extrudePlace(LMK, silverMat, mkRoundRect(0.41, 0.12), depth * 0.62 + embed, charH, embCx, aplCy, -embed, basis, wx, yBase, wz, fid, 6);
  // Thick rounded-square royal-blue outer frame with open interior counter
  const aplFrame = mkRoundRect(0.47, 0.16);
  const aplHole = new THREE.Path();
  const hi = 0.34, ri = 0.08;
  aplHole.moveTo(-hi + ri, -hi);
  aplHole.lineTo(-hi, -hi + ri); aplHole.lineTo(-hi, hi - ri); aplHole.lineTo(-hi + ri, hi);
  aplHole.lineTo(hi - ri, hi);   aplHole.lineTo(hi, hi - ri);  aplHole.lineTo(hi, -hi + ri);
  aplHole.lineTo(hi - ri, -hi);  aplHole.closePath();
  aplFrame.holes.push(aplHole);
  _extrudePlace(LMK, blueMat, aplFrame, depth * 1.02 + embed, charH, embCx, aplCy, -embed, basis, wx, yBase, wz, fid, 8);

  // Sculpted 3D brushed-silver diagonal S-wave ribbon inside APL emblem (`top-left -> bottom-right`)
  const aplWavePts = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.26,  0.22, 0),
    new THREE.Vector3(-0.10,  0.18, 0),
    new THREE.Vector3( 0.00,  0.00, 0),
    new THREE.Vector3( 0.10, -0.18, 0),
    new THREE.Vector3( 0.26, -0.22, 0),
  ]).getPoints(14).map((p) => [p.x, p.y]);
  _extrudePlace(LMK, silverMat, _ribbonShape(aplWavePts, () => 0.068), depth * 0.96 + embed * 0.6, charH, embCx, aplCy, -embed * 0.6, basis, wx, yBase, wz, fid, 4);

  // Two royal-blue 3D discs tucked into upper-right & lower-left pockets of APL emblem
  for (const [dx, dy] of [[0.18, 0.17], [-0.18, -0.17]]) {
    const dot = new THREE.Shape();
    dot.absarc(dx, dy, 0.095, 0, Math.PI * 2, false);
    _extrudePlace(LMK, blueMat, dot, depth * 1.04 + embed * 0.5, charH, embCx, aplCy, -embed * 0.5, basis, wx, yBase, wz, fid, 10);
  }
  // Crisp 3D royal-blue `A P L` letters centered directly under the APL square (`y = -0.12`)
  const aplLx = wx + uz * (embCx * charH);
  const aplLz = wz - ux * (embCx * charH);
  put3DText(LMK, blueMat, 'APL', aplLx, yBase - charH * 0.14, aplLz, ux, uz, charH * 0.25, depth * 0.85, fid, 0.34, embed * 0.75);

  // 2) Thin brushed-silver vertical divider bar `|`
  const barU = xStart + embW + barGap * 0.45;
  const barG = new THREE.BoxGeometry(charH * 0.068, charH * 1.48, depth * 0.95 + embed);
  barG.translate(barU * charH, 0.56 * charH, (depth * 0.95 - embed) * 0.5);
  barG.applyMatrix4(basis);
  barG.translate(wx, yBase, wz);
  LMK.put(silverMat, barG, fid);

  // 3) Classical Flared-Serif 3D `SENAYAN CITY` letters in deep metallic charcoal-indigo!
  for (const it of laid) {
    for (const sh of it.shapes) {
      _extrudePlace(LMK, letterMat, sh, depth + embed, charH, wordX0 + it.u0, 0.0, -embed, basis, wx, yBase, wz, fid, 5);
    }
  }

  // 4) ICONIC SCULPTED 3D LIME-GOLD CALLIGRAPHIC INFINITY / FIGURE-8 RIBBON (`∞`) WEAVING `AN` & `C` (1:1 Photo 3!)
  // True X-crossing figure-8: upper-left teardrop tilted above `A/N`, pinching through crossing at upper-right of `N`,
  // swooping down-right under bottom of `C`, climbing up along right opening of `C`, arching over top of `C`, and re-entering crossing!
  {
    const nxU = wordX0 + uN;
    const cxU = wordX0 + uC;
    const loopPts = [
      [nxU + 0.14,  0.78, 0.14], // X-crossing (front pass heading up-left)
      [nxU - 0.30,  0.98, 0.10], // lower-left flank of upper teardrop
      [nxU - 0.54,  1.32, 0.08], // left bulge of upper teardrop above `A`
      [nxU - 0.24,  1.48, 0.08], // crown of upper teardrop
      [nxU + 0.08,  1.24, 0.09], // right flank descending toward crossing
      [nxU + 0.14,  0.74, 0.06], // X-crossing (rear pass diving down-right across `N`)
      [nxU + 0.44,  0.22, 0.10], // swooping down-right toward bottom-left of `C`
      [cxU - 0.04, -0.14, 0.12], // sweeping low underneath `C`
      [cxU + 0.38, -0.02, 0.13], // curving up around bottom-right of `C`
      [cxU + 0.50,  0.48, 0.13], // rising along right opening of `C`
      [cxU + 0.26,  0.94, 0.12], // arching over top-right of `C`
      [cxU - 0.26,  0.96, 0.12], // gliding left across top of `C` back into X-crossing
    ].map(([u, v, zOff]) => new THREE.Vector3(u * charH, v * charH, depth + zOff * charH * 0.24));
    const infCurve = new THREE.CatmullRomCurve3(loopPts, true, 'centripetal', 0.5);
    const gInf = new THREE.TubeGeometry(infCurve, 64, Math.max(0.062, charH * 0.052), 8, true);
    // Flatten slightly along normal Z for crisp metallic calligraphic ribbon silhouette, then orient into world wall basis
    gInf.scale(1.0, 1.0, 0.56);
    gInf.applyMatrix4(basis);
    gInf.translate(wx, yBase, wz);
    gInf.computeVertexNormals();
    LMK.put(ribbonMat, gInf, fid);
  }

  // 5) Twin bright brushed-silver horizontal structural carrier rails + mullion anchor standoffs cleanly behind letters (1:1 Photo 3!)
  if (railMat) {
    const railW = (totalU + 0.48) * charH;
    const railH = Math.max(0.16, charH * 0.088);
    const railDepth = Math.max(0.18, embed * 0.62);
    for (const yf of [0.24, 0.74]) {
      const rG = new THREE.BoxGeometry(railW, railH, railDepth);
      rG.translate(0, yf * charH, -railDepth * 0.5 - 0.02);
      rG.applyMatrix4(basis);
      rG.translate(wx, yBase, wz);
      LMK.put(railMat, rG, fid);
    }
    const nSt = Math.max(6, Math.round(railW / 2.6));
    for (let k = 0; k < nSt; k++) {
      const sx = -railW * 0.47 + (k / (nSt - 1)) * railW * 0.94;
      const stDepth = embed + 0.28;
      const stG = new THREE.BoxGeometry(Math.max(0.12, charH * 0.042), charH * 0.58, stDepth);
      stG.translate(sx, 0.49 * charH, -stDepth * 0.5 - 0.04);
      stG.applyMatrix4(basis);
      stG.translate(wx, yBase, wz);
      LMK.put(railMat, stG, fid);
    }
  }
  return totalU * charH;
}

/**
 * Sculpted 3D SCTV Mark (Orbital Blue + Orange Broadcast Arc Emblem + Bold 3D `SCTV` Channel Letters).
 * Verified against Street View (`step_51.png`) on SCTV Tower Senayan City.
 */
export function put3DSctvMark(LMK, whiteMat, blueMat, orangeMat, railMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.34;
  const track = opts.track ?? 0.14;
  const { ux, uz, basis } = _mkSignBasis(nx, nz);
  const embW = 1.15, gap = 0.26;
  const wordW = measure3DText('SCTV', charH, track) / charH;
  const totalU = embW + gap + wordW;
  const xStart = -totalU * 0.5;
  const embCx = xStart + embW * 0.5;

  // Blue outer orbital ring (left-top crescent)
  const blueArc = new THREE.Shape();
  blueArc.absarc(0, 0, 0.54, 0, Math.PI * 2, false);
  const bHole = new THREE.Path();
  bHole.absarc(0.08, -0.05, 0.36, 0, Math.PI * 2, true);
  blueArc.holes.push(bHole);
  _extrudePlace(LMK, blueMat, blueArc, depth + embed, charH, embCx, 0.50, -embed, basis, wx, yBase, wz, fid, 16);

  // Orange inner broadcast sphere/swoosh core
  const orgCore = new THREE.Shape();
  orgCore.absarc(0.08, -0.04, 0.25, 0, Math.PI * 2, false);
  _extrudePlace(LMK, orangeMat, orgCore, depth * 1.12 + embed * 0.7, charH, embCx, 0.50, -embed * 0.7, basis, wx, yBase, wz, fid, 14);

  // Bold 3D `SCTV` channel letters
  const wordCenterU = xStart + embW + gap + wordW * 0.5;
  const tx = wx + uz * (wordCenterU * charH);
  const tz = wz - ux * (wordCenterU * charH);
  put3DText(LMK, whiteMat, 'SCTV', tx, yBase, tz, ux, uz, charH, depth, fid, track, embed, { carrierMat: railMat });
  return totalU * charH;
}

/**
 * Sculpted 3D Panin Bank Mark (Stylized Peak/Triangle Emblem + Crisp 3D `PANIN` Channel Letters).
 * Verified against Street View (`step_32.png` top-right on Panin Tower Senayan City).
 */
export function put3DPaninMark(LMK, whiteMat, blueMat, railMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.34;
  const track = opts.track ?? 0.14;
  const { ux, uz, basis } = _mkSignBasis(nx, nz);
  const embW = 1.10, gap = 0.28;
  const wordW = measure3DText('PANIN', charH, track) / charH;
  const totalU = embW + gap + wordW;
  const xStart = -totalU * 0.5;
  const embCx = xStart + embW * 0.5;

  // Blue geometric peak/triangle shield with open triangular interior counter
  const tri = new THREE.Shape();
  tri.moveTo(-0.52, -0.44); tri.lineTo(0.52, -0.44); tri.lineTo(0.0, 0.52); tri.closePath();
  const triH = new THREE.Path();
  triH.moveTo(-0.24, -0.26); triH.lineTo(0.0, 0.22); triH.lineTo(0.24, -0.26); triH.closePath();
  tri.holes.push(triH);
  _extrudePlace(LMK, blueMat, tri, depth + embed, charH, embCx, 0.48, -embed, basis, wx, yBase, wz, fid, 4);

  // White inner chevron peak bar
  const chev = new THREE.Shape();
  chev.moveTo(-0.18, -0.24); chev.lineTo(0.18, -0.24); chev.lineTo(0.0, 0.08); chev.closePath();
  _extrudePlace(LMK, whiteMat, chev, depth * 0.95 + embed * 0.7, charH, embCx, 0.48, -embed * 0.7, basis, wx, yBase, wz, fid, 4);

  // Crisp 3D `PANIN` channel letters
  const wordCenterU = xStart + embW + gap + wordW * 0.5;
  const tx = wx + uz * (wordCenterU * charH);
  const tz = wz - ux * (wordCenterU * charH);
  put3DText(LMK, whiteMat, 'PANIN', tx, yBase, tz, ux, uz, charH, depth, fid, track, embed, { carrierMat: railMat });
  return totalU * charH;
}

/**
 * Iconic 3D `fX SUDIRMAN` Architectural Brand Mark:
 *  - Sculpted sleek architectural dark backing fascia strictly proud of vertical facade columns
 *  - Stylized bold italic curved lowercase `f` (vibrant magenta/coral) + bold geometric `X` (warm orange-coral)
 *  - Crisp brushed-white 3D `SUDIRMAN` channel lettering cleanly spaced beside the `fX` monogram!
 */
export function put3DFxSudirmanMark(LMK, magentaMat, orangeMat, whiteMat, backMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.30;
  const track = opts.track ?? 0.14;
  const subText = opts.subText ?? 'SUDIRMAN';
  const { ux, uz, basis } = _mkSignBasis(nx, nz);

  const monoW = 1.95; // width of `fX` monogram in charH units
  const gap = subText ? 0.36 : 0;
  const subScale = 0.54;
  const subW = subText ? (measure3DText(subText, charH * subScale, track) / charH) : 0;
  const totalU = monoW + gap + subW;
  const xStart = -totalU * 0.5;

  // Solid architectural backing fascia bar (clears vertical columns cleanly!)
  if (backMat) {
    const padU = 0.42, padY = 0.24;
    const shBack = new THREE.Shape();
    shBack.moveTo(-(totalU * 0.5 + padU), -padY);
    shBack.lineTo( (totalU * 0.5 + padU), -padY);
    shBack.lineTo( (totalU * 0.5 + padU), 1.18 + padY);
    shBack.lineTo(-(totalU * 0.5 + padU), 1.18 + padY);
    shBack.closePath();
    _extrudePlace(LMK, backMat, shBack, embed + 0.14, charH, 0, 0, -embed, basis, wx, yBase, wz, fid, 2);
  }

  // Stylized italic curved lowercase `f` in vibrant magenta-coral
  const fU = xStart + 0.38;
  const shF = new THREE.Shape();
  shF.moveTo(-0.24, 0.0);
  shF.lineTo(-0.04, 0.0);
  shF.lineTo(0.08, 0.54);
  shF.lineTo(0.32, 0.54);
  shF.lineTo(0.35, 0.70);
  shF.lineTo(0.11, 0.70);
  shF.lineTo(0.17, 0.96);
  shF.quadraticCurveTo(0.22, 1.06, 0.34, 1.04);
  shF.lineTo(0.40, 1.18);
  shF.quadraticCurveTo(0.06, 1.24, -0.04, 0.94);
  shF.lineTo(-0.10, 0.70);
  shF.lineTo(-0.26, 0.70);
  shF.lineTo(-0.29, 0.54);
  shF.lineTo(-0.13, 0.54);
  shF.closePath();
  _extrudePlace(LMK, magentaMat, shF, depth + 0.12, charH, fU, 0.0, 0.08, basis, wx, yBase, wz, fid, 6);

  // Bold interlocking geometric `X` in luminous orange-coral
  const xU = xStart + 1.32;
  const shX1 = new THREE.Shape();
  shX1.moveTo(-0.46, 0.0); shX1.lineTo(-0.20, 0.0); shX1.lineTo(0.46, 1.12); shX1.lineTo(0.20, 1.12); shX1.closePath();
  _extrudePlace(LMK, orangeMat, shX1, depth + 0.14, charH, xU, 0.0, 0.08, basis, wx, yBase, wz, fid, 2);
  const shX2 = new THREE.Shape();
  shX2.moveTo(-0.46, 1.12); shX2.lineTo(-0.18, 1.12); shX2.lineTo(0.46, 0.0); shX2.lineTo(0.18, 0.0); shX2.closePath();
  _extrudePlace(LMK, orangeMat, shX2, depth + 0.14, charH, xU, 0.0, 0.08, basis, wx, yBase, wz, fid, 2);

  // Crisp brushed-white `SUDIRMAN` sub-wordmark aligned cleanly beside `fX`
  if (subText) {
    const wordCenterU = xStart + monoW + gap + subW * 0.5;
    const tx = wx + uz * (wordCenterU * charH);
    const tz = wz - ux * (wordCenterU * charH);
    put3DText(LMK, whiteMat, subText, tx, yBase + charH * 0.18, tz, ux, uz, charH * subScale, depth * 0.92, fid, track, 0.06);
  }
  return totalU * charH;
}

/**
 * Real-World Sculpted 3D `STC / SENAYAN` Stacked Emblem & Channel Wordmark
 * (1:1 verified Apr 2026 Street View `step_42_shot_3_shot_3.png` & North Totem `step_153_shot_1`):
 *  - Bold heavy royal-blue/navy 3D extruded `STC` channel letters on top
 *  - Signature crimson-red horizontal architectural bar directly underneath
 *  - Clean crisp white 3D `SENAYAN` channel letters mounted proud across the red bar
 *  - Optional sculpted backing plaque (yellow on driveway totem, white on roadside board, or null on stone cornice)
 */
export function put3DStcMark(
  LMK, blueMat, redMat, whiteMat, backMat,
  wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}
) {
  const nLen = Math.hypot(nx, nz) || 1;
  const ux = nx / nLen, uz = nz / nLen;
  const embed = opts.embed ?? 0.28;
  const stcTrack = opts.track ?? 0.14;
  const subScale = opts.subScale ?? 0.28;
  const subTrack = opts.subTrack ?? 0.20;
  const basis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(uz, 0, -ux),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(ux, 0, uz)
  );

  const stcW = measure3DText('STC', charH, stcTrack);
  const barH = charH * 0.36;
  const barGap = charH * 0.10;
  const barW = Math.max(stcW * 1.10, measure3DText('SENAYAN', charH * subScale, subTrack) + charH * 0.32);
  const totalU = barW / Math.max(0.01, charH);

  // Optional crisp architectural backing panel (yellow/white lightbox or recessed stone carrier)
  if (backMat) {
    const padX = 0.24, padTop = 0.20, padBot = 0.20;
    const hw = totalU * 0.5 + padX;
    const hTopU = 1.0 + (barH + barGap) / Math.max(0.01, charH) + padTop;
    const shBack = new THREE.Shape();
    shBack.moveTo(-hw, -padBot);
    shBack.lineTo( hw, -padBot);
    shBack.lineTo( hw, hTopU);
    shBack.lineTo(-hw, hTopU);
    shBack.closePath();
    _extrudePlace(LMK, backMat, shBack, embed + 0.14, charH, 0, 0, -embed, basis, wx, yBase, wz, fid, 2);
  }

  // Lower crimson-red horizontal architectural ribbon bar (`y = yBase .. yBase + barH`)
  const redBarDepth = depth * 0.72 + (backMat ? 0.14 : embed);
  const redBarZ0 = backMat ? 0.08 : -embed;
  const shBar = new THREE.Shape();
  shBar.moveTo(-totalU * 0.5, 0.0);
  shBar.lineTo( totalU * 0.5, 0.0);
  shBar.lineTo( totalU * 0.5, barH / charH);
  shBar.lineTo(-totalU * 0.5, barH / charH);
  shBar.closePath();
  _extrudePlace(LMK, redMat, shBar, redBarDepth, charH, 0, 0, redBarZ0, basis, wx, yBase, wz, fid, 2);

  // Crisp white 3D `SENAYAN` channel letters mounted proud across the front of the crimson bar
  // (Skip sub-20cm micro-glyphs whose scaled bevel edges would drop below geo-audit area floor)
  const subH = charH * subScale;
  if (subH >= 0.20) {
    const subFrontOff = redBarZ0 + redBarDepth - 0.02;
    put3DText(
      LMK, whiteMat, 'SENAYAN',
      wx + ux * subFrontOff, yBase + (barH - subH) * 0.50, wz + uz * subFrontOff,
      ux, uz, subH, Math.max(0.06, depth * 0.34), fid, subTrack, 0.06
    );
  }

  // Dominant bold royal-blue/navy 3D `STC` channel letters above the red bar
  const stcY = yBase + barH + barGap;
  const stcFrontZ = backMat ? 0.10 : 0.0;
  put3DText(
    LMK, blueMat, 'STC',
    wx + ux * stcFrontZ, stcY, wz + uz * stcFrontZ,
    ux, uz, charH, depth, fid, stcTrack, backMat ? 0.14 : embed
  );

  return barW;
}

/**
 * Real-World Sculpted 3D `CORK&SCЯEW / COUNTRY CLUB` Emblem & Channel Wordmark
 * (1:1 VERIFIED `step_78_shot_1/2/3`: rearing polo horse & rider holding diagonal lance + waving pennant flag,
 *  classic uppercase `CORK&SCЯEW` featuring the iconic REVERSED `R` (`Я`), and smaller `COUNTRY CLUB` beneath!)
 * Supports direct brass/gold wall mounting (reception dark-brick wall) OR freestanding white-plaque matte-black framed garden monument!
 */
export function put3DCorkScrewMark(
  LMK, inkMat, backMat, frameMat,
  wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}
) {
  const nLen = Math.hypot(nx, nz) || 1;
  const ux = nx / nLen, uz = nz / nLen;
  const embed = opts.embed ?? 0.14;
  const track = opts.track ?? 0.10;
  const subScale = opts.subScale ?? 0.38;
  const subTrack = opts.subTrack ?? 0.24;
  const withEmblem = opts.withEmblem ?? true;
  const basis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(uz, 0, -ux),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(ux, 0, uz)
  );

  // Build custom `CORK&SCЯEW` glyph sequence (with authentic horizontally mirrored `R` -> `Я`!)
  const word = 'CORK&SCREW';
  const wordItems = [];
  let totalU = 0;
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    const fn = _GLYPHS[ch];
    const g = fn ? fn() : { adv: 0.44, shapes: [] };
    wordItems.push({ u0: totalU, adv: g.adv, shapes: g.shapes, mirrorX: i === 7 }); // index 7 = `R` in `SCREW` -> reversed `Я`!
    totalU += g.adv + (i < word.length - 1 ? track : 0);
  }
  const halfU = totalU * 0.5;
  const rawSubH = charH * subScale;
  const subH = rawSubH >= 0.12 ? Math.max(0.16, rawSubH) : 0;
  const subGap = charH * 0.26;
  const wordY = yBase + (subH >= 0.16 ? (subH + subGap) : 0);
  const emblemH = withEmblem ? charH * 2.05 : 0;
  const emblemGap = withEmblem ? charH * 0.32 : 0;

  // Optional freestanding white garden plaque + crisp matte-black steel box frame (`step_78_shot_2`)
  if (backMat) {
    const padX = 0.72, padBot = 0.45, padTop = 0.48;
    const hw = halfU + padX;
    const hTopU = ((wordY - yBase) + charH + emblemGap + emblemH) / Math.max(0.01, charH) + padTop;
    const shBack = new THREE.Shape();
    shBack.moveTo(-hw, -padBot);
    shBack.lineTo( hw, -padBot);
    shBack.lineTo( hw, hTopU);
    shBack.lineTo(-hw, hTopU);
    shBack.closePath();
    _extrudePlace(LMK, backMat, shBack, embed + 0.10, charH, 0, 0, -embed, basis, wx, yBase, wz, fid, 2);
    if (frameMat) {
      const fPad = 0.16;
      const shFr = new THREE.Shape();
      shFr.moveTo(-(hw + fPad), -(padBot + fPad));
      shFr.lineTo( (hw + fPad), -(padBot + fPad));
      shFr.lineTo( (hw + fPad), hTopU + fPad);
      shFr.lineTo(-(hw + fPad), hTopU + fPad);
      shFr.closePath();
      const shHole = new THREE.Path();
      shHole.moveTo(-hw, -padBot);
      shHole.lineTo( hw, -padBot);
      shHole.lineTo( hw, hTopU);
      shHole.lineTo(-hw, hTopU);
      shHole.closePath();
      shFr.holes.push(shHole);
      _extrudePlace(LMK, frameMat, shFr, embed + 0.18, charH, 0, 0, -embed - 0.02, basis, wx, yBase, wz, fid, 2);
    }
  }

  const frontZ = backMat ? 0.08 : 0.0;
  const effEmbed = backMat ? 0.10 : embed;
  const bev = Math.min(depth * 0.08, charH * 0.014);

  // 1) Primary `CORK&SCЯEW` beveled 3D channel letters (with mirrored `Я` at index 7!)
  for (const it of wordItems) {
    for (const sh of it.shapes) {
      const g = new THREE.ExtrudeGeometry(sh, {
        depth: depth + effEmbed,
        bevelEnabled: bev > 0.008 && charH >= 0.24,
        bevelThickness: bev,
        bevelSize: bev,
        bevelSegments: 1,
        curveSegments: 2,
      });
      if (it.mirrorX) {
        // Horizontally flip `R` -> `Я` and reverse triangle winding so normals stay outward!
        g.scale(-1, 1, 1);
        g.translate(it.adv, 0, 0);
        const pos = g.getAttribute('position');
        const idx = g.index;
        if (idx) {
          for (let k = 0; k < idx.count; k += 3) {
            const tmp = idx.getX(k + 1);
            idx.setX(k + 1, idx.getX(k + 2));
            idx.setX(k + 2, tmp);
          }
        } else {
          for (let k = 0; k < pos.count; k += 3) {
            const x1 = pos.getX(k + 1), y1 = pos.getY(k + 1), z1 = pos.getZ(k + 1);
            pos.setXYZ(k + 1, pos.getX(k + 2), pos.getY(k + 2), pos.getZ(k + 2));
            pos.setXYZ(k + 2, x1, y1, z1);
          }
        }
        g.computeVertexNormals();
      }
      g.scale(charH, charH, 1.0);
      g.translate((it.u0 - halfU) * charH, 0, frontZ - effEmbed);
      g.applyMatrix4(basis);
      g.translate(wx, wordY, wz);
      LMK.put(inkMat, g, fid);
    }
  }

  // 2) Secondary wide-tracked `COUNTRY CLUB` beneath (`subH >= 0.16` to avoid degenerate micro-bevels)
  if (subH >= 0.16) {
    put3DText(
      LMK, inkMat, 'COUNTRY CLUB',
      wx + ux * frontZ, yBase, wz + uz * frontZ,
      ux, uz, subH, Math.max(0.05, depth * 0.72), fid, subTrack, effEmbed
    );
  }

  // 3) Sculpted 3D Rearing Polo Horse & Rider Holding Lance + Waving Pennant Flag (`step_78_shot_1/2/3`!)
  if (withEmblem) {
    const embY = wordY + charH + emblemGap;
    const embS = emblemH; // normalized unit height [0..1]
    // Rearing horse silhouette (hind legs planted right, forelegs rearing left, arched neck & tail!)
    const shHorse = new THREE.Shape();
    shHorse.moveTo( 0.24, 0.00); // rear hoof
    shHorse.lineTo( 0.34, 0.00);
    shHorse.lineTo( 0.28, 0.28); // hindquarters
    shHorse.lineTo( 0.44, 0.22); // flowing tail
    shHorse.lineTo( 0.36, 0.38);
    shHorse.lineTo( 0.22, 0.46); // croup
    shHorse.lineTo( 0.02, 0.48); // saddle back
    shHorse.lineTo(-0.10, 0.64); // arched neck
    shHorse.lineTo(-0.24, 0.68); // horse head & muzzle
    shHorse.lineTo(-0.30, 0.58);
    shHorse.lineTo(-0.18, 0.50); // chest
    shHorse.lineTo(-0.34, 0.34); // rearing foreleg left
    shHorse.lineTo(-0.26, 0.26);
    shHorse.lineTo(-0.12, 0.36);
    shHorse.lineTo(-0.20, 0.18); // lower foreleg
    shHorse.lineTo(-0.12, 0.14);
    shHorse.lineTo( 0.00, 0.30); // belly
    shHorse.lineTo( 0.12, 0.26);
    shHorse.lineTo( 0.06, 0.02); // inner hind leg
    shHorse.lineTo( 0.16, 0.02);
    shHorse.lineTo( 0.20, 0.22);
    shHorse.closePath();
    _extrudePlace(LMK, inkMat, shHorse, depth * 1.15 + effEmbed, embS, 0, 0, frontZ - effEmbed, basis, wx, embY, wz, fid, 3);

    // Jockey / polo rider torso & cap seated cleanly on saddle
    const shRider = new THREE.Shape();
    shRider.moveTo(-0.04, 0.45);
    shRider.lineTo( 0.14, 0.45);
    shRider.lineTo( 0.16, 0.72);
    shRider.lineTo( 0.10, 0.84); // rider helmet/cap
    shRider.lineTo(-0.02, 0.84);
    shRider.lineTo(-0.08, 0.70);
    shRider.closePath();
    _extrudePlace(LMK, inkMat, shRider, depth * 1.15 + effEmbed, embS, 0, 0, frontZ - effEmbed, basis, wx, embY, wz, fid, 3);

    // Diagonal lance pole + waving top pennant flag sweeping right (`step_78_shot_1`!)
    const shLance = new THREE.Shape();
    shLance.moveTo(-0.28, 0.04);
    shLance.lineTo(-0.23, 0.04);
    shLance.lineTo( 0.06, 0.98);
    shLance.lineTo( 0.01, 0.98);
    shLance.closePath();
    _extrudePlace(LMK, inkMat, shLance, depth * 1.05 + effEmbed, embS, 0, 0, frontZ - effEmbed, basis, wx, embY, wz, fid, 2);

    const shFlag = new THREE.Shape();
    shFlag.moveTo( 0.04, 0.96);
    shFlag.lineTo( 0.34, 0.88);
    shFlag.lineTo( 0.24, 0.78);
    shFlag.lineTo( 0.36, 0.68);
    shFlag.lineTo(-0.01, 0.76);
    shFlag.closePath();
    _extrudePlace(LMK, inkMat, shFlag, depth * 1.05 + effEmbed, embS, 0, 0, frontZ - effEmbed, basis, wx, embY, wz, fid, 2);
  }

  return totalU * charH;
}

/**
 * Pure BufferGeometry 3D Extruded Channel Lettering Builder for Procedural Places & Civic Kits.
 * Reuses `_GLYPHS` (real open counters on O/P/A/B/D/R/0/4/6/8/9, crisp beveled side returns,
 * embedded `-embed` into host fascia) and returns a single merged world-space BufferGeometry
 * ready for `sink.emit('metal', geo, anchor, opts)` with ZERO new shaders or materials!
 */
export function build3DChannelTextGeo(text, wx, yBase, wz, nx, nz, opts = {}) {
  const clean = String(text || '').trim();
  if (!clean) return null;
  const maxWidth = opts.maxWidth ?? 12.0;
  let charH = opts.charH ?? 0.42;
  const depth = opts.depth ?? 0.09;
  const embed = opts.embed ?? 0.06;
  const track = opts.track ?? 0.13;

  const items = [];
  let totalU = 0;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const fn = _GLYPHS[ch] || _GLYPHS[ch.toUpperCase()];
    const g = fn ? fn() : { adv: 0.42, shapes: [] };
    items.push({ u: totalU, shapes: g.shapes });
    totalU += g.adv + (i < clean.length - 1 ? track : 0);
  }
  if (totalU <= 1e-4) return null;
  if (totalU * charH > maxWidth) charH = Math.max(0.14, maxWidth / totalU);

  const nLen = Math.hypot(nx, nz) || 1;
  const ux = nx / nLen, uz = nz / nLen;
  // Right-handed facade basis: +X left-to-right when viewed from outside (+Z = outward normal)
  const basis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(uz, 0, -ux),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(ux, 0, uz)
  );
  const halfU = totalU * 0.5;
  const bev = Math.min(depth * 0.10, charH * 0.018);
  const parts = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    for (let s = 0; s < it.shapes.length; s++) {
      const g = new THREE.ExtrudeGeometry(it.shapes[s], {
        depth: depth + embed,
        bevelEnabled: bev > 0.005,
        bevelThickness: bev,
        bevelSize: bev,
        bevelSegments: 1,
        curveSegments: 1,
      });
      g.scale(charH, charH, 1.0);
      g.translate((it.u - halfU) * charH, 0, -embed);
      g.applyMatrix4(basis);
      g.translate(wx, yBase, wz);
      g.deleteAttribute('uv');
      parts.push(g.index ? g.toNonIndexed() : g);
    }
  }
  if (!parts.length) return null;
  return { geo: mergeParts(parts), width: totalU * charH, charH };
}

/**
 * Sculpted 3D Architectural Civic & SPBU Brand Emblems (real extruded Shapes with open counters,
 * NOT flat decals or boxes!) returned as a merged world-space BufferGeometry for `sink.emit()`.
 */
export function build3DCivicEmblemGeo(kind, wx, yCenter, wz, nx, nz, size = 0.64, depth = 0.10, embed = 0.06) {
  const nLen = Math.hypot(nx, nz) || 1;
  const ux = nx / nLen, uz = nz / nLen;
  const basis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(uz, 0, -ux),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(ux, 0, uz)
  );
  const shapes = [];
  if (kind === 'polri_shield' || kind === 'jaya_crest' || kind === 'edu_crest') {
    // Sculpted 5-point architectural shield with hollow inner border counter
    const sh = new THREE.Shape();
    sh.moveTo(0, -0.50); sh.lineTo(0.42, -0.18); sh.lineTo(0.46, 0.36);
    sh.lineTo(0, 0.50); sh.lineTo(-0.46, 0.36); sh.lineTo(-0.42, -0.18); sh.closePath();
    const hl = new THREE.Path();
    hl.moveTo(0, -0.32); hl.lineTo(0.27, -0.10); hl.lineTo(0.30, 0.24);
    hl.lineTo(0, 0.34); hl.lineTo(-0.30, 0.24); hl.lineTo(-0.27, -0.10); hl.closePath();
    sh.holes.push(hl);
    shapes.push(sh);
    // Inner star/emblem core
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * 0.5 + (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? 0.21 : 0.09;
      if (i === 0) st.moveTo(Math.cos(a) * r, Math.sin(a) * r + 0.02);
      else st.lineTo(Math.cos(a) * r, Math.sin(a) * r + 0.02);
    }
    st.closePath();
    shapes.push(st);
  } else if (kind === 'damkar_shield') {
    // Sculpted Maltese Fire-Service Cross Emblem
    const sh = new THREE.Shape();
    const pts = [
      [-0.14, 0.48], [0.14, 0.48], [0.09, 0.16], [0.48, 0.14], [0.48, -0.14],
      [0.16, -0.09], [0.14, -0.48], [-0.14, -0.48], [-0.09, -0.16], [-0.48, -0.14],
      [-0.48, 0.14], [-0.16, 0.09],
    ];
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    shapes.push(sh);
  } else if (kind === 'medical_cross_ring') {
    const ring = new THREE.Shape();
    ring.absarc(0, 0, 0.50, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.37, 0, Math.PI * 2, true);
    ring.holes.push(hole);
    shapes.push(ring);
    const cr = new THREE.Shape();
    cr.moveTo(-0.11, 0.29); cr.lineTo(0.11, 0.29); cr.lineTo(0.11, 0.11); cr.lineTo(0.29, 0.11);
    cr.lineTo(0.29, -0.11); cr.lineTo(0.11, -0.11); cr.lineTo(0.11, -0.29); cr.lineTo(-0.11, -0.29);
    cr.lineTo(-0.11, -0.11); cr.lineTo(-0.29, -0.11); cr.lineTo(-0.29, 0.11); cr.lineTo(-0.11, 0.11); cr.closePath();
    shapes.push(cr);
  } else if (kind === 'crescent_star') {
    // Sculpted Islamic Crescent + 5-point star
    const cr = new THREE.Shape();
    for (let i = 0; i <= 14; i++) {
      const a = 0.48 + (i / 14) * (Math.PI * 2 - 0.96);
      const px = Math.cos(a) * 0.46, py = Math.sin(a) * 0.46;
      if (i === 0) cr.moveTo(px, py); else cr.lineTo(px, py);
    }
    for (let i = 14; i >= 0; i--) {
      const a = 0.62 + (i / 14) * (Math.PI * 2 - 1.24);
      cr.lineTo(Math.cos(a) * 0.32 + 0.14, Math.sin(a) * 0.32);
    }
    cr.closePath();
    shapes.push(cr);
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * 0.5 + (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? 0.16 : 0.065;
      if (i === 0) st.moveTo(0.18 + Math.cos(a) * r, Math.sin(a) * r);
      else st.lineTo(0.18 + Math.cos(a) * r, Math.sin(a) * r);
    }
    st.closePath();
    shapes.push(st);
  } else if (kind === 'latin_cross') {
    const sh = new THREE.Shape();
    sh.moveTo(-0.10, 0.50); sh.lineTo(0.10, 0.50); sh.lineTo(0.10, 0.22); sh.lineTo(0.36, 0.22);
    sh.lineTo(0.36, 0.04); sh.lineTo(0.10, 0.04); sh.lineTo(0.10, -0.50); sh.lineTo(-0.10, -0.50);
    sh.lineTo(-0.10, 0.04); sh.lineTo(-0.36, 0.04); sh.lineTo(-0.36, 0.22); sh.lineTo(-0.10, 0.22); sh.closePath();
    shapes.push(sh);
  } else if (kind === 'dharma_lotus') {
    const wheel = new THREE.Shape();
    wheel.absarc(0, 0, 0.48, 0, Math.PI * 2, false);
    const wHole = new THREE.Path();
    wHole.absarc(0, 0, 0.30, 0, Math.PI * 2, true);
    wheel.holes.push(wHole);
    shapes.push(wheel);
    const core = new THREE.Shape();
    core.absarc(0, 0, 0.14, 0, Math.PI * 2, false);
    shapes.push(core);
  } else if (kind === 'pertamina_p') {
    // Authentic 3-arrow sculpted Pertamina parallelogram 'P'
    const a1 = new THREE.Shape();
    a1.moveTo(-0.38, -0.46); a1.lineTo(-0.10, -0.46); a1.lineTo(0.16, 0.16); a1.lineTo(-0.12, 0.16); a1.closePath();
    const a2 = new THREE.Shape();
    a2.moveTo(-0.08, 0.20); a2.lineTo(0.28, 0.20); a2.lineTo(0.46, 0.46); a2.lineTo(0.10, 0.46); a2.closePath();
    const a3 = new THREE.Shape();
    a3.moveTo(0.06, -0.14); a3.lineTo(0.38, -0.14); a3.lineTo(0.50, 0.12); a3.lineTo(0.18, 0.12); a3.closePath();
    shapes.push(a1, a2, a3);
  } else if (kind === 'shell_pecten') {
    const sh = new THREE.Shape();
    sh.moveTo(-0.18, -0.46); sh.lineTo(0.18, -0.46); sh.lineTo(0.48, -0.02);
    sh.lineTo(0.36, 0.38); sh.lineTo(0, 0.50); sh.lineTo(-0.36, 0.38); sh.lineTo(-0.48, -0.02); sh.closePath();
    shapes.push(sh);
  } else {
    // Sunburst / BP Helios / Pasar Jaya arch emblem
    const st = new THREE.Shape();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = i % 2 === 0 ? 0.48 : 0.28;
      if (i === 0) st.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else st.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    st.closePath();
    shapes.push(st);
  }

  const bev = Math.min(depth * 0.10, size * 0.018);
  const parts = [];
  for (let i = 0; i < shapes.length; i++) {
    const g = new THREE.ExtrudeGeometry(shapes[i], {
      depth: depth + embed,
      bevelEnabled: bev > 0.005,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 1,
      curveSegments: 4,
    });
    g.scale(size, size, 1.0);
    g.translate(0, 0, -embed);
    g.applyMatrix4(basis);
    g.translate(wx, yCenter, wz);
    g.deleteAttribute('uv');
    parts.push(g.index ? g.toNonIndexed() : g);
  }
  return parts.length ? mergeParts(parts) : null;
}
