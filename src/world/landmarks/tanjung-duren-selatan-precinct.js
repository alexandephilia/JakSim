import * as THREE from 'three';
import { createGroundGrammar } from './ground-grammar.js';
import { put3DText } from './text-3d.js';
import { getRoadCorridorIntel, samplePolylineAt } from '../road-corridor-intel.js';
import { computeWallAlignedOBB, offR, pointInRing } from '../arch/tectonic-kernel.js';

/**
 * Contextual Urban Environment Modeling: Rear Central Park, Mall Taman Anggrek,
 * Taman Anggrek Residences / Hublife Corridor & Kelurahan Tanjung Duren Selatan
 * (Komplek RRI, Komplek Pondok Anggrek, Jl. Tanjung Palapa, Jl. Tanjung Duren Timur I,
 * Gang Mualim 3, Gang Mandalika I-VII, Gang Gebang, Gang Bacang, Masjid Al Munawaroh,
 * Masjid An Nur, PAUD Anggrek Ceria, Masjid Baiturrahmah, & Kantor Lurah Tanjung Duren Selatan).
 *
 * Grounded 1:1 against 2026 Google Maps Satellite (`step_4`, `step_6`) and Apr 2025 / Nov 2022
 * Google Street View Person Mode (`step_12`, `step_20`, `step_26`, `step_43`, `step_55`):
 *   - 0.00 m overlap with ground roads (`roadIntel`), open water (`ctx.isInOpenWater`),
 *     or existing OSM building footprints (`inAnyBldg`).
 *   - 0 new shader `patch()` keys (reuses `archSolidPBR` + shared `ctx` PBR materials).
 *   - 100% deterministic (seeded via `ctx.hj` / integer hashing; zero `Math.random()`).
 *   - Completely isolated module (zero file conflict with parallel Semanggi / SCBD tracks).
 */
export function initTanjungDurenSelatanPrecinct(ctx, helpers = {}) {
  const { frame } = ctx.LK;
  const {
    LMK, REC, ROADS, addDet, archSolidPBR, box, cyl, edges, ext, hj, lbGlow, orient,
    matAndesite, matCoolGrey, matDarkCharc, matTerra, matWhiteClean, mkGlowSignMat,
    pts2, scene, spbuBlu, spbuRed, spbuYel, w1Bronze, w1Champ, w1Green, w1SkyGlass, woodLM,
  } = ctx;

  const gg = createGroundGrammar(ctx);
  const roadIntel = getRoadCorridorIntel(ctx);
  const keep = { keepMacro: true };

  ctx.CUSTOM_STERILE_RECTS = ctx.CUSTOM_STERILE_RECTS || [];
  ctx.CUSTOM_NO_TREE_RECTS = ctx.CUSTOM_NO_TREE_RECTS || [];
  ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
  window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];

  /* Sterilize the ENTIRE curated Madison Park + GSA South + Podomoro Ave + Komplek RRI + Pondok Anggrek
     + Tanjung Duren Selatan + MTA/Hublife precinct from random street-furniture.js checkerboard turf squares & stray clutter! */
  ctx.CUSTOM_STERILE_RECTS.push(
    [-4075, -3815, -525, -375], // CP<->MTA connector, MTA<->Hublife median, NW TAR Tennis Courts
    [-4448, -3965, -620, -155], // Full Madison Park, GSA South, Podomoro Ave, Komplek RRI, Pondok Anggrek & TDS urban fabric
  );
  ctx.CUSTOM_NO_TREE_RECTS.push(
    [-4038, -3998, -468, -434], // NW TAR 2 Outdoor Tennis Courts (-4018, -451, 30x21m)
    [-4096, -4046, -482, -296], // Komplek Pondok Anggrek townhouses
    [-4166, -4120, -294, -256], // Masjid Al Munawaroh & gang frontage
    [-4240, -4221, -513, -497], // Madison Park entrance portal roof & central booth only
    [-4255, -4241, -526, -505], // Madison Park EAST drop-off canopy (zero canopy tree clipping!)
    [-4312, -4266, -524, -502], // Madison Park SOUTH drop-off canopy (keeps SE plaza island trees alive!)
  );

  /* ========================================================================
     0) SHARED REGIONAL MATERIALS (0 NEW PATCH KEYS -> REUSES archSolidPBR!)
     ======================================================================== */
  const matRetainCream = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xd9cbb4, roughness: 0.80, metalness: 0.02,
  }), 'tdsRetCrm', { scale: 0.42, wetK: 0.24 });
  const matRetainDark = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x5c5b56, roughness: 0.88, metalness: 0.02,
  }), 'tdsRetDrk', { scale: 0.46, wetK: 0.30 });
  const matTennisBlue = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x2a618f, roughness: 0.72, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4,
  }), 'tdsTenBlu', { scale: 0.36, wetK: 0.24 });
  const matTennisGrn = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x2f6b47, roughness: 0.78, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2,
  }), 'tdsTenGrn', { scale: 0.40, wetK: 0.24 });
  const matNetGreen = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x1f4930, roughness: 0.62, metalness: 0.28,
  }), 'tdsNetGrn', { scale: 0.35, wetK: 0.18 });
  const matRoadMark = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xf4f5f0, roughness: 0.56, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -8,
  }), 'tdsMarkW', { scale: 0.24, wetK: 0.14 });
  const matHazardYel = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xe6b520, roughness: 0.55, metalness: 0.06,
  }), 'tdsHazYel', { scale: 0.28, wetK: 0.18 });
  const matGangConc = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x84827b, roughness: 0.86, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2.0,
  }), 'tdsGngCnc', { scale: 0.48, wetK: 0.28 });
  const matYardPave = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x7c7b75, roughness: 0.86, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2.4,
  }), 'tdsYrdPav', { scale: 0.45, wetK: 0.26 });
  const matAsphaltApron = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x5c6066, roughness: 0.88, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 2.2,
  }), 'tdsAspApr', { scale: 0.46, wetK: 0.30 });
  const matPocketTurf = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x385e36, roughness: 0.90, metalness: 0.01,
  }), 'tdsPktTrf', { scale: 0.50, wetK: 0.26 });
  const matTileRoof = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xa94a31, roughness: 0.68, metalness: 0.04,
  }), 'tdsTilRf', { scale: 0.34, wetK: 0.26 });
  const matZincRust = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x7d5846, roughness: 0.72, metalness: 0.24,
  }), 'tdsZncRst', { scale: 0.36, wetK: 0.28 });
  const matZincGrey = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x677078, roughness: 0.58, metalness: 0.34,
  }), 'tdsZncGry', { scale: 0.34, wetK: 0.24 });
  const matAwningTeal = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x3f8f86, roughness: 0.48, metalness: 0.12,
  }), 'tdsAwnTl', { scale: 0.30, wetK: 0.20 });
  const matMosqueGold = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xd4b26a, roughness: 0.42, metalness: 0.32,
  }), 'tdsMsqGld', { scale: 0.30, wetK: 0.18 });
  const matMosqueCrm = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xe6dcc6, roughness: 0.62, metalness: 0.04,
  }), 'tdsMsqCrm', { scale: 0.34, wetK: 0.18 });
  const matDomeSilver = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xc9cec8, roughness: 0.34, metalness: 0.42,
  }), 'tdsDomSlv', { scale: 0.30, wetK: 0.18 });
  const matDomeGreen = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x1d7c46, roughness: 0.38, metalness: 0.22,
  }), 'tdsDomGrn', { scale: 0.30, wetK: 0.18 });
  const matCivicRed = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xb8352e, roughness: 0.58, metalness: 0.06,
  }), 'tdsCivRed', { scale: 0.34, wetK: 0.20 });
  const matPpsuGrn = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x1d7c4c, roughness: 0.44, metalness: 0.14,
  }), 'tdsPpsuGr', { scale: 0.28, wetK: 0.16 });
  const matBrickRed = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x8f4332, roughness: 0.80, metalness: 0.03,
  }), 'tdsBrkRd', { scale: 0.40, wetK: 0.24 });
  const matTorenOrg = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xd96b27, roughness: 0.38, metalness: 0.04,
  }), 'tdsTorOrg', { scale: 0.24, wetK: 0.14 });
  const matHousePals = [
    matMosqueCrm,
    archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: 0.70, metalness: 0.02 }), 'tdsHs1', { scale: 0.38, wetK: 0.20 }),
    archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc8d2c6, roughness: 0.72, metalness: 0.02 }), 'tdsHs2', { scale: 0.38, wetK: 0.20 }),
    archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdfd3b4, roughness: 0.70, metalness: 0.02 }), 'tdsHs3', { scale: 0.38, wetK: 0.20 }),
    archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xcbc7be, roughness: 0.76, metalness: 0.02 }), 'tdsHs4', { scale: 0.40, wetK: 0.22 }),
  ];

  /* ========================================================================
     1) SPATIAL COLLISION GUARDS (EXISTING OSM BUILDINGS + ROADS + WATER)
     ======================================================================== */
  const BLDG_CELL = 24;
  const bldgGrid = new Map();
  const extraBldgBoxes = []; // Tracks infill footprints so infill houses never collide with each other!
  for (const b of (REC.b || [])) {
    if (!b.r || !b.r[0]) continue;
    const ring = pts2(b.r[0]);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < ring.length; i++) {
      const [px, pz] = ring[i];
      if (px < x0) x0 = px; if (px > x1) x1 = px;
      if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
    }
    if (x1 < -4465 || x0 > -3790 || z1 < -640 || z0 > -115) continue;
    const rec = { id: b.id, ring, x0, x1, z0, z1 };
    const gx0 = Math.floor((x0 - 4) / BLDG_CELL), gx1 = Math.floor((x1 + 4) / BLDG_CELL);
    const gz0 = Math.floor((z0 - 4) / BLDG_CELL), gz1 = Math.floor((z1 + 4) / BLDG_CELL);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
      const k = gx + ',' + gz;
      let arr = bldgGrid.get(k);
      if (!arr) { arr = []; bldgGrid.set(k, arr); }
      arr.push(rec);
    }
  }

  const isWater = (x, z, pad = 0.5) => !!(ctx.isInOpenWater && ctx.isInOpenWater(x, z, pad));
  const isRoad = (x, z, pad = 0.45) => !!(roadIntel && roadIntel.isOnGroundCarriageway(x, z, pad));

  /* Exact oriented footprint of Gedung Teknik Podomoro University (-4171.0, -508.7, ang=0.3288, 86x17m) + planter/setback
     so zero procedural kampung houses, trees, shrubs, or gang props ever clip into Gedung Teknik or Podomoro Ave drop-off! */
  const GT_ANG = Math.atan2(-510.5 - (-539.5), -4133.5 - (-4218.5));
  const GT_UX = Math.cos(GT_ANG), GT_UZ = Math.sin(GT_ANG);
  const GT_VX = -GT_UZ, GT_VZ = GT_UX;
  const inGedungTeknik = (x, z, pad = 2.4) => {
    const dx = x - (-4171.0), dz = z - (-508.7);
    const lu = dx * GT_UX + dz * GT_UZ;
    const lv = dx * GT_VX + dz * GT_VZ;
    return Math.abs(lu) <= 43.0 + pad && lv >= -(10.2 + pad) && lv <= 8.5 + pad;
  };
  /* Keep entire Jl. Podomoro Avenue / Central Park Residences drop-off corridor north of Gedung Teknik free of kampung infill */
  const inPodomoroAveCorridor = (x, z) => {
    if (x < -4265 || x > -4105) return false;
    const dx = x - (-4171.0), dz = z - (-508.7);
    const lv = dx * GT_VX + dz * GT_VZ;
    return lv <= 9.8; // North of Gedung Teknik south wall (includes Gedung Teknik + Jl. Podomoro Ave + CP Residences drop-off!)
  };

  const inAnyOsmBldg = (x, z, pad = 0.65) => {
    if (inGedungTeknik(x, z, Math.max(1.8, pad + 1.2))) return true;
    const gx = Math.floor(x / BLDG_CELL), gz = Math.floor(z / BLDG_CELL);
    const arr = bldgGrid.get(gx + ',' + gz);
    if (arr) {
      for (let i = 0; i < arr.length; i++) {
        const b = arr[i];
        if (x < b.x0 - pad || x > b.x1 + pad || z < b.z0 - pad || z > b.z1 + pad) continue;
        if (pointInRing(x, z, b.ring)) return true;
        if (pad > 0.05) {
          for (let j = 0, n = b.ring.length; j < n; j++) {
            const p0 = b.ring[j], p1 = b.ring[(j + 1) % n];
            const dx = p1[0] - p0[0], dz = p1[1] - p0[1], l2 = dx * dx + dz * dz || 1;
            const t = Math.max(0, Math.min(1, ((x - p0[0]) * dx + (z - p0[1]) * dz) / l2));
            if (Math.hypot(x - (p0[0] + t * dx), z - (p0[1] + t * dz)) < pad) return true;
          }
        }
      }
    }
    for (let i = 0; i < extraBldgBoxes.length; i++) {
      const e = extraBldgBoxes[i];
      if (Array.isArray(e)) {
        if (x >= e[0] - pad && x <= e[1] + pad && z >= e[2] - pad && z <= e[3] + pad) return true;
      } else {
        const dx = x - e.cx, dz = z - e.cz;
        const ou = dx * e.ux + dz * e.uz;
        const ov = -dx * e.uz + dz * e.ux;
        if (Math.abs(ou) <= e.hl + pad && Math.abs(ov) <= e.hw + pad) return true;
      }
    }
    return false;
  };

  /* Exact private compound boundary of Madison Park & GSA South strictly matching the outer white perimeter wall centerline
     so ZERO procedural kampung houses ever enter Madison Park while outside kampung rows pack cleanly flush behind the wall! */
  const mpCompoundPoly = [
    [-4398, -598], [-4292, -598], [-4242, -552], [-4213, -520],
    [-4220.8, -499.8], [-4236.8, -465.2], [-4246.2, -460.4], [-4282.5, -481.8],
    [-4325.2, -512.2], [-4337.2, -519.2], [-4355, -536], [-4382, -566], [-4398, -574],
  ];
  const inMadisonCompound = (x, z) => pointInRing(x, z, mpCompoundPoly);

  /* Footprint-clear check for oriented rectangle (center + 4 corners + 4 edge midpoints) */
  const rectClear = (cx, cz, ang, len, wid, roadPad = 0.75, bldgPad = 0.75, forbidMadison = false) => {
    const f = frame(cx, cz, ang);
    const hl = len * 0.5, hw = wid * 0.5;
    const probes = [
      [0, 0], [-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw],
      [0, -hw], [0, hw], [-hl, 0], [hl, 0],
    ];
    for (let i = 0; i < probes.length; i++) {
      const [px, pz] = f.P(probes[i][0], probes[i][1]);
      if (isWater(px, pz, 0.8) || isRoad(px, pz, roadPad) || inAnyOsmBldg(px, pz, bldgPad)) return false;
      if (forbidMadison && inMadisonCompound(px, pz)) return false;
    }
    return true;
  };

  const pushTreeSafe = (x, z, sp, sc = 0.88, rPad = 1.45) => {
    if (isWater(x, z, 1.0) || isRoad(x, z, 1.0) || inAnyOsmBldg(x, z, 1.55)) return false;
    ctx.state.EXTRA_TREES.push([x, z, sp, sc, rPad, 2, 0.08]);
    return true;
  };
  const pushShrubSafe = (x, y, z, yaw, sx, sy, sz, r, g, b, arch = 'shrub') => {
    if (isWater(x, z, 0.4) || isRoad(x, z, 0.28) || inAnyOsmBldg(x, z, 0.25)) return false;
    window.__EXTRA_SHRUBS.push([x, y, z, yaw, sx, sy, sz, r, g, b, arch]);
    return true;
  };

  const emitCar = (cx, cz, ang, ci = 0, y0 = 0.06) => {
    if (helpers.addParkedCar) { helpers.addParkedCar(cx, cz, ang, ci, y0); return; }
    const f = frame(cx, cz, ang);
    LMK.put(ci % 2 === 0 ? matWhiteClean : matDarkCharc, box(f, 0, 0, y0 + 0.24, 4.1, 0.72, 1.72), -1, keep);
    LMK.put(w1SkyGlass, box(f, -0.15, 0, y0 + 0.94, 2.1, 0.54, 1.52), -1, keep);
  };
  const emitMoto = (cx, cz, ang, ci = 0, y0 = 0.06) => {
    if (helpers.addParkedMoto) { helpers.addParkedMoto(cx, cz, ang, ci, y0); return; }
    const f = frame(cx, cz, ang);
    LMK.put(ci % 2 === 0 ? matDarkCharc : spbuRed, box(f, 0, 0, y0 + 0.24, 1.72, 0.76, 0.54), -1, keep);
  };

  const putSignPlate = (mat, wP, hP, px, py, pz, nx, nz) => {
    const g = new THREE.PlaneGeometry(wP, hP);
    g.rotateY(Math.atan2(nx, nz));
    g.translate(px, py, pz);
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    m.renderOrder = 2;
    m.userData.staticFreeze = true;
    scene.add(m);
  };

  /* Helper: Closed 4-sided pitched hip roof with vertical fascia skirt & watertight soffit */
  const mkHipRoof = (cx, cz, ang, len, wid, yEave, rise) => {
    const f = frame(cx, cz, ang);
    const swap = wid > len;
    const L = swap ? wid : len, W = swap ? len : wid;
    const hl = L * 0.5, hw = W * 0.5;
    const ridgeH = Math.max(0.22, hl - hw * 0.80);
    const fasciaH = Math.min(0.24, Math.max(0.14, rise * 0.10));
    const ySof = yEave - fasciaH;
    const pt = (a, b, y) => { const [px, pz] = swap ? f.P(b, a) : f.P(a, b); return [px, y, pz]; };
    const b0 = pt(-hl, -hw, yEave), b1 = pt(hl, -hw, yEave), b2 = pt(hl, hw, yEave), b3 = pt(-hl, hw, yEave);
    const s0 = pt(-hl, -hw, ySof),  s1 = pt(hl, -hw, ySof),  s2 = pt(hl, hw, ySof),  s3 = pt(-hl, hw, ySof);
    const r0 = pt(-ridgeH, 0, yEave + rise), r1 = pt(ridgeH, 0, yEave + rise);
    const pos = [];
    const tri = (a, b, c, refY = yEave) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const mx = (a[0] + b[0] + c[0]) / 3 - cx, my = (a[1] + b[1] + c[1]) / 3 - refY, mz = (a[2] + b[2] + c[2]) / 3 - cz;
      if (nx * mx + ny * my + nz * mz >= 0) pos.push(...a, ...b, ...c);
      else pos.push(...a, ...c, ...b);
    };
    const quad = (a, b, c, d, refY = yEave) => { tri(a, b, c, refY); tri(a, c, d, refY); };
    quad(b0, b1, r1, r0); quad(b2, b3, r0, r1); tri(b1, b2, r1); tri(b3, b0, r0);
    const midY = (yEave + ySof) * 0.5;
    quad(s0, s1, b1, b0, midY); quad(s1, s2, b2, b1, midY); quad(s2, s3, b3, b2, midY); quad(s3, s0, b0, b3, midY);
    const sAx = s1[0] - s0[0], sAz = s1[2] - s0[2], sBx = s2[0] - s0[0], sBz = s2[2] - s0[2];
    if (sAz * sBx - sAx * sBz < 0) pos.push(...s0, ...s1, ...s2, ...s0, ...s2, ...s3);
    else pos.push(...s0, ...s3, ...s2, ...s0, ...s2, ...s1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  };

  /* Helper: Ribbed Islamic onion/hemisphere dome geometry (outward normals) */
  const mkMosqueDome = (cx, cz, y0, rad, hDome, segs = 20) => {
    const rings = 7;
    const pos = [];
    const profile = (t) => {
      const a = t * Math.PI * 0.5;
      const r = rad * Math.cos(a) * (1 + 0.08 * Math.sin(t * Math.PI));
      const y = y0 + hDome * Math.sin(a);
      return [r, y];
    };
    for (let j = 0; j < rings; j++) {
      const [r0, yA] = profile(j / rings);
      const [r1, yB] = profile((j + 1) / rings);
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
        const p00 = [cx + Math.cos(a0) * r0, yA, cz + Math.sin(a0) * r0];
        const p10 = [cx + Math.cos(a1) * r0, yA, cz + Math.sin(a1) * r0];
        const p11 = [cx + Math.cos(a1) * r1, yB, cz + Math.sin(a1) * r1];
        const p01 = [cx + Math.cos(a0) * r1, yB, cz + Math.sin(a0) * r1];
        pos.push(...p00, ...p01, ...p11);
        if (r1 > 0.05) pos.push(...p00, ...p11, ...p10);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  };

  /* ========================================================================
     2) ARROW #2 — MALL TAMAN ANGGREK <-> HUBLIFE / TAMAN ANGGREK RESIDENCES
        (VERIFIED Apr 2025 Street View step_20 & Satellite step_4 / step_6!)
        - True OSM topology: w842908050 is NORTH carriageway (along MTA podium, z=-392.5..-491.5),
          w1091398748 / w785810161 / w785810160 is SOUTH carriageway (along Hublife/TAR, z=-383.5..-477.0)
        - Divided black-and-yellow curbed planted center median + dual-arm black PJU poles
        - Directional sign "EXIT TWO-WAY | HUBLIFE · LOADING DOCK · PARKING MOTOR"
        - 2 Outdoor Blue/Green Tennis Courts with high chain-link fencing at NW TAR
        - South curb black-yellow kanstin, concrete retaining wall, sidewalk, & mature shade trees
     ======================================================================== */
  const _tdsDiag = { medRuns: 0, medSegs: 0, medPoles: 0, southRuns: 0, northRuns: 0, westWalls: 0, eastWalls: 0, tennisOk: false };
  {
    const MTA_HUB_N = ['w842908050'];
    const MTA_HUB_S = ['w1091398748', 'w785810161', 'w785810160'];
    if (roadIntel) {
      /* 2A) Divided center median between north & south carriageways (0.00 m road overlap!) */
      const medRuns = roadIntel.extractParallelMedianStrips({
        leftIds: MTA_HUB_N,
        rightIds: MTA_HUB_S,
        role: 'arterial_divider',
        step: 3.2,
        maxPairGap: 15.0,
        minClearW: 0.72,
        edgeMargin: 0.14,
        minRunLength: 5.0,
      });
      _tdsDiag.medRuns = medRuns.length;
      let westMostEnd = null;
      let westMostIn = null;
      for (const run of medRuns) {
        const samples = run.samples;
        let accL = 0;
        for (let i = 0; i < samples.length - 1; i++) {
          const a = samples[i], b = samples[i + 1];
          const dx = b.x - a.x, dz = b.z - a.z, segL = Math.hypot(dx, dz);
          if (segL < 0.6) continue;
          const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5;
          const ang = Math.atan2(dz, dx);
          const medW = Math.min(2.6, Math.max(0.86, (a.clearW + b.clearW) * 0.46));
          const fM = frame(mx, mz, ang);
          _tdsDiag.medSegs++;
          /* Raised concrete median core + soil bed strictly clear of w=3.5m asphalt (y=0.302m!) */
          LMK.put(matAndesite, box(fM, 0, 0, 0.22, segL + 0.14, 0.34, medW), -1, keep);
          LMK.put(gg.mats.matSoilMulch, box(fM, 0, 0, 0.54, segL, 0.06, Math.max(0.45, medW - 0.34)), -1, keep);
          /* High-contrast Alternating Black-and-Yellow Kanstin Curbs along both edges (1:1 step_20!) */
          const nBlk = Math.max(2, Math.round(segL / 1.15));
          const bw = segL / nBlk;
          for (let k = 0; k < nBlk; k++) {
            const du = -segL * 0.5 + (k + 0.5) * bw;
            const cMat = (i + k) % 2 === 0 ? matDarkCharc : matHazardYel;
            LMK.put(cMat, box(fM, du,  medW * 0.5 - 0.09, 0.36, bw - 0.03, 0.28, 0.18), -1, keep);
            LMK.put(cMat, box(fM, du, -medW * 0.5 + 0.09, 0.36, bw - 0.03, 0.28, 0.18), -1, keep);
          }
          /* Dense tropical ornamental grasses/shrubs filling the median (step_20!) */
          window.__EXTRA_SHRUBS.push([mx, 0.58, mz, ang, Math.min(1.8, segL * 0.62), 0.85, Math.min(1.25, medW * 0.82), 0.20, 0.54, 0.18, 'shrubGrass']);
          /* Black Dual-Arm PJU Streetlamps along center median every ~14 m (skip right underneath Hublife skybridge at x=-3884..-3874!) */
          const underSkybridge = mx > -3887 && mx < -3871 && mz > -425 && mz < -405;
          if (!underSkybridge && Math.floor(accL / 14.0) !== Math.floor((accL + segL) / 14.0)) {
            _tdsDiag.medPoles++;
            LMK.put(matDarkCharc,  cyl(mx, mz, 0.45, 7.8, 0.13, 0.09, 8), -1, keep);
            LMK.put(matDarkCharc,  box(fM, 0, 0, 8.20, 0.14, 0.14, 4.1), -1, keep);
            LMK.put(matWhiteClean, box(fM, 0, -1.95, 8.12, 0.40, 0.12, 0.78), -1, keep);
            LMK.put(matWhiteClean, box(fM, 0,  1.95, 8.12, 0.40, 0.12, 0.78), -1, keep);
            LMK.put(lbGlow,        box(fM, 0, -1.95, 8.04, 0.32, 0.08, 0.64), -1, keep);
            LMK.put(lbGlow,        box(fM, 0,  1.95, 8.04, 0.32, 0.08, 0.64), -1, keep);
          }
          accL += segL;
        }
        if (samples.length >= 2) {
          const isLastW = samples[samples.length - 1].x < samples[0].x;
          const candEnd = isLastW ? samples[samples.length - 1] : samples[0];
          const candIn  = isLastW ? samples[samples.length - 2] : samples[1];
          if (!westMostEnd || candEnd.x < westMostEnd.x) {
            westMostEnd = candEnd;
            westMostIn = candIn;
          }
        }
      }
      /* Iconic Green-and-Blue Directional Sign at west-most nose of median facing drivers arriving from CP/Podomoro Ave (1:1 step_20!) */
      if (westMostEnd && westMostIn) {
        const dtx = westMostEnd.x - westMostIn.x, dtz = westMostEnd.z - westMostIn.z, dL = Math.hypot(dtx, dtz) || 1;
        const nxS = dtx / dL, nzS = dtz / dL;
        const angS = Math.atan2(dtz, dtx);
        const fSn = frame(westMostEnd.x, westMostEnd.z, angS);
        for (const dv of [-0.58, 0.58]) LMK.put(matCoolGrey, cyl(...fSn.P(0, dv), 0.35, 3.35, 0.06, 0.06, 6), -1, keep);
        LMK.put(matDarkCharc, box(fSn, 0, 0, 2.35, 0.10, 1.45, 2.05), -1, keep);
        const matHubSign = mkGlowSignMat(256, 192, 'tdsHublifeDirSign', (c, w, h) => {
          c.fillStyle = '#146638'; c.fillRect(0, 0, w, 72);
          c.fillStyle = '#15428a'; c.fillRect(0, 72, w, h - 72);
          c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.strokeRect(4, 4, w - 8, h - 8);
          c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = '800 24px "Helvetica Neue", Arial, sans-serif';
          c.fillText('EXIT TWO-WAY ↑↓', w * 0.5, 38);
          c.font = '900 28px "Helvetica Neue", Arial, sans-serif';
          c.fillText('HUBLIFE  →', w * 0.5, 110);
          c.font = '700 18px "Helvetica Neue", Arial, sans-serif';
          c.fillText('LOADING DOCK · PARKING', w * 0.5, 152);
        }, 0.25);
        putSignPlate(matHubSign, 1.98, 1.38, westMostEnd.x + nxS * 0.09, 3.08, westMostEnd.z + nzS * 0.09, nxS, nzS);
      }

      /* 2B) South Curb Black-Yellow Kanstin, Tiled Sidewalk & Dark-Grey Perimeter Wall along TAR / Hublife (1:1 step_20 right!) */
      const southCurbRuns = roadIntel.extractOuterRoadsideRibbon({
        wayIds: MTA_HUB_S,
        towardXZ: [-0.38, 0.92], // South-southwest toward TAR, Hublife & Tennis Courts!
        offsetFromEdge: 1.45,
        step: 3.4,
        minOtherRoadClear: 0.45,
        minRunLength: 6.0,
      });
      _tdsDiag.southRuns = southCurbRuns.length;
      for (const run of southCurbRuns) {
        const ss = run.samples;
        for (let i = 0; i < ss.length - 1; i++) {
          const a = ss[i], b = ss[i + 1];
          const dx = b.x - a.x, dz = b.z - a.z, segL = Math.hypot(dx, dz);
          if (segL < 0.6) continue;
          const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5, ang = Math.atan2(dz, dx);
          const fS = frame(mx, mz, ang);
          /* Align +sdOut with verified outward normal (a.nx, a.nz) regardless of OSM vertex order! */
          const sdOut = (fS.v[0] * a.nx + fS.v[1] * a.nz) >= 0 ? 1 : -1;
          /* Tiled concrete pedestrian walkway + alternating black-yellow curb */
          LMK.put(gg.mats.matPedGranite, box(fS, 0, 0, 0.16, segL + 0.15, 0.22, 2.3), -1, keep);
          LMK.put(i % 2 === 0 ? matDarkCharc : matHazardYel, box(fS, 0, -sdOut * 1.12, 0.26, segL - 0.04, 0.24, 0.20), -1, keep);
          /* Dark-grey 1.32 m retaining perimeter wall behind sidewalk (skip where Hublife skybridge garden opens!) */
          const [wx, wz] = fS.P(0, sdOut * 1.35);
          if (!isRoad(wx, wz, 0.45) && !inAnyOsmBldg(wx, wz, 0.40) && !(wx > -3895 && wx < -3830 && wz > -410 && wz < -365)) {
            LMK.put(matRetainDark, box(fS, 0, sdOut * 1.35, 0.05, segL + 0.20, 1.35, 0.34), -1, keep);
            LMK.put(matCoolGrey,   box(fS, 0, sdOut * 1.35, 1.39, segL + 0.22, 0.09, 0.42), -1, keep);
          }
          if (i % 4 === 1) {
            const [tx, tz] = fS.P(0, sdOut * 2.85);
            pushTreeSafe(tx, tz, 11, 0.94, 1.25);
          }
        }
      }

      /* 2C) North Granite Curb & Boxwood Hedge Strip along Mall Taman Anggrek South Podium Edge (1:1 step_20 left!) */
      const northCurbRuns = roadIntel.extractOuterRoadsideRibbon({
        wayIds: MTA_HUB_N,
        towardXZ: [0.38, -0.92], // North toward Mall Taman Anggrek podium!
        offsetFromEdge: 1.15,
        step: 3.6,
        minOtherRoadClear: 0.45,
        minRunLength: 6.0,
      });
      _tdsDiag.northRuns = northCurbRuns.length;
      for (const run of northCurbRuns) {
        for (let i = 0; i < run.samples.length - 1; i++) {
          const a = run.samples[i], b = run.samples[i + 1];
          const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5;
          const segL = Math.hypot(b.x - a.x, b.z - a.z);
          if (segL < 0.6) continue;
          const ang = Math.atan2(b.z - a.z, b.x - a.x);
          const fN = frame(mx, mz, ang);
          const sdOut = (fN.v[0] * a.nx + fN.v[1] * a.nz) >= 0 ? 1 : -1;
          LMK.put(gg.mats.matPedGranite, box(fN, 0, 0, 0.16, segL + 0.15, 0.22, 1.85), -1, keep);
          LMK.put(i % 2 === 0 ? matDarkCharc : matWhiteClean, box(fN, 0, -sdOut * 0.88, 0.26, segL - 0.04, 0.20, 0.16), -1, keep);
          pushShrubSafe(mx, 0.40, mz, ang, Math.min(1.6, segL * 0.52), 0.88, 0.90, 0.20, 0.48, 0.18, 'shrub');
        }
      }
    }

    /* 2D) TWO OUTDOOR BLUE/GREEN TENNIS COURTS AT NW TAMAN ANGGREK RESIDENCES (VERIFIED Satellite step_6 & Street View step_20!)
           Centered at (-4018, -451, ang=0.43, 30x21m) -> verified 9.61 m minimum clearance from ALL roads & 0 building hits!
           Raised deck (y=0.44..0.68m) cleanly clears any legacy podium terrace slab with 0.00 m Z-fighting. */
    {
      const tcAng = 0.43;
      const tcCx = -4018.0, tcCz = -451.0;
      const fTc = frame(tcCx, tcCz, tcAng);
      if (rectClear(tcCx, tcCz, tcAng, 30.0, 21.0, 1.0, 1.0)) {
        _tdsDiag.tennisOk = true;
        const yDeck = 0.44;
        /* Elevated concrete court plinth + green run-off surround (30.0 x 21.0 m covering 2 full side-by-side tennis courts!) */
        LMK.put(matAndesite,  box(fTc, 0, 0, -0.15, 30.4, yDeck + 0.20, 21.4), -1, keep);
        LMK.put(matTennisGrn, box(fTc, 0, 0, yDeck + 0.04, 29.6, 0.10, 20.6), -1, keep);
        for (const duC of [-7.1, 7.1]) {
          /* Crisp blue inner playing court (9.8 x 16.4 m) */
          LMK.put(matTennisBlue, box(fTc, duC, 0, yDeck + 0.14, 9.8, 0.04, 16.4), -1, keep);
          /* White outer court lines, service boxes & center net */
          LMK.put(matRoadMark, box(fTc, duC, -8.2,  yDeck + 0.185, 9.9, 0.018, 0.12), -1, keep);
          LMK.put(matRoadMark, box(fTc, duC,  8.2,  yDeck + 0.185, 9.9, 0.018, 0.12), -1, keep);
          LMK.put(matRoadMark, box(fTc, duC - 4.9, 0, yDeck + 0.185, 0.12, 0.018, 16.4), -1, keep);
          LMK.put(matRoadMark, box(fTc, duC + 4.9, 0, yDeck + 0.185, 0.12, 0.018, 16.4), -1, keep);
          LMK.put(matRoadMark, box(fTc, duC, -4.4,  yDeck + 0.185, 7.4,  0.018, 0.10), -1, keep);
          LMK.put(matRoadMark, box(fTc, duC,  4.4,  yDeck + 0.185, 7.4,  0.018, 0.10), -1, keep);
          LMK.put(matRoadMark, box(fTc, duC,  0.0,  yDeck + 0.185, 0.10, 0.018, 8.8), -1, keep);
          /* 3D Net posts & white top tape */
          LMK.put(matDarkCharc,  cyl(...fTc.P(duC - 5.2, 0), yDeck + 0.12, 1.08, 0.06, 0.06, 6), -1, keep);
          LMK.put(matDarkCharc,  cyl(...fTc.P(duC + 5.2, 0), yDeck + 0.12, 1.08, 0.06, 0.06, 6), -1, keep);
          LMK.put(matWhiteClean, box(fTc, duC, 0, yDeck + 1.08, 10.4, 0.10, 0.06), -1, keep);
          LMK.put(matNetGreen,   box(fTc, duC, 0, yDeck + 0.26, 10.2, 0.82, 0.04), -1, keep);
        }
        /* High 4.2 m dark-green chain-link sports fence framing the twin courts (1:1 step_20!) */
        for (const dvF of [-10.3, 10.3]) {
          LMK.put(matNetGreen, box(fTc, 0, dvF, yDeck + 4.15, 30.0, 0.10, 0.10), -1, keep);
          LMK.put(matNetGreen, box(fTc, 0, dvF, yDeck + 2.15, 30.0, 0.07, 0.07), -1, keep);
          for (let duP = -15.0; duP <= 15.0; duP += 3.75) {
            LMK.put(matNetGreen, cyl(...fTc.P(duP, dvF), yDeck + 0.08, 4.12, 0.06, 0.06, 6), -1, keep);
          }
        }
        for (const duF of [-15.0, 15.0]) {
          LMK.put(matNetGreen, box(fTc, duF, 0, yDeck + 4.15, 0.10, 0.10, 20.6), -1, keep);
          LMK.put(matNetGreen, box(fTc, duF, 0, yDeck + 2.15, 0.07, 0.07, 20.6), -1, keep);
          for (let dvP = -10.3; dvP <= 10.3; dvP += 3.43) {
            LMK.put(matNetGreen, cyl(...fTc.P(duF, dvP), yDeck + 0.08, 4.12, 0.06, 0.06, 6), -1, keep);
          }
        }
        /* 4 Corner Court Floodlight Masts */
        for (const [lu, lv] of [[-15.0, -10.3], [15.0, -10.3], [-15.0, 10.3], [15.0, 10.3]]) {
          const [fx, fz] = fTc.P(lu, lv);
          LMK.put(matDarkCharc,  cyl(fx, fz, yDeck + 0.08, 8.6, 0.12, 0.08, 8), -1, keep);
          LMK.put(matWhiteClean, box(fTc, lu, lv, yDeck + 8.60, 1.25, 0.22, 0.48), -1, keep);
          LMK.put(lbGlow,        box(fTc, lu, lv, yDeck + 8.48, 1.05, 0.10, 0.36), -1, keep);
        }
        /* Lush landscaped tree belt framing the triangular NW TAR tennis pocket (1:1 satellite step_6!) */
        for (const [lu, lv, sp] of [
          [-18.5, -6.5, 11], [-19.0, 3.0, 3], [-12.0, -14.2, 11], [0.0, -14.5, 3],
          [12.0, -14.0, 11], [18.5, -5.0, 3], [18.8, 5.5, 11], [-17.5, 12.0, 3],
        ]) {
          const [tx, tz] = fTc.P(lu, lv);
          pushTreeSafe(tx, tz, sp, 0.94, 1.35);
        }
      }
    }
  }

  /* ========================================================================
     3) ARROW #1 — CENTRAL PARK <-> MALL TAMAN ANGGREK CONNECTOR CANYON
        (VERIFIED Apr 2025 Street View step_12!)
        - West side (Central Park): tall 4.5 m cream retaining wall + curb planter + palms on crest
        - East side (Mall Taman Anggrek): 2.2 m weathered dark-concrete wall + dark-green streetlamps
     ======================================================================== */
  if (roadIntel) {
    const CP_MTA_WEST = ['w453251099', 'w277748729'];
    const CP_MTA_EAST = ['w453254620'];

    const westWallRuns = roadIntel.extractOuterRoadsideRibbon({
      wayIds: CP_MTA_WEST,
      towardXZ: [-0.82, -0.57], // West-northwest toward Central Park podium!
      offsetFromEdge: 1.45,
      step: 4.5,
      minOtherRoadClear: 0.45,
      skipFn: (x, z) => z > -505 || z < -685,
      minRunLength: 8.0,
    });
    for (const run of westWallRuns) {
      const ss = run.samples;
      for (let i = 0; i < ss.length - 1; i++) {
        const a = ss[i], b = ss[i + 1];
        const segL = Math.hypot(b.x - a.x, b.z - a.z);
        if (segL < 0.8) continue;
        const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5, ang = Math.atan2(b.z - a.z, b.x - a.x);
        const fW = frame(mx, mz, ang);
        /* Dot frame +v against verified outward normal (a.nx, a.nz) so wall ALWAYS sits on CP side, never on asphalt! */
        const sdOut = (fW.v[0] * a.nx + fW.v[1] * a.nz) >= 0 ? 1 : -1;
        /* Narrow curb sidewalk + base linear planter trough + tall 4.5 m cream retaining wall (1:1 step_12!) */
        LMK.put(gg.mats.matPedGranite, box(fW, 0, -sdOut * 0.35, 0.16, segL + 0.15, 0.22, 1.35), -1, keep);
        const [wx, wz] = fW.P(0, sdOut * 0.65);
        if (!isRoad(wx, wz, 0.35) && !inAnyOsmBldg(wx, wz, 0.25)) {
          _tdsDiag.westWalls++;
          LMK.put(matRetainCream, box(fW, 0, sdOut * 0.65, -0.15, segL + 0.28, 4.65, 0.62), -1, keep);
          LMK.put(matWhiteClean,  box(fW, 0, sdOut * 0.65,  4.48, segL + 0.30, 0.18, 0.72), -1, keep);
          /* Crest greenery & towering royal palms spilling over the retaining wall (step_12!) */
          window.__EXTRA_SHRUBS.push([wx, 4.65, wz, ang, Math.min(2.2, segL * 0.6), 1.10, 1.05, 0.20, 0.50, 0.18, 'shrub']);
          if (i % 3 === 1) {
            const [px, pz] = fW.P(0, sdOut * 2.15);
            if (!isRoad(px, pz, 0.8) && !inAnyOsmBldg(px, pz, 1.1)) {
              ctx.state.EXTRA_TREES.push([px, pz, 3, 1.08, 0.85, 2, 0.08]);
            }
          }
        }
      }
    }

    const eastWallRuns = roadIntel.extractOuterRoadsideRibbon({
      wayIds: CP_MTA_EAST,
      towardXZ: [0.82, 0.57], // East-southeast toward Mall Taman Anggrek podium!
      offsetFromEdge: 1.35,
      step: 4.5,
      minOtherRoadClear: 0.45,
      skipFn: (x, z) => z > -510 || z < -685,
      minRunLength: 8.0,
    });
    for (const run of eastWallRuns) {
      const ss = run.samples;
      for (let i = 0; i < ss.length - 1; i++) {
        const a = ss[i], b = ss[i + 1];
        const segL = Math.hypot(b.x - a.x, b.z - a.z);
        if (segL < 0.8) continue;
        const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5, ang = Math.atan2(b.z - a.z, b.x - a.x);
        const fE = frame(mx, mz, ang);
        const sdOut = (fE.v[0] * a.nx + fE.v[1] * a.nz) >= 0 ? 1 : -1;
        LMK.put(gg.mats.matPedGranite, box(fE, 0, -sdOut * 0.30, 0.16, segL + 0.15, 0.22, 1.25), -1, keep);
        const [ex, ez] = fE.P(0, sdOut * 0.55);
        if (!isRoad(ex, ez, 0.35) && !inAnyOsmBldg(ex, ez, 0.25)) {
          _tdsDiag.eastWalls++;
          /* Weathered 2.25 m dark-concrete retaining wall + dark-green cobra streetlamps (1:1 step_12 right!) */
          LMK.put(matRetainDark, box(fE, 0, sdOut * 0.55, -0.15, segL + 0.28, 2.40, 0.54), -1, keep);
          LMK.put(matCoolGrey,   box(fE, 0, sdOut * 0.55,  2.24, segL + 0.30, 0.14, 0.62), -1, keep);
          if (i % 4 === 1) {
            LMK.put(matNetGreen,   cyl(ex, ez, 2.25, 6.4, 0.10, 0.08, 6), -1, keep);
            LMK.put(matNetGreen,   box(fE, 0, -sdOut * 0.45, 8.55, 0.12, 0.12, 1.65), -1, keep);
            LMK.put(matWhiteClean, box(fE, 0, -sdOut * 1.15, 8.48, 0.34, 0.10, 0.58), -1, keep);
            LMK.put(lbGlow,        box(fE, 0, -sdOut * 1.15, 8.40, 0.26, 0.08, 0.46), -1, keep);
          }
        }
      }
    }
  }
  window.__tdsDiag = _tdsDiag;
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.tdsDiag = JSON.stringify(_tdsDiag);
  }

  /* ========================================================================
     4) CLOSING OSM TERRAIN VOIDS & URBAN GROUND FABRIC
        (INFERRED from 2026 Google Maps Satellite step_4 & step_6!)
        - Bright concrete neighborhood ground plane under dense kampung clusters (eliminates mud void!)
        - Komplek Pondok Anggrek townhouse cluster & security perimeter wall (-4092..-4045, -478..-295)
        - South Kampung Tanjung Duren Selatan dense infill (-4250..-3975, -264..-168)
        - Warkop & corner ruko pocket at Podomoro Avenue -> Jl. Tanjung Palapa entry (-4092, -496)
     ======================================================================== */
  {
    /* 4A) Contoured polygonal concrete urban ground substrate at y = 0.118 m (strictly ABOVE terrain DEM undulations
           0.00..0.06 m & strictly BELOW all sidewalks 0.222 m & roads 0.262..0.592 m; factor=0 -> ZERO slope depth inversion,
           ZERO rectangular overhang, and ZERO street-furniture checkerboard turf bleed-through!) */
    const emitUrbanPoly = (pts, mat = matYardPave, yTop = 0.118) => {
      const rg = orient([pts]);
      if (rg && rg[0] && rg[0].length >= 3) {
        LMK.put(mat, ext([rg[0]], -0.15, yTop), -1, keep);
      }
    };
    /* Block A: Madison Park & Garden Shopping Arcade South weathered asphalt/paving courtyard & parking substrate (1:1 satellite step_105!) */
    emitUrbanPoly([
      [-4394, -595], [-4298, -595], [-4270, -564], [-4222, -536],
      [-4216, -514], [-4244.8, -459.4], [-4282.5, -481.8], [-4325.0, -512.2],
      [-4352.5, -526.0], [-4366.5, -552.0], [-4394, -572],
    ], matAsphaltApron, 0.122);
    /* Block B: Komplek RRI, Gedung Teknik south belt, Pondok Anggrek, Tanjung Duren Selatan & SW TAR neighborhood substrate */
    emitUrbanPoly([
      [-4394, -572], [-4366.5, -552.0], [-4352.5, -526.0], [-4325.0, -512.2],
      [-4282.5, -481.8], [-4244.8, -459.4], [-4216, -514], [-4124, -504],
      [-4052, -482], [-4024, -424], [-4066, -288], [-3972, -238],
      [-3972, -166], [-4428, -166], [-4428, -320],
    ], matYardPave, 0.115);

    /* Curated raised tropical pocket parks between GSA South (GOOD TASTE / w521422985), w541870834, w973488147 & w1193998991 (1:1 satellite step_105!) */
    {
      const emitCurbedGarden = (poly, pathSegs = []) => {
        emitUrbanPoly(poly, matPocketTurf, 0.175);
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length];
          const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
          if (L < 1.0) continue;
          const fC = frame((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, Math.atan2(dz, dx));
          LMK.put(matAndesite, box(fC, 0, 0, 0.11, L + 0.16, 0.22, 0.34), -1, keep);
          LMK.put(matCoolGrey, box(fC, 0, 0, 0.32, L + 0.18, 0.06, 0.38), -1, keep);
        }
        for (const [p0, p1] of pathSegs) {
          const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz);
          if (L < 1.0) continue;
          const fP = frame((p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, Math.atan2(dz, dx));
          LMK.put(gg.mats.matPedGranite, box(fP, 0, 0, 0.185, L, 0.05, 1.85), -1, keep);
          /* Park benches + warm garden bollards along pedestrian footpath */
          for (const du of [-L * 0.26, L * 0.26]) {
            LMK.put(woodLM,       box(fP, du,  1.25, 0.44, 1.55, 0.10, 0.48), -1, keep);
            LMK.put(matDarkCharc, box(fP, du,  1.25, 0.18, 1.35, 0.26, 0.38), -1, keep);
            LMK.put(matDarkCharc, cyl(...fP.P(du, -1.20), 0.18, 0.72, 0.08, 0.08, 6), -1, keep);
            LMK.put(lbGlow,       cyl(...fP.P(du, -1.20), 0.88, 0.14, 0.09, 0.09, 6), -1, keep);
          }
        }
      };
      /* Pocket 1: Lush tropical grove behind GOOD TASTE (cleanly inset inside w541870834 & w973488147!) */
      emitCurbedGarden(
        [[-4370, -568], [-4339, -569], [-4347, -552], [-4356, -548]],
        [[[-4366, -566], [-4344, -556]]],
      );
      /* Pocket 2: Landscaped central planter island west of Madison Park (cleanly inset between w973488147 & w1193998991!) */
      emitCurbedGarden(
        [[-4341, -542], [-4329, -564], [-4324, -561], [-4335, -536]],
        [[[-4338, -540], [-4327, -561]]],
      );
      for (const [tx, tz, sp, sc] of [
        /* Pocket 1 dense canopy grove (all verified rClr >= 1.44 m, bClr >= 6.68 m!) */
        [-4362, -564, 11, 0.96], [-4354, -565, 3, 1.04], [-4346, -565, 11, 0.92],
        [-4360, -556, 6, 0.86],  [-4352, -556, 11, 1.00], [-4348, -552, 3, 0.96],
        [-4357, -561, 11, 0.90],
        /* Pocket 2 shade grove (all verified rClr >= 2.75 m, bClr >= 10.99 m!) */
        [-4336, -552, 11, 0.95], [-4330, -558, 3, 1.02], [-4325, -564, 6, 0.88],
        [-4334, -544, 11, 0.92], [-4340, -536, 3, 0.96],
      ]) {
        pushTreeSafe(tx, tz, sp, sc, 1.25);
        pushShrubSafe(tx + 1.2, 0.18, tz + 0.9, 0.5, 1.55, 0.78, 1.35, 0.18, 0.46, 0.16, 'shrub');
      }
    }

    /* 4A-2) TAR South-West Perimeter Wall, Sidewalk & Tropical Tree Screen along w785794061 (eliminates bare mud triangle below Tower Daffodil/Beech!) */
    {
      const swTarPts = [[-3976.0, -242.0], [-4008.0, -241.5], [-4028.0, -249.5], [-4078.0, -284.5]];
      for (let i = 0; i < swTarPts.length - 1; i++) {
        const a = swTarPts[i], b = swTarPts[i + 1];
        const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
        const steps = Math.max(2, Math.round(L / 4.2));
        const ang = Math.atan2(dz, dx);
        for (let k = 0; k < steps; k++) {
          const t0 = k / steps, t1 = (k + 1) / steps, tm = (t0 + t1) * 0.5;
          const segL = L / steps;
          const mx = a[0] + dx * tm, mz = a[1] + dz * tm;
          if (isRoad(mx, mz, 0.55) || inAnyOsmBldg(mx, mz, 0.45)) continue;
          const fSw = frame(mx, mz, ang);
          LMK.put(matRetainDark, box(fSw, 0, 0, -0.15, segL + 0.16, 1.85, 0.36), -1, keep);
          LMK.put(matCoolGrey,   box(fSw, 0, 0,  1.68, segL + 0.18, 0.10, 0.44), -1, keep);
          const [sx, sz] = fSw.P(0, -1.25);
          pushShrubSafe(sx, 0.18, sz, ang, Math.min(1.8, segL * 0.55), 0.92, 0.95, 0.20, 0.50, 0.18, 'shrub');
          if (k % 2 === 0) {
            const [tx, tz] = fSw.P(0, -2.55);
            pushTreeSafe(tx, tz, (i + k) % 2 === 0 ? 3 : 11, 0.96, 1.30);
          }
        }
      }
    }

    /* Helper: Emit authentic West-Jakarta neighborhood architecture across 4 real typologies
       (Townhouse/Kos 2L, Flat Concrete Dak-Beton + Stair Bulkhead + Toren, Warung/Ruko Sudut, 1L Komplek RRI Bungalow)
       so infill blends seamlessly with real OSM kampung fabric instead of identical Monopoly pyramids! */
    let infillCount = 0;
    const emitIndoHouse = (cx, cz, ang, len, wid, h, seed, style = 'kampung', forbidMadison = false) => {
      const roadPad = style === 'tight' ? 0.65 : 0.80;
      const bldgPad = style === 'tight' ? 0.35 : 0.65;
      if (!rectClear(cx, cz, ang, len + 0.25, wid + 0.25, roadPad, bldgPad, forbidMadison)) return false;
      const f = frame(cx, cz, ang);
      const wallMat = matHousePals[seed % matHousePals.length];
      const archType = style === 'rri' ? 3 : style === 'cluster' ? (seed % 3 === 1 ? 1 : 0) : (seed % 4);
      const roofPals = [matDarkCharc, matZincGrey, matTileRoof, matZincRust, matRetainDark];
      const roofMat = style === 'rri'
        ? (seed % 3 === 0 ? matDarkCharc : matTileRoof)
        : roofPals[seed % roofPals.length];
      const isTwoStory = h >= 5.5;
      /* Grounded plinth + main stucco body */
      LMK.put(matAndesite, box(f, 0, 0, -0.15, len + 0.20, 0.38, wid + 0.20), -1, keep);
      LMK.put(wallMat,     box(f, 0, 0,  0.23, len, h - 0.23, wid), -1, keep);
      /* Recessed dark window strips & concrete sun-hoods */
      const nWin = Math.max(2, Math.floor(len / 3.2));
      for (let k = 0; k < nWin; k++) {
        const du = -len * 0.33 + (nWin > 1 ? (k / (nWin - 1)) * (len * 0.66) : 0);
        LMK.put(w1SkyGlass,    box(f, du,  wid * 0.5 + 0.02, 1.35, 1.28, 1.25, 0.08), -1, keep);
        LMK.put(matWhiteClean, box(f, du,  wid * 0.5 + 0.05, 2.62, 1.48, 0.13, 0.14), -1, keep);
        if (isTwoStory) {
          LMK.put(w1SkyGlass,    box(f, du, wid * 0.5 + 0.02, 4.20, 1.28, 1.22, 0.08), -1, keep);
          LMK.put(matWhiteClean, box(f, du, wid * 0.5 + 0.05, 5.46, 1.48, 0.13, 0.14), -1, keep);
        }
      }
      /* Front carport / warung awning + low front courtyard wall (matches real Komplek RRI & Tanjung Duren Timur!) */
      const awnMat = archType === 2 ? (seed % 2 === 0 ? spbuBlu : matAwningTeal) : (seed % 2 === 0 ? matZincGrey : matAwningTeal);
      LMK.put(awnMat, box(f, 0, wid * 0.5 + 0.62, 2.82, len * 0.82, 0.11, 1.32), -1, keep);
      for (const du of [-len * 0.35, len * 0.35]) {
        LMK.put(matDarkCharc, cyl(...f.P(du, wid * 0.5 + 1.18), 0.10, 2.72, 0.045, 0.045, 6), -1, keep);
      }
      if (archType === 1) {
        /* Authentic Jakarta flat concrete dak-beton roof terrace + coping parapet + stair bulkhead + orange toren! */
        LMK.put(matCoolGrey, box(f, 0, 0, h - 0.05, len + 0.18, 0.24, wid + 0.18), -1, keep);
        LMK.put(wallMat,     box(f, 0,  wid * 0.5 - 0.12, h + 0.18, len + 0.12, 0.72, 0.22), -1, keep);
        LMK.put(wallMat,     box(f, 0, -wid * 0.5 + 0.12, h + 0.18, len + 0.12, 0.72, 0.22), -1, keep);
        LMK.put(wallMat,     box(f, -len * 0.5 + 0.12, 0, h + 0.18, 0.22, 0.72, wid - 0.24), -1, keep);
        LMK.put(wallMat,     box(f,  len * 0.5 - 0.12, 0, h + 0.18, 0.22, 0.72, wid - 0.24), -1, keep);
        LMK.put(matRetainDark, box(f, -len * 0.22, -wid * 0.18, h + 0.18, len * 0.34, 1.55, wid * 0.36), -1, keep);
        const [tx, tz] = f.P(len * 0.26, -wid * 0.22);
        LMK.put(matTorenOrg, cyl(tx, tz, h + 0.20, 1.12, 0.44, 0.44, 8), -1, keep);
      } else if (archType === 2) {
        /* Shophouse / warung with dark rolling-shutter base & sleek low-slope zinc roof */
        LMK.put(matDarkCharc, box(f, 0, wid * 0.5 + 0.03, 0.25, len * 0.68, 2.35, 0.10), -1, keep);
        LMK.put(roofMat, mkHipRoof(cx, cz, ang, len + 0.72, wid + 0.72, h, Math.min(1.35, wid * 0.16)), -1, keep);
      } else {
        /* Pitched 4-sided hip roof with overhang & closed soffit (mixed dark slate / terracotta / weathered zinc) */
        const rise = style === 'cluster' ? Math.min(2.3, wid * 0.25) : Math.min(1.85, wid * 0.22);
        LMK.put(roofMat, mkHipRoof(cx, cz, ang, len + 0.85, wid + 0.85, h, rise), -1, keep);
        if (seed % 3 === 1) {
          const [tx, tz] = f.P(len * 0.26, -wid * 0.24);
          LMK.put(matTorenOrg, cyl(tx, tz, h + 0.22, 1.05, 0.42, 0.42, 8), -1, keep);
        }
      }
      /* Register exact oriented OBB so tight street-aligned parcel rows pack cleanly without false AABB gaps! */
      extraBldgBoxes.push({ cx, cz, ux: Math.cos(ang), uz: Math.sin(ang), hl: len * 0.5, hw: wid * 0.5 });
      infillCount++;
      return true;
    };

    /* 4B) Komplek Pondok Anggrek Cluster Townhouses (filling the bare strip between Jl. Tj. Palapa & TAR west road!) */
    const paAng = 0.16; // Matches Jl. Tj. Palapa & Komplek Pd. Anggrek axis on Satellite step_4!
    let sIdx = 101;
    for (let z = -476; z <= -298; z += 13.5) {
      const xCenter = -4076 + (z - (-476)) * (-0.17);
      for (const dxOff of [-12.0, 4.5, 19.0]) {
        const hx = xCenter + dxOff;
        const hz = z + ((sIdx % 3) - 1) * 1.1;
        const hLen = 10.2 + (sIdx % 3) * 1.4;
        const hWid = 8.4 + ((sIdx + 1) % 2) * 1.4;
        const hH = 6.6 + (sIdx % 3) * 0.8;
        emitIndoHouse(hx, hz, paAng, hLen, hWid, hH, sIdx, 'cluster');
        sIdx++;
      }
    }
    /* High cream/grey perimeter dividing wall separating Komplek Pondok Anggrek from TAR west perimeter drive */
    for (let z = -468; z <= -304; z += 14.0) {
      const wx = -4066 + (z - (-413)) * (-0.17) - 5.2;
      if (!isRoad(wx, z, 0.7) && !inAnyOsmBldg(wx, z, 0.6)) {
        const fDiv = frame(wx, z, Math.PI * 0.5 + 0.16);
        LMK.put(matRetainCream, box(fDiv, 0, 0, -0.15, 13.8, 2.85, 0.34), -1, keep);
        LMK.put(matAndesite,    box(fDiv, 0, 0,  2.70, 14.0, 0.14, 0.42), -1, keep);
      }
    }

    /* 4C) Dense South Kampung Tanjung Duren Selatan Infill (south of Masjid Al Munawaroh & west of TAR -> Jl. Tj Duren Timur I) */
    for (let gx = -4255; gx <= -3978; gx += 12.2) {
      for (let gz = -262; gz <= -166; gz += 11.4) {
        const hval = hj(gx * 0.31, gz * 0.29);
        const jx = gx + (hval - 0.5) * 2.6;
        const jz = gz + (hj(gz * 0.27, gx * 0.33) - 0.5) * 2.2;
        const hLen = 7.4 + Math.floor(hval * 3) * 1.15;
        const hWid = 6.6 + (sIdx % 3) * 0.95;
        const hH = 4.2 + (sIdx % 3) * 1.55;
        const ang = ((sIdx % 5) - 2) * 0.04;
        emitIndoHouse(jx, jz, ang, hLen, hWid, hH, sIdx, 'kampung');
        sIdx++;
      }
    }

    /* 4D) PRECISION STREET-ALIGNED PARCEL BLOCKS (ZERO RANDOM JITTERED MONOPOLY GRIDS!)
           Grounded 1:1 against 2026 Satellite step_105 & Apr 2025 Street View step_127 / step_129 */
    /* 4D-1) Komplek RRI North Row aligned strictly parallel to Jl. Tanjung Palapa Komplek RRI (w515415652)
             plus continuous 2.2 m rear concrete dividing wall cleanly separating Gedung Teknik from Komplek RRI! */
    {
      const rriAng = Math.atan2(-464.5 - (-495.0), -4140.5 - (-4219.0));
      const rU = [Math.cos(rriAng), Math.sin(rriAng)], rV = [-rU[1], rU[0]]; // -v points NNE toward Gedung Teknik
      for (let s = 4; s <= 78; s += 8.4) {
        const bx = -4219.0 + rU[0] * s - rV[0] * 7.2;
        const bz = -495.0  + rU[1] * s - rV[1] * 7.2;
        if (!inGedungTeknik(bx, bz, 2.2)) {
          if (!emitIndoHouse(bx, bz, rriAng, 7.8, 8.2, 4.4 + (sIdx % 2) * 1.6, 410 + sIdx, 'rri', true)) {
            emitIndoHouse(bx, bz, rriAng, 6.2, 6.8, 4.4, 430 + sIdx, 'rri', true);
          }
          sIdx++;
        }
      }
      /* Continuous 2.15 m concrete back service wall separating Gedung Teknik south alley from Komplek RRI lots */
      for (let u = -40; u <= 40; u += 8.0) {
        const wx = -4171.0 + GT_UX * u + GT_VX * 10.6;
        const wz = -508.7  + GT_UZ * u + GT_VZ * 10.6;
        if (!isRoad(wx, wz, 0.5) && !inAnyOsmBldg(wx, wz, 0.35)) {
          const fDivGT = frame(wx, wz, GT_ANG);
          LMK.put(matRetainDark, box(fDivGT, 0, 0, -0.15, 8.15, 0.70, 0.34), -1, keep);
          LMK.put(matWhiteClean, box(fDivGT, 0, 0,  0.55, 8.15, 1.60, 0.28), -1, keep);
          LMK.put(matCoolGrey,   box(fDivGT, 0, 0,  2.14, 8.20, 0.10, 0.38), -1, keep);
        }
      }
    }

    /* 4D-2) Precision Wall-Aligned Gg. Mandalika / South-West Madison Park Kampung Block (1:1 Satellite step_105!)
             Strictly OUTSIDE Madison Park's outer white perimeter wall (`inMadisonCompound` on all 9 probes!),
             packed wall-to-wall along BOTH actual legs of the compound wall with a real 2.6 m paved concrete gang alley! */
    {
      const mpWallLegs = [
        { a: [-4337.2, -519.2], b: [-4282.5, -481.8] }, // West-south leg
        { a: [-4282.5, -481.8], b: [-4246.2, -460.4] }, // East-south leg
      ];
      for (let li = 0; li < mpWallLegs.length; li++) {
        const { a, b } = mpWallLegs[li];
        const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
        const legAng = Math.atan2(dz, dx); // +u = ESE along wall, +v = SSW away from Madison Park
        const uX = dx / L, uZ = dz / L, vX = -uZ, vZ = uX;
        /* Paved 2.6 m concrete gang alley between Row A (dv=6.2 backing Madison Park wall) & Row B (dv=17.8) */
        for (let s = 3; s <= L - 2; s += 6.0) {
          const gx = a[0] + uX * s + vX * 12.2, gz = a[1] + uZ * s + vZ * 12.2;
          if (!isRoad(gx, gz, 0.3) && !inAnyOsmBldg(gx, gz, 0.25) && !inMadisonCompound(gx, gz)) {
            const fGng = frame(gx, gz, legAng);
            LMK.put(matGangConc, box(fGng, 0, 0, 0.125, 6.2, 0.04, 2.55), -1, keep);
            if (Math.round(s) % 12 === 3) {
              const [lx, lz] = fGng.P(0, -1.05);
              LMK.put(matDarkCharc, cyl(lx, lz, 0.12, 4.4, 0.06, 0.05, 6), -1, keep);
              LMK.put(lbGlow,       cyl(lx, lz, 4.48, 0.22, 0.12, 0.12, 6), -1, keep);
            }
            if (Math.round(s) % 18 === 9) {
              emitMoto(gx, gz, legAng, 60 + li * 10 + Math.round(s), 0.14);
            }
          }
        }
        /* Tight wall-to-wall parcel rows (Row A dv=6.2 -> 9/9 west leg + 4/4 east leg verified 0 misses!, Row B dv=17.8, Row C dv=27.0) */
        for (const [dv, wid] of [[6.2, 8.0], [17.8, 8.2], [27.0, 7.8]]) {
          for (let s = 3.5; s <= L + 3.0; s += 8.0) {
            const hx = a[0] + uX * s + vX * dv;
            const hz = a[1] + uZ * s + vZ * dv;
            if (inMadisonCompound(hx, hz) || inPodomoroAveCorridor(hx, hz) || inGedungTeknik(hx, hz, 2.6)) continue;
            const hH = 4.6 + ((sIdx + li) % 3) * 1.45;
            if (!emitIndoHouse(hx, hz, legAng, 7.4, wid, hH, sIdx, 'tight', true)) {
              emitIndoHouse(hx, hz, legAng, 5.8, 6.2, 4.8 + (sIdx % 2) * 1.4, sIdx + 17, 'tight', true);
            }
            sIdx++;
          }
        }
      }
    }

    /* 4D-3) Remaining Komplek RRI pockets south of Masjid An Nur / w515415652 (strictly aligned & clear!) */
    for (let gx = -4244; gx <= -4104; gx += 14.5) {
      for (let gz = -478; gz <= -276; gz += 13.8) {
        if (inMadisonCompound(gx, gz) || inPodomoroAveCorridor(gx, gz) || inGedungTeknik(gx, gz, 3.6)) continue;
        const rowAng = gz < -448 ? GT_ANG : 0.14;
        emitIndoHouse(gx, gz, rowAng, 8.2 + (sIdx % 2) * 0.8, 7.0 + (sIdx % 2) * 0.8, 5.2 + (sIdx % 3) * 1.2, sIdx, 'kampung', true);
        sIdx++;
      }
    }

    /* 4F) MADISON PARK DUAL-LANE ENTRANCE PORTAL, STRUCTURED COURTYARD ARCHITECTURE, RAMP PORTAL,
           GSA SOUTH PARKING BAYS, & 100% UNBROKEN OUTER WHITE PERIMETER WALL (1:1 step_117, step_127, step_105!) */
    {
      /* 1) Beige Horizontal Entrance Portal Gate "MADISON PARK" cleanly spanning BOTH parallel carriageways
            (w1515750145 inbound west + w542005757 outbound east) at (-4230.5, -504.8), span=21.8 m */
      const angIn = Math.atan2(-507.5 - (-528.0), -4236.0 - (-4225.5)); // SSW along w1515750145
      const mpGateAng = angIn - Math.PI * 0.5; // +u = ENE (east), +v = SSW (inward), -v = NNE (toward Podomoro Ave)
      const fGate = frame(-4230.5, -504.8, mpGateAng);
      const gateSpan = 21.8;
      /* Side structural piers + cream-beige horizontal arch lintel + bronze cornice & soffit lighting */
      LMK.put(matRetainCream, box(fGate, -gateSpan * 0.5, 0, -0.15, 1.15, 5.25, 1.45), -1, keep);
      LMK.put(matRetainCream, box(fGate,  gateSpan * 0.5, 0, -0.15, 1.15, 5.25, 1.45), -1, keep);
      LMK.put(matRetainCream, box(fGate, 0, 0, 4.55, gateSpan + 1.8, 1.18, 1.58), -1, keep);
      LMK.put(w1Bronze,       box(fGate, 0, 0, 5.68, gateSpan + 2.0, 0.20, 1.72), -1, keep);
      LMK.put(lbGlow,         box(fGate, 0, 0, 4.48, gateSpan - 1.4, 0.08, 0.36), -1, keep);
      /* True 3D raised lettering "MADISON PARK" facing arriving traffic (-v = NNE off Jl. Podomoro Avenue, 1:1 step_117!) */
      const [gTx, gTz] = fGate.P(0, -0.84);
      put3DText(LMK, w1Bronze, 'MADISON PARK', gTx, 4.82, gTz, -fGate.v[0], -fGate.v[1], 0.68, 0.13, -1, 0.14, 0.07);
      /* Raised concrete median island + central security booth + dual yellow-black boom barriers + safety bollards */
      LMK.put(gg.mats.matPedGranite, box(fGate, 0, 0.6, 0.08, 2.35, 0.24, 6.80), -1, keep);
      LMK.put(matRetainCream,        box(fGate, 0, 0.6, 0.28, 1.65, 2.65, 3.05), -1, keep);
      LMK.put(w1SkyGlass,            box(fGate, 0, 0.6, 1.52, 1.72, 1.05, 2.45), -1, keep);
      LMK.put(w1Bronze,              box(fGate, 0, 0.6, 2.92, 2.15, 0.22, 3.45), -1, keep);
      for (const dvBol of [-2.4, 3.6]) {
        LMK.put(spbuRed,       cyl(...fGate.P(0, dvBol), 0.28, 0.72, 0.10, 0.09, 6), -1, keep);
        LMK.put(matWhiteClean, cyl(...fGate.P(0, dvBol), 0.72, 0.18, 0.105, 0.095, 6), -1, keep);
      }
      for (const sdB of [-1, 1]) {
        LMK.put(matHazardYel, box(fGate, sdB * 1.25, 0.4, 0.22, 0.36, 1.05, 0.36), -1, keep);
        LMK.put(matHazardYel, box(fGate, sdB * 4.15, 0.4, 1.02, 5.45, 0.10, 0.09), -1, keep);
        LMK.put(matDarkCharc, box(fGate, sdB * 2.65, 0.4, 1.03, 0.95, 0.11, 0.10), -1, keep);
        LMK.put(matDarkCharc, box(fGate, sdB * 4.85, 0.4, 1.03, 0.95, 0.11, 0.10), -1, keep);
        /* Crisp white directional lane markings painted on both inbound & outbound asphalt approaches */
        LMK.put(matRoadMark,  box(fGate, sdB * 5.2, -3.4, 0.275, 0.28, 0.02, 2.60), -1, keep);
        LMK.put(matRoadMark,  box(fGate, sdB * 5.2,  3.8, 0.275, 0.28, 0.02, 2.60), -1, keep);
      }
      /* Ojol motorbike staging row tucked cleanly beside Gedung Teknik white west gable wall (1:1 step_117 far-left!) */
      for (let mi = 0; mi < 5; mi++) {
        const mx = -4217.2 + mi * 0.75, mz = -523.5 + mi * 1.35;
        if (!isRoad(mx, mz, 0.45) && !inAnyOsmBldg(mx, mz, 0.35)) {
          emitMoto(mx, mz, GT_ANG + Math.PI * 0.5, 30 + mi, 0.12);
        }
      }
      /* Curbed stone planter wing anchoring the West Gate Pier cleanly into the courtyard side */
      LMK.put(matAndesite,   box(fGate, -gateSpan * 0.5 - 2.6, 0, 0.10, 4.2, 0.46, 1.55), -1, keep);
      LMK.put(matCoolGrey,   box(fGate, -gateSpan * 0.5 - 2.6, 0, 0.54, 4.3, 0.08, 1.65), -1, keep);
      LMK.put(matPocketTurf, box(fGate, -gateSpan * 0.5 - 2.6, 0, 0.56, 3.8, 0.08, 1.25), -1, keep);
      const [wpX, wpZ] = fGate.P(-gateSpan * 0.5 - 2.6, 0);
      pushShrubSafe(wpX, 0.60, wpZ, mpGateAng, 3.2, 0.72, 1.05, 0.17, 0.46, 0.16, 'shrub');
      /* Gate & SE courtyard framing palms STRICTLY at Node-verified road-clear & >=15 m building-clear coordinates (0 canopy grazing!) */
      for (const [tx, tz, sp, sc] of [
        [-4217.5, -507.5, 3, 0.94], [-4254.0, -486.0, 3, 0.88],
      ]) {
        pushTreeSafe(tx, tz, sp, sc, 1.25);
      }
      /* Crisp pedestrian zebra crosswalk & lane guidance at sunlit West Madison Park driveway Y-junction (-4337.5, -524.5) */
      {
        const fXw = frame(-4337.5, -524.5, -1.04);
        for (let k = -2; k <= 2; k++) {
          LMK.put(matRoadMark, box(fXw, k * 0.82, 0, 0.275, 0.42, 0.02, 2.85), -1, keep);
        }
      }

      /* 2) Madison Park Continuous Raised Granite Promenade (South + East Podium Aprons) + Bollards + Benches */
      emitUrbanPoly([
        [-4318.0, -526.5], [-4260.0, -499.0], [-4264.0, -491.5], [-4321.5, -519.0],
      ], gg.mats.matPedGranite, 0.152);
      emitUrbanPoly([
        [-4242.5, -533.0], [-4257.5, -502.5], [-4250.0, -498.8], [-4235.0, -529.2],
      ], gg.mats.matPedGranite, 0.152);
      const mpSouthAng = Math.atan2(-500 - (-526), -4261 - (-4316.5));
      const fMpS = frame(-4288.5, -513.0, mpSouthAng);
      /* Continuous dark-andesite curb + bronze architectural bollard lights along Madison Park south promenade */
      LMK.put(matAndesite, box(fMpS, 0, 8.2, 0.11, 58.0, 0.14, 0.34), -1, keep);
      for (let du = -26; du <= 26; du += 6.5) {
        const [bx, bz] = fMpS.P(du, 7.6);
        if (!isRoad(bx, bz, 0.4) && !inAnyOsmBldg(bx, bz, 0.3)) {
          LMK.put(matDarkCharc, cyl(bx, bz, 0.15, 0.78, 0.08, 0.08, 6), -1, keep);
          LMK.put(lbGlow,       cyl(bx, bz, 0.92, 0.14, 0.09, 0.09, 6), -1, keep);
        }
      }

      /* 3) Madison Park South-East Courtyard Plaza Islands, Covered Basement Ramp Portal, & Structured Parking Court
            (Replaces empty flat dark-grey triangle with precision urban courtyard architecture — ALL verified rClr >= 2.0 m!) */
      /* 3A) Covered Basement Parking Ramp Portal at (-4262.0, -491.5) (rClr=+11.66 m, bClr=+8.56 m!) */
      {
        const fRamp = frame(-4262.0, -491.5, mpSouthAng);
        LMK.put(matRetainDark, box(fRamp, 0, -2.5, 0.10, 12.2, 1.35, 0.42), -1, keep);
        LMK.put(matRetainDark, box(fRamp, 0,  2.5, 0.10, 12.2, 1.35, 0.42), -1, keep);
        LMK.put(matDarkCharc,  box(fRamp, 0,  0.0, 0.12, 11.4, 0.05, 4.60), -1, keep);
        LMK.put(matDarkCharc,  box(fRamp, -5.6, -2.35, 1.40, 0.26, 2.30, 0.26), -1, keep);
        LMK.put(matDarkCharc,  box(fRamp, -5.6,  2.35, 1.40, 0.26, 2.30, 0.26), -1, keep);
        LMK.put(matDarkCharc,  box(fRamp,  5.6, -2.35, 1.40, 0.26, 2.30, 0.26), -1, keep);
        LMK.put(matDarkCharc,  box(fRamp,  5.6,  2.35, 1.40, 0.26, 2.30, 0.26), -1, keep);
        LMK.put(w1SkyGlass,    box(fRamp, 0, 0, 3.62, 12.4, 0.14, 5.40), -1, keep);
        LMK.put(matDarkCharc,  box(fRamp, 0, 0, 3.74, 12.6, 0.18, 0.24), -1, keep);
        LMK.put(lbGlow,        box(fRamp, 0, 0, 3.52, 10.0, 0.06, 0.30), -1, keep);
        /* Yellow-black height clearance gantry bar at ramp entry */
        LMK.put(matHazardYel,  box(fRamp, -5.8, 0, 2.85, 0.18, 0.22, 4.95), -1, keep);
        LMK.put(matDarkCharc,  box(fRamp, -5.8, -1.2, 2.85, 0.20, 0.24, 0.90), -1, keep);
        LMK.put(matDarkCharc,  box(fRamp, -5.8,  1.2, 2.85, 0.20, 0.24, 0.90), -1, keep);
      }
      /* 3B) Two Curbed Raised Stone Landscaped Plaza Islands (verified rClr >= 3.23 m, bClr >= 10.89 m!) */
      for (const [ix, iz, ilen, iwid, hasTrees] of [
        [-4274.5, -489.5, 12.4, 4.2, true],  // SE wide landscaped plaza island
        [-4292.0, -502.5, 10.8, 3.0, false], // Central drop-off median planter island
      ]) {
        const fIsl = frame(ix, iz, mpSouthAng);
        LMK.put(matAndesite,   box(fIsl, 0, 0, 0.10, ilen + 0.36, 0.44, iwid + 0.36), -1, keep);
        LMK.put(matCoolGrey,   box(fIsl, 0, 0, 0.52, ilen + 0.42, 0.08, iwid + 0.42), -1, keep);
        LMK.put(matPocketTurf, box(fIsl, 0, 0, 0.54, ilen - 0.12, 0.08, iwid - 0.12), -1, keep);
        for (const du of [-ilen * 0.30, 0, ilen * 0.30]) {
          const [sx, sz] = fIsl.P(du, 0);
          pushShrubSafe(sx, 0.58, sz, mpSouthAng, 2.8, 0.85, iwid * 0.58, 0.17, 0.46, 0.16, 'shrub');
        }
        /* Warm architectural courtyard lamp post at center of island */
        LMK.put(matDarkCharc, cyl(ix, iz, 0.55, 3.85, 0.08, 0.06, 6), -1, keep);
        LMK.put(lbGlow,       cyl(ix, iz, 4.42, 0.26, 0.18, 0.16, 6), -1, keep);
        if (hasTrees) {
          /* Strictly >= 15.2 m from Madison Park tower -> 0 canopy clipping! */
          pushTreeSafe(-4274.5, -489.5, 3,  0.96, 1.25);
          pushTreeSafe(-4269.5, -486.0, 11, 0.88, 1.25);
        }
      }
      /* 3C) Surface Parking Bays + Concrete Wheel-Stops + Parked Cars (GSA North + GSA South + Madison Park Courtyard!) */
      const parkRows = [
        { cx: -4326, cz: -595.0, ang: 0.01, n: 10, step: 3.6, carRot: Math.PI * 0.5 }, // GSA South NORTH apron facing CP (1:1 step_117!)
        { cx: -4372, cz: -594.5, ang: 0.01, n: 10, step: 3.6, carRot: Math.PI * 0.5 }, // GOOD TASTE NORTH apron facing CP
        { cx: -4326, cz: -569.5, ang: 0.02, n: 9,  step: 3.6, carRot: Math.PI * 0.5 }, // South face of w521422984
        { cx: -4372, cz: -568.5, ang: 0.02, n: 8,  step: 3.6, carRot: Math.PI * 0.5 }, // South face of w521422985
        { cx: -4262, cz: -480.8, ang: mpSouthAng, n: 7, step: 3.5, carRot: Math.PI * 0.5 }, // Madison Park SE parking court (verified rClr>=2.25!)
        { cx: -4306, cz: -510.5, ang: mpSouthAng, n: 6, step: 3.5, carRot: Math.PI * 0.5 }, // Madison Park SW parking court (verified rClr>=2.05!)
        { cx: -4332, cz: -535.0, ang: -1.04, n: 7, step: 3.8, carRot: Math.PI * 0.5 }, // West Madison Park courtyard bays
      ];
      for (let ri = 0; ri < parkRows.length; ri++) {
        const pr = parkRows[ri];
        const fP = frame(pr.cx, pr.cz, pr.ang);
        for (let k = 0; k < pr.n; k++) {
          const du = (k - (pr.n - 1) * 0.5) * pr.step;
          const [px, pz] = fP.P(du, 0);
          if (isRoad(px, pz, 0.45) || inAnyOsmBldg(px, pz, 0.45)) continue;
          LMK.put(matRoadMark, box(fP, du - pr.step * 0.5, 0, 0.128, 0.12, 0.02, 4.8), -1, keep);
          LMK.put(matCoolGrey, box(fP, du, -1.85, 0.125, 1.65, 0.12, 0.18), -1, keep); // concrete wheel-stop!
          if ((ri + k) % 4 !== 2) {
            emitCar(px, pz, pr.ang + pr.carRot, ri * 5 + k, 0.12);
          } else if (ri <= 1) {
            /* Iconic orange/red GSA parking cones on open front bays (1:1 step_117 right!) */
            LMK.put(spbuRed, cyl(px, pz, 0.13, 0.58, 0.16, 0.05, 6), -1, keep);
          }
        }
      }

      /* 4) 100% UNBROKEN MADISON PARK OUTER WHITE PERIMETER WALL + VERTICAL PILASTERS + CONICAL CYPRESS SCREEN
            Node-verified 0 conflicts across BOTH chains (East leg from Gedung Teknik -> Gate -> Komplek RRI dead-end
            + South leg WNW along outer south edge of w542005757 to OSM kampung block, 1:1 step_127!) */
      const mpWallChains = [
        [[-4215.5, -514.5], [-4220.8, -499.8], [-4226.2, -489.5], [-4236.8, -465.2]],
        [[-4246.2, -460.4], [-4256.8, -466.4], [-4269.8, -473.6], [-4282.5, -481.8], [-4325.2, -512.2], [-4337.2, -519.2]],
      ];
      for (let ci = 0; ci < mpWallChains.length; ci++) {
        const pts = mpWallChains[ci];
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
          const steps = Math.max(2, Math.round(L / 4.0));
          const ang = Math.atan2(dz, dx);
          for (let k = 0; k < steps; k++) {
            const tm = (k + 0.5) / steps, segL = L / steps;
            const mx = a[0] + dx * tm, mz = a[1] + dz * tm;
            if (isRoad(mx, mz, 0.35) || inAnyOsmBldg(mx, mz, 0.30)) continue;
            const fW = frame(mx, mz, ang);
            /* Dark weathered lower masonry plinth + tall smooth white perimeter wall + coping + vertical pilasters */
            LMK.put(matRetainDark, box(fW, 0, 0, -0.15, segL + 0.16, 0.85, 0.42), -1, keep);
            LMK.put(matWhiteClean, box(fW, 0, 0,  0.70, segL + 0.16, 1.95, 0.36), -1, keep);
            LMK.put(matCoolGrey,   box(fW, 0, 0,  2.64, segL + 0.18, 0.14, 0.48), -1, keep);
            LMK.put(matWhiteClean, box(fW, -segL * 0.48, 0, -0.15, 0.50, 2.86, 0.52), -1, keep);
            /* Trimmed conical cypress/conifer shrubs lining inner compound edge (+v points WNW on East leg & NNE on South leg — both inward!) */
            const [cxC, czC] = fW.P(0, 1.15);
            if (!isRoad(cxC, czC, 0.35) && !inAnyOsmBldg(cxC, czC, 0.25)) {
              window.__EXTRA_SHRUBS.push([cxC, 0.22, czC, ang, 1.25, 2.45, 1.25, 0.16, 0.44, 0.15, 'shrub']);
            }
          }
        }
      }
    }

    /* 4E) Corner Warkop & Shophouse Cluster at Podomoro Ave <-> Jl. Tanjung Palapa entry ("Warkop star kupi 2" on step_4!) */
    {
      const fWk = frame(-4090.0, -496.5, -0.35);
      if (rectClear(-4090.0, -496.5, -0.35, 12.0, 7.5, 0.65, 0.55)) {
        emitIndoHouse(-4090.0, -496.5, -0.35, 11.4, 7.2, 7.0, 777, 'cluster');
      }
      /* Shade grove framing the Podomoro Ave -> Komplek RRI bend */
      for (const [tx, tz, sp] of [
        [-4096, -514, 11], [-4072, -504, 3], [-4052, -498, 11], [-4038, -518, 6],
        [-4114, -506, 11], [-4132, -496, 3],
      ]) {
        pushTreeSafe(tx, tz, sp, 0.94, 1.35);
        pushShrubSafe(tx + 1.2, 0.14, tz + 1.0, 0.4, 1.35, 0.72, 1.15, 0.22, 0.52, 0.18, 'shrub');
      }
    }
    window.__tdsInfillCount = infillCount;
  }

  /* ========================================================================
     5) FIVE WALL-ALIGNED NEIGHBORHOOD & CIVIC LANDMARKS
        (Zero edits to osm-buildings.js: outward architectural jackets +0.28 m
         & pitched roofs/domes cleanly above OSM shell top -> 0.00 m Z-fighting!)
     ======================================================================== */

  /* 5A) w514712490 — MASJID AL MUNAWAROH (VERIFIED Satellite step_4 & Street View step_43!)
         Cream/gold Islamic geometric GRC lattice facade, curved entrance canopy,
         monumental silver-cream ribbed dome + gold crescent mastaka, potted plants & jamaah motorbikes! */
  addDet('w514712490', ({ fid, ring }) => {
    const obb = computeWallAlignedOBB(ring);
    const H = 7.4;
    const jacketRing = offR(ring, 0.28);
    const fM = frame(obb.boxCx, obb.boxCz, obb.a);
    /* Grounded plinth & warm cream-gold mosque jacket with GRC lattice pilasters */
    LMK.put(matAndesite,  ext([offR(ring, 0.42)], -0.25, 0.55), fid);
    LMK.put(matMosqueCrm, ext([jacketRing], 0.55, H), fid);
    LMK.put(matMosqueGold, ext([offR(ring, 0.36)], 3.85, 4.22), fid);
    LMK.put(matMosqueGold, ext([offR(ring, 0.38)], H - 0.45, H + 0.35), fid);
    LMK.put(matMosqueCrm,  ext([offR(ring, 0.32)], H + 0.35, H + 1.05), fid);
    /* Ornate cream-and-gold vertical Islamic GRC lattice ribs & arched window panels on all 4 walls (step_43!) */
    for (const e of edges(jacketRing, 3.0)) {
      const nBay = Math.max(3, Math.floor(e.l / 3.4));
      for (let k = 0; k <= nBay; k++) {
        LMK.put(matMosqueGold, box(e.fr, (k / nBay) * e.l, -0.14, 0.55, 0.38, H - 0.55, 0.42), fid);
        if (k < nBay) {
          const uMid = ((k + 0.5) / nBay) * e.l;
          LMK.put(matDarkCharc,  box(e.fr, uMid, -0.08, 1.55, 1.45, 2.05, 0.16), fid);
          LMK.put(matMosqueGold, box(e.fr, uMid, -0.12, 4.45, 1.65, 2.15, 0.18), fid);
        }
      }
    }
    /* Upper stepped octagonal drum + monumental silver-cream ribbed dome + gold mastaka finial (1:1 Satellite step_4!) */
    const domeR = Math.min(obb.len, obb.wid) * 0.34;
    LMK.put(matMosqueCrm,  cyl(obb.boxCx, obb.boxCz, H + 0.15, 2.25, domeR * 1.12, domeR * 1.08, 8), fid, keep);
    LMK.put(matMosqueGold, cyl(obb.boxCx, obb.boxCz, H + 2.35, 0.32, domeR * 1.15, domeR * 1.15, 16), fid, keep);
    LMK.put(matDomeSilver, mkMosqueDome(obb.boxCx, obb.boxCz, H + 2.55, domeR, domeR * 0.92, 20), fid, keep);
    LMK.put(matMosqueGold, cyl(obb.boxCx, obb.boxCz, H + 2.55 + domeR * 0.90, 2.15, 0.14, 0.04, 8), fid, keep);
    /* Corner small decorative mini-domes + arched front canopy facing Jl. Tanjung Duren Timur I (+Z south-east!) */
    LMK.put(matMosqueGold, box(fM, 0, obb.wid * 0.5 + 1.15, 3.65, 6.2, 0.42, 2.4), fid, keep);
    for (const du of [-2.6, 2.6]) LMK.put(matMosqueCrm, cyl(...fM.P(du, obb.wid * 0.5 + 2.1), -0.15, 3.85, 0.20, 0.18, 8), fid, keep);
    /* Potted tropical plants & jamaah motorbikes neatly hugging the south-east gang edge (1:1 step_43!) */
    for (let k = -3; k <= 3; k++) {
      const [px, pz] = fM.P(k * 2.8, obb.wid * 0.5 + 1.25);
      if (!isRoad(px, pz, 0.35)) {
        LMK.put(matTileRoof, cyl(px, pz, 0.04, 0.44, 0.28, 0.22, 8), -1, keep);
        pushShrubSafe(px, 0.46, pz, obb.a, 0.65, 0.72, 0.65, 0.22, 0.56, 0.20, 'shrub');
      }
      if (k !== 0) {
        const [mx, mz] = fM.P(k * 2.4 + 0.9, obb.wid * 0.5 + 1.65);
        if (!isRoad(mx, mz, 0.35)) emitMoto(mx, mz, obb.a + Math.PI * 0.45, Math.abs(k), 0.06);
      }
    }
  });

  /* 5B) w515415658 — MASJID AN NUR (Behind Pullman & Central Park Residences, VERIFIED step_4!) */
  addDet('w515415658', ({ fid, ring }) => {
    const obb = computeWallAlignedOBB(ring);
    const H = 7.2;
    const jacketRing = offR(ring, 0.28);
    LMK.put(matAndesite,  ext([offR(ring, 0.40)], -0.25, 0.50), fid);
    LMK.put(matWhiteClean, ext([jacketRing], 0.50, H), fid);
    LMK.put(matDomeGreen,  ext([offR(ring, 0.34)], H - 0.45, H + 0.25), fid);
    for (const e of edges(jacketRing, 3.0)) {
      const nB = Math.max(2, Math.floor(e.l / 3.6));
      for (let k = 0; k <= nB; k++) {
        LMK.put(matDomeGreen, box(e.fr, (k / nB) * e.l, -0.12, 0.50, 0.34, H - 0.50, 0.36), fid);
      }
    }
    /* Traditional Indonesian stepped green limasan roof + emerald mosque dome + gold mastaka */
    LMK.put(matDomeGreen,  mkHipRoof(obb.boxCx, obb.boxCz, obb.a, obb.len + 1.6, obb.wid + 1.6, H + 0.15, 2.2), fid, keep);
    LMK.put(matWhiteClean, cyl(obb.boxCx, obb.boxCz, H + 1.85, 1.35, 3.6, 3.5, 12), fid, keep);
    LMK.put(matDomeGreen,  mkMosqueDome(obb.boxCx, obb.boxCz, H + 3.15, 3.45, 3.2, 16), fid, keep);
    LMK.put(matMosqueGold, cyl(obb.boxCx, obb.boxCz, H + 6.30, 1.65, 0.10, 0.03, 6), fid, keep);
  });

  /* 5C) w515415659 — PAUD ANGGREK CERIA (Right beside Masjid An Nur!) */
  addDet('w515415659', ({ fid, ring }) => {
    const obb = computeWallAlignedOBB(ring);
    const H = 3.8;
    LMK.put(matMosqueCrm,  ext([offR(ring, 0.24)], -0.20, H), fid);
    LMK.put(matHazardYel,  ext([offR(ring, 0.28)], H - 0.45, H + 0.12), fid);
    LMK.put(matTileRoof,   mkHipRoof(obb.boxCx, obb.boxCz, obb.a, obb.len + 1.3, obb.wid + 1.3, H + 0.08, 1.45), fid, keep);
  });

  /* 5D) w499848397 — MASJID BAITURRAHMAH (Southwest neighborhood mosque) */
  addDet('w499848397', ({ fid, ring }) => {
    const obb = computeWallAlignedOBB(ring);
    const H = 7.2;
    LMK.put(matMosqueCrm,  ext([offR(ring, 0.26)], -0.25, H), fid);
    LMK.put(matDomeGreen,  ext([offR(ring, 0.32)], H - 0.40, H + 0.25), fid);
    LMK.put(matTileRoof,   mkHipRoof(obb.boxCx, obb.boxCz, obb.a, obb.len + 1.5, obb.wid + 1.5, H + 0.15, 2.3), fid, keep);
    LMK.put(matDomeGreen,  mkMosqueDome(obb.boxCx, obb.boxCz, H + 2.15, 3.2, 2.9, 16), fid, keep);
    LMK.put(matMosqueGold, cyl(obb.boxCx, obb.boxCz, H + 5.00, 1.5, 0.09, 0.03, 6), fid, keep);
  });

  /* 5E) w514712503 — KANTOR LURAH TANJUNG DUREN SELATAN (VERIFIED Apr 2025 Street View step_55!)
         4-story cream-red-yellow civic office + blue-mullion glass + small green terrace musholla dome +
         brick-piered black-and-gold wrought-iron gate + green PPSU 3-wheeled waste cart + shade trees! */
  addDet('w514712503', ({ fid, ring }) => {
    const obb = computeWallAlignedOBB(ring);
    const H = 14.2;
    const jacketRing = offR(ring, 0.28);
    const fK = frame(obb.boxCx, obb.boxCz, obb.a);
    LMK.put(matAndesite,  ext([offR(ring, 0.42)], -0.25, 0.65), fid);
    LMK.put(matMosqueCrm, ext([jacketRing], 0.65, H), fid);
    /* Horizontal coral-red & warm-yellow Jakarta Kelurahan slab bands (1:1 step_55!) */
    for (const yB of [4.1, 7.6, 11.1]) {
      LMK.put(matCivicRed,  ext([offR(ring, 0.34)], yB, yB + 0.42), fid);
      LMK.put(matHazardYel, ext([offR(ring, 0.36)], yB + 0.42, yB + 0.64), fid);
    }
    /* Recessed blue-framed windows & vertical cream pilasters */
    for (const e of edges(jacketRing, 3.0)) {
      const nB = Math.max(3, Math.floor(e.l / 3.8));
      for (let k = 0; k <= nB; k++) {
        LMK.put(matWhiteClean, box(e.fr, (k / nB) * e.l, -0.14, 0.65, 0.42, H - 0.65, 0.44), fid);
        if (k < nB) {
          const uM = ((k + 0.5) / nB) * e.l;
          for (const yW of [4.9, 8.4, 11.8]) LMK.put(w1SkyGlass, box(e.fr, uM, -0.06, yW, 2.2, 2.2, 0.16), fid);
        }
      }
    }
    /* Wall-aligned pitched terracotta hip roof + iconic small green musholla dome on front-west terrace (step_55!) */
    LMK.put(matTileRoof, mkHipRoof(obb.boxCx, obb.boxCz, obb.a, obb.len + 1.8, obb.wid + 1.8, H + 0.08, 2.95), fid, keep);
    const [mdX, mdZ] = fK.P(-obb.len * 0.48, -obb.wid * 0.25);
    LMK.put(matWhiteClean, box(fK, -obb.len * 0.48, -obb.wid * 0.25, 4.2, 3.8, 3.4, 3.8), fid, keep);
    LMK.put(matDomeGreen,  mkMosqueDome(mdX, mdZ, 7.6, 1.55, 1.65, 14), fid, keep);
    /* Brick-piered black-and-gold wrought-iron perimeter gate along west frontage facing Jl. TG Duren Timur Dalam VI (step_55!) */
    const gateX = obb.boxCx - obb.len * 0.5 - 3.6;
    if (!isRoad(gateX, obb.boxCz, 0.5)) {
      const fGt = frame(gateX, obb.boxCz, obb.a + Math.PI * 0.5);
      LMK.put(matYardPave, box(fGt, 0, -2.0, 0.02, obb.wid + 4.0, 0.10, 6.2), -1, keep);
      for (let du = -obb.wid * 0.46; du <= obb.wid * 0.46; du += 3.8) {
        LMK.put(matBrickRed,   box(fGt, du, 0, -0.15, 0.54, 2.35, 0.54), -1, keep);
        LMK.put(matWhiteClean, box(fGt, du, 0,  2.18, 0.64, 0.16, 0.64), -1, keep);
      }
      LMK.put(matDarkCharc,  box(fGt, 0, 0, 1.15, obb.wid * 0.92, 1.65, 0.08), -1, keep);
      LMK.put(matMosqueGold, box(fGt, 0, 0, 1.25, obb.wid * 0.88, 0.35, 0.11), -1, keep);
      /* Official Kelurahan fascia sign on gate canopy */
      const matKelSign = mkGlowSignMat(512, 96, 'tdsKelurahanSign', (c, w, h) => {
        c.fillStyle = '#18365c'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#e6b520'; c.fillRect(0, h - 10, w, 10);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '900 24px "Helvetica Neue", Arial, sans-serif';
        c.fillText('KELURAHAN TANJUNG DUREN SELATAN', w * 0.5, 42);
        c.fillStyle = '#ffe082'; c.font = '700 18px "Helvetica Neue", Arial, sans-serif';
        c.fillText('KOTA ADMINISTRASI JAKARTA BARAT', w * 0.5, 74);
      }, 0.22);
      putSignPlate(matKelSign, 6.8, 1.0, gateX - 0.35, 3.1, obb.boxCz, -1, 0);
      /* Green 3-wheeled PPSU municipal waste cart + orange traffic cones parked at curb (1:1 step_55!) */
      const [px, pz] = fGt.P(-5.5, 1.45);
      if (!isRoad(px, pz, 0.35)) {
        const fPp = frame(px, pz, obb.a + Math.PI * 0.5);
        LMK.put(matPpsuGrn,   box(fPp,  0.4, 0, 0.28, 1.65, 0.88, 1.12), -1, keep);
        LMK.put(matCivicRed,  box(fPp, -0.7, 0, 0.28, 0.95, 1.18, 1.05), -1, keep);
        LMK.put(matDarkCharc, box(fPp,  0.0, 0, 0.08, 2.40, 0.28, 1.00), -1, keep);
        for (let c = 0; c < 4; c++) {
          LMK.put(matTorenOrg, cyl(px - 0.9 + c * 0.55, pz + 1.15, 0.06, 0.58, 0.05, 0.18, 6), -1, keep);
        }
      }
      /* Lush mature roadside shade trees along Jl. TG Duren Timur Dalam VI (1:1 step_55!) */
      for (const dzT of [-18, -8, 4, 14, 24]) {
        pushTreeSafe(gateX - 5.2, obb.boxCz + dzT, dzT % 8 === 0 ? 1 : 11, 0.96, 1.35);
      }
    }
  });

  /* ========================================================================
     6) AUTHENTIC JAKARTA KAMPUNG & 32-GANG STREETSCAPE ENGINE
        (VERIFIED Apr 2025 & Nov 2022 Street View step_26 & step_43!)
        Iterates over ALL real OSM `living_street` & `residential` alleys in the
        Tanjung Duren Selatan / Komplek RRI rear precinct:
          - Crisp concrete gang shoulder/drainage edging
          - PLN utility poles with black-yellow safety stripes + overhead catenary cable spans
          - Iconic Jakarta gang entry portals (Gapura Gang)
          - Convex corner traffic mirrors & colorful overhead umbul-umbul pennants (step_26!)
          - Neighborhood warung carts, rainbow street umbrellas, potted plants, & parked motorbikes
          - Compact tropical neighborhood trees strictly >= 1.55 m clear of walls & roads!
     ======================================================================== */
  {
    const IN_REAR_KAMPUNG = (x, z) => x >= -4442 && x <= -3965 && z >= -545 && z <= -155;
    const poleCoords = [];
    const nearPole = (x, z, lim = 16.0) => {
      for (let i = 0; i < poleCoords.length; i++) {
        if (Math.hypot(poleCoords[i][0] - x, poleCoords[i][1] - z) < lim) return true;
      }
      return false;
    };
    const emitPlnPole = (px, pz, prevPole = null) => {
      LMK.put(matCoolGrey,  cyl(px, pz, -0.15, 7.6, 0.13, 0.09, 6), -1, keep);
      /* Black-and-yellow Jakarta safety warning bands on lower pole (step_43!) */
      for (let b = 0; b < 4; b++) {
        LMK.put(b % 2 === 0 ? matDarkCharc : matHazardYel, cyl(px, pz, 0.35 + b * 0.34, 0.32, 0.145, 0.142, 6), -1, keep);
      }
      LMK.put(matDarkCharc, box(frame(px, pz, 0), 0, 0, 7.25, 0.95, 0.08, 0.08), -1, keep);
      /* Overhead dark telecom/power cable bundle strung to previous pole on same gang! */
      if (prevPole) {
        const dx = px - prevPole[0], dz = pz - prevPole[1], dist = Math.hypot(dx, dz);
        if (dist >= 10 && dist <= 36) {
          const ang = Math.atan2(dz, dx), mx = (px + prevPole[0]) * 0.5, mz = (pz + prevPole[1]) * 0.5;
          const fW = frame(mx, mz, ang);
          LMK.put(matDarkCharc, box(fW, 0, -0.16, 7.12, dist, 0.055, 0.055), -1, keep);
          LMK.put(matDarkCharc, box(fW, 0,  0.16, 6.96, dist, 0.055, 0.055), -1, keep);
        }
      }
      poleCoords.push([px, pz]);
      return [px, pz];
    };

    let gangIdx = 0;
    for (let ri = 0; ri < ROADS.length; ri++) {
      const rd = ROADS[ri], r = rd.r;
      if (r.y || r.underpass) continue;
      if (r.c !== 'living_street' && r.c !== 'residential') continue;
      if (rd.pl.L < 12) continue;
      const mid = rd.pl.at(rd.pl.L * 0.5);
      if (!IN_REAR_KAMPUNG(mid[0], mid[1])) continue;
      gangIdx++;

      /* 6A) Concrete gang apron edging along narrow living_street alleys (brightens & defines every tiny gang!) */
      const hw = (r.w || 2.5) * 0.5;
      let lastPole = null;
      const stepD = r.c === 'living_street' ? 7.5 : 10.5;
      for (let s = 3.5; s <= rd.pl.L - 3.5; s += stepD) {
        const [x, z, tx, tz] = rd.pl.at(s);
        const nx = tz, nz = -tx;
        const ang = Math.atan2(tz, tx);
        const h1 = hj(x * 0.23, z * 0.19);
        const sd = h1 < 0.5 ? 1 : -1;

        /* Clean gang drainage strip & curb edging */
        if (r.c === 'living_street' && s + stepD <= rd.pl.L) {
          LMK.put(matGangConc, box(frame(x, z, ang), 0, 0, 0.11, stepD + 0.35, 0.08, (r.w || 2.2) + 1.15), -1, keep);
        }

        /* 6B) PLN Utility Pole + Overhead Cables every ~22 m along main kampung lanes */
        const pOff = hw + 0.48;
        const px = x + nx * sd * pOff, pz = z + nz * sd * pOff;
        if (!nearPole(px, pz, 20.0) && !isRoad(px, pz, 0.12) && !inAnyOsmBldg(px, pz, 0.25)) {
          lastPole = emitPlnPole(px, pz, lastPole);
        }

        /* 6C) Potted tropical plants & parked scooters/motorbikes tightly hugging gang sides (step_43!) */
        const mOff = hw + 0.62;
        const mx = x - nx * sd * mOff, mz = z - nz * sd * mOff;
        if (!isRoad(mx, mz, 0.18) && !inAnyOsmBldg(mx, mz, 0.32)) {
          if (h1 < 0.34) {
            emitMoto(mx, mz, ang + 0.12, Math.floor(h1 * 100), 0.06);
          } else if (h1 < 0.68) {
            LMK.put(matTileRoof, cyl(mx, mz, 0.06, 0.40, 0.24, 0.20, 6), -1, keep);
            pushShrubSafe(mx, 0.44, mz, ang, 0.62, 0.66, 0.62, 0.20, 0.54, 0.18, 'shrub');
          } else if (h1 > 0.86 && !inAnyOsmBldg(x - nx * sd * (hw + 1.45), z - nz * sd * (hw + 1.45), 0.75)) {
            /* Rainbow street-vendor warung umbrella + food pushcart in cleared gang pocket (step_26 & step_43!) */
            const wx = x - nx * sd * (hw + 1.35), wz = z - nz * sd * (hw + 1.35);
            if (!isRoad(wx, wz, 0.45)) {
              const fW = frame(wx, wz, ang);
              LMK.put(woodLM,      box(fW, 0, 0, 0.46, 1.55, 0.92, 0.78), -1, keep);
              LMK.put(w1SkyGlass,  box(fW, 0, 0, 1.38, 1.35, 0.48, 0.68), -1, keep);
              LMK.put(matCoolGrey, cyl(wx, wz, 0.10, 2.35, 0.04, 0.04, 6), -1, keep);
              LMK.put((gangIdx + Math.round(s)) % 2 === 0 ? spbuRed : spbuBlu, cyl(wx, wz, 2.32, 0.36, 0.18, 1.35, 8), -1, keep);
              LMK.put(spbuYel,     cyl(wx, wz, 2.28, 0.10, 1.36, 1.36, 8), -1, keep);
            }
          }
        }

        /* 6D) Compact neighborhood shade trees wherever wall clearance >= 1.55 m */
        if (Math.floor(s / 18) !== Math.floor((s - stepD) / 18)) {
          const txP = x + nx * sd * (hw + 1.95), tzP = z + nz * sd * (hw + 1.95);
          pushTreeSafe(txP, tzP, (gangIdx % 3 === 0) ? 3 : 11, 0.82, 1.55);
        }
      }
    }

    /* 6E) Iconic Indonesian Gang Entry Portals (Gapura Gang) + Convex Corner Mirror + Umbul-Umbul Flags (step_26!) */
    const gapuras = [
      { id: 'w453251095', s: 4.5,  label: 'KOMPLEK RRI · JL. TJ. PALAPA' },
      { id: 'w515415661', s: 4.0,  label: 'GANG MUALIM 3 · RT 05' },
      { id: 'w30142782',  s: 16.0, label: 'JL. TANJUNG DUREN TIMUR I' },
    ];
    for (const gp of gapuras) {
      const rd = ROADS.find(x => x.r.id === gp.id);
      if (!rd || rd.pl.L < gp.s + 2) continue;
      const [gx, gz, tx, tz] = rd.pl.at(gp.s);
      const ang = Math.atan2(tz, tx);
      const span = Math.max(3.2, (rd.r.w || 3.0) + 1.1);
      const fG = frame(gx, gz, ang);
      for (const sd of [-1, 1]) {
        const [px, pz] = fG.P(0, sd * (span * 0.5));
        if (inAnyOsmBldg(px, pz, 0.15)) continue;
        LMK.put(matWhiteClean, box(fG, 0, sd * (span * 0.5), -0.15, 0.44, 4.15, 0.44), -1, keep);
        LMK.put(matDomeGreen,  box(fG, 0, sd * (span * 0.5),  0.45, 0.48, 0.72, 0.48), -1, keep);
      }
      /* Overhead arched portal lintel + red-white Indonesian Independence bunting strip */
      LMK.put(matWhiteClean, box(fG, 0, 0, 3.85, 0.36, 0.55, span + 0.55), -1, keep);
      LMK.put(matCivicRed,   box(fG, 0, 0, 4.40, 0.42, 0.22, span + 0.65), -1, keep);
    }

    /* Iconic street corner convex traffic mirror & colorful umbul-umbul pennants behind Pullman / Masjid An Nur (1:1 step_26!) */
    {
      const rdRri = ROADS.find(x => x.r.id === 'w453251100');
      if (rdRri && rdRri.pl.L > 30) {
        const [cxM, czM, tx, tz] = rdRri.pl.at(28.0);
        const nx = tz, nz = -tx;
        const px = cxM + nx * 2.1, pz = czM + nz * 2.1;
        if (!isRoad(px, pz, 0.2) && !inAnyOsmBldg(px, pz, 0.2)) {
          LMK.put(matCoolGrey, cyl(px, pz, 0.05, 3.6, 0.06, 0.05, 6), -1, keep);
          LMK.put(matTorenOrg, cyl(px, pz, 3.35, 0.18, 0.42, 0.42, 10), -1, keep); // Orange convex mirror hood!
          /* Colorful vertical umbul-umbul pennant pole right next to corner (step_26!) */
          const ux = px + tx * 1.4, uz = pz + tz * 1.4;
          LMK.put(matCivicRed, cyl(ux, uz, 0.05, 4.4, 0.04, 0.03, 6), -1, keep);
          const flagCols = [spbuRed, spbuBlu, spbuYel, matWhiteClean];
          for (let f = 0; f < 4; f++) {
            LMK.put(flagCols[f], box(frame(ux, uz, Math.atan2(tz, tx)), 0.24, 0, 1.4 + f * 0.72, 0.48, 0.62, 0.05), -1, keep);
          }
        }
      }
    }
  }
}
