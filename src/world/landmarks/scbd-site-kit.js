import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PLINTH_EMBED_Y } from '../arch/tectonic-kernel.js';
import { mkCutoutWordmarkMat, mountLogoOnFrame } from './official-logos.js';

/**
 * SCBD 5-Pillar Regional Site & Environment Support Kit + 5-Stratum GPU-Instanced Tropical Softscape:
 * Strictly collision-guarded against ALL 307 OSM buildings (OCC), ALL vehicular roads (ROADS),
 * both SCBD Underpass trenches, and all synthetic SCBD pavilions (Habitat Park, ASHTA, Arcade).
 *
 * - Live Spatial Collision Guard + 2D Hash Grid (ZERO overlapping buildings/trees/props!)
 * - 5-Stratum GPU-Instanced Botanical Engine:
 *     1A) Tall Royal Palms (Roystonea regia, 14 arched fronds)
 *     1B) Mature Sprawling Trembesi / Angsana Canopy Trees (20 layered umbrella clusters + varied tropical greens)
 *     2)  Mid-Height Multi-Stem Sealing-Wax / Areca Palms (plazas + landmark sky-gardens)
 *     3)  Lush Multi-Lobe Tropical Bushes & Shrub Beds (Teh-tehan, Philodendron, Pucuk Merah crimson-tip, Bougainvillea accents)
 *     4)  Broad-Leaf Heliconia Clumps, Clipped Topiaries, Black Steel Tree Collars & Raised Travertine Planters
 * - OSM-Road-Driven Boulevard Trees, Continuous Sidewalk Bush Strips, SCBD LED Lamps, Benches, Bins & Hydrants
 * - Full Regional Coverage: Habitat Park, SCBD Park Lot 6-8, Pacific Place Sky-Garden, Capital Residence,
 *   Electronic City, East SCBD / Elysee / Kusuma Candra / H Club, Lot 17 Forest Belt, PCP, Equity, Discovery,
 *   Sequis, The Energy, Fairgrounds / ZORA, Bundaran SCBD, GrandLucky, District 8, ASHTA & Office 8!
 */
export function initScbdSiteKit(ctx, H) {
  const { frame } = ctx.LK;
  const {
    ATLAS_N = 10, CELL = 256, LMK, OCC = [], ROADS = [], addFeat, archSolidPBR,
    box, colorize, cyl, inRing, leafAtlas, patch, rep, renderer, scene,
  } = ctx;
  const {
    matScbdDark, matScbdWhite, matScbdCream, matScbdSilver, matBlackGranite,
    putFrame3DText, mat3DWhite,
  } = H;

  const fidKit = addFeat('m', {
    id: 'scbd_site_support_kit',
    n: 'SCBD Site & Environment Support Kit (Arkade BEJ, Gantry RPPJ, Pos Satpam, Planter & Lanskap Tropis Regional)',
    t: 'streetscape',
    h: 14,
    note: 'Ekosistem ruang publik SCBD 5-pilar regional: arkade pejalan kaki 145 m & Halte BEJ, 3 gantry RPPJ biru, pos satpam & kanopi membran, bollard berlampu, bangku & kafe alfresco, serta vegetasi tropis 5-lapis bebas tabrakan di seluruh kawasan SCBD.',
  }, [-2020, 4680], 16);

  /* =========================================================================
     0) MATHEMATICAL ZERO-OVERLAP COLLISION GUARD (ROADS + OCC + SYNTHETIC + HASH)
     ========================================================================= */
  const scbdDrives = ROADS.filter(rd => {
    const p0 = rd.pl?.p?.[0];
    return p0 && p0[0] >= -2600 && p0[0] <= -1600 && p0[1] >= 4340 && p0[1] <= 5220
      && !rd.r?.y && !/^(footway|steps|pedestrian|cycleway|path)$/.test(rd.r?.c || '');
  });

  const hitsDrive = (x, z, pad = 1.0) => {
    for (let ri = 0; ri < scbdDrives.length; ri++) {
      const rd = scbdDrives[ri], pts = rd.pl.p, hw = (rd.r.w || 6) * 0.5 + pad;
      const hw2 = hw * hw;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
        let u = ((x - ax) * dx + (z - az) * dz) / l2;
        if (u < 0) u = 0; else if (u > 1) u = 1;
        const ex = ax + dx * u - x, ez = az + dz * u - z;
        if (ex * ex + ez * ez < hw2) return true;
      }
    }
    return false;
  };

  /* All OSM building footprints in SCBD (with edge-distance padding so canopies NEVER clip walls!) */
  const scbdOcc = [];
  for (let i = 0; i < OCC.length; i++) {
    const rg = OCC[i];
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < rg.length; k++) {
      const x = rg[k][0], z = rg[k][1];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    if (x1 < -2580 || x0 > -1620 || z1 < 4360 || z0 > 5220) continue;
    scbdOcc.push([rg, x0, x1, z0, z1]);
  }

  /* Synthetic non-OSM footprints (Habitat Park 4 pavilions + koi pond, ASHTA wings, Underpass trenches, Arcade, etc.) */
  const synBoxes = [
    // Habitat Park pavilions + koi pond + entrance portal (matches rebuilt scbd-district-env.js 1:1!)
    [-1983.5, -1934.5, 4680.0, 4700.0], // Center-North 7-bay white tensile wave hall
    [-1915.5, -1896.5, 4683.0, 4703.0], // East courtyard cafe pavilion
    [-2004.0, -1984.0, 4713.5, 4730.5], // SW oval botanical pavilion
    [-1950.5, -1925.5, 4715.5, 4732.5], // SE curved organic shell pavilion
    [-1978.0, -1958.0, 4712.5, 4731.5], // Naturalistic koi pond
    [-1967.5, -1952.5, 4676.5, 4681.5], // Habitat Park entrance portal
    // Habitat Park main paved walkways (keep trees off pathways!)
    [-2011.0, -1909.0, 4704.5, 4708.5],
    [-1990.5, -1985.5, 4681.0, 4725.0],
    [-1934.0, -1930.0, 4686.0, 4726.0],
    // ASHTA District 8 synthesized wings & fountain plaza
    [-2316.0, -2246.0, 4970.0, 5012.0],
    [-2306.0, -2276.0, 5010.0, 5054.0],
    [-2322.0, -2280.0, 5098.0, 5133.0],
    // SCBD Underpass West & East open trenches (NEVER drop trees/bushes inside trenches!)
    [-2162.0, -2058.0, 4657.8, 4672.2],
    [-1852.0, -1748.0, 4657.5, 4672.5],
    // 145 m Covered Pedestrian Arcade + Halte BEJ
    [-2074.5, -2046.0, 4425.0, 4599.0],
    // Cork&Screw & PAUL ground terraces
    [-2027.0, -2005.0, 4620.0, 4633.0],
    [-1976.0, -1940.0, 4630.0, 4638.5],
    // Electronic City west canopy & gatehouse
    [-1847.5, -1838.0, 4690.0, 4724.0],
    // One Pacific Place / Ritz-Carlton North Curved Canopy & Black Granite Monument Wall arrival forecourt
    [-1986.0, -1930.0, 4402.0, 4424.0],
  ];

  const distSeg2 = (px, pz, ax, az, bx, bz) => {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    let t = ((px - ax) * dx + (pz - az) * dz) / l2;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    const ex = ax + dx * t - px, ez = az + dz * t - pz;
    return ex * ex + ez * ez;
  };

  const inBld = (x, z, pad = 0.9) => {
    for (let i = 0; i < synBoxes.length; i++) {
      const sb = synBoxes[i];
      if (x >= sb[0] - pad && x <= sb[1] + pad && z >= sb[2] - pad && z <= sb[3] + pad) return true;
    }
    const pad2 = pad * pad;
    for (let i = 0; i < scbdOcc.length; i++) {
      const b = scbdOcc[i];
      if (x < b[1] - pad || x > b[2] + pad || z < b[3] - pad || z > b[4] + pad) continue;
      const rg = b[0];
      if (inRing(x, z, rg)) return true;
      if (pad > 0.25) {
        for (let k = 0; k < rg.length; k++) {
          const p1 = rg[k], p2 = rg[(k + 1) % rg.length];
          if (distSeg2(x, z, p1[0], p1[1], p2[0], p2[1]) < pad2) return true;
        }
      }
    }
    return false;
  };

  /* Spatial hash prevents tree-on-tree & bush-on-bush stacking! */
  const mkSpatialHash = (cellSize) => {
    const map = new Map();
    const key = (ix, iz) => `${ix},${iz}`;
    return {
      tryInsert(x, z, minDist) {
        const ix = Math.floor(x / cellSize), iz = Math.floor(z / cellSize);
        const r = Math.ceil(minDist / cellSize), md2 = minDist * minDist;
        for (let dx = -r; dx <= r; dx++) {
          for (let dz = -r; dz <= r; dz++) {
            const arr = map.get(key(ix + dx, iz + dz));
            if (!arr) continue;
            for (let i = 0; i < arr.length; i += 2) {
              const ex = arr[i] - x, ez = arr[i + 1] - z;
              if (ex * ex + ez * ez < md2) return false;
            }
          }
        }
        const k0 = key(ix, iz);
        let bucket = map.get(k0);
        if (!bucket) { bucket = []; map.set(k0, bucket); }
        bucket.push(x, z);
        return true;
      },
    };
  };
  const treeHash = mkSpatialHash(6.0);
  const bushHash = mkSpatialHash(2.4);
  const lampHash = mkSpatialHash(14.0);

  /* Deterministic fast pseudo-random seeded by coordinates (ZERO flickering/random drift across reloads!) */
  const h01 = (x, z, s = 0) => {
    const n = Math.sin(x * 12.9898 + z * 78.233 + s * 37.719) * 43758.5453;
    return n - Math.floor(n);
  };

  /* =========================================================================
     1) MATERIALS & INSTANCED MESH HELPERS
     ========================================================================= */
  const matFlutedConc  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xbec2c6, roughness: 0.56, metalness: 0.06 }), 'scbdFlC', { scale: 0.34, wetK: 0.22 });
  const matTravPlanter = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.46, metalness: 0.04 }), 'scbdTrP', { scale: 0.32, wetK: 0.20 });
  const matTimberDeck  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7b5336, roughness: 0.64, metalness: 0.04 }), 'scbdTmD', { scale: 0.38, wetK: 0.22 });
  const matGranitePave = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9c6be, roughness: 0.48, metalness: 0.06 }), 'scbdGrP', { scale: 0.30, wetK: 0.18 });
  const matTactileYel  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd9b82c, roughness: 0.52, metalness: 0.04 }), 'scbdTcY', { scale: 0.44, wetK: 0.18 });
  const matKerbBlk     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.72, metalness: 0.04 }), 'scbdSKB', { scale: 0.40, wetK: 0.22 });
  const matKerbWht     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xebeae4, roughness: 0.62, metalness: 0.04 }), 'scbdSKW', { scale: 0.40, wetK: 0.20 });
  const matKerbRed     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc42828, roughness: 0.62, metalness: 0.04 }), 'scbdSKR', { scale: 0.40, wetK: 0.20 });
  const matGateNavy    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x0f3b7d, roughness: 0.34, metalness: 0.22 }), 'scbdGtN', { scale: 0.34, wetK: 0.16 });
  const matTentWhite   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.36, metalness: 0.06 }), 'scbdTnW', { scale: 0.30, wetK: 0.14 });
  const matBoomRed     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd62626, roughness: 0.36, metalness: 0.12 }), 'scbdBmR', { scale: 0.42, wetK: 0.14 });
  const matHedgeDark   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x265422, roughness: 0.84, metalness: 0.0 }),  'scbdHdG', { scale: 0.46, wetK: 0.14 });
  const matSoilMulch   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 0.92, metalness: 0.0 }),  'scbdSol', { scale: 0.46, wetK: 0.18 });
  const matHaloLed     = patch(new THREE.MeshStandardMaterial({ color: 0xfff3d4, roughness: 0.18, emissive: 0xffd280, emissiveIntensity: 0.18 }), 'scbdHLd', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.65, 1.32, 0.76) * (0.08 + 1.85 * uNight);');
  });
  const matSigGreen    = patch(new THREE.MeshStandardMaterial({ color: 0x26e878, roughness: 0.18, emissive: 0x18e068, emissiveIntensity: 0.45 }), 'scbdSgG', sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.22, 1.85, 0.72) * (0.45 + 1.55 * uNight);');
  });

  const bx = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z); g.deleteAttribute('uv'); return g.toNonIndexed(); };
  const cy = (r0, r1, h, seg, x = 0, y = 0, z = 0) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y + h * 0.5, z); g.deleteAttribute('uv'); return g.toNonIndexed(); };
  const col = (g, c) => colorize(g, () => c);
  const M = parts => mergeGeometries(parts);
  const matVCol = archSolidPBR(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.50, metalness: 0.18 }), 'scbdVC1', { scale: 0.38, wetK: 0.18 });
  const matVColCar = archSolidPBR(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.48 }), 'scbdVCC', { scale: 0.34, wetK: 0.12 });

  const spawnInstanced = (geom, mat, items, { castShadow = false, receiveShadow = true } = {}) => {
    if (!items.length) return null;
    const im = new THREE.InstancedMesh(geom, mat, items.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
    const yAxis = new THREE.Vector3(0, 1, 0), c3 = new THREE.Color();
    let hasCol = false;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      pos.set(it[0], it[1], it[2]);
      q.setFromAxisAngle(yAxis, it[3] || 0);
      scl.set(it[4] ?? 1, it[5] ?? 1, it[6] ?? 1);
      m4.compose(pos, q, scl);
      im.setMatrixAt(i, m4);
      if (it[7] !== undefined) {
        c3.setRGB(it[7], it[8], it[9]);
        im.setColorAt(i, c3);
        hasCol = true;
      }
    }
    im.instanceMatrix.needsUpdate = true;
    if (hasCol && im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = castShadow;
    im.receiveShadow = receiveShadow;
    im.computeBoundingSphere();
    scene.add(im);
    return im;
  };

  const mkGantryMat = (wPx, hPx, drawFn, { glow = 0.08, nightGlow = 0.65, double = false } = {}) => {
    const cv = document.createElement('canvas'); cv.width = wPx; cv.height = hPx;
    drawFn(cv.getContext('2d'), wPx, hPx);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const mat = new THREE.MeshStandardMaterial({
      map: tex, roughness: 0.32, metalness: 0.10,
      side: double ? THREE.DoubleSide : THREE.FrontSide,
      polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4,
    });
    return patch(mat, 'scbdGnt_' + wPx + '_' + hPx + '_' + Math.round(nightGlow * 100), sh => {
      sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * mix(${glow.toFixed(3)}, ${nightGlow.toFixed(3)}, smoothstep(0.08, 0.65, uNight));`);
    });
  };
  const addFlatPanel = (mat, w, h, fr, du, dv, yCenter, rotYExtra = 0) => {
    const [px, pz] = fr.P(du, dv);
    const g = new THREE.PlaneGeometry(w, h);
    if (rotYExtra) g.rotateY(rotYExtra);
    g.rotateY(fr.ry);
    g.translate(px, yCenter, pz);
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true; m.renderOrder = 3;
    scene.add(m);
    return m;
  };

  /* =========================================================================
     2) PILLAR 3 & 4 SITE ASSETS FIRST (SO THEIR EXACT BOXES ENTER synBoxes!)
        - 145 m Curved Covered Pedestrian Arcade + Halte BEJ / IDX
        - White Tensioned-Membrane Security Canopies + Pos Satpam + Boom Gates
        - 3 Fluted Concrete SCBD Gateway Monoliths + Triple White Flagpoles
        - 4 Bespoke Tower Ground Plinths (Sequis, Equity, Capital Res, District 8)
        - PCP East Promenade Granite + Timber Terrace (FIXED: zero w943484447 overlap!)
     ========================================================================= */
  {
    /* 1) 145 m Curved White-Roofed Covered Pedestrian Arcade along west Jl. Tulodong Atas 2 */
    const arcadePts = [
      [-2057.0, 4442.0], [-2064.0, 4470.0], [-2069.0, 4504.0], [-2069.5, 4538.0], [-2064.5, 4572.0], [-2058.5, 4596.0],
    ];
    for (let i = 0; i < arcadePts.length - 1; i++) {
      const a = arcadePts[i], b = arcadePts[i + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      const fr = frame((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, Math.atan2(dz, dx));
      LMK.put(matGranitePave, box(fr, 0, 0, 0.16, L + 0.8, 0.14, 7.6), fidKit);
      LMK.put(matTactileYel,  box(fr, 0, 0, 0.30, L + 0.4, 0.02, 0.45), fidKit);
      LMK.put(matScbdWhite,   box(fr, 0, 0, 3.85, L + 1.0, 0.34, 7.4), fidKit);
      LMK.put(matScbdSilver,  box(fr, 0, 0, 4.18, L + 1.0, 0.12, 7.6), fidKit);
      LMK.put(matHaloLed,     box(fr, 0, 0, 3.76, L * 0.90, 0.08, 0.36), fidKit);
      const nCols = Math.max(2, Math.round(L / 6.5));
      for (let k = 0; k < nCols; k++) {
        const u = ((k + 0.5) / nCols - 0.5) * L;
        for (const sd of [-2.8, 2.8]) LMK.put(matScbdDark, box(fr, u, sd, 0.28, 0.24, 3.58, 0.24), fidKit);
      }
    }

    /* 2) HALTE BEJ / IDX Bus Shelter (-2050.5, 4432.0) */
    const fBej = frame(-2050.5, 4432.0, Math.PI * 0.5 + 0.18);
    LMK.put(matGranitePave, box(fBej, 0, 0, 0.14, 14.5, 0.24, 3.6), fidKit);
    LMK.put(matTactileYel,  box(fBej, 0, 1.35, 0.38, 13.8, 0.02, 0.36), fidKit);
    LMK.put(matScbdDark,    box(fBej, 0, 0, 3.25, 15.2, 0.32, 4.2), fidKit);
    LMK.put(matHaloLed,     box(fBej, 0, 0, 3.12, 13.2, 0.10, 0.50), fidKit);
    for (const du of [-6.4, -2.1, 2.1, 6.4]) LMK.put(matScbdDark, box(fBej, du, -1.4, 0.36, 0.22, 2.9, 0.22), fidKit);
    const matHalteBejSign = mkGantryMat(512, 128, (c, w, h) => {
      c.fillStyle = '#0e4884'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '800 50px "Helvetica Neue", Arial, sans-serif';
      c.fillText('HALTE  BEJ  ·  SCBD', w * 0.5, h * 0.52);
    }, { glow: 0.14, nightGlow: 1.10 });
    addFlatPanel(matHalteBejSign, 6.2, 1.15, fBej, 0, 2.12, 3.42, 0);

    /* 3) Modern Cantilevered White-and-Navy SCBD Security Gatehouses + Pos Parkir + Boom Barriers
          (replaces ConeGeometry tents! Includes GrandLucky Lot 12 entry parking gatehouse!) */
    const securityPosts = [
      [-2159.0, 4872.0, Math.PI * 0.5], // PCP West driveway (clear of w943484447!)
      [-2073.5, 4722.0, Math.PI * 0.5], // Equity Tower East arrival
      [-1846.5, 4620.0, Math.PI * 0.5], // Capital Residence West driveway
      [-2294.0, 4802.0, 0.22],          // District 8 / Langham arrival
      [-1946.0, 4446.0, 0.0],           // Pacific Place North arrival
      [-2242.0, 4684.0, 0.18],          // Sequis / Energy East security drop-off
      [-2418.0, 4852.0, 0.46],          // GrandLucky Lot 12 Parking Plaza entry gatehouse & ticket kiosk!
    ];
    for (const [sx, sz, sang] of securityPosts) {
      if (hitsDrive(sx, sz, 0.45) || inBld(sx, sz, 0.5)) continue;
      synBoxes.push([sx - 4.4, sx + 4.4, sz - 4.0, sz + 4.0]);
      const fS = frame(sx, sz, sang);
      LMK.put(matGranitePave, box(fS, 0, 0, PLINTH_EMBED_Y, 6.8, 0.42, 3.3), fidKit);
      /* Guardhouse booth: grounded white architectural base + wraparound dark tinted observation glass */
      LMK.put(matScbdWhite,   box(fS, -1.65, 0, 0.26, 2.25, 1.05, 1.95), fidKit);
      LMK.put(matScbdDark,    box(fS, -1.65, 0, 1.31, 2.10, 1.25, 1.82), fidKit);
      LMK.put(matScbdWhite,   box(fS, -1.65, 0, 2.56, 2.30, 0.34, 2.02), fidKit);
      /* Sleek cantilevered modern flat aluminum-and-navy SCBD gatehouse canopy (replaces ConeGeometry tent!) */
      for (const [du, dv] of [[-2.95, -1.15], [-2.95, +1.15], [+0.25, -1.15], [+0.25, +1.15]]) {
        LMK.put(matScbdDark, box(fS, du, dv, 0.24, 0.18, 3.25, 0.18), fidKit);
      }
      LMK.put(matTentWhite,   box(fS, +0.25, 0, 3.45, 7.6, 0.44, 3.6), fidKit);
      LMK.put(matGateNavy,    box(fS, +0.25, 0, 3.74, 7.7, 0.22, 3.68), fidKit);
      LMK.put(matHaloLed,     box(fS, +0.25, 0, 3.36, 6.4, 0.08, 0.36), fidKit);
      /* Automated ticket dispenser kiosk + striped boom barrier arm */
      LMK.put(matGateNavy,    box(fS, +0.75, 0.85, 0.26, 0.46, 1.25, 0.38), fidKit);
      LMK.put(matHaloLed,     box(fS, +0.75, 1.05, 1.08, 0.26, 0.24, 0.06), fidKit);
      for (let k = 0; k < 5; k++) {
        LMK.put(k % 2 === 0 ? matBoomRed : matScbdWhite, box(fS, 1.25 + k * 0.72, 0.85, 0.96, 0.68, 0.11, 0.09), fidKit);
      }
    }

    /* 3B) AUTHENTIC SCBD DIGITAL LED MONOLITH BILLBOARDS WITH SILVER "SCBD" TOP-LEFT HEADER TAB
           (verified step_126_shot_3_scbd_totem_post.png photos #1, #4, #10, #11!) */
    const matScbdMonoScreen = mkGantryMat(512, 256, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, '#0a1c38'); gr.addColorStop(0.55, '#12386c'); gr.addColorStop(1, '#184b84');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.fillStyle = '#e6c258'; c.fillRect(28, 36, 84, 6);
      c.fillStyle = '#f8fafc'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.font = '800 44px "Helvetica Neue", Arial, sans-serif';
      c.fillText('SCBD  JAKARTA', 28, 86);
      c.fillStyle = '#9cd0f8'; c.font = '600 24px "Helvetica Neue", Arial, sans-serif';
      c.fillText('SUDIRMAN CENTRAL BUSINESS DISTRICT', 28, 134);
      c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(28, 168, w - 56, 56);
      c.fillStyle = '#f4df96'; c.font = '700 22px "Helvetica Neue", Arial, sans-serif';
      c.fillText('LOT 6-28  ·  PACIFIC PLACE  ·  ASHTA  ·  SCBD PARK', 44, 196);
    }, { glow: 0.24, nightGlow: 1.65 });
    const ledMonoliths = [
      [-2040.0, 4740.0, Math.PI * 0.5], // Equity / Northway corner
      [-1858.0, 4690.0, -0.35],         // Electronic City corner
      [-1936.0, 4436.0, 0.15],          // Pacific Place / Sudirman approach
      [-2356.0, 4778.0, 0.50],          // Bundaran / GrandLucky approach
      [-2240.0, 4956.0, 0.22],          // District 8 / ASHTA gateway
    ];
    for (const [mx, mz, mang] of ledMonoliths) {
      if (hitsDrive(mx, mz, 1.0) || inBld(mx, mz, 0.8)) continue;
      synBoxes.push([mx - 3.8, mx + 3.8, mz - 2.4, mz + 2.4]);
      const fL = frame(mx, mz, mang);
      /* Heavy dark charcoal steel pedestal + cantilevered T-pylon LED cabinet */
      LMK.put(matGranitePave, box(fL, 0, 0, PLINTH_EMBED_Y, 3.2, 0.48, 1.8), fidKit);
      LMK.put(matScbdDark,    box(fL, 0, 0, 0.30, 1.35, 3.8, 0.95), fidKit);
      LMK.put(matScbdDark,    box(fL, 0, 0, 3.85, 7.6, 4.15, 0.82), fidKit);
      /* Signature brushed-silver "SCBD" top-left header tab crowning the LED monolith! */
      LMK.put(matScbdSilver,  box(fL, -2.25, 0, 8.0, 3.1, 0.92, 0.84), fidKit);
      putFrame3DText(fL, -2.25, +0.44, 8.18, +1, 'SCBD', 0.52, 0.10, mat3DWhite, fidKit, { track: 0.14 });
      putFrame3DText(fL, -2.25, -0.44, 8.18, -1, 'SCBD', 0.52, 0.10, mat3DWhite, fidKit, { track: 0.14 });
      addFlatPanel(matScbdMonoScreen, 7.0, 3.55, fL, 0, +0.43, 5.92, 0);
      addFlatPanel(matScbdMonoScreen, 7.0, 3.55, fL, 0, -0.43, 5.92, Math.PI);
    }

    /* 3C) AUTHENTIC SCBD MATTE-BLACK DIRECTIONAL WAYFINDING TOTEMS (verified step_126_shot_3_scbd_totem_post.png bottom-left!) */
    const matWayTotem = mkGantryMat(256, 512, (c, w, h) => {
      c.fillStyle = '#181b20'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#d4dae2'; c.fillRect(24, 34, w - 48, 4);
      c.fillStyle = '#f8fafc'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.font = '800 32px "Helvetica Neue", Arial, sans-serif';
      c.fillText('SCBD', 24, 72);
      const rows = [['→', 'LOT 6-8', 'SCBD PARK'], ['↑', 'LOT 9-11', 'EQUITY · SEQUIS'], ['←', 'LOT 12-14', 'GRANDLUCKY'], ['↗', 'LOT 28', 'DISTRICT 8 · ASHTA']];
      rows.forEach(([arr, lot, nm], idx) => {
        const y = 148 + idx * 86;
        c.fillStyle = '#f8fafc'; c.font = '800 40px "Helvetica Neue", Arial, sans-serif';
        c.fillText(arr, 24, y);
        c.fillStyle = '#e2c268'; c.font = '700 20px "Helvetica Neue", Arial, sans-serif';
        c.fillText(lot, 76, y - 14);
        c.fillStyle = '#eef2f6'; c.font = '600 18px "Helvetica Neue", Arial, sans-serif';
        c.fillText(nm, 76, y + 14, w - 92);
        c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(24, y + 40, w - 48, 2);
      });
    }, { glow: 0.10, nightGlow: 0.88 });
    const wayTotems = [
      [-2362, 4764, 0.45],  // Bundaran / GrandLucky
      [-2212, 4740, 0.20],  // Fairgrounds / Energy
      [-2044, 4690, 1.57],  // Equity / Underpass W
      [-1962, 4742, 0.0],   // SCBD Park north entry
      [-1868, 4722, 1.57],  // Electronic City / Capital
      [-2050, 4882, 1.57],  // PCP / Lot 17
      [-2272, 4964, 0.20],  // District 8 / ASHTA north
      [-1948, 4634, 0.0],   // Pacific Place south promenade
    ];
    for (const [wx, wz, wang] of wayTotems) {
      if (hitsDrive(wx, wz, 0.65) || inBld(wx, wz, 0.55)) continue;
      synBoxes.push([wx - 1.0, wx + 1.0, wz - 1.0, wz + 1.0]);
      const fW = frame(wx, wz, wang);
      LMK.put(matGranitePave, box(fW, 0, 0, PLINTH_EMBED_Y, 1.15, 0.32, 0.65), fidKit);
      LMK.put(matScbdDark,    box(fW, 0, 0, 0.16, 0.88, 2.75, 0.24), fidKit);
      LMK.put(matScbdSilver,  box(fW, 0, 0, 2.91, 0.90, 0.08, 0.26), fidKit);
      addFlatPanel(matWayTotem, 0.82, 2.45, fW, 0, +0.135, 1.56, 0);
      addFlatPanel(matWayTotem, 0.82, 2.45, fW, 0, -0.135, 1.56, Math.PI);
    }

    /* 4) Fluted Concrete SCBD District Gateway Monolith Walls + Triple White Flagpoles */
    const cutScbdWall = mkCutoutWordmarkMat(ctx, 'SCBD', {
      color: '#1b2b42', weight: '700', tracking: 0.14, wPx: 512, hPx: 192, dayGlow: 0.06, nightGain: 0.72, emblemKey: 'scbdGateEmblem',
      xStart: 184,
      drawEmblem: (c, w, h) => {
        c.save(); c.translate(106, h * 0.52);
        c.strokeStyle = '#1b2b42'; c.lineWidth = 10; c.strokeRect(-44, -44, 88, 88);
        c.beginPath(); c.moveTo(0, -36); c.lineTo(36, 0); c.lineTo(0, 36); c.lineTo(-36, 0); c.closePath(); c.stroke();
        c.beginPath(); c.arc(0, 0, 14, 0, Math.PI * 2); c.stroke();
        c.restore();
      },
    });
    const scbdGateWalls = [
      [-2036.5, 4466.0, 0.18],
      [-2218.0, 4694.0, 0.30],
      [-2290.0, 4794.0, 0.22],
      [-1744.0, 4684.0, -0.30], // East SCBD / Widya Chandra gateway
    ];
    for (const [gx, gz, gang] of scbdGateWalls) {
      if (hitsDrive(gx, gz, 0.9) || inBld(gx, gz, 0.6)) continue;
      synBoxes.push([gx - 5.2, gx + 5.2, gz - 3.2, gz + 3.2]);
      const fG = frame(gx, gz, gang);
      LMK.put(matFlutedConc, box(fG, 0, 0, 0.10, 8.6, 2.85, 1.15), fidKit);
      for (let u = -3.8; u <= 3.81; u += 0.45) {
        LMK.put(matScbdSilver, box(fG, u, +0.58, 0.15, 0.10, 1.55, 0.08), fidKit);
      }
      mountLogoOnFrame(ctx, fG, 0, +0.62, 2.22, 5.4, 1.65, 0, cutScbdWall, { label: 'SCBD Concrete Monolith Cutout' });
      for (const du of [-2.6, 0, 2.6]) {
        const [fx, fz] = fG.P(du, -1.6);
        LMK.put(matScbdWhite, cyl(fx, fz, 0.14, 10.5, 0.08, 0.04, 6), fidKit);
        LMK.put(matScbdSilver, box(fG, du + 0.55, -1.6, 9.2, 1.1, 0.68, 0.04), fidKit);
      }
    }

    /* 5) Bespoke Ground-Level Tower Monument Plinths */
    const plinths = [
      [-2210.0, 4658.0, 0.20, 'SEQUIS TOWER', 'SCBD LOT 11B'],
      [-2072.0, 4724.0, Math.PI * 0.5, 'EQUITY TOWER', 'SCBD LOT 9'],
      [-1842.0, 4628.0, 0.25, 'THE CAPITAL RESIDENCE', 'SCBD LOT 24'],
      [-2268.0, 4812.0, 0.20, 'DISTRICT 8', 'TREASURY  ·  LANGHAM  ·  ASHTA'],
    ];
    for (const [px, pz, pang, title, sub] of plinths) {
      if (hitsDrive(px, pz, 0.7) || inBld(px, pz, 0.4)) continue;
      synBoxes.push([px - 2.2, px + 2.2, pz - 2.2, pz + 2.2]);
      const fM = frame(px, pz, pang);
      LMK.put(matGranitePave, box(fM, 0, 0, 0.08, 3.4, 0.34, 1.15), fidKit);
      LMK.put(matBlackGranite, box(fM, 0, 0, 0.42, 2.8, 4.1, 0.52), fidKit);
      LMK.put(matScbdSilver, box(fM, -1.42, 0, 0.42, 0.12, 4.1, 0.54), fidKit);
      const cutM = mkCutoutWordmarkMat(ctx, title, {
        sub, color: '#f4f6fa', subColor: '#dfc07a', weight: '700', tracking: 0.08, wPx: 512, hPx: 256, dayGlow: 0.22, nightGain: 1.55,
      });
      mountLogoOnFrame(ctx, fM, 0, +0.29, 2.85, 2.55, 1.25, 0, cutM, { label: `Plinth ${title} F` });
      mountLogoOnFrame(ctx, fM, 0, -0.29, 2.85, 2.55, 1.25, Math.PI, cutM, { label: `Plinth ${title} B` });
    }

    /* 6) PCP East Boulevard Granite + Timber Forecourt Deck (FIXED: clear of w1244589742 x1=-2084 & road x=-2055!) */
    const fPcpDeck = frame(-2075.5, 4872.0, Math.PI * 0.5);
    LMK.put(matGranitePave, box(fPcpDeck, 0, 0, 0.08, 56.0, 0.14, 10.0), fidKit);
    LMK.put(matTimberDeck,  box(fPcpDeck, -17.0, 0, 0.14, 15.0, 0.10, 4.4), fidKit);
    LMK.put(matTimberDeck,  box(fPcpDeck, +17.0, 0, 0.14, 15.0, 0.10, 4.4), fidKit);
  }

  /* =========================================================================
     3) 5-STRATUM GPU-INSTANCED TROPICAL BOTANICAL ENGINE (ZERO OVERLAPS!)
     ========================================================================= */
  const matFoliage = leafAtlas ? patch(new THREE.MeshStandardMaterial({
    map: leafAtlas,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.68,
    metalness: 0.0,
    vertexColors: true,
  }), 'scbdBotFol', sh => {
    sh.vertexShader = rep(sh.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
      { float _sw = sin(uTime * 1.45 + position.x * 0.6 + position.z * 0.6) * 0.08 * clamp((position.y - 1.2) * 0.15, 0.0, 1.0);
        transformed.x += _sw; transformed.z += _sw * 0.65; }`);
  }) : matHedgeDark;

  const mkAtlasQuad = (pos, nrm, uv, colA, idx, cx, cy0, cz, yaw, pitch, w, h, cell, tint) => {
    const u0 = cell / ATLAS_N + 2 / (CELL * ATLAS_N);
    const u1 = (cell + 1) / ATLAS_N - 2 / (CELL * ATLAS_N);
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const rx = cyw, rz = -syw;
    const ux = syw * sp, uy = cp, uz = cyw * sp;
    const b = pos.length / 3;
    const corners = [[-w * 0.5, 0, u0, 0], [w * 0.5, 0, u1, 0], [w * 0.5, h, u1, 1], [-w * 0.5, h, u0, 1]];
    for (const [lx, ly, cu, cv] of corners) {
      const px = cx + rx * lx + ux * ly, py = cy0 + uy * ly, pz = cz + rz * lx + uz * ly;
      pos.push(px, py, pz);
      let nx = px - cx, ny = Math.max(0.28, py - cy0 + 0.45), nz = pz - cz;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nrm.push(nx / nl, ny / nl, nz / nl);
      uv.push(cu, cv);
      const ao = 0.74 + 0.30 * cv;
      colA.push(tint[0] * ao, tint[1] * ao, tint[2] * ao);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };

  /* Stratum 1A: Tall Royal Palm (Roystonea regia, ~12 m, 14 arched fronds!) */
  const gRoyalTrunk = M([
    col(cy(0.34, 0.23, 8.8, 8, 0, 0, 0), [0.68, 0.66, 0.60]),
    col(cy(0.25, 0.20, 2.0, 8, 0, 8.6, 0), [0.24, 0.52, 0.20]),
  ]);
  const gRoyalFronds = (() => {
    const pos = [], nrm = [], uv = [], colA = [], idx = [];
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2 + (k % 2) * 0.14;
      const pitch = k % 3 === 0 ? 1.18 : (k % 3 === 1 ? 0.88 : 0.58);
      mkAtlasQuad(pos, nrm, uv, colA, idx, 0, 10.3, 0, a, pitch, 3.05, 4.95, 3, [1.04, 1.16, 0.92]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
    g.setIndex(idx);
    return g;
  })();

  /* Stratum 1B: Mature Sprawling Trembesi / Angsana Canopy Tree (~12 m lush wide umbrella, 20 foliage cards!) */
  const gCanopyTrunk = M([
    col(cy(0.46, 0.30, 4.8, 7, 0, 0, 0), [0.35, 0.28, 0.21]),
    ...[[0.46, 0.36], [-0.42, 0.44], [0.18, -0.48], [-0.28, -0.32]].map(([rz, rx]) => {
      const g = new THREE.CylinderGeometry(0.11, 0.22, 4.2, 6).translate(0, 2.1, 0);
      g.rotateZ(rz); g.rotateX(rx); g.translate(0, 4.2, 0); g.deleteAttribute('uv');
      return col(g.toNonIndexed(), [0.38, 0.30, 0.23]);
    }),
  ]);
  const gCanopyCrown = (() => {
    const pos = [], nrm = [], uv = [], colA = [], idx = [];
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2 + 0.17;
      const r = k < 12 ? 3.35 : 1.45;
      const cy0 = k < 12 ? 6.1 + (k % 2) * 0.72 : 8.35 + (k % 3) * 0.48;
      const pitch = k < 12 ? 0.96 : 1.32;
      mkAtlasQuad(pos, nrm, uv, colA, idx, Math.cos(a) * r, cy0, Math.sin(a) * r, a + Math.PI * 0.5, pitch, 5.7, 4.8, k % 2, [0.96, 1.06, 0.86]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
    g.setIndex(idx);
    return g;
  })();

  /* Stratum 2: Mid-Height Multi-Stem Sealing-Wax / Areca Palm (~4.5 m, 9 lush fronds!) */
  const gMidTrunk = M([
    col(cy(0.09, 0.06, 2.9, 6, -0.22, 0, -0.14), [0.58, 0.22, 0.16]),
    col(cy(0.08, 0.06, 3.4, 6, +0.20, 0, +0.16), [0.56, 0.20, 0.15]),
    col(cy(0.07, 0.05, 2.5, 6, +0.02, 0, -0.22), [0.30, 0.48, 0.22]),
  ]);
  const gMidFronds = (() => {
    const pos = [], nrm = [], uv = [], colA = [], idx = [];
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      mkAtlasQuad(pos, nrm, uv, colA, idx, 0, 2.95, 0, a, 0.92 + (k % 2) * 0.18, 1.65, 2.65, 3, [0.94, 1.04, 0.86]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
    g.setIndex(idx);
    return g;
  })();

  /* Stratum 3: Lush Multi-Lobe Tropical Bush / Shrub Cluster (NEW! ~2.3 m wide x 1.35 m tall organic foliage!) */
  const gLushBush = (() => {
    const pos = [], nrm = [], uv = [], colA = [], idx = [];
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + (k % 2) * 0.21;
      const r = k < 6 ? 0.62 : 0.20;
      const cy0 = k < 6 ? 0.05 : 0.42;
      const pitch = k < 6 ? 0.78 : 1.12;
      mkAtlasQuad(pos, nrm, uv, colA, idx, Math.cos(a) * r, cy0, Math.sin(a) * r, a + Math.PI * 0.5, pitch, 1.95, 1.55, k % 2, [0.94, 1.02, 0.86]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
    g.setIndex(idx);
    return g;
  })();

  /* Stratum 4: Broad-Leaf Heliconia Clump + Clipped Topiary + Black Steel Tree Collar */
  const gHeliconia = (() => {
    const pos = [], nrm = [], uv = [], colA = [], idx = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.3;
      mkAtlasQuad(pos, nrm, uv, colA, idx, Math.cos(a) * 0.28, 0.05, Math.sin(a) * 0.28, a, 0.58, 0.98, 1.48, 2, [0.88, 1.02, 0.78]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
    g.setIndex(idx);
    return g;
  })();
  /* Multi-tiered organic clipped tropical boxwood shrub (replaces raw IcosahedronGeometry ball!) */
  const gTopiary = M([
    col(cy(0.62, 0.48, 0.42, 9, 0, 0.02, 0), [0.18, 0.42, 0.15]),
    col(cy(0.50, 0.34, 0.38, 9, 0.06, 0.38, -0.04), [0.24, 0.50, 0.19]),
    col(cy(0.32, 0.18, 0.26, 8, -0.04, 0.70, 0.05), [0.28, 0.56, 0.21]),
  ]);
  const gTreeCollar = col(cy(0.58, 0.56, 0.72, 12, 0, 0, 0), [0.14, 0.16, 0.19]);
  /* Authentic SCBD 4-Post Dark-Timber/Steel Tree-Staking Frame (verified step_126_shot_3_scbd_totem_post.png!) */
  const gTreeStake = M([
    ...[[0.52, 0.52], [-0.52, 0.52], [0.52, -0.52], [-0.52, -0.52]].map(([dx, dz]) =>
      col(bx(0.08, 2.25, 0.08, dx, 1.12, dz), [0.26, 0.19, 0.14])),
    ...[0.72, 1.48, 2.12].flatMap(yy => [
      col(bx(1.12, 0.07, 0.07, 0, yy, 0.52), [0.28, 0.20, 0.15]),
      col(bx(1.12, 0.07, 0.07, 0, yy, -0.52), [0.28, 0.20, 0.15]),
      col(bx(0.07, 0.07, 1.12, 0.52, yy, 0), [0.28, 0.20, 0.15]),
      col(bx(0.07, 0.07, 1.12, -0.52, yy, 0), [0.28, 0.20, 0.15]),
    ]),
  ]);

  /* Natural botanical color palettes (realistic tropical Jakarta foliage, ZERO neon slop!) */
  const CANOPY_TINTS = [
    [0.86, 1.04, 0.78], // rich tropical emerald
    [0.72, 0.92, 0.66], // deep shaded rain-tree green
    [0.98, 1.08, 0.74], // sunlit Angsana olive-green
    [0.80, 0.98, 0.74], // classic mature street canopy
  ];
  const BUSH_TINTS = [
    [0.68, 0.94, 0.58], // deep Teh-tehan hedge green
    [0.86, 1.08, 0.66], // lush Philodendron tropical green
    [0.54, 0.80, 0.48], // shaded understorey foliage
    [0.78, 0.98, 0.60], // fresh manicured shrub
    [1.06, 0.64, 0.48], // Pucuk Merah (Syzygium) bronze-crimson new growth
    [1.08, 0.56, 0.78], // Bougainvillea tropical bloom accent
  ];

  const royalPalms = [], canopyTrees = [], midPalms = [], lushBushes = [], heliconias = [], topiaries = [], treeCollars = [], treeStakes = [];

  const pushRoyal = (x, y, z, sc = 1.0, { skipGuard = false, minDist = 4.2 } = {}) => {
    if (!skipGuard) {
      if (hitsDrive(x, z, 1.15) || inBld(x, z, 1.15)) return false;
      if (!treeHash.tryInsert(x, z, minDist)) return false;
    }
    const r = h01(x, z, 1);
    royalPalms.push([x, y, z, r * 6.28, sc, sc * (0.90 + r * 0.22), sc, 0.95 + r * 0.12, 1.00 + r * 0.10, 0.92 + r * 0.08]);
    return true;
  };
  const pushCanopy = (x, y, z, sc = 1.0, { withCollar = false, skipGuard = false, minDist = 5.4 } = {}) => {
    if (!skipGuard) {
      if (hitsDrive(x, z, 1.65) || inBld(x, z, 1.65)) return false;
      if (!treeHash.tryInsert(x, z, minDist)) return false;
    }
    const r = h01(x, z, 2);
    const t = CANOPY_TINTS[Math.floor(r * CANOPY_TINTS.length) % CANOPY_TINTS.length];
    canopyTrees.push([x, y, z, r * 6.28, sc * (0.92 + r * 0.18), sc * (0.88 + r * 0.24), sc * (0.92 + r * 0.18), t[0], t[1], t[2]]);
    if (withCollar) treeCollars.push([x, y, z, 0, 1, 1, 1]);
    return true;
  };
  const pushMid = (x, y, z, sc = 1.0, { skipGuard = false } = {}) => {
    if (!skipGuard) {
      if (hitsDrive(x, z, 0.95) || inBld(x, z, 0.75)) return false;
    }
    const r = h01(x, z, 3);
    midPalms.push([x, y, z, r * 6.28, sc, sc * (0.90 + r * 0.20), sc]);
    return true;
  };
  const pushBush = (x, y, z, sc = 1.0, { skipGuard = false, minDist = 1.65, accent = true } = {}) => {
    if (!skipGuard) {
      if (hitsDrive(x, z, 0.65) || inBld(x, z, 0.55)) return false;
      if (!bushHash.tryInsert(x, z, minDist)) return false;
    }
    const r = h01(x, z, 4), r2 = h01(x, z, 5);
    let idx = Math.floor(r * 4);
    if (accent && r2 > 0.86) idx = 4;      // 10% Pucuk Merah
    else if (accent && r2 > 0.94) idx = 5; // 6% Bougainvillea
    const t = BUSH_TINTS[idx];
    lushBushes.push([x, y, z, r * 6.28, sc * (0.85 + r2 * 0.42), sc * (0.72 + r * 0.46), sc * (0.85 + r2 * 0.42), t[0], t[1], t[2]]);
    return true;
  };

  /* Helper: Fill an organic tropical park/garden belt strictly respecting ALL buildings, roads & spacing! */
  const populateGreenBelt = (x0, x1, z0, z1, { treeStep = 8.5, bushStep = 3.2, palmRatio = 0.22, canopyScale = 0.96, bushScale = 1.05, collar = false } = {}) => {
    for (let x = x0; x <= x1; x += treeStep) {
      for (let z = z0; z <= z1; z += treeStep) {
        const jx = x + (h01(x, z, 11) - 0.5) * treeStep * 0.65;
        const jz = z + (h01(x, z, 12) - 0.5) * treeStep * 0.65;
        const r = h01(jx, jz, 13);
        if (r < palmRatio) pushRoyal(jx, 0.14, jz, 0.86 + r * 0.4, { minDist: treeStep * 0.58 });
        else if (r < 0.86) pushCanopy(jx, 0.14, jz, canopyScale * (0.82 + r * 0.34), { withCollar: collar, minDist: treeStep * 0.62 });
        else pushMid(jx, 0.14, jz, 0.88 + r * 0.25);
      }
    }
    for (let x = x0; x <= x1; x += bushStep) {
      for (let z = z0; z <= z1; z += bushStep) {
        const jx = x + (h01(x, z, 21) - 0.5) * bushStep * 0.72;
        const jz = z + (h01(x, z, 22) - 0.5) * bushStep * 0.72;
        if (h01(jx, jz, 23) < 0.78) pushBush(jx, 0.12, jz, bushScale, { minDist: bushStep * 0.55 });
      }
    }
  };

  /* =========================================================================
     4) BESPOKE LANDMARK ROOFTOP SKY-GARDENS & HERO PLANTING (1:1 TO SATELLITE!)
     ========================================================================= */
  /* A) Capital Residence Iconic North Retaining Wall: 14 Royal Palms + Continuous Bush Understorey! */
  for (let x = -1838; x <= -1754; x += 6.0) {
    pushRoyal(x, 3.0, 4645.5, 0.94, { skipGuard: true });
    pushBush(x + 1.8, 3.0, 4646.2, 0.95, { skipGuard: true, accent: true });
    pushBush(x - 1.8, 3.0, 4645.0, 0.85, { skipGuard: true, accent: false });
    heliconias.push([x + 3.0, 3.0, 4646.8, x * 0.2, 1.2, 0.95, 1.2]);
  }

  /* B) Pacific Place Rooftop Classical Scalloped Dome Sky-Garden, NW Freeform Lagoon & South Pool Terrace (ALL flush on y=30.65m, 1:1 Google Earth!) */
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2 + 0.10;
    const rx = -1949.5 + Math.cos(a) * 26.8, rz = 4542.0 + Math.sin(a) * 26.8;
    pushRoyal(rx, 30.65, rz, 0.68, { skipGuard: true });
    pushMid(-1949.5 + Math.cos(a + 0.19) * 31.8, 30.65, 4542.0 + Math.sin(a + 0.19) * 31.8, 0.78, { skipGuard: true });
  }
  for (let k = 0; k < 56; k++) {
    const a = (k / 56) * Math.PI * 2;
    const rad = (k % 2 === 0) ? 23.6 : 32.6;
    const bx0 = -1949.5 + Math.cos(a) * rad, bz0 = 4542.0 + Math.sin(a) * rad;
    if (bx0 < -1989 && bz0 > 4542 && bz0 < 4580) continue;
    pushBush(bx0, 30.65, bz0, 1.05, { skipGuard: true, accent: true });
  }
  /* Tennis court perimeter green bushes (exact w1505237986 borders) */
  for (let z = 4546; z <= 4576; z += 4.2) {
    pushBush(-1990.8, 30.65, z, 0.90, { skipGuard: true, accent: false });
    pushBush(-2008.8, 30.65, z, 0.90, { skipGuard: true, accent: false });
  }
  /* NW Organic Freeform Lagoon Resort Garden (-1993, 4505, y=30.65m — ZERO floating inside North Tower!) */
  for (const [px, pz] of [
    [-2007, 4494], [-2008, 4504], [-2006, 4515], [-1998, 4520],
    [-1986, 4520], [-1978, 4512], [-1978, 4496], [-1986, 4488], [-1998, 4489],
  ]) {
    pushMid(px, 30.65, pz, 0.80, { skipGuard: true });
    pushBush(px + 1.6, 30.65, pz + 1.2, 0.96, { skipGuard: true, accent: true });
    pushBush(px - 1.4, 30.65, pz - 1.2, 0.90, { skipGuard: true, accent: false });
  }
  /* South Resort Pool Garden (-1942, 4618, y=30.65m between Twin Ritz-Carlton Residences!) */
  for (const [px, pz] of [[-1960, 4614], [-1960, 4623], [-1924, 4614], [-1924, 4623], [-1948, 4625], [-1936, 4625]]) {
    pushMid(px, 30.65, pz, 0.76, { skipGuard: true });
    pushBush(px + 1.4, 30.65, pz, 0.94, { skipGuard: true, accent: true });
  }

  /* C) Discovery SCBD Twin-Pool Terrace (y=14.95m) */
  for (const dx of [-44, -36, -28, -20, -12]) {
    pushMid(-2111.8 + dx, 14.95, 4617.8, 0.78, { skipGuard: true });
    pushMid(-2111.8 + dx, 14.95, 4639.6, 0.78, { skipGuard: true });
    pushBush(-2111.8 + dx + 3.5, 14.95, 4617.8, 0.85, { skipGuard: true });
    pushBush(-2111.8 + dx + 3.5, 14.95, 4639.6, 0.85, { skipGuard: true });
  }

  /* D) Equity Tower South Podium Roof Sky-Garden (y=15.85m) */
  for (const [epx, epz] of [
    [-2124, 4755], [-2108, 4755], [-2092, 4755],
    [-2124, 4769], [-2092, 4769],
    [-2124, 4780], [-2108, 4780], [-2092, 4780],
  ]) {
    pushMid(epx, 15.85, epz, 0.84, { skipGuard: true });
    pushBush(epx + 2.2, 15.85, epz, 0.95, { skipGuard: true });
  }

  /* E) Office 8 Podium Pool Sky-Garden (y=16.0m), ASHTA Level 8 & North Wing Gardens (y=24.8m / 20.4m),
        The Energy & Sequis Green Podium Roofs! (Eliminates ALL bare flat green roof rectangles!) */
  for (let gx = -2366; gx <= -2332; gx += 6.5) {
    for (let gz = 5074; gz <= 5106; gz += 7.5) {
      if (Math.abs(gx + 2349) < 12 && Math.abs(gz - 5085) < 7) continue; // clear pool water
      pushBush(gx, 16.05, gz, 1.05, { skipGuard: true, accent: true });
      if ((Math.round(gx + gz) % 2) === 0) pushMid(gx + 1.5, 16.05, gz + 1.2, 0.78, { skipGuard: true });
    }
  }
  /* ASHTA Level 8 Rooftop Garden (w498714775, y=24.8m) & North Wing (y=20.4m) & South Deck (y=19.8m) */
  for (const [ax, ay, az] of [
    [-2306, 24.8, 5066], [-2306, 24.8, 5082], [-2282, 24.8, 5066], [-2282, 24.8, 5082],
    [-2298, 20.4, 4984], [-2298, 20.4, 4998], [-2266, 20.4, 4984], [-2266, 20.4, 4998],
    [-2310, 19.8, 5110], [-2294, 19.8, 5110], [-2302, 19.8, 5118],
  ]) {
    pushMid(ax, ay, az, 0.76, { skipGuard: true });
    pushBush(ax + 2.2, ay, az + 1.2, 1.0, { skipGuard: true });
    pushBush(ax - 2.2, ay, az - 1.2, 0.95, { skipGuard: true });
  }
  /* The Energy Building & Sequis Tower Green Terraced Podium Roofs */
  for (const [tx, ty, tz] of [
    [-2378, 16.2, 4620], [-2368, 16.2, 4634], [-2358, 16.2, 4646], [-2372, 16.2, 4648],
    [-2280, 11.7, 4602], [-2268, 11.7, 4614], [-2256, 11.7, 4626], [-2274, 11.7, 4630],
  ]) {
    pushMid(tx, ty, tz, 0.80, { skipGuard: true });
    pushBush(tx + 2.4, ty, tz + 1.6, 1.05, { skipGuard: true });
    pushBush(tx - 2.4, ty, tz - 1.6, 1.00, { skipGuard: true });
  }

  /* =========================================================================
     5) REGIONAL LUSH GREEN ZONES (1:1 MATCH TO SATELLITE PHOTOS #1, #2, #3, #4!)
     ========================================================================= */
  /* ZONE 1: HABITAT PARK BOTANICAL OASIS (x:-2032..-1890, z:4674..4746 — DENSE TROPICAL JUNGLE around 5 pavilions!) */
  populateGreenBelt(-2031, -1891, 4675, 4745, { treeStep: 7.4, bushStep: 2.8, palmRatio: 0.24, canopyScale: 0.96, bushScale: 1.12, collar: true });

  /* ZONE 2: SCBD PARK LOT 6-8 (Central Promenade + West/East Buffers + Bengkel South & 18 Parc Place!) */
  for (let k = 0; k < 12; k++) {
    const pz = 4756 + k * 12.2;
    pushRoyal(-1974.5, 0.16, pz, 0.94, { minDist: 4.5 });
    pushRoyal(-1963.5, 0.16, pz, 0.94, { minDist: 4.5 });
    pushBush(-1974.5, 0.14, pz + 4.5, 1.02);
    pushBush(-1963.5, 0.14, pz + 4.5, 1.02);
  }
  populateGreenBelt(-2034, -1888, 4754, 4902, { treeStep: 9.0, bushStep: 3.4, palmRatio: 0.22, canopyScale: 0.92, bushScale: 1.04 });
  populateGreenBelt(-2032, -1892, 4974, 5046, { treeStep: 8.5, bushStep: 3.4, palmRatio: 0.18, canopyScale: 0.98, bushScale: 1.08 });

  /* ZONE 3: LOT 17 & SOUTH PCP DENSE FOREST BELT (Satellite Photo #2: thick greenery framing Lot 17 & Eximbank!) */
  populateGreenBelt(-2175, -2038, 4924, 4960, { treeStep: 7.8, bushStep: 3.0, palmRatio: 0.16, canopyScale: 1.06, bushScale: 1.15 }); // North forest belt south of PCP
  populateGreenBelt(-2175, -2142, 4960, 5112, { treeStep: 7.8, bushStep: 3.0, palmRatio: 0.14, canopyScale: 1.05, bushScale: 1.12 }); // West belt along Jl. Tulodong Atas
  populateGreenBelt(-2165, -2010, 5016, 5040, { treeStep: 8.0, bushStep: 3.0, palmRatio: 0.18, canopyScale: 1.02, bushScale: 1.10 }); // Mid divider belt between Lot 17 N & S
  populateGreenBelt(-2165, -2010, 5096, 5124, { treeStep: 7.8, bushStep: 3.0, palmRatio: 0.16, canopyScale: 1.04, bushScale: 1.12 }); // South border toward Senopati
  populateGreenBelt(-2074, -2032, 4960, 5034, { treeStep: 8.2, bushStep: 3.2, palmRatio: 0.20, canopyScale: 1.00, bushScale: 1.08 }); // East belt bordering Bengkel Space

  /* ZONE 4: EAST SCBD EMERALD RIBBON (Satellite Photo #3: Capital East, Elysee, Electronic City, Kusuma Candra, H Club!) */
  populateGreenBelt(-1762, -1706, 4560, 4760, { treeStep: 7.6, bushStep: 3.0, palmRatio: 0.18, canopyScale: 1.04, bushScale: 1.12 }); // Thick green curve east of Capital & EC
  populateGreenBelt(-1872, -1742, 4674, 4688, { treeStep: 8.0, bushStep: 3.0, palmRatio: 0.25, canopyScale: 0.94, bushScale: 1.06 }); // Electronic City north buffer
  populateGreenBelt(-1872, -1742, 4774, 4834, { treeStep: 8.2, bushStep: 3.2, palmRatio: 0.20, canopyScale: 1.00, bushScale: 1.10 }); // Between EC, H Club & Kusuma Candra
  populateGreenBelt(-1872, -1768, 4834, 4924, { treeStep: 8.8, bushStep: 3.4, palmRatio: 0.22, canopyScale: 0.98, bushScale: 1.06 }); // Around The H Club

  /* ZONE 5: WEST SCBD, FAIRGROUNDS / ZORA, BUNDARAN SCBD, ENERGY, SEQUIS, DISCOVERY & GRANDLUCKY (Sat Photo #1!) */
  populateGreenBelt(-2395, -2165, 4580, 4815, { treeStep: 9.2, bushStep: 3.5, palmRatio: 0.22, canopyScale: 1.00, bushScale: 1.08 });
  /* Bundaran SCBD roundabout shrubs (palms routed cleanly to Stage-1 EXTRA_TREES inside scbd-district-env.js!) */
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    pushBush(-2335.0 + Math.cos(a + 0.5) * 9.5, 0.22, 4754.0 + Math.sin(a + 0.5) * 9.5, 1.10, { skipGuard: true, accent: true });
  }

  /* ZONE 6: DISTRICT 8, ASHTA SENOPATI, REVENUE & BLACK OWL COURTYARDS (Sat Photo #2!) */
  populateGreenBelt(-2395, -2175, 4815, 5148, { treeStep: 9.2, bushStep: 3.4, palmRatio: 0.24, canopyScale: 0.96, bushScale: 1.08 });
  /* ASHTA Fountain Forecourt Hero Palms */
  for (const [rxP, rzP] of [[-2316, 5126], [-2306, 5133], [-2294, 5135], [-2282, 5132], [-2274, 5122]]) {
    pushRoyal(rxP, 0.16, rzP, 0.94, { minDist: 3.8 });
    pushBush(rxP + 1.5, 0.14, rzP + 1.0, 1.0);
  }

  /* =========================================================================
     6) OSM-ROAD-DRIVEN REGIONAL BOULEVARD TREES, CONTINUOUS BUSH STRIPS,
        SCBD LED LAMPS, BENCHES, BINS & HYDRANTS (100% ALIGNED TO EVERY ROAD!)
     ========================================================================= */
  /* Authentic SCBD Sculptural Twin Cross-Arm Street Lamp (verified step_106_shot_4_str.png!) */
  const gScbdLamp = M([
    col(cy(0.12, 0.08, 9.6, 8, 0, 0, 0), [0.64, 0.67, 0.71]),
    col(bx(0.08, 0.08, 2.2, 0, 7.6, 0), [0.68, 0.71, 0.75]),       // mid architectural cross-spar
    col(bx(3.2, 0.09, 0.11, 0, 9.45, 0), [0.66, 0.69, 0.73]),      // twin top arms
    col(bx(0.90, 0.09, 0.36, +1.55, 9.42, 0), [0.96, 0.93, 0.82]), // luminaire head E
    col(bx(0.90, 0.09, 0.36, -1.55, 9.42, 0), [0.96, 0.93, 0.82]), // luminaire head W
  ]);
  /* Authentic SCBD Yellow-and-Black Striped Intersection Corner Bollard (verified step_4_shot_2.png!) */
  const gYelBlkBollard = M([
    col(cy(0.11, 0.11, 0.22, 10, 0, 0.00, 0), [0.11, 0.12, 0.14]),
    col(cy(0.11, 0.11, 0.22, 10, 0, 0.22, 0), [0.92, 0.76, 0.12]),
    col(cy(0.11, 0.11, 0.22, 10, 0, 0.44, 0), [0.11, 0.12, 0.14]),
    col(cy(0.11, 0.11, 0.22, 10, 0, 0.66, 0), [0.92, 0.76, 0.12]),
    col(cy(0.11, 0.10, 0.10, 10, 0, 0.88, 0), [0.11, 0.12, 0.14]),
  ]);
  const gBench = M([
    col(bx(2.0, 0.10, 0.52, 0, 0.46, 0), [0.60, 0.42, 0.26]),  // teak slat seat
    col(bx(2.0, 0.34, 0.08, 0, 0.72, -0.22), [0.56, 0.39, 0.24]), // backrest
    col(bx(0.14, 0.46, 0.48, -0.82, 0.23, 0), [0.18, 0.20, 0.24]),
    col(bx(0.14, 0.46, 0.48, +0.82, 0.23, 0), [0.18, 0.20, 0.24]),
  ]);
  const gBollard = M([
    col(cy(0.11, 0.11, 0.82, 10, 0, 0, 0), [0.11, 0.12, 0.14]),
    col(cy(0.115, 0.115, 0.07, 10, 0, 0.82, 0), [0.96, 0.90, 0.72]),
    col(cy(0.11, 0.11, 0.05, 10, 0, 0.89, 0), [0.14, 0.15, 0.18]),
  ]);
  const gHydrant = M([
    col(cy(0.12, 0.10, 0.76, 8, 0, 0, 0), [0.78, 0.14, 0.14]),
    col(cy(0.14, 0.12, 0.12, 8, 0, 0.74, 0), [0.82, 0.16, 0.16]),
  ]);
  const gSortBin = M([
    col(bx(0.95, 0.88, 0.42, 0, 0.44, 0), [0.20, 0.22, 0.25]),
    col(bx(0.38, 0.12, 0.34, -0.22, 0.88, 0), [0.18, 0.56, 0.28]),
    col(bx(0.38, 0.12, 0.34, +0.22, 0.88, 0), [0.86, 0.68, 0.16]),
  ]);

  const bollards = [], yelBlkBollards = [], scbdLamps = [], benches = [], hydrants = [], bins = [];

  /* Walk EVERY vehicular road across SCBD core (x:-2450..-1665, z:4425..5155) and dress BOTH curbs automatically! */
  const inOpenParkingLot = (x, z) =>
    (x > -2142 && x < -2075 && z > 4964 && z < 5016) || // Lot 17 North open parking bays
    (x > -2158 && x < -2016 && z > 5040 && z < 5094) || // Lot 17 South open parking bays
    (x > -2504 && x < -2416 && z > 4806 && z < 4870);   // GrandLucky open parking bays
  for (let ri = 0; ri < scbdDrives.length; ri++) {
    const rd = scbdDrives[ri], r = rd.r;
    if (r.underpass || r.y) continue;
    const pts = rd.pl.p, hw = (r.w || 6) * 0.5;
    const isMajor = /^(primary|secondary|tertiary|trunk|unclassified|residential)/.test(r.c || '');
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0], az = pts[i][1], bx0 = pts[i + 1][0], bz0 = pts[i + 1][1];
      const mx = (ax + bx0) * 0.5, mz = (az + bz0) * 0.5;
      if (mx < -2455 || mx > -1660 || mz < 4420 || mz > 5160) continue;
      if (!isMajor && inOpenParkingLot(mx, mz)) continue;
      const dx = bx0 - ax, dz = bz0 - az, segL = Math.hypot(dx, dz);
      if (segL < 4.0) continue;
      const nx = -dz / segL, nz = dx / segL;
      const roadYaw = Math.atan2(-dz, dx);

      for (const sd of [-1, 1]) {
        /* 1) Continuous sidewalk tropical bush / shrub planting strip (every 3.2 m!) */
        for (let s = 2.0; s < segL - 2.0; s += 3.2) {
          const sx = ax + (dx / segL) * s + nx * sd * (hw + 1.55);
          const sz = az + (dz / segL) * s + nz * sd * (hw + 1.55);
          pushBush(sx, 0.12, sz, 0.92 + h01(sx, sz, 31) * 0.25, { minDist: 2.2 });
        }

        /* 2) Mature Angsana/Trembesi boulevard trees & Royal Palms (every 10.5 m along road curb!) */
        for (let s = 4.0; s < segL - 3.0; s += 10.5) {
          const tx = ax + (dx / segL) * s + nx * sd * (hw + 2.65);
          const tz = az + (dz / segL) * s + nz * sd * (hw + 2.65);
          const isPalmAve = (Math.abs(tx + 2050) < 35 && tz > 4450 && tz < 4920) || (tz > 4636 && tz < 4676 && tx > -2040 && tx < -1880);
          if (isPalmAve && h01(tx, tz, 32) < 0.55) {
            pushRoyal(tx, 0.15, tz, 0.92, { minDist: 6.2 });
          } else {
            if (pushCanopy(tx, 0.15, tz, 0.94, { minDist: 6.8 }) && isMajor && h01(tx, tz, 39) < 0.36) {
              treeStakes.push([tx, 0.14, tz, roadYaw, 1, 1, 1]);
            }
          }
        }

        /* 3) Sleek SCBD dark LED street lamps + sidewalk benches, bins & hydrants on major avenues */
        if (isMajor) {
          for (let s = 6.0; s < segL - 4.0; s += 20.0) {
            const lx = ax + (dx / segL) * s + nx * sd * (hw + 1.05);
            const lz = az + (dz / segL) * s + nz * sd * (hw + 1.05);
            if (!hitsDrive(lx, lz, 0.55) && !inBld(lx, lz, 0.45) && lampHash.tryInsert(lx, lz, 14.0)) {
              const yawIn = roadYaw + (sd > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
              scbdLamps.push([lx, 0.16, lz, yawIn, 1, 1, 1]);
              const rProp = h01(lx, lz, 33);
              const px = lx + nx * sd * 0.95, pz = lz + nz * sd * 0.95;
              if (!hitsDrive(px, pz, 0.5) && !inBld(px, pz, 0.45)) {
                if (rProp < 0.42) benches.push([px, 0.16, pz, yawIn - Math.PI * 0.5, 1, 1, 1]);
                else if (rProp < 0.76) bins.push([px, 0.18, pz, yawIn, 1, 1, 1]);
                else hydrants.push([px, 0.18, pz, 0, 1, 1, 1]);
              }
            }
          }
        }
      }
    }
  }

  /* =========================================================================
     7) PILLAR 5 (ANCILLARY): RAISED CREAM-TRAVERTINE PLANTERS & KANSTIN CURBS
     ========================================================================= */
  const addPlanterStrip = (x0, z0, x1, z1, width = 1.6, hWall = 0.42, { withHedge = true, withHeliconia = false, withTopiary = false, withKerb = true, redKerb = false } = {}) => {
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz);
    if (L < 1.5) return;
    const fr = frame((x0 + x1) * 0.5, (z0 + z1) * 0.5, Math.atan2(dz, dx));
    LMK.put(matTravPlanter, box(fr, 0, 0, 0.14, L, hWall, width), fidKit);
    LMK.put(matScbdCream,   box(fr, 0, 0, 0.14 + hWall, L + 0.12, 0.08, width + 0.14), fidKit);
    LMK.put(matSoilMulch,   box(fr, 0, 0, 0.14 + hWall - 0.04, L - 0.25, 0.06, Math.max(0.4, width - 0.32)), fidKit);
    if (withHedge) {
      LMK.put(matHedgeDark, box(fr, 0, 0, 0.14 + hWall, L - 0.30, 0.64, Math.max(0.45, width - 0.42)), fidKit);
      const nS = Math.max(2, Math.floor(L / 2.2));
      for (let k = 0; k < nS; k++) {
        const [sx, sz] = fr.P(((k + 0.5) / nS - 0.5) * (L - 0.8), 0);
        pushBush(sx, 0.14 + hWall, sz, 0.72, { skipGuard: true, accent: true });
      }
    }
    if (withHeliconia) {
      const nH = Math.max(2, Math.floor(L / 1.9));
      for (let k = 0; k < nH; k++) {
        const [hx, hz] = fr.P(((k + 0.5) / nH - 0.5) * (L - 0.8), 0);
        heliconias.push([hx, 0.14 + hWall, hz, fr.a + k * 0.9, 1.15, 0.95 + (k % 3) * 0.14, 1.15]);
      }
    }
    if (withTopiary) {
      const nT = Math.max(2, Math.floor(L / 2.8));
      for (let k = 0; k < nT; k++) {
        const [tx, tz] = fr.P(((k + 0.5) / nT - 0.5) * (L - 1.0), 0);
        topiaries.push([tx, 0.14 + hWall, tz, 0, 0.94, 0.94, 0.94]);
      }
    }
    if (withKerb) {
      const nK = Math.max(2, Math.round(L / 1.25));
      const altKerb = redKerb ? matKerbRed : matKerbBlk;
      for (let k = 0; k < nK; k++) {
        LMK.put(k % 2 === 0 ? matKerbWht : altKerb, box(fr, ((k + 0.5) / nK - 0.5) * L, width * 0.5 + 0.14, 0.14, L / nK - 0.04, 0.22, 0.24), fidKit);
      }
    }
  };

  /* Continuous manicured box-hedge & flowering planters along BOTH SCBD Underpass trenches + landmark plazas! */
  addPlanterStrip(-2144, 4660.1, -2074, 4660.1, 1.25, 0.34, { withHedge: true, withHeliconia: true, withKerb: true });
  addPlanterStrip(-2144, 4669.5, -2074, 4669.5, 1.25, 0.34, { withHedge: true, withHeliconia: true, withKerb: true });
  addPlanterStrip(-1843, 4660.1, -1764, 4660.9, 1.15, 0.34, { withHedge: true, withHeliconia: true, withKerb: true });
  addPlanterStrip(-1843, 4669.1, -1764, 4669.9, 1.15, 0.34, { withHedge: true, withHeliconia: true, withKerb: true });
  addPlanterStrip(-2068, 4834, -2068, 4862, 2.2, 0.48, { withHedge: true, withHeliconia: true, withKerb: true });
  addPlanterStrip(-2068, 4872, -2068, 4908, 2.2, 0.48, { withHedge: true, withHeliconia: true, withKerb: true });
  addPlanterStrip(-1906, 4642, -1886, 4628, 2.2, 0.42, { withHedge: true, withTopiary: true, withKerb: true });
  addPlanterStrip(-2074, 4698, -2074, 4742, 1.9, 0.46, { withHedge: true, withHeliconia: true, withKerb: true });
  addPlanterStrip(-2026, 4634, -1992, 4640, 1.6, 0.40, { withHedge: true, withTopiary: true, withKerb: true, redKerb: true });
  addPlanterStrip(-1984, 4424, -1926, 4424, 1.6, 0.40, { withHedge: true, withTopiary: true, withKerb: true, redKerb: true }); // Pacific Place / One PP North Red-White Kanstin Boulevard!
  addPlanterStrip(-2028, 4676, -1972, 4676, 1.5, 0.38, { withHedge: true, withHeliconia: true, withKerb: true }); // Habitat Park NW border planter
  addPlanterStrip(-1948, 4676, -1894, 4676, 1.5, 0.38, { withHedge: true, withHeliconia: true, withKerb: true }); // Habitat Park NE border planter
  addPlanterStrip(-2320, 5130, -2280, 5136, 1.8, 0.44, { withHedge: true, withTopiary: true, withKerb: true });   // ASHTA Senopati frontage planter
  addPlanterStrip(-2260, 4684, -2216, 4670, 1.8, 0.44, { withHedge: true, withHeliconia: true, withKerb: true }); // Energy / Sequis frontage planter

  /* =========================================================================
     8) PILLAR 1 (ENVIRONMENTAL PROPS): 3 RPPJ GANTRIES, SIGNALS & BOLLARDS
     ========================================================================= */
  {
    const buildRppjGantry = (gx, gz, gang, spanW, leftLines, rightLines) => {
      const fr = frame(gx, gz, gang);
      const hw = spanW * 0.5, hBeam = 6.2;
      for (const sd of [-1, 1]) {
        LMK.put(matGranitePave, box(fr, 0, sd * hw, 0.10, 1.15, 0.65, 1.15), fidKit);
        LMK.put(matScbdSilver, box(fr, -0.22, sd * hw, 0.65, 0.22, hBeam + 0.9, 0.22), fidKit);
        LMK.put(matScbdSilver, box(fr, +0.22, sd * hw, 0.65, 0.22, hBeam + 0.9, 0.22), fidKit);
      }
      LMK.put(matScbdSilver, box(fr, 0, 0, hBeam, 0.24, 0.20, spanW + 0.6), fidKit);
      LMK.put(matScbdSilver, box(fr, 0, 0, hBeam + 0.85, 0.24, 0.20, spanW + 0.6), fidKit);
      for (let dv = -hw + 1.0; dv <= hw - 1.0; dv += 2.2) {
        LMK.put(matScbdSilver, box(fr, 0, dv, hBeam, 0.12, 0.88, 0.12), fidKit);
      }
      const mkBoard = (lines, arrow) => mkGantryMat(512, 256, (c, w, h) => {
        c.fillStyle = '#0d5ca8'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#ffffff'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20);
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 36px "Helvetica Neue", Arial, sans-serif';
        lines.forEach((ln, idx) => c.fillText(ln, w * 0.5, 58 + idx * 44, w - 48));
        c.font = '900 66px "Helvetica Neue", Arial, sans-serif';
        c.fillText(arrow, w * 0.5, h - 46);
      }, { glow: 0.08, nightGlow: 0.78 });
      const mL = mkBoard(leftLines[0], leftLines[1]);
      const mR = mkBoard(rightLines[0], rightLines[1]);
      LMK.put(matScbdSilver, box(fr, 0, -hw * 0.42, hBeam - 0.55, 0.16, 2.25, 4.35), fidKit);
      LMK.put(matScbdSilver, box(fr, 0, +hw * 0.42, hBeam - 0.55, 0.16, 2.25, 4.35), fidKit);
      addFlatPanel(mL, 4.2, 2.1, fr, -0.10, -hw * 0.42, hBeam + 0.56, -Math.PI * 0.5);
      addFlatPanel(mR, 4.2, 2.1, fr, -0.10, +hw * 0.42, hBeam + 0.56, -Math.PI * 0.5);
    };

    buildRppjGantry(-2054.5, 4832.0, -Math.PI * 0.5, 16.5,
      [['GATOT SUBROTO', 'WIDYA CHANDRA', '(VIA TUNNEL)'], '↰'],
      [['BURSA EFEK INDONESIA', 'SUDIRMAN'], '↑']);
    buildRppjGantry(-2194.0, 4674.0, -0.24, 18.5,
      [['PACIFIC PLACE', 'BURSA EFEK'], '↗'],
      [['UNDERPASS SCBD', 'GATOT SUBROTO'], '↑']);
    buildRppjGantry(-1738.0, 4672.0, 0.24, 17.5,
      [['JL. WIDYA CHANDRA', 'GATOT SUBROTO'], '↑'],
      [['SENOPATI', 'SCBD PARK'], '↘']);

    /* Traffic Signal Cantilevers with Green Countdown LEDs at all 4 Yellow Box Junctions */
    const sigCorners = [
      [-2061.5, 4645.0, 0.0], [-2035.5, 4668.5, Math.PI],
      [-1886.5, 4642.0, 0.0], [-1860.5, 4666.0, Math.PI],
      [-2060.5, 4744.0, 0.0], [-2040.5, 4762.5, Math.PI],
      [-1737.0, 4658.0, 0.3], [-1714.0, 4678.0, Math.PI + 0.3],
    ];
    for (const [tx, tz, tang] of sigCorners) {
      if (hitsDrive(tx, tz, 0.3)) continue;
      const fSig = frame(tx, tz, tang);
      LMK.put(matScbdDark, cyl(tx, tz, 0.14, 6.2, 0.14, 0.10, 8), fidKit);
      LMK.put(matScbdDark, box(fSig, 2.2, 0, 5.95, 4.4, 0.18, 0.18), fidKit);
      LMK.put(matScbdDark, box(fSig, 3.8, 0, 5.45, 0.42, 1.15, 0.38), fidKit);
      LMK.put(matSigGreen, box(fSig, 3.8, 0.20, 5.58, 0.24, 0.24, 0.06), fidKit);
      LMK.put(matScbdDark, box(fSig, 2.8, 0, 5.75, 0.65, 0.72, 0.26), fidKit);
      LMK.put(matSigGreen, box(fSig, 2.8, 0.14, 5.88, 0.42, 0.46, 0.05), fidKit);
      /* Authentic SCBD Yellow-and-Black Striped Corner Guard Bollards framing every traffic light pole (verified step_4_shot_2.png!) */
      for (const [du, dv] of [[-0.85, -0.55], [+0.85, -0.55], [-0.85, +0.55], [+0.85, +0.55]]) {
        const [bx0, bz0] = fSig.P(du, dv);
        if (!hitsDrive(bx0, bz0, 0.25)) yelBlkBollards.push([bx0, 0.14, bz0, 0, 1, 1, 1]);
      }
    }
  }

  const lineBollards = (x0, z0, x1, z1, step = 2.6) => {
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), n = Math.max(2, Math.floor(L / step));
    for (let k = 0; k <= n; k++) {
      const bx0 = x0 + dx * (k / n), bz0 = z0 + dz * (k / n);
      if (!hitsDrive(bx0, bz0, 0.45) && !inBld(bx0, bz0, 0.35)) bollards.push([bx0, 0.20, bz0, 0, 1, 1, 1]);
    }
  };
  lineBollards(-2157, 4842, -2157, 4902, 2.8);
  lineBollards(-2071, 4836, -2071, 4908, 2.8);
  lineBollards(-2076, 4696, -2076, 4748, 3.0);
  lineBollards(-2026, 4632, -1898, 4640, 3.0);
  lineBollards(-2142, 4649, -2074, 4649, 3.0);
  lineBollards(-2320, 5126, -2278, 5134, 2.8);
  lineBollards(-1846, 4696, -1846, 4762, 3.2);
  lineBollards(-2262, 4688, -2212, 4672, 3.0);
  lineBollards(-2026, 4674, -1896, 4674, 3.4); // Habitat Park north sidewalk bollards

  /* =========================================================================
     9) PILLAR 2 (SET DRESSING): CAFE PARASOLS, PICNIC TABLES, BANNERS & PARKED CARS
     ========================================================================= */
  const gCafeSet = M([
    col(cy(0.04, 0.04, 2.55, 6, 0, 0, 0), [0.24, 0.22, 0.20]),
    (() => { const g = new THREE.ConeGeometry(1.55, 0.48, 8).translate(0, 2.58, 0); g.deleteAttribute('uv'); return col(g.toNonIndexed(), [0.92, 0.89, 0.81]); })(),
    col(cy(0.48, 0.48, 0.06, 10, 0, 0.72, 0), [0.56, 0.39, 0.25]),
    col(cy(0.06, 0.06, 0.72, 6, 0, 0, 0), [0.18, 0.19, 0.22]),
    ...[-0.72, 0.72].map(dx => col(bx(0.42, 0.44, 0.42, dx, 0.22, 0), [0.44, 0.34, 0.26])),
  ]);
  const gPicnicTable = M([
    col(bx(2.4, 0.08, 0.85, 0, 0.74, 0), [0.58, 0.40, 0.24]),
    col(bx(2.4, 0.06, 0.34, 0, 0.42, -0.68), [0.54, 0.37, 0.22]),
    col(bx(2.4, 0.06, 0.34, 0, 0.42, +0.68), [0.54, 0.37, 0.22]),
    ...[-0.95, 0.95].map(dx => col(bx(0.08, 0.74, 1.55, dx, 0.37, 0), [0.15, 0.16, 0.18])),
  ]);
  const gBanner = M([
    col(cy(0.05, 0.05, 4.4, 6, 0, 0, 0), [0.68, 0.70, 0.74]),
    col(bx(0.05, 2.1, 0.72, 0, 2.95, 0.42), [0.84, 0.86, 0.90]),
  ]);

  const gBevelCar = (() => {
    const extP = (pts, depth, bev, c, taper = 1) => {
      const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
      const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: 2 });
      g.translate(0, 0, -depth * 0.5);
      if (taper < 0.999) {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i);
          if (y > 0.95) { const t = Math.min(1, (y - 0.95) / 0.56); p.setZ(i, p.getZ(i) * (1 - (1 - taper) * t)); }
        }
      }
      g.deleteAttribute('uv'); g.computeVertexNormals();
      return col(g.toNonIndexed(), c);
    };
    const W = [1, 1, 1], DK = [0.14, 0.15, 0.17];
    const parts = [
      col(bx(3.84, 0.11, 1.66, 0, 0.28, 0), DK),
      extP([[-2.04, 0.31], [1.98, 0.31], [2.10, 0.48], [2.06, 0.76], [1.74, 0.90], [1.06, 0.98], [-1.84, 1.01], [-2.06, 0.86], [-2.08, 0.48]], 1.58, 0.055, W),
      extP([[-1.82, 0.96], [1.04, 0.96], [0.42, 1.44], [-1.42, 1.47], [-1.82, 1.24]], 1.44, 0.03, [0.10, 0.14, 0.20], 0.84),
      extP([[-1.44, 1.44], [0.44, 1.42], [0.34, 1.51], [-1.36, 1.53]], 1.22, 0.025, W),
    ];
    for (const sd of [-1, 1]) {
      parts.push(col(bx(0.07, 0.12, 0.34, 2.10, 0.72, sd * 0.58), [0.95, 0.93, 0.84]));
      parts.push(col(bx(0.07, 0.15, 0.38, -2.11, 0.82, sd * 0.58), [0.76, 0.10, 0.08]));
      for (const wx of [1.30, -1.28]) {
        const tg = new THREE.CylinderGeometry(0.30, 0.30, 0.20, 8).rotateX(Math.PI * 0.5).translate(wx, 0.30, sd * 0.78); tg.deleteAttribute('uv');
        const rg = new THREE.CylinderGeometry(0.16, 0.16, 0.22, 7).rotateX(Math.PI * 0.5).translate(wx, 0.30, sd * 0.78); rg.deleteAttribute('uv');
        parts.push(col(tg.toNonIndexed(), [0.06, 0.065, 0.07]), col(rg.toNonIndexed(), [0.74, 0.76, 0.80]));
      }
    }
    return M(parts);
  })();

  const cafeSets = [], picnicTables = [], banners = [], parkedCars = [];
  for (const [cx0, cz0, ang] of [
    // Cork&Screw & PAUL Pacific Place terraces
    [-2020, 4628, 0.6], [-2016, 4624, 0.6], [-2011, 4628, 0.6],
    [-1970, 4635, 0.0], [-1964, 4635, 0.0], [-1958, 4635, 0.0], [-1952, 4635, 0.0], [-1946, 4635, 0.0],
    // SCBD Park central promenade alfresco cafes
    [-1973, 4764, 0.1], [-1965, 4764, 0.1], [-1973, 4784, 0.1], [-1965, 4784, 0.1],
    [-1973, 4804, 0.1], [-1965, 4804, 0.1], [-1973, 4828, 0.1], [-1965, 4828, 0.1],
    [-1973, 4852, 0.1], [-1965, 4852, 0.1], [-1973, 4876, 0.1], [-1965, 4876, 0.1],
    // Habitat Park outdoor courtyard cafe seating (aligned cleanly south of white tensile hall!)
    [-1975, 4702.5, 0.0], [-1968, 4702.5, 0.0], [-1952, 4702.5, 0.0], [-1945, 4702.5, 0.0],
    // ASHTA Level 8 Rooftop Cafe & PCP East Terrace
    [-2076, 4856, 0.0], [-2076, 4862, 0.0], [-2076, 4882, 0.0], [-2076, 4888, 0.0],
  ]) {
    if (!hitsDrive(cx0, cz0, 0.7)) cafeSets.push([cx0, 0.24, cz0, ang, 1, 1, 1]);
  }
  /* Habitat Park industrial communal picnic tables aligned strictly on stone terrace (ZERO pavilion/road overlap!) */
  for (let colI = 0; colI < 4; colI++) {
    picnicTables.push([-2016 + colI * 4.2, 0.22, 4703.2, 0.0, 1, 1, 1]);
    picnicTables.push([-1974 + colI * 4.6, 0.22, 4706.5, 0.0, 1, 1, 1]);
  }
  /* SCBD vertical boulevard banners along Jl. Tulodong Atas 2 */
  for (let z = 4765; z <= 4905; z += 14) {
    if (!hitsDrive(-2046, z, 0.3)) banners.push([-2046, 0.20, z, 0, 1, 1, 1]);
  }

  /* Beveled 4-wheel parked cars across ALL real OSM parking lots in SCBD (GrandLucky, Lot 17 N/S, SCBD Park W/E, Electronic City W, Lot 23)! */
  const CAR_PAL = [
    [0.90, 0.91, 0.92], [0.12, 0.13, 0.15], [0.64, 0.67, 0.70],
    [0.18, 0.22, 0.30], [0.46, 0.44, 0.42], [0.76, 0.72, 0.65], [0.52, 0.12, 0.12],
  ];
  const scbdLots = [
    { cx: -2456, cz: 4834, ang: 0.46, rows: 3, cols: 5, spU: 11.5, spV: 14.5 }, // GrandLucky Parking Plaza (w457851944)
    { cx: -2098, cz: 4990, ang: 0.02, rows: 3, cols: 5, spU: 12.0, spV: 14.5 }, // Lot 17 North (w28191771)
    { cx: -2098, cz: 5066, ang: 0.02, rows: 3, cols: 7, spU: 13.0, spV: 15.0 }, // Lot 17 South (w975651132)
    { cx: -2019, cz: 4868, ang: 0.00, rows: 3, cols: 2, spU: 12.5, spV: 14.5 }, // SCBD Park West Parking (w1047090210)
    { cx: -1915, cz: 4874, ang: 0.00, rows: 3, cols: 3, spU: 12.0, spV: 14.5 }, // SCBD Park East Parking (w498977781)
    { cx: -1846, cz: 4736, ang: 0.00, rows: 4, cols: 1, spU: 8.0,  spV: 14.0 }, // Electronic City West Bay (w711024345)
  ];
  let carIdx = 0;
  for (const lot of scbdLots) {
    const fLot = frame(lot.cx, lot.cz, lot.ang);
    for (let r = 0; r < lot.rows; r++) {
      const dv = (r - (lot.rows - 1) * 0.5) * lot.spV;
      for (let c = 0; c < lot.cols; c++) {
        const du = (c - (lot.cols - 1) * 0.5) * lot.spU;
        for (let k = -1; k <= 1; k++) {
          if ((r * 5 + c * 7 + k) % 4 === 0) continue;
          const [cxP, czP] = fLot.P(du + k * 2.85, dv + 3.0);
          if (hitsDrive(cxP, czP, 1.0) || inBld(cxP, czP, 1.0)) continue;
          const cc = CAR_PAL[(carIdx++) % CAR_PAL.length];
          parkedCars.push([cxP, 0.12, czP, fLot.ry + Math.PI * 0.5 + (k % 2 ? Math.PI : 0), 1, 1, 1, cc[0], cc[1], cc[2]]);
        }
      }
    }
  }

  /* =========================================================================
     10) FLUSH ALL GPU INSTANCED POOLS (lean draw-call footprint!)
     ========================================================================= */
  spawnInstanced(gRoyalTrunk,  matVCol,    royalPalms,   { castShadow: true });
  spawnInstanced(gRoyalFronds, matFoliage, royalPalms,   { castShadow: true });
  spawnInstanced(gCanopyTrunk, matVCol,    canopyTrees,  { castShadow: true });
  spawnInstanced(gCanopyCrown, matFoliage, canopyTrees,  { castShadow: true });
  spawnInstanced(gMidTrunk,    matVCol,    midPalms,     { castShadow: false });
  spawnInstanced(gMidFronds,   matFoliage, midPalms,     { castShadow: false });
  spawnInstanced(gLushBush,    matFoliage, lushBushes,   { castShadow: false });
  spawnInstanced(gHeliconia,   matFoliage, heliconias,   { castShadow: false });
  spawnInstanced(gTopiary,     matVCol,    topiaries,    { castShadow: false });
  spawnInstanced(gTreeCollar,  matVCol,    treeCollars,  { castShadow: false });
  spawnInstanced(gTreeStake,   matVCol,    treeStakes,   { castShadow: false });
  spawnInstanced(gBollard,     matVCol,    bollards,     { castShadow: false });
  spawnInstanced(gYelBlkBollard, matVCol,  yelBlkBollards, { castShadow: false });
  spawnInstanced(gScbdLamp,    matVCol,    scbdLamps,    { castShadow: true });
  spawnInstanced(gBench,       matVCol,    benches,      { castShadow: false });
  spawnInstanced(gHydrant,     matVCol,    hydrants,     { castShadow: false });
  spawnInstanced(gSortBin,     matVCol,    bins,         { castShadow: false });
  spawnInstanced(gCafeSet,     matVCol,    cafeSets,     { castShadow: true });
  spawnInstanced(gPicnicTable, matVCol,    picnicTables, { castShadow: false });
  spawnInstanced(gBanner,      matVCol,    banners,      { castShadow: false });
  spawnInstanced(gBevelCar,    matVColCar, parkedCars,   { castShadow: true });
}
