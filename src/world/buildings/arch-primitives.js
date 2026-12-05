import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Architectural & Streetscape 3D Primitive Library for JakSim Procedural Buildings.
 * Every unit geometry is normalized, non-indexed with clean vertex colors (no uv attribute)
 * so it merges cleanly into facade-modules.js InstancedMesh pools with modFadeV Nyquist handoff.
 *
 * Coordinate convention:
 *   - Origin at base (y = 0), +x along facade wall, +y up, +z outward from wall.
 *   - Ground/rooftop freestanding props (ROOF_UNITS) are centered at (x = 0, z = 0).
 */

const bx = (w, h, d, x = 0, y = 0, z = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  g.deleteAttribute('uv');
  return g.toNonIndexed();
};

const cyl = (rt, rb, h, seg = 6, x = 0, y = 0, z = 0) => {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  g.translate(x, y, z);
  g.deleteAttribute('uv');
  return g.toNonIndexed();
};

const paint = (g, rgb) => {
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    col[i * 3] = rgb[0];
    col[i * 3 + 1] = rgb[1];
    col[i * 3 + 2] = rgb[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
};

const white = g => paint(g, [1, 1, 1]);
const mgWhite = parts => white(mergeGeometries(parts));
const mgRaw = parts => mergeGeometries(parts);

/** Build right-slanted wedge prism (centered X/Z, y in [0..1], high at -z, 0 at +z). */
function makeWedgeGeo() {
  const sh = new THREE.Shape();
  sh.moveTo(-0.5, 0);
  sh.lineTo(0.5, 0);
  sh.lineTo(-0.5, 1);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false });
  g.rotateY(-Math.PI / 2);
  g.translate(0.5, 0, 0);
  g.deleteAttribute('uv');
  return white(g.toNonIndexed());
}

/** Build symmetric crisp gable triangular prism (x in [-0.5..0.5], y in [0..1], z in [0..1]). */
function makeGableGeo() {
  const sh = new THREE.Shape();
  sh.moveTo(-0.5, 0);
  sh.lineTo(0.5, 0);
  sh.lineTo(0, 1);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false });
  g.deleteAttribute('uv');
  return white(g.toNonIndexed());
}

/** Build a single lightweight parked scooter (Beat/Vario/NMAX silhouette, ~36 tris). */
function makeScooterParts(ox, oz, rotY, bodyCol) {
  const parts = [];
  const rot = g => {
    g.rotateY(rotY);
    g.translate(ox, 0, oz);
    return g;
  };
  const TIRE = [0.11, 0.12, 0.13], SEAT = [0.16, 0.16, 0.18], CHRM = [0.68, 0.70, 0.74];
  // Front & rear tires
  const tw1 = cyl(0.24, 0.24, 0.11, 7); tw1.rotateZ(Math.PI / 2); tw1.translate(0, 0.24, 0.56);
  const tw2 = cyl(0.24, 0.24, 0.11, 7); tw2.rotateZ(Math.PI / 2); tw2.translate(0, 0.24, -0.52);
  parts.push(rot(paint(tw1, TIRE)), rot(paint(tw2, TIRE)));
  // Front leg-shield & fairing (tilted back slightly)
  const fr = bx(0.36, 0.62, 0.18, 0, 0.58, 0.44); fr.rotateX(-0.18);
  parts.push(rot(paint(fr, bodyCol)));
  // Floorboard & rear body deck
  parts.push(rot(paint(bx(0.34, 0.12, 0.52, 0, 0.30, 0.08), TIRE)));
  parts.push(rot(paint(bx(0.38, 0.34, 0.78, 0, 0.54, -0.30), bodyCol)));
  // Black contoured seat
  parts.push(rot(paint(bx(0.30, 0.13, 0.66, 0, 0.75, -0.26), SEAT)));
  // Handlebar head & bars
  parts.push(rot(paint(bx(0.64, 0.06, 0.10, 0, 0.96, 0.38), SEAT)));
  parts.push(rot(paint(bx(0.22, 0.14, 0.14, 0, 0.96, 0.43), bodyCol)));
  // Tiny mirrors / headlamp highlight
  parts.push(rot(paint(bx(0.14, 0.08, 0.04, 0, 0.94, 0.51), CHRM)));
  return parts;
}

export function createExtraArchGeometries() {
  const DARK = [0.16, 0.17, 0.19];
  const METAL = [0.58, 0.61, 0.65];
  const WHITE = [0.94, 0.94, 0.92];
  const WOOD = [0.56, 0.39, 0.23];
  const LEAF = [0.20, 0.46, 0.20];
  const LEAF_HI = [0.28, 0.56, 0.24];

  /* 1) winShop: Lit retail storefront glass + sleek aluminum mullions & transom (instanceColor tints interior!) */
  const winShop = mgRaw([
    // Glass pane at z = 0.055 colored white so instanceColor sets exact interior tint (cool 5500K vs warm 2800K!)
    white((() => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0.055); g.deleteAttribute('uv'); return g.toNonIndexed(); })()),
    // Crisp dark/silver frame rails + double mullions + upper transom bar
    paint(mergeGeometries([
      bx(1.02, 0.055, 0.11, 0, 0.975, 0.055),
      bx(1.04, 0.055, 0.13, 0, 0.025, 0.065),
      bx(0.045, 0.96, 0.10, -0.49, 0.5, 0.055),
      bx(0.045, 0.96, 0.10, 0.49, 0.5, 0.055),
      bx(0.036, 0.94, 0.045, -0.17, 0.5, 0.082),
      bx(0.036, 0.94, 0.045, 0.17, 0.5, 0.082),
      bx(0.96, 0.036, 0.045, 0, 0.74, 0.082),
    ]), [0.18, 0.20, 0.23]),
  ]);

  /* 2) floodArm: Row of 3 bent gooseneck fascia floodlight arms (Indomaret / ruko classic!) */
  const floodArm = mgRaw([
    ...[-0.33, 0, 0.33].flatMap(ox => [
      paint(bx(0.025, 0.025, 0.52, ox, 0.06, 0.26), METAL),
      paint(bx(0.025, 0.14, 0.025, ox, 0.0, 0.02), METAL),
      paint(bx(0.15, 0.045, 0.10, ox, 0.05, 0.53), DARK),
      white(bx(0.12, 0.015, 0.075, ox, 0.022, 0.53)), // bright lens underside
    ]),
  ]);

  /* 3) banner: Hanging promo banner / vertical roll-up banner (taut frame + vinyl body) */
  const banner = mgRaw([
    white(bx(0.96, 0.92, 0.025, 0, 0.5, 0.02)),
    paint(bx(1.0, 0.04, 0.04, 0, 0.98, 0.02), METAL),
    paint(bx(1.0, 0.035, 0.04, 0, 0.02, 0.02), METAL),
  ]);

  /* 4) lollipop: Freestanding circular pole sign + BUKA 24 JAM sub-plate (Kopi Kenangan Ruko Mardani!) */
  const disc = cyl(0.42, 0.42, 0.12, 14);
  disc.rotateX(Math.PI / 2);
  disc.translate(0, 2.75, 0);
  const rim = cyl(0.46, 0.46, 0.09, 14);
  rim.rotateX(Math.PI / 2);
  rim.translate(0, 2.75, 0);
  const lollipop = mgRaw([
    paint(cyl(0.05, 0.06, 2.35, 7, 0, 1.175, 0), [0.34, 0.24, 0.19]), // pole
    paint(bx(0.32, 0.06, 0.32, 0, 0.03, 0), DARK), // base flange
    paint(rim, DARK),
    paint(disc, WHITE), // bright white face
    white(bx(0.84, 0.32, 0.09, 0, 2.10, 0)), // brand-colored 24-JAM sub-plate
    white(cyl(0.19, 0.19, 0.145, 10).rotateX(Math.PI / 2).translate(0, 2.75, 0)), // colored center emblem
  ]);

  /* 5) cubeSign: Freestanding glowing cube lightbox on thin steel pole (Toko Kopi Tuku!) */
  const cubeSign = mgRaw([
    paint(cyl(0.045, 0.055, 2.20, 7, 0, 1.10, 0), DARK),
    paint(bx(0.28, 0.05, 0.28, 0, 0.025, 0), DARK),
    white(bx(0.62, 0.62, 0.62, 0, 2.50, 0)),
    paint(bx(0.65, 0.04, 0.65, 0, 2.19, 0), DARK),
  ]);

  /* 6) pylon: Tall backlit monolith totem (McD / KFC / Indomaret / Apartment entrance) */
  const pylon = mgRaw([
    paint(bx(0.92, 0.14, 0.36, 0, 0.07, 0), [0.24, 0.25, 0.27]),
    paint(bx(0.76, 0.62, 0.24, 0, 0.45, 0), DARK),
    white(bx(0.80, 0.36, 0.28, 0, 0.82, 0)), // glowing upper brand header
    paint(bx(0.06, 0.96, 0.28, -0.41, 0.52, 0), METAL),
    paint(bx(0.06, 0.96, 0.28, 0.41, 0.52, 0), METAL),
  ]);

  /* 7) driveThru: Overhead clearance gantry beam + hanging yellow height pipe (McD Hayam Wuruk!) */
  const driveThru = mgRaw([
    paint(bx(0.28, 1.0, 0.28, -0.48, 0.5, 0), DARK),
    paint(bx(0.36, 0.10, 0.36, -0.48, 0.05, 0), [0.35, 0.36, 0.38]),
    white(bx(1.06, 0.16, 0.22, 0.04, 0.92, 0)), // bold red/brand overhead beam
    paint(bx(0.84, 0.05, 0.06, 0.08, 0.78, 0), [0.96, 0.80, 0.12]), // hanging yellow clearance bar
    paint(bx(0.02, 0.12, 0.02, -0.22, 0.84, 0), METAL),
    paint(bx(0.02, 0.12, 0.02, 0.38, 0.84, 0), METAL),
  ]);

  /* 8) boomGate: Modern apartment security kiosk + red-white parking barrier arm */
  const boomGate = mgRaw([
    // Guard kiosk
    paint(bx(1.15, 2.25, 1.15, -1.65, 1.125, 0), [0.26, 0.28, 0.31]),
    paint(bx(1.42, 0.12, 1.42, -1.65, 2.30, 0), [0.85, 0.83, 0.78]),
    paint(bx(1.19, 0.95, 1.19, -1.65, 1.55, 0), [0.10, 0.16, 0.22]), // dark wrap glass
    // Barrier housing post
    white(bx(0.30, 0.98, 0.30, -0.75, 0.49, 0)),
    // Red-white barrier arm
    paint(bx(0.75, 0.07, 0.05, -0.22, 0.84, 0), [0.88, 0.16, 0.16]),
    paint(bx(0.75, 0.07, 0.05, 0.53, 0.84, 0), WHITE),
    paint(bx(0.75, 0.07, 0.05, 1.28, 0.84, 0), [0.88, 0.16, 0.16]),
    paint(bx(0.65, 0.07, 0.05, 1.98, 0.84, 0), WHITE),
  ]);

  /* 9) cart: UMKM gerobak/veranda food booth + 2 blue Aqua 5-gallon water jugs (Indomaret Bintaro!) */
  const cartRoof = bx(1.52, 0.06, 0.96, 0, 1.88, 0);
  cartRoof.rotateX(0.14);
  const cart = mgRaw([
    paint(bx(1.30, 0.88, 0.68, 0, 0.54, 0), [0.58, 0.42, 0.26]), // wooden body
    paint(bx(1.18, 0.52, 0.56, 0, 1.24, 0), [0.86, 0.90, 0.92]), // bright vitrine glass
    ...[-0.62, 0.62].flatMap(cx => [-0.31, 0.31].map(cz => paint(bx(0.04, 0.96, 0.04, cx, 1.40, cz), DARK))),
    white(cartRoof), // brand/tarp colored roof (orange/red/blue via instanceColor)
    paint(cyl(0.24, 0.24, 0.06, 8).rotateZ(Math.PI / 2).translate(-0.68, 0.26, 0), DARK),
    paint(cyl(0.24, 0.24, 0.06, 8).rotateZ(Math.PI / 2).translate(0.68, 0.26, 0), DARK),
    // Two iconic blue Aqua gallons sitting beside the cart!
    paint(cyl(0.13, 0.14, 0.42, 7, 0.92, 0.21, 0.14), [0.16, 0.54, 0.86]),
    paint(cyl(0.13, 0.14, 0.42, 7, 0.94, 0.21, -0.18), [0.16, 0.54, 0.86]),
  ]);

  /* 10) bin: Indonesian wheeled municipal trash bin (blue/yellow body + contrasting yellow/dark lid) */
  const bin = mgRaw([
    white(bx(0.46, 0.78, 0.44, 0, 0.44, 0)),
    paint(bx(0.50, 0.11, 0.48, 0, 0.87, 0), [0.95, 0.78, 0.12]), // yellow lid
    paint(cyl(0.08, 0.08, 0.52, 6).rotateZ(Math.PI / 2).translate(0, 0.08, -0.18), DARK),
  ]);

  /* 11) motoPark: Cluster of 2 angled parked scooters (Indomaret / Janji Jiwa / Warteg forecourt!) */
  const motoPark = mgRaw([
    ...makeScooterParts(-0.46, 0.04, 0.22, [0.22, 0.24, 0.28]),
    ...makeScooterParts(0.44, -0.04, -0.16, [0.76, 0.22, 0.20]),
  ]);

  /* 12) umbrella: Outdoor cafe/QSR octagonal patio umbrella + small bistro table underneath */
  const umbCap = cyl(0.06, 1.15, 0.36, 8, 0, 2.28, 0);
  const umbrella = mgRaw([
    white(umbCap), // canopy tinted by instanceColor (red KFC / cream cafe / green Fore)
    paint(cyl(0.032, 0.038, 2.25, 6, 0, 1.125, 0), METAL),
    paint(cyl(0.28, 0.30, 0.06, 8, 0, 0.03, 0), DARK),
    paint(cyl(0.42, 0.42, 0.04, 8, 0, 0.74, 0), WOOD),
  ]);

  /* 13) bistro: Round cafe table + 2 chairs (Fore / Indomaret Point / boutique cafe!) */
  const bistro = mgRaw([
    paint(cyl(0.36, 0.36, 0.045, 9, 0, 0.74, 0), WOOD),
    paint(cyl(0.035, 0.04, 0.72, 6, 0, 0.36, 0), DARK),
    paint(cyl(0.24, 0.26, 0.03, 8, 0, 0.015, 0), DARK),
    // Left & right chairs
    ...[-0.56, 0.56].flatMap(sx => [
      white(bx(0.38, 0.045, 0.38, sx, 0.45, 0)),
      white(bx(0.045, 0.38, 0.38, sx + Math.sign(sx) * 0.17, 0.66, 0)),
      paint(bx(0.035, 0.44, 0.035, sx - 0.15, 0.22, -0.15), DARK),
      paint(bx(0.035, 0.44, 0.035, sx + 0.15, 0.22, -0.15), DARK),
      paint(bx(0.035, 0.44, 0.035, sx - 0.15, 0.22, 0.15), DARK),
      paint(bx(0.035, 0.44, 0.035, sx + 0.15, 0.22, 0.15), DARK),
    ]),
  ]);

  /* 14) aframe: Real triangular A-frame sidewalk menu board */
  const legF = bx(0.54, 0.96, 0.04, 0, 0.48, 0.14); legF.rotateX(-0.22);
  const legB = bx(0.54, 0.96, 0.04, 0, 0.48, -0.14); legB.rotateX(0.22);
  const aframe = mgRaw([
    paint(legF, DARK),
    paint(legB, DARK),
    white(bx(0.44, 0.64, 0.05, 0, 0.52, 0.16).rotateX(-0.22)),
  ]);

  /* 15) cone: Iconic orange Indonesian parking traffic cone with reflective white stripe */
  const cone = mgRaw([
    paint(bx(0.34, 0.04, 0.34, 0, 0.02, 0), [0.16, 0.16, 0.18]),
    paint(cyl(0.05, 0.15, 0.62, 7, 0, 0.35, 0), [0.95, 0.36, 0.08]),
    paint(cyl(0.085, 0.105, 0.13, 7, 0, 0.44, 0), WHITE),
  ]);

  /* 16) trellis: Open architectural steel pergola / cantilevered shade louvers (Cosmo Terrace / Menteng Park!) */
  const trellisParts = [
    bx(1.0, 1.0, 0.08, 0, 0.5, 0.04),
    bx(1.0, 1.0, 0.08, 0, 0.5, 0.96),
    bx(0.05, 1.0, 1.0, -0.475, 0.5, 0.5),
    bx(0.05, 1.0, 1.0, 0.475, 0.5, 0.5),
  ];
  for (let i = 1; i <= 5; i++) {
    trellisParts.push(bx(0.96, 0.72, 0.035, 0, 0.5, i / 6));
  }
  const trellis = mgWhite(trellisParts);

  /* 17) wedge & gable: Slanted mechanical/glass crowns (Casa Domaine / Green Central) & twin gables (Ruko Modern 2026) */
  const wedge = makeWedgeGeo();
  const gable = makeGableGeo();

  /* 18) palmPot: Square stone planter box + fanning tropical palm fronds (Thamrin Residence / KFC / Pasar Baru) */
  const palmParts = [
    paint(bx(0.92, 0.52, 0.92, 0, 0.26, 0), [0.42, 0.41, 0.39]),
    paint(bx(0.84, 0.08, 0.84, 0, 0.52, 0), [0.22, 0.19, 0.16]), // soil
    paint(cyl(0.07, 0.11, 0.95, 6, 0, 0.95, 0), [0.44, 0.36, 0.26]), // trunk
  ];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const frond = bx(0.28, 0.05, 0.95, 0, 0, 0.48);
    frond.rotateX(0.32 + (k % 2) * 0.16);
    frond.rotateY(a);
    frond.translate(0, 1.38, 0);
    palmParts.push(paint(frond, k % 2 ? LEAF : LEAF_HI));
  }
  const palmPot = mgRaw(palmParts);

  /* 19) flagPole: Tall brushed-steel Indonesian Merah-Putih flagpole (Thamrin Residence courtyard!) */
  const flagPole = mgRaw([
    paint(cyl(0.008, 0.014, 1.0, 6, 0, 0.5, 0), [0.76, 0.78, 0.82]),
    paint(bx(0.06, 0.04, 0.06, 0, 0.02, 0), DARK),
    // Merah-Putih flag near top (scaled by pole height ~10m -> ~2.0m x 1.3m flag)
    paint(bx(0.21, 0.065, 0.008, 0.11, 0.935, 0), [0.86, 0.12, 0.14]),
    paint(bx(0.21, 0.065, 0.008, 0.11, 0.870, 0), [0.96, 0.96, 0.94]),
  ]);

  return {
    winShop, floodArm, banner, lollipop, cubeSign, pylon, driveThru, boomGate,
    cart, bin, motoPark, umbrella, bistro, aframe, cone, trellis, wedge, gable,
    palmPot, flagPole,
  };
}

export const EXTRA_LODC = (GPU) => ({
  winShop:   [0.68, 420, false, 1],
  floodArm:  [1.05, 420, false, 1],
  banner:    [0.85, 420, false, 1],
  lollipop:  [0.72, 420, GPU.tier >= 1, 1],
  cubeSign:  [0.75, 420, GPU.tier >= 1, 1],
  pylon:     [0.58, 420, GPU.tier >= 1, 0],
  driveThru: [0.60, 420, GPU.tier >= 1, 0],
  boomGate:  [0.78, 420, GPU.tier >= 1, 1],
  cart:      [0.88, 420, GPU.tier >= 1, 1],
  bin:       [1.25, 420, false, 1],
  motoPark:  [0.95, 420, GPU.tier >= 1, 1],
  umbrella:  [0.78, 420, GPU.tier >= 1, 1],
  bistro:    [1.10, 420, false, 1],
  aframe:    [1.20, 420, false, 1],
  cone:      [1.35, 420, false, 1],
  trellis:   [0.45, 840, GPU.tier >= 1, 0],
  wedge:     [0,    840, true, 0],
  gable:     [0,    420, true, 0],
  palmPot:   [0.85, 420, GPU.tier >= 1, 1],
  flagPole:  [0.48, 840, false, 0],
});

export const EXTRA_CAPS = (T3) => ({
  winShop:   T3(10000, 28000, 52000),
  floodArm:  T3(2500, 7000, 14000),
  banner:    T3(3500, 9000, 18000),
  lollipop:  T3(1000, 2600, 5000),
  cubeSign:  T3(800, 2000, 4000),
  pylon:     T3(1400, 3800, 7200),
  driveThru: T3(400, 1200, 2400),
  boomGate:  T3(600, 1800, 3400),
  cart:      T3(1200, 3400, 6800),
  bin:       T3(1800, 5200, 10000),
  motoPark:  T3(2400, 6800, 13000),
  umbrella:  T3(1200, 3600, 7200),
  bistro:    T3(1800, 5200, 10000),
  aframe:    T3(1400, 4000, 8000),
  cone:      T3(1200, 3200, 6400),
  trellis:   T3(1600, 4800, 9600),
  wedge:     T3(2400, 6800, 14000),
  gable:     T3(3000, 8400, 16000),
  palmPot:   T3(2400, 6800, 13000),
  flagPole:  T3(400, 1200, 2400),
});

export const EXTRA_ROOF_UNITS = [
  'lollipop', 'cubeSign', 'pylon', 'driveThru', 'boomGate', 'cart', 'bin',
  'motoPark', 'umbrella', 'bistro', 'aframe', 'cone', 'wedge', 'palmPot', 'flagPole',
];

export const EXTRA_MACRO_MODS = ['wedge', 'gable'];

export const EXTRA_MAT_KIND = {
  winShop:   'shopWin',
  floodArm:  'metal',
  banner:    'prop',
  lollipop:  'prop',
  cubeSign:  'prop',
  pylon:     'prop',
  driveThru: 'metal',
  boomGate:  'prop',
  cart:      'prop',
  bin:       'prop',
  motoPark:  'metal',
  umbrella:  'prop',
  bistro:    'prop',
  aframe:    'prop',
  cone:      'prop',
  trellis:   'metal',
  wedge:     'conc',
  gable:     'conc',
  palmPot:   'prop',
  flagPole:  'metal',
};
