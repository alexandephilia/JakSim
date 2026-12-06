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
  return white(g.index ? g.toNonIndexed() : g);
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
  return white(g.index ? g.toNonIndexed() : g);
}

/** Build a single lightweight parked scooter (Beat/Vario/NMAX silhouette, slim diorama geometry). */
function makeScooterParts(ox, oz, rotY, bodyCol) {
  const parts = [];
  const rot = g => {
    g.rotateY(rotY);
    g.translate(ox, 0, oz);
    return g;
  };
  const TIRE = [0.11, 0.12, 0.13], SEAT = [0.16, 0.16, 0.18];
  // Front & rear tires (5-seg cylinders -> crisp at diorama scale, half the tris!)
  const tw1 = cyl(0.24, 0.24, 0.11, 5); tw1.rotateZ(Math.PI / 2); tw1.translate(0, 0.24, 0.56);
  const tw2 = cyl(0.24, 0.24, 0.11, 5); tw2.rotateZ(Math.PI / 2); tw2.translate(0, 0.24, -0.52);
  parts.push(rot(paint(tw1, TIRE)), rot(paint(tw2, TIRE)));
  // Front leg-shield + fairing
  const fr = bx(0.36, 0.64, 0.18, 0, 0.58, 0.42); fr.rotateX(-0.18);
  parts.push(rot(paint(fr, bodyCol)));
  // Rear body deck + seat + handlebar head
  parts.push(rot(paint(bx(0.38, 0.36, 0.86, 0, 0.52, -0.22), bodyCol)));
  parts.push(rot(paint(bx(0.30, 0.14, 0.68, 0, 0.74, -0.26), SEAT)));
  parts.push(rot(paint(bx(0.62, 0.09, 0.14, 0, 0.96, 0.40), SEAT)));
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

  /* 2) floodArm: Pair of bent gooseneck fascia floodlight arms (Indomaret / ruko classic, slim!) */
  const floodArm = mgRaw([
    ...[-0.28, 0.28].flatMap(ox => [
      paint(bx(0.03, 0.03, 0.52, ox, 0.06, 0.26), METAL),
      paint(bx(0.16, 0.055, 0.12, ox, 0.045, 0.52), DARK),
      white(bx(0.12, 0.02, 0.08, ox, 0.018, 0.52)),
    ]),
  ]);

  /* 3) banner: Hanging promo banner / vertical roll-up banner (taut frame + vinyl body) */
  const banner = mgRaw([
    white(bx(0.96, 0.92, 0.025, 0, 0.5, 0.02)),
    paint(bx(1.0, 0.04, 0.04, 0, 0.98, 0.02), METAL),
    paint(bx(1.0, 0.035, 0.04, 0, 0.02, 0.02), METAL),
  ]);

  /* 4) lollipop: Freestanding circular pole sign + BUKA 24 JAM sub-plate (slim 8-seg disc!) */
  const disc = cyl(0.44, 0.44, 0.11, 8);
  disc.rotateX(Math.PI / 2);
  disc.translate(0, 2.75, 0);
  const lollipop = mgRaw([
    paint(cyl(0.05, 0.06, 2.35, 5, 0, 1.175, 0), [0.34, 0.24, 0.19]),
    paint(bx(0.32, 0.06, 0.32, 0, 0.03, 0), DARK),
    paint(disc, WHITE),
    white(bx(0.84, 0.32, 0.09, 0, 2.10, 0)),
    white(cyl(0.20, 0.20, 0.14, 6).rotateX(Math.PI / 2).translate(0, 2.75, 0)),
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

  /* 9) cart: UMKM gerobak/veranda food booth + 2 blue Aqua 5-gallon water jugs (slim 5-seg!) */
  const cartRoof = bx(1.52, 0.06, 0.96, 0, 1.88, 0);
  cartRoof.rotateX(0.14);
  const cart = mgRaw([
    paint(bx(1.30, 0.88, 0.68, 0, 0.54, 0), [0.58, 0.42, 0.26]),
    paint(bx(1.18, 0.52, 0.56, 0, 1.24, 0), [0.86, 0.90, 0.92]),
    paint(bx(0.06, 0.96, 0.62, -0.60, 1.40, 0), DARK),
    paint(bx(0.06, 0.96, 0.62, 0.60, 1.40, 0), DARK),
    white(cartRoof),
    paint(cyl(0.24, 0.24, 0.06, 5).rotateZ(Math.PI / 2).translate(-0.68, 0.26, 0), DARK),
    paint(cyl(0.24, 0.24, 0.06, 5).rotateZ(Math.PI / 2).translate(0.68, 0.26, 0), DARK),
    paint(cyl(0.13, 0.14, 0.42, 5, 0.92, 0.21, 0.14), [0.16, 0.54, 0.86]),
    paint(cyl(0.13, 0.14, 0.42, 5, 0.94, 0.21, -0.18), [0.16, 0.54, 0.86]),
  ]);

  /* 10) bin: Indonesian wheeled municipal trash bin (blue/yellow body + contrasting yellow/dark lid) */
  const bin = mgRaw([
    white(bx(0.46, 0.78, 0.44, 0, 0.44, 0)),
    paint(bx(0.50, 0.11, 0.48, 0, 0.87, 0), [0.95, 0.78, 0.12]),
  ]);

  /* 11) motoPark: Cluster of 2 angled parked scooters (Indomaret / Janji Jiwa / Warteg forecourt!) */
  const motoPark = mgRaw([
    ...makeScooterParts(-0.46, 0.04, 0.22, [0.22, 0.24, 0.28]),
    ...makeScooterParts(0.44, -0.04, -0.16, [0.76, 0.22, 0.20]),
  ]);

  /* 12) umbrella: Outdoor cafe/QSR octagonal patio umbrella + small bistro table underneath */
  const umbCap = cyl(0.06, 1.15, 0.36, 6, 0, 2.28, 0);
  const umbrella = mgRaw([
    white(umbCap),
    paint(cyl(0.032, 0.038, 2.25, 5, 0, 1.125, 0), METAL),
    paint(cyl(0.42, 0.42, 0.05, 6, 0, 0.74, 0), WOOD),
  ]);

  /* 13) bistro: Round cafe table + 2 chairs (slim pedestal chairs -> 2.3x fewer tris!) */
  const bistro = mgRaw([
    paint(cyl(0.36, 0.36, 0.05, 6, 0, 0.74, 0), WOOD),
    paint(cyl(0.04, 0.05, 0.72, 5, 0, 0.36, 0), DARK),
    ...[-0.56, 0.56].flatMap(sx => [
      white(bx(0.38, 0.06, 0.38, sx, 0.45, 0)),
      white(bx(0.05, 0.38, 0.38, sx + Math.sign(sx) * 0.17, 0.66, 0)),
      paint(bx(0.32, 0.42, 0.05, sx, 0.21, -0.14), DARK),
      paint(bx(0.32, 0.42, 0.05, sx, 0.21, 0.14), DARK),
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

  /* 20) parkedCar: Compact Jakarta MPV/city hatchback (slim crisp diorama geometry, 2.3x fewer tris!) */
  const GLASS_C = [0.10, 0.15, 0.20];
  const TIRE_C = [0.11, 0.12, 0.13];
  const LAMP_F = [0.96, 0.94, 0.84], LAMP_R = [0.82, 0.12, 0.12];
  const parkedCar = mgRaw([
    white(bx(1.68, 0.54, 3.92, 0, 0.56, 0)),
    white(bx(1.46, 0.50, 2.08, 0, 1.08, -0.18)),
    paint(bx(1.52, 0.36, 2.12, 0, 1.04, -0.18), GLASS_C),
    paint(bx(1.70, 0.18, 3.96, 0, 0.34, 0), DARK),
    paint(bx(1.48, 0.14, 0.05, 0, 0.62, 1.96), LAMP_F),
    paint(bx(1.48, 0.14, 0.05, 0, 0.66, -1.96), LAMP_R),
    ...[-0.80, 0.80].flatMap(wx => [-1.22, 1.24].map(wz => {
      const w = cyl(0.28, 0.28, 0.18, 5);
      w.rotateZ(Math.PI / 2);
      w.translate(wx, 0.28, wz);
      return paint(w, TIRE_C);
    })),
  ]);

  /* 21) motoSingle: Single parked Beat/Vario scooter (tight kampung lanes & individual bay slots!) */
  const motoSingle = mgRaw(makeScooterParts(0, 0, 0, [0.95, 0.95, 0.95]));

  /* 22) atmBooth: Climate-controlled glass ATM vestibule (slim!) */
  const atmBooth = mgRaw([
    paint(bx(2.15, 0.12, 1.50, 0, 0.06, 0.75), [0.58, 0.58, 0.56]),
    paint(bx(2.10, 2.38, 0.12, 0, 1.31, 0.06), [0.84, 0.86, 0.88]),
    paint(bx(1.96, 1.96, 1.32, 0, 1.12, 0.76), [0.22, 0.34, 0.44]),
    paint(bx(1.42, 1.42, 0.46, 0, 0.84, 0.42), [0.24, 0.26, 0.30]),
    paint(bx(1.16, 0.32, 0.05, 0, 1.24, 0.66), [0.65, 0.92, 1.00]),
    white(bx(2.22, 0.46, 1.58, 0, 2.66, 0.76)),
  ]);

  /* 23) pharmCross: Projecting 3D illuminated green pharmacy cross (Apotek K-24 / Kimia Farma!) */
  const pharmCross = mgRaw([
    paint(bx(0.08, 0.40, 0.32, 0, 0.50, 0.16), METAL),
    paint(bx(0.14, 0.86, 0.86, 0, 0.50, 0.72), WHITE),
    white(bx(0.18, 0.66, 0.24, 0, 0.50, 0.72)),
    white(bx(0.18, 0.24, 0.66, 0, 0.50, 0.72)),
  ]);

  /* 24) aquaLpgStack: Stacked 19L blue Aqua water gallons + green 3kg LPG melon cylinders (slim 5-seg!) */
  const AQUA_B = [0.16, 0.56, 0.88], LPG_G = [0.22, 0.68, 0.28];
  const aquaLpgStack = mgRaw([
    paint(bx(1.18, 0.05, 0.54, 0, 0.03, 0), DARK),
    paint(bx(1.18, 0.04, 0.54, 0, 0.54, 0), DARK),
    paint(bx(0.05, 1.04, 0.52, -0.56, 0.52, 0), DARK),
    paint(bx(0.05, 1.04, 0.52, 0.56, 0.52, 0), DARK),
    ...[-0.36, 0, 0.36].map(gx => paint(cyl(0.13, 0.14, 0.36, 5, gx, 0.23, 0), LPG_G)),
    ...[-0.36, 0, 0.36].map(ax => paint(cyl(0.13, 0.14, 0.44, 5, ax, 0.78, 0), AQUA_B)),
  ]);

  /* 25) crateRack: Stacked delivery crates + retail promotional stand */
  const crateRack = mgRaw([
    white(bx(0.56, 0.62, 0.42, -0.31, 0.31, 0)),
    paint(bx(0.56, 0.32, 0.42, 0.32, 0.16, -0.02), [0.14, 0.42, 0.74]),
    paint(bx(0.54, 0.30, 0.40, 0.30, 0.47, 0), [0.88, 0.68, 0.16]),
  ]);

  /* 26) tireRack: Bengkel Motor / Ban display tire stack + oil drum + red air compressor (slim 5-seg!) */
  const tireRack = mgRaw([
    paint(bx(1.26, 0.06, 0.48, 0, 0.03, 0), DARK),
    paint(bx(1.24, 0.06, 0.06, 0, 0.42, 0), DARK),
    ...[-0.38, -0.12, 0.14, 0.38].map(tx => {
      const tr = cyl(0.28, 0.28, 0.16, 5);
      tr.rotateZ(Math.PI / 2);
      tr.translate(tx, 0.68, 0);
      return paint(tr, TIRE_C);
    }),
    white(cyl(0.24, 0.24, 0.84, 6, 0.96, 0.42, 0)),
    paint(cyl(0.16, 0.16, 0.52, 5).rotateZ(Math.PI / 2).translate(-0.98, 0.28, 0), [0.84, 0.18, 0.16]),
  ]);

  /* 27) laundryRack: Commercial stacked washer-dryer silhouette + colorful laundry baskets */
  const laundryRack = mgRaw([
    paint(bx(1.32, 1.48, 0.62, 0, 0.74, 0.31), [0.92, 0.94, 0.96]),
    paint(cyl(0.22, 0.22, 0.06, 6).rotateX(Math.PI / 2).translate(-0.34, 0.48, 0.64), [0.22, 0.32, 0.42]),
    paint(cyl(0.22, 0.22, 0.06, 6).rotateX(Math.PI / 2).translate(0.34, 0.48, 0.64), [0.22, 0.32, 0.42]),
    paint(cyl(0.22, 0.22, 0.06, 6).rotateX(Math.PI / 2).translate(-0.34, 1.12, 0.64), [0.22, 0.32, 0.42]),
    paint(cyl(0.22, 0.22, 0.06, 6).rotateX(Math.PI / 2).translate(0.34, 1.12, 0.64), [0.22, 0.32, 0.42]),
    white(bx(0.46, 0.34, 0.38, -0.40, 0.17, 0.95)),
    paint(bx(0.44, 0.32, 0.36, 0.22, 0.16, 0.98), [0.92, 0.42, 0.56]),
  ]);

  /* 28) plnMeter: Wall-mounted Indonesian PLN kWh meter cabinet + black conduit riser */
  const plnMeter = mgRaw([
    paint(bx(0.32, 0.46, 0.16, 0, 0.23, 0.08), [0.78, 0.80, 0.82]),
    paint(bx(0.05, 1.45, 0.05, 0.08, 1.05, 0.04), DARK),
  ]);

  /* 29) wheelStop: Precast yellow-and-black striped concrete parking wheel stop */
  const wheelStop = mgRaw([
    paint(bx(1.72, 0.14, 0.18, 0, 0.07, 0), [0.20, 0.21, 0.23]),
    paint(bx(0.95, 0.15, 0.19, 0.00, 0.075, 0), [0.95, 0.78, 0.12]),
  ]);

  /* 30) bollard: Cylindrical stainless/safety sidewalk bollard with reflective collar */
  const bollard = mgRaw([
    white(cyl(0.08, 0.085, 0.82, 5, 0, 0.41, 0)),
    paint(cyl(0.088, 0.088, 0.11, 5, 0, 0.68, 0), [0.96, 0.80, 0.14]),
  ]);

  /* 31) gateSlider: Unit-scalable horizontal-slat sliding residential carport gate */
  const gateParts = [
    bx(1.0, 0.08, 0.08, 0, 0.04, 0),
    bx(1.0, 0.08, 0.08, 0, 0.96, 0),
    bx(0.06, 1.0, 0.08, -0.47, 0.5, 0),
    bx(0.06, 1.0, 0.08, 0.47, 0.5, 0),
    bx(0.92, 0.10, 0.045, 0, 0.28, 0),
    bx(0.92, 0.10, 0.045, 0, 0.50, 0),
    bx(0.92, 0.10, 0.045, 0, 0.72, 0),
  ];
  const gateSlider = mgWhite(gateParts);

  /* 32) guardBooth: Indonesian Pos Satpam / Parking Gate Booth (1.6x2.35x1.5m, sliding dark window + visor + safety plinth) */
  const guardBooth = mgRaw([
    paint(bx(1.68, 0.20, 1.58, 0, 0.10, 0), [0.22, 0.23, 0.25]),
    paint(bx(1.66, 0.08, 1.56, 0, 0.22, 0), [0.95, 0.78, 0.12]),
    white(bx(1.54, 1.02, 1.44, 0, 0.77, 0)),
    paint(bx(1.58, 0.88, 1.48, 0, 1.68, 0), [0.10, 0.16, 0.24]),
    paint(bx(1.92, 0.14, 1.88, 0, 2.22, 0.08), [0.24, 0.27, 0.32]),
    white(bx(1.96, 0.08, 1.92, 0, 2.32, 0.08)),
  ]);

  /* 33) spandekCanopy: Deep West-Jakarta arterial ruko galvanized pipe truss + sloped spandek roof (unit W x 1 x D, wall at z=0) */
  const spandekSheet = bx(1.0, 0.055, 1.04, 0, 0.02, 0.50);
  spandekSheet.rotateX(0.14);
  const spandekCanopy = mgRaw([
    white(spandekSheet),
    paint(bx(1.0, 0.07, 0.06, 0, -0.09, 0.98), METAL),
    paint(bx(0.05, 0.07, 1.0, -0.46, -0.05, 0.50), METAL),
    paint(bx(0.05, 0.07, 1.0,  0.46, -0.05, 0.50), METAL),
    paint(bx(0.04, 0.06, 1.0,  0.00, -0.05, 0.50), METAL),
    paint(bx(0.04, 0.04, 0.72, -0.46, -0.32, 0.34).rotateX(-0.55), METAL),
    paint(bx(0.04, 0.04, 0.72,  0.46, -0.32, 0.34).rotateX(-0.55), METAL),
  ]);

  /* 34) fuelPumpIsland: Raised SPBU island curb + twin double-sided dispensers + U-bollards (centered) */
  const fuelPumpIsland = mgRaw([
    paint(bx(1.45, 0.20, 4.40, 0, 0.10, 0), [0.56, 0.58, 0.60]),
    paint(bx(1.49, 0.08, 4.44, 0, 0.16, 0), [0.95, 0.78, 0.12]),
    ...[-1.05, 1.05].flatMap(oz => [
      paint(bx(0.76, 1.65, 0.52, 0, 1.02, oz), WHITE),
      white(bx(0.80, 0.42, 0.56, 0, 1.98, oz)),
      paint(bx(0.56, 0.36, 0.55, 0, 1.42, oz), [0.10, 0.12, 0.16]),
    ]),
    ...[-1.98, 1.98].map(oz => paint(cyl(0.07, 0.07, 0.92, 5, 0, 0.56, oz), [0.88, 0.16, 0.14])),
  ]);

  /* 35) priceTotem: Tall SPBU LED price monolith totem (1.45x6.4x0.36m, centered) */
  const priceTotem = mgRaw([
    paint(bx(1.60, 0.35, 0.58, 0, 0.175, 0), [0.34, 0.35, 0.37]),
    paint(bx(1.38, 4.45, 0.34, 0, 2.58, 0), [0.18, 0.19, 0.22]),
    white(bx(1.44, 1.55, 0.38, 0, 5.58, 0)),
    ...[1.4, 2.2, 3.0, 3.8].map(py => paint(bx(1.16, 0.38, 0.38, 0, py, 0), [0.96, 0.80, 0.12])),
  ]);

  /* 36) busShelterBay: Terminal Grogol corrugated AKAP passenger shelter + red kiosk bay + metal bench (centered) */
  const shRoof = bx(8.6, 0.14, 3.4, 0, 3.15, 0);
  shRoof.rotateX(0.10);
  const busShelterBay = mgRaw([
    paint(bx(8.4, 0.18, 3.2, 0, 0.09, 0), [0.58, 0.58, 0.56]),
    paint(shRoof, [0.46, 0.50, 0.54]),
    ...[-3.8, -1.2, 1.4, 3.8].map(ox => paint(cyl(0.08, 0.09, 3.05, 5, ox, 1.58, -1.15), [0.22, 0.44, 0.32])),
    ...[-3.8, 3.8].map(ox => paint(cyl(0.08, 0.09, 2.85, 5, ox, 1.48, 1.15), [0.22, 0.44, 0.32])),
    // Corrugated red ticket booth on left end (Terminal Grogol photo grogol_wm_1.jpg!)
    white(bx(2.4, 2.55, 1.95, -2.65, 1.44, -0.25)),
    paint(bx(1.45, 0.95, 0.08, -2.65, 1.58, 0.74), [0.12, 0.16, 0.22]),
    // Green tubular steel passenger bench on right side
    paint(bx(4.4, 0.08, 0.52, 1.35, 0.52, -0.65), [0.16, 0.48, 0.32]),
    paint(bx(4.4, 0.42, 0.07, 1.35, 0.78, -0.92), [0.16, 0.48, 0.32]),
  ]);

  /* 37) overheadCablePole: Concrete Jakarta PLN/Telkom pole + crossarm + junction box + cable coil (9.2m tall, centered) */
  const overheadCablePole = mgRaw([
    paint(cyl(0.11, 0.17, 9.2, 6, 0, 4.6, 0), [0.62, 0.61, 0.58]),
    paint(bx(1.65, 0.10, 0.10, 0, 8.75, 0), METAL),
    paint(bx(1.35, 0.09, 0.09, 0, 7.85, 0), METAL),
    // Coiled black fiber-optic cable bundle + weathered cream PLN junction box (kt_wm_2.jpg!)
    paint(cyl(0.32, 0.32, 0.18, 8).rotateX(Math.PI / 2).translate(0.18, 6.95, 0.22), [0.12, 0.13, 0.14]),
    paint(bx(0.42, 0.58, 0.32, 0, 3.35, 0.24), [0.84, 0.80, 0.70]),
  ]);

  return {
    winShop, floodArm, banner, lollipop, cubeSign, pylon, driveThru, boomGate,
    cart, bin, motoPark, umbrella, bistro, aframe, cone, trellis, wedge, gable,
    palmPot, flagPole,
    parkedCar, motoSingle, atmBooth, pharmCross, aquaLpgStack, crateRack,
    tireRack, laundryRack, plnMeter, wheelStop, bollard, gateSlider,
    guardBooth, spandekCanopy, fuelPumpIsland, priceTotem, busShelterBay, overheadCablePole,
  };
}

export const EXTRA_LODC = (GPU) => ({
  winShop:      [0.68, 420, false, 1],
  floodArm:     [1.05, 420, false, 1],
  banner:       [0.85, 420, false, 1],
  lollipop:     [0.72, 420, false, 1],
  cubeSign:     [0.75, 420, false, 1],
  pylon:        [0.58, 420, GPU.tier >= 2, 0],
  driveThru:    [0.60, 420, GPU.tier >= 2, 0],
  boomGate:     [0.78, 420, false, 1],
  cart:         [0.88, 420, false, 1],
  bin:          [1.25, 420, false, 1],
  motoPark:     [0.95, 420, false, 1],
  umbrella:     [0.78, 420, false, 1],
  bistro:       [1.10, 420, false, 1],
  aframe:       [1.20, 420, false, 1],
  cone:         [1.35, 420, false, 1],
  trellis:      [0.45, 840, GPU.tier >= 1, 0],
  wedge:        [0,    840, true, 0],
  gable:        [0,    420, true, 0],
  palmPot:      [0.85, 420, false, 1],
  flagPole:     [0.48, 840, false, 0],
  parkedCar:    [0.72, 420, false, 1],
  motoSingle:   [1.00, 420, false, 1],
  atmBooth:     [0.66, 420, false, 1],
  pharmCross:   [0.76, 420, false, 1],
  aquaLpgStack: [1.15, 420, false, 1],
  crateRack:    [1.18, 420, false, 1],
  tireRack:     [1.05, 420, false, 1],
  laundryRack:  [1.05, 420, false, 1],
  plnMeter:     [1.35, 420, false, 1],
  wheelStop:    [1.18, 420, false, 1],
  bollard:      [1.15, 420, false, 1],
  gateSlider:   [0.82, 420, false, 1],
  guardBooth:   [0.72, 420, false, 1],
  spandekCanopy:[0.78, 420, false, 1],
  fuelPumpIsland:[0.62, 420, false, 1],
  priceTotem:   [0.52, 420, GPU.tier >= 2, 0],
  busShelterBay:[0.58, 420, false, 1],
  overheadCablePole:[0.68, 420, false, 1],
});

export const EXTRA_CAPS = (T3) => ({
  winShop:      T3(10000, 28000, 52000),
  floodArm:     T3(2500, 7000, 14000),
  banner:       T3(3500, 9000, 18000),
  lollipop:     T3(1000, 2600, 5000),
  cubeSign:     T3(800, 2000, 4000),
  pylon:        T3(1400, 3800, 7200),
  driveThru:    T3(400, 1200, 2400),
  boomGate:     T3(600, 1800, 3400),
  cart:         T3(1200, 3400, 6800),
  bin:          T3(1800, 5200, 10000),
  motoPark:     T3(2400, 6800, 13000),
  umbrella:     T3(1200, 3600, 7200),
  bistro:       T3(1800, 5200, 10000),
  aframe:       T3(1400, 4000, 8000),
  cone:         T3(1200, 3200, 6400),
  trellis:      T3(1600, 4800, 9600),
  wedge:        T3(2400, 6800, 14000),
  gable:        T3(3000, 8400, 16000),
  palmPot:      T3(2400, 6800, 13000),
  flagPole:     T3(400, 1200, 2400),
  parkedCar:    T3(2400, 6400, 12000),
  motoSingle:   T3(2400, 6400, 12000),
  atmBooth:     T3(800, 2200, 4400),
  pharmCross:   T3(600, 1800, 3600),
  aquaLpgStack: T3(1400, 4000, 8000),
  crateRack:    T3(1400, 4000, 8000),
  tireRack:     T3(800, 2400, 4800),
  laundryRack:  T3(800, 2400, 4800),
  plnMeter:     T3(2000, 5600, 11000),
  wheelStop:    T3(2400, 6800, 13000),
  bollard:      T3(2600, 7200, 14000),
  gateSlider:   T3(2400, 6800, 13000),
  guardBooth:   T3(400, 1200, 2400),
  spandekCanopy:T3(1600, 4400, 8800),
  fuelPumpIsland:T3(300, 900, 1800),
  priceTotem:   T3(300, 900, 1800),
  busShelterBay:T3(200, 600, 1200),
  overheadCablePole:T3(800, 2200, 4400),
});

export const EXTRA_ROOF_UNITS = [
  'lollipop', 'cubeSign', 'pylon', 'driveThru', 'boomGate', 'cart', 'bin',
  'motoPark', 'umbrella', 'bistro', 'aframe', 'cone', 'wedge', 'palmPot', 'flagPole',
  'parkedCar', 'motoSingle', 'aquaLpgStack', 'crateRack', 'tireRack', 'wheelStop', 'bollard',
  'guardBooth', 'fuelPumpIsland', 'priceTotem', 'busShelterBay', 'overheadCablePole',
];

export const EXTRA_MACRO_MODS = ['wedge', 'gable'];

export const EXTRA_MAT_KIND = {
  winShop:      'shopWin',
  floodArm:     'metal',
  banner:       'prop',
  lollipop:     'prop',
  cubeSign:     'prop',
  pylon:        'prop',
  driveThru:    'metal',
  boomGate:     'prop',
  cart:         'prop',
  bin:          'prop',
  motoPark:     'metal',
  umbrella:     'prop',
  bistro:       'prop',
  aframe:       'prop',
  cone:         'prop',
  trellis:      'metal',
  wedge:        'conc',
  gable:        'conc',
  palmPot:      'prop',
  flagPole:     'metal',
  parkedCar:    'metal',
  motoSingle:   'metal',
  atmBooth:     'shopWin',
  pharmCross:   'prop',
  aquaLpgStack: 'prop',
  crateRack:    'prop',
  tireRack:     'prop',
  laundryRack:  'metal',
  plnMeter:     'metal',
  wheelStop:    'conc',
  bollard:      'metal',
  gateSlider:   'metal',
  guardBooth:   'prop',
  spandekCanopy:'metal',
  fuelPumpIsland:'prop',
  priceTotem:   'prop',
  busShelterBay:'prop',
  overheadCablePole:'conc',
};
