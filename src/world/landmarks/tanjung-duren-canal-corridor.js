import * as THREE from 'three';
import { createGroundGrammar } from './ground-grammar.js';
import { getRoadCorridorIntel } from '../road-corridor-intel.js';
import { buildArticulatedFacadeBays } from './tectonic-grammar.js';
import { computeWallAlignedOBB } from '../arch/tectonic-kernel.js';

/**
 * Koridor Kali Grogol (Central Park 2 / Neo Soho -> BPK PENABUR / Tol Dalam Kota),
 * Jl. Tanjung Duren Raya, Pemadam Kebakaran Jakarta Barat, Yayasan BPK PENABUR / UKRIDA
 * (termasuk lintasan atletik lari merah & lapangan sepak bola), Kantor Lurah Tanjung Duren Utara,
 * serta Frontage Utara/Barat Mediterania Garden Residences 1 & Hotel Bulevar.
 *
 * Seluruh posisi, lebar jalan, jembatan, dinding kanal, pagar, bangunan tepi kanal, dan
 * perkerasan diverifikasi terhadap OSM (`public/data/jakpus.json.gz`), Google Maps Street View
 * Mar/Apr/Okt 2025, dan Google Maps Satellite 2026 dengan aturan:
 *   - 0.00 m overlap badan jalan & perairan terbuka (`roadIntel` + `ctx.isInOpenWater`)
 *   - 0 shader `patch()` key baru (memakai ulang `archSolidPBR` & material bersama)
 *   - 100% deterministik (nol `Math.random()`)
 */
export function initTanjungDurenCanalCorridor(ctx, helpers = {}) {
  const { frame, hollowParapet, safeInset } = ctx.LK;
  const {
    LMK, REC, addDet, archSolidPBR, box, cyl, edges, ext, lbGlow,
    matAndesite, matCoolGrey, matDarkCharc, matLeafD, matLeafL, matTerra,
    matWhiteClean, mkGlowSignMat, pts2, scene, spbuBlu, spbuRed, spbuYel,
    w1Bronze, w1SkyGlass, woodLM,
  } = ctx;

  const gg = createGroundGrammar(ctx);
  const roadIntel = getRoadCorridorIntel(ctx);
  const keep = { keepMacro: true };
  const isWater = (x, z, pad = 0.5) => !!(ctx.isInOpenWater && ctx.isInOpenWater(x, z, pad));
  const isRoad = (x, z, pad = 0.45) => !!(roadIntel && roadIntel.isOnGroundCarriageway(x, z, pad));

  ctx.CUSTOM_STERILE_RECTS = ctx.CUSTOM_STERILE_RECTS || [];
  ctx.CUSTOM_NO_TREE_RECTS = ctx.CUSTOM_NO_TREE_RECTS || [];
  ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
  window.__EXTRA_SHRUBS = window.__EXTRA_SHRUBS || [];

  /* Register sterile rectangles so random street-furniture clutter never drops into
     curated civic forecourts, athletic running track, Damkar staging apron, or Mediterania parking */
  ctx.CUSTOM_STERILE_RECTS.push(
    [-4448, -4248, -1220, -1034], // Jl. Tanjung Duren Raya, Damkar, BPK PENABUR track, Kantor Lurah, Mediterania N/W
    [-4248, -4182, -1224, -1126], // Blue Box #3 west canal bank utility/pump strip
  );
  /* Prevent wild Stage-0/Stage-1 trees from growing on athletic running track, Damkar concrete apron,
     Mediterania East paved parking lot, and Box #3 bank utility roofs */
  ctx.CUSTOM_NO_TREE_RECTS.push(
    [-4334, -4284, -1160, -1106], // BPK PENABUR red-clay athletic running track & soccer field
    [-4422, -4366, -1122, -1103], // Damkar concrete drill & fire-truck staging apron
    [-4322, -4250, -1086, -1044], // Mediterania East surface parking lot & entry plaza
    [-4446, -4398, -1084, -1056], // Hotel Bulevar / West Mediterania entry parking apron
    [-4248, -4194, -1202, -1134], // Blue Box #3 west bank canal utility/pump houses
  );

  /* Shared regional materials (ZERO new patch() shader keys -> archSolidPBR reuses shared PBR key!) */
  const matClayTrack = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xa84b3c, roughness: 0.84, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3,
  }), 'tdClayTrk', { scale: 0.42, wetK: 0.25 });
  const matZossRed = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xa63c32, roughness: 0.76, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8,
  }), 'tdZossRed', { scale: 0.30, wetK: 0.22 });
  const matRoadMark = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xf4f5f0, roughness: 0.58, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10,
  }), 'tdMarkWht', { scale: 0.24, wetK: 0.14 });
  const matTactileYel = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xdca822, roughness: 0.70, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
  }), 'tdTactYel', { scale: 0.30, wetK: 0.18 });
  const matCanalWall = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x626059, roughness: 0.90, metalness: 0.02,
  }), 'tdCanWall', { scale: 0.50, wetK: 0.35 });
  const matCanalCap = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x7c7970, roughness: 0.82, metalness: 0.02,
  }), 'tdCanCap', { scale: 0.40, wetK: 0.28 });
  const matVineGreen = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x2f5f28, roughness: 0.84, metalness: 0.01,
  }), 'tdVineGrn', { scale: 0.45, wetK: 0.25 });
  const matDamkarBlue = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x1a4b8c, roughness: 0.48, metalness: 0.14,
  }), 'tdDamBlu', { scale: 0.34, wetK: 0.20 });
  const matDamkarRed = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xc22723, roughness: 0.34, metalness: 0.22,
  }), 'tdDamRed', { scale: 0.28, wetK: 0.16 });
  const matNetGreen = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x224a32, roughness: 0.62, metalness: 0.30,
  }), 'tdNetGrn', { scale: 0.35, wetK: 0.18 });
  const matPlanterGrn = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x3f6b3a, roughness: 0.78, metalness: 0.02,
  }), 'tdPltGrn', { scale: 0.38, wetK: 0.22 });
  const matCreamBld = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xe4dccb, roughness: 0.64, metalness: 0.04,
  }), 'tdCreamB', { scale: 0.36, wetK: 0.18 });
  const matPaleGreyBld = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xc5c9ce, roughness: 0.62, metalness: 0.06,
  }), 'tdGreyB', { scale: 0.36, wetK: 0.18 });
  const matGateStucco = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x67655e, roughness: 0.78, metalness: 0.03,
  }), 'tdGateSt', { scale: 0.38, wetK: 0.22 });
  const matTileRoof = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xa64a33, roughness: 0.68, metalness: 0.04,
  }), 'tdTileRf', { scale: 0.34, wetK: 0.26 });
  const matPitchTurf = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x3a7a34, roughness: 0.88, metalness: 0.01, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5,
  }), 'tdPitchG', { scale: 0.55, wetK: 0.22 });
  const matAsphLot = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x3b3e42, roughness: 0.82, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2,
  }), 'tdAsphLt', { scale: 0.44, wetK: 0.30 });
  const matConcApron = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0x9b9890, roughness: 0.82, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2,
  }), 'tdConcAp', { scale: 0.40, wetK: 0.26 });
  const matHazardYel = archSolidPBR(new THREE.MeshStandardMaterial({
    color: 0xe6b622, roughness: 0.55, metalness: 0.06,
  }), 'tdHazYel', { scale: 0.28, wetK: 0.18 });

  const pushTreeSafe = (x, z, sp, sc = 0.94, rPad = 0.95) => {
    if (isWater(x, z, 1.2) || isRoad(x, z, 0.95)) return;
    ctx.state.EXTRA_TREES.push([x, z, sp, sc, rPad, 2, 0.08]);
  };
  const pushShrubSafe = (x, y, z, yaw, sx, sy, sz, r, g, b, arch = 'shrub') => {
    if (isWater(x, z, 0.45) || isRoad(x, z, 0.30)) return;
    window.__EXTRA_SHRUBS.push([x, y, z, yaw, sx, sy, sz, r, g, b, arch]);
  };

  /* Helper: Closed 4-sided pitched hip roof with fascia skirt & watertight soffit (100% outward-verified normals!) */
  const mkHipRoof = (cx, cz, ang, len, wid, yEave, rise) => {
    const f = frame(cx, cz, ang);
    const swap = wid > len;
    const L = swap ? wid : len, W = swap ? len : wid;
    const hl = L * 0.5, hw = W * 0.5;
    const ridgeH = Math.max(0.25, hl - hw * 0.82);
    const fasciaH = Math.min(0.26, Math.max(0.16, rise * 0.09));
    const ySof = yEave - fasciaH;
    const pt = (a, b, y) => {
      const [px, pz] = swap ? f.P(b, a) : f.P(a, b);
      return [px, y, pz];
    };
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
    /* 4 pitched hip faces */
    quad(b0, b1, r1, r0);
    quad(b2, b3, r0, r1);
    tri(b1, b2, r1);
    tri(b3, b0, r0);
    /* 4 vertical fascia eaves closing the rim down to soffit */
    const midY = (yEave + ySof) * 0.5;
    quad(s0, s1, b1, b0, midY);
    quad(s1, s2, b2, b1, midY);
    quad(s2, s3, b3, b2, midY);
    quad(s3, s0, b0, b3, midY);
    /* Closed soffit underside (downward normal -Y) */
    const sAx = s1[0] - s0[0], sAz = s1[2] - s0[2], sBx = s2[0] - s0[0], sBz = s2[2] - s0[2];
    if (sAz * sBx - sAx * sBz < 0) pos.push(...s0, ...s1, ...s2, ...s0, ...s2, ...s3);
    else pos.push(...s0, ...s3, ...s2, ...s0, ...s2, ...s1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  };

  /* Helper: Detailed parked Red Damkar Fire Truck (cab, windshield, strobe lightbar, roll-up pump bays, roof ladder) */
  const emitFireTruck = (cx, cz, ang, y0 = 0.08) => {
    const f = frame(cx, cz, ang);
    /* Chassis & wheels */
    LMK.put(matDarkCharc, box(f, 0, 0, y0 + 0.16, 7.2, 0.42, 2.25), -1, keep);
    for (const du of [-2.3, 1.9]) {
      for (const dv of [-1.05, 1.05]) {
        LMK.put(matDarkCharc, box(f, du, dv, y0 + 0.02, 0.92, 0.84, 0.28), -1, keep);
      }
    }
    /* Cab (front +U) & Equipment Body (-U) */
    LMK.put(matDamkarRed, box(f, 2.25, 0, y0 + 0.56, 2.55, 2.05, 2.32), -1, keep);
    LMK.put(matWhiteClean, box(f, 2.25, 0, y0 + 1.15, 2.60, 0.24, 2.36), -1, keep);
    LMK.put(w1SkyGlass,   box(f, 3.48, 0, y0 + 1.52, 0.14, 0.88, 2.05), -1, keep);
    LMK.put(matDamkarRed, box(f, -1.25, 0, y0 + 0.58, 4.35, 2.18, 2.36), -1, keep);
    /* Aluminum roller-shutter pump bays on both sides */
    LMK.put(matCoolGrey,  box(f, -1.25, -1.18, y0 + 0.78, 3.60, 1.48, 0.10), -1, keep);
    LMK.put(matCoolGrey,  box(f, -1.25,  1.18, y0 + 0.78, 3.60, 1.48, 0.10), -1, keep);
    /* White reflective trim + chrome roof ladder + red/blue emergency lightbar */
    LMK.put(matWhiteClean, box(f, -1.25, 0, y0 + 2.35, 4.40, 0.22, 2.38), -1, keep);
    LMK.put(matCoolGrey,   box(f, -0.75, 0, y0 + 2.78, 4.80, 0.18, 0.78), -1, keep);
    LMK.put(spbuRed,       box(f,  2.85, -0.45, y0 + 2.62, 0.28, 0.22, 0.65), -1, keep);
    LMK.put(spbuBlu,       box(f,  2.85,  0.45, y0 + 2.62, 0.28, 0.22, 0.65), -1, keep);
  };

  /* Helper: Simple parked car/moto fallback if helper wasn't passed */
  const carColors = [matWhiteClean, matDarkCharc, matCoolGrey, matDamkarBlue, matTileRoof, matCreamBld];
  const emitCar = (cx, cz, ang, ci = 0, y0 = 0.06) => {
    if (helpers.addParkedCar) { helpers.addParkedCar(cx, cz, ang, ci, y0); return; }
    const f = frame(cx, cz, ang);
    LMK.put(carColors[ci % carColors.length], box(f, 0, 0, y0 + 0.24, 4.2, 0.72, 1.75), -1, keep);
    LMK.put(w1SkyGlass, box(f, -0.15, 0, y0 + 0.94, 2.2, 0.56, 1.54), -1, keep);
  };
  const emitMoto = (cx, cz, ang, ci = 0, y0 = 0.06) => {
    if (helpers.addParkedMoto) { helpers.addParkedMoto(cx, cz, ang, ci, y0); return; }
    const f = frame(cx, cz, ang);
    LMK.put(ci % 2 === 0 ? matDarkCharc : matDamkarRed, box(f, 0, 0, y0 + 0.24, 1.75, 0.78, 0.56), -1, keep);
  };

  /* Helper: Grounded world sign plate (FrontSide) */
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

  /* ========================================================================
     1) BLUE BOX #1 — CENTRAL PARK 2 (NEO SOHO) & SOHO CAPITAL CANAL ARCHITECTURE
        (VERIFIED: Apr 2025 Street View step_10, step_20, step_24, step_28 + Sat step_67)
     ======================================================================== */
  {
    const kgRec = (REC.w || []).find(w => w.id === 'w28931504');
    const kgPts = kgRec ? pts2(kgRec.p) : [];

    /* 1A) Podomoro Avenue / Neo Soho Canal Bridges (w556927975 & w515415620)
           Solid structural deck aprons, -1.65 m bank abutments, dark black-granite bridge parapets + silver tubular handrails,
           black potted oleander/bougainvillea, & southern bridge green-tinted glass screen + concrete monolith (VERIFIED Okt 2025 step_165 & final_step_169!) */
    const canalBridges = [
      { a: [-3993.0, -942.0], b: [-4014.0, -922.5], wid: 6.4, southEntry: true },  // w556927975 CP1/Neo Soho entry bridge
      { a: [-4034.0, -941.0], b: [-4019.0, -967.5], wid: 6.2, southEntry: false }, // w515415620 Neo Soho exit bridge
    ];
    for (const br of canalBridges) {
      const dx = br.b[0] - br.a[0], dz = br.b[1] - br.a[1], L = Math.hypot(dx, dz);
      const ang = Math.atan2(dz, dx);
      const fBr = frame((br.a[0] + br.b[0]) * 0.5, (br.a[1] + br.b[1]) * 0.5, ang);
      /* Solid structural bridge deck under asphalt + deep wing abutments grounded to canal bed (-1.65 m) */
      LMK.put(matCanalCap,  box(fBr, 0, 0, -0.24, L + 2.0, 0.52, br.wid), -1, keep);
      LMK.put(matCanalWall, box(fBr, -L * 0.5 - 0.7, 0, -1.65, 2.0, 2.02, br.wid + 1.0), -1, keep);
      LMK.put(matCanalWall, box(fBr,  L * 0.5 + 0.7, 0, -1.65, 2.0, 2.02, br.wid + 1.0), -1, keep);
      for (const sd of [-1, 1]) {
        const edgeV = sd * (br.wid * 0.5 + 0.28);
        /* Dark black-granite parapet wall + top silver tubular handrail (1:1 final_step_169!) */
        LMK.put(matDarkCharc, box(fBr, 0, edgeV, 0.28, L - 0.6, 0.78, 0.30), -1, keep);
        LMK.put(matAndesite,  box(fBr, 0, edgeV, 1.06, L - 0.5, 0.08, 0.36), -1, keep);
        LMK.put(matCoolGrey,  box(fBr, 0, edgeV, 1.38, L - 0.8, 0.06, 0.06), -1, keep);
        for (let u = -L * 0.44; u <= L * 0.44; u += 3.2) {
          LMK.put(matCoolGrey, cyl(...fBr.P(u, edgeV), 1.12, 0.28, 0.035, 0.035, 6), -1, keep);
          const [px, pz] = fBr.P(u, edgeV + sd * 0.42);
          if (isWater(px, pz, 0.25) || isRoad(px, pz, 0.35)) continue;
          LMK.put(matDarkCharc, cyl(px, pz, 0.30, 0.42, 0.24, 0.19, 8), -1, keep);
          pushShrubSafe(px, 0.70, pz, ang, 0.82, 0.60, 0.82, 0.76, 0.22, 0.34, 'shrubBloom');
        }
      }
      /* South entry bridge architectural concrete monolith + green-tinted glass screen panel (VERIFIED Okt 2025 step_165!) */
      if (br.southEntry) {
        const [mx, mz] = fBr.P(-L * 0.36, br.wid * 0.5 + 0.95);
        if (!isWater(mx, mz, 0.3) && !isRoad(mx, mz, 0.35)) {
          const fMon = frame(mx, mz, ang);
          LMK.put(matCanalCap,  box(fMon, 0, 0, 0.22, 1.45, 2.35, 0.48), -1, keep);
          LMK.put(w1SkyGlass,   box(fMon, 2.35, 0, 0.38, 3.15, 1.85, 0.10), -1, keep);
          LMK.put(matDarkCharc, box(fMon, 2.35, 0, 2.22, 3.25, 0.10, 0.16), -1, keep);
        }
      }
    }

    /* 1B) S. Parman & Busway Box-Culvert Bridge Crossing over Kali Grogol (w413471400 & w514166621, step_28!) */
    {
      const fCulv = frame(-4121.0, -1061.5, Math.atan2(-1096.5 - (-1018.0), -4174.5 - (-4069.5)));
      /* Solid structural culvert bridge deck supporting S. Parman + Busway over canal (y=-0.12..0.46 m) */
      LMK.put(matCanalCap, box(fCulv, 0, 0, -0.12, 46.0, 0.56, 26.0), -1, keep);
      /* Stone-clad culvert portal headwalls at SE (Neo Soho) & NW (Box #3) canal mouths, grounded to -1.65 m! */
      for (const dv of [-12.8, 12.8]) {
        LMK.put(matCanalWall, box(fCulv, 0, dv, -1.65, 22.0, 2.55, 0.72), -1, keep);
        LMK.put(matCanalCap,  box(fCulv, 0, dv,  0.88, 22.4, 0.14, 0.86), -1, keep);
        LMK.put(matDarkCharc, box(fCulv, 0, dv,  1.45, 22.0, 0.08, 0.08), -1, keep);
        LMK.put(matDarkCharc, box(fCulv, 0, dv,  1.82, 22.0, 0.08, 0.08), -1, keep);
        for (let u = -10.5; u <= 10.5; u += 2.6) {
          LMK.put(matDarkCharc, box(fCulv, u, dv, 1.00, 0.10, 0.86, 0.10), -1, keep);
        }
      }
    }

    /* 1C) Cascading Lee Kwan Yew Vine Curtains + Rhythmic Neo Soho Embankment Palms & Trimmed Hedge (step_20, step_24, step_28!) */
    if (kgPts.length > 283) {
      for (let i = 280; i <= 282; i++) {
        const a = kgPts[i], b = kgPts[i + 1];
        const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
        if (L < 4) continue;
        const tx = dx / L, tz = dz / L, ang = Math.atan2(dz, dx);
        const nx = tz, nz = -tx;
        const nSub = Math.max(4, Math.floor(L / 4.2));
        for (let k = 0; k < nSub; k++) {
          const frac = (k + 0.5) / nSub;
          const cx = a[0] + dx * frac, cz = a[1] + dz * frac;
          if (cz < -1042 || cz > -936) continue;
          /* Skip bridge crossing decks */
          if (Math.hypot(cx - (-4003), cz - (-932)) < 9.5 || Math.hypot(cx - (-4026), cz - (-954)) < 9.5) continue;
          const hw = (ctx.kaliGrogolWidthAtZ ? ctx.kaliGrogolWidthAtZ(cz) : 12.4) * 0.5;
          for (const sd of [-1, 1]) {
            const wx = cx + nx * sd * (hw + 0.12), wz = cz + nz * sd * (hw + 0.12);
            if (isRoad(wx, wz, 0.55)) continue;
            const fV = frame(wx, wz, ang);
            /* Dark black-granite canal parapet + silver tubular railing along canal edge (1:1 Okt 2025 final_step_169!) */
            LMK.put(matDarkCharc, box(fV, 0,  sd * 0.10, 0.36, 4.15, 0.66, 0.30), -1, keep);
            LMK.put(matCoolGrey,  box(fV, 0,  sd * 0.10, 1.24, 4.15, 0.055, 0.055), -1, keep);
            LMK.put(matCoolGrey,  cyl(...fV.P(0, sd * 0.10), 1.00, 0.26, 0.032, 0.032, 6), -1, keep);
            /* Cascading Lee Kwan Yew foliage curtain draping down inner canal wall (step_20 & step_24!) */
            const vineDrop = 0.78 + ((k * 37 + (sd > 0 ? 11 : 3)) % 5) * 0.11;
            LMK.put(matVineGreen, box(fV, 0, -sd * 0.22, 0.46 - vineDrop, 3.85, vineDrop, 0.26), -1, keep);
            LMK.put(matLeafL,     box(fV, 0,  sd * 0.14, 0.44, 3.85, 0.26, 0.48), -1, keep);
            /* On Neo Soho west embankment (sd < 0), add neat trimmed flowering hedge, vertical Podomoro banners, & rhythmic palms */
            if (sd < 0) {
              const bx = cx + nx * sd * (hw + 1.45), bz = cz + nz * sd * (hw + 1.45);
              if (!isRoad(bx, bz, 0.65) && !isWater(bx, bz, 0.45)) {
                pushShrubSafe(bx, 0.42, bz, ang, 1.35, 0.76, 0.92,
                  k % 2 === 0 ? 0.68 : 0.22, k % 2 === 0 ? 0.20 : 0.52, k % 2 === 0 ? 0.26 : 0.22,
                  k % 2 === 0 ? 'shrubBloom' : 'shrub');
                if (k % 3 === 1) pushTreeSafe(bx, bz, 3, 0.90, 0.75);
                if (k % 5 === 2) {
                  /* Tall vertical Podomoro streetlamp + dual banner flags along canal promenade (1:1 final_step_169!) */
                  const fBn = frame(bx, bz, ang);
                  LMK.put(matDarkCharc,  cyl(bx, bz, 0.35, 6.4, 0.07, 0.05, 6), -1, keep);
                  LMK.put(matWhiteClean, box(fBn, 0,  0.44, 3.4, 0.06, 1.95, 0.72), -1, keep);
                  LMK.put(matWhiteClean, box(fBn, 0, -0.44, 3.4, 0.06, 1.95, 0.72), -1, keep);
                }
              }
            }
          }
        }
      }
    }

    /* 1D) Legacy orphan Neo Soho west lawn trees removed -> unified inside central-park.js Section 7K contoured northHeroParkPoly! */
  }

  /* ========================================================================
     2) BLUE BOX #3 — OPEN CANAL BASIN (BPK PENABUR / S. PARMAN <-> TOL DALAM KOTA)
        (VERIFIED: Okt 2025 Street View step_30/34, Mar 2025 step_45 + Satellite step_67)
     ======================================================================== */
  {
    /* 2A) West Bank Canal-Side Utility / Pump House & Kiosk Strip between Busway (w334448293) and Kali Grogol (w28931504)
           Exact dry strip verified via Node OSM audit: gapBusToKg = 21..33 m! */
    const canalAngle = Math.atan2(-1230.5 - (-1124.5), -4254.0 - (-4166.5));
    const bankStructures = [
      { cx: -4204.0, cz: -1146.0, len: 15.5, wid: 5.8, h: 3.4, roof: matTileRoof, wall: matCreamBld },
      { cx: -4221.0, cz: -1167.5, len: 17.0, wid: 6.0, h: 3.8, roof: matTileRoof, wall: matPaleGreyBld },
      { cx: -4237.5, cz: -1189.5, len: 14.5, wid: 5.4, h: 3.2, roof: matTerra,    wall: matCreamBld },
    ];
    /* Continuous concrete embankment terrace deck under the 3 canal-side utility buildings */
    {
      const fDeck = frame(-4221.0, -1167.5, canalAngle);
      LMK.put(matCanalWall, box(fDeck, 0, 0, -1.25, 62.0, 1.72, 9.2), -1, keep);
      LMK.put(matConcApron, box(fDeck, 0, 0,  0.46, 62.2, 0.08, 9.4), -1, keep);
      /* White concrete boundary curb & dark 2-rail safety railing facing canal drop (-V side) */
      LMK.put(matWhiteClean, box(fDeck, 0, -4.45, 0.50, 62.0, 0.34, 0.28), -1, keep);
      LMK.put(matDarkCharc,  box(fDeck, 0, -4.45, 1.15, 62.0, 0.06, 0.06), -1, keep);
      LMK.put(matDarkCharc,  box(fDeck, 0, -4.45, 1.48, 62.0, 0.06, 0.06), -1, keep);
      for (let u = -29; u <= 29; u += 4.5) {
        LMK.put(matDarkCharc, box(fDeck, u, -4.45, 0.82, 0.08, 0.72, 0.08), -1, keep);
      }
      /* Concrete inspection steps descending toward canal water apron */
      for (let s = 0; s < 4; s++) {
        LMK.put(matCanalCap, box(fDeck, -25.0, -5.0 - s * 0.42, 0.35 - s * 0.30, 3.2, 0.28, 0.44), -1, keep);
      }
    }
    for (let i = 0; i < bankStructures.length; i++) {
      const st = bankStructures[i];
      if (isRoad(st.cx, st.cz, 0.6) || isWater(st.cx, st.cz, 0.4)) continue;
      const fB = frame(st.cx, st.cz, canalAngle);
      LMK.put(matAndesite, box(fB, 0, 0, 0.40, st.len + 0.5, 0.32, st.wid + 0.5), -1, keep);
      LMK.put(st.wall,     box(fB, 0, 0, 0.72, st.len, st.h, st.wid), -1, keep);
      /* Dark recessed louver vents & service doors facing S. Parman (+V) & canal (-V) */
      for (let u = -st.len * 0.34; u <= st.len * 0.34; u += 3.6) {
        LMK.put(matDarkCharc, box(fB, u,  st.wid * 0.5 + 0.03, 1.15, 1.65, 1.85, 0.10), -1, keep);
        LMK.put(matCoolGrey,  box(fB, u, -st.wid * 0.5 - 0.03, 1.85, 1.45, 1.10, 0.10), -1, keep);
      }
      /* Cantilevered metal awning facing S. Parman */
      LMK.put(matDarkCharc, box(fB, 0, st.wid * 0.5 + 0.72, 3.05, st.len + 0.4, 0.14, 1.55), -1, keep);
      /* Closed 4-sided pitched hip roof */
      LMK.put(st.roof, mkHipRoof(st.cx, st.cz, canalAngle, st.len + 1.2, st.wid + 1.2, 0.72 + st.h, 1.65), -1, keep);
    }

    /* Landscaped shrubs & slender trees framing the south/north ends of the Box #3 west bank terrace */
    for (const [bx, bz, sp] of [[-4194, -1131, 3], [-4247, -1203, 11], [-4254, -1214, 3]]) {
      pushTreeSafe(bx, bz, sp, 0.88, 0.85);
      pushShrubSafe(bx, 0.14, bz, canalAngle, 1.5, 0.80, 1.2, 0.22, 0.52, 0.20, 'shrub');
    }
    const tolRec = (REC.r || []).find(r => r.id === 'w320149213');
    const tolPts = tolRec ? pts2(tolRec.p) : [];
    for (let i = 0; i < tolPts.length - 1; i++) {
      const a = tolPts[i], b = tolPts[i + 1];
      const mz = (a[1] + b[1]) * 0.5;
      if (mz > -1108 || mz < -1350) continue;
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 2) continue;
      const tx = dx / L, tz = dz / L, ang = Math.atan2(dz, dx);
      /* Direction pointing WEST toward Kali Grogol (-X) */
      let nx = tz, nz = -tx;
      if (nx > 0) { nx = -nx; nz = -nz; }
      const nSub = Math.max(2, Math.ceil(L / 8.0));
      for (let k = 0; k < nSub; k++) {
        const frac = (k + 0.5) / nSub;
        const bx = a[0] + dx * frac + nx * 7.15, bz = a[1] + dz * frac + nz * 7.15;
        if (isRoad(bx, bz, 0.35) || isWater(bx, bz, 0.75)) continue;
        const segL = L / nSub;
        const fJ = frame(bx, bz, ang);
        /* White/grey concrete Jersey barrier + black wire-mesh security fence on top (step_45!) */
        LMK.put(matWhiteClean, box(fJ, 0, 0, 0.35, segL + 0.15, 0.92, 0.56), -1, keep);
        LMK.put(matDarkCharc,  box(fJ, 0, 0, 1.25, segL + 0.10, 0.08, 0.08), -1, keep);
        LMK.put(matDarkCharc,  box(fJ, 0, 0, 2.05, segL + 0.10, 0.08, 0.08), -1, keep);
        LMK.put(matDarkCharc,  box(fJ, -segL * 0.45, 0, 1.25, 0.08, 0.85, 0.08), -1, keep);
        /* Layered tropical bank canopy strictly on dry embankment between Tol barrier and canal turap wall! */
        const txP = bx + nx * 3.8, tzP = bz + nz * 3.8;
        if (!isWater(txP, tzP, 1.4) && !isRoad(txP, tzP, 0.9)) {
          if (k % 2 === 0) pushTreeSafe(txP, tzP, (i + k) % 3 === 0 ? 11 : (i + k) % 3 === 1 ? 1 : 3, 0.96, 0.85);
          pushShrubSafe(txP + nx * 0.9, 0.22, tzP + nz * 0.9, ang, 1.8, 1.15, 1.4, 0.20, 0.48, 0.18, 'shrub');
        }
      }
    }
  }

  /* ========================================================================
     3) BLUE BOX #2 — JL. TANJUNG DUREN RAYA DIVIDED BOULEVARD STREETSCAPE
        (VERIFIED: Apr 2025 Street View step_47, step_49, step_53, step_61, step_63)
     ======================================================================== */
  {
    /* 3A) Raised Black-Yellow Curbed Center Median (x = -4446..-4266, z = -1094.2)
           Break cleanly at ZOSS crosswalk (-4344..-4336) and west intersection cut (-4401..-4394)! */
    const medianRuns = [
      { x0: -4335.0, x1: -4268.0, z: -1095.2, style: 'guardrail' }, // East section (step_49: W-beam + grass + orange canna + shade trees)
      { x0: -4393.0, x1: -4345.0, z: -1094.4, style: 'planter' },   // Mid section in front of Damkar & Ruko TDS (step_61: green concrete planters!)
      { x0: -4446.0, x1: -4402.0, z: -1092.4, style: 'planter' },   // West section beside Hotel Bulevar & West Damkar
    ];
    for (const mr of medianRuns) {
      const len = mr.x1 - mr.x0;
      const cx = (mr.x0 + mr.x1) * 0.5;
      const fM = frame(cx, mr.z, 0);
      /* Solid raised median concrete base + soil strip */
      LMK.put(matAndesite, box(fM, 0, 0, 0.25, len, 0.34, 1.85), -1, keep);
      LMK.put(gg.mats.matLawnTurf, box(fM, 0, 0, 0.58, len - 0.6, 0.06, 1.32), -1, keep);
      /* Alternating Black-and-Yellow Kanstin Curbs along BOTH sides (step_49, step_61!) */
      const nBlk = Math.max(4, Math.floor(len / 1.4));
      const bw = len / nBlk;
      for (let k = 0; k < nBlk; k++) {
        const u = -len * 0.5 + (k + 0.5) * bw;
        const cMat = k % 2 === 0 ? matDarkCharc : matHazardYel;
        LMK.put(cMat, box(fM, u, -0.88, 0.42, bw - 0.04, 0.22, 0.20), -1, keep);
        LMK.put(cMat, box(fM, u,  0.88, 0.42, bw - 0.04, 0.22, 0.20), -1, keep);
      }
      if (mr.style === 'guardrail') {
        /* Galvanized W-beam guardrail along north edge of east median (step_49!) */
        LMK.put(matCoolGrey, box(fM, 0, -0.58, 0.96, len - 1.2, 0.26, 0.12), -1, keep);
        for (let u = -len * 0.46; u <= len * 0.46; u += 3.2) {
          LMK.put(matCoolGrey, box(fM, u, -0.58, 0.52, 0.12, 0.58, 0.12), -1, keep);
        }
      } else {
        /* Green-painted concrete planter boxes inside median in front of Damkar (step_61!) */
        for (let u = -len * 0.44; u <= len * 0.44; u += 5.2) {
          LMK.put(matPlanterGrn, box(fM, u, 0, 0.56, 4.1, 0.34, 1.15), -1, keep);
        }
      }
      /* Slender median trees, lush orange canna lilies / grasses, & double-arm streetlamps */
      for (let x = mr.x0 + 4.5; x <= mr.x1 - 4.5; x += 4.2) {
        const idx = Math.round(Math.abs(x));
        pushShrubSafe(x, 0.66, mr.z, 0, 1.15, 0.64, 0.85,
          idx % 3 === 0 ? 0.86 : 0.22, idx % 3 === 0 ? 0.42 : 0.56, idx % 3 === 0 ? 0.14 : 0.20,
          idx % 3 === 0 ? 'shrubBloom' : 'shrubGrass');
      }
      for (let x = mr.x0 + 8.0; x <= mr.x1 - 8.0; x += 13.5) {
        pushTreeSafe(x, mr.z, 11, 0.78, 0.55); // Compact Ketapang Kencana / shade street trees (step_61!)
      }
      for (let x = mr.x0 + 12.0; x <= mr.x1 - 10.0; x += 26.0) {
        const fL = frame(x, mr.z, 0);
        LMK.put(matAndesite,   cyl(x, mr.z, 0.52, 0.45, 0.20, 0.18, 8), -1, keep);
        LMK.put(matCoolGrey,   cyl(x, mr.z, 0.85, 7.2, 0.11, 0.08, 8), -1, keep);
        LMK.put(matCoolGrey,   box(fL, 0, 0, 7.95, 0.12, 0.12, 3.6), -1, keep);
        LMK.put(matWhiteClean, box(fL, 0, -1.75, 7.88, 0.36, 0.10, 0.72), -1, keep);
        LMK.put(matWhiteClean, box(fL, 0,  1.75, 7.88, 0.36, 0.10, 0.72), -1, keep);
      }
    }

    /* 3B) Terracotta-Red ZOSS (Zona Selamat Sekolah) Pavement Box + Crisp Zebra Crosswalk (step_49 & step_53!) */
    {
      const xZoss = -4340.2;
      for (const zLane of [-1099.5, -1089.5]) {
        const fZ = frame(xZoss, zLane, 0);
        /* Red ZOSS painted asphalt panel */
        LMK.put(matZossRed, box(fZ, 5.2, 0, 0.502, 7.4, 0.016, 5.6), -1, keep);
        /* Crisp white zebra crossing stripes */
        for (let dv = -2.35; dv <= 2.35; dv += 0.78) {
          LMK.put(matRoadMark, box(fZ, -0.2, dv, 0.506, 3.2, 0.014, 0.38), -1, keep);
        }
        /* White stop line */
        LMK.put(matRoadMark, box(fZ, 9.2, 0, 0.506, 0.32, 0.014, 5.4), -1, keep);
      }
      /* Painted "ZOSS" street decal (VERIFIED step_49 & step_53!) */
      const matZossTxt = mkGlowSignMat(256, 128, 'tdZossDecal', (c, w, h) => {
        c.fillStyle = '#a63c32'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#f6f7f2';
        c.font = '900 76px "Helvetica Neue", Arial, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('Z O S S', w * 0.5, h * 0.52);
      }, 0.05);
      matZossTxt.polygonOffset = true;
      matZossTxt.polygonOffsetFactor = -4;
      matZossTxt.polygonOffsetUnits = -12;
      for (const zLane of [-1099.5, -1089.5]) {
        const gZ = new THREE.PlaneGeometry(5.6, 2.2);
        gZ.rotateX(-Math.PI * 0.5);
        /* Read cleanly left-to-right across the lane (1:1 Apr 2025 Street View step_49 & step_53!) */
        if (zLane > -1094) gZ.rotateY(Math.PI);
        gZ.translate(xZoss + 5.2, 0.522, zLane);
        const mZ = new THREE.Mesh(gZ, matZossTxt);
        mZ.receiveShadow = true; mZ.renderOrder = 3; mZ.userData.staticFreeze = true;
        scene.add(mZ);
      }
    }

    /* 3C) North & South Sidewalks with Bright Yellow Tactile Guide Paving & Black-White Curbs (step_49, step_61, step_63!) */
    const sidewalks = [
      /* South sidewalk along Mediterania 1 / Ruko TDS / Hotel Bulevar (z ≈ -1084.2) */
      { x0: -4446, x1: -4428, z: -1083.8, side: -1 },
      { x0: -4416, x1: -4399, z: -1083.8, side: -1 },
      { x0: -4391, x1: -4334, z: -1084.8, side: -1 },
      { x0: -4322, x1: -4266, z: -1086.2, side: -1 },
      /* North sidewalk along Damkar / UKRIDA / BPK PENABUR / Kantor Lurah (z ≈ -1104.2) */
      { x0: -4446, x1: -4402, z: -1102.4, side: 1 },
      { x0: -4386, x1: -4346, z: -1104.2, side: 1 },
      { x0: -4334, x1: -4285, z: -1104.6, side: 1 },
    ];
    for (const sw of sidewalks) {
      const len = sw.x1 - sw.x0;
      const cx = (sw.x0 + sw.x1) * 0.5;
      const fSw = frame(cx, sw.z, 0);
      LMK.put(matConcApron, box(fSw, 0, 0, 0.14, len, 0.22, 2.55), -1, keep);
      /* Yellow tactile paving guide strip along center of sidewalk */
      LMK.put(matTactileYel, box(fSw, 0, 0, 0.365, len - 0.4, 0.018, 0.42), -1, keep);
      /* Black-and-white painted curb on carriageway edge */
      const nCurb = Math.max(3, Math.floor(len / 1.5));
      const cw = len / nCurb;
      for (let k = 0; k < nCurb; k++) {
        const u = -len * 0.5 + (k + 0.5) * cw;
        LMK.put(k % 2 === 0 ? matDarkCharc : matWhiteClean, box(fSw, u, sw.side * 1.24, 0.22, cw - 0.04, 0.20, 0.18), -1, keep);
      }
      /* Dark bollards with yellow reflective ring at sidewalk ends (driveway cuts, step_63!) */
      for (const endU of [-len * 0.5 + 0.45, len * 0.5 - 0.45]) {
        const [bx, bz] = fSw.P(endU, sw.side * 0.85);
        LMK.put(matDarkCharc, box(fSw, endU, sw.side * 0.85, 0.32, 0.18, 0.72, 0.18), -1, keep);
        LMK.put(matHazardYel, box(fSw, endU, sw.side * 0.85, 0.86, 0.19, 0.10, 0.19), -1, keep);
      }
    }

    /* 3D) Roadside Jakarta Street Carts (VERIFIED: Batagor Bandung south sidewalk step_47, Es Doger Cirebon north step_53!) */
    for (const [cxK, czK, angK, accent] of [
      [-4336.5, -1083.8, 0.04, spbuYel], // Batagor Bandung cart near Mediterania gate (step_47!)
      [-4354.5, -1104.5, 3.10, spbuRed], // Es Doger Cirebon cart near UKRIDA/Damkar (step_53!)
    ]) {
      const fK = frame(cxK, czK, angK);
      LMK.put(woodLM,       box(fK, 0, 0, 0.48, 1.85, 1.05, 0.92), -1, keep);
      LMK.put(w1SkyGlass,   box(fK, 0, 0, 1.52, 1.65, 0.58, 0.80), -1, keep);
      LMK.put(accent,       box(fK, 0, 0, 2.12, 2.15, 0.14, 1.25), -1, keep);
      LMK.put(matDarkCharc, cyl(cxK - 0.55, czK, 0.06, 0.52, 0.24, 0.24, 8), -1, keep);
      LMK.put(matDarkCharc, cyl(cxK + 0.55, czK, 0.06, 0.52, 0.24, 0.24, 8), -1, keep);
    }
  }

  /* ========================================================================
     4) PEMADAM KEBAKARAN TANJUNG DUREN (w156922063, own:true — VERIFIED step_61!)
        4-story white ACP & cobalt-blue pilaster fire station + 4 open garage bays +
        3 red Damkar fire trucks + wide concrete drill apron + red/blue brick-pillar wall!
     ======================================================================== */
  addDet('w156922063', ({ fid, ring, cx, cz }) => {
    const H = 16.5;
    const inCore = safeInset(ring, 0.62) || ring;
    const obb = computeWallAlignedOBB(ring);
    const fD = frame(obb.boxCx, obb.boxCz, obb.a);
    const halfU = obb.len * 0.5, halfV = obb.wid * 0.5;
    /* Plinth + 4-story crisp white ACP shell + recessed dark glazing */
    LMK.put(matAndesite,   ext([ring], -0.25, 0.55), fid);
    LMK.put(matWhiteClean, ext([ring], 4.65, H), fid);
    LMK.put(w1SkyGlass,    ext([inCore], 4.95, H - 0.95), fid);
    /* Deep shadowed ground-floor fire-engine garage hall (recessed behind 4 open bays!) */
    LMK.put(matDarkCharc,  ext([safeInset(ring, 2.4) || inCore], 0.45, 4.75), fid);
    /* Bold cobalt-blue horizontal slab bands & vertical pilasters (1:1 step_61!) */
    for (const yB of [4.55, 8.35, 12.15, H - 0.65]) {
      LMK.put(matDamkarBlue, ext([ring], yB, yB + 0.58), fid);
    }
    LMK.put(matWhiteClean, hollowParapet(ring, H, H + 1.15, 0.0, 0.58), fid);
    LMK.put(matDamkarRed,  hollowParapet(ring, H + 1.12, H + 1.42, 0.04, 0.62), fid);
    LMK.put(matCoolGrey,   ext([inCore], H - 0.15, H + 0.14), fid);
    /* Front south facade vertical cobalt-blue piers framing 4 open truck garage bays (100% wall-aligned!) */
    const pierStep = (obb.len - 2.4) / 4;
    for (let k = 0; k <= 4; k++) {
      const u = -(obb.len - 2.4) * 0.5 + k * pierStep;
      LMK.put(matDamkarBlue, box(fD, u, halfV - 0.18, -0.15, 1.35, H + 0.6, 1.35), fid);
    }
    /* Upper-floor vertical window mullions & white ACP spandrel rhythm aligned to exact wall depth */
    for (let u = -(halfU - 2.5); u <= (halfU - 2.5); u += 4.5) {
      LMK.put(matWhiteClean, box(fD, u,  halfV + 0.06, 4.9, 0.42, H - 5.2, 0.36), fid);
      LMK.put(matWhiteClean, box(fD, u, -halfV - 0.06, 4.9, 0.42, H - 5.2, 0.36), fid);
    }
    /* Rooftop radio communications mast & stainless water tank inside true roof bounds */
    const [mX, mZ] = fD.P(halfU * 0.62, -halfV * 0.32);
    const [tX, tZ] = fD.P(-halfU * 0.52, -halfV * 0.36);
    LMK.put(matCoolGrey,  cyl(mX, mZ, H + 0.12, 11.5, 0.18, 0.06, 8), fid, keep);
    LMK.put(matDamkarRed, cyl(mX, mZ, H + 8.5,   2.2, 0.24, 0.16, 8), fid, keep);
    LMK.put(matCoolGrey,  cyl(tX, tZ, H + 0.12,  2.4, 1.35, 1.35, 12), fid, keep);

    /* 3 Red Damkar Fire Trucks parked nose-out in the open bays & apron (facing South +Z toward Jl. Tanjung Duren Raya!) */
    for (const uT of [-halfU * 0.66, -halfU * 0.22, halfU * 0.22]) {
      const [ftX, ftZ] = fD.P(uT, halfV + 0.65);
      emitFireTruck(ftX, ftZ, obb.a + Math.PI * 0.5, 0.08);
    }

    /* Official Fire Station Fascia Sign mounted flush on south wall */
    const matDamSign = mkGlowSignMat(512, 96, 'tdDamkarSign', (c, w, h) => {
      c.fillStyle = '#143c7a'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#c82420'; c.fillRect(0, 0, w, 16);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 26px "Helvetica Neue", Arial, sans-serif';
      c.fillText('SUDIN GULKARMAT JAKARTA BARAT', w * 0.5, 44);
      c.fillStyle = '#ffd54f'; c.font = '800 20px "Helvetica Neue", Arial, sans-serif';
      c.fillText('SEKTOR TANJUNG DUREN  ·  112', w * 0.5, 76);
    }, 0.28);
    const [sgX, sgZ] = fD.P(0, halfV + 0.62);
    putSignPlate(matDamSign, 16.5, 2.2, sgX, 5.45, sgZ, obb.v[0], obb.v[1]);

    /* Wide Brushed-Concrete Drill & Staging Forecourt Apron (x = -4421..-4368, z = -1120..-1103.8) */
    const fApr = frame(-4394.5, -1112.0, 0);
    LMK.put(matConcApron, box(fApr, 0, 0, 0.02, 53.5, 0.12, 16.8), -1, keep);
    /* Red-and-Blue Brick-Pillared Perimeter Wall + Black Iron Picket Fence (step_61!) with wide vehicle gate at x=-4394 */
    for (const seg of [{ x0: -4420.5, x1: -4402.0 }, { x0: -4386.5, x1: -4368.5 }]) {
      const sL = seg.x1 - seg.x0, sCx = (seg.x0 + seg.x1) * 0.5;
      const fW = frame(sCx, -1104.2, 0);
      LMK.put(matDamkarBlue, box(fW, 0, 0, -0.15, sL, 0.95, 0.34), -1, keep);
      LMK.put(matDarkCharc,  box(fW, 0, 0,  1.65, sL, 0.08, 0.08), -1, keep);
      LMK.put(matDarkCharc,  box(fW, 0, 0,  1.05, sL, 0.06, 0.06), -1, keep);
      for (let x = seg.x0; x <= seg.x1 + 0.1; x += 3.8) {
        const fP = frame(x, -1104.2, 0);
        LMK.put(matDamkarRed,  box(fP, 0, 0, -0.15, 0.52, 2.05, 0.52), -1, keep);
        LMK.put(matDamkarBlue, box(fP, 0, 0,  1.88, 0.62, 0.18, 0.62), -1, keep);
      }
      for (let x = seg.x0 + 0.6; x < seg.x1 - 0.5; x += 0.65) {
        LMK.put(matDarkCharc, box(frame(x, -1104.2, 0), 0, 0, 0.80, 0.05, 0.95, 0.05), -1, keep);
      }
    }
    /* Parked staff cars, orange traffic cones, red plastic barrier & flagpole on Damkar forecourt (step_61!) */
    emitCar(-4378.0, -1110.5, Math.PI * 0.5, 1, 0.08);
    emitCar(-4382.5, -1110.5, Math.PI * 0.5, 2, 0.08);
    emitCar(-4412.5, -1110.2, Math.PI * 0.5, 0, 0.08);
    for (const xc of [-4401.2, -4387.2, -4374.0]) {
      LMK.put(spbuRed, cyl(xc, -1105.0, 0.12, 0.62, 0.06, 0.20, 8), -1, keep);
    }
    LMK.put(matDamkarRed, box(frame(-4379.0, -1105.0, 0), 0, 0, 0.12, 1.45, 0.78, 0.42), -1, keep);
    LMK.put(matCoolGrey,  cyl(-4372.0, -1108.5, 0.05, 9.5, 0.09, 0.05, 8), -1, keep);
    LMK.put(spbuRed,      box(frame(-4371.3, -1108.5, 0), 0, 0, 8.65, 1.35, 0.44, 0.06), -1, keep);
    LMK.put(matWhiteClean,box(frame(-4371.3, -1108.5, 0), 0, 0, 8.21, 1.35, 0.44, 0.06), -1, keep);
  });

  /* ========================================================================
     5) YAYASAN BPK PENABUR / UKRIDA CAMPUS + RED-CLAY OVAL ATHLETIC TRACK & SOCCER FIELD
        + KANTOR LURAH TANJUNG DUREN UTARA (VERIFIED Satellite step_67 & Street View step_53!)
     ======================================================================== */
  {
    /* 5A) Red-Clay Oval Athletic Running Track + Lined Green Soccer/Football Field
           Exact empty site between UKRIDA driveway (x=-4338) and Kantor Lurah (x=-4281)! */
    const trCx = -4307.5, trCz = -1132.5;
    const mkOvalRingGeo = (rxOut, rzOut, rxIn, rzIn, y0, h, segs = 40) => {
      const sh = new THREE.Shape();
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const x = Math.cos(a) * rxOut, y = Math.sin(a) * rzOut;
        if (i === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
      }
      if (rxIn > 0 && rzIn > 0) {
        const hole = new THREE.Path();
        for (let i = segs; i >= 0; i--) {
          const a = (i / segs) * Math.PI * 2;
          const x = Math.cos(a) * rxIn, y = Math.sin(a) * rzIn;
          if (i === segs) hole.moveTo(x, y); else hole.lineTo(x, y);
        }
        sh.holes.push(hole);
      }
      const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
      g.rotateX(-Math.PI * 0.5);
      g.translate(trCx, y0, trCz);
      g.deleteAttribute('uv');
      return (g.index ? g.toNonIndexed() : g);
    };
    /* Concrete outer stadium apron & perimeter curb (extra breathing room from Gedung E & Kantor Lurah!) */
    LMK.put(matConcApron, mkOvalRingGeo(20.6, 23.6, 19.5, 22.5, 0.02, 0.14, 44), -1, keep);
    /* Red-Clay Running Track surface (4 lanes wide!) */
    LMK.put(matClayTrack, mkOvalRingGeo(19.5, 22.5, 13.6, 16.6, 0.03, 0.11, 44), -1, keep);
    /* Crisp white athletic lane divider oval rings (12mm physical clearance above matClayTrack top 0.14m) */
    LMK.put(matRoadMark, mkOvalRingGeo(17.6, 20.6, 17.42, 20.42, 0.152, 0.015, 44), -1, keep);
    LMK.put(matRoadMark, mkOvalRingGeo(15.6, 18.6, 15.42, 18.42, 0.152, 0.015, 44), -1, keep);
    LMK.put(matRoadMark, mkOvalRingGeo(13.75, 16.75, 13.58, 16.58, 0.152, 0.015, 44), -1, keep);
    /* Lush Inner Green Soccer/Football Field + White Touchlines, Center Circle, Penalty Boxes & Goal Frames */
    LMK.put(matPitchTurf, mkOvalRingGeo(13.6, 16.6, 0, 0, 0.03, 0.12, 44), -1, keep);
    const fPit = frame(trCx, trCz, 0);
    LMK.put(matRoadMark, box(fPit, 0, 0, 0.162, 20.4, 0.014, 0.18), -1, keep);          // Halfway line
    LMK.put(matRoadMark, box(fPit, -10.2, 0, 0.162, 0.18, 0.014, 26.8), -1, keep);      // West touchline
    LMK.put(matRoadMark, box(fPit,  10.2, 0, 0.162, 0.18, 0.014, 26.8), -1, keep);      // East touchline
    LMK.put(matRoadMark, box(fPit, 0, -13.4, 0.162, 20.6, 0.014, 0.18), -1, keep);      // North goal line
    LMK.put(matRoadMark, box(fPit, 0,  13.4, 0.162, 20.6, 0.014, 0.18), -1, keep);      // South goal line
    LMK.put(matRoadMark, mkOvalRingGeo(3.4, 3.4, 3.22, 3.22, 0.162, 0.014, 28), -1, keep); // Center circle
    for (const sd of [-1, 1]) {
      /* Penalty box lines */
      LMK.put(matRoadMark, box(fPit, 0, sd * 9.4, 0.162, 10.6, 0.014, 0.16), -1, keep);
      LMK.put(matRoadMark, box(fPit, -5.3, sd * 11.4, 0.162, 0.16, 0.014, 4.0), -1, keep);
      LMK.put(matRoadMark, box(fPit,  5.3, sd * 11.4, 0.162, 0.16, 0.014, 4.0), -1, keep);
      /* White 3D soccer goal frame */
      LMK.put(matWhiteClean, box(fPit, -2.3, sd * 13.4, 0.15, 0.12, 2.25, 0.12), -1, keep);
      LMK.put(matWhiteClean, box(fPit,  2.3, sd * 13.4, 0.15, 0.12, 2.25, 0.12), -1, keep);
      LMK.put(matWhiteClean, box(fPit,  0.0, sd * 13.4, 2.34, 4.72, 0.12, 0.12), -1, keep);
    }
    /* High Dark-Green Chain-Link Sports Netting Fence along West Driveway (x=-4332.8, step_53!) & South Edge (z=-1107.2) */
    for (let z = -1158; z <= -1108; z += 4.5) {
      LMK.put(matNetGreen, cyl(-4332.8, z, -0.15, 6.4, 0.07, 0.07, 6), -1, keep);
    }
    LMK.put(matNetGreen, box(frame(-4332.8, -1133.0, Math.PI * 0.5), 0, 0, 6.15, 50.5, 0.08, 0.08), -1, keep);
    LMK.put(matNetGreen, box(frame(-4332.8, -1133.0, Math.PI * 0.5), 0, 0, 3.15, 50.5, 0.06, 0.06), -1, keep);
    LMK.put(matCanalWall, box(frame(-4332.8, -1133.0, Math.PI * 0.5), 0, 0, -0.15, 50.5, 0.85, 0.34), -1, keep);
    /* South low boundary wall + iron fence facing Jl. Tanjung Duren Raya */
    LMK.put(matCanalWall, box(frame(-4308.5, -1106.8, 0), 0, 0, -0.15, 48.0, 0.85, 0.34), -1, keep);
    LMK.put(matNetGreen,  box(frame(-4308.5, -1106.8, 0), 0, 0,  2.45, 48.0, 0.08, 0.08), -1, keep);
    for (let x = -4331; x <= -4285; x += 4.0) {
      LMK.put(matNetGreen, cyl(x, -1106.8, 0.65, 1.9, 0.06, 0.06, 6), -1, keep);
    }

    /* 5B) UKRIDA / Yayasan BPK PENABUR Campus Entrance Monument & Security Gate (x = -4340, z = -1105.5, step_53!) */
    {
      const fMon = frame(-4334.5, -1105.6, 0);
      LMK.put(matAndesite,   box(fMon, 0, 0, -0.15, 5.2, 0.65, 0.95), -1, keep);
      LMK.put(matDamkarBlue, box(fMon, 0, 0,  0.50, 4.8, 2.35, 0.52), -1, keep);
      LMK.put(matHazardYel,  box(fMon, 0, 0,  2.85, 5.0, 0.24, 0.62), -1, keep);
      const matUkrSign = mkGlowSignMat(512, 128, 'tdUkridaPenaburSign', (c, w, h) => {
        c.fillStyle = '#103b7c'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#f2c12e'; c.fillRect(0, 0, w, 16);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '900 38px "Helvetica Neue", Arial, sans-serif';
        c.fillText('UKRIDA · BPK PENABUR', w * 0.5, 58);
        c.fillStyle = '#d7e6ff'; c.font = '700 22px "Helvetica Neue", Arial, sans-serif';
        c.fillText('KAMPUS I  ·  SPK SMPK / SMAK 8', w * 0.5, 100);
      }, 0.24);
      putSignPlate(matUkrSign, 4.6, 1.55, -4334.5, 1.65, -1105.32, 0, 1);
      /* Campus IN security booth on west edge of entrance driveway */
      const fBth = frame(-4345.0, -1108.5, 0);
      LMK.put(matWhiteClean, box(fBth, 0, 0, -0.15, 2.8, 2.85, 2.4), -1, keep);
      LMK.put(matDamkarBlue, box(fBth, 0, 0,  2.70, 3.4, 0.36, 3.0), -1, keep);
      LMK.put(w1SkyGlass,    box(fBth, 0, 1.18, 1.15, 2.0, 1.15, 0.12), -1, keep);
    }

    /* 5C) Articulated White-and-Cobalt-Blue BPK PENABUR & UKRIDA Buildings (own:true) + Paved Courtyard */
    for (const bid of ['w156922060', 'w377627613', 'w623689320']) {
      addDet(bid, ({ r, fid, ring, cx, cz }) => {
        const H = bid === 'w377627613' ? 11.5 : Math.max(14.0, r.h || 14.0);
        buildArticulatedFacadeBays(LMK, ctx.LK, ring, cx, cz, 7.2, H, {
          baySpan: 7.2, pierW: 1.9, floorH: 3.6, beltEvery: 1, withPodium: true,
        }, {
          plinth: matAndesite, glass: w1SkyGlass, wall: matWhiteClean,
          recess: matPaleGreyBld, accent: matDamkarBlue, eave: matDamkarBlue, dark: matDarkCharc,
        }, fid);
        LMK.put(matWhiteClean, hollowParapet(ring, H - 0.3, H + 0.95, 0.0, 0.58), fid);
        LMK.put(matDamkarBlue, hollowParapet(ring, H + 0.92, H + 1.24, 0.04, 0.62), fid);
        LMK.put(matCoolGrey,   ext([safeInset(ring, 0.85) || ring], H - 0.15, H + 0.14), fid);
      });
    }
    /* Annex commercial blocks between Damkar & BPK PENABUR (w515218179, w515218183) + paved courtyard eliminating empty green patch! */
    for (const bid of ['w515218179', 'w515218183']) {
      addDet(bid, ({ r, fid, ring, cx, cz }) => {
        const H = r.h || 11.5;
        const inCore = safeInset(ring, 0.55) || ring;
        LMK.put(matAndesite,  ext([ring], -0.25, 0.55), fid);
        LMK.put(matCreamBld,  ext([ring], 0.55, H - 0.4), fid);
        LMK.put(w1SkyGlass,   ext([inCore], 1.1, H - 1.1), fid);
        for (let y = 3.8; y < H - 0.5; y += 3.5) LMK.put(matWhiteClean, ext([ring], y, y + 0.48), fid);
        LMK.put(matCreamBld,  hollowParapet(ring, H - 0.3, H + 0.65, 0.0, 0.48), fid);
        LMK.put(matCoolGrey,  ext([inCore], H - 0.15, H + 0.10), fid);
      });
    }
    /* Paved campus courtyard between Damkar, BPK PENABUR, and UKRIDA entrance drive */
    LMK.put(matConcApron, box(frame(-4356.0, -1122.0, 0), 0, 0, 0.02, 22.0, 0.10, 32.0), -1, keep);
    for (let k = 0; k < 5; k++) emitCar(-4358.0, -1134.0 + k * 5.2, 0, k + 1, 0.08);
    pushTreeSafe(-4349.5, -1114.0, 11, 0.88, 0.8);
    pushTreeSafe(-4349.5, -1128.0, 3, 0.94, 0.8);

    /* 5D) Kantor Lurah Tanjung Duren Utara (w156922054, own:true — 100% wall-aligned Javanese/Betawi joglo-limasan hip roof!) */
    addDet('w156922054', ({ fid, ring }) => {
      const H = 8.4;
      const inCore = safeInset(ring, 0.58) || ring;
      /* Exact wall-aligned OBB from OSM polygon (domAng ≈ -14.6 deg):
         Separate the main rectangular hall from the built-in south protruding portico so BOTH roofs hug their walls 100% flush! */
      const obb = computeWallAlignedOBB(ring);
      const ang = obb.a; // aligns U along the ~23.8 m E-W main axis (-14.6 deg) and V along the N-S axis (+75.4 deg)
      const ux = obb.u[0], uz = obb.u[1], vx = obb.v[0], vz = obb.v[1];
      const projV = ring.map(([x, z]) => (x - obb.cx) * vx + (z - obb.cz) * vz);
      const projU = ring.map(([x, z]) => (x - obb.cx) * ux + (z - obb.cz) * uz);
      /* In local (u, v) frame: main hall occupies the wide northern 81% of V span (v0..vSplit), south portico occupies vSplit..v1 */
      const vSpan = obb.v1 - obb.v0;
      const vSouthStep = obb.v1 - Math.min(3.8, vSpan * 0.19);
      const mainH = vSouthStep - obb.v0;
      const mainMidV = (obb.v0 + vSouthStep) * 0.5;
      const mainMidU = (obb.u0 + obb.u1) * 0.5;
      const [mCx, mCz] = obb.P(mainMidU, mainMidV);
      /* Compute exact U bounds of the south protruding portico vertices */
      let pU0 = 1e9, pU1 = -1e9;
      for (let i = 0; i < ring.length; i++) {
        if (projV[i] > vSouthStep - 0.5) {
          if (projU[i] < pU0) pU0 = projU[i];
          if (projU[i] > pU1) pU1 = projU[i];
        }
      }
      if (pU1 <= pU0 + 2) { pU0 = mainMidU - 5.5; pU1 = mainMidU + 5.5; }
      const pLen = pU1 - pU0, pWid = obb.v1 - vSouthStep;
      const [pCx, pCz] = obb.P((pU0 + pU1) * 0.5, (vSouthStep + obb.v1) * 0.5);

      /* Grounded plinth, warm cream stucco walls, recessed glazing, horizontal slab bands, & perimeter pilasters */
      LMK.put(matAndesite,  ext([ring], -0.25, 0.60), fid);
      LMK.put(matCreamBld,  ext([ring], 0.60, H), fid);
      LMK.put(w1SkyGlass,   ext([inCore], 1.35, H - 0.95), fid);
      for (const yB of [4.25, H - 0.52]) LMK.put(matWhiteClean, ext([ring], yB, yB + 0.50), fid);
      for (const e of edges(ring, 3.2)) {
        const nB = Math.max(2, Math.floor(e.l / 4.2));
        for (let k = 0; k <= nB; k++) {
          LMK.put(matWhiteClean, box(e.fr, (k / nB) * e.l, -0.14, 0.55, 0.40, H - 0.55, 0.42), fid);
        }
      }

      /* 100% Wall-Aligned 2-Tier Betawi/Javanese Joglo-Limasan Clay-Tile Roof over Main Hall (eave overhang = 0.95 m!) */
      const fMain = frame(mCx, mCz, ang);
      const mainEaveL = obb.len + 1.90, mainEaveW = mainH + 1.90;
      LMK.put(matWhiteClean, box(fMain, 0, 0, H - 0.10, mainEaveL - 0.25, 0.24, mainEaveW - 0.25), fid, keep);
      LMK.put(matTileRoof,   mkHipRoof(mCx, mCz, ang, mainEaveL, mainEaveW, H + 0.14, 2.55), fid, keep);
      /* Recessed white clerestory louver neck + upper joglo hip crown + terracotta ridge beam */
      const upL = mainEaveL * 0.56, upW = mainEaveW * 0.54;
      LMK.put(matWhiteClean, box(fMain, 0, 0, H + 1.75, upL - 1.1, 0.95, upW - 1.1), fid, keep);
      LMK.put(matTerra,      mkHipRoof(mCx, mCz, ang, upL, upW, H + 2.68, 2.05), fid, keep);
      LMK.put(matWhiteClean, box(fMain, 0, 0, H + 4.70, Math.max(1.2, upL - upW * 0.82), 0.18, 0.26), fid, keep);

      /* Flush Cross-Hipped Roof over Built-In South Portico (100% aligned to ang, ties seamlessly into main eave!) */
      const fPort = frame(pCx, pCz, ang);
      LMK.put(matTileRoof, mkHipRoof(pCx, pCz, ang, pLen + 1.70, pWid + 2.60, H - 0.05, 1.85), fid, keep);
      /* Ground-floor colonnaded drop-off porch & official signage aligned strictly to the south portico face */
      const [canX, canZ] = obb.P((pU0 + pU1) * 0.5, obb.v1 + 1.65);
      const fCan = frame(canX, canZ, ang);
      LMK.put(matWhiteClean, box(fCan, 0, 0, 3.85, Math.min(pLen - 1.0, 9.2), 0.46, 3.4), fid, keep);
      LMK.put(matTileRoof,   mkHipRoof(canX, canZ, ang, Math.min(pLen - 0.2, 9.8), 4.0, 4.30, 1.15), fid, keep);
      for (const du of [-3.6, 0, 3.6]) {
        LMK.put(matWhiteClean, cyl(...fCan.P(du, 1.35), 0.05, 3.82, 0.22, 0.22, 8), fid, keep);
      }
      const matKlSign = mkGlowSignMat(512, 96, 'tdKantorLurahSign', (c, w, h) => {
        c.fillStyle = '#18365c'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#d4af37'; c.fillRect(0, h - 10, w, 10);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '900 26px "Helvetica Neue", Arial, sans-serif';
        c.fillText('KANTOR LURAH TANJUNG DUREN UTARA', w * 0.5, 42);
        c.fillStyle = '#ffe082'; c.font = '700 18px "Helvetica Neue", Arial, sans-serif';
        c.fillText('KECAMATAN GROGOL PETAMBURAN · JAKARTA BARAT', w * 0.5, 74);
      }, 0.22);
      const [klsX, klsZ] = fCan.P(0, 1.78);
      putSignPlate(matKlSign, 7.6, 1.05, klsX, 4.18, klsZ, obb.v[0], obb.v[1]);

      /* Aligned paved civic courtyard apron, flagpole, & tidy civic vehicle bay strictly on the south forecourt */
      const [apX, apZ] = obb.P(mainMidU, obb.v1 + 6.4);
      const fAp = frame(apX, apZ, ang);
      LMK.put(matConcApron, box(fAp, 0, 0, 0.02, obb.len + 2.0, 0.10, 10.6), -1, keep);
      const [flX, flZ] = fAp.P(-8.0, 2.2);
      LMK.put(matCoolGrey,  cyl(flX, flZ, 0.05, 8.8, 0.08, 0.05, 8), -1, keep);
      LMK.put(spbuRed,      box(frame(flX + 0.6, flZ, ang), 0, 0, 8.05, 1.25, 0.40, 0.06), -1, keep);
      LMK.put(matWhiteClean,box(frame(flX + 0.6, flZ, ang), 0, 0, 7.65, 1.25, 0.40, 0.06), -1, keep);
      for (const du of [5.4, 9.0]) {
        const [cxP, czP] = fAp.P(du, 1.6);
        if (!isRoad(cxP, czP, 1.0)) emitCar(cxP, czP, ang + Math.PI * 0.5, du > 7 ? 2 : 0, 0.08);
      }
      for (let m = 0; m < 6; m++) {
        const [mxP, mzP] = fAp.P(-4.8 + m * 1.1, 2.6);
        if (!isRoad(mxP, mzP, 0.8)) emitMoto(mxP, mzP, ang + Math.PI * 0.5, m, 0.08);
      }
      /* Lush shade trees & pocket-park flowering beds filling the curved green triangle between Kantor Lurah & S. Parman slip ramp */
      for (const [tx, tz, sp] of [
        [-4244, -1122, 11], [-4246, -1140, 1], [-4254, -1156, 3], [-4268, -1158, 11],
        [-4282, -1156, 6],  [-4246, -1110, 3], [-4230, -1128, 11], [-4224, -1118, 6],
        [-4236, -1112, 1],  [-4218, -1112, 3],
      ]) {
        pushTreeSafe(tx, tz, sp, 0.94, 0.9);
        pushShrubSafe(tx + 1.8, 0.12, tz + 1.2, 0.4, 1.4, 0.72, 1.2, 0.72, 0.22, 0.28, 'shrubBloom');
      }
    });
  }

  /* ========================================================================
     6) MEDITERANIA GARDEN 1 NORTH FRONTAGE, ICONIC GATEHOUSE, SURFACE PARKING LOT,
        OYO 784 HOTEL BULEVAR & WEST TANJUNG DUREN (ELIMINATING ALL EMPTY TERRAIN!)
        (VERIFIED: Apr 2025 Street View step_47, step_49, step_61, step_63, step_65 + Sat step_67)
     ======================================================================== */
  {
    /* 6A) Iconic Mediterania Garden 1 Terracotta Gatehouse + Arched Tensile Entry Canopy + Pylon Sign (step_47, step_49!) */
    {
      const gx = -4322.2, gz = -1079.5;
      const fGh = frame(gx, gz, 0);
      /* Grounded paved entry plaza connecting sidewalk to Mediterania roundabout (-4326.8, -1052.8) */
      LMK.put(matConcApron,  box(frame(-4328.0, -1072.0, 0), 0, 0, 0.02, 22.0, 0.10, 22.0), -1, keep);
      /* Dark grey stucco octagonal/rectangular security pavilion + arched cream windows + terracotta hip roof (step_49!) */
      LMK.put(matAndesite,   box(fGh, 0, 0, -0.15, 6.2, 0.55, 4.6), -1, keep);
      LMK.put(matGateStucco, box(fGh, 0, 0,  0.40, 5.6, 3.05, 4.0), -1, keep);
      LMK.put(matCreamBld,   box(fGh, 0, 0,  3.35, 5.9, 0.24, 4.3), -1, keep);
      for (const du of [-1.4, 1.4]) {
        LMK.put(w1SkyGlass,  box(fGh, du, -2.02, 1.35, 1.55, 1.45, 0.12), -1, keep);
        LMK.put(matCreamBld, box(fGh, du, -2.06, 2.75, 1.72, 0.18, 0.16), -1, keep);
      }
      LMK.put(matTileRoof, mkHipRoof(gx, gz, 0, 6.9, 5.3, 3.55, 1.75), -1, keep);
      /* Curved beige-white arched tensile canopy spanning the entry lane (x=-4331..-4325, step_49!) */
      const fTns = frame(-4328.2, -1078.5, 0);
      for (let s = -3; s <= 3; s++) {
        const yArch = 5.45 - s * s * 0.095;
        LMK.put(matCreamBld, box(fTns, s * 1.45, 0, yArch, 1.52, 0.16, 6.2), -1, keep);
      }
      for (const [mu, mv] of [[-4.8, -2.8], [4.8, -2.8], [-4.8, 2.8], [4.8, 2.8]]) {
        LMK.put(matDarkCharc, cyl(...fTns.P(mu, mv), -0.15, 5.05, 0.14, 0.12, 8), -1, keep);
      }
      /* Orange-base boom barriers (step_49!) */
      LMK.put(spbuYel,     box(frame(-4325.2, -1080.8, 0), 0, 0, 0.10, 0.48, 1.05, 0.42), -1, keep);
      LMK.put(spbuRed,     box(frame(-4327.2, -1080.8, 0), 0, 0, 0.88, 3.60, 0.10, 0.08), -1, keep);
      /* Tall vertical green/yellow Mediterania tenant pylon sign (step_49!) */
      const fPyl = frame(-4316.0, -1082.8, 0);
      LMK.put(matAndesite,   box(fPyl, 0, 0, -0.15, 1.65, 0.65, 0.85), -1, keep);
      LMK.put(matPlanterGrn, box(fPyl, 0, 0,  0.50, 1.35, 5.45, 0.34), -1, keep);
      LMK.put(matHazardYel,  box(fPyl, 0, -0.18, 2.15, 1.15, 0.72, 0.08), -1, keep);
      LMK.put(matWhiteClean, box(fPyl, 0, -0.18, 3.65, 1.15, 0.72, 0.08), -1, keep);
      /* Lush royal palms framing the Mediterania gatehouse (step_49!) */
      pushTreeSafe(-4314.5, -1077.5, 3, 1.04, 0.75);
      pushTreeSafe(-4319.5, -1072.0, 3, 1.00, 0.75);
      pushTreeSafe(-4335.5, -1077.0, 3, 0.98, 0.75);
    }

    /* 6B) Mediterania East Packed Surface Parking Lot (x = -4317..-4250, z = -1084..-1046)
           Eliminates the huge empty green rectangle inside & around w684939571 visible in baseline step_665! */
    {
      const fLot = frame(-4285.0, -1066.0, 0);
      /* Full brushed asphalt & paver parking surface (y=0.04 m -> cleanly BELOW w684939571 at 0.302 m!) */
      LMK.put(matAsphLot, box(fLot, 0, 0, 0.02, 65.0, 0.06, 36.0), -1, keep);
      /* Raised concrete landscaped center island + palms + shrubs inside parking lot */
      LMK.put(matConcApron, box(frame(-4295.5, -1062.5, 0), 0, 0, 0.08, 24.0, 0.22, 2.2), -1, keep);
      for (let x = -4306; x <= -4285; x += 4.2) {
        pushShrubSafe(x, 0.30, -1062.5, 0, 1.25, 0.62, 0.95, 0.22, 0.54, 0.20, 'shrub');
      }
      /* White stall lines + 24 parked cars in neat perpendicular rows (strictly clear of w684939571 drive lanes!) */
      let ci = 0;
      for (let x = -4309.5; x <= -4282.5; x += 3.1) {
        /* North row inside loop (z = -1067.0) & South row inside loop (z = -1057.8) */
        LMK.put(matRoadMark, box(frame(x - 1.5, -1067.2, 0), 0, 0, 0.085, 0.10, 0.014, 4.6), -1, keep);
        LMK.put(matRoadMark, box(frame(x - 1.5, -1057.8, 0), 0, 0, 0.085, 0.10, 0.014, 4.6), -1, keep);
        if (ci % 4 !== 1) emitCar(x, -1067.2, Math.PI * 0.5, ci, 0.08);
        if (ci % 3 !== 2) emitCar(x, -1057.8, -Math.PI * 0.5, ci + 2, 0.08);
        /* Front north apron bays facing Jl. Tanjung Duren Raya (z = -1079.5, clear of w684939571 at z=-1072!) */
        LMK.put(matRoadMark, box(frame(x - 1.5, -1079.5, 0), 0, 0, 0.085, 0.10, 0.014, 4.6), -1, keep);
        if (ci % 5 !== 0) emitCar(x, -1079.5, Math.PI * 0.5, ci + 4, 0.08);
        ci++;
      }
      /* East wing motorbike parking zone (-4273..-4256, z = -1078..-1056) */
      for (let m = 0; m < 12; m++) {
        emitMoto(-4272.5 + m * 1.15, -1078.5, Math.PI * 0.5, m, 0.08);
        emitMoto(-4272.5 + m * 1.15, -1069.5, -Math.PI * 0.5, m + 3, 0.08);
      }
      /* Low cream masonry perimeter wall + dark iron fence + hedge along Jl. Tanjung Duren Raya frontage */
      const fPer = frame(-4292.0, -1084.6, 0);
      LMK.put(matCreamBld,  box(fPer, 0, 0, -0.15, 52.0, 0.85, 0.32), -1, keep);
      LMK.put(matDarkCharc, box(fPer, 0, 0,  1.45, 52.0, 0.08, 0.08), -1, keep);
      for (let x = -4317; x <= -4267; x += 3.5) {
        LMK.put(matCreamBld, box(frame(x, -1084.6, 0), 0, 0, -0.15, 0.44, 1.75, 0.44), -1, keep);
        pushShrubSafe(x + 1.7, 0.20, -1083.6, 0, 1.4, 0.72, 0.8, 0.22, 0.52, 0.22, 'shrub');
      }
      /* Palms & shade canopy along perimeter of Mediterania East lot */
      pushTreeSafe(-4262.0, -1080.0, 3, 0.98, 0.8);
      pushTreeSafe(-4256.0, -1066.0, 11, 0.92, 0.8);
      pushTreeSafe(-4258.0, -1052.0, 3, 0.96, 0.8);
    }

    /* 6C) OYO 784 Hotel Bulevar (w521136330, own:true — VERIFIED pale-grey & cream-yellow recessed-bay building in step_63!)
           + Ornate Cream-White Guardhouse + Green Wrought-Iron Fence + Conblock Apron + Royal Palms! */
    addDet('w521136330', ({ fid, ring, cx, cz }) => {
      const H = 21.5;
      buildArticulatedFacadeBays(LMK, ctx.LK, ring, cx, cz, 5.4, H, {
        baySpan: 5.4, pierW: 1.5, floorH: 3.1, beltEvery: 1, withPodium: true,
      }, {
        plinth: matAndesite, glass: w1SkyGlass, wall: matPaleGreyBld,
        recess: matCreamBld, accent: matCreamBld, eave: matCreamBld, dark: matDarkCharc,
      }, fid);
      LMK.put(matPaleGreyBld, hollowParapet(ring, H - 0.3, H + 0.95, 0.0, 0.52), fid);
      LMK.put(matCoolGrey,    ext([safeInset(ring, 0.8) || ring], H - 0.15, H + 0.12), fid);
      /* Cream-yellow central facade spine & ground porte-cochere canopy (100% wall-aligned to OSM ring!) */
      const obbHb = computeWallAlignedOBB(ring);
      const fHb = frame(obbHb.boxCx, obbHb.boxCz, obbHb.a);
      const hvHb = obbHb.wid * 0.5;
      LMK.put(matCreamBld,  box(fHb, 0, -(hvHb + 0.22), 3.8, 5.2, H - 3.8, 0.44), fid, keep);
      LMK.put(matCreamBld,  box(fHb, 0, -(hvHb + 1.85), 3.85, 8.2, 0.42, 3.6), fid, keep);
      for (const du of [-3.4, 3.4]) LMK.put(matCreamBld, cyl(...fHb.P(du, -(hvHb + 3.25)), -0.15, 4.0, 0.24, 0.22, 8), fid, keep);
      /* Paved conblock forecourt lot filling the entire north apron (-4445..-4402, z=-1082..-1056) */
      LMK.put(matConcApron, box(frame(-4424.0, -1069.5, 0), 0, 0, 0.02, 43.0, 0.10, 25.5), -1, keep);
      /* Ornate cream-white square security guardhouse at driveway entrance (step_63!) */
      const fGb = frame(-4422.5, -1080.5, 0);
      LMK.put(matAndesite,   box(fGb, 0, 0, -0.15, 3.1, 0.45, 3.1), -1, keep);
      LMK.put(matCreamBld,   box(fGb, 0, 0,  0.30, 2.7, 3.15, 2.7), -1, keep);
      LMK.put(matWhiteClean, box(fGb, 0, 0,  3.42, 3.1, 0.32, 3.1), -1, keep);
      LMK.put(w1SkyGlass,    box(fGb, 0, -1.36, 1.25, 1.55, 1.45, 0.12), -1, keep);
      /* Green wrought-iron picket fence on low masonry plinth wall along z=-1082.5 (step_63!) */
      for (const seg of [{ x0: -4445.0, x1: -4428.5 }, { x0: -4418.5, x1: -4402.0 }]) {
        const sL = seg.x1 - seg.x0, sCx = (seg.x0 + seg.x1) * 0.5;
        const fF = frame(sCx, -1082.5, 0);
        LMK.put(matCanalCap, box(fF, 0, 0, -0.15, sL, 0.82, 0.28), -1, keep);
        LMK.put(matNetGreen, box(fF, 0, 0,  1.72, sL, 0.08, 0.08), -1, keep);
        LMK.put(matNetGreen, box(fF, 0, 0,  1.12, sL, 0.06, 0.06), -1, keep);
        for (let x = seg.x0; x <= seg.x1; x += 0.72) {
          LMK.put(matNetGreen, box(frame(x, -1082.5, 0), 0, 0, 0.65, 0.05, 1.15, 0.05), -1, keep);
        }
        for (let x = seg.x0 + 1.2; x < seg.x1 - 1.0; x += 2.6) {
          pushShrubSafe(x, 0.22, -1083.3, 0, 1.35, 0.65, 0.80, 0.24, 0.56, 0.20, 'shrub');
        }
      }
      /* Parked vans/cars + signature row of tall royal palms (step_63!) */
      emitCar(-4414.0, -1066.5, 0.05, 0, 0.08);
      emitCar(-4434.5, -1067.0, 0.05, 2, 0.08);
      emitCar(-4434.5, -1072.5, 0.05, 1, 0.08);
      for (const [px, pz] of [[-4441, -1078], [-4434, -1078], [-4414, -1078], [-4406, -1078], [-4432, -1060]]) {
        pushTreeSafe(px, pz, 3, 1.06, 0.75);
      }
    });

    /* 6D) West Tanjung Duren Roadside Warungs beside Damkar (x = -4446..-4421, z = -1118..-1103, VERIFIED step_53 & step_61!) */
    {
      LMK.put(matConcApron, box(frame(-4434.0, -1111.5, 0), 0, 0, 0.02, 24.5, 0.10, 16.5), -1, keep);
      const warungs = [
        { cx: -4426.5, cz: -1111.5, len: 8.2, wid: 5.2, accent: spbuRed, roof: matTileRoof },
        { cx: -4437.5, cz: -1111.5, len: 9.6, wid: 5.4, accent: spbuYel, roof: matCoolGrey },
      ];
      for (const wr of warungs) {
        const fW = frame(wr.cx, wr.cz, 0);
        LMK.put(matAndesite, box(fW, 0, 0, -0.15, wr.len + 0.4, 0.35, wr.wid + 0.4), -1, keep);
        LMK.put(matCreamBld, box(fW, 0, 0,  0.20, wr.len, 2.85, wr.wid), -1, keep);
        LMK.put(wr.accent,   box(fW, 0, wr.wid * 0.5 + 0.65, 2.55, wr.len + 0.3, 0.26, 1.45), -1, keep); // Scalloped Betawi awning!
        LMK.put(wr.roof,     mkHipRoof(wr.cx, wr.cz, 0, wr.len + 1.0, wr.wid + 1.0, 3.02, 1.35), -1, keep);
        LMK.put(matDarkCharc, box(fW, 0, wr.wid * 0.5 + 0.04, 0.65, wr.len * 0.72, 1.75, 0.10), -1, keep);
      }
      for (let m = 0; m < 8; m++) emitMoto(-4442.0 + m * 2.2, -1105.6, Math.PI * 0.5, m, 0.08);
      pushTreeSafe(-4421.5, -1107.0, 11, 0.90, 0.75);
      pushTreeSafe(-4444.0, -1106.5, 11, 0.92, 0.75);
    }

    /* 6E) Mediterania 1 West Perimeter & Sports Court Enclosure (x = -4445..-4394, z = -1034..-932)
           Frames the existing MGR 1 basketball & tennis courts with clean paving, chain-link court fence, and tropical palms! */
    {
      LMK.put(matConcApron, box(frame(-4418.0, -984.0, 0), 0, 0, 0.02, 34.0, 0.08, 62.0), -1, keep);
      for (const czC of [-974.6, -996.2]) {
        const fEn = frame(-4413.0, czC, 0);
        for (const dv of [-8.0, 8.0]) {
          LMK.put(matNetGreen, box(fEn, 0, dv, 3.45, 26.8, 0.08, 0.08), -1, keep);
          for (let du = -13.2; du <= 13.2; du += 4.4) {
            LMK.put(matNetGreen, cyl(...fEn.P(du, dv), -0.15, 3.70, 0.05, 0.05, 6), -1, keep);
          }
        }
        for (const du of [-13.4, 13.4]) {
          LMK.put(matNetGreen, box(fEn, du, 0, 3.45, 0.08, 0.08, 16.0), -1, keep);
        }
      }
      /* West boundary masonry wall & tropical palm screen */
      LMK.put(matCreamBld, box(frame(-4442.0, -982.0, Math.PI * 0.5), 0, 0, -0.15, 96.0, 2.15, 0.36), -1, keep);
      for (let z = -1028; z <= -940; z += 11.0) {
        pushTreeSafe(-4436.0, z, z % 22 === 0 ? 3 : 11, 0.94, 0.85);
      }
    }
  }
}
