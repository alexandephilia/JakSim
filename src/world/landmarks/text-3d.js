import * as THREE from 'three';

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

export function mk3DChannelMat(patch, rep, key, hex, glowVec = 'vec3(1.15, 1.12, 1.05)', opts = {}) {
  const dg = Number(opts.dayGlow ?? 0.14).toFixed(3);
  const ng = Number(opts.nightGlow ?? 1.55).toFixed(3);
  return patch(new THREE.MeshStandardMaterial({
    color: hex,
    roughness: opts.roughness ?? 0.24,
    metalness: opts.metalness ?? 0.28,
  }), key, sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += ${glowVec} * (${dg} + ${ng} * smoothstep(0.04, 0.62, uNight));`);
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
 * Sculpted 3D SOGO Emblem (Circular Ring + Interior Hourglass Ribbon) + 3D Channel Letters `SOGO`.
 * Verified against May 2025 Street View at Plaza Senayan North Parapet (`step_49.png`).
 */
export function put3DSogoMark(LMK, redMat, railMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.24;
  const track = opts.track ?? 0.14;
  const { ux, uz, basis } = _mkSignBasis(nx, nz);
  const embW = 1.08, gap = 0.26;
  const wordW = measure3DText('SOGO', charH, track) / charH;
  const totalU = embW + gap + wordW;
  const xStart = -totalU * 0.5;
  const embCx = xStart + embW * 0.5;

  // Outer crimson ring with open center counter
  const ring = new THREE.Shape();
  ring.absarc(0, 0, 0.52, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.37, 0, Math.PI * 2, true);
  ring.holes.push(hole);
  _extrudePlace(LMK, redMat, ring, depth + embed, charH, embCx, 0.50, -embed, basis, wx, yBase, wz, fid, 16);

  // Sculpted interior hourglass / ribbon mark (two opposing curved wedges meeting at waist)
  for (const sgn of [-1, 1]) {
    const wedge = new THREE.Shape();
    wedge.moveTo(-0.24, sgn * 0.31);
    wedge.quadraticCurveTo(0.0, sgn * 0.36, 0.24, sgn * 0.31);
    wedge.lineTo(0.07, sgn * 0.02);
    wedge.lineTo(-0.07, sgn * 0.02);
    wedge.closePath();
    _extrudePlace(LMK, redMat, wedge, depth + embed * 0.85, charH, embCx, 0.50, -embed * 0.85, basis, wx, yBase, wz, fid, 8);
  }

  // 3D `SOGO` channel letters shifted right of emblem
  const wordCenterU = xStart + embW + gap + wordW * 0.5;
  const tx = wx + uz * (wordCenterU * charH);
  const tz = wz - ux * (wordCenterU * charH);
  put3DText(LMK, redMat, 'SOGO', tx, yBase, tz, ux, uz, charH, depth, fid, track, embed, { carrierMat: railMat });
  return totalU * charH;
}

/**
 * Sculpted 3D METRO Emblem (Framed Box + Stylized M) + 3D Channel Letters `METRO`.
 * Verified against Street View at Plaza Senayan South Wing (`step_16.png`, `step_20.png`).
 */
export function put3DMetroMark(LMK, redMat, railMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.24;
  const track = opts.track ?? 0.14;
  const { ux, uz, basis } = _mkSignBasis(nx, nz);
  const embW = 1.06, gap = 0.28;
  const wordW = measure3DText('METRO', charH, track) / charH;
  const totalU = embW + gap + wordW;
  const xStart = -totalU * 0.5;
  const embCx = xStart + embW * 0.5;

  // Hollow square emblem frame with real open interior counter
  const sq = new THREE.Shape();
  sq.moveTo(-0.50, -0.50); sq.lineTo(0.50, -0.50); sq.lineTo(0.50, 0.50); sq.lineTo(-0.50, 0.50); sq.closePath();
  const sqH = new THREE.Path();
  sqH.moveTo(-0.37, -0.37); sqH.lineTo(-0.37, 0.37); sqH.lineTo(0.37, 0.37); sqH.lineTo(0.37, -0.37); sqH.closePath();
  sq.holes.push(sqH);
  _extrudePlace(LMK, redMat, sq, depth + embed, charH, embCx, 0.50, -embed, basis, wx, yBase, wz, fid, 4);

  // Stylized bold 3D `M` centered inside the square frame
  const ex = wx + uz * (embCx * charH);
  const ez = wz - ux * (embCx * charH);
  put3DText(LMK, redMat, 'M', ex, yBase + charH * 0.19, ez, ux, uz, charH * 0.62, depth, fid, 0.08, embed * 0.9);

  // 3D `METRO` channel letters shifted right of emblem
  const wordCenterU = xStart + embW + gap + wordW * 0.5;
  const tx = wx + uz * (wordCenterU * charH);
  const tz = wz - ux * (wordCenterU * charH);
  put3DText(LMK, redMat, 'METRO', tx, yBase, tz, ux, uz, charH, depth, fid, track, embed, { carrierMat: railMat });
  return totalU * charH;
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
