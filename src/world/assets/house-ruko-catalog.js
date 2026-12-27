import {furnishYard,plantedBorder} from './yard-furnishings.js';
import {buildRetailFront,buildInfill,fasciaName,channelLetters} from './retail-frontage.js';
import {createCivicPublicBuilders} from './civic-public-catalog.js';
/**
 * Architectural House & Ruko Lot Asset Catalog (27 Landmark-Grade 1-Set Modular Lot Assets).
 *
 * Every asset is a cohesive miniature architectural lot in local space:
 *   - X in [-w/2, +w/2] along street frontage
 *   - Z in [-d/2, +d/2] where +Z faces OUTWARD toward the street (+d/2 = front gate/sidewalk line)
 *   - Corner assets have active 2-facade architecture on BOTH +Z (primary street) and +X (secondary street)
 *   - Y = 0 is ground datum (-0.18 m solid plinth embed + contact-shadow plinth skirt -> zero floating seams)
 *   - Full-span hip `jurai` ribs, overhanging `lisplang`, split-AC condensers, rooftop `toren air` tanks,
 *     ruko rolling-shutter grooves & fascia frames, and open pedestrian wicket gates aligned to live portals.
 *
 * Each asset splits cleanly into shared instanced sub-layers using existing patched materials
 * (`archC`, `tileLM`, `roofLM`, `archW`) -> ZERO new shader patch() keys, 100% damageView coverage.
 * Pure deterministic geometry (zero unseeded PRNG calls).
 */

import * as THREE from 'three';
import { LOT_ASSET_SPECS } from '../zoning/road-zoning-grid.js';
import { fitBrandSign } from '../arch/tectonic-kernel.js';

// Normalized aMatRole values matching facade-modules.js (`floor(vMatRole * 7 + 0.5)`)
const R_CONC   = 0 / 7;
const R_PLAST  = 1 / 7;
const R_WOOD   = 2 / 7;
const R_BRUSH  = 3 / 7;
const R_STEEL  = 4 / 7;
const R_FABRIC = 5 / 7;
const R_TILE   = 6 / 7;

// Calibrated tropical Jakarta architectural palette (sRGB hex, converted to linear on write)
const PAL = Object.freeze({
  plasterCream:  0xe3dbd0,
  plasterWarm:   0xd8cec0,
  plasterWhite:  0xe7e4dd,
  plasterSand:   0xcfc3b0,
  plasterStone:  0xb9b4aa,
  plasterSage:   0xc5cdc0,
  plasterSlate:  0x9aa2aa,
  plasterCharc:  0x52565d,
  plasterBrick:  0xa45e45,
  plasterTerrac: 0xb66d50,
  concreteBase:  0x84827c,
  concreteDark:  0x60605d,
  concreteLight: 0xb8b5ae,
  paverDrive:    0x98948c,
  paverWarm:     0xa89f92,
  teakWood:      0x8b5e3c,
  cedarWood:     0x9e6f49,
  darkWood:      0x583c26,
  steelDark:     0x353940,
  steelBronze:   0x4c443b,
  steelSilver:   0x8c9298,
  steelBlue:     0x3f586e,
  steelTeal:     0x3d6664,
  acpWarm:       0xd0c9be,
  acpCool:       0xbcc4cc,
  acpNavy:       0x36495c,
  acpTeal:       0x386163,
  acpCrimson:    0x883b36,
  acpOlive:      0x5a684c,
  lawnGreen:     0x4d6c3a,
  lawnDark:      0x3d582e,
  hedgeDark:     0x324b27,
  hedgeMid:      0x436233,
  hedgeBright:   0x587840,
  soilDark:      0x4a3d31,
  glassDark:     0x121b26, // special dark linear override in addGlassPane so archW isG == 1.0
  mullionDark:   0x464a50,
  mullionWarm:   0x6b5d4e,
  mullionLight:  0x9a9c9e,
  awningTerrac:  0x984c38,
  awningForest:  0x365442,
  awningNavy:    0x33475e,
  awningCream:   0xcfc4b0,
  awningMustard: 0xb08a42,
});

function srgbToLin(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function hexToLin(hex) {
  return [
    srgbToLin(((hex >> 16) & 255) / 255),
    srgbToLin(((hex >> 8) & 255) / 255),
    srgbToLin((hex & 255) / 255),
  ];
}

class MeshBuf {
  constructor(withArchAttribs = true) {
    this.withArch = withArchAttribs;
    this.pos = [];
    this.nor = [];
    this.col = withArchAttribs ? [] : null;
    this.role = withArchAttribs ? [] : null;
    this.uv = withArchAttribs ? null : [];
  }

  tri(ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, linRgb, role) {
    const p = this.pos, n = this.nor;
    p.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    if (this.withArch) {
      const c = this.col, r = this.role;
      c.push(linRgb[0], linRgb[1], linRgb[2], linRgb[0], linRgb[1], linRgb[2], linRgb[0], linRgb[1], linRgb[2]);
      r.push(role, role, role);
    } else {
      const u = this.uv;
      u.push(ax * 0.5, az * 0.5, bx * 0.5, bz * 0.5, cx * 0.5, cz * 0.5);
    }
  }

  triAuto(a, b, c, linRgb, role, forceUp = 0) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
    const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-7) return;
    nx /= len; ny /= len; nz /= len;
    if ((forceUp > 0 && ny < 0) || (forceUp < 0 && ny > 0)) {
      this.tri(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2], -nx, -ny, -nz, linRgb, role);
    } else {
      this.tri(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], nx, ny, nz, linRgb, role);
    }
  }

  quad(a, b, c, d, nx, ny, nz, linRgb, role) {
    this.tri(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], nx, ny, nz, linRgb, role);
    this.tri(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2], nx, ny, nz, linRgb, role);
  }

  quadAuto(a, b, c, d, linRgb, role, forceUp = 0) {
    this.triAuto(a, b, c, linRgb, role, forceUp);
    this.triAuto(a, c, d, linRgb, role, forceUp);
  }

  box(x0, y0, z0, x1, y1, z1, linRgb, role, skipBottom = false) {
    if (x1 <= x0 + 1e-4 || y1 <= y0 + 1e-4 || z1 <= z0 + 1e-4) return;
    const first = this.pos.length / 3;
    // +Z (front)
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1, linRgb, role);
    // -Z (back)
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, linRgb, role);
    // +X (right)
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, linRgb, role);
    // -X (left)
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, linRgb, role);
    // +Y (top)
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, linRgb, role);
    // -Y (bottom)
    if (!skipBottom) {
      this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0, -1, 0, linRgb, role);
    }
    if (this.withArch) (this.lotBoxes ??= []).push(first,this.pos.length/3,x1-x0,y1-y0,z1-z0);
  }

  toGeometry() {
    const nVerts = this.pos.length / 3;
    if (nVerts === 0) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3));
    if (this.withArch) {
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.col), 3));
      // Nonpositive x disables module fade; negative values carry local pane UV.
      if (this.paneUV) while (this.paneUV.length<nVerts*2) this.paneUV.push(0);
      g.setAttribute('aModFade', new THREE.BufferAttribute(this.paneUV ? new Float32Array(this.paneUV) : new Float32Array(nVerts * 2), 2));
      g.setAttribute('aMatRole', new THREE.BufferAttribute(new Float32Array(this.role), 1));
    } else {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    }
    if (this.lotBoxes) g.userData.lotBoxes = new Float32Array(this.lotBoxes);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

/**
 * Architectural Lot Builder composing a complete 1-set property (building + roof + glass + yard + fence).
 */
class LotBuilder {
  constructor(w, d) {
    this.linear=hexToLin;
    this.w = w;
    this.d = d;
    this.wall = new MeshBuf(true);
    this.tile = new MeshBuf(false);
    this.slate = new MeshBuf(false);
    this.glass = new MeshBuf(true);
    this.bays = [];  // REAL JakSim vehicle parking bays (consumed by parkVehicle -> PARK_MESH, ZERO baked fake cars/motos!)
    this.signs = []; // Framed architectural sign faces (recessed facade lightbox + double-sided roadside pylons!)
  }

  /**
   * Register a real simulation parking bay in local lot coordinates.
   * `yawOff`: 0 = parallel along +X street, -PI/2 = nose out toward +Z street, +PI/2 = nose in toward building.
   */
  addParkingBay(x, z, y = 0.14, yawOff = -Math.PI * 0.5, kind = 'car') {
    this.bays.push({ x: +x.toFixed(2), z: +z.toFixed(2), y: +y.toFixed(2), yawOff: +yawOff.toFixed(4), kind });
  }

  /**
   * Register an official brand sign face recessed strictly inside a sculpted 3D lightbox frame or pylon cabinet.
   */
  addSignFace(x, y, z, w, h, yawOff = 0) {
    const { sw, sh } = fitBrandSign(w, h);
    this.signs.push({ x, y, z, w: sw, h: sh, yawOff });
  }

  paving(x0, z0, x1, z1, y, hex, role = R_CONC) {
    this.wall.quad([x0,y,z1], [x1,y,z1], [x1,y,z0], [x0,y,z0], 0,1,0, hexToLin(hex), role);
  }

  motoRow(x0, x1, z, count, y, hex = PAL.plasterWhite) {
    const pitch = (x1 - x0) / count;
    for (let i = 0; i <= count; i++) {
      const x = x0 + i * pitch;
      this.paving(x - 0.03, z - 1.05, x + 0.03, z + 1.05, y + 0.008, hex);
      if (i < count) this.addParkingBay(x + pitch / 2, z, y, Math.PI / 2, 'moto');
    }
  }

  box(x0, y0, z0, x1, y1, z1, hex, role = R_PLAST, skipBottom = true) {
    this.wall.box(x0, y0, z0, x1, y1, z1, hexToLin(hex), role, skipBottom);
  }

  boxC(cx, y0, cz, sx, sy, sz, hex, role = R_PLAST, skipBottom = true) {
    this.box(cx - sx * 0.5, y0, cz - sz * 0.5, cx + sx * 0.5, y0 + sy, cz + sz * 0.5, hex, role, skipBottom);
  }

  /**
   * Architectural 3D window unit on any cardinal facade ('+Z', '-Z', '+X', '-X').
   * Builds projecting top lintel, projecting bottom drip sill, side jambs, dark recessed glass pane,
   * and optional vertical/horizontal mullions in the glass buffer (`archW` shader!).
   */
  window(face, uCenter, y0, wallCoord, width, height, opts = {}) {
    const {
      frameHex = PAL.mullionDark,
      sillHex = PAL.concreteLight,
      panes = 2,
      transom = false,
      depth = 0.16,
      sill = true,
      hood = false,
    } = opts;
    const fLin = hexToLin(frameHex);
    const sLin = hexToLin(sillHex);
    // archW glass trigger: diffuseColor.r * 0.65 + luma * 0.35 < 0.026 -> pure linear dark glass!
    const gLin = [0.008, 0.013, 0.020];
    const hw = width * 0.5;
    const jt = 0.075;
    const y1 = y0 + height;
    const mt = 0.045;

    const placeWall = (u0, yy0, d0, u1, yy1, d1, lin, role) => {
      if (face === '+Z') this.wall.box(u0, yy0, wallCoord + d0, u1, yy1, wallCoord + d1, lin, role, true);
      else if (face === '-Z') this.wall.box(u0, yy0, wallCoord - d1, u1, yy1, wallCoord - d0, lin, role, true);
      else if (face === '+X') this.wall.box(wallCoord + d0, yy0, u0, wallCoord + d1, yy1, u1, lin, role, true);
      else this.wall.box(wallCoord - d1, yy0, u0, wallCoord - d0, yy1, u1, lin, role, true);
    };
    // Single outward-facing quad (2 tris instead of 12-tri solid box!) for flat glass & crisp thin mullions
    const placeGlassQuad = (u0, yy0, u1, yy1, dOff, lin) => {
      const start = this.glass.role.length;
      if (face === '+Z') this.glass.quad([u0, yy0, wallCoord + dOff], [u1, yy0, wallCoord + dOff], [u1, yy1, wallCoord + dOff], [u0, yy1, wallCoord + dOff], 0, 0, 1, lin, 1.0);
      else if (face === '-Z') this.glass.quad([u1, yy0, wallCoord - dOff], [u0, yy0, wallCoord - dOff], [u0, yy1, wallCoord - dOff], [u1, yy1, wallCoord - dOff], 0, 0, -1, lin, 1.0);
      else if (face === '+X') this.glass.quad([wallCoord + dOff, yy0, u1], [wallCoord + dOff, yy0, u0], [wallCoord + dOff, yy1, u0], [wallCoord + dOff, yy1, u1], 1, 0, 0, lin, 1.0);
      else this.glass.quad([wallCoord - dOff, yy0, u0], [wallCoord - dOff, yy0, u1], [wallCoord - dOff, yy1, u1], [wallCoord - dOff, yy1, u0], -1, 0, 0, lin, 1.0);
      // Negative roles distinguish frames from panes even with near-black paint.
      this.glass.role.fill(lin===gLin ? -2-start/6 : -1,start);
      const uv = this.glass.paneUV ??= [];
      while (uv.length < start*2) uv.push(0);
      uv.push(-1,0,-2,0,-2,1,-1,0,-2,1,-1,1);
    };

    // Single outward-facing dark glass pane (2 tris!) framed deeply by crisp 3D jambs/sill/hood!
    placeGlassQuad(uCenter - hw + jt * 0.6, y0 + jt * 0.6, uCenter + hw - jt * 0.6, y1 - jt * 0.6, 0.036, gLin);
    // Outer frame rails as crisp outward quads (8 tris total instead of 40-tri solid boxes; 3D sill + hood provide full projection depth!)
    const fOff = Math.max(0.055, depth * 0.58);
    placeGlassQuad(uCenter - hw, y0, uCenter + hw, y0 + jt, fOff, fLin);
    placeGlassQuad(uCenter - hw, y1 - jt, uCenter + hw, y1, fOff, fLin);
    placeGlassQuad(uCenter - hw, y0 + jt, uCenter - hw + jt, y1 - jt, fOff, fLin);
    placeGlassQuad(uCenter + hw - jt, y0 + jt, uCenter + hw, y1 - jt, fOff, fLin);
    // Intermediate vertical mullions (2 tris each)
    const effPanes = Math.min(panes, 4);
    for (let i = 1; i < effPanes; i++) {
      const mu = uCenter - hw + (width * i) / effPanes;
      placeGlassQuad(mu - mt * 0.5, y0 + jt, mu + mt * 0.5, y1 - jt, fOff, fLin);
    }
    if (transom || (height>1.6 && width>=1.4 && panes>1)) {
      const ty = y0 + height * 0.72;
      placeGlassQuad(uCenter - hw + jt, ty - mt * 0.5, uCenter + hw - jt, ty + mt * 0.5, fOff+0.012, fLin);
    }
    // Projecting architectural sill & optional sun-hood in concrete/plaster wall buffer
    if (sill) {
      placeWall(uCenter - hw - 0.08, y0 - 0.075, 0.0, uCenter + hw + 0.08, y0 + 0.01, depth + 0.07, sLin, R_CONC);
    }
    if (hood) {
      placeWall(uCenter - hw - 0.12, y1 - 0.01, 0.0, uCenter + hw + 0.12, y1 + 0.095, depth + 0.24, sLin, R_CONC);
    }
  }

  /**
   * 3D door with recessed timber leaf, frame, transom & threshold step.
   */
  door(face, uCenter, y0, wallCoord, width = 0.98, height = 2.15, woodHex = PAL.teakWood) {
    if (face === '+Z' && this.frontYardD) {
      // Turn across the garden after the wicket, leaving the hedge and gate posts intact.
      const edge = this.d / 2;
      const turn = Math.min(edge - 1.3, Math.max(wallCoord + 0.88, edge - this.frontYardD + 0.98));
      const run = (x0, z0, x1, z1, alongX) => {
        const n = Math.max(1, Math.ceil((alongX ? x1-x0 : z1-z0) / 0.7));
        const step = (alongX ? x1-x0 : z1-z0) / n;
        if (step < 0.04) return;
        for (let i = 0; i < n; i++) {
          const start = i * step, end = start + step - 0.025;
          if (alongX) this.paving(x0+start, z0, x0+end, z1, 0.125, PAL.paverWarm, R_TILE);
          else this.paving(x0, z0+start, x1, z0+end, 0.125, PAL.paverWarm, R_TILE);
        }
      };
      run(this.entryX-0.44, turn+0.4, this.entryX+0.44, edge, false);
      run(Math.min(uCenter,this.entryX)-0.44, turn-0.4, Math.max(uCenter,this.entryX)+0.44, turn+0.4, true);
      run(uCenter-0.44, wallCoord+0.32, uCenter+0.44, turn-0.4, false);
    }
    const hw = width * 0.5;
    const fLin = hexToLin(PAL.darkWood);
    const wLin = hexToLin(woodHex);
    const sLin = hexToLin(PAL.concreteLight);
    const gLin = [0.008, 0.013, 0.020];
    const placeWall = (u0, yy0, d0, u1, yy1, d1, lin, role) => {
      if (face === '+Z') this.wall.box(u0, yy0, wallCoord + d0, u1, yy1, wallCoord + d1, lin, role);
      else if (face === '-Z') this.wall.box(u0, yy0, wallCoord - d1, u1, yy1, wallCoord - d0, lin, role);
      else if (face === '+X') this.wall.box(wallCoord + d0, yy0, u0, wallCoord + d1, yy1, u1, lin, role);
      else this.wall.box(wallCoord - d1, yy0, u0, wallCoord - d0, yy1, u1, lin, role);
    };
    const placeGlass = (u0, yy0, d0, u1, yy1, d1, lin) => {
      if (face === '+Z') this.glass.box(u0, yy0, wallCoord + d0, u1, yy1, wallCoord + d1, lin, 1.0);
      else if (face === '-Z') this.glass.box(u0, yy0, wallCoord - d1, u1, yy1, wallCoord - d0, lin, 1.0);
      else if (face === '+X') this.glass.box(wallCoord + d0, yy0, u0, wallCoord + d1, yy1, u1, lin, 1.0);
      else this.glass.box(wallCoord - d1, yy0, u0, wallCoord - d0, yy1, u1, lin, 1.0);
    };
    placeWall(uCenter - hw - 0.12, y0 - 0.14, 0.0, uCenter + hw + 0.12, y0, 0.42, sLin, R_CONC); // threshold step
    placeWall(uCenter - hw, y0, 0.0, uCenter + hw, y0 + height, 0.11, fLin, R_WOOD); // outer casing
    placeWall(uCenter - hw + 0.08, y0 + 0.04, 0.03, uCenter + hw - 0.08, y0 + height - 0.34, 0.14, wLin, R_WOOD); // timber door leaf
    placeGlass(uCenter - hw + 0.10, y0 + height - 0.30, 0.03, uCenter + hw - 0.10, y0 + height - 0.08, 0.10, gLin); // transom glass
  }

  /**
   * Cantilevered balcony with structural floor slab, solid kick-wall or open steel railings.
   */
  balcony(face, u0, u1, yFloor, wallCoord, depth = 1.05, opts = {}) {
    const {
      slabHex = PAL.concreteLight,
      railHex = PAL.steelDark,
      solidKickH = 0.32,
      railH = 0.98,
      glassRail = false,
      woodSoffit = false,
    } = opts;
    const placeW = (a0, yy0, d0, a1, yy1, d1, hex, role) => {
      const lin = hexToLin(hex);
      if (face === '+Z') this.wall.box(a0, yy0, wallCoord + d0, a1, yy1, wallCoord + d1, lin, role);
      else if (face === '-Z') this.wall.box(a0, yy0, wallCoord - d1, a1, yy1, wallCoord - d0, lin, role);
      else if (face === '+X') this.wall.box(wallCoord + d0, yy0, a0, wallCoord + d1, yy1, a1, lin, role);
      else this.wall.box(wallCoord - d1, yy0, a0, wallCoord - d0, yy1, a1, lin, role);
    };
    placeW(u0, yFloor - 0.18, -0.05, u1, yFloor, depth, slabHex, R_CONC);
    if (woodSoffit) {
      placeW(u0 + 0.06, yFloor - 0.21, 0.02, u1 - 0.06, yFloor - 0.18, depth - 0.06, PAL.teakWood, R_WOOD);
    }
    if (solidKickH > 0.05) {
      placeW(u0, yFloor, depth - 0.10, u1, yFloor + solidKickH, depth, slabHex, R_PLAST);
      placeW(u0, yFloor, 0.0, u0 + 0.10, yFloor + solidKickH, depth, slabHex, R_PLAST);
      placeW(u1 - 0.10, yFloor, 0.0, u1, yFloor + solidKickH, depth, slabHex, R_PLAST);
    }
    // Top handrail + posts
    placeW(u0, yFloor + railH - 0.06, depth - 0.07, u1, yFloor + railH, depth, railHex, R_STEEL);
    placeW(u0, yFloor + railH - 0.06, 0.0, u0 + 0.07, yFloor + railH, depth, railHex, R_STEEL);
    placeW(u1 - 0.07, yFloor + railH - 0.06, 0.0, u1, yFloor + railH, depth, railHex, R_STEEL);
    const span = u1 - u0;
    const nPosts = Math.max(2, Math.min(4, Math.round(span / 1.55)));
    for (let i = 0; i <= nPosts; i++) {
      const pu = u0 + (span * i) / nPosts;
      placeW(pu - 0.025, yFloor + solidKickH, depth - 0.065, pu + 0.025, yFloor + railH, depth - 0.015, railHex, R_STEEL);
    }
    if (glassRail) {
      const gLin = [0.008, 0.013, 0.020];
      if (face === '+Z') this.glass.quad([u0 + 0.08, yFloor + solidKickH + 0.04, wallCoord + depth - 0.03], [u1 - 0.08, yFloor + solidKickH + 0.04, wallCoord + depth - 0.03], [u1 - 0.08, yFloor + railH - 0.08, wallCoord + depth - 0.03], [u0 + 0.08, yFloor + railH - 0.08, wallCoord + depth - 0.03], 0, 0, 1, gLin, 1.0);
      else if (face === '+X') this.glass.quad([wallCoord + depth - 0.03, yFloor + solidKickH + 0.04, u1 - 0.08], [wallCoord + depth - 0.03, yFloor + solidKickH + 0.04, u0 + 0.08], [wallCoord + depth - 0.03, yFloor + railH - 0.08, u0 + 0.08], [wallCoord + depth - 0.03, yFloor + railH - 0.08, u1 - 0.08], 1, 0, 0, gLin, 1.0);
    } else {
      placeW(u0 + 0.04, yFloor + (solidKickH + railH) * 0.5, depth - 0.06, u1 - 0.04, yFloor + (solidKickH + railH) * 0.5 + 0.035, depth - 0.02, railHex, R_STEEL);
    }
  }

  /**
   * Tropical timber slat privacy screen (kisi-kisi kayu).
   */
  woodSlats(face, u0, u1, y0, y1, wallCoord, proj = 0.14, hex = PAL.teakWood, count = 6) {
    const lin = hexToLin(hex);
    const span = u1 - u0;
    const slatW = Math.min(0.08, (span / count) * 0.45);
    for (let i = 0; i < count; i++) {
      const u = u0 + ((i + 0.5) / count) * span;
      if (face === '+Z') this.wall.box(u - slatW * 0.5, y0, wallCoord, u + slatW * 0.5, y1, wallCoord + proj, lin, R_WOOD);
      else if (face === '+X') this.wall.box(wallCoord, y0, u - slatW * 0.5, wallCoord + proj, y1, u + slatW * 0.5, lin, R_WOOD);
    }
  }

  /**
   * Pitched 4-slope Hip Roof (`limasan`) with real overhang, closed soffit, fascia (`lisplang`), and ridge cap.
   */
  ridgeCap(buf,x0,z0,x1,z1,y,height) {
    const alongZ = x0===x1;
    const section = (x,z) => [-0.135,-0.055,0.055,0.135].map((u,i)=>
      [x+(alongZ?u:0), y+(i===0||i===3?-0.025:height), z+(alongZ?0:u)]);
    const a=section(x0,z0), b=section(x1,z1);
    for (let i=0;i<3;i++) buf.quadAuto(a[i],b[i],b[i+1],a[i+1],null,0,1);
    const start=alongZ?a:b, end=alongZ?b:a;
    buf.quadAuto(start[0],start[1],start[2],start[3],null,0);
    buf.quadAuto(end[3],end[2],end[1],end[0],null,0);
  }

  hipRoof(x0, z0, x1, z1, yEave, rise, opts = {}) {
    const { overhang = 0.52, slate = false, fasciaHex = PAL.plasterWhite, soffitHex = PAL.cedarWood } = opts;
    const buf = slate ? this.slate : this.tile;
    // Clamp eaves strictly inside the lot width/depth (-0.06 m safety margin) so neighboring lots NEVER clip roofs!
    const maxX = this.w * 0.5 - 0.06, maxZ = this.d * 0.5 - 0.06;
    const ax = Math.max(-maxX, x0 - overhang), bx = Math.min(maxX, x1 + overhang);
    const az = Math.max(-maxZ, z0 - overhang), bz = Math.min(maxZ, z1 + overhang);
    const sx = bx - ax, sz = bz - az;
    const yPeak = yEave + rise;
    const eaveDrop = Math.min(0.24, rise * 0.14);
    const ye = yEave - eaveDrop;

    let rx0, rx1, rz0, rz1;
    if (sx >= sz) {
      const inset = Math.min(sz * 0.48, sx * 0.36);
      rx0 = ax + inset; rx1 = bx - inset;
      rz0 = (az + bz) * 0.5; rz1 = rz0;
    } else {
      const inset = Math.min(sx * 0.48, sz * 0.36);
      rx0 = (ax + bx) * 0.5; rx1 = rx0;
      rz0 = az + inset; rz1 = bz - inset;
    }

    const c00 = [ax, ye, az], c10 = [bx, ye, az], c11 = [bx, ye, bz], c01 = [ax, ye, bz];
    const r0 = [rx0, yPeak, rz0], r1 = [rx1, yPeak, rz1];

    if (sx >= sz) {
      buf.quadAuto(c00, c10, r1, r0, null, 0, 1); // -Z slope
      buf.quadAuto(c11, c01, r0, r1, null, 0, 1); // +Z slope
      buf.triAuto(c01, c00, r0, null, 0, 1);      // -X hip
      buf.triAuto(c10, c11, r1, null, 0, 1);      // +X hip
    } else {
      buf.quadAuto(c01, c00, r0, r1, null, 0, 1); // -X slope
      buf.quadAuto(c10, c11, r1, r0, null, 0, 1); // +X slope
      buf.triAuto(c00, c10, r0, null, 0, 1);      // -Z hip
      buf.triAuto(c11, c01, r1, null, 0, 1);      // +Z hip
    }

    // Closed underside soffit + crisp overhanging fascia rim (lisplang)
    this.box(ax + 0.04, ye - 0.12, az + 0.04, bx - 0.04, ye + 0.02, bz - 0.04, soffitHex, R_WOOD);
    this.box(ax, ye - 0.18, az, bx, ye + 0.04, az + 0.08, fasciaHex, R_PLAST);
    this.box(ax, ye - 0.18, bz - 0.08, bx, ye + 0.04, bz, fasciaHex, R_PLAST);
    this.box(ax, ye - 0.18, az+.08, ax + 0.08, ye + 0.04, bz-.08, fasciaHex, R_PLAST);
    this.box(bx - 0.08, ye - 0.18, az+.08, bx, ye + 0.04, bz-.08, fasciaHex, R_PLAST);
    // Ridge beam cap + 4 diagonal hip `jurai` ribs for crisp photorealistic roof silhouette
    this.ridgeCap(buf,rx0,rz0,rx1,rz1,yPeak,0.12);
    const emitJurai = (p0, p1) => {
      const dx = p1[0] - p0[0], dz = p1[2] - p0[2];
      const len = Math.hypot(dx, dz);
      if (len < 0.3) return;
      const px = (-dz / len) * 0.075, pz = (dx / len) * 0.075;
      const dy = 0.085;
      const a0 = [p0[0] - px, p0[1] + dy, p0[2] - pz], a1 = [p0[0] + px, p0[1] + dy, p0[2] + pz];
      const b0 = [p1[0] - px, p1[1] + dy, p1[2] - pz], b1 = [p1[0] + px, p1[1] + dy, p1[2] + pz];
      const c0 = [p0[0] - px, p0[1] - 0.02, p0[2] - pz], c1 = [p0[0] + px, p0[1] - 0.02, p0[2] + pz];
      const d0 = [p1[0] - px, p1[1] - 0.02, p1[2] - pz], d1 = [p1[0] + px, p1[1] - 0.02, p1[2] + pz];
      buf.quadAuto(a0, a1, b1, b0, null, 0, 1);
      buf.quadAuto(c0, a0, b0, d0, null, 0);
      buf.quadAuto(a1, c1, d1, b1, null, 0);
    };
    if (sx >= sz) {
      emitJurai(c00, r0); emitJurai(c01, r0); emitJurai(c10, r1); emitJurai(c11, r1);
    } else {
      emitJurai(c00, r0); emitJurai(c10, r0); emitJurai(c01, r1); emitJurai(c11, r1);
    }
  }

  /**
   * Wall-mounted Jakarta split-AC outdoor condenser unit (micro-scale facade realism, 0 extra draw calls).
   */
  acUnit(face, uCenter, y0, wallCoord) {
    const w = 0.62, h = 0.44, d = 0.24;
    if (face === '+Z') {
      this.box(uCenter - w * 0.5, y0, wallCoord, uCenter + w * 0.5, y0 + h, wallCoord + d, PAL.plasterWhite, R_STEEL);
      this.box(uCenter - w * 0.36, y0 + 0.06, wallCoord + d, uCenter + w * 0.14, y0 + h - 0.06, wallCoord + d + 0.025, PAL.steelDark, R_STEEL);
    } else if (face === '+X') {
      this.box(wallCoord, y0, uCenter - w * 0.5, wallCoord + d, y0 + h, uCenter + w * 0.5, PAL.plasterWhite, R_STEEL);
      this.box(wallCoord + d, y0 + 0.06, uCenter - w * 0.36, wallCoord + d + 0.025, y0 + h - 0.06, uCenter + w * 0.14, PAL.steelDark, R_STEEL);
    } else if (face === '-Z') {
      this.box(uCenter - w * 0.5, y0, wallCoord - d, uCenter + w * 0.5, y0 + h, wallCoord, PAL.plasterWhite, R_STEEL);
    }
  }

  /**
   * Pitched 2-slope Gable Roof (`pelana`) with triangular gable infill walls, overhangs & fascia.
   * ridgeAxis: 'Z' (ridge runs front-to-back, triangular gable faces +Z street!) or 'X' (ridge runs along street).
   */
  gableRoof(x0, z0, x1, z1, yEave, rise, opts = {}) {
    const { ridgeAxis = 'Z', overhang = 0.48, slate = false, wallHex = PAL.plasterCream, fasciaHex = PAL.steelDark } = opts;
    const buf = slate ? this.slate : this.tile;
    const wLin = hexToLin(wallHex);
    const maxX = this.w * 0.5 - 0.06, maxZ = this.d * 0.5 - 0.06;
    const ax = Math.max(-maxX, x0 - overhang), bx = Math.min(maxX, x1 + overhang);
    const az = Math.max(-maxZ, z0 - overhang), bz = Math.min(maxZ, z1 + overhang);
    const yPeak = yEave + rise;
    const ye = yEave - Math.min(0.22, rise * 0.12);

    if (ridgeAxis === 'Z') {
      const mx = (x0 + x1) * 0.5;
      buf.quadAuto([ax, ye, bz], [ax, ye, az], [mx, yPeak, az], [mx, yPeak, bz], null, 0, 1);
      buf.quadAuto([bx, ye, az], [bx, ye, bz], [mx, yPeak, bz], [mx, yPeak, az], null, 0, 1);
      // Solid triangular gable walls at +Z and -Z
      this.wall.tri(x0, yEave, z1, x1, yEave, z1, mx, yPeak, z1, 0, 0, 1, wLin, R_PLAST);
      this.wall.tri(x1, yEave, z0, x0, yEave, z0, mx, yPeak, z0, 0, 0, -1, wLin, R_PLAST);
      // Closed underside soffit
      this.box(ax + 0.04, ye - 0.10, az + 0.04, bx - 0.04, ye + 0.02, bz - 0.04, PAL.cedarWood, R_WOOD);
      this.ridgeCap(buf,mx,az,mx,bz,yPeak,0.10);
    } else {
      const mz = (z0 + z1) * 0.5;
      buf.quadAuto([ax, ye, az], [bx, ye, az], [bx, yPeak, mz], [ax, yPeak, mz], null, 0, 1);
      buf.quadAuto([bx, ye, bz], [ax, ye, bz], [ax, yPeak, mz], [bx, yPeak, mz], null, 0, 1);
      this.wall.tri(x1, yEave, z1, x1, yEave, z0, x1, yPeak, mz, 1, 0, 0, wLin, R_PLAST);
      this.wall.tri(x0, yEave, z0, x0, yEave, z1, x0, yPeak, mz, -1, 0, 0, wLin, R_PLAST);
      this.box(ax + 0.04, ye - 0.10, az + 0.04, bx - 0.04, ye + 0.02, bz - 0.04, PAL.cedarWood, R_WOOD);
      this.ridgeCap(buf,ax,mz,bx,mz,yPeak,0.10);
    }
  }

  /**
   * Single-slope canopy / skillion roof (porch roofs, carports, modern mono-pitch roofs).
   */
  monoRoof(x0, z0, x1, z1, yBack, yFront, slate = true, trimHex = PAL.steelDark) {
    const buf = slate ? this.slate : this.tile;
    buf.quadAuto([x0, yBack, z0], [x1, yBack, z0], [x1, yFront, z1], [x0, yFront, z1], null, 0, 1);
    const yMin = Math.min(yBack, yFront);
    this.box(x0, yMin - 0.10, z0, x1, yMin - 0.02, z1, trimHex, R_STEEL);
  }

  /**
   * Flat roof with stepped beveled cornice (topi-topi), dark drip-shadow groove, perimeter parapet,
   * dark roof membrane (`roofLM`), and subtle rooftop AC/tank.
   */
  flatRoof(x0, z0, x1, z1, yRoof, opts = {}) {
    const { parapetH = 0.55, parapetHex = PAL.plasterWhite, copingHex = PAL.concreteDark, addMech = true } = opts;
    const t = 0.22;
    // Projecting architectural cornice bevel + recessed dark shadow drip groove beneath parapet
    const edge = (d,y) => [[x0-d,y,z0-d],[x1+d,y,z0-d],[x1+d,y,z1+d],[x0-d,y,z1+d]];
    const lower=edge(0.075,yRoof-0.14),upper=edge(0.14,yRoof+0.02);
    const trim=hexToLin(copingHex);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      this.wall.quadAuto(lower[i],upper[i],upper[j],lower[j],trim,R_CONC);
    }
    this.wall.quadAuto(upper[0],upper[1],upper[2],upper[3],trim,R_CONC,1);
    this.box(x0 - 0.08, yRoof - 0.22, z0 - 0.08, x1 + 0.08, yRoof - 0.14, z1 + 0.08, PAL.concreteDark, R_CONC);
    this.box(x0, yRoof, z0, x1, yRoof + parapetH, z0 + t, parapetHex, R_PLAST);
    this.box(x0, yRoof, z1 - t, x1, yRoof + parapetH, z1, parapetHex, R_PLAST);
    this.box(x0, yRoof, z0+t, x0 + t, yRoof + parapetH, z1-t, parapetHex, R_PLAST);
    this.box(x1 - t, yRoof, z0+t, x1, yRoof + parapetH, z1-t, parapetHex, R_PLAST);
    // Coping cap bevel
    this.box(x0 - 0.06, yRoof + parapetH, z0 - 0.06, x1 + 0.06, yRoof + parapetH + 0.09, z0 + t + 0.05, copingHex, R_CONC);
    this.box(x0 - 0.06, yRoof + parapetH, z1 - t - 0.05, x1 + 0.06, yRoof + parapetH + 0.09, z1 + 0.06, copingHex, R_CONC);
    this.box(x0 - 0.06, yRoof + parapetH, z0+t+.05, x0 + t + 0.05, yRoof + parapetH + 0.09, z1-t-.05, copingHex, R_CONC);
    this.box(x1 - t - 0.05, yRoof + parapetH, z0+t+.05, x1 + 0.06, yRoof + parapetH + 0.09, z1-t-.05, copingHex, R_CONC);
    // Roof membrane deck in slate/roofLM
    this.slate.quad([x0 + t, yRoof + 0.04, z1 - t], [x1 - t, yRoof + 0.04, z1 - t], [x1 - t, yRoof + 0.04, z0 + t], [x0 + t, yRoof + 0.04, z0 + t], 0, 1, 0, null, 0);
    if (addMech && (x1 - x0) > 3.2 && (z1 - z0) > 3.2) {
      const mx = x0 + (x1 - x0) * 0.30, mz = z0 + (z1 - z0) * 0.28;
      this.boxC(mx, yRoof + 0.04, mz, 1.35, 0.72, 0.95, PAL.concreteLight, R_CONC);
      this.boxC(mx + 1.45, yRoof + 0.04, mz, 0.78, 0.92, 0.78, PAL.steelSilver, R_BRUSH);
    }
  }

  /**
   * Authentic Minangkabau Gonjong curved upturned multi-peak roof (for RM Padang / Resto Nusantara).
   */
  gonjongRoof(x0, z0, x1, z1, yEave, rise = 2.45, fasciaHex = 0x8b1e1b) {
    const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
    const ax = x0 - 0.48, bx = x1 + 0.48, az = z0 - 0.45, bz = z1 + 0.48;
    const yDip = yEave + rise * 0.58;
    const yTip = yEave + rise * 1.18;
    const tipLx = ax - 0.45, tipRx = bx + 0.45;
    const buf = this.slate;
    // Left half sweeping up to left horn + right half sweeping up to right horn (authentic saddle curve!)
    buf.quadAuto([ax, yEave, bz], [mx, yEave, bz], [mx, yDip, mz], [tipLx, yTip, mz], null, 0, 1);
    buf.quadAuto([mx, yEave, bz], [bx, yEave, bz], [tipRx, yTip, mz], [mx, yDip, mz], null, 0, 1);
    buf.quadAuto([mx, yEave, az], [ax, yEave, az], [tipLx, yTip, mz], [mx, yDip, mz], null, 0, 1);
    buf.quadAuto([bx, yEave, az], [mx, yEave, az], [mx, yDip, mz], [tipRx, yTip, mz], null, 0, 1);
    // Sculpted gable side infills + crimson/gold carved fascia trim + stainless gonjong tips
    const fLin = hexToLin(fasciaHex);
    this.wall.tri(ax, yEave, bz, ax, yEave, az, tipLx, yTip, mz, -1, 0, 0, fLin, R_WOOD);
    this.wall.tri(bx, yEave, az, bx, yEave, bz, tipRx, yTip, mz, 1, 0, 0, fLin, R_WOOD);
    this.box(ax, yEave - 0.20, bz - 0.08, bx, yEave + 0.06, bz + 0.02, fasciaHex, R_WOOD);
    this.box(ax, yEave - 0.20, az - 0.02, bx, yEave + 0.06, az + 0.08, fasciaHex, R_WOOD);
    this.boxC(tipLx, yTip, mz, 0.14, 0.55, 0.14, PAL.steelSilver, R_BRUSH);
    this.boxC(tipRx, yTip, mz, 0.14, 0.55, 0.14, PAL.steelSilver, R_BRUSH);
  }

  /**
   * Authentic 2-tier stepped Javanese Tajug pyramid roof + copper mustaka finial (for Musholla Kampung).
   */
  tajugRoof(x0, z0, x1, z1, yEave, rise1 = 1.65, rise2 = 1.45) {
    const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
    const hw = (x1 - x0) * 0.5, hd = (z1 - z0) * 0.5;
    // Lower skirt tier
    this.hipRoof(x0, z0, x1, z1, yEave, rise1, { overhang: 0.55, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });
    // Clerestory ventilation neck between lower & upper tajug tiers
    const yNeck = yEave + rise1 - 0.15;
    const nhw = hw * 0.50, nhd = hd * 0.50;
    this.box(mx - nhw, yNeck, mz - nhd, mx + nhw, yNeck + 0.72, mz + nhd, PAL.plasterWhite, R_PLAST);
    this.box(mx - nhw - 0.04, yNeck + 0.18, mz + nhd - 0.02, mx + nhw + 0.04, yNeck + 0.54, mz + nhd + 0.04, PAL.teakWood, R_WOOD);
    // Upper pyramid crown + golden-copper mustaka finial
    const yTop = yNeck + 0.72;
    this.hipRoof(mx - nhw, mz - nhd, mx + nhw, mz + nhd, yTop, rise2, { overhang: 0.36, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });
    this.boxC(mx, yTop + rise2, mz, 0.32, 0.45, 0.32, 0xb88636, R_BRUSH);
    this.boxC(mx, yTop + rise2 + 0.45, mz, 0.12, 0.65, 0.12, 0xd4a446, R_BRUSH);
  }

  /**
   * Sculpted tropical residential shade tree strictly inside a parcel's own garden/backyard (~30 tris).
   */
  yardTree(cx, y0, cz, s = 1.0) {
    const trH = 1.65 * s, r1 = 1.15 * s, r2 = 0.85 * s;
    this.boxC(cx, y0, cz, 0.22 * s, trH, 0.22 * s, PAL.darkWood, R_WOOD);
    this.boxC(cx, y0 + trH - 0.15 * s, cz, r1 * 2.0, 1.05 * s, r1 * 2.0, PAL.hedgeDark, R_FABRIC);
    this.boxC(cx + 0.18 * s, y0 + trH + 0.55 * s, cz - 0.12 * s, r2 * 1.9, 0.92 * s, r2 * 1.9, PAL.hedgeMid, R_FABRIC);
    this.boxC(cx - 0.14 * s, y0 + trH + 1.15 * s, cz + 0.10 * s, r2 * 1.25, 0.65 * s, r2 * 1.25, PAL.hedgeBright, R_FABRIC);
  }

  /**
   * Lived-in Indonesian backyard / teras belakang (emerald lawn + timber deck + optional gazebo & shade tree).
   */
  backyardEnv(z0, z1, opts = {}) {
    const hw = this.w * 0.5;
    const { gazebo = false, treeSide = 1 } = opts;
    if (z1 - z0 < 1.6) return;
    // Emerald backyard grass + stepping path
    this.box(-hw + 0.20, 0.06, z0 + 0.18, hw - 0.20, 0.11, z1 - 0.05, PAL.lawnGreen, R_FABRIC);
    // Warm timber back veranda terrace deck along house rear wall
    const deckD = Math.min(1.45, (z1 - z0) * 0.44);
    this.box(-hw + 0.45, 0.11, z1 - deckD, hw * 0.45, 0.26, z1, PAL.teakWood, R_WOOD);
    if (gazebo && (z1 - z0) >= 2.6 && this.w >= 11.0) {
      const gx = -treeSide * (hw - 2.35), gz = (z0 + z1) * 0.5 - 0.15;
      this.boxC(gx, 0.11, gz, 2.55, 0.28, 2.25, PAL.cedarWood, R_WOOD);
      for (const sx of [-1.05, 1.05]) for (const sz of [-0.90, 0.90]) {
        this.boxC(gx + sx, 0.39, gz + sz, 0.14, 2.15, 0.14, PAL.darkWood, R_WOOD);
      }
      this.hipRoof(gx - 1.25, gz - 1.10, gx + 1.25, gz + 1.10, 2.54, 0.72, { overhang: 0.28, slate: false, fasciaHex: PAL.darkWood });
    }
    this.yardTree(treeSide * (hw - 1.65), 0.11, z0 + 1.25, 0.92);
  }

  /**
   * Standard cohesive residential parcel base: grounded plinth (-0.18..+0.08), paved carport driveway
   * with parked car/moto, emerald front yard lawn + shade tree, boundary walls, and front gate/fence!
   */
  residentialBase(opts = {}) {
    const hw = this.w * 0.5, hd = this.d * 0.5;
    const {
      driveSide = -1, // -1 = carport on -X, +1 = carport on +X
      driveW = Math.min(3.3, this.w * 0.42),
      frontYardD = Math.min(3.2, this.d * 0.31),
      fenceHex = PAL.plasterWarm,
      gateHex = PAL.steelDark,
      isCorner = false,
      hedgeOnly = false,
      parkCar = true,
      parkMoto = true,
      carHex = PAL.steelSilver,
      motoHex = PAL.acpCrimson,
    } = opts;
    // Solid embedded earth/plinth apron beneath entire lot (-0.18..+0.06) + perimeter contact-shadow bevel
    this.box(-hw, -0.18, -hd, hw, 0.06, hd, PAL.concreteDark, R_CONC, true);
    this.box(-hw + 0.06, 0.06, -hd + 0.06, hw - 0.06, 0.10, hd - 0.06, PAL.concreteBase, R_CONC, true);

    const zYard0 = hd - frontYardD;
    const dx0 = driveSide < 0 ? -hw + 0.16 : hw - 0.16 - driveW;
    const dx1 = dx0 + driveW;
    const gx0 = driveSide < 0 ? dx1 + 0.12 : -hw + 0.16;
    const gx1 = driveSide < 0 ? hw - 0.16 : dx0 - 0.12;

    // Paved carport driveway with chamfered stone kerb lip + wheel-stop bumper + REAL JakSim vehicle bay!
    this.box(dx0, 0.06, zYard0 - 0.4, dx1, 0.13, hd - 0.04, PAL.paverDrive, R_CONC);
    this.box(dx0 - 0.06, 0.08, zYard0 - 0.4, dx0 + 0.05, 0.17, hd - 0.04, PAL.concreteLight, R_CONC); // beveled driveway edge kerb
    this.box(dx1 - 0.05, 0.08, zYard0 - 0.4, dx1 + 0.06, 0.17, hd - 0.04, PAL.concreteLight, R_CONC);
    const carCx = (dx0 + dx1) * 0.5;
    const carCz = hd - frontYardD / 2;
    if (parkCar && driveW >= 2.85 && frontYardD >= 5.8) {
      // Concrete wheel-stop + REAL JakSim car parking bay (ZERO fake baked car!)
      this.box(carCx - 0.72, 0.13, zYard0 + 0.25, carCx + 0.72, 0.21, zYard0 + 0.42, PAL.concreteLight, R_CONC);
      this.addParkingBay(carCx, carCz, 0.13, -Math.PI * 0.5, 'car');
    } else if (parkMoto && driveW >= 1.9 && frontYardD >= 2.4) {
      // REAL JakSim motorbike bays (ZERO fake baked scooters!)
      this.addParkingBay(carCx - 0.45, zYard0 + frontYardD * 0.48, 0.13, -Math.PI * 0.5, 'moto');
      this.addParkingBay(carCx + 0.45, zYard0 + frontYardD * 0.48, 0.13, -Math.PI * 0.5, 'moto');
    }
    // Emerald front lawn, ornamental shade tree & stepping stones
    const pathX = driveSide < 0 ? gx0 + 0.55 : gx1 - 0.55;
    const bed0 = driveSide < 0 ? gx0 + 1.1 : gx0;
    const bed1 = driveSide < 0 ? gx1 : gx1 - 1.1;
    this.entryX = pathX;
    this.frontYardD = frontYardD;
    if (gx1 - gx0 > 0.8) {
      this.box(gx0, 0.06, zYard0, gx1, 0.11, hd - 0.22, PAL.lawnGreen, R_FABRIC);
      // Raised planter box + lush multi-tone hedge cluster
      this.box(bed0 + 0.15, 0.11, hd - 0.78, bed1 - 0.15, 0.36, hd - 0.28, PAL.concreteLight, R_CONC);
      this.box(bed0 + 0.22, 0.36, hd - 0.74, bed1 - 0.22, 0.74, hd - 0.32, PAL.hedgeMid, R_FABRIC);
      if (gx1 - gx0 >= 2.6 && frontYardD >= 2.8) {
        const treeX = driveSide < 0 ? gx1 - 1.05 : gx0 + 1.05;
        this.yardTree(treeX, 0.11, hd - 1.55, 0.82);
      } else {
        this.boxC((bed0 + bed1) / 2, 0.11, zYard0 + 0.65, 0.72, 0.88, 0.72, PAL.hedgeBright, R_FABRIC);
      }
    }

    // Perimeter privacy boundary walls (-Z rear, -X side, and +X side unless corner)
    this.box(-hw, 0.06, -hd, hw, 1.85, -hd + 0.15, fenceHex, R_PLAST);
    this.box(-hw, 0.06, -hd, -hw + 0.15, 1.75, hd - 0.08, fenceHex, R_PLAST);
    if (!isCorner) {
      this.box(hw - 0.15, 0.06, -hd, hw, 1.75, hd - 0.08, fenceHex, R_PLAST);
    } else {
      // Corner lot secondary street (+X) low wall + tropical hedge + railing!
      this.box(hw - 0.18, 0.06, -hd + 0.6, hw, 0.92, hd - 0.08, fenceHex, R_PLAST);
      this.box(hw - 0.14, 0.92, -hd + 0.6, hw - 0.04, 1.38, hd - 0.16, gateHex, R_STEEL);
      this.box(hw - 0.56, 0.10, -hd + 1.2, hw - 0.22, 0.88, hd - 0.8, PAL.hedgeMid, R_FABRIC);
    }

    // Front street fence (+Z) with gate pillars, sliding driveway gate & open pedestrian wicket gap
    const fz0 = hd - 0.18, fz1 = hd - 0.02;
    if (!hedgeOnly) {
      // Low wall across garden side leaving a clean 1.05 m pedestrian entrance opening near center/driveway!
      if (gx1 - gx0 > 1.55) {
        const w0 = driveSide < 0 ? gx0 + 1.02 : gx0;
        const w1 = driveSide < 0 ? gx1 + 0.10 : gx1 - 1.02;
        if (w1 - w0 > 0.35) {
          this.box(w0, 0.06, fz0, w1, 0.96, fz1, fenceHex, R_PLAST);
          this.box(w0 + 0.04, 0.96, fz0 + 0.04, w1 - 0.04, 1.38, fz1 - 0.04, gateHex, R_STEEL);
        }
      }
      // Twin gate pillars flanking driveway
      this.box(dx0 - 0.14, 0.06, fz0 - 0.06, dx0 + 0.18, 1.62, fz1 + 0.04, fenceHex, R_CONC);
      this.box(dx1 - 0.12, 0.06, fz0 - 0.06, dx1 + 0.20, 1.62, fz1 + 0.04, fenceHex, R_CONC);
      // Sliding driveway gate (slatted steel/wood)
      this.box(dx0 + 0.18, 0.18, fz0 + 0.04, dx1 - 0.12, 1.34, fz1 - 0.04, gateHex, R_STEEL);
      this.box(dx0 + 0.24, 0.34, fz0 + 0.02, dx1 - 0.18, 1.18, fz1 - 0.02, PAL.teakWood, R_WOOD);
    } else {
      // Modern open-concept cluster (no heavy gate, crisp planter + low curb)
      this.box(bed0, 0.06, hd - 0.30, bed1, 0.42, hd - 0.06, PAL.concreteLight, R_CONC);
      this.box(bed0 + 0.08, 0.42, hd - 0.28, bed1 - 0.08, 0.82, hd - 0.08, PAL.hedgeDark, R_FABRIC);
    }

    return { dx0, dx1, gx0, gx1, zYard0 };
  }

  /**
   * 3D Sculpted Architectural Lightbox Sign Cabinet (NO flat floating sticker!).
   * Recessed white backlit interior, beveled aluminum outer bezel, top rain drip hood, optional gooseneck floodlights.
   * Registers the exact recessed inner `jktBrandSign` face into `this.signs`.
   */
  signLightbox(cx, y0, zBack, w, h, opts = {}) {
    const {
      frameHex = PAL.plasterWhite,
      trimHex = PAL.steelDark,
      depth = 0.18,
      goosenecks = false,
      registerSign = true,
    } = opts;
    if (registerSign) {
      // Size the diffuser and the bezel together, leaving the canopy bands visible.
      h = Math.max(h, Math.min(1.65, w * 0.32));
      w = Math.min(w, 2 * h - 0.14);
    }
    const hw = w * 0.5, b = 0.07;
    const zFace = zBack + depth;
    // Solid aluminum cabinet housing + recessed white diffuser backing
    this.box(cx - hw, y0, zBack, cx + hw, y0 + h, zFace - 0.03, trimHex, R_STEEL);
    this.box(cx - hw + b, y0 + b, zFace - 0.04, cx + hw - b, y0 + h - b, zFace - 0.005, PAL.plasterWhite, R_PLAST);
    // Proud beveled surround frame (top, bottom, left, right) -> brand sign sits physically recessed inside!
    this.box(cx - hw - 0.02, y0 + h - b, zBack, cx + hw + 0.02, y0 + h + 0.02, zFace + 0.06, frameHex, R_STEEL);
    this.box(cx - hw - 0.02, y0 - 0.02, zBack, cx + hw + 0.02, y0 + b, zFace + 0.06, frameHex, R_STEEL);
    this.box(cx - hw - 0.02, y0 + b, zBack, cx - hw + b, y0 + h - b, zFace + 0.06, frameHex, R_STEEL);
    this.box(cx + hw - b, y0 + b, zBack, cx + hw + 0.02, y0 + h - b, zFace + 0.06, frameHex, R_STEEL);
    // Top rain drip hood
    this.box(cx - hw - 0.05, y0 + h + 0.02, zBack, cx + hw + 0.05, y0 + h + 0.08, zFace + 0.14, trimHex, R_STEEL);
    // Iconic Jakarta gooseneck floodlights mounted above signboard (Indomaret / flagship retail!)
    if (goosenecks) {
      const nLamps = Math.max(2, Math.min(4, Math.round(w / 1.45)));
      for (let i = 0; i < nLamps; i++) {
        const lx = cx - hw * 0.72 + (w * 0.72 * i) / Math.max(1, nLamps - 1);
        this.boxC(lx, y0 + h + 0.08, zFace + 0.06, 0.06, 0.24, 0.06, PAL.steelDark, R_STEEL);
        this.box(lx - 0.03, y0 + h + 0.26, zFace + 0.04, lx + 0.03, y0 + h + 0.32, zFace + 0.52, PAL.steelDark, R_STEEL);
        this.boxC(lx, y0 + h + 0.14, zFace + 0.50, 0.22, 0.14, 0.18, PAL.plasterWhite, R_STEEL);
      }
    }
    if (registerSign) {
      this.addSignFace(cx, y0 + h * 0.5, zFace, w - b * 2.1, h - b * 2.1, 0);
    } else {
      const text=opts.text??(trimHex===PAL.acpTeal?'KLINIK':'TOKO');
      channelLetters(this,text,cx,y0+h*.5,zFace,w-.28,h*.52,trimHex);
    }
  }

  slidingEntry(z, accent, floor = 0.32) {
    this.thresholdZ = z + 0.25;
    const steel = PAL.steelSilver;
    const top = floor + 2.45;
    this.box(-1.15, top, z, 1.15, top + 0.18, z + 0.32, steel, R_STEEL);
    this.box(-1.09, floor, z, 1.09, floor + 0.045, z + 0.24, PAL.steelDark, R_STEEL);
    for (const x of [-1.04, 1.04]) this.boxC(x, floor, z + 0.12, 0.09, 2.45, 0.24, steel, R_STEEL);
    this.glass.quad([-1,floor,z+0.14], [1,floor,z+0.14], [1,top,z+0.14], [-1,top,z+0.14], 0,0,1, [0.01,0.019,0.025], 1);
    const strip = (x0,y0,x1,y1,hex) => this.wall.quad(
      [x0,y0,z+0.16], [x1,y0,z+0.16], [x1,y1,z+0.16], [x0,y1,z+0.16], 0,0,1, hexToLin(hex), R_STEEL);
    strip(-0.03, floor, 0.03, top, steel);
    for (const x of [-0.99, 0.04]) {
      strip(x, floor + 1.05, x + 0.95, floor + 1.18, accent);
      strip(x, floor + 1.18, x + 0.95, floor + 1.22, PAL.plasterWhite);
    }
    this.paving(-1.05, z + 0.25, 1.05, z + 0.96, floor + 0.008, PAL.plasterCharc, R_FABRIC);
  }

  /**
   * 3D Projecting Side Blade Sign (`neon box samping`) on steel brackets for commercial rukos & shops.
   */
  bladeSign(xWall, y0, zPos, projW = 0.85, h = 1.05, frameHex = PAL.acpNavy, dir = 1) {
    const x0 = dir > 0 ? xWall : xWall - projW;
    const x1 = dir > 0 ? xWall + projW : xWall;
    this.box(x0, y0 + h * 0.18, zPos - 0.04, x1, y0 + h * 0.24, zPos + 0.04, PAL.steelDark, R_STEEL);
    this.box(x0, y0 + h * 0.76, zPos - 0.04, x1, y0 + h * 0.82, zPos + 0.04, PAL.steelDark, R_STEEL);
    const bx0 = dir > 0 ? xWall + 0.16 : xWall - projW;
    const bx1 = dir > 0 ? xWall + projW : xWall - 0.16;
    this.box(bx0, y0, zPos - 0.11, bx1, y0 + h, zPos + 0.11, frameHex, R_STEEL);
    this.box(bx0 + 0.06, y0 + 0.06, zPos - 0.125, bx1 - 0.06, y0 + h - 0.06, zPos + 0.125, PAL.plasterWhite, R_PLAST);
  }

  /**
   * Indomaret Authentic Twin-Post Monolith Roadside Totem (chamfered stone plinth + twin posts +
   * double-sided framed traffic-facing lightbox cabinet + glowing red-yellow-blue service strip!).
   */
  pylonIndomaret(px, pz, H = 5.85) {
    // Grounded stone plinth pedestal
    this.boxC(px, 0.13, pz, 1.05, 0.52, 2.15, PAL.concreteLight, R_CONC);
    this.boxC(px, 0.65, pz, 1.15, 0.09, 2.25, PAL.concreteDark, R_CONC);
    // Twin vertical steel posts
    this.boxC(px, 0.74, pz - 0.82, 0.20, H - 1.75, 0.20, PAL.steelSilver, R_STEEL);
    this.boxC(px, 0.74, pz + 0.82, 0.20, H - 1.75, 0.20, PAL.steelSilver, R_STEEL);
    // Framed double-sided cobalt-blue lightbox cabinet facing +X and -X approaching traffic!
    const cY0 = H - 1.25, cH = 1.18, cZ = 2.38;
    this.boxC(px, cY0, pz, 0.40, cH, cZ, 0x0f56b8, R_STEEL);
    this.boxC(px, cY0 + 0.07, pz, 0.43, cH - 0.14, cZ - 0.14, PAL.plasterWhite, R_PLAST);
    // Lit 3-band Indomaret service strip directly beneath main cabinet
    this.boxC(px, cY0 - 0.62, pz, 0.34, 0.48, cZ - 0.16, PAL.plasterWhite, R_PLAST);
    this.boxC(px, cY0 - 0.56, pz - 0.64, 0.38, 0.34, 0.56, 0xd62424, R_STEEL);
    this.boxC(px, cY0 - 0.56, pz,        0.38, 0.34, 0.56, 0xf2c21a, R_STEEL);
    this.boxC(px, cY0 - 0.56, pz + 0.64, 0.38, 0.34, 0.56, 0x0f56b8, R_STEEL);
    this.addSignFace(px + 0.23, cY0 + cH * 0.5, pz, cZ - 0.22, cH - 0.22, Math.PI * 0.5);
    this.addSignFace(px - 0.23, cY0 + cH * 0.5, pz, cZ - 0.22, cH - 0.22, -Math.PI * 0.5);
  }

  /**
   * Alfamart Authentic Cantilevered L-Pole Roadside Pylon (stone plinth + steel mast + cantilevered arm +
   * double-sided framed crimson-yellow lightbox cabinet facing ±X approaching traffic!).
   */
  pylonAlfamart(px, pz, H = 5.95) {
    this.boxC(px, 0.13, pz - 0.35, 1.05, 0.54, 1.35, PAL.concreteLight, R_CONC);
    this.boxC(px, 0.67, pz - 0.35, 1.15, 0.08, 1.45, PAL.concreteDark, R_CONC);
    // Tall mast + top cantilevered steel arm
    this.boxC(px, 0.75, pz - 0.45, 0.24, H - 0.75, 0.24, PAL.steelDark, R_STEEL);
    this.box(px - 0.11, H - 0.34, pz - 0.50, px + 0.11, H - 0.12, pz + 1.15, PAL.steelDark, R_STEEL);
    // Double-sided framed crimson lightbox + yellow lower band hung cleanly from cantilever arm!
    const cz = pz + 0.52, cY0 = H - 1.42, cH = 1.10, cZ = 2.24;
    this.boxC(px, cY0, cz, 0.38, cH, cZ, 0xd61c22, R_STEEL);
    this.boxC(px, cY0 + 0.07, cz, 0.41, cH - 0.14, cZ - 0.14, PAL.plasterWhite, R_PLAST);
    this.boxC(px, cY0 - 0.28, cz, 0.42, 0.28, cZ + 0.04, 0xf2c21a, R_STEEL);
    this.addSignFace(px + 0.22, cY0 + cH * 0.5, cz, cZ - 0.20, cH - 0.20, Math.PI * 0.5);
    this.addSignFace(px - 0.22, cY0 + cH * 0.5, cz, cZ - 0.20, cH - 0.20, -Math.PI * 0.5);
  }

  /**
   * Slim Architectural Monolith Roadside Totem (FamilyMart, Lawson, Cafe, Apotek K-24, Bank BCA/Mandiri).
   */
  pylonMonolith(px, pz, H = 5.45, bodyHex = PAL.plasterCharc, accentHex = 0x009c4a) {
    this.boxC(px, 0.13, pz, 0.96, 0.48, 1.85, PAL.concreteLight, R_CONC);
    this.boxC(px, 0.61, pz, 0.36, H - 0.61, 1.42, bodyHex, R_STEEL);
    this.boxC(px, 0.61, pz + 0.72, 0.40, H - 0.61, 0.12, accentHex, R_STEEL);
    const cY0 = H - 1.25, cH = 1.05, cZ = 2.08;
    this.boxC(px, cY0, pz, 0.40, cH, cZ, accentHex, R_STEEL);
    this.boxC(px, cY0 + 0.06, pz, 0.43, cH - 0.12, cZ - 0.12, PAL.plasterWhite, R_PLAST);
    this.addSignFace(px + 0.23, cY0 + cH * 0.5, pz, cZ - 0.18, cH - 0.18, Math.PI * 0.5);
    this.addSignFace(px - 0.23, cY0 + cH * 0.5, pz, cZ - 0.18, cH - 0.18, -Math.PI * 0.5);
  }

  /**
   * Outdoor Cafe / Point Coffee / FamilyMart Patio Umbrella + Round Bistro Table & 2 Stools on elevated terrace.
   */
  patioUmbrella(cx, y0, cz, canopyHex = 0x1f6b45) {
    this.boxC(cx, y0, cz, 0.88, 0.72, 0.88, PAL.teakWood, R_WOOD); // table top + pedestal
    this.boxC(cx - 0.66, y0, cz, 0.38, 0.45, 0.38, PAL.steelDark, R_STEEL);
    this.boxC(cx + 0.66, y0, cz, 0.38, 0.45, 0.38, PAL.steelDark, R_STEEL);
    this.boxC(cx, y0 + 0.72, cz, 0.08, 1.68, 0.08, PAL.steelDark, R_STEEL); // center umbrella mast
    // Sloped pyramid umbrella canopy
    const uR = 1.18, yU = y0 + 2.25;
    const lin = hexToLin(canopyHex);
    const tip = [cx, yU + 0.38, cz];
    const p0 = [cx - uR, yU, cz - uR], p1 = [cx + uR, yU, cz - uR], p2 = [cx + uR, yU, cz + uR], p3 = [cx - uR, yU, cz + uR];
    this.wall.triAuto(p0, p1, tip, lin, R_FABRIC, 1);
    this.wall.triAuto(p1, p2, tip, lin, R_FABRIC, 1);
    this.wall.triAuto(p2, p3, tip, lin, R_FABRIC, 1);
    this.wall.triAuto(p3, p0, tip, lin, R_FABRIC, 1);
  }

  /**
   * Standalone Glass & Aluminum ATM Shelter Booth tucked cleanly on veranda flank.
   */
  atmShelter(cx, y0, cz, accentHex = 0x0f56b8) {
    this.boxC(cx, y0, cz, 1.55, 2.55, 1.15, PAL.plasterWhite, R_PLAST);
    this.boxC(cx, y0 + 2.22, cz + 0.04, 1.62, 0.36, 1.24, accentHex, R_STEEL);
    this.window('+Z', cx, y0 + 0.25, cz + 0.58, 1.18, 1.85, { panes: 1, frameHex: PAL.steelSilver, sill: false });
  }

  /**
   * Iconic Indonesian Aqua Gallon Steel Display Cage + Blue Bottles on veranda flank.
   */
  gallonRack(cx, y0, cz) {
    this.boxC(cx, y0, cz, 1.18, 1.18, 0.62, PAL.steelDark, R_STEEL);
    for (let i = -1; i <= 1; i++) {
      this.boxC(cx + i * 0.34, y0 + 0.14, cz + 0.02, 0.26, 0.42, 0.26, 0x3b86c6, R_STEEL);
      this.boxC(cx + i * 0.34, y0 + 0.64, cz + 0.02, 0.26, 0.42, 0.26, 0x3b86c6, R_STEEL);
    }
  }

  /**
   * FULL LANDMARK-GRADE COMMERCIAL PARKING PLAZA & TERRACE BASE:
   *  - Deep 5.8..6.8 m paved parking lot with 3-5 PERPENDICULAR car stalls + concrete wheel-stops!
   *  - Dedicated striped MOTORBIKE PARKING BAY (4-6 REAL JakSim motorbikes) + optional steel moto shelter!
   *  - 3D black-and-white kanstin roadside curb with wide depressed vehicle driveway cut + iron drainage grate!
   *  - Deep 1.8..2.4 m elevated tiled storefront terrace (`teras`) + entry steps + trolley ramp + planters + bin!
   */
  commercialPlazaBase(opts = {}) {
    const hw = this.w * 0.5, hd = this.d * 0.5;
    const {
      plazaD = 6.2,
      terraceD = 2.0,
      carCount = Math.max(3, Math.min(5, Math.floor((this.w - 4.4) / 2.6))),
      motoCount = 5,
      motoShelter = false,
      motoLineHex = 0xf2c21a,
      binHex = 0x0f56b8,
      terraceHex = PAL.paverWarm,
      pylonSide = -1, // -1 = pylon on -X front corner, +1 = +X
    } = opts;

    const effPlazaD = Math.max(5.86, plazaD);
    const zFac = hd - effPlazaD - terraceD;
    const zTerEdge = zFac + terraceD;
    // Deep grounded concrete slab (-0.18..+0.08) + dark asphalt/paver parking plaza surface
    this.box(-hw, -0.18, -hd, hw, 0.08, hd, PAL.concreteDark, R_CONC, true);
    this.box(-hw + 0.04, 0.08, zTerEdge, hw - 0.04, 0.13, hd - 0.06, PAL.paverDrive, R_CONC);

    // 3D Black-and-White Kanstin Street Curb along +Z with wide depressed vehicle driveway cut + steel drainage trench grate!
    const cutX0 = -hw + (pylonSide < 0 ? 1.72 : 0.16);
    const cutX1 = hw - (pylonSide > 0 ? 1.72 : 0.16);
    const emitKanstin = (x0, x1) => {
      if (x1 - x0 < 0.5) return;
      const segs = Math.max(2, Math.round((x1 - x0) / 1.1));
      const step = (x1 - x0) / segs;
      for (let i = 0; i < segs; i++) {
        this.box(x0 + i * step, 0.13, hd - 0.34, x0 + (i + 1) * step - 0.02, 0.28, hd - 0.04, (i & 1) ? PAL.steelDark : PAL.plasterWhite, R_CONC);
      }
    };
    emitKanstin(-hw + 0.08, cutX0);
    emitKanstin(cutX1, hw - 0.08);
    // Steel storm drainage trench grate (`grill selokan`) flush across depressed driveway apron!
    this.box(cutX0, 0.11, hd - 0.36, cutX1, 0.145, hd - 0.04, PAL.steelDark, R_STEEL);
    for (let gx = cutX0 + 0.35; gx < cutX1 - 0.25; gx += 0.45) {
      this.paving(gx - 0.03, hd - 0.35, gx + 0.03, hd - 0.05, 0.151, PAL.steelSilver, R_STEEL);
    }

    // Elevated tiled storefront terrace (`teras`) + chamfered concrete edge + trolley ramp + contact shadow kickband!
    this.box(-hw, 0.13, zFac - 0.06, hw, 0.32, zTerEdge, terraceHex, R_TILE);
    this.box(-hw, 0.11, zTerEdge - 0.02, hw, 0.22, zTerEdge + 0.06, PAL.concreteDark, R_CONC);
    // Angled trolley / wheelchair ramp at terrace edge
    const landing = zTerEdge + 2.3;
    const ramp = hexToLin(terraceHex);
    this.wall.quadAuto([-0.8,0.32,zTerEdge], [0.8,0.32,zTerEdge], [0.8,0.14,landing], [-0.8,0.14,landing], ramp, R_TILE, 1);
    for (const x of [-0.8, 0.8]) {
      const foot = [x,0.13,zTerEdge], top = [x,0.32,zTerEdge], end = [x,0.14,landing];
      this.wall.triAuto(foot, x > 0 ? top : end, x > 0 ? end : top, ramp, R_TILE);
    }
    this.paving(-0.8, landing, 0.8, hd - 0.36, 0.14, terraceHex, R_TILE);
    for (let z = landing + 0.4; z < hd - 0.45; z += 0.6)
      this.paving(-0.8, z, 0.8, z + 0.032, 0.146, PAL.concreteDark);

    // Side perimeter low walls + ornamental stone planter boxes with hedges on front corners
    this.box(-hw, 0.08, -hd, -hw + 0.16, 1.55, zTerEdge + 0.5, PAL.plasterStone, R_CONC);
    this.box(hw - 0.16, 0.08, -hd, hw, 1.55, zTerEdge + 0.5, PAL.plasterStone, R_CONC);
    const planX = pylonSide * (hw - 2.6);
    this.boxC(planX, 0.13, hd - 0.75, 1.55, 0.44, 0.72, PAL.concreteLight, R_CONC);
    this.boxC(planX, 0.57, hd - 0.75, 1.38, 0.42, 0.56, PAL.hedgeMid, R_FABRIC);

    // Flanking colored municipal bin neatly on terrace edge (never blocking center entrance!)
    const binX = pylonSide < 0 ? hw - 0.72 : -hw + 0.72;
    this.boxC(binX, 0.32, zTerEdge - 0.42, 0.46, 0.82, 0.46, binHex, R_STEEL);

    // Keep the short row behind the pylon. Each half starts at the pedestrian lane.
    const stallPitch = 2.45;
    const available = hw - 1.1;
    const farCars = Math.min(carCount, Math.floor(available / stallPitch));
    const nearCars = Math.min(carCount - farCars, Math.max(0, Math.floor((available - 3.55) / stallPitch)));
    const zStall0 = zTerEdge + 0.10;
    const zStall1 = hd - 0.52;
    const carZ = Math.max(zTerEdge + 2.66, Math.min((zStall0 + zStall1) * 0.5, hd - 3.16));
    for (const side of [-1, 1]) {
      const count = side === pylonSide ? nearCars : farCars;
      for (let i = 0; i <= count && count; i++) {
        const lx = side * (0.88 + i * stallPitch);
        this.paving(lx - 0.045, zStall0, lx + 0.045, zStall1, 0.139, PAL.plasterWhite);
        if (i === count) continue;
        const cx = lx + side * stallPitch / 2;
        this.box(cx - 0.76, 0.13, zStall0 + 0.65, cx + 0.76, 0.23, zStall0 + 0.83, PAL.concreteLight, R_CONC);
        this.addParkingBay(cx, carZ, 0.13, Math.PI * 0.5, 'car');
      }
    }

    // DEDICATED STRIPED MOTORBIKE PARKING ZONE (`PARKIR MOTOR`) + yellow stall lines + optional covered steel shelter + REAL JakSim motorbikes!
    const inner = 1.1 + nearCars * stallPitch;
    const motoStart = pylonSide < 0 ? -hw + 0.42 : inner;
    const motoEnd = pylonSide < 0 ? -inner : hw - 0.42;
    const effMotoCount = Math.min(motoCount, Math.floor((motoEnd - motoStart) / 0.86));
    const mZ0 = zTerEdge + 0.55, mZ1 = mZ0 + 2.15;
    // Striped yellow-bordered motorbike bay pad
    this.paving(motoStart, mZ0 - 0.06, motoEnd, mZ0, 0.138, motoLineHex);
    this.paving(motoStart, mZ1, motoEnd, mZ1 + 0.06, 0.138, motoLineHex);
    this.motoRow(motoStart, motoEnd, (mZ0 + mZ1) / 2, effMotoCount, 0.13, motoLineHex);
    if (motoShelter && (motoEnd - motoStart) >= 2.6) {
      // Covered steel motorbike canopy shelter (iconic Jakarta Indomaret parking bay!)
      this.boxC(motoStart, 0.13, mZ0 + 0.15, 0.12, 2.45, 0.12, PAL.steelDark, R_STEEL);
      this.boxC(motoEnd, 0.13, mZ0 + 0.15, 0.12, 2.45, 0.12, PAL.steelDark, R_STEEL);
      this.monoRoof(motoStart, mZ0, motoEnd, mZ1 + 0.15, 2.62, 2.38, true, PAL.steelDark);
    }

    this.plaza = { zFac, zTerEdge, pylonX: pylonSide * (hw - 1.05), pylonZ: hd - 1.7 };
    return this.plaza;
  }

  /**
   * Upgraded Commercial Ruko Plaza Base:
   *  - Wide/deep rukos (`forecourtD >= 4.8`) get FULL perpendicular multi-car stalls + dedicated motorbike stalls +
   *    3D black-white kanstin curb cut + drainage grate + elevated tiled kaki-lima arcade terrace + trolley ramp!
   *  - Compact narrow rukos get striped motorbike apron + beveled kerb + raised kaki-lima terrace.
   */
  rukoBase(forecourtD = 3.2, isCorner = false) {
    if (forecourtD >= 4.8 && this.w >= 9.5) {
      return this.commercialPlazaBase({
        plazaD: Math.max(5.9, forecourtD - 1.65),
        terraceD: 1.65,
        carCount: Math.max(2, Math.min(5, Math.floor((this.w - 3.2) / 2.55))),
        motoCount: this.w >= 14 ? 5 : 3,
        motoShelter: false,
        binHex: PAL.steelDark,
      });
    }
    const hw = this.w * 0.5, hd = this.d * 0.5;
    this.box(-hw, -0.18, -hd, hw, 0.08, hd, PAL.concreteDark, R_CONC, true);
    const zFac = hd - forecourtD;
    this.box(-hw + 0.04, 0.08, zFac, hw - 0.04, 0.13, hd - 0.06, PAL.paverDrive, R_CONC);
    // 3D beveled driveway apron + drainage grate strip
    this.box(-hw, 0.06, hd - 0.24, hw, 0.13, hd, PAL.concreteLight, R_CONC);
    this.box(-hw + 0.4, 0.12, hd - 0.22, hw - 0.4, 0.145, hd - 0.06, PAL.steelDark, R_STEEL);
    // Deep raised kaki-lima tiled terrace step + dark shadow kickband
    const terD = Math.min(1.55, forecourtD * 0.42);
    this.box(-hw, 0.13, zFac - 0.04, hw, 0.30, zFac + terD, PAL.paverWarm, R_TILE);
    this.box(-hw, 0.11, zFac + terD - 0.02, hw, 0.21, zFac + terD + 0.06, PAL.concreteDark, R_CONC);
    // Corner planter bollard with coping bevel
    this.box(-hw + 0.14, 0.13, hd - 0.72, -hw + 0.88, 0.48, hd - 0.26, PAL.concreteDark, R_CONC);
    this.box(-hw + 0.12, 0.48, hd - 0.74, -hw + 0.90, 0.54, hd - 0.24, PAL.concreteLight, R_CONC);
    this.box(-hw + 0.20, 0.54, hd - 0.67, -hw + 0.82, 0.86, hd - 0.31, PAL.hedgeMid, R_FABRIC);
    this.paving(-0.72, zFac + terD + 0.06, 0.72, hd - 0.25, 0.14, PAL.paverWarm, R_TILE);
    if (forecourtD - terD >= 2.55 && this.w >= 6) {
      this.motoRow(0.92, hw - 0.16, hd - 1.44, 2, 0.13);
      this.motoRow(-hw + 1.05, -0.95, hd - 1.44, 1, 0.13);
    } else if (this.w >= 7 && forecourtD - terD >= 1.2) {
      this.addParkingBay(hw - 1.35, hd - 0.72, 0.13, 0, 'moto');
      this.paving(hw - 2.5, hd - 1.16, hw - 0.2, hd - 1.1, 0.139, PAL.plasterWhite);
    }
    if (isCorner) {
      this.box(hw - 1.25, 0.13, -hd + 0.3, hw - 0.04, 0.30, zFac + terD, PAL.paverWarm, R_TILE);
    }
    return { zFac };
  }

  build(brand) {
    if(brand)fasciaName(this,brand,this.signs.find(s=>!s.yawOff));
    return {
      wallGeo: this.wall.toGeometry(),
      tileRoofGeo: this.tile.toGeometry(),
      slateRoofGeo: this.slate.toGeometry(),
      glassGeo: this.glass.toGeometry(),
      parkingBays: this.bays,
      plaza: this.plaza,
      thresholdZ: this.thresholdZ,
      entryX: this.entryX ?? 0,
      signs: this.signs,
    };
  }
}

/* ============================================================================
   ARCHITECTURAL LOT ASSETS (Houses, Villas, Corners, Rukos, Pocket Park)
   ============================================================================ */

function buildHouseTropisModA() {
  const b = new LotBuilder(8.0, 10.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 3.1, frontYardD: 3.1, fenceHex: PAL.plasterWarm, gateHex: PAL.steelDark });
  // Ground floor main volume (plinth + walls)
  b.box(-3.65, 0.06, -4.4, 3.65, 0.36, 1.9, PAL.concreteBase, R_CONC);
  b.box(-3.60, 0.36, -4.3, 3.60, 3.45, 1.85, PAL.plasterCream, R_PLAST);
  // Recessed porch + projecting stone accent pier
  b.box(0.55, 0.36, 1.85, 1.35, 3.45, 2.55, PAL.plasterStone, R_CONC);
  b.door('+Z', 2.35, 0.36, 1.85, 1.05, 2.25, PAL.teakWood);
  b.window('+Z', -1.85, 1.05, 1.85, 1.85, 1.65, { panes: 2, hood: true, frameHex: PAL.mullionDark });
  // Carport steel pergola & canopy over driveway
  b.box(dx0 + 0.12, 0.12, 4.15, dx0 + 0.26, 2.95, 4.29, PAL.steelDark, R_STEEL);
  b.box(dx1 - 0.26, 0.12, 4.15, dx1 - 0.12, 2.95, 4.29, PAL.steelDark, R_STEEL);
  b.monoRoof(dx0 + 0.06, 1.85, dx1 - 0.06, 4.45, 3.12, 2.88, true, PAL.steelDark);
  // Upper floor stepped volume (cantilevered slightly over porch)
  b.box(-3.55, 3.45, -4.2, 3.55, 6.40, 2.15, PAL.plasterWhite, R_PLAST);
  b.box(-3.65, 3.30, 1.75, 3.65, 3.55, 2.30, PAL.concreteLight, R_CONC); // floor cornice band
  b.balcony('+Z', -3.20, 0.45, 3.50, 2.15, 0.95, { solidKickH: 0.28, glassRail: true, woodSoffit: true });
  b.window('+Z', -1.40, 3.65, 2.15, 2.65, 2.20, { panes: 3, frameHex: PAL.mullionDark });
  b.window('+Z', 2.10, 4.15, 2.15, 1.65, 1.55, { panes: 2, hood: true });
  b.woodSlats('+Z', 0.55, 1.25, 3.65, 6.15, 2.15, 0.18, PAL.teakWood, 5);
  // Side & rear windows so 360-degree isometric views look equally articulated!
  b.window('+X', -1.2, 4.15, 3.55, 1.65, 1.40, { panes: 2, hood: true });
  b.window('-X', -1.2, 4.15, -3.55, 1.65, 1.40, { panes: 2, hood: true });
  b.window('-Z', 0.0, 4.20, -4.2, 2.2, 1.4, { panes: 2 });
  b.window('-Z', 0.0, 1.15, -4.3, 2.0, 1.4, { panes: 2 });
  // Pitched terracotta hip roof (limasan)
  b.hipRoof(-3.55, -4.2, 3.55, 2.15, 6.40, 1.85, { overhang: 0.52, slate: false, fasciaHex: PAL.plasterWhite });
  return b.build();
}

function buildHouseJapandiGable() {
  const b = new LotBuilder(8.0, 10.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: 1, driveW: 3.1, frontYardD: 3.0, fenceHex: PAL.plasterWhite, gateHex: PAL.steelBronze, hedgeOnly: true });
  b.box(-3.55, 0.06, -4.3, 3.55, 0.36, 1.95, PAL.concreteBase, R_CONC);
  b.box(-3.50, 0.36, -4.2, 3.50, 3.40, 1.90, PAL.plasterWarm, R_PLAST);
  b.box(-3.50, 3.40, -4.2, 3.50, 6.15, 1.90, PAL.plasterWhite, R_PLAST);
  // Signature Japandi timber facade accent & recessed entry
  b.box(-3.55, 0.36, 1.90, -0.35, 3.40, 2.22, PAL.plasterSand, R_PLAST);
  b.door('+Z', -2.15, 0.36, 2.22, 1.05, 2.25, PAL.cedarWood);
  b.window('+Z', 1.75, 1.05, 1.90, 2.10, 1.70, { panes: 3, frameHex: PAL.mullionWarm });
  // Twin vertical Japandi windows + timber slats under front-facing gable
  b.window('+Z', -1.80, 3.85, 1.90, 1.85, 1.80, { panes: 2, frameHex: PAL.mullionWarm, hood: true });
  b.window('+Z', 1.45, 3.85, 1.90, 2.25, 1.80, { panes: 3, frameHex: PAL.mullionWarm });
  b.woodSlats('+Z', -0.40, 0.25, 3.70, 5.95, 1.90, 0.16, PAL.cedarWood, 5);
  b.balcony('+Z', 0.30, 3.30, 3.45, 1.90, 0.85, { solidKickH: 0.35, railHex: PAL.steelBronze, woodSoffit: true });
  // Minimalist steel carport pergola
  b.box(dx0 + 0.12, 0.12, 4.10, dx0 + 0.25, 2.90, 4.23, PAL.steelBronze, R_STEEL);
  b.box(dx1 - 0.25, 0.12, 4.10, dx1 - 0.12, 2.90, 4.23, PAL.steelBronze, R_STEEL);
  b.monoRoof(dx0 + 0.06, 1.90, dx1 - 0.06, 4.35, 3.05, 2.86, true, PAL.steelBronze);
  // Crisp front-facing triangular Gable Roof (slate modern Japandi!)
  b.gableRoof(-3.50, -4.2, 3.50, 1.90, 6.15, 2.15, { ridgeAxis: 'Z', overhang: 0.50, slate: true, wallHex: PAL.plasterWhite, fasciaHex: PAL.steelBronze });
  b.window('+X', -1.1, 4.00, 3.50, 1.65, 1.45, { panes: 2, frameHex: PAL.mullionWarm });
  b.window('-X', -1.1, 4.00, -3.50, 1.65, 1.45, { panes: 2, frameHex: PAL.mullionWarm });
  b.window('-Z', 0.0, 4.10, -4.2, 2.2, 1.45, { panes: 2 });
  b.window('-Z', 0.0, 1.10, -4.2, 2.0, 1.40, { panes: 2 });
  return b.build();
}

function buildHouseMinimalisBalkon() {
  const b = new LotBuilder(8.0, 10.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 3.1, frontYardD: 3.0, fenceHex: PAL.plasterStone, gateHex: PAL.steelDark });
  b.box(-3.60, 0.06, -4.3, 3.60, 0.36, 1.95, PAL.concreteDark, R_CONC);
  b.box(-3.55, 0.36, -4.2, 3.55, 3.45, 1.90, PAL.plasterWhite, R_PLAST);
  // Cantilevered upper box frame (bold minimalist architectural frame!)
  b.box(-3.60, 3.45, -4.2, 3.60, 6.65, 2.35, PAL.plasterCream, R_PLAST);
  // Projecting picture-frame surround around upper facade
  b.box(-3.72, 3.40, 2.35, -3.38, 6.78, 2.82, PAL.plasterCharc, R_CONC);
  b.box(3.38, 3.40, 2.35, 3.72, 6.78, 2.82, PAL.plasterCharc, R_CONC);
  b.box(-3.72, 6.50, 2.35, 3.72, 6.80, 2.82, PAL.plasterCharc, R_CONC);
  b.box(-3.72, 3.35, 2.35, 3.72, 3.58, 2.82, PAL.concreteLight, R_CONC);
  b.balcony('+Z', -3.25, 3.25, 3.58, 2.35, 0.85, { solidKickH: 0.22, glassRail: true, woodSoffit: true });
  b.window('+Z', -1.45, 3.75, 2.35, 2.95, 2.35, { panes: 3, frameHex: PAL.mullionDark });
  b.window('+Z', 1.85, 3.95, 2.35, 2.15, 2.10, { panes: 2, frameHex: PAL.mullionDark });
  b.door('+Z', 2.25, 0.36, 1.90, 1.05, 2.25, PAL.teakWood);
  b.window('+Z', -1.55, 0.95, 1.90, 2.35, 1.85, { panes: 3, frameHex: PAL.mullionDark });
  // Carport slab canopy
  b.box(dx0 + 0.10, 0.12, 4.15, dx0 + 0.24, 2.95, 4.29, PAL.steelDark, R_STEEL);
  b.monoRoof(dx0 + 0.04, 1.90, dx1 - 0.04, 4.42, 3.08, 2.92, true, PAL.steelDark);
  b.flatRoof(-3.60, -4.2, 3.60, 2.35, 6.65, { parapetH: 0.52, parapetHex: PAL.plasterWhite, copingHex: PAL.plasterCharc });
  b.box(-3.66, 3.38, -4.25, 3.66, 3.56, 2.38, PAL.concreteLight, R_CONC); // full wrap stringcourse band
  b.window('+X', -1.0, 4.10, 3.60, 1.95, 1.65, { panes: 2, frameHex: PAL.mullionDark, hood: true });
  b.window('-X', -1.0, 4.10, -3.60, 1.95, 1.65, { panes: 2, frameHex: PAL.mullionDark, hood: true });
  b.window('-Z', 0.0, 4.15, -4.2, 2.6, 1.55, { panes: 3, frameHex: PAL.mullionDark });
  b.window('-Z', 0.0, 1.15, -4.2, 2.2, 1.45, { panes: 2, frameHex: PAL.mullionDark });
  return b.build();
}

function buildHouseBetawiLimasan() {
  const b = new LotBuilder(8.0, 10.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 2.9, frontYardD: 3.1, fenceHex: PAL.plasterSand, gateHex: PAL.darkWood });
  // Grounded verandah plinth + classic Indonesian pillars
  b.box(-3.65, 0.06, -4.3, 3.65, 0.42, 2.45, PAL.concreteBase, R_CONC);
  b.box(-3.55, 0.42, -4.2, 3.55, 3.45, 1.35, PAL.plasterCream, R_PLAST);
  // Veranda columns & warm pitched porch roof
  for (const px of [-3.30, -0.55, 0.65, 3.30]) {
    b.boxC(px, 0.42, 2.25, 0.26, 2.95, 0.26, PAL.plasterWhite, R_PLAST);
    b.boxC(px, 0.42, 2.25, 0.36, 0.48, 0.36, PAL.plasterStone, R_CONC);
  }
  b.monoRoof(-3.75, 1.30, 3.75, 2.85, 3.55, 2.98, false, PAL.plasterWhite);
  b.door('+Z', 1.95, 0.42, 1.35, 1.15, 2.25, PAL.teakWood);
  b.window('+Z', -1.85, 1.05, 1.35, 2.05, 1.65, { panes: 3, frameHex: PAL.mullionWarm, sill: true });
  // Upper floor slightly inset for classic 2-tier Javanese/Betawi limasan massing!
  b.box(-3.25, 3.45, -3.9, 3.25, 6.05, 1.25, PAL.plasterWarm, R_PLAST);
  b.window('+Z', -1.55, 3.95, 1.25, 1.75, 1.50, { panes: 2, frameHex: PAL.mullionWarm, hood: true });
  b.window('+Z', 1.55, 3.95, 1.25, 1.75, 1.50, { panes: 2, frameHex: PAL.mullionWarm, hood: true });
  // Terracotta Limasan hip roof
  b.hipRoof(-3.25, -3.9, 3.25, 1.25, 6.05, 2.05, { overhang: 0.60, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });
  // Light carport frame
  b.box(dx0 + 0.10, 0.12, 4.10, dx0 + 0.22, 2.80, 4.22, PAL.darkWood, R_WOOD);
  b.monoRoof(dx0 + 0.05, 2.75, dx1 - 0.05, 4.35, 2.95, 2.78, true, PAL.darkWood);
  b.window('-Z', 0.0, 4.05, -3.9, 2.0, 1.35, { panes: 2 });
  return b.build();
}

function buildHouseTumbuh2Lt() {
  // Authentic Jakarta urban infill 2-storey house (rumah tumbuh rapi: full ground floor + partial second storey + terrace)
  const b = new LotBuilder(8.0, 10.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: 1, driveW: 2.9, frontYardD: 2.6, fenceHex: PAL.plasterCream, gateHex: PAL.steelBlue });
  b.box(-3.65, 0.06, -4.4, 3.65, 0.36, 2.35, PAL.concreteBase, R_CONC);
  b.box(-3.60, 0.36, -4.3, 3.60, 3.35, 2.30, PAL.plasterCream, R_PLAST);
  b.door('+Z', -1.95, 0.36, 2.30, 1.00, 2.20, PAL.teakWood);
  b.window('+Z', -0.25, 1.05, 2.30, 1.55, 1.50, { panes: 2, hood: true });
  b.window('+Z', 2.05, 1.05, 2.30, 1.65, 1.50, { panes: 2, hood: true });
  // Second storey covers main block (-3.55..+2.0) leaving right side open roof terrace with railing!
  b.box(-3.55, 3.35, -4.2, 2.15, 6.10, 1.95, PAL.plasterSage, R_PLAST);
  b.window('+Z', -1.85, 3.90, 1.95, 1.85, 1.55, { panes: 2, hood: true });
  b.window('+Z', 0.70, 3.90, 1.95, 1.60, 1.55, { panes: 2 });
  // Open side terrace on +X at y=3.35
  b.box(2.15, 3.35, -4.2, 3.55, 4.25, 2.25, PAL.plasterCream, R_PLAST);
  b.box(2.25, 3.40, -4.05, 3.40, 4.30, 2.10, PAL.paverWarm, R_TILE);
  b.box(2.15, 3.35, 2.15, 3.55, 4.32, 2.28, PAL.steelDark, R_STEEL);
  b.hipRoof(-3.55, -4.2, 2.15, 1.95, 6.10, 1.65, { overhang: 0.48, slate: false, fasciaHex: PAL.plasterWhite });
  b.monoRoof(dx0 + 0.05, 2.30, dx1 - 0.05, 4.45, 3.05, 2.82, true, PAL.steelDark);
  b.window('-Z', -0.7, 4.05, -4.2, 2.0, 1.35, { panes: 2 });
  return b.build();
}

function buildHouseIndustrialRoster() {
  const b = new LotBuilder(8.0, 10.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 3.1, frontYardD: 3.0, fenceHex: PAL.plasterStone, gateHex: PAL.steelDark });
  b.box(-3.60, 0.06, -4.3, 3.60, 0.36, 1.95, PAL.concreteDark, R_CONC);
  // Exposed concrete & warm terracotta brick lower volume
  b.box(-3.55, 0.36, -4.2, 0.55, 3.45, 1.90, PAL.plasterStone, R_CONC);
  b.box(0.55, 0.36, -4.2, 3.55, 3.45, 2.10, PAL.plasterBrick, R_PLAST);
  b.door('+Z', 2.15, 0.36, 2.10, 1.05, 2.25, PAL.darkWood);
  b.window('+Z', -1.55, 1.00, 1.90, 2.25, 1.75, { panes: 3, frameHex: PAL.steelDark });
  // Upper floor dark steel + concrete + signature terracotta roster screen!
  b.box(-3.55, 3.45, -4.2, 3.55, 6.35, 2.05, PAL.plasterStone, R_CONC);
  // 3D Terracotta Roster breeze-block screen panel on right upper bay
  b.box(0.65, 3.55, 2.05, 3.35, 6.15, 2.32, PAL.plasterTerrac, R_PLAST);
  for (let row = 0; row < 4; row++) {
    b.box(0.75, 3.85 + row * 0.58, 2.26, 3.25, 3.98 + row * 0.58, 2.38, PAL.concreteDark, R_CONC);
  }
  b.window('+Z', -1.55, 3.85, 2.05, 2.75, 2.05, { panes: 3, frameHex: PAL.steelDark, hood: true });
  b.balcony('+Z', -3.35, 0.45, 3.50, 2.05, 0.85, { solidKickH: 0.25, railHex: PAL.steelDark });
  b.monoRoof(dx0 + 0.05, 1.90, dx1 - 0.05, 4.40, 3.05, 2.86, true, PAL.steelDark);
  // Modern mono-pitch/gable slate roof
  b.gableRoof(-3.55, -4.2, 3.55, 2.05, 6.35, 1.70, { ridgeAxis: 'X', overhang: 0.45, slate: true, wallHex: PAL.plasterStone, fasciaHex: PAL.steelDark });
  b.window('+X', -1.1, 4.10, 3.55, 1.80, 1.50, { panes: 2, frameHex: PAL.steelDark });
  b.window('-X', -1.1, 4.10, -3.55, 1.80, 1.50, { panes: 2, frameHex: PAL.steelDark });
  b.window('-Z', 0.0, 4.10, -4.2, 2.4, 1.45, { panes: 2, frameHex: PAL.steelDark });
  b.window('-Z', 0.0, 1.10, -4.2, 2.0, 1.40, { panes: 2, frameHex: PAL.steelDark });
  return b.build();
}

function buildHouseCourtyardL() {
  // 9x11 m L-shaped tropical courtyard residence (recessed garden court on front-right!)
  const b = new LotBuilder(9.0, 11.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 3.3, frontYardD: 3.3, fenceHex: PAL.plasterCream, gateHex: PAL.steelBronze });
  b.box(-4.15, 0.06, -4.9, 4.15, 0.36, 2.1, PAL.concreteBase, R_CONC);
  // Rear main bar (-4.8..+0.4) + left projecting living wing (-4.1..+0.2, +0.4..+2.5)
  b.box(-4.10, 0.36, -4.8, 4.10, 3.50, 0.55, PAL.plasterCream, R_PLAST);
  b.box(-4.10, 0.36, 0.55, 0.15, 3.50, 2.45, PAL.plasterWarm, R_PLAST);
  // Courtyard veranda deck in the L-notch (+0.15..+3.8, +0.55..+2.6)
  b.box(0.15, 0.12, 0.55, 3.85, 0.34, 2.60, PAL.paverWarm, R_TILE);
  b.boxC(3.10, 0.34, 1.95, 0.95, 1.05, 0.95, PAL.hedgeBright, R_FABRIC);
  b.door('+Z', 2.05, 0.36, 0.55, 1.35, 2.30, PAL.teakWood);
  b.window('+Z', -2.00, 1.00, 2.45, 2.45, 1.85, { panes: 3, hood: true });
  b.window('+X', 1.45, 1.05, 0.15, 1.35, 1.75, { panes: 2 });
  // Upper floor L-massing
  b.box(-4.05, 3.50, -4.75, 4.05, 6.45, 0.65, PAL.plasterWhite, R_PLAST);
  b.box(-4.05, 3.50, 0.65, 0.25, 6.45, 2.50, PAL.plasterWhite, R_PLAST);
  b.balcony('+Z', 0.35, 3.85, 3.55, 0.65, 1.15, { solidKickH: 0.30, glassRail: true, woodSoffit: true });
  b.window('+Z', -1.95, 3.95, 2.50, 2.55, 1.95, { panes: 3, hood: true });
  b.window('+Z', 2.15, 3.75, 0.65, 2.55, 2.15, { panes: 3 });
  b.woodSlats('+Z', -0.45, 0.15, 3.80, 6.20, 2.50, 0.18, PAL.teakWood, 5);
  // Intersecting twin hip roofs (true architectural L-plan roof!)
  b.hipRoof(-4.05, -4.75, 4.05, 0.65, 6.45, 1.95, { overhang: 0.54, slate: false, fasciaHex: PAL.plasterWhite });
  b.hipRoof(-4.05, -0.40, 0.25, 2.50, 6.45, 1.55, { overhang: 0.48, slate: false, fasciaHex: PAL.plasterWhite });
  b.monoRoof(dx0 + 0.05, 2.45, dx1 - 0.05, 4.95, 3.12, 2.88, true, PAL.steelBronze);
  b.window('-Z', 0.0, 4.15, -4.75, 2.8, 1.45, { panes: 3 });
  return b.build();
}

function buildHouseScandiCompact() {
  const b = new LotBuilder(8.0, 10.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 3.0, frontYardD: 3.0, fenceHex: PAL.plasterWhite, gateHex: PAL.steelDark, hedgeOnly: true });
  b.box(-3.55, 0.06, -4.3, 3.55, 0.36, 1.90, PAL.concreteBase, R_CONC);
  // Asymmetric twin-bay Nordic/Scandi Jakarta townhouse
  b.box(-3.50, 0.36, -4.2, 0.30, 6.20, 1.95, PAL.plasterWhite, R_PLAST);
  b.box(0.30, 0.36, -4.2, 3.50, 5.75, 1.65, PAL.plasterSlate, R_PLAST);
  b.door('+Z', 1.85, 0.36, 1.65, 1.05, 2.25, PAL.cedarWood);
  b.window('+Z', -1.65, 0.95, 1.95, 2.25, 1.90, { panes: 3, frameHex: PAL.steelDark });
  b.window('+Z', -1.65, 3.85, 1.95, 2.35, 1.90, { panes: 3, frameHex: PAL.steelDark, hood: true });
  b.window('+Z', 1.90, 3.70, 1.65, 1.85, 1.60, { panes: 2, frameHex: PAL.steelDark });
  b.box(0.30, 3.20, 1.65, 3.50, 3.42, 2.45, PAL.steelDark, R_STEEL); // crisp porch visor
  b.gableRoof(-3.50, -4.2, 0.30, 1.95, 6.20, 2.05, { ridgeAxis: 'Z', overhang: 0.42, slate: true, wallHex: PAL.plasterWhite, fasciaHex: PAL.steelDark });
  b.flatRoof(0.30, -4.2, 3.50, 1.65, 5.75, { parapetH: 0.45, parapetHex: PAL.plasterSlate, addMech: false });
  b.monoRoof(dx0 + 0.06, 1.95, dx1 - 0.06, 4.40, 3.05, 2.86, true, PAL.steelDark);
  b.window('+X', -1.2, 3.85, 3.50, 1.65, 1.45, { panes: 2, frameHex: PAL.steelDark });
  b.window('-X', -1.2, 3.95, -3.50, 1.85, 1.55, { panes: 2, frameHex: PAL.steelDark });
  b.window('-Z', -1.4, 4.00, -4.2, 2.0, 1.45, { panes: 2, frameHex: PAL.steelDark });
  b.window('-Z', 1.8, 3.80, -4.2, 1.6, 1.35, { panes: 2, frameHex: PAL.steelDark });
  return b.build();
}

function buildHouseVillaMenteng() {
  // 12x12 m Heritage/Neoclassical Menteng & Kebayoran Estate Villa
  const b = new LotBuilder(12.0, 12.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 3.9, frontYardD: 3.6, fenceHex: PAL.plasterCream, gateHex: PAL.steelDark });
  // Elevated stone podium & grand entry porte-cochere
  b.box(-5.35, 0.06, -5.2, 5.35, 0.48, 2.35, PAL.concreteLight, R_CONC);
  b.box(-5.25, 0.48, -5.1, 5.25, 3.95, 2.20, PAL.plasterCream, R_PLAST);
  // Classical pilaster rhythm + grand front portico
  for (const px of [-5.10, -2.10, 2.10, 5.10]) {
    b.boxC(px, 0.48, 2.25, 0.42, 3.45, 0.24, PAL.plasterWhite, R_PLAST);
  }
  // Portico columns
  b.box(-1.65, 0.08, 2.20, 1.65, 0.48, 3.65, PAL.paverWarm, R_TILE);
  for (const px of [-1.40, 1.40]) {
    b.boxC(px, 0.48, 3.45, 0.36, 3.35, 0.36, PAL.plasterWhite, R_PLAST);
    b.boxC(px, 0.48, 3.45, 0.50, 0.45, 0.50, PAL.concreteLight, R_CONC);
  }
  b.box(-1.80, 3.80, 2.15, 1.80, 4.25, 3.78, PAL.plasterWhite, R_CONC); // portico entablature
  b.balcony('+Z', -1.65, 1.65, 4.25, 2.20, 1.45, { solidKickH: 0.42, railHex: PAL.steelDark });
  b.door('+Z', 0.0, 0.48, 2.20, 1.55, 2.55, PAL.darkWood);
  b.window('+Z', -3.60, 1.15, 2.20, 2.15, 2.05, { panes: 3, frameHex: PAL.mullionLight, transom: true, hood: true });
  b.window('+Z', 3.60, 1.15, 2.20, 2.15, 2.05, { panes: 3, frameHex: PAL.mullionLight, transom: true, hood: true });
  // Second floor piano nobile
  b.box(-5.15, 3.95, -5.0, 5.15, 7.25, 2.15, PAL.plasterWhite, R_PLAST);
  b.box(-5.32, 3.82, -5.15, 5.32, 4.10, 2.34, PAL.concreteLight, R_CONC); // cornice stringcourse
  b.window('+Z', 0.0, 4.35, 2.15, 2.10, 2.25, { panes: 3, frameHex: PAL.mullionLight, transom: true });
  b.window('+Z', -3.60, 4.50, 2.15, 2.05, 1.95, { panes: 3, frameHex: PAL.mullionLight, hood: true });
  b.window('+Z', 3.60, 4.50, 2.15, 2.05, 1.95, { panes: 3, frameHex: PAL.mullionLight, hood: true });
  b.window('+X', -1.4, 4.50, 5.15, 2.2, 1.7, { panes: 3, frameHex: PAL.mullionLight });
  b.window('-X', -1.4, 4.50, -5.15, 2.2, 1.7, { panes: 3, frameHex: PAL.mullionLight });
  b.window('-Z', 0.0, 4.50, -5.0, 3.2, 1.7, { panes: 4, frameHex: PAL.mullionLight });
  // Grand double-pitch terracotta hip roof
  b.hipRoof(-5.15, -5.0, 5.15, 2.15, 7.25, 2.45, { overhang: 0.65, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });
  // Carport pergola
  b.monoRoof(dx0 + 0.08, 2.20, dx1 - 0.08, 5.35, 3.25, 3.00, true, PAL.steelDark);
  return b.build();
}

function buildHouseVillaKontemp() {
  // 12x12 m Contemporary Tropical Luxury Villa (cantilevered stone + teak soffit + panoramic glazing)
  const b = new LotBuilder(12.0, 12.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: 1, driveW: 3.9, frontYardD: 3.5, fenceHex: PAL.plasterCharc, gateHex: PAL.steelDark });
  b.box(-5.30, 0.06, -5.2, 5.30, 0.42, 2.40, PAL.concreteDark, R_CONC);
  b.box(-5.20, 0.42, -5.1, 5.20, 3.85, 2.10, PAL.plasterSand, R_PLAST);
  b.box(-5.20, 0.42, 2.10, -1.65, 3.85, 2.65, PAL.plasterStone, R_CONC); // stone feature wall
  b.door('+Z', 0.15, 0.42, 2.10, 1.45, 2.45, PAL.teakWood);
  b.window('+Z', -3.45, 0.85, 2.65, 2.60, 2.40, { panes: 3, frameHex: PAL.steelDark });
  b.window('+Z', 3.15, 0.85, 2.10, 2.95, 2.40, { panes: 3, frameHex: PAL.steelDark });
  // Deep cantilevered upper slab with warm teak soffit & panoramic ribbon window
  b.box(-5.35, 3.85, -5.0, 5.35, 7.35, 2.85, PAL.plasterWhite, R_PLAST);
  b.box(-5.45, 3.72, 2.00, 5.45, 3.94, 3.05, PAL.teakWood, R_WOOD);
  b.balcony('+Z', -4.95, 1.85, 3.94, 2.85, 0.95, { solidKickH: 0.18, glassRail: true, woodSoffit: true });
  b.window('+Z', -1.80, 4.10, 2.85, 5.40, 2.45, { panes: 5, frameHex: PAL.steelDark });
  b.woodSlats('+Z', 2.05, 4.95, 4.10, 7.05, 2.85, 0.22, PAL.teakWood, 9);
  b.flatRoof(-5.35, -5.0, 5.35, 2.85, 7.35, { parapetH: 0.62, parapetHex: PAL.plasterWhite, copingHex: PAL.steelDark });
  b.monoRoof(dx0 + 0.08, 2.10, dx1 - 0.08, 5.35, 3.25, 3.05, true, PAL.steelDark);
  b.window('-Z', 0.0, 4.30, -5.0, 4.2, 1.8, { panes: 4, frameHex: PAL.steelDark });
  return b.build();
}

function buildCornerHouseTropis() {
  // 10x10 m Corner / Hook Tropical Residence: ACTIVE 2-FACADE architecture on BOTH +Z and +X!
  const b = new LotBuilder(10.0, 10.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 3.3, frontYardD: 3.0, fenceHex: PAL.plasterWarm, gateHex: PAL.steelDark, isCorner: true });
  b.box(-4.45, 0.06, -4.3, 3.35, 0.36, 2.05, PAL.concreteBase, R_CONC);
  b.box(-4.40, 0.36, -4.2, 3.30, 3.45, 2.00, PAL.plasterCream, R_PLAST);
  // Primary street (+Z) facade
  b.door('+Z', 1.45, 0.36, 2.00, 1.15, 2.25, PAL.teakWood);
  b.window('+Z', -2.10, 1.00, 2.00, 2.25, 1.75, { panes: 3, hood: true });
  // Secondary corner street (+X) facade (equally articulated!)
  b.window('+X', -1.85, 1.00, 3.30, 2.35, 1.75, { panes: 3, hood: true });
  b.window('+X', 0.85, 1.00, 3.30, 1.35, 1.75, { panes: 2 });
  // Upper floor with wrap-around L-corner balcony overlooking the intersection!
  b.box(-4.35, 3.45, -4.15, 3.35, 6.45, 2.05, PAL.plasterWhite, R_PLAST);
  b.balcony('+Z', -0.45, 3.35, 3.50, 2.05, 0.95, { solidKickH: 0.28, glassRail: true, woodSoffit: true });
  b.balcony('+X', -1.45, 2.95, 3.50, 3.35, 0.95, { solidKickH: 0.28, glassRail: true, woodSoffit: true });
  b.window('+Z', 1.45, 3.70, 2.05, 2.45, 2.15, { panes: 3 });
  b.window('+Z', -2.35, 4.05, 2.05, 1.95, 1.65, { panes: 2, hood: true });
  b.window('+X', -1.55, 3.95, 3.35, 2.45, 1.85, { panes: 3, hood: true });
  b.woodSlats('+X', 0.35, 1.55, 3.75, 6.15, 3.35, 0.18, PAL.teakWood, 6);
  // Prominent hip roof spanning corner massing
  b.hipRoof(-4.35, -4.15, 3.35, 2.05, 6.45, 2.05, { overhang: 0.56, slate: false, fasciaHex: PAL.plasterWhite });
  b.monoRoof(dx0 + 0.06, 2.00, dx1 - 0.06, 4.40, 3.10, 2.88, true, PAL.steelDark);
  return b.build();
}

function buildCornerHouseModern() {
  // 10x10 m Corner / Hook Modernist Box Residence with wrap-around corner glazing & teak louvers
  const b = new LotBuilder(10.0, 10.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 3.3, frontYardD: 3.0, fenceHex: PAL.plasterStone, gateHex: PAL.steelDark, isCorner: true });
  b.box(-4.40, 0.06, -4.25, 3.35, 0.36, 2.05, PAL.concreteDark, R_CONC);
  b.box(-4.35, 0.36, -4.20, 3.30, 3.50, 2.00, PAL.plasterSand, R_PLAST);
  b.door('+Z', 1.35, 0.36, 2.00, 1.15, 2.25, PAL.darkWood);
  b.window('+Z', -2.05, 0.95, 2.00, 2.35, 1.85, { panes: 3, frameHex: PAL.steelDark });
  b.window('+X', -1.20, 0.95, 3.30, 3.10, 1.85, { panes: 4, frameHex: PAL.steelDark });
  // Bold cantilevered upper frame wrapping both +Z and +X
  b.box(-4.35, 3.50, -4.20, 3.55, 6.75, 2.35, PAL.plasterWhite, R_PLAST);
  b.box(-4.45, 3.42, 2.25, 3.70, 3.64, 2.55, PAL.plasterCharc, R_CONC);
  b.box(3.45, 3.42, -4.30, 3.70, 3.64, 2.55, PAL.plasterCharc, R_CONC);
  b.window('+Z', 0.95, 3.85, 2.35, 3.65, 2.25, { panes: 4, frameHex: PAL.steelDark });
  b.woodSlats('+Z', -3.75, -1.55, 3.85, 6.45, 2.35, 0.20, PAL.teakWood, 8);
  b.window('+X', -0.95, 3.85, 3.55, 3.95, 2.25, { panes: 4, frameHex: PAL.steelDark });
  b.balcony('+Z', -0.95, 3.45, 3.64, 2.35, 0.85, { solidKickH: 0.20, glassRail: true });
  b.flatRoof(-4.35, -4.20, 3.55, 2.35, 6.75, { parapetH: 0.56, parapetHex: PAL.plasterWhite, copingHex: PAL.plasterCharc });
  b.monoRoof(dx0 + 0.06, 2.00, dx1 - 0.06, 4.40, 3.10, 2.90, true, PAL.steelDark);
  return b.build();
}

function buildRukoModernAcp3lt() {
  // 6x12 m Modern 3-Storey Jakarta Ruko with deep 4.6 m forecourt (perpendicular car + 2 moto bays), framed lightbox & side blade sign!
  const b = new LotBuilder(6.0, 12.0);
  const { zFac } = b.rukoBase(4.6, false);
  b.box(-2.94, 0.08, -5.65, 2.94, 10.65, zFac, PAL.plasterWhite, R_PLAST);
  b.box(-2.94, 0.30, zFac - 0.04, -2.54, 3.85, zFac + 0.38, PAL.plasterCharc, R_CONC);
  b.box(2.54, 0.30, zFac - 0.04, 2.94, 3.85, zFac + 0.38, PAL.plasterCharc, R_CONC);
  b.box(-2.94, 3.45, zFac, 2.94, 4.28, zFac + 0.56, PAL.acpNavy, R_STEEL);
  b.signLightbox(0.0, 3.52, zFac + 0.42, 4.20, 0.68, { frameHex: PAL.steelSilver, trimHex: PAL.steelDark, depth: 0.16, registerSign: false });
  b.bladeSign(2.85, 4.55, zFac + 0.45, 0.82, 1.15, PAL.acpNavy, 1);
  b.window('+Z', 0.0, 0.42, zFac, 4.85, 2.90, { panes: 4, frameHex: PAL.steelDark, sill: false });
  b.box(-2.94, 4.28, zFac, -2.55, 10.85, zFac + 0.48, PAL.acpCool, R_STEEL);
  b.box(2.55, 4.28, zFac, 2.94, 10.85, zFac + 0.48, PAL.acpCool, R_STEEL);
  b.box(-2.94, 10.35, zFac, 2.94, 10.95, zFac + 0.52, PAL.acpNavy, R_STEEL);
  b.window('+Z', 0.0, 4.65, zFac, 4.75, 2.15, { panes: 4, frameHex: PAL.steelDark, hood: true });
  b.box(-2.60, 7.05, zFac, 2.60, 7.60, zFac + 0.28, PAL.acpWarm, R_STEEL);
  b.window('+Z', 0.0, 7.75, zFac, 4.75, 2.15, { panes: 4, frameHex: PAL.steelDark, hood: true });
  b.flatRoof(-2.94, -5.65, 2.94, zFac, 10.65, { parapetH: 0.55, parapetHex: PAL.plasterWhite, copingHex: PAL.steelDark });
  b.window('-Z', 0.0, 4.85, -5.65, 3.2, 1.55, { panes: 3, frameHex: PAL.steelDark });
  b.window('-Z', 0.0, 7.85, -5.65, 3.2, 1.55, { panes: 3, frameHex: PAL.steelDark });
  return b.build();
}

function buildRukoRetro2lt() {
  // 6x12 m Classic Jakarta 2-Storey Shophouse (deep 4.6 m forecourt, kaki lima awning, blade sign, pitched terracotta roof)
  const b = new LotBuilder(6.0, 12.0);
  const { zFac } = b.rukoBase(4.6, false);
  b.box(-2.94, 0.08, -5.65, 2.94, 7.15, zFac, PAL.plasterCream, R_PLAST);
  b.box(-2.94, 0.30, zFac, -2.56, 3.60, zFac + 1.05, PAL.plasterWarm, R_PLAST);
  b.box(2.56, 0.30, zFac, 2.94, 3.60, zFac + 1.05, PAL.plasterWarm, R_PLAST);
  b.window('+Z', 0.0, 0.42, zFac, 4.80, 2.75, { panes: 4, frameHex: PAL.mullionWarm, sill: false });
  b.box(-2.85, 3.25, zFac, 2.85, 3.58, zFac + 1.25, PAL.awningTerrac, R_FABRIC);
  b.bladeSign(-2.85, 4.25, zFac + 0.45, 0.78, 1.05, PAL.awningTerrac, -1);
  b.balcony('+Z', -2.70, 2.70, 3.72, zFac, 0.88, { solidKickH: 0.42, railHex: PAL.steelBronze });
  b.window('+Z', -1.55, 4.35, zFac, 1.35, 1.95, { panes: 2, frameHex: PAL.mullionWarm, hood: true });
  b.window('+Z', 0.0, 4.35, zFac, 1.35, 1.95, { panes: 2, frameHex: PAL.mullionWarm, hood: true });
  b.window('+Z', 1.55, 4.35, zFac, 1.35, 1.95, { panes: 2, frameHex: PAL.mullionWarm, hood: true });
  b.hipRoof(-2.94, -5.65, 2.94, zFac, 7.15, 1.65, { overhang: 0.45, slate: false, fasciaHex: PAL.plasterCream });
  b.window('-Z', 0.0, 4.35, -5.65, 2.8, 1.50, { panes: 3, frameHex: PAL.mullionWarm });
  b.window('-Z', 0.0, 1.25, -5.65, 2.4, 1.40, { panes: 2, frameHex: PAL.mullionWarm });
  return b.build();
}

function buildRukoCafeGlass3lt() {
  // 6x12 m Boutique Cafe 3-Storey Ruko (deep 4.6 m forecourt, timber canopy, outdoor bistro terrace, blade sign)
  const b = new LotBuilder(6.0, 12.0);
  const { zFac } = b.rukoBase(4.6, false);
  b.box(-2.94, 0.08, -5.65, 2.94, 10.35, zFac, PAL.plasterWarm, R_PLAST);
  b.window('+Z', 0.0, 0.38, zFac, 5.15, 3.10, { panes: 4, frameHex: PAL.steelDark, sill: false });
  b.box(-2.92, 3.48, zFac, 2.92, 3.75, zFac + 1.30, PAL.steelDark, R_STEEL);
  b.box(-2.82, 3.42, zFac + 0.05, 2.82, 3.50, zFac + 1.22, PAL.teakWood, R_WOOD);
  b.bladeSign(2.85, 4.35, zFac + 0.45, 0.78, 1.05, PAL.steelDark, 1);
  b.balcony('+Z', -2.75, 2.75, 3.80, zFac, 0.85, { solidKickH: 0.30, glassRail: true, railHex: PAL.steelDark });
  b.box(-2.60, 3.85, zFac + 0.35, 2.60, 4.25, zFac + 0.72, PAL.hedgeMid, R_FABRIC);
  b.window('+Z', 0.0, 4.15, zFac, 4.95, 2.55, { panes: 4, frameHex: PAL.steelDark });
  b.window('+Z', -0.95, 7.35, zFac, 3.15, 2.25, { panes: 3, frameHex: PAL.steelDark });
  b.woodSlats('+Z', 0.85, 2.65, 7.25, 9.85, zFac, 0.22, PAL.teakWood, 7);
  b.flatRoof(-2.94, -5.65, 2.94, zFac, 10.35, { parapetH: 0.50, parapetHex: PAL.plasterCharc, copingHex: PAL.steelDark });
  b.window('-Z', 0.0, 4.60, -5.65, 3.0, 1.55, { panes: 3, frameHex: PAL.steelDark });
  b.window('-Z', 0.0, 7.60, -5.65, 3.0, 1.55, { panes: 3, frameHex: PAL.steelDark });
  return b.build();
}

function buildRukoKlinik3lt() {
  // 6x12 m Architectural Clinic / Office 3-Storey Ruko (deep 4.6 m forecourt, framed lightbox, teal vertical fins)
  const b = new LotBuilder(6.0, 12.0);
  const { zFac } = b.rukoBase(4.6, false);
  b.box(-2.94, 0.08, -5.65, 2.94, 10.50, zFac, PAL.plasterWhite, R_PLAST);
  b.box(-2.94, 3.40, zFac, 2.94, 4.18, zFac + 0.44, PAL.acpTeal, R_STEEL);
  b.signLightbox(0.0, 3.48, zFac + 0.36, 4.10, 0.64, { frameHex: PAL.plasterWhite, trimHex: PAL.acpTeal, depth: 0.14, registerSign: false });
  b.window('+Z', 0.0, 0.40, zFac, 4.90, 2.90, { panes: 4, frameHex: PAL.mullionLight, sill: false });
  for (const fx of [-2.70, -1.35, 0.0, 1.35, 2.70]) {
    b.box(fx - 0.09, 4.18, zFac, fx + 0.09, 10.60, zFac + 0.38, PAL.plasterWhite, R_CONC);
  }
  b.window('+Z', 0.0, 4.55, zFac, 5.10, 2.25, { panes: 4, frameHex: PAL.mullionLight });
  b.window('+Z', 0.0, 7.55, zFac, 5.10, 2.25, { panes: 4, frameHex: PAL.mullionLight });
  b.box(-2.94, 7.05, zFac, 2.94, 7.45, zFac + 0.34, PAL.acpTeal, R_STEEL);
  b.flatRoof(-2.94, -5.65, 2.94, zFac, 10.50, { parapetH: 0.55, parapetHex: PAL.plasterWhite, copingHex: PAL.acpTeal });
  b.window('-Z', 0.0, 4.80, -5.65, 3.1, 1.55, { panes: 3, frameHex: PAL.mullionLight });
  b.window('-Z', 0.0, 7.75, -5.65, 3.1, 1.55, { panes: 3, frameHex: PAL.mullionLight });
  return b.build();
}

function buildRukoDouble3lt() {
  // 12x14.5 m Double-Bay Commercial Shophouse Plaza (deep 6.0 m parking plaza: 3 perpendicular car stalls + 3 moto stalls, kanstin curb cut, framed lightboxes & blade sign!)
  const b = new LotBuilder(12.0, 14.5);
  const { zFac } = b.rukoBase(6.0, false);
  b.box(-5.90, 0.08, -6.85, 5.90, 10.70, zFac, PAL.plasterCream, R_PLAST);
  for (const px of [-5.70, 0.0, 5.70]) {
    b.boxC(px, 0.32, zFac + 0.22, 0.52, 10.50, 0.52, PAL.concreteLight, R_CONC);
  }
  b.window('+Z', -2.85, 0.42, zFac, 4.95, 2.95, { panes: 4, frameHex: PAL.steelDark, sill: false });
  b.window('+Z', 2.85, 0.42, zFac, 4.95, 2.95, { panes: 4, frameHex: PAL.steelDark, sill: false });
  b.box(-5.92, 3.45, zFac, 5.92, 4.30, zFac + 0.85, PAL.acpOlive, R_STEEL);
  b.signLightbox(-2.85, 3.52, zFac + 0.72, 4.10, 0.70, { frameHex: PAL.plasterWhite, trimHex: PAL.steelDark, depth: 0.16, registerSign: false,text:'KOPI' });
  b.signLightbox(2.85,  3.52, zFac + 0.72, 4.10, 0.70, { frameHex: PAL.plasterWhite, trimHex: PAL.steelDark, depth: 0.16, registerSign: false,text:'BAKMI' });
  b.bladeSign(5.85, 4.75, zFac + 0.55, 0.90, 1.25, PAL.acpOlive, 1);
  b.window('+Z', -2.85, 4.65, zFac, 4.95, 2.15, { panes: 4, frameHex: PAL.steelDark, hood: true });
  b.window('+Z', 2.85, 4.65, zFac, 4.95, 2.15, { panes: 4, frameHex: PAL.steelDark, hood: true });
  b.window('+Z', -2.85, 7.65, zFac, 4.95, 2.15, { panes: 4, frameHex: PAL.steelDark, hood: true });
  b.window('+Z', 2.85, 7.65, zFac, 4.95, 2.15, { panes: 4, frameHex: PAL.steelDark, hood: true });
  b.box(-5.92, 7.05, zFac, 5.92, 7.50, zFac + 0.34, PAL.acpWarm, R_STEEL);
  b.box(-5.94, 10.35, zFac, 5.94, 10.95, zFac + 0.56, PAL.plasterCharc, R_CONC);
  b.flatRoof(-5.90, -6.85, 5.90, zFac, 10.70, { parapetH: 0.60, parapetHex: PAL.plasterCream, copingHex: PAL.plasterCharc });
  b.window('-Z', 0.0, 5.2, -6.85, 5.2, 1.6, { panes: 4 });
  return b.build();
}

function buildRukoMidrise4lt() {
  // 12x14.5 m 4-Storey Boutique Commercial Plaza (deep 6.0 m parking plaza: 3 perpendicular cars + 3 motos, cantilevered canopy & lobby podium)
  const b = new LotBuilder(12.0, 14.5);
  const { zFac } = b.rukoBase(6.0, false);
  b.box(-5.85, 0.08, -6.80, 5.85, 13.65, zFac, PAL.plasterWhite, R_PLAST);
  b.box(-5.88, 0.32, zFac - 0.05, 5.88, 4.15, zFac + 0.25, PAL.plasterStone, R_CONC);
  b.window('+Z', 0.0, 0.42, zFac + 0.25, 9.80, 3.25, { panes: 4, frameHex: PAL.steelDark, sill: false });
  b.box(-4.60, 3.72, zFac + 0.25, 4.60, 4.02, zFac + 1.65, PAL.steelDark, R_STEEL);
  b.signLightbox(0.0, 3.92, zFac + 1.50, 5.20, 0.72, { frameHex: PAL.steelSilver, trimHex: PAL.acpNavy, depth: 0.16, registerSign: false });
  for (let fl = 0; fl < 3; fl++) {
    const yf = 4.45 + fl * 3.05;
    b.window('+Z', 0.0, yf, zFac, 10.40, 2.25, { panes: 4, frameHex: PAL.steelDark });
    b.box(-5.90, yf - 0.36, zFac, 5.90, yf, zFac + 0.34, PAL.acpCool, R_CONC);
  }
  for (const fx of [-5.65, -2.85, 0.0, 2.85, 5.65]) {
    b.box(fx - 0.14, 4.15, zFac, fx + 0.14, 13.85, zFac + 0.42, PAL.plasterWhite, R_CONC);
  }
  b.box(-5.95, 13.45, zFac, 5.95, 14.05, zFac + 0.56, PAL.acpNavy, R_STEEL);
  b.flatRoof(-5.85, -6.80, 5.85, zFac, 13.65, { parapetH: 0.65, parapetHex: PAL.plasterWhite, copingHex: PAL.acpNavy });
  b.window('-Z', 0.0, 7.2, -6.80, 6.0, 1.8, { panes: 4 });
  return b.build();
}

function buildCornerRuko3lt() {
  // 10x12 m Corner / Hook 3-Storey Commercial Ruko with 2 active wrap-around facades (+Z & +X)!
  const b = new LotBuilder(10.0, 12.0);
  const { zFac } = b.rukoBase(3.0, true);
  const xFac = 3.55; // leaves 1.45 m active pedestrian arcade on +X corner street!
  b.box(-4.85, 0.08, -5.65, xFac, 10.70, zFac, PAL.plasterWhite, R_PLAST);
  // Wrap-around ground-floor fascia & shopfronts on BOTH +Z and +X!
  b.box(-4.88, 3.45, zFac, xFac + 0.42, 4.25, zFac + 0.42, PAL.acpNavy, R_STEEL);
  b.box(xFac, 3.45, -5.65, xFac + 0.42, 4.25, zFac + 0.42, PAL.acpNavy, R_STEEL);
  b.window('+Z', -0.65, 0.42, zFac, 7.20, 2.90, { panes: 6, frameHex: PAL.steelDark, sill: false });
  b.window('+X', -1.25, 0.42, xFac, 7.20, 2.90, { panes: 6, frameHex: PAL.steelDark, sill: false });
  // Corner landmark vertical fin pier at (+xFac, +zFac)
  b.box(xFac - 0.35, 0.28, zFac - 0.35, xFac + 0.36, 11.15, zFac + 0.36, PAL.plasterCharc, R_CONC);
  // Floor 2 & 3 wrap-around glazing
  for (const yf of [4.65, 7.70]) {
    b.window('+Z', -0.75, yf, zFac, 7.10, 2.15, { panes: 6, frameHex: PAL.steelDark, hood: true });
    b.window('+X', -1.35, yf, xFac, 7.10, 2.15, { panes: 6, frameHex: PAL.steelDark, hood: true });
  }
  b.box(-4.88, 10.45, zFac, xFac + 0.44, 11.00, zFac + 0.44, PAL.acpCool, R_STEEL);
  b.box(xFac, 10.45, -5.65, xFac + 0.44, 11.00, zFac + 0.44, PAL.acpCool, R_STEEL);
  b.flatRoof(-4.85, -5.65, xFac, zFac, 10.70, { parapetH: 0.55, parapetHex: PAL.plasterWhite, copingHex: PAL.plasterCharc });
  b.window('-Z', -0.65, 4.75, -5.65, 3.8, 1.65, { panes: 3, frameHex: PAL.steelDark });
  b.window('-Z', -0.65, 7.80, -5.65, 3.8, 1.65, { panes: 3, frameHex: PAL.steelDark });
  return b.build();
}

function buildCornerRukoCafe2lt() {
  // 10x12 m Corner / Hook 2-Storey Boutique Cafe & Bakery with pitched roof + wrap-around terrace!
  const b = new LotBuilder(10.0, 12.0);
  const { zFac } = b.rukoBase(3.0, true);
  const xFac = 3.55;
  b.box(-4.85, 0.08, -5.60, xFac, 7.20, zFac, PAL.plasterWarm, R_PLAST);
  b.window('+Z', -0.65, 0.40, zFac, 7.10, 2.95, { panes: 6, frameHex: PAL.steelBronze, sill: false });
  b.window('+X', -1.25, 0.40, xFac, 7.10, 2.95, { panes: 6, frameHex: PAL.steelBronze, sill: false });
  // Wrap-around forest-green café awning
  b.box(-4.75, 3.30, zFac, xFac + 1.05, 3.60, zFac + 1.05, PAL.awningForest, R_FABRIC);
  b.box(xFac, 3.30, -5.50, xFac + 1.05, 3.60, zFac + 1.05, PAL.awningForest, R_FABRIC);
  // Floor 2 terrace balconies & tall café windows on both street faces
  b.balcony('+Z', -4.55, xFac - 0.15, 3.72, zFac, 0.85, { solidKickH: 0.30, railHex: PAL.steelBronze, woodSoffit: true });
  b.balcony('+X', -5.25, zFac - 0.15, 3.72, xFac, 0.85, { solidKickH: 0.30, railHex: PAL.steelBronze, woodSoffit: true });
  b.window('+Z', -0.70, 4.15, zFac, 6.80, 2.20, { panes: 5, frameHex: PAL.steelBronze });
  b.window('+X', -1.30, 4.15, xFac, 6.80, 2.20, { panes: 5, frameHex: PAL.steelBronze });
  b.hipRoof(-4.85, -5.60, xFac, zFac, 7.20, 1.85, { overhang: 0.56, slate: false, fasciaHex: PAL.plasterCream, soffitHex: PAL.teakWood });
  b.window('-Z', -0.65, 4.25, -5.60, 3.6, 1.65, { panes: 3, frameHex: PAL.steelBronze });
  return b.build();
}

function buildPocketPark6x6() {
  // 6x6 m Clean Neighborhood Micro-Green / Pocket Park Plaza (replaces leftover triangular/tight gaps!)
  const b = new LotBuilder(6.0, 6.0);
  b.box(-3.0, -0.18, -3.0, 3.0, 0.08, 3.0, PAL.concreteBase, R_CONC, true);
  // Crisp stone perimeter curb + paved diagonal plaza + lush emerald lawn bed
  b.box(-2.90, 0.08, -2.90, 2.90, 0.14, 2.90, PAL.paverWarm, R_CONC);
  b.box(-2.35, 0.14, -2.35, 2.35, 0.36, 1.45, PAL.concreteLight, R_CONC);
  b.box(-2.20, 0.36, -2.20, 2.20, 0.42, 1.30, PAL.lawnGreen, R_FABRIC);
  // Sculpted tropical hedge islands & ornamental central shrub
  b.box(-2.05, 0.42, -2.05, -0.45, 0.96, -0.55, PAL.hedgeMid, R_FABRIC);
  b.box(0.45, 0.42, -2.05, 2.05, 0.92, -0.55, PAL.hedgeDark, R_FABRIC);
  b.boxC(0.0, 0.42, -0.65, 1.15, 1.28, 1.15, PAL.hedgeBright, R_FABRIC);
  // Two sleek timber park benches facing the street (+Z)
  b.box(-1.85, 0.14, 1.75, -0.35, 0.54, 2.25, PAL.teakWood, R_WOOD);
  b.box(0.35, 0.14, 1.75, 1.85, 0.54, 2.25, PAL.teakWood, R_WOOD);
  return b.build();
}

/* ============================================================================
   6 COMPACT JAKARTA INFILL MODULAR ASSETS (Kebon Kacang / Tanah Abang / Gang Fit!)
   ============================================================================ */

function buildHousePetakTropis6x8() {
  // 6x8 m Compact 2-Storey Jakarta Townhouse (fits tight 16-18 m back-to-back residential blocks!)
  const b = new LotBuilder(6.0, 8.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 2.55, frontYardD: 2.15, fenceHex: PAL.plasterWarm, gateHex: PAL.steelDark });
  b.box(-2.78, 0.06, -3.62, 2.78, 0.34, 1.85, PAL.concreteDark, R_CONC);
  b.box(-2.74, 0.34, -3.55, 2.74, 3.28, 1.80, PAL.plasterCream, R_PLAST);
  b.door('+Z', 1.55, 0.34, 1.80, 0.96, 2.15, PAL.teakWood);
  b.window('+Z', -1.25, 1.00, 1.80, 1.65, 1.50, { panes: 2, hood: true, frameHex: PAL.mullionDark });
  // Upper cantilevered volume with warm balcony + AC condenser
  b.box(-2.76, 3.28, -3.50, 2.76, 6.08, 2.02, PAL.plasterWhite, R_PLAST);
  b.box(-2.82, 3.16, 1.72, 2.82, 3.36, 2.14, PAL.concreteLight, R_CONC);
  b.balcony('+Z', -2.55, 0.45, 3.32, 2.02, 0.78, { solidKickH: 0.26, glassRail: true, woodSoffit: true });
  b.window('+Z', -1.05, 3.55, 2.02, 2.15, 1.95, { panes: 2, frameHex: PAL.mullionDark });
  b.window('+Z', 1.60, 3.92, 2.02, 1.35, 1.45, { panes: 2, hood: true });
  b.woodSlats('+Z', 0.45, 0.88, 3.52, 5.85, 2.02, 0.14, PAL.teakWood, 4);
  b.acUnit('+Z', 1.65, 3.36, 2.02);
  b.monoRoof(dx0 + 0.05, 1.80, dx1 - 0.05, 3.68, 2.96, 2.74, true, PAL.steelDark);
  b.hipRoof(-2.76, -3.50, 2.76, 2.02, 6.08, 1.55, { overhang: 0.42, slate: false, fasciaHex: PAL.plasterWhite });
  b.window('+X', -0.95, 3.85, 2.76, 1.45, 1.35, { panes: 2, hood: true });
  b.window('-X', -0.95, 3.85, -2.76, 1.45, 1.35, { panes: 2, hood: true });
  b.window('-Z', 0.0, 3.85, -3.50, 1.85, 1.35, { panes: 2 });
  return b.build();
}

function buildHouseKostJakarta6x8() {
  // 6x8 m Modern Jakarta 2.5-Storey Rumah Kost / Co-Living (roster breeze screen + shaded corridor + slate gable!)
  const b = new LotBuilder(6.0, 8.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: 1, driveW: 2.55, frontYardD: 2.05, fenceHex: PAL.plasterStone, gateHex: PAL.steelDark });
  b.box(-2.80, 0.06, -3.65, 2.80, 0.34, 1.95, PAL.concreteDark, R_CONC);
  b.box(-2.76, 0.34, -3.60, 2.76, 3.25, 1.90, PAL.plasterSand, R_PLAST);
  b.door('+Z', -1.65, 0.34, 1.90, 0.98, 2.15, PAL.darkWood);
  b.window('+Z', 0.95, 1.00, 1.90, 2.05, 1.55, { panes: 3, frameHex: PAL.steelDark });
  // Floors 2 & 3 compact kost rooms with terracotta roster ventilation screen + twin AC units
  b.box(-2.76, 3.25, -3.60, 2.76, 6.20, 1.95, PAL.plasterWhite, R_PLAST);
  b.box(0.55, 3.40, 1.95, 2.60, 6.02, 2.18, PAL.plasterTerrac, R_PLAST);
  for (let row = 0; row < 4; row++) {
    b.box(0.65, 3.68 + row * 0.56, 2.12, 2.50, 3.80 + row * 0.56, 2.24, PAL.concreteDark, R_CONC);
  }
  b.window('+Z', -1.25, 3.72, 1.95, 2.15, 1.75, { panes: 2, frameHex: PAL.steelDark, hood: true });
  b.balcony('+Z', -2.62, 0.40, 3.30, 1.95, 0.72, { solidKickH: 0.24, railHex: PAL.steelDark });
  b.acUnit('+Z', -2.15, 3.38, 1.95);
  b.acUnit('+Z', -0.25, 3.38, 1.95);
  b.monoRoof(dx0 + 0.05, 1.90, dx1 - 0.05, 3.70, 2.95, 2.76, true, PAL.steelDark);
  b.gableRoof(-2.76, -3.60, 2.76, 1.95, 6.20, 1.65, { ridgeAxis: 'Z', overhang: 0.40, slate: true, wallHex: PAL.plasterWhite, fasciaHex: PAL.steelDark });
  b.window('+X', -0.95, 3.85, 2.76, 1.55, 1.35, { panes: 2, frameHex: PAL.steelDark });
  b.window('-X', -0.95, 3.85, -2.76, 1.55, 1.35, { panes: 2, frameHex: PAL.steelDark });
  b.window('-Z', 0.0, 3.90, -3.60, 2.0, 1.40, { panes: 2, frameHex: PAL.steelDark });
  return b.build();
}

function buildHouseGangBetawi5x7() {
  // 5.2x7.2 m Authentic Jakarta Gang House (Kebon Kacang / Tanah Abang / Pasar Baru scale — fits narrow 1.8m gangs!)
  const b = new LotBuilder(5.2, 7.2);
  const hw = 2.6, hd = 3.6;
  b.box(-hw, -0.18, -hd, hw, 0.06, hd, PAL.concreteDark, R_CONC, true);
  // Compact paved front teras (+1.75..+3.55) with low Betawi border wall & open front entry
  b.box(-hw + 0.06, 0.06, 1.65, hw - 0.06, 0.14, hd - 0.06, PAL.paverWarm, R_TILE);
  b.box(-hw + 0.06, 0.06, hd - 0.24, -0.65, 0.88, hd - 0.06, PAL.plasterSand, R_PLAST);
  b.box(-hw + 0.14, 0.88, hd - 0.22, -0.72, 1.24, hd - 0.08, PAL.hedgeMid, R_FABRIC);
  b.box(0.85, 0.06, hd - 0.24, hw - 0.06, 0.88, hd - 0.06, PAL.plasterSand, R_PLAST);
  // 2-storey compact urban core with shaded front porch columns
  b.box(-2.45, 0.06, -3.38, 2.45, 0.34, 1.75, PAL.concreteDark, R_CONC);
  b.box(-2.40, 0.34, -3.32, 2.40, 3.18, 1.65, PAL.plasterCream, R_PLAST);
  for (const px of [-2.22, 2.22]) b.boxC(px, 0.14, 2.85, 0.20, 2.86, 0.20, PAL.plasterWhite, R_PLAST);
  b.monoRoof(-2.48, 1.62, 2.48, 3.12, 3.16, 2.74, false, PAL.plasterWhite);
  b.door('+Z', 0.15, 0.34, 1.65, 0.94, 2.10, PAL.teakWood);
  b.window('+Z', -1.35, 0.98, 1.65, 1.35, 1.40, { panes: 2, frameHex: PAL.mullionWarm });
  b.box(-2.36, 3.18, -3.26, 2.36, 5.75, 1.75, PAL.plasterWarm, R_PLAST);
  b.window('+Z', -0.95, 3.68, 1.75, 1.45, 1.40, { panes: 2, frameHex: PAL.mullionWarm, hood: true });
  b.window('+Z', 1.10, 3.68, 1.75, 1.35, 1.40, { panes: 2, frameHex: PAL.mullionWarm, hood: true });
  b.acUnit('+Z', 1.35, 3.22, 1.75);
  b.hipRoof(-2.36, -3.26, 2.36, 1.75, 5.75, 1.45, { overhang: 0.38, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });
  b.window('+X', -0.75, 3.68, 2.36, 1.35, 1.30, { panes: 2, frameHex: PAL.mullionWarm, hood: true });
  b.window('-X', -0.75, 3.68, -2.36, 1.35, 1.30, { panes: 2, frameHex: PAL.mullionWarm, hood: true });
  b.window('-Z', 0.0, 3.70, -3.26, 1.65, 1.25, { panes: 2 });
  return b.build();
}

function buildRukoCompact2lt5x9() {
  // 5x9 m Compact 2-Storey Neighborhood Ruko / Toko (fits narrow collector & Kebon Kacang commercial lanes!)
  const b = new LotBuilder(5.0, 9.0);
  const { zFac } = b.rukoBase(2.15, false);
  b.box(-2.45, 0.08, -4.25, 2.45, 6.75, zFac, PAL.plasterCream, R_PLAST);
  // Ground shopfront with recessed rolling-shutter lintel & projecting sloped fabric awning
  b.box(-2.45, 0.28, zFac - 0.04, -2.12, 3.45, zFac + 0.26, PAL.plasterStone, R_CONC);
  b.box(2.12, 0.28, zFac - 0.04, 2.45, 3.45, zFac + 0.26, PAL.plasterStone, R_CONC);
  b.window('+Z', 0.0, 0.40, zFac, 3.95, 2.65, { panes: 3, frameHex: PAL.steelDark, sill: false });
  b.box(-2.42, 3.12, zFac, 2.42, 3.65, zFac + 0.36, PAL.acpCrimson, R_STEEL); // 3D shop fascia sign box
  b.box(-2.36, 2.95, zFac + 0.22, 2.36, 3.18, zFac + 1.05, PAL.awningNavy, R_FABRIC); // sloped shop awning
  // Floor 2 shuttered windows + AC unit + pitched clay-tile roof
  b.balcony('+Z', -2.25, 2.25, 3.70, zFac, 0.65, { solidKickH: 0.32, railHex: PAL.steelDark });
  b.window('+Z', -1.05, 4.18, zFac, 1.45, 1.65, { panes: 2, frameHex: PAL.mullionDark, hood: true });
  b.window('+Z', 1.05, 4.18, zFac, 1.45, 1.65, { panes: 2, frameHex: PAL.mullionDark, hood: true });
  b.acUnit('+Z', 1.65, 3.76, zFac);
  b.hipRoof(-2.45, -4.25, 2.45, zFac, 6.75, 1.42, { overhang: 0.36, slate: false, fasciaHex: PAL.plasterWhite });
  b.window('-Z', 0.0, 4.25, -4.25, 2.2, 1.35, { panes: 2 });
  return b.build();
}

function buildRukoMinimarket8x10() {
  // 8x10 m Jakarta 2-Storey Commercial Corner/Strip Minimarket & Clinic Shophouse
  const b = new LotBuilder(8.0, 10.0);
  const { zFac } = b.rukoBase(2.65, false);
  b.box(-3.92, 0.08, -4.72, 3.92, 7.25, zFac, PAL.plasterWhite, R_PLAST);
  // Crisp cantilevered fascia signboard + wide recessed vitrine glazing
  b.box(-3.94, 3.30, zFac, 3.94, 4.15, zFac + 0.48, PAL.acpNavy, R_STEEL);
  b.box(-3.75, 3.45, zFac + 0.48, 3.75, 3.98, zFac + 0.56, PAL.plasterWhite, R_PLAST); // crisp signboard panel
  b.window('+Z', 0.0, 0.38, zFac, 6.85, 2.85, { panes: 5, frameHex: PAL.steelDark, sill: false });
  b.box(-3.94, 0.28, zFac - 0.04, -3.52, 3.30, zFac + 0.30, PAL.plasterCharc, R_CONC);
  b.box(3.52, 0.28, zFac - 0.04, 3.94, 3.30, zFac + 0.30, PAL.plasterCharc, R_CONC);
  // Floor 2 rhythmic office windows + vertical sun fins + flat parapet roof w/ toren air
  b.window('+Z', 0.0, 4.55, zFac, 6.70, 1.95, { panes: 5, frameHex: PAL.steelDark, hood: true });
  for (const fx of [-3.65, -1.25, 1.25, 3.65]) {
    b.box(fx - 0.08, 4.15, zFac, fx + 0.08, 7.35, zFac + 0.34, PAL.acpCool, R_STEEL);
  }
  b.acUnit('+Z', -2.65, 4.22, zFac);
  b.acUnit('+Z', 2.65, 4.22, zFac);
  b.flatRoof(-3.92, -4.72, 3.92, zFac, 7.25, { parapetH: 0.52, parapetHex: PAL.plasterWhite, copingHex: PAL.acpNavy });
  b.window('-Z', 0.0, 4.65, -4.72, 3.4, 1.45, { panes: 3 });
  return b.build();
}

function buildCornerHouseCompact7x8() {
  // 7x8 m Compact 2-Facade Hook House for tight residential/gang intersections (active +Z & +X!)
  const b = new LotBuilder(7.0, 8.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 2.65, frontYardD: 2.2, fenceHex: PAL.plasterWarm, gateHex: PAL.steelDark, isCorner: true });
  b.box(-3.20, 0.06, -3.55, 2.35, 0.34, 1.85, PAL.concreteDark, R_CONC);
  b.box(-3.16, 0.34, -3.50, 2.30, 3.32, 1.80, PAL.plasterCream, R_PLAST);
  // Active +Z primary street facade
  b.door('+Z', 0.95, 0.34, 1.80, 0.98, 2.15, PAL.teakWood);
  b.window('+Z', -1.55, 1.00, 1.80, 1.75, 1.55, { panes: 2, hood: true });
  // Active +X secondary gang/street facade
  b.window('+X', -1.15, 1.00, 2.30, 1.95, 1.55, { panes: 2, hood: true });
  // Upper floor with wrap-around corner balcony
  b.box(-3.14, 3.32, -3.45, 2.34, 6.18, 1.88, PAL.plasterWhite, R_PLAST);
  b.balcony('+Z', -0.45, 2.34, 3.36, 1.88, 0.72, { solidKickH: 0.24, glassRail: true, woodSoffit: true });
  b.balcony('+X', -1.25, 1.88, 3.36, 2.34, 0.72, { solidKickH: 0.24, glassRail: true, woodSoffit: true });
  b.window('+Z', 0.85, 3.65, 1.88, 1.95, 1.90, { panes: 2 });
  b.window('+Z', -1.65, 3.92, 1.88, 1.45, 1.45, { panes: 2, hood: true });
  b.window('+X', -1.05, 3.85, 2.34, 2.05, 1.65, { panes: 2, hood: true });
  b.acUnit('+X', 0.75, 3.45, 2.34);
  b.hipRoof(-3.14, -3.45, 2.34, 1.88, 6.18, 1.65, { overhang: 0.42, slate: false, fasciaHex: PAL.plasterWhite });
  b.monoRoof(dx0 + 0.05, 1.80, dx1 - 0.05, 3.68, 2.98, 2.76, true, PAL.steelDark);
  return b.build();
}

/* ============================================================================
   10 MULTI-STOREY APARTMENT, TOWNHOUSE-BLOCK, BUNGALOW & MID-RISE OFFICE ASSETS
   (1-Storey to 6-Storey Height & Massing Variety + 3x Lower Triangle Density!)
   ============================================================================ */

function buildHouseBungalow1lt() {
  // 10x11 m Classic 1-Storey Jakarta Garden Bungalow (Menteng / Slipi / Kebayoran low-slung silhouette!)
  const b = new LotBuilder(10.0, 11.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 3.3, frontYardD: 3.4, fenceHex: PAL.plasterSand, gateHex: PAL.darkWood });
  b.box(-4.55, 0.06, -4.95, 4.55, 0.42, 2.25, PAL.concreteDark, R_CONC);
  b.box(-4.48, 0.42, -4.85, 4.48, 3.55, 1.55, PAL.plasterCream, R_PLAST);
  // Deep shaded front veranda terrace + classic timber/plaster pillars
  b.box(-4.48, 0.12, 1.55, 4.48, 0.42, 2.75, PAL.paverWarm, R_TILE);
  for (const px of [-4.20, -1.10, 1.40, 4.20]) {
    b.boxC(px, 0.42, 2.55, 0.28, 3.00, 0.28, PAL.plasterWhite, R_PLAST);
  }
  b.door('+Z', 0.15, 0.42, 1.55, 1.25, 2.25, PAL.teakWood);
  b.window('+Z', -2.65, 1.05, 1.55, 2.20, 1.65, { panes: 3, frameHex: PAL.mullionWarm, hood: true });
  b.window('+Z', 2.85, 1.05, 1.55, 2.05, 1.65, { panes: 3, frameHex: PAL.mullionWarm, hood: true });
  b.window('+X', -1.5, 1.15, 4.48, 2.10, 1.50, { panes: 3, frameHex: PAL.mullionWarm });
  b.window('-X', -1.5, 1.15, -4.48, 2.10, 1.50, { panes: 3, frameHex: PAL.mullionWarm });
  b.window('-Z', 0.0, 1.15, -4.85, 3.20, 1.45, { panes: 3 });
  b.monoRoof(dx0 + 0.05, 2.55, dx1 - 0.05, 4.95, 3.05, 2.78, true, PAL.darkWood);
  // Wide overhanging terracotta Limasan roof spanning main house + front veranda!
  b.hipRoof(-4.48, -4.85, 4.48, 2.65, 3.55, 2.15, { overhang: 0.65, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });
  return b.build();
}

function buildHouseModern3ltStep() {
  // 10x11 m 3-Storey Stepped Modern Jakarta Residence (cantilevered F2 + recessed F3 penthouse studio + sky garden!)
  const b = new LotBuilder(10.0, 11.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: 1, driveW: 3.3, frontYardD: 3.0, fenceHex: PAL.plasterCharc, gateHex: PAL.steelDark });
  b.box(-4.55, 0.06, -4.95, 4.55, 0.36, 2.45, PAL.concreteDark, R_CONC);
  // Floor 1 stone base
  b.box(-4.48, 0.36, -4.85, 4.48, 3.45, 2.35, PAL.plasterStone, R_CONC);
  b.door('+Z', -2.35, 0.36, 2.35, 1.15, 2.30, PAL.teakWood);
  b.window('+Z', 1.45, 0.95, 2.35, 3.40, 1.95, { panes: 4, frameHex: PAL.steelDark });
  // Floor 2 bold cantilevered white concrete frame
  b.box(-4.55, 3.45, -4.80, 4.55, 6.65, 2.85, PAL.plasterWhite, R_PLAST);
  b.box(-4.68, 3.35, 2.30, 4.68, 3.60, 3.05, PAL.teakWood, R_WOOD);
  b.window('+Z', -1.25, 3.85, 2.85, 4.50, 2.25, { panes: 4, frameHex: PAL.steelDark });
  b.woodSlats('+Z', 1.55, 4.15, 3.85, 6.35, 2.85, 0.22, PAL.teakWood, 7);
  b.balcony('+Z', -4.25, 1.25, 3.60, 2.85, 0.85, { solidKickH: 0.22, glassRail: true });
  // Floor 3 recessed penthouse volume (-4.80..+0.45) + open front sky terrace with green planter!
  b.box(-4.25, 6.65, -4.70, 3.65, 9.75, 0.55, PAL.plasterCream, R_PLAST);
  b.window('+Z', -0.45, 7.05, 0.55, 5.20, 2.15, { panes: 4, frameHex: PAL.steelDark, hood: true });
  b.box(-4.35, 6.65, 2.45, 4.35, 7.45, 2.85, PAL.concreteLight, R_CONC);
  b.box(-4.15, 7.10, 2.52, 4.15, 7.72, 2.80, PAL.hedgeMid, R_FABRIC);
  b.flatRoof(-4.25, -4.70, 3.65, 0.55, 9.75, { parapetH: 0.52, parapetHex: PAL.plasterWhite, copingHex: PAL.plasterCharc });
  b.monoRoof(dx0 + 0.05, 2.35, dx1 - 0.05, 4.95, 3.12, 2.88, true, PAL.steelDark);
  b.window('+X', -1.2, 4.15, 4.55, 2.4, 1.65, { panes: 2, frameHex: PAL.steelDark });
  b.window('-X', -1.2, 4.15, -4.55, 2.4, 1.65, { panes: 2, frameHex: PAL.steelDark });
  b.window('-Z', 0.0, 4.25, -4.80, 3.8, 1.65, { panes: 3, frameHex: PAL.steelDark });
  b.window('-Z', -0.3, 7.25, -4.70, 3.4, 1.55, { panes: 3, frameHex: PAL.steelDark });
  return b.build();
}

function buildTownhouseTropisPair2lt() {
  // 14x11 m Semi-Detached Twin Tropical Cluster (replaces 2 individual houses with 1 low-tri architectural pair!)
  const b = new LotBuilder(14.0, 11.0);
  const hw = 7.0, hd = 5.5;
  b.box(-hw, -0.18, -hd, hw, 0.06, hd, PAL.concreteDark, R_CONC, true);
  // Shared paved carport court + dual emerald garden strips + twin open pedestrian gates
  b.box(-hw + 0.12, 0.06, 2.25, hw - 0.12, 0.12, hd - 0.08, PAL.paverDrive, R_CONC);
  b.box(-1.65, 0.06, 2.40, 1.65, 0.14, hd - 0.25, PAL.lawnGreen, R_FABRIC);
  b.box(-1.45, 0.14, hd - 0.85, 1.45, 0.68, hd - 0.30, PAL.hedgeMid, R_FABRIC);
  // Left unit (-6.7..-0.15): terracotta hip roof, warm plaster
  b.box(-6.70, 0.06, -4.95, -0.10, 0.36, 2.15, PAL.concreteDark, R_CONC);
  b.box(-6.65, 0.36, -4.85, -0.15, 6.25, 2.05, PAL.plasterCream, R_PLAST);
  b.door('+Z', -1.65, 0.36, 2.05, 1.05, 2.20, PAL.teakWood);
  b.window('+Z', -4.55, 1.00, 2.05, 2.35, 1.75, { panes: 3, hood: true });
  b.window('+Z', -3.45, 3.85, 2.05, 3.60, 1.85, { panes: 3, hood: true });
  b.balcony('+Z', -6.25, -0.55, 3.45, 2.05, 0.85, { solidKickH: 0.28, glassRail: true, woodSoffit: true });
  b.hipRoof(-6.65, -4.85, -0.15, 2.05, 6.25, 1.95, { overhang: 0.48, slate: false, fasciaHex: PAL.plasterWhite });
  // Right unit (+0.10..+6.70): contrasting slate gable + timber louver contemporary twin!
  b.box(0.10, 0.06, -4.95, 6.70, 0.36, 2.30, PAL.concreteDark, R_CONC);
  b.box(0.15, 0.36, -4.85, 6.65, 6.55, 2.20, PAL.plasterWhite, R_PLAST);
  b.door('+Z', 1.65, 0.36, 2.20, 1.05, 2.20, PAL.cedarWood);
  b.window('+Z', 4.45, 1.00, 2.20, 2.35, 1.75, { panes: 3, frameHex: PAL.steelDark });
  b.window('+Z', 3.45, 3.90, 2.20, 3.40, 1.95, { panes: 3, frameHex: PAL.steelDark });
  b.woodSlats('+Z', 0.45, 1.45, 3.85, 6.25, 2.20, 0.18, PAL.teakWood, 5);
  b.gableRoof(0.15, -4.85, 6.65, 2.20, 6.55, 1.85, { ridgeAxis: 'Z', overhang: 0.45, slate: true, wallHex: PAL.plasterWhite, fasciaHex: PAL.steelDark });
  // Dual carport canopies
  b.monoRoof(-6.60, 2.05, -3.55, 4.95, 3.05, 2.82, true, PAL.steelDark);
  b.monoRoof(3.55, 2.20, 6.60, 4.95, 3.05, 2.82, true, PAL.steelDark);
  b.window('-Z', -3.4, 4.05, -4.85, 2.8, 1.45, { panes: 2 });
  b.window('-Z', 3.4, 4.05, -4.85, 2.8, 1.45, { panes: 2 });
  return b.build();
}

function buildTownhouseRow3_3lt() {
  // 16x11 m 3-Unit 3-Storey Jakarta Townhouse Cluster (staggered heights 9.2m / 10.6m / 9.8m -> 1 asset = 3 houses!)
  const b = new LotBuilder(16.0, 11.0);
  const hw = 8.0, hd = 5.5;
  b.box(-hw, -0.18, -hd, hw, 0.06, hd, PAL.concreteDark, R_CONC, true);
  b.box(-hw + 0.10, 0.06, 2.35, hw - 0.10, 0.12, hd - 0.06, PAL.paverDrive, R_CONC);
  const units = [
    { x0: -7.80, x1: -2.65, h: 9.25, wall: PAL.plasterCream, accent: PAL.teakWood, roof: 'gable_slate' },
    { x0: -2.55, x1: 2.55,  h: 10.45, wall: PAL.plasterWhite, accent: PAL.plasterBrick, roof: 'flat' },
    { x0: 2.65,  x1: 7.80,  h: 9.55, wall: PAL.plasterSand, accent: PAL.plasterStone, roof: 'hip_tile' },
  ];
  for (let i = 0; i < units.length; i++) {
    const u = units[i], cx = (u.x0 + u.x1) * 0.5, uw = u.x1 - u.x0;
    const zF = 2.05 + (i === 1 ? 0.35 : 0.0);
    b.box(u.x0, 0.06, -4.95, u.x1, 0.36, zF + 0.05, PAL.concreteDark, R_CONC);
    b.box(u.x0, 0.36, -4.85, u.x1, u.h, zF, u.wall, R_PLAST);
    // Ground carport canopy & recessed entry
    b.door('+Z', u.x0 + 1.05, 0.36, zF, 0.96, 2.15, PAL.teakWood);
    b.window('+Z', u.x1 - 1.55, 0.95, zF, 2.15, 1.70, { panes: 2, frameHex: PAL.steelDark });
    b.monoRoof(u.x0 + 0.20, zF, u.x1 - 0.20, 4.90, 3.05, 2.82, true, PAL.steelDark);
    // Floor 2 balcony & wide glazing
    b.balcony('+Z', u.x0 + 0.25, u.x1 - 0.25, 3.55, zF, 0.80, { solidKickH: 0.24, glassRail: i === 1 });
    b.window('+Z', cx, 3.90, zF, uw - 1.15, 2.05, { panes: 3, frameHex: PAL.steelDark });
    // Floor 3 varied window + timber accent
    b.window('+Z', cx - 0.45, 6.95, zF, uw - 1.85, 1.85, { panes: 3, frameHex: PAL.steelDark, hood: true });
    b.box(u.x1 - 0.95, 6.80, zF, u.x1 - 0.15, u.h - 0.25, zF + 0.22, u.accent, R_WOOD);
    // Rear windows
    b.window('-Z', cx, 4.15, -4.85, 2.4, 1.45, { panes: 2 });
    b.window('-Z', cx, 7.15, -4.85, 2.4, 1.45, { panes: 2 });
    if (u.roof === 'gable_slate') {
      b.gableRoof(u.x0, -4.85, u.x1, zF, u.h, 1.45, { ridgeAxis: 'Z', overhang: 0.36, slate: true, wallHex: u.wall, fasciaHex: PAL.steelDark });
    } else if (u.roof === 'hip_tile') {
      b.hipRoof(u.x0, -4.85, u.x1, zF, u.h, 1.45, { overhang: 0.38, slate: false, fasciaHex: PAL.plasterWhite });
    } else {
      b.flatRoof(u.x0, -4.85, u.x1, zF, u.h, { parapetH: 0.55, parapetHex: PAL.plasterWhite, copingHex: PAL.plasterCharc });
    }
  }
  b.window('-X', -1.2, 4.2, -7.80, 2.2, 1.5, { panes: 2 });
  b.window('+X', -1.2, 4.2, 7.80, 2.2, 1.5, { panes: 2 });
  return b.build();
}

function buildAptKostEksklusif4lt() {
  // 14x12 m 4-Storey Jakarta Executive Kost / Co-Living (13.6 m, terracotta roster tower + recessed balcony bays!)
  const b = new LotBuilder(14.0, 12.0);
  const hw = 7.0, hd = 6.0;
  b.box(-hw, -0.18, -hd, hw, 0.08, hd, PAL.concreteDark, R_CONC, true);
  b.box(-hw + 0.10, 0.08, 2.40, hw - 0.10, 0.14, hd - 0.08, PAL.paverDrive, R_CONC);
  // Landscaped front entry planters strictly inside lot
  b.box(-6.60, 0.14, 5.10, -2.20, 0.55, 5.75, PAL.concreteLight, R_CONC);
  b.box(-6.45, 0.55, 5.18, -2.35, 0.98, 5.68, PAL.hedgeMid, R_FABRIC);
  // Ground lobby podium + moto carport
  b.entryX = 1.65;
  b.motoRow(3.25, 6.55, 4.36, 3, 0.14);
  b.paving(0.74, 2.6, 2.56, 5.89, 0.15, PAL.paverWarm, R_TILE);
  b.box(-6.50, 0.08, -5.45, 6.50, 3.55, 2.55, PAL.plasterStone, R_CONC);
  b.window('+Z', -2.65, 0.45, 2.55, 5.60, 2.65, { panes: 4, frameHex: PAL.steelDark, sill: false });
  b.door('+Z', 1.65, 0.35, 2.55, 1.45, 2.45, PAL.teakWood);
  b.box(-4.20, 3.15, 2.55, 2.80, 3.45, 3.85, PAL.steelDark, R_STEEL);
  // Floors 2-4 main residential tower + projecting terracotta roster stairwell shaft on +X!
  b.box(-6.45, 3.55, -5.35, 3.45, 12.65, 2.45, PAL.plasterWhite, R_PLAST);
  b.box(3.45, 3.55, -5.35, 6.45, 13.35, 2.85, PAL.plasterTerrac, R_PLAST);
  for (let row = 0; row < 6; row++) {
    b.box(3.75, 4.15 + row * 1.45, 2.78, 6.15, 4.45 + row * 1.45, 2.94, PAL.concreteDark, R_CONC);
  }
  for (let fl = 0; fl < 3; fl++) {
    const yf = 3.85 + fl * 3.00;
    b.balcony('+Z', -6.15, 3.15, yf - 0.15, 2.45, 0.78, { solidKickH: 0.26, railHex: PAL.steelDark });
    b.window('+Z', -3.85, yf + 0.15, 2.45, 3.60, 1.95, { panes: 3, frameHex: PAL.steelDark });
    b.window('+Z', 0.85, yf + 0.15, 2.45, 3.60, 1.95, { panes: 3, frameHex: PAL.steelDark });
    b.window('-Z', -1.5, yf + 0.25, -5.35, 5.40, 1.65, { panes: 4, frameHex: PAL.steelDark });
  }
  b.window('-X', -1.4, 6.95, -6.45, 3.2, 1.65, { panes: 3, frameHex: PAL.steelDark });
  b.window('+X', -1.4, 6.95, 6.45, 2.4, 1.65, { panes: 2, frameHex: PAL.steelDark });
  b.hipRoof(-6.45, -5.35, 3.45, 2.45, 12.65, 1.65, { overhang: 0.48, slate: true, fasciaHex: PAL.steelDark });
  b.flatRoof(3.45, -5.35, 6.45, 2.85, 13.35, { parapetH: 0.45, parapetHex: PAL.plasterTerrac, addMech: false });
  return b.build();
}

function buildAptRusunCourtyard4lt() {
  // 16x14 m 4-Storey U-Shaped Courtyard Walk-Up Apartment / Rusun (14.2 m, open green court + pitched clay-tile roof!)
  const b = new LotBuilder(16.0, 14.0);
  const hw = 8.0, hd = 7.0;
  b.box(-hw, -0.18, -hd, hw, 0.08, hd, PAL.concreteDark, R_CONC, true);
  b.box(-hw + 0.12, 0.08, 3.20, hw - 0.12, 0.14, hd - 0.10, PAL.paverDrive, R_CONC);
  // Landscaped open central entry courtyard (+0.2..+4.2)
  b.motoRow(-7.4, -3.8, 5.62, 4, 0.14);
  b.motoRow(3.8, 7.4, 5.62, 4, 0.14);
  b.entryX = 2.1;
  b.paving(1.25, 4.65, 2.95, 6.9, 0.15, PAL.paverWarm, R_TILE);
  b.paving(1.25, 0.2, 2.95, 4.65, 0.23, PAL.paverWarm, R_TILE);
  b.box(-3.10, 0.14, 0.25, 3.10, 0.22, 4.65, PAL.lawnGreen, R_FABRIC);
  b.boxC(0.0, 0.22, 2.35, 1.85, 0.88, 1.85, PAL.hedgeBright, R_FABRIC);
  // U-shaped 4-storey massing: rear spine (-6.4..+0.2) + left & right wings (-7.5..-3.3, +3.3..+7.5)
  b.box(-7.50, 0.08, -6.40, 7.50, 12.40, 0.20, PAL.plasterCream, R_PLAST);
  b.box(-7.50, 0.08, 0.20, -3.35, 12.40, 3.95, PAL.plasterWarm, R_PLAST);
  b.box(3.35, 0.08, 0.20, 7.50, 12.40, 3.95, PAL.plasterWarm, R_PLAST);
  // Floor-by-floor gallery corridors & colored tropical spandrel bands across all 4 levels
  for (let fl = 0; fl < 4; fl++) {
    const yf = 0.45 + fl * 3.00;
    if (fl > 0) {
      b.box(-7.60, yf - 0.28, -6.48, 7.60, yf - 0.04, 4.05, PAL.acpTeal, R_CONC);
      b.balcony('+Z', -3.30, 3.30, yf - 0.06, 0.20, 0.95, { solidKickH: 0.35, railHex: PAL.steelDark });
    }
    b.window('+Z', -5.42, yf + 0.35, 3.95, 2.75, 1.75, { panes: 3, frameHex: PAL.mullionDark, hood: true });
    b.window('+Z', 5.42, yf + 0.35, 3.95, 2.75, 1.75, { panes: 3, frameHex: PAL.mullionDark, hood: true });
    b.window('+Z', 0.0, yf + 0.35, 0.20, 4.80, 1.75, { panes: 4, frameHex: PAL.mullionDark });
    b.window('-Z', 0.0, yf + 0.35, -6.40, 9.60, 1.55, { panes: 6, frameHex: PAL.mullionDark });
    b.window('-X', -1.2, yf + 0.35, -7.50, 5.40, 1.55, { panes: 4, frameHex: PAL.mullionDark });
    b.window('+X', -1.2, yf + 0.35, 7.50, 5.40, 1.55, { panes: 4, frameHex: PAL.mullionDark });
  }
  // Authentic tropical pitched terracotta hip roofs over U-wings!
  b.hipRoof(-7.50, -6.40, 7.50, 0.20, 12.40, 2.10, { overhang: 0.55, slate: false, fasciaHex: PAL.plasterWhite });
  b.hipRoof(-7.50, -0.40, -3.35, 3.95, 12.40, 1.45, { overhang: 0.45, slate: false, fasciaHex: PAL.plasterWhite });
  b.hipRoof(3.35, -0.40, 7.50, 3.95, 12.40, 1.45, { overhang: 0.45, slate: false, fasciaHex: PAL.plasterWhite });
  return b.build();
}

function buildAptResidence5lt() {
  // 18x14 m 5-Storey Modern Jakarta Boutique Apartment / Residence (17.5 m, podium + glass lobby + rhythmic balconies!)
  const b = new LotBuilder(18.0, 14.0);
  const hw = 9.0, hd = 7.0;
  b.box(-hw, -0.18, -hd, hw, 0.08, hd, PAL.concreteDark, R_CONC, true);
  b.box(-hw + 0.10, 0.08, 3.10, hw - 0.10, 0.14, hd - 0.08, PAL.paverDrive, R_CONC);
  // Drop-off planter beds
  b.box(-8.40, 0.14, 5.85, -3.20, 0.56, 6.65, PAL.concreteLight, R_CONC);
  b.box(-8.25, 0.56, 5.95, -3.35, 1.05, 6.55, PAL.hedgeMid, R_FABRIC);
  b.box(3.20, 0.14, 5.85, 8.40, 0.56, 6.65, PAL.concreteLight, R_CONC);
  b.box(3.35, 0.56, 5.95, 8.25, 1.05, 6.55, PAL.hedgeDark, R_FABRIC);
  // Ground-floor double-height granite podium + cantilevered porte-cochere lobby canopy
  b.slidingEntry(3.15, PAL.steelSilver, 0.15);
  b.paving(-1.45, 3.15, 1.45, 6.9, 0.151, PAL.paverWarm, R_TILE);
  for (const x of [-1.65, 1.65]) {
    b.boxC(x, 0.14, 5.85, 0.18, 0.78, 0.18, PAL.steelDark, R_STEEL);
    b.boxC(x, 0.92, 5.85, 0.18, 0.09, 0.18, PAL.steelSilver, R_STEEL);
  }
  b.box(-8.45, 0.08, -6.35, 8.45, 4.15, 3.15, PAL.plasterStone, R_CONC);
  b.window('+Z', 0.0, 0.45, 3.15, 13.80, 3.15, { panes: 8, frameHex: PAL.steelDark, sill: false });
  b.box(-4.60, 3.65, 3.15, 4.60, 3.98, 5.15, PAL.steelDark, R_STEEL);
  b.box(-4.40, 3.58, 3.25, 4.40, 3.68, 5.00, PAL.teakWood, R_WOOD);
  // Floors 2-5 stepped residential slab with projecting vertical concrete fins & glass balconies
  b.box(-8.35, 4.15, -6.25, 8.35, 16.55, 2.85, PAL.plasterWhite, R_PLAST);
  // Vertical architectural piers framing 3 bays
  for (const px of [-8.20, -2.75, 2.75, 8.20]) {
    b.box(px - 0.24, 4.15, 2.65, px + 0.24, 16.95, 3.45, PAL.plasterCharc, R_CONC);
  }
  for (let fl = 0; fl < 4; fl++) {
    const yf = 4.45 + fl * 3.05;
    b.box(-8.45, yf - 0.30, -6.35, 8.45, yf - 0.04, 3.15, PAL.concreteLight, R_CONC);
    for (const bx of [-5.48, 0.0, 5.48]) {
      b.window('+Z', bx, yf + 0.15, 2.85, 4.45, 2.15, { panes: 3, frameHex: PAL.steelDark });
      b.balcony('+Z', bx - 2.25, bx + 2.25, yf - 0.04, 2.85, 0.85, { solidKickH: 0.22, glassRail: true, woodSoffit: fl === 0 });
      b.window('-Z', bx, yf + 0.20, -6.25, 3.80, 1.75, { panes: 3, frameHex: PAL.steelDark });
    }
    b.window('-X', -1.6, yf + 0.20, -8.35, 4.80, 1.75, { panes: 3, frameHex: PAL.steelDark });
    b.window('+X', -1.6, yf + 0.20, 8.35, 4.80, 1.75, { panes: 3, frameHex: PAL.steelDark });
  }
  // Rooftop sky-lounge crown pergola + green roof planter + screened MEP
  b.flatRoof(-8.35, -6.25, 8.35, 2.85, 16.55, { parapetH: 0.72, parapetHex: PAL.plasterWhite, copingHex: PAL.plasterCharc });
  b.box(-6.80, 16.60, 1.35, 6.80, 17.25, 2.35, PAL.hedgeMid, R_FABRIC);
  b.box(-3.60, 16.60, -2.50, 3.60, 18.45, 0.65, PAL.steelDark, R_STEEL); // rooftop elevator/sky-pergola crown
  return b.build();
}

function buildAptBoutiqueStepped6lt() {
  // 20x15 m 6-Storey Stepped Serviced Apartment / Mid-Rise Residence (21.0 m, 2-lt podium + L-tower + rooftop garden!)
  const b = new LotBuilder(20.0, 15.0);
  const hw = 10.0, hd = 7.5;
  b.box(-hw, -0.18, -hd, hw, 0.08, hd, PAL.concreteDark, R_CONC, true);
  b.box(-hw + 0.12, 0.08, 3.30, hw - 0.12, 0.14, hd - 0.08, PAL.paverDrive, R_CONC);
  // 2-storey commercial/lobby podium spanning full width (-9.4..+9.4, h=6.9m)
  b.slidingEntry(3.35, PAL.steelSilver, 0.15);
  b.motoRow(5.5, 9.5, 5.65, 4, 0.14);
  b.paving(-1.65, 3.35, 1.65, 7.4, 0.15, PAL.paverWarm, R_TILE);
  b.box(-9.40, 0.08, -6.80, 9.40, 6.85, 3.35, PAL.plasterSand, R_CONC);
  b.window('+Z', 0.0, 0.45, 3.35, 15.60, 3.05, { panes: 9, frameHex: PAL.steelDark, sill: false });
  b.window('+Z', 0.0, 3.95, 3.35, 15.60, 2.15, { panes: 9, frameHex: PAL.steelDark });
  b.box(-5.20, 3.55, 3.35, 5.20, 3.90, 5.25, PAL.steelDark, R_STEEL); // grand arrival canopy
  // Podium roof garden deck on +X terrace (y=6.85)
  b.box(3.40, 6.85, -6.50, 9.10, 7.25, 3.10, PAL.lawnGreen, R_FABRIC);
  b.box(4.00, 7.25, -4.20, 8.50, 7.85, 2.20, PAL.hedgeBright, R_FABRIC);
  // 4-storey residential tower rising above left-center podium (-9.2..+3.2, y=6.85..19.85 -> 6 storeys total!)
  b.box(-9.20, 6.85, -6.60, 3.20, 19.65, 2.95, PAL.plasterWhite, R_PLAST);
  // Accent bronze/terracotta vertical core on center-left
  b.box(-9.32, 6.85, 2.55, -6.65, 20.45, 3.40, PAL.plasterBrick, R_PLAST);
  for (let fl = 0; fl < 4; fl++) {
    const yf = 7.15 + fl * 3.10;
    b.box(-9.30, yf - 0.28, -6.70, 3.35, yf - 0.04, 3.20, PAL.concreteLight, R_CONC);
    b.window('+Z', -1.75, yf + 0.15, 2.95, 8.60, 2.15, { panes: 6, frameHex: PAL.steelDark });
    b.balcony('+Z', -6.20, 2.85, yf - 0.04, 2.95, 0.85, { solidKickH: 0.24, glassRail: true });
    b.window('+X', -1.8, yf + 0.15, 3.20, 6.40, 2.05, { panes: 4, frameHex: PAL.steelDark });
    b.window('-X', -1.8, yf + 0.15, -9.20, 6.40, 2.05, { panes: 4, frameHex: PAL.steelDark });
    b.window('-Z', -3.0, yf + 0.15, -6.60, 9.20, 1.85, { panes: 6, frameHex: PAL.steelDark });
  }
  b.flatRoof(-9.20, -6.60, 3.20, 2.95, 19.65, { parapetH: 0.80, parapetHex: PAL.plasterWhite, copingHex: PAL.acpNavy });
  b.box(-6.80, 19.70, -4.60, -1.20, 21.10, -1.20, PAL.concreteLight, R_CONC); // elevator penthouse & cooling plant
  return b.build();
}

function buildRukoBlock3_3lt() {
  // 16x14.5 m Unified 3-Bay Commercial Ruko Plaza (deep 6.0 m parking plaza: 4 perpendicular cars + 5 motos, kanstin curb cut, 3 framed lightboxes & blade signs!)
  const b = new LotBuilder(16.0, 14.5);
  const { zFac } = b.rukoBase(6.0, false);
  b.box(-7.85, 0.08, -6.80, 7.85, 10.65, zFac, PAL.plasterWhite, R_PLAST);
  const baySpecs = [
    { x0: -7.85, x1: -2.65, fac: PAL.acpNavy,    awn: PAL.awningNavy },
    { x0: -2.65, x1: 2.65,  fac: PAL.acpTeal,    awn: PAL.awningForest },
    { x0: 2.65,  x1: 7.85,  fac: PAL.acpCrimson, awn: PAL.awningTerrac },
  ];
  for (let i = 0; i < baySpecs.length; i++) {
    const bs = baySpecs[i], cx = (bs.x0 + bs.x1) * 0.5;
    b.box(bs.x0, 3.35, zFac, bs.x1, 4.24, zFac + 0.72, bs.fac, R_STEEL);
    b.signLightbox(cx, 3.44, zFac + 0.60, 3.80, 0.70, { frameHex: PAL.plasterWhite, trimHex: bs.fac, depth: 0.16, registerSign: false,text:cx<0?'ROTI':cx>0?'SOTO':'TEH' });
    b.box(bs.x0 + 0.12, 3.10, zFac + 0.25, bs.x1 - 0.12, 3.36, zFac + 1.45, bs.awn, R_FABRIC);
    b.window('+Z', cx, 0.40, zFac, 4.45, 2.80, { panes: 4, frameHex: PAL.steelDark, sill: false });
    b.window('+Z', cx, 4.65, zFac, 4.45, 2.10, { panes: 3, frameHex: PAL.steelDark, hood: true });
    b.window('+Z', cx, 7.65, zFac, 4.45, 2.10, { panes: 3, frameHex: PAL.steelDark, hood: true });
    b.window('-Z', cx, 4.85, -6.80, 3.20, 1.55, { panes: 3, frameHex: PAL.steelDark });
    b.window('-Z', cx, 7.85, -6.80, 3.20, 1.55, { panes: 3, frameHex: PAL.steelDark });
  }
  b.bladeSign(-7.80, 4.55, zFac + 0.55, 0.88, 1.25, PAL.acpNavy, -1);
  b.bladeSign(7.80,  4.55, zFac + 0.55, 0.88, 1.25, PAL.acpCrimson, 1);
  for (const px of [-7.75, -2.65, 2.65, 7.75]) {
    b.box(px - 0.18, 0.32, zFac - 0.04, px + 0.18, 10.95, zFac + 0.52, PAL.concreteLight, R_CONC);
  }
  b.box(-7.90, 10.35, zFac, 7.90, 11.00, zFac + 0.56, PAL.plasterCharc, R_CONC);
  b.flatRoof(-7.85, -6.80, 7.85, zFac, 10.65, { parapetH: 0.58, parapetHex: PAL.plasterWhite, copingHex: PAL.plasterCharc });
  return b.build();
}

function buildOfficeMidrise5lt() {
  // 18x14 m 5-Storey Arterial Office / Bank / Medical Building (18.2 m, granite podium + vertical fins + crown!)
  const b = new LotBuilder(18.0, 14.0);
  const { zFac } = b.rukoBase(3.3, false);
  b.box(-8.60, 0.08, -6.45, 8.60, 17.40, zFac, PAL.plasterWhite, R_PLAST);
  // Double-height commercial lobby podium
  b.box(-8.68, 0.28, zFac - 0.06, 8.68, 4.45, zFac + 0.28, PAL.plasterCharc, R_CONC);
  b.window('+Z', 0.0, 0.42, zFac + 0.28, 14.40, 3.45, { panes: 8, frameHex: PAL.steelSilver, sill: false });
  b.box(-4.80, 3.88, zFac + 0.28, 4.80, 4.22, zFac + 1.85, PAL.steelDark, R_STEEL);
  // 4 upper office floors with rhythmic curtain wall & architectural concrete sun-breaker fins
  for (let fl = 0; fl < 4; fl++) {
    const yf = 4.75 + fl * 3.12;
    b.window('+Z', 0.0, yf, zFac, 15.60, 2.25, { panes: 10, frameHex: PAL.steelDark });
    b.box(-8.68, yf - 0.38, zFac, 8.68, yf, zFac + 0.36, PAL.acpCool, R_CONC);
    b.window('-Z', 0.0, yf + 0.10, -6.45, 12.60, 1.85, { panes: 8, frameHex: PAL.steelDark });
    b.window('-X', -1.5, yf + 0.10, -8.60, 6.40, 1.85, { panes: 4, frameHex: PAL.steelDark });
    b.window('+X', -1.5, yf + 0.10, 8.60, 6.40, 1.85, { panes: 4, frameHex: PAL.steelDark });
  }
  for (const fx of [-8.45, -5.60, -2.80, 0.0, 2.80, 5.60, 8.45]) {
    b.box(fx - 0.14, 4.45, zFac, fx + 0.14, 17.85, zFac + 0.50, PAL.plasterWhite, R_CONC);
  }
  b.box(-8.75, 17.15, zFac, 8.75, 18.05, zFac + 0.62, PAL.acpNavy, R_STEEL);
  b.flatRoof(-8.60, -6.45, 8.60, zFac, 17.40, { parapetH: 0.72, parapetHex: PAL.plasterWhite, copingHex: PAL.acpNavy });
  b.box(-4.20, 17.45, -4.60, 4.20, 19.15, -1.50, PAL.concreteLight, R_CONC); // screened rooftop chiller plant
  return b.build();
}

/* ============================================================================
   19 STANDALONE OFFICIAL BRAND, INDONESIAN REGIONAL & WIDE FULL-DETAIL ASSETS
   (Zero fake vehicles: all carports/aprons emit REAL JakSim `parkingBays`!)
   ============================================================================ */

function buildHouseEstateBackyard14x14() {
  // 14x14 m estate with covered motorcycle parking and a separate rear garden.
  const b = new LotBuilder(14.0, 14.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 4.4, frontYardD: 4.1, fenceHex: PAL.plasterCream, gateHex: PAL.steelDark });
  b.backyardEnv(-6.85, -3.35, { gazebo: true, treeSide: 1 });
  // Stepped plinth + dark contact-shadow kickband + main 2-storey tropical residence
  b.box(-6.18, 0.06, -3.44, 6.18, 0.24, 2.80, PAL.concreteDark, R_CONC);
  b.box(-6.12, 0.24, -3.38, 6.12, 0.44, 2.74, PAL.concreteLight, R_CONC);
  b.box(-6.05, 0.44, -3.30, 6.05, 3.65, 2.65, PAL.plasterCream, R_PLAST);
  b.box(0.65, 0.44, 2.65, 1.85, 3.65, 3.25, PAL.plasterStone, R_CONC); // batu alam feature pier
  b.door('+Z', 3.15, 0.44, 2.65, 1.35, 2.35, PAL.teakWood);
  b.window('+Z', -2.65, 1.05, 2.65, 3.40, 1.85, { panes: 3, hood: true });
  b.door('-Z', -1.85, 0.44, -3.30, 1.45, 2.25, PAL.teakWood);
  b.window('-Z', 2.45, 1.05, -3.30, 3.20, 1.75, { panes: 3 });
  b.monoRoof(dx0 + 0.08, 2.65, dx1 - 0.08, 6.15, 3.22, 2.94, true, PAL.steelDark);
  // Beveled mid-level stringcourse + cantilevered upper floor + teak louvers + terracotta hip roof
  b.box(-6.16, 3.52, -3.38, 6.16, 3.74, 3.06, PAL.concreteLight, R_CONC);
  b.box(-5.95, 3.74, -3.20, 5.95, 6.88, 2.95, PAL.plasterWhite, R_PLAST);
  b.balcony('+Z', -5.45, 0.65, 3.74, 2.95, 1.05, { solidKickH: 0.26, glassRail: true, woodSoffit: true });
  b.window('+Z', -2.45, 3.98, 2.95, 4.20, 2.15, { panes: 4 });
  b.window('+Z', 3.25, 4.25, 2.95, 2.65, 1.75, { panes: 3, hood: true });
  b.woodSlats('+Z', 0.85, 1.75, 3.98, 6.55, 2.95, 0.20, PAL.teakWood, 5);
  b.window('-Z', 0.0, 4.20, -3.20, 4.80, 1.65, { panes: 4 });
  b.window('+X', -0.2, 4.20, 5.95, 2.40, 1.55, { panes: 2, hood: true });
  b.window('-X', -0.2, 4.20, -5.95, 2.40, 1.55, { panes: 2, hood: true });
  b.acUnit('+X', 1.55, 3.85, 5.95);
  b.hipRoof(-5.95, -3.20, 5.95, 2.95, 6.88, 2.25, { overhang: 0.62, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });
  return b.build();
}

function buildHousePavilion12x13() {
  // 12x13 m Wide Tropical Pavilion House w/ stepped bevels, rear terrace garden & real carport bays!
  const b = new LotBuilder(12.0, 13.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: 1, driveW: 3.8, frontYardD: 3.8, fenceHex: PAL.plasterSand, gateHex: PAL.steelBronze });
  b.backyardEnv(-6.35, -3.45, { gazebo: false, treeSide: -1 });
  b.box(-5.28, 0.06, -3.52, 5.28, 0.40, 2.58, PAL.concreteDark, R_CONC);
  b.box(-5.15, 0.40, -3.40, 5.15, 3.55, 2.45, PAL.plasterWarm, R_PLAST);
  b.door('+Z', -2.35, 0.40, 2.45, 1.15, 2.25, PAL.cedarWood);
  b.window('+Z', 1.85, 1.00, 2.45, 3.10, 1.80, { panes: 3, frameHex: PAL.mullionWarm, hood: true });
  b.door('-Z', 1.45, 0.40, -3.40, 1.35, 2.20, PAL.cedarWood);
  b.window('-Z', -2.15, 1.05, -3.40, 2.65, 1.65, { panes: 3 });
  b.monoRoof(dx0 + 0.06, 2.45, dx1 - 0.06, 5.75, 3.15, 2.88, true, PAL.steelBronze);
  b.box(-5.24, 3.45, -3.46, 5.24, 3.66, 2.74, PAL.concreteLight, R_CONC);
  b.box(-5.10, 3.66, -3.35, 5.10, 6.48, 2.65, PAL.plasterWhite, R_PLAST);
  b.balcony('+Z', -4.75, 0.85, 3.66, 2.65, 0.92, { solidKickH: 0.24, glassRail: true, woodSoffit: true });
  b.window('+Z', -2.05, 3.92, 2.65, 3.60, 2.00, { panes: 3, frameHex: PAL.mullionWarm });
  b.window('+Z', 2.65, 4.08, 2.65, 2.35, 1.70, { panes: 2, frameHex: PAL.mullionWarm, hood: true });
  b.window('-Z', 0.0, 4.10, -3.35, 4.20, 1.55, { panes: 4 });
  b.window('+X', -0.4, 4.05, 5.10, 2.15, 1.50, { panes: 2 });
  b.window('-X', -0.4, 4.05, -5.10, 2.15, 1.50, { panes: 2 });
  b.gableRoof(-5.10, -3.35, 5.10, 2.65, 6.48, 2.05, { ridgeAxis: 'X', overhang: 0.55, slate: true, wallHex: PAL.plasterWhite, fasciaHex: PAL.steelBronze });
  return b.build();
}

function buildHouseTropisWide12x9() {
  // 12x9.5 m Wide Shallow-Depth Jakarta Tropical Residence (fits real 20 m gang blocks cleanly without shrinking to 6x8!)
  // Detailed stepped plinth, batu alam stone feature pier, cantilevered balcony w/ teak soffit, twin-level pitched roofs & carport bay!
  const b = new LotBuilder(12.0, 9.5);
  const { dx0, dx1 } = b.residentialBase({ driveSide: -1, driveW: 3.4, frontYardD: 2.95, fenceHex: PAL.plasterWarm, gateHex: PAL.steelDark });
  // Stepped bevel plinth + recessed porch + batu alam pier
  b.box(-5.55, 0.06, -4.35, 5.55, 0.22, 1.80, PAL.concreteDark, R_CONC);
  b.box(-5.48, 0.22, -4.28, 5.48, 0.42, 1.74, PAL.concreteLight, R_CONC);
  b.box(-5.40, 0.42, -4.20, 5.40, 3.50, 1.65, PAL.plasterCream, R_PLAST);
  b.box(-0.65, 0.42, 1.65, 0.75, 3.55, 2.28, PAL.plasterStone, R_CONC); // stone focal wall
  b.door('+Z', 2.45, 0.42, 1.65, 1.25, 2.28, PAL.teakWood);
  b.window('+Z', -3.05, 1.00, 1.65, 3.05, 1.80, { panes: 3, frameHex: PAL.mullionDark, hood: true });
  b.window('+Z', 4.25, 1.05, 1.65, 1.45, 1.65, { panes: 2, frameHex: PAL.mullionDark, hood: true });
  // Porch entry roof + carport pergola
  b.monoRoof(0.75, 1.65, 5.45, 3.05, 3.40, 2.92, false, PAL.plasterWhite);
  b.monoRoof(dx0 + 0.06, 1.65, dx1 - 0.06, 4.25, 3.12, 2.86, true, PAL.steelDark);
  // Beveled floor-2 stringcourse + asymmetrical stepped upper volume + teak louvers
  b.box(-5.52, 3.42, -4.28, 5.52, 3.64, 2.15, PAL.concreteLight, R_CONC);
  b.box(-5.35, 3.64, -4.15, 5.35, 6.55, 2.00, PAL.plasterWhite, R_PLAST);
  b.balcony('+Z', -4.95, 0.55, 3.64, 2.00, 0.95, { solidKickH: 0.26, glassRail: true, woodSoffit: true });
  b.window('+Z', -2.35, 3.88, 2.00, 3.85, 2.05, { panes: 4, frameHex: PAL.mullionDark });
  b.window('+Z', 3.45, 4.10, 2.00, 2.75, 1.75, { panes: 3, frameHex: PAL.mullionDark, hood: true });
  b.woodSlats('+Z', 0.85, 1.75, 3.85, 6.25, 2.00, 0.20, PAL.teakWood, 5);
  b.window('-Z', 0.0, 4.05, -4.15, 4.40, 1.55, { panes: 4 });
  b.window('+X', -1.0, 4.05, 5.35, 2.10, 1.45, { panes: 2 });
  b.window('-X', -1.0, 4.05, -5.35, 2.10, 1.45, { panes: 2 });
  b.acUnit('+X', 0.85, 3.85, 5.35);
  b.hipRoof(-5.35, -4.15, 5.35, 2.00, 6.55, 2.05, { overhang: 0.58, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });
  return b.build();
}

function buildHouseModernLshape14x10() {
  // 14x10 m Wide Modern L-Shaped Residence w/ recessed courtyard garden nook, overhanging teak soffit & twin intersecting hip roofs!
  const b = new LotBuilder(14.0, 10.0);
  const { dx0, dx1 } = b.residentialBase({ driveSide: 1, driveW: 3.9, frontYardD: 3.05, fenceHex: PAL.plasterStone, gateHex: PAL.steelDark });
  // Main L-plan ground massing: rear bar (-6.45..+6.45, -4.55..+0.45) + left projecting pavilion (-6.45..-0.85, +0.45..+2.15)
  b.box(-6.50, 0.06, -4.60, 6.50, 0.38, 0.55, PAL.concreteDark, R_CONC);
  b.box(-6.50, 0.06, 0.55, -0.80, 0.38, 2.25, PAL.concreteDark, R_CONC);
  b.box(-6.40, 0.38, -4.50, 6.40, 3.55, 0.45, PAL.plasterSand, R_PLAST);
  b.box(-6.40, 0.38, 0.45, -0.85, 3.55, 2.15, PAL.plasterCream, R_PLAST);
  // Recessed inner courtyard wooden terrace deck & shade tree (+0.0..+2.6, +0.45..+2.25)
  b.box(-0.85, 0.13, 0.45, 2.65, 0.32, 2.35, PAL.teakWood, R_WOOD);
  b.door('+Z', 0.95, 0.38, 0.45, 1.40, 2.35, PAL.teakWood);
  b.window('+Z', -3.65, 0.95, 2.15, 3.60, 1.95, { panes: 3, frameHex: PAL.steelDark, hood: true });
  b.window('+Z', 4.35, 1.00, 0.45, 3.20, 1.85, { panes: 3, frameHex: PAL.steelDark });
  b.monoRoof(dx0 + 0.06, 0.45, dx1 - 0.06, 4.45, 3.20, 2.90, true, PAL.steelDark);
  // Upper floor stepped L-massing + beveled cornice + panoramic balcony
  b.box(-6.50, 3.45, -4.55, 6.50, 3.68, 0.65, PAL.plasterCharc, R_CONC);
  b.box(-6.35, 3.68, -4.45, 6.35, 6.65, 0.55, PAL.plasterWhite, R_PLAST);
  b.box(-6.35, 3.68, 0.55, -0.75, 6.65, 2.25, PAL.plasterWhite, R_PLAST);
  b.balcony('+Z', -0.65, 4.85, 3.68, 0.55, 1.25, { solidKickH: 0.24, glassRail: true, woodSoffit: true });
  b.window('+Z', -3.55, 3.95, 2.25, 3.80, 2.05, { panes: 4, frameHex: PAL.steelDark, hood: true });
  b.window('+Z', 2.05, 3.95, 0.55, 4.60, 2.05, { panes: 4, frameHex: PAL.steelDark });
  b.woodSlats('+Z', 4.85, 6.05, 3.95, 6.35, 0.55, 0.20, PAL.teakWood, 6);
  b.window('-Z', 0.0, 4.10, -4.45, 5.40, 1.65, { panes: 4 });
  b.hipRoof(-6.35, -4.45, 6.35, 0.55, 6.65, 1.95, { overhang: 0.54, slate: true, fasciaHex: PAL.steelDark, soffitHex: PAL.teakWood });
  b.hipRoof(-6.35, -0.55, -0.75, 2.25, 6.65, 1.60, { overhang: 0.48, slate: true, fasciaHex: PAL.steelDark, soffitHex: PAL.teakWood });
  return b.build();
}

function buildMinimarketIndomaret() {
  // 18x15.5 m FLAGSHIP STANDALONE INDOMARET POINT / FRESH (Full 8-Part Commercial Anatomy!):
  //  - Deep 6.2 m parking plaza: 4 perpendicular car stalls w/ wheel-stops + covered 5-moto shelter + 3D kanstin curb cut + drainage grate!
  //  - Deep 2.3 m colonnaded veranda on grounded steel columns w/ concrete plinth pedestals (authentic Indomaret anatomy!)
  //  - Elevated Point Coffee timber alfresco terrace w/ 2 patio umbrellas + bistro sets + standalone glass ATM shelter + Aqua gallon rack!
  //  - Framed recessed Indomaret lightbox w/ gooseneck floodlights + freestanding Twin-Post Monolith Totem (±X traffic signs)!
  const b = new LotBuilder(18.0, 15.5);
  const { zFac, zTerEdge, pylonX, pylonZ } = b.commercialPlazaBase({
    plazaD: 6.2, terraceD: 2.35, carCount: 4, motoCount: 5, motoShelter: true, binHex: 0x0f56b8, pylonSide: -1,
  });
  // Main 1-storey standalone pavilion (-8.45..+8.45, -7.35..zFac) + clerestory glass monitor crown!
  b.box(-8.45, 0.08, -7.35, 8.45, 4.65, zFac, PAL.plasterWhite, R_PLAST);
  b.box(-5.20, 4.65, -5.45, 5.20, 5.65, zFac - 1.25, PAL.plasterWhite, R_PLAST);
  b.window('+Z', 0.0, 4.78, zFac - 1.25, 9.40, 0.72, { panes: 4, frameHex: PAL.steelDark, sill: false });
  b.flatRoof(-5.20, -5.45, 5.20, zFac - 1.25, 5.65, { parapetH: 0.30, parapetHex: PAL.plasterWhite, copingHex: 0x0f56b8, addMech: false });
  // Recessed 3-bay dark-framed aluminum storefront behind deep concrete piers (`>= 0.50 m` recess!)
  for (const px of [-8.25, -4.15, 3.85, 8.25]) {
    b.boxC(px, 0.32, zFac + 0.24, 0.44, 3.35, 0.56, PAL.concreteLight, R_CONC);
  }
  b.window('+Z', -0.15, 0.36, zFac, 7.50, 3.05, { panes: 4, frameHex: PAL.steelDark, sill: false });
  b.window('+Z', -6.20, 0.36, zFac, 3.45, 3.05, { panes: 2, frameHex: PAL.steelDark, sill: false });
  // Standalone Glass ATM Shelter + Aqua Gallon Steel Display Cage neatly tucked on right veranda flank!
  b.atmShelter(5.45, 0.32, zFac + 0.62, 0x0f56b8);
  b.gallonRack(7.35, 0.32, zFac + 0.38);
  // Deep Colonnaded Porch Canopy (2.25 m projection!) on grounded steel columns with concrete pedestals!
  const canZ = zFac + 2.25;
  for (const cx of [-8.25, -4.15, 4.15, 8.25]) {
    b.boxC(cx, 0.32, canZ - 0.18, 0.44, 0.58, 0.44, PAL.concreteDark, R_CONC); // chamfered concrete pedestal
    b.boxC(cx, 0.90, canZ - 0.18, 0.18, 2.60, 0.18, PAL.steelSilver, R_STEEL); // steel porch column
  }
  // 3-band Indomaret fascia wrap (red top, cobalt blue mid, yellow lower + warm wood soffit underside!)
  b.box(-8.65, 3.45, zFac - 0.10, 8.65, 3.68, canZ, 0xf2c21a, R_STEEL);
  b.box(-8.65, 3.68, zFac - 0.10, 8.65, 4.24, canZ, 0x0f56b8, R_STEEL);
  b.box(-8.65, 4.24, zFac - 0.10, 8.65, 4.54, canZ, 0xd62424, R_STEEL);
  b.box(-8.55, 3.38, zFac + 0.05, 8.55, 3.46, canZ - 0.08, PAL.teakWood, R_WOOD);
  // Framed recessed Indomaret Lightbox Cabinet + iconic Gooseneck Floodlights!
  b.signLightbox(0.0, 3.48, canZ - 0.02, 5.20, 1.04, { frameHex: PAL.plasterWhite, trimHex: 0x0f56b8, depth: 0.20, goosenecks: true });
  // Elevated warm timber Point Coffee Alfresco Terrace Deck + 2 Patio Umbrellas on -X veranda extension!
  b.box(-8.45, 0.32, zFac + 0.12, -2.85, 0.44, zTerEdge + 0.45, PAL.teakWood, R_WOOD);
  b.patioUmbrella(-7.05, 0.44, zTerEdge - 0.65, 0x1f6b45);
  b.patioUmbrella(-4.35, 0.44, zTerEdge - 0.65, PAL.plasterCream);
  // Freestanding Indomaret Twin-Post Monolith Roadside Totem (±X double-sided signs!)
  b.pylonIndomaret(pylonX, pylonZ, 5.85);
  b.slidingEntry(zFac, 0x0f56b8);
  b.flatRoof(-8.45, -7.35, 8.45, zFac, 4.65, { parapetH: 0.45, parapetHex: PAL.plasterWhite, copingHex: 0xd62424, addMech: true });
  return b.build('Indomaret Point');
}

function buildMinimarketIndomaret2lt() {
  // 15x14.5 m Urban 2-Storey Indomaret Plaza (3 perpendicular car stalls + 4 moto stalls + colonnaded veranda + gooseneck lightbox + twin-post totem!)
  const b = new LotBuilder(15.0, 14.5);
  const { zFac, pylonX, pylonZ } = b.commercialPlazaBase({
    plazaD: 5.9, terraceD: 2.0, carCount: 3, motoCount: 4, motoShelter: true, binHex: 0x0f56b8, pylonSide: -1,
  });
  b.box(-7.15, 0.08, -6.85, 7.15, 7.65, zFac, PAL.plasterWhite, R_PLAST);
  // Signature tall vertical cobalt-blue aluminum portal tower on +X flank!
  b.box(4.85, 0.32, zFac - 0.04, 7.25, 8.35, zFac + 0.62, 0x0f56b8, R_STEEL);
  b.box(6.95, 0.32, zFac + 0.62, 7.25, 8.35, zFac + 0.80, 0xd62424, R_STEEL);
  b.window('+Z', -1.05, 0.36, zFac, 10.60, 3.00, { panes: 4, frameHex: PAL.steelDark, sill: false });
  b.atmShelter(5.95, 0.32, zFac + 0.65, 0x0f56b8);
  b.gallonRack(-6.25, 0.32, zFac + 0.36);
  // Colonnaded veranda columns + 3-band Indomaret canopy + framed gooseneck lightbox!
  const canZ = zFac + 1.85;
  for (const cx of [-6.95, -2.35, 2.35, 6.95]) {
    b.boxC(cx, 0.32, canZ - 0.16, 0.38, 0.54, 0.38, PAL.concreteDark, R_CONC);
    b.boxC(cx, 0.86, canZ - 0.16, 0.16, 2.58, 0.16, PAL.steelSilver, R_STEEL);
  }
  b.box(-7.30, 3.40, zFac, 7.30, 3.64, canZ, 0xf2c21a, R_STEEL);
  b.box(-7.30, 3.64, zFac, 7.30, 4.18, canZ, 0x0f56b8, R_STEEL);
  b.box(-7.30, 4.18, zFac, 7.30, 4.46, canZ, 0xd62424, R_STEEL);
  b.signLightbox(-0.60, 3.44, canZ - 0.02, 4.80, 0.98, { frameHex: PAL.plasterWhite, trimHex: 0x0f56b8, depth: 0.20, goosenecks: true });
  // Floor 2 modern louvers + ribbon windows + AC condensers
  b.window('+Z', -1.15, 4.95, zFac, 9.60, 1.95, { panes: 4, frameHex: PAL.steelDark, hood: true });
  b.acUnit('+Z', -6.35, 4.75, zFac);
  b.window('-Z', 0.0, 4.95, -6.85, 5.60, 1.55, { panes: 4 });
  b.pylonIndomaret(pylonX, pylonZ, 5.55);
  b.slidingEntry(zFac, 0x0f56b8);
  b.flatRoof(-7.15, -6.85, 7.15, zFac, 7.65, { parapetH: 0.55, parapetHex: PAL.plasterWhite, copingHex: 0x0f56b8 });
  return b.build('Indomaret');
}

function buildMinimarketAlfamart() {
  // 18x15.5 m FLAGSHIP STANDALONE ALFAMART (Authentic 8-Part Cantilevered Anatomy — NO front porch columns!):
  //  - Deep 6.2 m parking plaza: 4 perpendicular car stalls w/ wheel-stops + 5 yellow-striped moto stalls + 3D kanstin curb cut + drainage grate!
  //  - Cantilevered stepped crimson-yellow fascia on diagonal steel knee-brackets + stepped gable crown pediment!
  //  - Recessed 4-bay silver-framed aluminum storefront + framed recessed Alfamart lightbox + Aqua gallon rack + yellow bin!
  //  - Freestanding Alfamart Cantilevered L-Pole Roadside Pylon (±X double-sided traffic signs)!
  const b = new LotBuilder(18.0, 15.5);
  const { zFac, pylonX, pylonZ } = b.commercialPlazaBase({
    plazaD: 6.2, terraceD: 1.95, carCount: 4, motoCount: 5, motoShelter: false, motoLineHex: 0xf2c21a, binHex: 0xf2c21a, pylonSide: -1,
  });
  b.box(-8.45, 0.08, -7.35, 8.45, 4.85, zFac, PAL.plasterWhite, R_PLAST);
  // Signature Alfamart stepped crimson-yellow gable parapet crown!
  b.box(-8.60, 4.45, zFac - 0.15, 8.60, 5.15, zFac + 0.45, 0xd61c22, R_STEEL);
  b.box(-4.45, 5.15, zFac - 0.15, 4.45, 5.95, zFac + 0.52, 0xd61c22, R_STEEL);
  b.box(-4.55, 5.85, zFac - 0.15, 4.55, 6.08, zFac + 0.58, 0xf2c21a, R_STEEL);
  // Recessed 4-bay silver-framed aluminum storefront behind deep white concrete piers (`>= 0.50 m` recess!)
  for (const px of [-8.25, -4.15, 4.15, 8.25]) {
    b.boxC(px, 0.32, zFac + 0.26, 0.40, 3.30, 0.56, PAL.plasterWhite, R_CONC);
  }
  b.window('+Z', -6.20, 0.36, zFac, 3.55, 2.95, { panes: 2, frameHex: PAL.steelSilver, sill: false });
  b.window('+Z', 0, 0.36, zFac, 7.65, 2.95, { panes: 4, frameHex: PAL.steelSilver, sill: false });
  b.window('+Z', 6.20,  0.36, zFac, 3.55, 2.95, { panes: 2, frameHex: PAL.steelSilver, sill: false });
  b.gallonRack(7.35, 0.32, zFac + 0.40);
  // Cantilevered Red-Yellow-Blue Alfamart Fascia on DIAGONAL STEEL KNEE-BRACKETS (NO front columns!)
  const canZ = zFac + 1.55;
  b.box(-8.65, 3.42, zFac, 8.65, 3.64, canZ, 0x164fa8, R_STEEL);
  b.box(-8.65, 3.64, zFac, 8.65, 3.88, canZ, 0xf2c21a, R_STEEL);
  b.box(-8.65, 3.88, zFac, 8.65, 4.58, canZ, 0xd61c22, R_STEEL);
  b.box(-8.55, 3.36, zFac + 0.06, 8.55, 3.42, canZ - 0.08, PAL.plasterWhite, R_PLAST);
  // Diagonal steel knee-brackets on both outer flanks supporting the cantilevered canopy!
  for (const sx of [-8.35, 8.35]) {
    b.box(sx - 0.08, 2.45, zFac + 0.05, sx + 0.08, 3.42, zFac + 0.25, PAL.steelDark, R_STEEL);
    b.box(sx - 0.08, 2.95, zFac + 0.15, sx + 0.08, 3.42, canZ - 0.20, PAL.steelDark, R_STEEL);
  }
  // Framed recessed Alfamart Lightbox Cabinet bolted cleanly on front fascia!
  b.signLightbox(0.0, 3.52, canZ - 0.02, 5.20, 1.02, { frameHex: PAL.plasterWhite, trimHex: 0xd61c22, depth: 0.20, goosenecks: false });
  // Freestanding Alfamart Cantilevered L-Pole Roadside Pylon (±X double-sided signs!)
  b.pylonAlfamart(pylonX, pylonZ, 5.95);
  b.slidingEntry(zFac, 0xd61c22);
  // Pitched corrugated gable roof behind the stepped Alfamart crown!
  b.gableRoof(-8.35, -7.25, 8.35, zFac - 0.15, 4.85, 1.75, { ridgeAxis: 'X', overhang: 0.35, slate: true, wallHex: PAL.plasterWhite, fasciaHex: 0xd61c22 });
  return b.build('Alfamart');
}

function buildMinimarketAlfamidi() {
  // 20x16 m FLAGSHIP 2-STOREY ALFAMIDI SUPER NEIGHBORHOOD SUPERMARKET (5 perpendicular car stalls + 6 moto stalls + tall L-pole pylon!)
  const b = new LotBuilder(20.0, 16.0);
  const { zFac, pylonX, pylonZ } = b.commercialPlazaBase({
    plazaD: 6.4, terraceD: 2.10, carCount: 5, motoCount: 6, motoShelter: false, motoLineHex: 0xf2c21a, binHex: 0xc8161d, pylonSide: -1,
  });
  b.box(-9.55, 0.08, -7.55, 9.55, 8.15, zFac, PAL.plasterCharc, R_CONC);
  b.box(-9.58, 0.32, zFac - 0.04, 9.58, 3.65, zFac + 0.22, PAL.plasterWhite, R_PLAST);
  b.window('+Z', -4.25, 0.36, zFac + 0.22, 7.80, 3.05, { panes: 4, frameHex: PAL.steelDark, sill: false });
  b.window('+Z', 4.25,  0.36, zFac + 0.22, 7.80, 3.05, { panes: 4, frameHex: PAL.steelDark, sill: false });
  b.atmShelter(-8.45, 0.32, zFac + 0.72, 0xc8161d);
  b.slidingEntry(zFac + 0.22, 0xc8161d);
  b.gallonRack(8.45, 0.32, zFac + 0.42);
  // Deep cantilevered crimson-yellow Alfamidi Super Canopy on knee-brackets + framed lightbox!
  const canZ = zFac + 1.65;
  b.box(-9.75, 3.48, zFac, 9.75, 3.74, canZ, 0xf2c21a, R_STEEL);
  b.box(-9.75, 3.74, zFac, 9.75, 4.62, canZ, 0xc8161d, R_STEEL);
  b.signLightbox(0.0, 3.58, canZ - 0.02, 5.80, 1.06, { frameHex: PAL.plasterWhite, trimHex: 0xc8161d, depth: 0.20, goosenecks: false });
  for (const fx of [-9.35, -6.20, -3.10, 0.0, 3.10, 6.20, 9.35]) {
    b.box(fx - 0.14, 4.62, zFac, fx + 0.14, 8.35, zFac + 0.52, fx === 0 ? 0xc8161d : PAL.steelSilver, R_STEEL);
  }
  b.window('+Z', 0.0, 5.05, zFac, 17.40, 2.20, { panes: 4, frameHex: PAL.steelSilver });
  b.window('-Z', 0.0, 5.05, -7.55, 8.40, 1.65, { panes: 4 });
  b.pylonAlfamart(pylonX, pylonZ, 6.45);
  b.flatRoof(-9.55, -7.55, 9.55, zFac, 8.15, { parapetH: 0.65, parapetHex: PAL.plasterCharc, copingHex: 0xc8161d });
  return b.build('Alfamidi Super');
}

function buildMinimarketFamilyMart() {
  // 16x15 m FLAGSHIP FAMILYMART CAFE (Japanese-modern glass Kopi Susu cafe box + elevated timber eat-in terrace w/ 2 green umbrellas + 3 car + 5 moto plaza + slim monolith totem!)
  const b = new LotBuilder(16.0, 15.0);
  const { zFac, zTerEdge, pylonX, pylonZ } = b.commercialPlazaBase({
    plazaD: 6.0, terraceD: 2.35, carCount: 3, motoCount: 5, motoShelter: false, motoLineHex: PAL.plasterWhite, binHex: 0x009c4a, pylonSide: -1,
  });
  b.box(-7.55, 0.08, -7.05, 7.55, 7.35, zFac, PAL.plasterWhite, R_PLAST);
  // Protruding full-height glass Kopi Susu Keluarga cafe seating box on -X flank
  b.box(-7.50, 0.32, zFac, -2.15, 3.55, zFac + 1.05, PAL.plasterCharc, R_STEEL);
  b.window('+Z', -4.82, 0.44, zFac + 1.05, 4.85, 2.90, { panes: 3, frameHex: PAL.steelDark, sill: false });
  b.window('+X', zFac + 0.52, 0.44, -2.15, 0.85, 2.90, { panes: 1, frameHex: PAL.steelDark, sill: false });
  // Main store entrance on +X flank + elevated warm timber eat-in terrace deck w/ 2 green patio umbrellas!
  b.window('+Z', 2.65, 0.36, zFac, 8.80, 3.00, { panes: 4, frameHex: PAL.steelDark, sill: false });
  b.box(-7.50, 0.32, zFac + 1.05, -1.65, 0.44, zTerEdge + 0.35, PAL.teakWood, R_WOOD);
  b.patioUmbrella(-6.05, 0.44, zTerEdge - 0.55, 0x009c4a);
  b.patioUmbrella(-3.15, 0.44, zTerEdge - 0.55, 0x0078c1);
  // Japanese green-white-blue cantilevered canopy + teak soffit + framed FamilyMart lightbox!
  const canZ = zFac + 1.65;
  b.box(-7.75, 3.45, zFac, 7.75, 3.66, canZ, 0x0078c1, R_STEEL);
  b.box(-7.75, 3.66, zFac, 7.75, 4.18, canZ, 0xffffff, R_STEEL);
  b.box(-7.75, 4.18, zFac, 7.75, 4.44, canZ, 0x009c4a, R_STEEL);
  b.box(-7.65, 3.38, zFac + 0.06, 7.65, 3.46, canZ - 0.08, PAL.teakWood, R_WOOD);
  b.signLightbox(0.0, 3.48, canZ - 0.02, 5.00, 0.96, { frameHex: PAL.plasterWhite, trimHex: 0x009c4a, depth: 0.18, goosenecks: false });
  // Upper studio floor w/ warm timber slats & panoramic glass
  b.window('+Z', -2.15, 4.80, zFac, 7.80, 1.85, { panes: 4, frameHex: PAL.steelDark });
  b.woodSlats('+Z', 2.25, 7.15, 4.70, 6.95, zFac, 0.20, PAL.teakWood, 9);
  b.window('-Z', 0.0, 4.80, -7.05, 5.80, 1.55, { panes: 4 });
  b.pylonMonolith(pylonX, pylonZ, 5.45, PAL.plasterCharc, 0x009c4a);
  b.slidingEntry(zFac, 0x009c4a);
  b.flatRoof(-7.55, -7.05, 7.55, zFac, 7.35, { parapetH: 0.50, parapetHex: PAL.plasterWhite, copingHex: 0x009c4a });
  return b.build('FamilyMart');
}

function buildMinimarketLawson() {
  // 15x14.5 m FLAGSHIP LAWSON STATION (blue-white mansard station roof, projecting oden-bar counter window + terrace stools, 3 car + 4 moto plaza + station pylon!)
  const b = new LotBuilder(15.0, 14.5);
  const { zFac, zTerEdge, pylonX, pylonZ } = b.commercialPlazaBase({
    plazaD: 5.9, terraceD: 2.05, carCount: 3, motoCount: 4, motoShelter: false, motoLineHex: PAL.plasterWhite, binHex: 0x006bb6, pylonSide: -1,
  });
  b.box(-7.10, 0.08, -6.85, 7.10, 7.35, zFac, PAL.plasterWhite, R_PLAST);
  // Projecting glass oden-bar window counter + wooden outdoor counter stools on raised terrace!
  b.box(1.85, 0.32, zFac, 6.75, 1.18, zFac + 0.72, 0x006bb6, R_STEEL);
  b.window('+Z', 4.30, 1.18, zFac + 0.72, 4.45, 2.05, { panes: 3, frameHex: PAL.steelSilver, sill: false });
  b.box(2.05, 0.32, zFac + 0.72, 6.55, 0.96, zFac + 1.15, PAL.teakWood, R_WOOD); // outdoor oden counter ledge
  for (const sx of [2.65, 3.75, 4.85, 5.95]) b.boxC(sx, 0.32, zTerEdge - 0.45, 0.36, 0.62, 0.36, PAL.steelDark, R_STEEL);
  b.window('+Z', -2.65, 0.36, zFac, 8.20, 3.00, { panes: 4, frameHex: PAL.steelDark, sill: false });
  // Signature Lawson Station blue-white-crimson deep canopy + framed lightbox!
  b.slidingEntry(zFac, 0x006bb6);
  const canZ = zFac + 1.55;
  b.box(-7.30, 3.40, zFac, 7.30, 3.62, canZ, 0xd92836, R_STEEL);
  b.box(-7.30, 3.62, zFac, 7.30, 4.26, canZ, 0x006bb6, R_STEEL);
  b.box(-7.30, 4.26, zFac, 7.30, 4.46, canZ, 0xffffff, R_STEEL);
  b.signLightbox(0.0, 3.48, canZ - 0.02, 4.80, 0.96, { frameHex: PAL.plasterWhite, trimHex: 0x006bb6, depth: 0.18, goosenecks: false });
  for (const fx of [-6.80, -4.55, -2.25, 0.0, 2.25, 4.55, 6.80]) {
    b.box(fx - 0.08, 4.46, zFac, fx + 0.08, 7.35, zFac + 0.24, PAL.acpCool, R_STEEL);
  }
  b.window('+Z', -3.40, 4.90, zFac, 4.40, 1.75, { panes: 3, frameHex: 0x006bb6, hood: true });
  b.window('+Z', 3.40,  4.90, zFac, 4.40, 1.75, { panes: 3, frameHex: 0x006bb6, hood: true });
  b.pylonMonolith(pylonX, pylonZ, 5.45, 0x006bb6, 0xd92836);
  b.gableRoof(-7.10, -6.85, 7.10, zFac, 7.35, 1.65, { ridgeAxis: 'X', overhang: 0.48, slate: true, wallHex: PAL.plasterWhite, fasciaHex: 0x006bb6 });
  return b.build('Lawson Station');
}

function buildCafeKopiTropis(name) {
  // 17x15.5 m FLAGSHIP TROPICAL SPECIALTY COFFEE HOUSE (Kopi Kenangan / Mixue):
  //  - Deep 5.8 m parking plaza (4 perpendicular cars + 5 motos + 3D kanstin curb cut + drainage grate!)
  //  - Deep 3.0 m warm timber pergola alfresco terrace w/ 3 patio umbrellas, 4 bistro sets, lush planters & shade tree!
  //  - Framed facade lightbox + freestanding timber-steel roadside monolith totem!
  const b = new LotBuilder(17.0, 15.5);
  const { zFac, zTerEdge, pylonX, pylonZ } = b.commercialPlazaBase({
    plazaD: 5.8, terraceD: 3.0, carCount: 4, motoCount: 5, motoShelter: false, motoLineHex: PAL.plasterWhite, binHex: PAL.steelDark, terraceHex: PAL.teakWood, pylonSide: -1,
  });
  // Lush garden planter border & tropical shade tree on elevated cafe terrace
  b.box(-8.10, 0.32, zTerEdge - 0.55, -2.60, 0.72, zTerEdge - 0.05, PAL.concreteLight, R_CONC);
  b.box(-7.95, 0.72, zTerEdge - 0.48, -2.75, 1.15, zTerEdge - 0.12, PAL.hedgeMid, R_FABRIC);
  b.yardTree(-6.85, 0.32, zFac + 1.45, 0.95);
  // Flank the entrance with seating; keep the ramp axis clear.
  b.patioUmbrella(-4.15, 0.32, zFac + 1.55, PAL.awningCream);
  b.patioUmbrella(5.25,  0.32, zFac + 1.55, PAL.awningTerrac);
  // 2-storey cafe core (-7.95..+7.95, -7.25..zFac) + deep steel/timber pergola fascia + framed lightbox!
  b.box(-7.95, 0.08, -7.25, 7.95, 7.45, zFac, PAL.plasterWarm, R_PLAST);
  b.window('+Z', 0.0, 0.42, zFac, 13.60, 3.15, { panes: 4, frameHex: PAL.steelDark, sill: false });
  const canZ = zFac + 2.45;
  b.box(-8.15, 3.55, zFac, 8.15, 4.25, canZ, PAL.steelDark, R_STEEL);
  b.box(-7.95, 3.48, zFac + 0.05, 7.95, 3.56, canZ - 0.12, PAL.teakWood, R_WOOD);
  for (const px of [-7.90, -2.65, 2.65, 7.90]) b.boxC(px, 0.32, canZ - 0.15, 0.18, 3.24, 0.18, PAL.steelDark, R_STEEL);
  b.signLightbox(0.0, 3.55, canZ - 0.02, 4.80, 0.82, { frameHex: PAL.teakWood, trimHex: PAL.steelDark, depth: 0.18, goosenecks: true });
  b.balcony('+Z', -7.55, 7.55, 4.30, zFac, 1.25, { solidKickH: 0.25, glassRail: true });
  b.window('+Z', -2.25, 4.55, zFac, 8.20, 2.15, { panes: 4, frameHex: PAL.steelDark });
  b.woodSlats('+Z', 2.45, 7.45, 4.55, 7.05, zFac, 0.22, PAL.teakWood, 9);
  b.window('-Z', 0.0, 4.65, -7.25, 6.80, 1.65, { panes: 4 });
  b.pylonMonolith(pylonX, pylonZ, 5.35, PAL.steelDark, PAL.teakWood);
  b.slidingEntry(zFac, PAL.teakWood);
  b.hipRoof(-7.95, -7.25, 7.95, zFac, 7.45, 1.95, { overhang: 0.55, slate: true, fasciaHex: PAL.steelDark });
  return b.build(name);
}

function buildWartegBahari2lt() {
  // 10x9.5 m Iconic Jakarta Warteg Bahari / Warteg Modern (emerald-green & canary-yellow ceramic storefront,
  // angled glass food etalase, tiled dining terrace w/ timber posts, roster balcony & pitched terracotta roof!)
  const b = new LotBuilder(10.0, 9.5);
  const hw = 5.0, hd = 4.75;
  b.box(-hw, -0.18, -hd, hw, 0.08, hd, PAL.concreteDark, R_CONC, true);
  // Paved moto apron (+2.35..+4.70) + beveled kerb + REAL JakSim motorbike bays
  b.box(-hw + 0.06, 0.08, 2.15, hw - 0.06, 0.14, hd - 0.06, PAL.paverDrive, R_CONC);
  b.box(-hw, 0.06, hd - 0.10, hw, 0.11, hd, PAL.concreteLight, R_CONC);
  b.motoRow(-3.85, -0.85, 3.55, 3, 0.14, 0xf0be26);
  b.entryX = 3.45;
  b.paving(2.68, 2.25, 4.22, 4.62, 0.15, PAL.paverWarm, R_TILE);
  // Raised ceramic-tiled Warteg terrace & main 2-storey volume (-4.40..+1.35)
  b.box(-4.75, 0.14, -4.40, 4.75, 0.38, 2.25, PAL.paverWarm, R_TILE);
  b.box(-4.65, 0.38, -4.30, 4.65, 6.35, 1.35, PAL.plasterCream, R_PLAST);
  // Signature Warteg emerald-green ceramic tile lower facade + yellow accent band + glass etalase counter!
  b.box(-4.70, 0.38, 1.35, 2.48, 1.38, 1.85, 0x168c48, R_TILE);
  b.box(-4.72, 1.32, 1.35, 2.50, 1.50, 1.92, 0xf0be26, R_STEEL);
  b.window('+Z', -0.95, 1.50, 1.35, 6.40, 1.75, { panes: 4, frameHex: PAL.mullionLight, sill: false }); // food display etalase
  b.door('+Z', 3.45, 0.38, 1.35, 1.25, 2.35, PAL.teakWood);
  // Deep overhanging green-yellow Warteg veranda canopy + timber columns + dining benches inside porch
  b.box(-4.82, 3.10, 1.35, 4.82, 3.40, 2.55, 0xf0be26, R_STEEL);
  b.box(-4.82, 3.40, 1.35, 4.82, 3.92, 2.55, 0x168c48, R_STEEL);
  for (const px of [-4.55, 0.25, 4.55]) b.boxC(px, 0.38, 2.35, 0.18, 2.75, 0.18, PAL.darkWood, R_WOOD);
  b.box(-4.15, 0.38, 1.92, -0.45, 0.82, 2.28, PAL.teakWood, R_WOOD); // long wooden warteg bench
  // Upper floor residential balcony + roster breeze-block screen + overhanging terracotta hip roof
  b.balcony('+Z', -4.45, 4.45, 3.92, 1.35, 0.85, { solidKickH: 0.30, railHex: PAL.steelDark });
  b.window('+Z', -2.10, 4.25, 1.35, 2.75, 1.65, { panes: 3, hood: true });
  b.window('+Z', 2.15, 4.25, 1.35, 2.75, 1.65, { panes: 3, hood: true });
  b.window('-Z', 0.0, 4.25, -4.30, 3.60, 1.50, { panes: 3 });
  b.hipRoof(-4.65, -4.30, 4.65, 1.35, 6.35, 1.85, { overhang: 0.54, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });
  return b.build();
}

function buildRmPadang2lt() {
  // 16x14.5 m FLAGSHIP RM PADANG / RESTO MINANG (deep 5.8 m parking plaza: 3 perpendicular cars + 4 motos + Gonjong Minang upturned twin-peak roof + carved veranda!)
  const b = new LotBuilder(16.0, 14.5);
  const { zFac } = b.commercialPlazaBase({
    plazaD: 5.8, terraceD: 2.15, carCount: 3, motoCount: 4, motoShelter: false, motoLineHex: 0xf2c21a, binHex: 0x8b1e1b, pylonSide: 1,
  });
  b.box(-7.55, 0.08, -6.85, 7.55, 6.85, zFac, PAL.plasterCream, R_PLAST);
  for (const px of [-7.35, -2.45, 2.45, 7.35]) {
    b.boxC(px, 0.32, zFac + 0.22, 0.46, 3.50, 0.46, 0x8b1e1b, R_WOOD);
    b.boxC(px, 0.32, zFac + 0.22, 0.58, 0.46, 0.58, PAL.concreteLight, R_CONC);
  }
  b.window('+Z', -4.90, 0.45, zFac, 4.15, 2.85, { panes: 3, frameHex: PAL.teakWood, sill: false });
  b.door('+Z', 0.0, 0.32, zFac, 1.85, 2.65, PAL.darkWood);
  b.window('+Z', 4.90,  0.45, zFac, 4.15, 2.85, { panes: 3, frameHex: PAL.teakWood, sill: false });
  // Carved crimson & gold horizontal veranda canopy fascia + framed signboard!
  const canZ = zFac + 1.35;
  b.box(-7.75, 3.45, zFac, 7.75, 3.70, canZ, 0xd4a446, R_WOOD);
  b.box(-7.75, 3.70, zFac, 7.75, 4.30, canZ, 0x8b1e1b, R_WOOD);
  b.signLightbox(0.0, 3.55, canZ - 0.02, 4.80, 0.78, { frameHex: 0xd4a446, trimHex: 0x8b1e1b, depth: 0.16, registerSign: false,text:'MASAKAN PADANG' });
  b.window('+Z', -3.65, 4.65, zFac, 4.80, 1.75, { panes: 3, frameHex: PAL.teakWood, hood: true });
  b.window('+Z', 3.65,  4.65, zFac, 4.80, 1.75, { panes: 3, frameHex: PAL.teakWood, hood: true });
  b.woodSlats('+Z', -0.95, 0.95, 4.60, 6.55, zFac, 0.18, PAL.teakWood, 6);
  b.window('-Z', 0.0, 4.65, -6.85, 6.40, 1.55, { panes: 4 });
  b.gonjongRoof(-7.55, -6.85, 7.55, zFac, 6.85, 2.75, 0x8b1e1b);
  return b.build();
}

function buildRumahWarung2lt() {
  // 11x9.5 m Authentic Jakarta Rumah + Warung / Toko Kelontong / Laundry (shallow-deep wide frontage fits real 20 m blocks!)
  const b = new LotBuilder(11.0, 9.5);
  const hw = 5.5, hd = 4.75;
  b.box(-hw, -0.18, -hd, hw, 0.08, hd, PAL.concreteDark, R_CONC, true);
  b.box(-hw + 0.08, 0.08, 1.85, hw - 0.08, 0.14, hd - 0.06, PAL.paverDrive, R_CONC);
  b.box(-hw, 0.06, hd - 0.10, hw, 0.11, hd, PAL.concreteLight, R_CONC);
  // REAL JakSim motorbike bays in front of warung (ZERO fake static scooters!)
  b.addParkingBay(3.35, 3.55, 0.14, Math.PI * 0.5, 'moto');
  b.addParkingBay(2.25, 3.55, 0.14, Math.PI * 0.5, 'moto');
  // Main 2-storey house volume (-4.35..+1.65)
  b.box(-5.15, 0.08, -4.35, 5.15, 0.36, 1.75, PAL.concreteDark, R_CONC);
  b.box(-5.10, 0.36, -4.25, 5.10, 6.25, 1.65, PAL.plasterCream, R_PLAST);
  // Ground-floor Warung / Toko Kelontong left bay (-5.0..+1.15) w/ counter, glass etalase, striped canopy & porch bench
  b.box(-4.95, 0.36, 1.65, 1.15, 1.32, 2.35, PAL.acpTeal, R_PLAST);
  b.window('+Z', -1.90, 1.32, 1.65, 5.70, 1.65, { panes: 4, frameHex: PAL.mullionLight, sill: false });
  b.box(-5.05, 2.95, 1.65, 1.45, 3.38, 3.15, PAL.awningForest, R_FABRIC);
  b.box(-4.65, 0.14, 2.65, -0.85, 0.56, 3.10, PAL.teakWood, R_WOOD);
  // Right residential entrance + carport shade canopy
  b.door('+Z', 3.25, 0.36, 1.65, 1.10, 2.22, PAL.teakWood);
  b.monoRoof(1.45, 1.65, 5.10, 3.55, 3.12, 2.84, true, PAL.steelDark);
  // Upper floor balcony, beveled stringcourse & overhanging terracotta hip roof
  b.box(-5.22, 3.35, -4.32, 5.22, 3.54, 1.78, PAL.concreteLight, R_CONC);
  b.balcony('+Z', -4.85, 4.85, 3.54, 1.65, 0.85, { solidKickH: 0.28, railHex: PAL.steelDark });
  b.window('+Z', -2.35, 3.85, 1.65, 3.05, 1.75, { panes: 3, hood: true });
  b.window('+Z', 2.45, 3.85, 1.65, 2.85, 1.75, { panes: 3, hood: true });
  b.acUnit('+Z', 4.25, 3.60, 1.65);
  b.window('-Z', 0.0, 3.95, -4.25, 3.80, 1.55, { panes: 3 });
  b.hipRoof(-5.10, -4.25, 5.10, 1.65, 6.25, 1.85, { overhang: 0.54, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });
  return b.build();
}

function buildWarungWarkop1lt() {
  // 9x9 m Standalone 1-Storey Warkop / Kedai Kopi + Gorengan w/ beveled terrace, timber veranda, shade tree & REAL moto bays!
  const b = new LotBuilder(9.0, 9.0);
  const hw = 4.5, hd = 4.5;
  b.box(-hw, -0.18, -hd, hw, 0.08, hd, PAL.concreteDark, R_CONC, true);
  b.box(-hw + 0.08, 0.08, -hd + 0.12, hw - 0.08, 0.14, hd - 0.06, PAL.paverDrive, R_CONC);
  b.box(-hw, 0.06, hd - 0.10, hw, 0.11, hd, PAL.concreteLight, R_CONC);
  // Warm brick low perimeter wall + shade tree in yard corner
  b.box(-hw, 0.08, -hd, hw, 1.65, -hd + 0.18, PAL.plasterBrick, R_PLAST);
  b.box(-hw, 0.08, -hd, -hw + 0.18, 1.55, hd - 0.20, PAL.plasterBrick, R_PLAST);
  b.yardTree(3.25, 0.14, 1.65, 0.88);
  // 1-storey warkop pavilion (-4.1..+2.2, -4.05..+0.45)
  b.box(-4.15, 0.14, -4.05, 2.35, 3.45, 0.45, PAL.plasterWarm, R_PLAST);
  b.box(-4.05, 0.34, 0.45, 2.15, 1.28, 1.15, PAL.awningMustard, R_PLAST);
  b.window('+Z', -0.95, 1.28, 0.45, 5.40, 1.65, { panes: 4, frameHex: PAL.mullionWarm, sill: false });
  b.monoRoof(-4.25, 0.40, 2.65, 2.55, 3.35, 2.68, false, PAL.darkWood);
  for (const px of [-4.05, -0.80, 2.45]) b.boxC(px, 0.14, 2.40, 0.16, 2.58, 0.16, PAL.darkWood, R_WOOD);
  b.box(-3.65, 0.14, 1.55, -1.65, 0.80, 2.15, PAL.teakWood, R_WOOD);
  b.box(-0.25, 0.14, 1.55, 1.65, 0.80, 2.15, PAL.teakWood, R_WOOD);
  // REAL JakSim parked motorbike bays (ZERO fake static scooters!)
  b.addParkingBay(-2.45, 3.45, 0.14, Math.PI * 0.5, 'moto');
  b.addParkingBay(-1.35, 3.45, 0.14, Math.PI * 0.5, 'moto');
  b.addParkingBay(1.45, 3.45, 0.14, Math.PI * 0.5, 'moto');
  b.hipRoof(-4.15, -4.05, 2.35, 0.45, 3.45, 1.45, { overhang: 0.48, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });
  return b.build();
}

function buildBengkelMotor1lt() {
  // 11x9.5 m Authentic Jakarta Bengkel Motor & Cuci Steam (open steel-truss workshop bay, corrugated gable roof,
  // yellow-black safety bollards, side spare-part office glass box & REAL moto bays!)
  const b = new LotBuilder(11.0, 9.5);
  const hw = 5.5, hd = 4.75;
  b.box(-hw, -0.18, -hd, hw, 0.08, hd, PAL.concreteDark, R_CONC, true);
  b.box(-hw + 0.06, 0.08, -hd + 0.08, hw - 0.06, 0.14, hd - 0.06, PAL.concreteBase, R_CONC);
  b.box(-hw, 0.06, hd - 0.10, hw, 0.11, hd, PAL.concreteLight, R_CONC);
  // Rear workshop masonry wall + side steel structural H-columns + open front service bays!
  b.box(-5.25, 0.14, -4.45, 5.25, 3.85, -3.95, PAL.plasterStone, R_CONC);
  b.box(-5.25, 0.14, -4.45, -4.85, 3.85, 1.45, PAL.plasterStone, R_CONC);
  // Enclosed spare-part & cashier glass office on +X flank (+2.05..+5.25)
  b.box(2.05, 0.14, -4.35, 5.25, 3.65, 1.45, PAL.plasterWhite, R_PLAST);
  b.window('+Z', 3.65, 0.45, 1.45, 2.65, 2.55, { panes: 3, frameHex: PAL.steelDark, sill: false });
  // Open steel workshop portal pillars + red/yellow bengkel fascia sign band
  for (const px of [-5.05, -1.55, 1.95, 5.10]) b.boxC(px, 0.14, 1.40, 0.22, 3.70, 0.22, PAL.steelDark, R_STEEL);
  b.box(-5.30, 3.35, 1.25, 5.30, 3.62, 1.85, 0xf2c21a, R_STEEL);
  b.box(-5.30, 3.62, 1.25, 5.30, 4.18, 1.85, 0xc8161d, R_STEEL);
  // Mechanic workbench & tire rack inside bay + yellow-black safety curb bollards
  b.box(-4.65, 0.14, -3.85, 1.65, 0.95, -3.15, PAL.steelDark, R_STEEL);
  for (const bx of [-4.95, 5.05]) b.boxC(bx, 0.14, 4.15, 0.26, 0.72, 0.26, 0xf2c21a, R_STEEL);
  // Corrugated industrial gable roof + clerestory ridge monitor
  b.gableRoof(-5.25, -4.45, 5.25, 1.55, 3.85, 1.65, { ridgeAxis: 'X', overhang: 0.45, slate: true, wallHex: PAL.plasterStone, fasciaHex: PAL.steelDark });
  // REAL JakSim motorbikes parked inside service bays & apron!
  b.addParkingBay(-3.35, 0.25, 0.14, Math.PI * 0.5, 'moto');
  b.addParkingBay(-0.25, 0.25, 0.14, Math.PI * 0.5, 'moto');
  b.addParkingBay(-2.15, 3.45, 0.14, Math.PI * 0.5, 'moto');
  b.addParkingBay(0.85, 3.45, 0.14, Math.PI * 0.5, 'moto');
  return b.build();
}

function buildMushollaKampung() {
  // 12x10.5 m Authentic Jakarta Musholla Lingkungan (2-tier Javanese Tajug pyramid terracotta roof + copper mustaka finial,
  // arched perimeter serambi colonnade, geometric cream roster breeze-block walls & shaded wudhu side wing!)
  const b = new LotBuilder(12.0, 10.5);
  const hw = 6.0, hd = 5.25;
  b.box(-hw, -0.18, -hd, hw, 0.08, hd, PAL.concreteDark, R_CONC, true);
  b.box(-hw + 0.08, 0.08, -hd + 0.08, hw - 0.08, 0.14, hd - 0.06, PAL.paverWarm, R_TILE);
  // Green courtyard front hedge + shade tree on -X flank
  b.box(-5.65, 0.14, 2.45, -2.85, 0.20, 4.95, PAL.lawnGreen, R_FABRIC);
  b.yardTree(-4.45, 0.20, 3.65, 0.92);
  // Elevated clean prayer plinth (stepped marble/tile podium)
  b.box(-4.85, 0.14, -4.45, 4.85, 0.34, 2.45, PAL.concreteLight, R_CONC);
  b.box(-4.65, 0.34, -4.25, 4.65, 0.52, 2.25, PAL.plasterWhite, R_TILE);
  // Inner sanctuary prayer hall (-3.35..+3.35, -3.65..+0.85) w/ geometric emerald-cream roster breeze walls
  b.box(-3.35, 0.52, -3.65, 3.35, 4.15, 0.85, PAL.plasterWhite, R_PLAST);
  b.box(-3.40, 0.52, 0.85, 3.40, 1.35, 0.98, 0x1e6b45, R_TILE); // emerald ceramic dado trim
  b.door('+Z', 0.0, 0.52, 0.85, 1.55, 2.45, PAL.teakWood);
  b.window('+Z', -2.05, 1.35, 0.85, 1.45, 1.85, { panes: 2, frameHex: PAL.teakWood, hood: true });
  b.window('+Z', 2.05, 1.35, 0.85, 1.45, 1.85, { panes: 2, frameHex: PAL.teakWood, hood: true });
  // Perimeter serambi arcade columns around open shaded veranda!
  for (const px of [-4.45, -2.20, 2.20, 4.45]) {
    b.boxC(px, 0.52, 2.05, 0.30, 3.55, 0.30, PAL.plasterWhite, R_CONC);
    b.boxC(px, 0.52, 2.05, 0.42, 0.45, 0.42, 0x1e6b45, R_TILE);
  }
  b.box(-4.65, 3.85, 1.85, 4.65, 4.22, 2.25, PAL.plasterWhite, R_PLAST); // veranda entablature beam
  // Covered wudhu / ablution annex on +X side
  b.box(3.35, 0.34, -3.45, 5.45, 2.95, 0.35, PAL.plasterCream, R_PLAST);
  b.monoRoof(3.35, -3.55, 5.65, 0.55, 3.25, 2.75, false, PAL.plasterWhite);
  // Iconic 2-tier stepped Javanese Tajug pyramid terracotta roof + copper mustaka finial!
  b.tajugRoof(-4.55, -4.15, 4.55, 2.15, 4.15, 1.65, 1.45);
  // REAL JakSim motorbike bays on front-right courtyard
  b.addParkingBay(2.25, 3.85, 0.14, Math.PI * 0.5, 'moto');
  b.addParkingBay(3.35, 3.85, 0.14, Math.PI * 0.5, 'moto');
  return b.build();
}

function buildKostBetawi3lt() {
  // 12x10 m 3-Storey Jakarta Rumah Kost (cantilevered open corridor balconies, warm terracotta roster stairwell tower,
  // rhythmic room doors/windows, overhanging terracotta hip roof & REAL JakSim moto bays!)
  const b = new LotBuilder(12.0, 10.0);
  const hw = 6.0, hd = 5.0;
  b.box(-hw, -0.18, -hd, hw, 0.08, hd, PAL.concreteDark, R_CONC, true);
  b.box(-hw + 0.06, 0.08, 2.05, hw - 0.06, 0.14, hd - 0.06, PAL.paverDrive, R_CONC);
  b.box(-hw, 0.06, hd - 0.10, hw, 0.11, hd, PAL.concreteLight, R_CONC);
  // Low perimeter fence with wide open moto entrance gate
  b.box(-hw, 0.08, hd - 0.18, -1.85, 1.15, hd - 0.04, PAL.plasterSand, R_PLAST);
  b.box(3.45, 0.08, hd - 0.18, hw, 1.15, hd - 0.04, PAL.plasterSand, R_PLAST);
  // 3-storey main block (-5.55..+5.55, -4.55..+1.85) + terracotta roster stairwell tower on -X flank
  b.box(-5.55, 0.08, -4.55, 5.55, 9.65, 1.85, PAL.plasterCream, R_PLAST);
  b.box(-5.65, 0.35, 1.85, -3.45, 9.75, 2.45, PAL.plasterTerrac, R_PLAST); // stairwell roster shaft
  for (let row = 0; row < 7; row++) {
    b.box(-5.50, 1.25 + row * 1.15, 2.38, -3.60, 1.50 + row * 1.15, 2.52, PAL.concreteDark, R_CONC);
  }
  // 3 floors of cantilevered concrete corridor balconies & rhythmic kost rooms
  for (let fl = 0; fl < 3; fl++) {
    const yf = 0.38 + fl * 3.05;
    if (fl > 0) b.balcony('+Z', -3.35, 5.45, yf, 1.85, 0.98, { solidKickH: 0.32, railHex: PAL.steelDark });
    for (const rx of [-1.85, 1.05, 3.85]) {
      b.door('+Z', rx - 0.60, yf, 1.85, 0.88, 2.10, PAL.teakWood);
      b.window('+Z', rx + 0.55, yf + 0.72, 1.85, 1.05, 1.35, { panes: 2, frameHex: PAL.mullionDark });
    }
    b.window('-Z', 0.0, yf + 0.75, -4.55, 6.80, 1.40, { panes: 4 });
  }
  b.hipRoof(-5.55, -4.55, 5.55, 1.85, 9.65, 2.05, { overhang: 0.55, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });
  // REAL JakSim resident motorbike bays
  b.addParkingBay(-0.85, 3.65, 0.14, Math.PI * 0.5, 'moto');
  b.addParkingBay(0.35, 3.65, 0.14, Math.PI * 0.5, 'moto');
  b.addParkingBay(1.55, 3.65, 0.14, Math.PI * 0.5, 'moto');
  b.addParkingBay(2.65, 3.65, 0.14, Math.PI * 0.5, 'moto');
  return b.build();
}

function buildRukoHeritage2lt() {
  // 10x10 m Classic Jakarta Heritage Ruko (Pasar Baru / Cikini / Menteng / Pecenongan:
  // classical colonial colonnade arcade kaki-lima, tall louvered teak upper shutters, ornate stepped pediment & terracotta hip roof!)
  const b = new LotBuilder(10.0, 10.0);
  const { zFac } = b.rukoBase(2.85, false); // hd = 5.0 -> zFac = 2.15
  b.box(-4.88, 0.08, -4.65, 4.88, 7.65, zFac, PAL.plasterCream, R_PLAST);
  // Classical colonial arcade piers + recessed shady kaki-lima shopfronts
  for (const px of [-4.65, -1.55, 1.55, 4.65]) {
    b.boxC(px, 0.29, zFac + 0.55, 0.48, 3.55, 0.48, PAL.plasterWhite, R_CONC);
    b.boxC(px, 0.29, zFac + 0.55, 0.62, 0.42, 0.62, PAL.concreteLight, R_CONC);
  }
  b.box(-4.92, 3.65, zFac, 4.92, 4.12, zFac + 0.88, PAL.plasterWhite, R_CONC); // deep classical entablature cornice!
  b.window('+Z', -3.10, 0.42, zFac, 2.45, 2.85, { panes: 3, frameHex: PAL.darkWood, sill: false });
  b.door('+Z', 0.0, 0.29, zFac, 1.55, 2.65, PAL.darkWood);
  b.window('+Z', 3.10, 0.42, zFac, 2.45, 2.85, { panes: 3, frameHex: PAL.darkWood, sill: false });
  // Floor 2 tall heritage windows w/ wooden shutter flanks & ornate stepped gable parapet
  for (const wx of [-3.05, 0.0, 3.05]) {
    b.window('+Z', wx, 4.45, zFac, 1.75, 2.25, { panes: 2, frameHex: PAL.teakWood, transom: true, hood: true });
    b.box(wx - 1.12, 4.45, zFac, wx - 0.88, 6.65, zFac + 0.14, PAL.awningForest, R_WOOD); // heritage shutters!
    b.box(wx + 0.88, 4.45, zFac, wx + 1.12, 6.65, zFac + 0.14, PAL.awningForest, R_WOOD);
  }
  b.box(-4.94, 7.45, zFac - 0.10, 4.94, 8.25, zFac + 0.28, PAL.plasterWhite, R_PLAST);
  b.box(-2.45, 8.25, zFac - 0.10, 2.45, 8.85, zFac + 0.34, PAL.plasterWhite, R_PLAST); // stepped colonial pediment!
  b.window('-Z', 0.0, 4.55, -4.65, 4.20, 1.65, { panes: 4 });
  b.hipRoof(-4.88, -4.65, 4.88, zFac - 0.10, 7.65, 1.95, { overhang: 0.48, slate: false, fasciaHex: PAL.plasterWhite, soffitHex: PAL.teakWood });
  return b.build();
}

function buildApotekKlinik2lt(primary = 0x168c3e, accent = 0xf2c21a, format = 'clinic') {
  // 15x14.5 m FLAGSHIP APOTEK K-24 + KLINIK PLAZA (3 perpendicular car stalls + 4 moto stalls + trolley ramp + framed lightbox + emerald-yellow roadside pylon!)
  const b = new LotBuilder(15.0, 14.5);
  const { zFac, pylonX, pylonZ } = b.commercialPlazaBase({
    plazaD: 5.9, terraceD: 2.0, carCount: 3, motoCount: 4, motoShelter: format === 'dispensary', binHex: primary, pylonSide: -1,
  });
  b.box(-7.10, 0.08, -6.85, 7.10, 7.65, zFac, PAL.plasterWhite, R_PLAST);
  b.window('+Z', 0.0, 0.36, zFac, 12.20, 3.00, { panes: 4, frameHex: PAL.mullionLight, sill: false });
  const canZ = zFac + 1.55;
  b.box(-7.30, 3.38, zFac, 7.30, 3.62, canZ, accent, R_STEEL);
  b.box(-7.30, 3.62, zFac, 7.30, 4.35, canZ, primary, R_STEEL);
  b.signLightbox(0, 3.48, canZ - 0.02, 2.85, 1.38, { frameHex: PAL.plasterWhite, trimHex: primary });
  if (format === 'beauty') {
    b.window('+Z', -1.7, 4.55, zFac, 9.75, 2.65, { panes: 6, frameHex: PAL.steelSilver });
    b.woodSlats('+Z', 3.45, 6.95, 4.35, 7.65, zFac, 0.38, primary, 8);
    for (const x of [-6.5, 6.5]) b.boxC(x, 0.32, zFac + 0.66, 0.52, 3.06, 1.32, primary, R_STEEL);
  } else {
    b.window('+Z', 0, 4.85, zFac, 11.8, 2.05, { panes: 4, frameHex: PAL.mullionLight, hood: true });
    for (const fx of [-6.95, -2.35, 2.35, 6.95]) b.box(fx - 0.12, 4.35, zFac, fx + 0.12, 7.75, zFac + 0.42, primary, R_STEEL);
    if (format === 'dispensary') {
      b.box(-6.1, 0.32, zFac + 0.22, -3.2, 1.32, zFac + 0.8, primary, R_STEEL);
      b.box(-6.2, 1.32, zFac + 0.16, -3.1, 1.4, zFac + 0.9, accent, R_STEEL);
      b.box(3.55, 0.32, zFac + 0.3, 6.2, 0.79, zFac + 0.82, PAL.teakWood, R_WOOD);
    }
  }
  b.window('-Z', 0.0, 4.85, -6.85, 5.80, 1.65, { panes: 4 });
  b.pylonMonolith(pylonX, pylonZ, 5.55, primary, accent);
  b.slidingEntry(zFac, primary);
  b.flatRoof(-7.10, -6.85, 7.10, zFac, 7.65, { parapetH: 0.56, parapetHex: PAL.plasterWhite, copingHex: primary });
  return b.build(format==='beauty'?'Watsons':format==='dispensary'?'Kimia Farma':'Apotek K-24');
}

function buildBankKcp3lt(name) {
  // 18x16 m FLAGSHIP COMMERCIAL BRANCH BANK KCP (BCA / Mandiri):
  //  - Deep 6.4 m parking plaza (4 perpendicular cars + 4 motos + Pos Satpam security booth + 3D kanstin curb cut + drainage grate!)
  //  - Granite lobby podium + ATM gallery + cantilevered banking canopy + framed lightbox + corporate granite-navy monolith totem!
  const b = new LotBuilder(18.0, 16.0);
  const { zFac, pylonX, pylonZ } = b.commercialPlazaBase({
    plazaD: 6.4, terraceD: 2.15, carCount: 4, motoCount: 4, motoShelter: false, motoLineHex: PAL.plasterWhite, binHex: 0x004b93, pylonSide: -1,
  });
  b.box(-8.55, 0.08, -7.55, 8.55, 11.15, zFac, PAL.plasterWhite, R_PLAST);
  b.box(-8.62, 0.32, zFac - 0.04, 8.62, 4.15, zFac + 0.28, PAL.plasterCharc, R_CONC);
  b.window('+Z', -1.05, 0.42, zFac + 0.28, 13.40, 3.15, { panes: 4, frameHex: PAL.steelSilver, sill: false });
  b.atmShelter(6.95, 0.32, zFac + 0.72, 0x004b93);
  b.slidingEntry(zFac + 0.28, 0x004b93);
  const canZ = zFac + 1.65;
  b.box(-8.75, 3.60, zFac + 0.20, 8.75, 4.46, canZ, 0x004b93, R_STEEL);
  b.signLightbox(0.0, 3.64, canZ - 0.02, 5.40, 0.94, { frameHex: PAL.steelSilver, trimHex: 0x004b93, depth: 0.20, goosenecks: false });
  // Compact Pos Satpam security booth at front-right corner strictly inside lot
  b.box(6.75, 0.13, 5.65, 8.35, 2.55, 7.15, PAL.plasterCharc, R_CONC);
  b.window('+Z', 7.55, 1.05, 7.15, 1.15, 0.95, { panes: 2, frameHex: PAL.steelSilver, sill: false });
  b.window('+Z', 0.0, 4.95, zFac, 14.80, 2.25, { panes: 4, frameHex: PAL.steelDark });
  b.window('+Z', 0.0, 7.95, zFac, 14.80, 2.25, { panes: 4, frameHex: PAL.steelDark });
  for (const fx of [-8.40, -4.20, 0.0, 4.20, 8.40]) b.box(fx - 0.16, 4.46, zFac, fx + 0.16, 11.35, zFac + 0.46, PAL.acpCool, R_CONC);
  b.window('-Z', 0.0, 5.10, -7.55, 8.40, 1.75, { panes: 4 });
  b.window('-Z', 0.0, 8.10, -7.55, 8.40, 1.75, { panes: 4 });
  b.pylonMonolith(pylonX, pylonZ, 5.95, PAL.plasterCharc, 0x004b93);
  b.flatRoof(-8.55, -7.55, 8.55, zFac, 11.15, { parapetH: 0.65, parapetHex: PAL.plasterWhite, copingHex: 0x004b93 });
  return b.build(name);
}

const BUILDERS = Object.freeze({
  // Full-environment wide residential estates & 1-3 storey houses
  house_estate_backyard_14x14: buildHouseEstateBackyard14x14,
  house_pavilion_12x13:    buildHousePavilion12x13,
  house_tropis_wide_12x9:  buildHouseTropisWide12x9,
  house_modern_lshape_14x10: buildHouseModernLshape14x10,
  house_bungalow_1lt:      buildHouseBungalow1lt,
  house_tropis_mod_a:      buildHouseTropisModA,
  house_japandi_gable:     buildHouseJapandiGable,
  house_minimalis_balkon:  buildHouseMinimalisBalkon,
  house_betawi_limasan:    buildHouseBetawiLimasan,
  house_tumbuh_2lt:        buildHouseTumbuh2Lt,
  house_industrial_roster: buildHouseIndustrialRoster,
  house_courtyard_L:       buildHouseCourtyardL,
  house_scandi_compact:    buildHouseScandiCompact,
  house_modern_3lt_step:   buildHouseModern3ltStep,
  house_petak_tropis_6x8:  buildHousePetakTropis6x8,
  house_kost_jakarta_6x8:  buildHouseKostJakarta6x8,
  house_gang_betawi_5x7:   buildHouseGangBetawi5x7,
  house_villa_menteng:     buildHouseVillaMenteng,
  house_villa_kontemp:     buildHouseVillaKontemp,
  // Multi-unit townhouse blocks, Kost & mid-rise apartments (2-6 storeys!)
  townhouse_tropis_pair_2lt: buildTownhouseTropisPair2lt,
  townhouse_row3_3lt:      buildTownhouseRow3_3lt,
  kost_betawi_3lt:         buildKostBetawi3lt,
  apt_kost_eksklusif_4lt:  buildAptKostEksklusif4lt,
  apt_rusun_courtyard_4lt: buildAptRusunCourtyard4lt,
  apt_residence_5lt:       buildAptResidence5lt,
  apt_boutique_stepped_6lt:buildAptBoutiqueStepped6lt,
  // Corner / Hook assets (2 active street facades)
  corner_house_tropis:     buildCornerHouseTropis,
  corner_house_modern:     buildCornerHouseModern,
  corner_house_compact_7x8:buildCornerHouseCompact7x8,
  // Distinct Standalone Official Jakarta Brand Buildings (ZERO shared template!)
  minimarket_indomaret:    buildMinimarketIndomaret,
  minimarket_indomaret_2lt:buildMinimarketIndomaret2lt,
  minimarket_alfamart:     buildMinimarketAlfamart,
  minimarket_alfamidi:     buildMinimarketAlfamidi,
  minimarket_familymart:   buildMinimarketFamilyMart,
  minimarket_lawson:       buildMinimarketLawson,
  cafe_kopi_tropis:        buildCafeKopiTropis,
  apotek_klinik_2lt:       buildApotekKlinik2lt,
  apotek_kimia_farma:      () => buildApotekKlinik2lt(0x144c8c, 0xf2781c, 'dispensary'),
  toko_watsons:            () => buildApotekKlinik2lt(0x009d9d, 0xe52616, 'beauty'),
  bank_kcp_3lt:            buildBankKcp3lt,
  // Authentic Indonesian Regional Culinary, Neighborhood Service, Civic & Heritage Ruko
  warteg_bahari_2lt:       buildWartegBahari2lt,
  rm_padang_2lt:           buildRmPadang2lt,
  rumah_warung_2lt:        buildRumahWarung2lt,
  warung_warkop_1lt:       buildWarungWarkop1lt,
  bengkel_motor_1lt:       buildBengkelMotor1lt,
  musholla_kampung:        buildMushollaKampung,
  ruko_heritage_2lt:       buildRukoHeritage2lt,
  ruko_modern_acp_3lt:     buildRukoModernAcp3lt,
  ruko_retro_2lt:          buildRukoRetro2lt,
  ruko_cafe_glass_3lt:     buildRukoCafeGlass3lt,
  ruko_klinik_3lt:         buildRukoKlinik3lt,
  ruko_compact_2lt_5x9:    buildRukoCompact2lt5x9,
  ruko_minimarket_8x10:    buildRukoMinimarket8x10,
  ruko_double_3lt:         buildRukoDouble3lt,
  ruko_block3_3lt:         buildRukoBlock3_3lt,
  ruko_midrise_4lt:        buildRukoMidrise4lt,
  office_midrise_5lt:      buildOfficeMidrise5lt,
  corner_ruko_3lt:         buildCornerRuko3lt,
  corner_ruko_cafe_2lt:    buildCornerRukoCafe2lt,
  pocket_park_6x6:         buildPocketPark6x6,
  ...createCivicPublicBuilders({
    LotBuilder,
    PAL,
    R: { CONC: R_CONC, PLAST: R_PLAST, WOOD: R_WOOD, BRUSH: R_BRUSH, STEEL: R_STEEL, FABRIC: R_FABRIC, TILE: R_TILE },
  }),
});

/**
 * Build all 58 architectural lot geometries once (standalone brands, Indonesian regional culinary/service/civic,
 * wide full-detail residences, apartments & rukos — ZERO fake vehicles, 100% real JakSim parkingBays!).
 */
function buildBlockMember(spec) {
  const { w, d, plan: p } = spec;
  const b = new LotBuilder(w, d);
  const edge = w/2, front = p.frontage, walk = p.walkBack, wall = p.levels[0].face;
  const a = p.halfWidth, home = p.side !== 0, y = p.walkY;
  const accent = { shutters: PAL.awningForest, terrace: PAL.plasterTerrac, loggia: PAL.steelBlue,
    garden: PAL.teakWood, fins: PAL.steelTeal, screen: PAL.awningMustard }[p.facade]??p.palette[1];
  const plaster = p.palette[0];
  const veranda=p.type==='betawi', tower=p.type==='tower';
  b.box(-edge, p.foundation.bottom, -front, edge, y, front, PAL.concreteBase, R_CONC);
  b.paving(-edge, walk, edge, front - 0.2, y+0.004, PAL.paverWarm, R_TILE);
  b.paving(-edge, front-0.2, edge, front-0.03, y+0.008, PAL.steelDark, R_STEEL);
  for (let x = -edge+0.5; x < edge; x += 1) {
    b.paving(x-0.015, walk, x+0.015, front-0.2, y+0.009, PAL.concreteDark);
    b.paving(x-0.04, front-0.2, x+0.04, front-0.03, y+0.012, PAL.steelSilver, R_STEEL);
  }
  b.paving(p.entry-0.8, p.porch, p.entry+0.8, walk, y+0.006, PAL.paverWarm, R_TILE);
  b.box(-a, y, p.rear, a, p.levels[0].base, wall, PAL.concreteDark, R_CONC);
  const porch0 = home ? Math.min(p.entry-0.97, -p.side*(a-0.12)) : -a;
  const porch1 = home ? Math.max(p.entry+0.97, -p.side*(a-0.12)) : a;
  b.box(porch0, y, wall, porch1, 0.32, p.porch, PAL.paverWarm, R_TILE);
  b.box(p.entry-0.8, y, p.porch, p.entry+0.8, 0.23, p.porch+0.22, PAL.concreteLight, R_CONC);
  const lampZ=wall+p.awning.depth-.2;
  b.boxC(p.entry,p.awning.bottom-.075,lampZ,.38,.075,.28,PAL.steelDark,R_STEEL);
  b.boxC(p.entry,p.awning.bottom-.16,lampZ,.30,.085,.21,0xffe5ab,2);
  if (home) {
    const drive = p.drive, garden = -p.side * (edge-1.05);
    const span=p.parking.length===2?2.94:1.56;
    b.paving(drive-span, wall, drive+span, walk, y+0.006, PAL.paverDrive);
    b.monoRoof(drive-span, wall-0.05, drive+span, walk-0.32, 3.19, 2.79, true, PAL.steelDark);
    for (const x of [drive-span+.11, drive+span-.11]) b.boxC(x,y,walk-0.44,0.13,2.68,0.13,PAL.steelDark,R_STEEL);
    if(w>=10){
      const x=(garden+p.entry)*.5;
      b.boxC(x,y,(walk+p.porch)/2,Math.abs(garden-p.entry)-1.96,.16,walk-p.porch-.5,0x674332,R_CONC);
      for(let i=0;i<5;i++)b.boxC(x,.30,p.porch+.75+i*.77,.76,.32+.13*(i%3),.68,i%2?0x647939:0x477049,R_FABRIC);
    }
    b.box(garden-0.85,y,p.porch,garden+0.85,0.22,walk-0.18,PAL.lawnGreen,R_FABRIC);
    b.boxC(garden,0.22,walk-0.78,1.42,0.72,0.64,PAL.hedgeMid,R_FABRIC);
    b.boxC(garden,y,walk-0.16,1.76,0.92,0.16,plaster,R_PLAST);
    // Open wicket: hinge and folded leaf stay outside the pedestrian corridor.
    for (const x of [p.entry-0.91,p.entry+0.91])
      b.boxC(x,y,walk-0.16,0.16,1.35,0.22,plaster,R_PLAST);
    b.boxC(p.entry-p.side*0.91,y,walk-0.99,0.08,1.12,1.54,accent,R_STEEL);
    for (const x of [-edge+0.07,edge-0.07]) b.boxC(x,y,(wall+walk)/2,0.12,1.2,walk-wall,plaster,R_PLAST);
    b.door('+Z', p.entry, 0.32, wall, 1.2, 2.36, PAL.teakWood);
    b.window('+Z', garden, 1.02, wall, 1.23, 1.52, { panes: 2 });
    for(const bay of p.parking)b.window('+Z', bay.x, 1.18, wall, 2.35, 1.28, { panes: 3 });
    b.box(porch0, p.awning.bottom, wall, porch1, p.awning.bottom+0.18, wall+p.awning.depth, accent, R_STEEL, false);
  } else if(veranda || p.type==='kampung' || p.type==='warung'){
    const lip=wall+p.awning.depth, counter=p.type==='warung';
    b.door('+Z',0,.32,wall,1.26,2.34,PAL.teakWood);
    for(const side of [-1,1]){
      const x=side*(a+.82)*.5;
      b.window('+Z',x,1.13,wall,a-1.04,1.42,{panes:veranda?3:2,sill:!counter});
      b.boxC(side*(a-.12),.32,lip-.22,.14,p.awning.bottom-.32,.14,accent,R_WOOD);
      if(counter){
        b.boxC(x,.32,wall+.38,a-.98,.79,.7,accent,R_WOOD);
        b.boxC(x,1.11,wall+.42,a-.93,.08,.82,PAL.teakWood,R_WOOD);
      }
      if(veranda){
        b.boxC(x,.32,lip-.22,a-.99,.69,.12,PAL.teakWood,R_WOOD);
        b.boxC(x,1.01,lip-.22,a-.88,.085,.17,accent,R_WOOD);
        b.boxC(x,y,walk-.45,a-1.15,.34,.48,0x507140,R_FABRIC);
      }
    }
    b.box(-a,p.awning.bottom,wall,a,p.awning.bottom+.13,lip,accent,R_WOOD,false);
    if(veranda){
      b.monoRoof(-a,wall,a,lip,3.46,3.16,false,accent);
      const trim=hexToLin(0xffefcb);
      for(let j=0;j<32;j++){
        const x=a*(j/16-1);
        b.wall.triAuto([x,2.94,lip+.01],[x+a/32,2.71,lip+.01],[x+a/16,2.94,lip+.01],trim,R_WOOD);
      }
    }
  } else if(tower){
    b.slidingEntry(wall,accent);
    b.box(-3,p.awning.bottom,wall,3,p.awning.bottom+.18,wall+p.awning.depth,accent,R_STEEL,false);
    b.window('+Z',-3.9,.55,wall,4.4,2.4,{panes:5});
    b.door('+Z',4.6,.32,wall,2.1,2.65,accent);
    b.paving(3.35,p.porch,5.85,walk,y+.01,PAL.paverDrive);
  } else {
    b.window('+Z', 0, 0.36, wall, w-0.95, 2.8, { panes: 4, sill: false });
    b.slidingEntry(wall, accent);
    const lip = wall+p.awning.depth;
    b.box(-a,p.awning.bottom,wall,a,p.awning.bottom+0.23,lip,accent,R_FABRIC,false);
    b.box(-a,3.45,wall,a,3.95,wall+0.36,plaster,R_PLAST);
    for (const x of [-a+0.11,a-0.11]) {
      b.boxC(x,0.32,wall+0.27,0.21,2.9,0.54,PAL.concreteLight,R_CONC);
      b.boxC(x,0.32,lip-0.18,0.095,2.9,0.095,accent,R_STEEL);
    }
    for (const bay of p.parking) {
      for (const x of [bay.x-0.51,bay.x+0.51]) b.paving(x-0.03,bay.z-1.06,x+0.03,bay.z+1.06,y+0.008,PAL.plasterWhite);
    }
  }
  for (const bay of p.parking) b.addParkingBay(bay.x,bay.z,y,Math.PI/2,bay.kind);

  for (let i = 0; i < p.levels.length; i++) {
    const { base, top, face, slab,inset } = p.levels[i];
    const extent=a-inset;
    b.box(-extent,base,p.rear,extent,top-slab,face,plaster,R_PLAST);
    b.box(-extent-0.07,top-slab,p.rear-0.06,extent+0.07,top,face+0.14,PAL.concreteLight,R_CONC);
    if(tower){
      if(i) for(const side of [-1,1]){
        const z=(side>0?face:p.rear)+side*.045;
        for(let j=0;j<6;j++){
          const x=side*(j/3-1)*(extent-.28),end=x+side*((extent-.28)/3-.12);
          b.glass.quad([x,base+.54,z],[end,base+.54,z],[end,top-.42,z],[x,top-.42,z],0,0,side,[.008,.013,.02],1);
        }
      }
      continue;
    }
    b.window('-Z',0,base+0.96,p.rear,w*0.54,1.42,{ panes: 3 });
    if (!i) continue;
    if (face < wall) {
      b.balcony('+Z',-a+0.08,a-0.08,base,face,wall-face+0.14,{ glassRail:p.facade === 'loggia',railHex:accent });
      b.window('+Z',0,base+0.06,face,w-1.32,2.54,{ panes:4, sill:false });
    } else if (p.facade === 'shutters' || p.facade === 'garden') {
      for (const x of [-w/4,w/4]) {
        b.window('+Z',x,base+0.68,face,w*0.27,1.86,{ panes:2, hood:true });
        for (const side of [-1,1]) b.boxC(x+side*w*0.16,base+0.64,face+0.1,0.2,1.95,0.21,accent,R_WOOD);
      }
    } else {
      b.window('+Z',0,base+0.52,face,w-1.15,2.06,{ panes:4, hood:true });
      if (p.facade === 'screen') b.woodSlats('+Z',-a+0.14,0.38,base+0.32,top-0.22,face,0.38,PAL.teakWood,7);
      else for (const x of [-a+0.16,0,a-0.16]) b.boxC(x,base,face+0.24,0.17,top-base,0.5,accent,R_CONC);
    }
  }
  const face = p.levels.at(-1).face;
  const crown=a-p.levels.at(-1).inset;
  if (p.roof === 'flat') b.flatRoof(-crown,p.rear,crown,face,p.roofBase,{ copingHex: accent });
  else if (p.roof === 'gable') b.gableRoof(-a,p.rear,a,face,p.roofBase,1.55,{ ridgeAxis:'Z',fasciaHex:accent });
  else b.hipRoof(-a,p.rear,a,face,p.roofBase,1.55,{ fasciaHex:plaster });
  return b.build();
}

function buildStreetHome(id,spec) {
  const b=new LotBuilder(spec.w,spec.d);
  const e=spec.w/2, a=e-0.22, hd=spec.d/2, rear=-hd+0.38, face=hd-spec.front;
  const kopi=id==='warung_kopi_gang', eat=kopi || id==='warteg_kaca_2lt';
  const toko=id==='ruko_kios_lipit', roster=id==='house_roster_2lt';
  const kost=id.startsWith('kost_'), rusun=id.startsWith('apt_rusun_');
  const twin=id==='apt_rusun_kembar_5lt';
  const levels=twin?5:rusun?4:id==='kost_kisi_3lt'?3:kopi||id==='house_selasar_1lt'?1:2;
  const accent=kopi?PAL.awningTerrac:eat?PAL.awningForest:toko?PAL.awningMustard:
    twin?PAL.plasterBrick:rusun?PAL.acpTeal:kost?PAL.steelBlue:PAL.cedarWood;
  const wall=spec.pitched?PAL.plasterCream:PAL.plasterWhite;
  const roof=0.2+levels*3.1;
  b.box(-e,-0.18,-hd,e,0.14,hd,PAL.concreteDark,R_CONC);
  b.paving(-e,face,e,hd-0.15,0.146,PAL.paverDrive);
  b.paving(-e,hd-0.15,e,hd,0.148,PAL.steelDark,R_STEEL);
  b.paving(-0.8,face,0.8,hd-0.15,0.155,PAL.paverWarm,R_TILE);
  b.box(-a,0.14,rear,a,0.2,face,accent,R_CONC);
  b.door('+Z',0,0.2,face,1.14,2.32,PAL.darkWood);
  b.window('-Z',0,1.08,rear,a*1.25,1.36,{panes:rusun?5:2});
  for (const side of [-1,1]) {
    const x=side*(a+0.76)/2;
    b.window('+Z',x,1.02,face,a-0.98,1.39,{panes:rusun?4:2,sill:!eat});
    if (eat) {
      b.boxC(x,0.15,face+0.37,a-0.84,0.86,0.68,accent,R_PLAST);
      b.boxC(x,1.01,face+0.39,a-0.79,0.09,0.81,PAL.teakWood,R_WOOD);
      b.boxC(x,0.15,face+1.49,a-0.97,0.42,0.34,PAL.darkWood,R_WOOD);
      if (!kopi) {
        b.boxC(x,1.10,face+0.32,a-1,0.48,0.46,PAL.glassDark,1.0);
        b.boxC(x,1.58,face+0.32,a-0.95,0.05,0.52,PAL.steelSilver,R_STEEL);
      }
    } else if (kost || rusun || toko) {
      const n=rusun?4:1;
      const x0=side>0?1:-1-n*1.02;
      b.motoRow(x0,x0+n*1.02,hd-1.29,n,0.15);
    } else {
      b.boxC(x,0.15,hd-0.34,a-0.91,0.44,0.48,PAL.plasterStone,R_CONC);
      b.boxC(x,0.59,hd-0.34,a-1.03,0.38,0.42,PAL.hedgeMid,R_FABRIC);
    }
    if (eat || levels===1) b.boxC(side*(a-0.05),0.14,face+1.61,0.12,2.58,0.12,PAL.teakWood,R_WOOD);
  }
  if (eat || toko || levels===1) {
    b.monoRoof(-a-0.1,face-0.05,a+0.1,face+1.86,3.02,2.65,!kopi,accent);
    b.box(-a-0.1,2.43,face+1.8,a+0.1,2.67,face+1.88,accent,R_FABRIC);
    if (kopi || toko) for (let x=-a+0.1;x<a;x+=0.52)
      b.boxC(x,2.43,face+1.89,0.21,0.24,0.025,PAL.awningCream,R_FABRIC);
  } else b.box(-1.22,2.75,face,1.22,2.94,face+1.42,accent,R_STEEL);
  for (let i=0;i<levels;i++) {
    const y=0.2+3.1*i;
    const f=face-(i>0 && (kost || roster)?0.45:0);
    b.box(-a,y,rear,a,y+3.1,f,wall,R_PLAST);
    if (!i) continue;
    if (rusun) {
      // Two open galleries meet at a recessed stair landing.
      for (const side of [-1,1]) {
        const x=side*(a+0.97)/2;
        b.boxC(x,y-0.15,f+0.54,a-0.97,0.15,1.12,PAL.concreteLight,R_CONC);
        b.boxC(x,y,f+1.04,a-0.97,0.73,0.12,accent,R_PLAST);
        b.boxC(x,y+0.94,f+1.04,a-0.97,0.07,0.1,PAL.steelDark,R_STEEL);
        for (const end of [1.04,a-0.07]) b.boxC(side*end,y,f+1.04,0.12,3.1,0.12,wall,R_CONC);
        b.window('+Z',x,y+0.82,f,a-1.72,1.52,{panes:4,sill:false});
      }
      b.window('-Z',0,y+0.82,rear,a*1.72,1.5,{panes:6});
    } else if (kost || toko) {
      b.balcony('+Z',-a,a,y,f,1.04,{solidKickH:kost?0.47:0.22,railHex:accent});
      for (const side of [-1,1]) b.window('+Z',side*a/2,y+0.32,f,a-0.36,2.12,{panes:2,sill:false});
      if (kost && !spec.pitched) b.woodSlats('+Z',-a,-0.52,y+0.04,y+3.02,f+1.04,0.12,PAL.cedarWood,6);
    } else {
      b.window('+Z',0,y+0.62,f,a*1.66,1.8,{panes:3,hood:true});
      if (roster) {
        b.box(-a,y-0.12,f,a,y,f+0.9,accent,R_CONC);
        for (let j=0;j<7;j++) b.boxC(0.16+j*0.32,y,f+0.78,0.15,3.1,0.31,PAL.plasterTerrac,R_PLAST);
      } else b.acUnit('+Z',a-0.68,y+0.04,f);
    }
  }
  if (rusun) {
    b.box(-0.97,3.3,face,0.97,roof,face+1.1,PAL.plasterStone,R_CONC);
    for (let i=1;i<levels;i++) b.window('+Z',0,0.76+3.1*i,face+1.1,1.22,1.84,{panes:2,sill:false});
    b.box(-1.12,roof,face-0.25,1.12,roof+0.18,face+1.25,accent,R_CONC);
  }
  if (twin) {
    b.gableRoof(-a,rear,-0.27,face,roof,1.34,{overhang:0.18,ridgeAxis:'Z',fasciaHex:accent});
    b.gableRoof(0.27,rear,a,face,roof,1.34,{overhang:0.18,ridgeAxis:'Z',fasciaHex:accent});
  } else if (spec.pitched) b.gableRoof(-a,rear,a,face,roof,1.34,{overhang:0.18,ridgeAxis:kopi?'X':'Z',fasciaHex:accent});
  else b.flatRoof(-a,rear,a,face,roof,{copingHex:accent});
  return b.build();
}

// Extend the structural span behind the side windows, keeping the front and
// rear fittings rigid. Rebuild sloped normals and metric roof UVs once per kit.
function deepenLayer(source, depth, extra) {
  if (!source) return null;
  const {position, color, aMatRole} = source.attributes;
  const buf = new MeshBuf(!!color);
  const vertex = i => {
    const z = position.array[i+2];
    const rear = Math.max(0, Math.min(1, (-z/depth-0.25)/0.11));
    return [position.array[i],position.array[i+1],z+extra*(0.5-rear)];
  };
  for (let i=0;i<position.count*3;i+=9) {
    buf.triAuto(vertex(i),vertex(i+3),vertex(i+6),color?.array.subarray(i,i+3),aMatRole?.array[i/3]);
  }
  const geo = buf.toGeometry();
  if (color && geo && position.count===geo.attributes.position.count)
    geo.setAttribute('aModFade',source.attributes.aModFade);
  return geo;
}

// One continuous masonry ring. Mitred corners share vertices in plan, so
// adjacent walls never expose overlapping caps, including at oblique zoom.
export function buildYardEnclosure(depth,border=0) {
  const b=new LotBuilder(10,depth);
  const ring=(inset,y)=>{
    const x=5-inset,z=depth/2-inset;
    return [[-x,y,-z],[x,y,-z],[x,y,z],[-x,y,z]];
  };
  const strip=(a,d,hex,role)=>{
    const color=hexToLin(hex);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      b.wall.quadAuto(a[i],d[i],d[j],a[j],color,role);
    }
  };
  const outer=ring(.018,1.79), inner=ring(.18,1.79);
  strip(ring(.018,-.15),outer,PAL.plasterSand,R_PLAST);
  strip(inner,ring(.18,-.15),PAL.plasterCream,R_PLAST);
  const lip=ring(.018,1.88),top=ring(.18,1.88);
  strip(outer,lip,PAL.concreteDark,R_CONC);
  strip(lip,top,PAL.concreteBase,R_CONC);
  strip(top,inner,PAL.concreteDark,R_CONC);
  // Closed service gate faces the house.
  const z=depth/2;
  b.box(-.62,.015,z-.208,.62,1.76,z-.004,PAL.darkWood,R_WOOD);
  if(border)plantedBorder(b,depth,border,hexToLin);
  return b.build();
}

export function buildGardenLanding(){
  const b=new LotBuilder(1,.68);
  b.boxC(0,-.08,0,1,.122,.68,0xa6937d,R_TILE);
  return b.build();
}

export function buildPartyWall(levels){
  const b=new LotBuilder(.46,1);
  for(const {base,top,slab} of levels){
    b.box(-.23,base,-.5,.23,top-slab,.5,PAL.plasterSand,R_PLAST);
    b.box(-.16,top-slab,-.5,.16,top,.5,PAL.concreteLight,R_CONC);
  }
  return b.build();
}

export function buildYardKit(kind) {
  const b=new LotBuilder(4,3);
  const coop=kind==='coop'||kind==='angsa';
  if(!coop && kind!=='terrace')return furnishYard(b,kind,hexToLin);
  b.box(-1.9,-.15,-1.38,1.9,.12,1.38,PAL.concreteBase,R_CONC);
  for(let j=0;j<8;j++)
    b.box(-1.85,.12,-1.33+j*.33,1.85,.16,-1.01+j*.33,j%2?PAL.teakWood:PAL.cedarWood,R_WOOD);
  for(const x of [-1.7,1.7]) for(const z of [-1.12,1.12])
    b.boxC(x,.16,z,.11,coop?1.57:2.32,.11,PAL.darkWood,R_WOOD);
  if(coop) {
    b.monoRoof(-1.88,-1.3,1.88,1.3,1.68,1.98,true,PAL.steelDark);
    b.box(-1.74,.45,.15,1.74,1.54,1.14,PAL.teakWood,R_WOOD);
    for(const x of [-1.08,0,1.08]) {
      b.boxC(x,.57,.13,.64,.60,.06,PAL.plasterCharc,R_WOOD);
      b.boxC(x,.51,-.04,.85,.06,.44,PAL.cedarWood,R_WOOD);
    }
    if(kind==='angsa'){
      b.boxC(0,.16,-.96,.85,.15,.55,0x717870,R_CONC);
      b.boxC(0,.31,-.96,.74,.01,.43,0x446661,R_TILE);
    }else{
      for(const x of [-1.16,-.58,0,.58,1.16]) {
        b.boxC(x,1.54,.62,.052,.14,.93,PAL.darkWood,R_WOOD);
        b.boxC(x,.22,.044,.48,.18,.14,PAL.cedarWood,R_WOOD);
      }
    }
    b.box(-1.59,.16,-.9,-1.40,.34,-.24,PAL.awningMustard,R_STEEL);
  } else {
    for(const z of [-1.12,1.12]) b.boxC(0,2.42,z,3.74,.15,.14,PAL.darkWood,R_WOOD);
    for(let i=0;i<10;i++) b.boxC(-1.71+.38*i,2.57,0,.15,.09,2.65,PAL.cedarWood,R_WOOD);
    for(const x of [-1.22,1.22]) b.boxC(x,.16,0,.45,.45,1.96,PAL.teakWood,R_WOOD);
    b.boxC(0,.16,0,.24,.67,.46,PAL.darkWood,R_WOOD);
    b.boxC(0,.83,0,1.04,.08,1.7,PAL.paverWarm,R_TILE);
  }
  return b.build();
}

export function buildLotAssetCatalog(lots = []) {
  const catalog = new Map();
  for (const [assetId, spec] of Object.entries(LOT_ASSET_SPECS)) {
    const fn = BUILDERS[assetId];
    if (!fn && !spec.plan && !spec.front && !spec.retail && !spec.infill) throw new Error(`Missing lot asset builder for "${assetId}"`);
    const built = spec.retail?buildRetailFront(new LotBuilder(spec.w,spec.d),spec):
      spec.infill?buildInfill(new LotBuilder(spec.w,spec.d),spec):
      spec.front ? buildStreetHome(assetId,spec) : spec.plan ? buildBlockMember(spec) :
      spec.brandSlots?.length>1?fn(spec.brandSlots[0].name):fn();
    catalog.set(assetId, { ...built, spec });
  }
  for (const lot of lots) {
    const spec=LOT_ASSET_SPECS[lot.assetId];
    if(spec?.brandSlots?.length>1 && lot.brandSlot!==spec.brandSlots[0].slot){
      const brand=spec.brandSlots.find(v=>v.slot===lot.brandSlot);
      const key=`${lot.assetId}@${lot.brandSlot}`;
      if(brand && !catalog.has(key))catalog.set(key,{...BUILDERS[lot.assetId](brand.name),spec});
    }
    const extra = lot.rearDepth;
    if (!extra) continue;
    const key = `${lot.assetId}:${extra}`;
    if (catalog.has(key)) continue;
    const base = catalog.get(lot.assetId);
    const shift = item => ({ ...item, z:item.z+extra/2 });
    const entry = { ...base, spec:{...base.spec,d:base.spec.d+extra},
      parkingBays:base.parkingBays.map(shift), signs:base.signs.map(shift) };
    if (base.thresholdZ != null) entry.thresholdZ += extra/2;
    if (base.plaza) {
      const {zFac,zTerEdge,pylonZ} = base.plaza;
      entry.plaza = {...base.plaza,zFac:zFac+extra/2,zTerEdge:zTerEdge+extra/2,pylonZ:pylonZ+extra/2};
    }
    for (const layer of ['wallGeo','tileRoofGeo','slateRoofGeo','glassGeo'])
      entry[layer]=deepenLayer(base[layer],base.spec.d,extra);
    catalog.set(key,entry);
  }
  return catalog;
}
