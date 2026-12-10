import * as THREE from 'three';

export function initRoxyGrogol(ctx) {
  const { frame, hollowParapet, polyLimasan, safeInset } = ctx.LK;
  const {
    LMK, OCC, WORLD_ANCHORS, addDet, archGlassPBR, archSolidPBR, box, cyl, edges, ext, goldM, lbGlow,
    matAndesite, matBpGrn, matCoolGrey, matCyanGlass, matDarkCharc, matLeafD, matLeafL, matMaroon,
    matPullmanTeal, matTerra, matWhiteClean, mkArchSign, patch, placeSignOnEdge, putArchSign, rep,
    spbuBlu, spbuRed, spbuYel, spireM, stoneLM, tileM, w1Bronze, w1Champ, w1Green, w1PO, w1Pool, w1SkyGlass, woodLM
  } = ctx;

  /* ---- Material PBR foto-referensi khusus koridor Roxy – ITC Roxy Mas – Roxy Square – RS Sumber Waras – UNTAR – Grogol Reformasi – Grand Tropic ---- */
  const matRoxySand       = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe3d3b6, roughness: 0.56, metalness: 0.04 }), 'roxySand',     { scale: 0.36, wetK: 0.22 });
  const matRoxyCream      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xeadbb0, roughness: 0.52, metalness: 0.04 }), 'roxyCream',    { scale: 0.34, wetK: 0.20 });
  const matRoxyPeriwinkle = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x6f8ec2, roughness: 0.44, metalness: 0.12 }), 'roxyPeriwink', { scale: 0.38, wetK: 0.18 });
  const matRoxyPeach      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd9a266, roughness: 0.48, metalness: 0.06 }), 'roxyPeach',    { scale: 0.38, wetK: 0.20 });
  const matRoxyDeepTeal   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x184b6e, roughness: 0.36, metalness: 0.28 }), 'roxyDpTeal',   { scale: 0.40, wetK: 0.18 });
  const matRoxyRoofDeck   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc9c2b2, roughness: 0.72, metalness: 0.04 }), 'roxyRoofDk',   { scale: 0.44, wetK: 0.24 });
  const matRoxyCobalt     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1b5299, roughness: 0.40, metalness: 0.16 }), 'roxyCobalt',   { scale: 0.42, wetK: 0.18 });
  const matRoxySkyRing    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x5c94cf, roughness: 0.34, metalness: 0.24 }), 'roxySkyRing',  { scale: 0.40, wetK: 0.18 });
  const matRoxyTeal       = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x157a8c, roughness: 0.36, metalness: 0.28 }), 'roxyTeal',     { scale: 0.40, wetK: 0.18 });
  const matRoxyRed        = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xb92623, roughness: 0.42, metalness: 0.12 }), 'roxyRed',      { scale: 0.44, wetK: 0.20 });
  const matRoxyCrimson    = matRoxyRed;
  const matRoxyGlass      = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x174f82, roughness: 0.06, metalness: 0.18, ...w1PO }), 'roxyGlass', { floorH: 3.6, bayW: 2.2, envBoost: 1.92, nightLit: 1.18 });
  const matTennisRed      = patch(new THREE.MeshStandardMaterial({ color: 0xa24e3e, roughness: 0.86, metalness: 0.02 }), 'roxyTenRed');
  const matTennisGrn      = patch(new THREE.MeshStandardMaterial({ color: 0x2d6e43, roughness: 0.84, metalness: 0.02 }), 'roxyTenGrn');
  const matGazeboRoof     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x3f322a, roughness: 0.72, metalness: 0.06 }), 'roxyGazRoof', { scale: 0.44, wetK: 0.24 });
  const matPoolWater      = patch(new THREE.MeshStandardMaterial({ color: 0x1b96b4, roughness: 0.18, metalness: 0.06 }), 'roxyPoolW');
  const matBriBlue        = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x00529b, roughness: 0.34, metalness: 0.24 }), 'roxyBriBlu',  { scale: 0.38, wetK: 0.16 });
  const matBriOrange      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf37021, roughness: 0.40, metalness: 0.10 }), 'roxyBriOrg',  { scale: 0.40, wetK: 0.18 });
  const matBusGlassRoxy   = patch(new THREE.MeshStandardMaterial({ color: 0x2a4f68, roughness: 0.14, metalness: 0.22, transparent: true, opacity: 0.68, depthWrite: false, side: THREE.DoubleSide }), 'roxyBusGl');
  const matRoxyFenceNet   = patch(new THREE.MeshStandardMaterial({ color: 0x1d422d, roughness: 0.68, metalness: 0.18, transparent: true, opacity: 0.30, side: THREE.DoubleSide, depthWrite: false }), 'roxyTenNet');
  const mk3DLetterMat = (key, hex, glowVec) => patch(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.26, metalness: 0.28 }), key, sh => {
    sh.fragmentShader = rep(sh.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += ${glowVec} * (0.12 + 1.35 * smoothstep(0.04, 0.60, uNight));`);
  });
  const mat3DBlue  = mk3DLetterMat('roxy3DLtrBlu', 0x123e82, 'vec3(0.32, 0.62, 1.38)');
  const mat3DWhite = mk3DLetterMat('roxy3DLtrWht', 0xf8fafc, 'vec3(1.18, 1.14, 1.05)');
  const mat3DRed   = mk3DLetterMat('roxy3DLtrRed', 0xc91e1e, 'vec3(1.42, 0.28, 0.24)');
  const mat3DGold  = mk3DLetterMat('roxy3DLtrGld', 0xf4b925, 'vec3(1.38, 0.96, 0.22)');
  const matRoxySqCream  = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xdfd3be, roughness: 0.48, metalness: 0.08 }), 'roxySqCream',  { scale: 0.34, wetK: 0.20 });
  const matRoxySqLouver = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x7b8691, roughness: 0.36, metalness: 0.46 }), 'roxySqLouver', { scale: 0.42, wetK: 0.18 });
  const matSwYellow     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xead7a4, roughness: 0.56, metalness: 0.04 }), 'swYellow',     { scale: 0.38, wetK: 0.22 });
  const matSwEmerald    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x157a47, roughness: 0.44, metalness: 0.10 }), 'swEmerald',    { scale: 0.44, wetK: 0.20 });
  const matUntarBlueG   = archGlassPBR(new THREE.MeshStandardMaterial({ color: 0x1162a8, roughness: 0.05, metalness: 0.16, ...w1PO }), 'untarBlueG', { floorH: 3.8, bayW: 2.0, envBoost: 1.98, nightLit: 1.20 });
  const matUntarTrav    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.48, metalness: 0.06 }), 'untarTrav',    { scale: 0.36, wetK: 0.20 });
  const matBrtCharc     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.38, metalness: 0.28 }), 'brtCharc',     { scale: 0.42, wetK: 0.18 });
  const matBrtSage      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xd4d6c4, roughness: 0.46, metalness: 0.10 }), 'brtSage',      { scale: 0.38, wetK: 0.20 });
  const matBniTeal      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x006570, roughness: 0.36, metalness: 0.20 }), 'bniTeal',      { scale: 0.40, wetK: 0.18 });
  const matBniOrange    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xf15a22, roughness: 0.42, metalness: 0.10 }), 'bniOrange',    { scale: 0.42, wetK: 0.20 });
  const matGtRedRim     = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xa62626, roughness: 0.44, metalness: 0.08 }), 'gtRedRim',     { scale: 0.42, wetK: 0.20 });
  const matSdaBlue      = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x1c6fa8, roughness: 0.40, metalness: 0.26 }), 'sdaBlue',      { scale: 0.40, wetK: 0.20 });
  const matPlazaStone   = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0xc8c3b8, roughness: 0.72, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), 'roxyPlazaSt', { scale: 0.46, wetK: 0.24 });
  const matPalmTrunk    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x705d4a, roughness: 0.86, metalness: 0.02 }), 'roxyPalmTrk',  { scale: 0.50, wetK: 0.24 });
  const matPalmFrond    = archSolidPBR(new THREE.MeshStandardMaterial({ color: 0x2e6e32, roughness: 0.72, metalness: 0.02 }), 'roxyPalmFrd',  { scale: 0.50, wetK: 0.22 });

  const waSeats = WORLD_ANCHORS ? WORLD_ANCHORS.seats : null;
  const waHalte = WORLD_ANCHORS ? WORLD_ANCHORS.halteDecks : null;
  if (!ctx.CUSTOM_STERILE_RECTS) ctx.CUSTOM_STERILE_RECTS = [];
  if (!ctx.CUSTOM_NO_TREE_RECTS) ctx.CUSTOM_NO_TREE_RECTS = [];

  const pushOccRect = (cx, cz, hw, hd) => {
    OCC.push([[cx - hw, cz - hd], [cx + hw, cz - hd], [cx + hw, cz + hd], [cx - hw, cz + hd]]);
  };
  const longestEdges = (ring, minL = 10) => edges(ring, minL).sort((a, b) => b.l - a.l);

  const makeLabelSign = (key, title, sub, bg, fg, accent = null, wPx = 1024, hPx = 224, glow = 'vec3(1.0, 0.98, 0.92)', glowK = 1.45) =>
    mkArchSign(wPx, hPx, key, (c, w, h) => {
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      if (accent) { c.fillStyle = accent; c.fillRect(0, h - 22, w, 22); }
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `800 ${sub ? 64 : 84}px sans-serif`;
      c.fillText(title, w * 0.5, sub ? h * 0.40 : h * 0.52);
      if (sub) {
        c.font = '700 34px sans-serif';
        c.globalAlpha = 0.90;
        c.fillText(sub, w * 0.5, h * 0.74);
        c.globalAlpha = 1;
      }
    }, glow, glowK);

  /* Helper: pohon palem tropis Jakarta (batang beruas + tajuk bintang 6 pelepah miring) */
  const putPalm = (x, z, y0 = 0, h = 8.2, crownR = 2.6, fid = -1) => {
    LMK.put(matPalmTrunk, cyl(x, z, y0, h, 0.24, 0.16, 7), fid);
    const fTop = frame(x, z, (x * 0.37 + z * 0.19) % 6.28);
    LMK.put(matPalmFrond, cyl(x, z, y0 + h - 0.3, 0.9, 0.55, 0.32, 7), fid);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const fx = x + Math.cos(a) * crownR * 0.55;
      const fz = z + Math.sin(a) * crownR * 0.55;
      const fk = frame(fx, fz, a);
      LMK.put(k % 2 ? matLeafD : matPalmFrond, box(fk, 0, 0, y0 + h + 0.15, crownR, 0.24, 0.78), fid);
      LMK.put(matLeafL, box(fk, crownR * 0.32, 0, y0 + h - 0.18, crownR * 0.48, 0.18, 0.52), fid);
    }
    void fTop;
  };

  /* Helper: bangku taman / plaza publik + registrasi otomatis ke WORLD_ANCHORS.seats agar NPC duduk rapi */
  const putBench = (x, z, yaw, y0 = 0.22, fid = -1) => {
    const fb = frame(x, z, yaw);
    LMK.put(matDarkCharc, box(fb, -0.82, 0, y0, 0.12, 0.48, 0.52), fid);
    LMK.put(matDarkCharc, box(fb,  0.82, 0, y0, 0.12, 0.48, 0.52), fid);
    LMK.put(woodLM,       box(fb, 0,  0.02, y0 + 0.45, 2.0, 0.09, 0.50), fid);
    LMK.put(woodLM,       box(fb, 0, -0.22, y0 + 0.72, 2.0, 0.34, 0.08), fid);
    if (waSeats) waSeats.push({ x, z, dir: yaw + Math.PI * 0.5, y: y0 + 0.46 });
  };

  /* ============================================================================
     TRUE 3D EXTRUDED ARCHITECTURAL CHANNEL LETTERING ENGINE (ZERO FLAT BOXES,
     ZERO FLOATING — EVERY GLYPH EMBEDDED -0.12 m DIRECTLY INTO TARGET WALL!)
     Right-handed basis: Z = outward normal (nx,0,nz), Y = (0,1,0), X = (nz,0,-nx)
     guarantees crisp left-to-right reading & true outward normals at ANY angle!
     ============================================================================ */
  const _mkGlyphShapes = (ch) => {
    const mk = (pts, holes = []) => {
      const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
      for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
      return sh;
    };
    switch (ch) {
      case 'I': return { adv: 0.42, shapes: [mk([[0.06,0],[0.36,0],[0.36,1],[0.06,1]])] };
      case 'T': return { adv: 0.86, shapes: [mk([[0.28,0],[0.56,0],[0.56,0.77],[0.84,0.77],[0.84,1],[0,1],[0,0.77],[0.28,0.77]])] };
      case 'C': return { adv: 0.86, shapes: [mk([[0.82,0.24],[0.64,0.01],[0.24,0.01],[0.04,0.22],[0.04,0.78],[0.24,0.99],[0.64,0.99],[0.82,0.76],[0.57,0.69],[0.50,0.78],[0.32,0.78],[0.26,0.70],[0.26,0.30],[0.32,0.22],[0.50,0.22],[0.57,0.31]])] };
      case 'R': return { adv: 0.88, shapes: [mk([[0,0],[0.24,0],[0.24,0.40],[0.42,0.40],[0.60,0],[0.86,0],[0.66,0.44],[0.82,0.56],[0.82,0.84],[0.64,1],[0,1]], [[[0.24,0.58],[0.54,0.58],[0.58,0.64],[0.58,0.78],[0.54,0.82],[0.24,0.82]]])] };
      case 'O': return { adv: 0.90, shapes: [mk([[0.24,0],[0.62,0],[0.86,0.22],[0.86,0.78],[0.62,1],[0.24,1],[0,0.78],[0,0.22]], [[[0.30,0.20],[0.56,0.20],[0.62,0.28],[0.62,0.72],[0.56,0.80],[0.30,0.80],[0.24,0.72],[0.24,0.28]]])] };
      case 'Q': return { adv: 0.94, shapes: [mk([[0.24,0],[0.62,0],[0.86,0.22],[0.86,0.78],[0.62,1],[0.24,1],[0,0.78],[0,0.22]], [[[0.30,0.20],[0.56,0.20],[0.62,0.28],[0.62,0.72],[0.56,0.80],[0.30,0.80],[0.24,0.72],[0.24,0.28]]]), mk([[0.54,0.24],[0.72,0.24],[0.94,-0.08],[0.74,-0.08]])] };
      case 'X': return { adv: 0.88, shapes: [mk([[0,0],[0.26,0],[0.43,0.32],[0.60,0],[0.86,0],[0.57,0.50],[0.86,1],[0.60,1],[0.43,0.68],[0.26,1],[0,1],[0.29,0.50]])] };
      case 'Y': return { adv: 0.86, shapes: [mk([[0.30,0],[0.54,0],[0.54,0.44],[0.84,1],[0.58,1],[0.42,0.66],[0.26,1],[0,1],[0.30,0.44]])] };
      case 'M': return { adv: 1.04, shapes: [mk([[0,0],[0.22,0],[0.22,0.64],[0.44,0.24],[0.56,0.24],[0.78,0.64],[0.78,0],[1.00,0],[1.00,1],[0.76,1],[0.50,0.52],[0.24,1],[0,1]])] };
      case 'A': return { adv: 0.90, shapes: [mk([[0,0],[0.23,0],[0.30,0.24],[0.58,0.24],[0.65,0],[0.88,0],[0.56,1],[0.32,1]], [[[0.35,0.42],[0.53,0.42],[0.44,0.74]]])] };
      case 'S': return { adv: 0.86, shapes: [mk([[0.04,0.18],[0.22,0],[0.64,0],[0.82,0.16],[0.82,0.44],[0.66,0.58],[0.30,0.62],[0.26,0.68],[0.26,0.76],[0.34,0.82],[0.58,0.82],[0.66,0.74],[0.80,0.84],[0.64,1],[0.22,1],[0.04,0.84],[0.04,0.58],[0.22,0.44],[0.56,0.39],[0.60,0.33],[0.60,0.24],[0.52,0.18],[0.28,0.18],[0.18,0.28]])] };
      case 'U': return { adv: 0.88, shapes: [mk([[0.22,0],[0.62,0],[0.84,0.20],[0.84,1],[0.60,1],[0.60,0.28],[0.52,0.20],[0.32,0.20],[0.24,0.28],[0.24,1],[0,1],[0,0.20]])] };
      case 'E': return { adv: 0.80, shapes: [mk([[0,0],[0.76,0],[0.76,0.20],[0.24,0.20],[0.24,0.41],[0.68,0.41],[0.68,0.60],[0.24,0.60],[0.24,0.80],[0.76,0.80],[0.76,1],[0,1]])] };
      case 'B': return { adv: 0.86, shapes: [mk([[0,0],[0.62,0],[0.82,0.14],[0.82,0.42],[0.68,0.51],[0.78,0.62],[0.78,0.86],[0.60,1],[0,1]], [[[0.22,0.18],[0.54,0.18],[0.58,0.23],[0.58,0.38],[0.54,0.43],[0.22,0.43]], [[0.22,0.58],[0.52,0.58],[0.56,0.63],[0.56,0.78],[0.52,0.82],[0.22,0.82]]])] };
      case 'L': return { adv: 0.74, shapes: [mk([[0,0],[0.72,0],[0.72,0.22],[0.24,0.22],[0.24,1],[0,1]])] };
      case 'P': return { adv: 0.84, shapes: [mk([[0,0],[0.24,0],[0.24,0.40],[0.62,0.40],[0.82,0.56],[0.82,0.86],[0.62,1],[0,1]], [[[0.24,0.58],[0.54,0.58],[0.58,0.64],[0.58,0.78],[0.54,0.82],[0.24,0.82]]])] };
      case 'N': return { adv: 0.90, shapes: [mk([[0,0],[0.22,0],[0.22,0.64],[0.64,0],[0.86,0],[0.86,1],[0.64,1],[0.64,0.36],[0.22,1],[0,1]])] };
      case 'K': return { adv: 0.88, shapes: [mk([[0,0],[0.24,0],[0.24,0.40],[0.36,0.48],[0.62,0],[0.88,0],[0.54,0.56],[0.86,1],[0.60,1],[0.24,0.58],[0.24,1],[0,1]])] };
      default:  return { adv: 0.44, shapes: [] };
    }
  };
  const put3DText = (mat, text, wx, y0, wz, nx, nz, charH, depth, fid = -1, track = 0.14) => {
    const nLen = Math.hypot(nx, nz) || 1;
    const ux = nx / nLen, uz = nz / nLen;
    const basis = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(uz, 0, -ux),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(ux, 0, uz)
    );
    const items = [];
    let totalU = 0;
    for (let i = 0; i < text.length; i++) {
      const g = _mkGlyphShapes(text[i].toUpperCase());
      items.push({ u: totalU, shapes: g.shapes });
      totalU += g.adv + (i < text.length - 1 ? track : 0);
    }
    const halfU = totalU * 0.5;
    const embed = 0.12;
    const bev = Math.min(depth * 0.07, charH * 0.014);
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
        g.scale(charH, charH, 1.0);
        g.translate((it.u - halfU) * charH, 0, -embed);
        g.applyMatrix4(basis);
        g.translate(wx, y0, wz);
        LMK.put(mat, g, fid);
      }
    }
  };

  /* Helper: Curved Barrel-Vault Arched Steel-and-Glass Canopy (exact ITC Roxy Mas Photo #3!) */
  const putVaultCanopy = (fr, u0, v0, ySpring, spanW, riseH, projD, fid) => {
    const segs = 12;
    const archShape = new THREE.Shape();
    const outerR = spanW * 0.5;
    const thick = 0.65;
    for (let i = 0; i <= segs; i++) {
      const a = Math.PI * (1 - i / segs);
      const ax = Math.cos(a) * outerR, ay = Math.sin(a) * riseH;
      if (i === 0) archShape.moveTo(ax, ay); else archShape.lineTo(ax, ay);
    }
    for (let i = segs; i >= 0; i--) {
      const a = Math.PI * (1 - i / segs);
      archShape.lineTo(Math.cos(a) * (outerR - thick), Math.max(0, Math.sin(a) * (riseH - thick * 0.85)));
    }
    archShape.closePath();
    const basis = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(fr.u[0], 0, fr.u[1]),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(-fr.v[0], 0, -fr.v[1])
    );
    const [wx, wz] = fr.P(u0, v0);
    /* Outer dark-teal steel vault roof shell + translucent smoked-glass skylight infill */
    const gShell = new THREE.ExtrudeGeometry(archShape, { depth: projD, bevelEnabled: false, curveSegments: 2 });
    gShell.applyMatrix4(basis).translate(wx, ySpring, wz);
    LMK.put(matRoxyDeepTeal, gShell, fid);
    /* Front glass lunette infill recessed cleanly inside the arch opening */
    const lunShape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const a = Math.PI * (1 - i / segs);
      const ax = Math.cos(a) * (outerR - thick * 0.8), ay = Math.sin(a) * (riseH - thick * 0.65);
      if (i === 0) lunShape.moveTo(ax, ay); else lunShape.lineTo(ax, ay);
    }
    lunShape.closePath();
    const gLun = new THREE.ExtrudeGeometry(lunShape, { depth: 0.22, bevelEnabled: false, curveSegments: 2 });
    gLun.translate(0, 0, projD - 0.55);
    gLun.applyMatrix4(basis).translate(wx, ySpring, wz);
    LMK.put(matRoxyGlass, gLun, fid);
    /* Bold horizontal blue-teal fascia beam & glowing soffit along front eaves */
    LMK.put(matRoxyDeepTeal, box(fr, u0, v0 - projD * 0.5, ySpring - 0.55, spanW + 0.8, 0.72, projD + 0.5), fid);
    LMK.put(lbGlow,          box(fr, u0, v0 - projD * 0.5, ySpring - 0.68, spanW - 2.4, 0.14, projD - 1.2), fid);
    /* 7 crisp white vertical steel mullions subdividing the curved glass lunette (Photo #3!) */
    for (let k = -3; k <= 3; k++) {
      const mu = k * (spanW * 0.125);
      const frac = Math.min(0.98, Math.abs(mu) / (outerR - thick));
      const mh = Math.sqrt(Math.max(0.05, 1 - frac * frac)) * (riseH - thick * 0.65);
      LMK.put(matWhiteClean, box(fr, u0 + mu, v0 - projD + 0.32, ySpring, 0.22, mh, 0.28), fid);
    }
    /* 4 Cream Travertine Entrance Columns supporting the canopy front */
    for (const cu of [-spanW * 0.44, -spanW * 0.16, spanW * 0.16, spanW * 0.44]) {
      LMK.put(matRoxyCream, cyl(...fr.P(u0 + cu, v0 - projD + 0.55), 0.15, ySpring - 0.4, 0.52, 0.48, 12), fid);
      LMK.put(matAndesite,  cyl(...fr.P(u0 + cu, v0 - projD + 0.55), 0.05, 0.65, 0.64, 0.58, 12), fid);
    }
  };

  /* ============================================================================
     1. ITC ROXY MAS (w121716529) — 1:1 PHOTO #1, #2 (SATELLITE) & #3 REDESIGN!
        - Exact 5F Periwinkle-Blue, Cream & Warm-Peach Pilaster Mall Podium (0..22.5 m)
        - Twin Cylindrical Steel-Blue Glass Corner Rotundas (NW & NE) with curved
          crimson ground awnings & crimson-silver crown rings + 3D "ITC" / "X"
        - True Curved Barrel-Vault Steel-and-Glass Main Entrance Canopy (Photo #3)
        - TRUE 3D EXTRUDED CHANNEL LETTERING ("ITC" navy + "ROXY MAS" white on red bar)
          anchored flush into concrete wall & tower crown — ZERO flat box logos, ZERO floating!
        - Exact L-Shaped Butter-Cream & Powder-Blue 14F Upper Tower (54 m) with curved
          silver-blue cylindrical elevator bay & red-white lattice telecom mast
        - ALL 4 Authentic Satellite Rooftop Quadrants (y = 22 m):
          (1) NE Kidney Resort Pool + 2 Circular Dark-Shingle Gazebos + Tropical Deck
          (2) West Fenced Red/Green Rooftop Tennis Court
          (3) SW Trio of 3 Circular Cooling Towers ("O O O")
          (4) South Landscaped Rooftop Garden Terrace
     ============================================================================ */
  addDet('w121716529', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H_POD = 22.4;
    const H_TOW = r.h || 54.0;
    const rCore = safeInset(scaleR(ring, 0.999), 0.50), rTrim = scaleR(ring, 1.008);
    /* Exact North facade angle from OSM vertices [-2761,-1906] -> [-2659.5,-1907.5] */
    const northAng = Math.atan2(-1907.5 - (-1906.0), -2659.5 - (-2761.0)); // -0.01478 rad!
    const fNorth = frame(-2710.25, -1906.75, northAng); // +u = East, -v = North (outward!)

    /* A. 5-Storey Periwinkle-Blue, Cream & Peach Articulated Mall Podium (0..22.4 m) */
    LMK.put(matAndesite,       ext([scaleR(ring, 1.006)], 0.0, 1.15), fid);
    LMK.put(matRoxyPeriwinkle, ext([rCore], 1.15, H_POD), fid);
    /* Recessed illuminated ground storefront arcade (1.15..4.8 m) */
    LMK.put(matRoxyGlass,      ext([scaleR(ring, 0.999)], 1.25, 4.6), fid);
    LMK.put(lbGlow,            ext([scaleR(ring, 0.996)], 4.55, 4.82), fid);
    /* 2F–3F crisp white-cream horizontal band moldings & recessed dark-blue ribbon windows */
    for (const y of [5.4, 9.8]) {
      LMK.put(matRoxyCream,    ext([rTrim], y - 0.55, y + 0.15), fid);
      LMK.put(matRoxyGlass,    ext([scaleR(ring, 0.999)], y + 0.15, y + 2.35), fid);
    }
    /* 4F–5F Signature Teal-Blue Glazed Upper Mall Arcade (14.0..21.2 m, exact Photo #1 & #3!) */
    LMK.put(matRoxyCream,      ext([rTrim], 13.6, 14.25), fid);
    LMK.put(matRoxyGlass,      ext([scaleR(ring, 1.001)], 14.25, 20.85), fid);
    LMK.put(matRoxyDeepTeal,   ext([scaleR(ring, 1.006)], 17.5, 18.05), fid);
    /* Crisp Stepped Powder-Blue & Deep-Teal Podium Parapet + Warm Travertine Roof Deck (y = H_POD + 0.08 -> ABOVE blue podium top!) */
    LMK.put(matRoxyPeriwinkle, hollowParapet(ring, H_POD - 1.2, H_POD + 1.05, 0.0, 1.25), fid);
    LMK.put(matRoxyDeepTeal,   hollowParapet(ring, H_POD + 1.05, H_POD + 1.55, 0.04, 0.85), fid);
    LMK.put(matRoxyRoofDeck,   ext([safeInset(ring, 1.05) || rCore], H_POD - 0.12, H_POD + 0.08), fid);

    /* Signature Warm Peach-Ochre Vertical Cylindrical Pilasters with Classical Finials along Podium Arcade (Photo #1!) */
    for (const e of edges(ring, 20)) {
      const nBay = Math.max(5, Math.floor(e.l / 9.2));
      for (let k = 1; k < nBay; k++) {
        const s = (k / nBay) * e.l;
        const [px, pz] = e.fr.P(s, -0.35);
        /* Skip center North main entrance portal bay (u = -16..+8) */
        if (pz < -1902 && px > -2726 && px < -2700) continue;
        LMK.put(matRoxyPeriwinkle, box(e.fr, s, -0.25, 1.2, 1.05, 12.6, 0.72), fid);
        LMK.put(matRoxyPeach,      cyl(px, pz, 13.8, 7.6, 0.48, 0.44, 10), fid);
        LMK.put(matRoxyCream,      cyl(px, pz, 21.4, 1.15, 0.62, 0.34, 10), fid);
      }
    }

    /* B. TWIN ICONIC CYLINDRICAL STEEL-BLUE GLASS CORNER ROTUNDAS (NW & NE — Exact Photo #1 & #2!) */
    const buildCornerRotunda = (rx, rz, isNW) => {
      const R = 10.2;
      LMK.put(matAndesite,       cyl(rx, rz, 0.0, 1.2, R + 0.8, R + 0.8, 24), fid);
      LMK.put(matRoxyGlass,      cyl(rx, rz, 1.2, 24.4, R, R, 24), fid);
      /* Horizontal periwinkle-blue & silver spandrel rings */
      for (const y of [4.8, 9.0, 13.2, 17.4, 21.6]) {
        LMK.put(matRoxyPeriwinkle, cyl(rx, rz, y, 0.92, R + 0.42, R + 0.42, 24), fid);
        LMK.put(matRoxyDeepTeal,   cyl(rx, rz, y + 0.92, 0.24, R + 0.48, R + 0.48, 24), fid);
      }
      /* 14 Vertical dark-steel curtain mullions */
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        LMK.put(matRoxyDeepTeal, cyl(rx + Math.cos(a) * (R + 0.16), rz + Math.sin(a) * (R + 0.16), 1.2, 24.2, 0.18, 0.18, 6), fid);
      }
      /* Iconic Curved Crimson-Red & Brushed-Silver Top Crown Band (Photo #1!) + 3D "X" & "ITC" */
      LMK.put(matRoxyCrimson,    cyl(rx, rz, 23.8, 0.72, R + 0.78, R + 0.78, 24), fid);
      LMK.put(matRoxySkyRing,    cyl(rx, rz, 24.52, 1.85, R + 0.55, R + 0.55, 24), fid);
      LMK.put(matRoxyCrimson,    cyl(rx, rz, 26.37, 0.62, R + 0.78, R + 0.78, 24), fid);
      LMK.put(matRoxyDeepTeal,   cyl(rx, rz, 26.95, 0.55, R - 0.6, R - 1.2, 24), fid);
      LMK.put(matAndesite,       cyl(rx, rz, 27.45, 1.65, R * 0.48, R * 0.44, 16), fid);
      /* True 3D crimson "X" & navy "ITC" mounted flush onto outer face of rotunda crown band */
      const angCrown = isNW ? -Math.PI * 0.75 : -Math.PI * 0.25;
      const cnx = Math.cos(angCrown), cnz = Math.sin(angCrown);
      put3DText(mat3DRed, 'X', rx + cnx * (R + 0.52), 24.62, rz + cnz * (R + 0.52), cnx, cnz, 1.72, 0.42, fid);
      put3DText(mat3DBlue, 'ITC', rx + (isNW ? 0.35 : -0.35) * (R + 0.52), 24.75, rz - (R + 0.45), isNW ? 0.32 : -0.32, -0.95, 1.48, 0.38, fid, 0.12);
      /* Iconic Curved Terracotta-Crimson Ribbed Ground Canopy wrapping outer arc (Photo #1!) */
      LMK.put(matRoxyCrimson,    cyl(rx, rz, 4.45, 1.05, R + 3.2, R + 2.4, 24), fid);
      LMK.put(matWhiteClean,     cyl(rx, rz, 4.25, 0.22, R + 3.25, R + 3.25, 24), fid);
      const aStart = isNW ? Math.PI * 0.85 : -Math.PI * 0.85;
      for (let k = 0; k < 6; k++) {
        const a = aStart + (k / 5) * Math.PI * 0.95;
        LMK.put(matDarkCharc, cyl(rx + Math.cos(a) * (R + 2.4), rz + Math.sin(a) * (R + 2.4), 0.1, 4.2, 0.22, 0.20, 8), fid);
      }
    };
    buildCornerRotunda(-2754.0, -1900.0, true);  // NW Corner Rotunda (Jl. Tanjung Selor x Hasyim Ashari)
    buildCornerRotunda(-2666.0, -1901.5, false); // NE Corner Rotunda (East Ruko x Hasyim Ashari)

    /* C. MAIN NORTH ENTRANCE PORTAL, CURVED VAULT CANOPY & TRUE 3D EXTRUDED "ITC / ROXY MAS" (Photo #3!) */
    const entU = -4.0; // Aligns cleanly with N-S Upper Tower nose right behind it!
    /* Cream-Yellow Architectural Entrance Portal Frame flush on North wall (v = -0.85 outward) */
    LMK.put(matRoxyCream,    box(fNorth, entU, 0.2, 1.15, 26.5, H_POD + 1.8, 2.2), fid);
    for (const pu of [-12.4, -8.8, 8.8, 12.4]) {
      LMK.put(matRoxySand,   box(fNorth, entU + pu, -0.95, 1.15, 1.45, H_POD + 1.6, 0.72), fid);
    }
    /* Recessed upper arched glass atrium window directly above "ITC" lettering (exact Photo #3!) */
    LMK.put(matRoxyGlass,    box(fNorth, entU, -0.78, 16.4, 12.5, 6.4, 0.45), fid);
    LMK.put(matRoxyDeepTeal, box(fNorth, entU, -1.02, 19.4, 12.6, 0.26, 0.24), fid);
    for (const mu of [-3.8, 0, 3.8]) LMK.put(matRoxyDeepTeal, box(fNorth, entU + mu, -1.02, 16.4, 0.24, 6.4, 0.24), fid);
    /* Ground entrance glass doors recessed behind vaulted canopy */
    LMK.put(matRoxyGlass,    box(fNorth, entU, -0.90, 1.15, 18.0, 4.6, 0.40), fid);
    LMK.put(matAndesite,     box(fNorth, entU, -4.6,  0.08, 28.0, 0.22, 9.2), fid);
    /* TRUE CURVED ARCHED STEEL-AND-GLASS BARREL-VAULT CANOPY (Photo #3!) */
    putVaultCanopy(fNorth, entU, -0.85, 5.4, 24.8, 3.1, 8.2, fid);
    /* TRUE 3D EXTRUDED CHANNEL LETTERING — ANCHORED FLUSH INTO CREAM PORTAL FACE (ZERO FLOATING!) */
    const [itcX, itcZ] = fNorth.P(entU, -0.90);
    const nOutX = -fNorth.v[0], nOutZ = -fNorth.v[1]; // Exact unit outward North normal!
    /* Giant Bold Deep-Navy 3D "ITC" right above crimson bar (exact Photo #3!) */
    put3DText(mat3DBlue, 'ITC', itcX, 11.45, itcZ, nOutX, nOutZ, 3.85, 0.68, fid, 0.22);
    /* Crisp Crimson-Red 3D Backing Channel Bar + True 3D Extruded White "ROXY MAS" */
    LMK.put(matRoxyCrimson, box(fNorth, entU, -1.05, 9.25, 13.8, 1.72, 0.48), fid);
    const [rmX, rmZ] = fNorth.P(entU, -1.26);
    put3DText(mat3DWhite, 'ROXY MAS', rmX, 9.52, rmZ, nOutX, nOutZ, 1.16, 0.32, fid, 0.16);

    /* D. FLUSH-BOLTED SMARTPHONE FACADE BILLBOARDS (Strictly inside podium bays, ZERO parapet overhang!) */
    const matAdSamsung = mkArchSign(512, 768, 'roxyAdSamV2', (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0f172a'); g.addColorStop(0.55, '#172554'); g.addColorStop(1, '#090d16');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#38bdf8'; c.fillRect(w * 0.28, h * 0.16, w * 0.44, h * 0.46);
      c.fillStyle = '#0f172a'; c.fillRect(w * 0.31, h * 0.19, w * 0.38, h * 0.40);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 58px sans-serif'; c.fillText('SAMSUNG', w * 0.5, h * 0.74);
      c.fillStyle = '#93c5fd'; c.font = '700 30px sans-serif'; c.fillText('GALAXY S25 ULTRA', w * 0.5, h * 0.85);
    }, 'vec3(0.82, 0.90, 1.0)', 1.65);
    const matAdOppo = mkArchSign(512, 640, 'roxyAdOppoV2', (c, w, h) => {
      c.fillStyle = '#057a4b'; c.fillRect(0, 0, w, h * 0.36);
      c.fillStyle = '#f8fafc'; c.fillRect(0, h * 0.36, w, h * 0.64);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 84px sans-serif'; c.fillText('OPPO', w * 0.5, h * 0.19);
      c.fillStyle = '#0f172a'; c.font = '800 56px sans-serif'; c.fillText('Reno13 5G', w * 0.5, h * 0.60);
      c.fillStyle = '#057a4b'; c.font = '700 32px sans-serif'; c.fillText('AI PORTRAIT EXPERT', w * 0.5, h * 0.78);
    }, 'vec3(0.84, 1.0, 0.90)', 1.55);
    const matAdVivo = mkArchSign(512, 640, 'roxyAdVivoV2', (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#1e40af'); g.addColorStop(1, '#0c1f5c');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 94px sans-serif'; c.fillText('vivo', w * 0.5, h * 0.36);
      c.fillStyle = '#bfdbfe'; c.font = '700 36px sans-serif'; c.fillText('V40 ZEISS 5G', w * 0.5, h * 0.64);
    }, 'vec3(0.78, 0.92, 1.0)', 1.60);
    const matAdXiaomi = mkArchSign(512, 640, 'roxyAdMiV2', (c, w, h) => {
      c.fillStyle = '#ea580c'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff'; c.fillRect(w * 0.25, h * 0.16, w * 0.50, h * 0.36);
      c.fillStyle = '#ea580c'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 86px sans-serif'; c.fillText('mi', w * 0.5, h * 0.34);
      c.fillStyle = '#ffffff'; c.font = '800 44px sans-serif'; c.fillText('XIAOMI 15', w * 0.5, h * 0.72);
    }, 'vec3(1.0, 0.85, 0.70)', 1.60);
    /* Bolted flush on steel backing frames strictly inside flat podium bays (ZERO rotunda overlap!) */
    for (const [bu, bw, bh, by, matAd] of [
      [-24.2, 9.6, 11.4, 11.8, matAdOppo],
      [ 16.2, 8.8, 12.6, 12.2, matAdSamsung],
      [ 27.6, 7.6, 10.6, 11.8, matAdVivo],
    ]) {
      LMK.put(matDarkCharc, box(fNorth, bu, -0.55, by - bh * 0.5, bw + 0.45, bh + 0.45, 0.34), fid);
      putArchSign(matAd, bw, bh, fNorth, bu, -0.78, by, Math.PI);
    }
    /* 4th Billboard (Xiaomi) mounted cleanly flush on West podium facade facing Jl. Tanjung Selor! */
    const fWestPod = frame(-2760.2, -1852.0, Math.PI * 0.5);
    LMK.put(matDarkCharc, box(fWestPod, -8.0, 0.55, 6.2, 8.4, 11.2, 0.34), fid);
    putArchSign(matAdXiaomi, 8.0, 10.6, fWestPod, -8.0, 0.78, 11.8, 0);

    /* E. EXACT L-SHAPED 14-STOREY BUTTER-CREAM & POWDER-BLUE UPPER TOWER (Apartemen ITC Roxy Mas, y = 22..54 m!)
          Perimeter piers placed STRICTLY along outer corners/edges (NEVER covering window faces!) */
    const fTow = frame(-2715.0, -1861.0, northAng);
    const buildLTowerWing = (u, v, L, D, H) => {
      const y0 = H_POD + 0.05;
      const dh = H - y0;
      LMK.put(matRoxyCream, box(fTow, u, v, y0, L, dh, D), fid);
      /* 9 upper residential floors: crisp recessed steel-blue glass windows + powder-blue horizontal ribbon spandrels (Photo #1!) */
      for (let y = y0 + 2.0; y < H - 2.6; y += 3.15) {
        LMK.put(matRoxyGlass,      box(fTow, u, v, y, L + 0.34, 1.52, D + 0.34), fid);
        LMK.put(matRoxyPeriwinkle, box(fTow, u, v, y + 1.52, L + 0.48, 0.58, D + 0.48), fid);
      }
      /* Crisp butter-cream perimeter vertical piers along North/South faces ONLY (width 0.85 m, depth 0.78 m -> NEVER covers windows!) */
      const nU = Math.max(3, Math.round(L / 6.0));
      for (let k = 0; k <= nU; k++) {
        const pu = u - L * 0.5 + (k / nU) * L;
        LMK.put(matRoxyCream, box(fTow, pu, v - D * 0.5 - 0.14, y0, 0.92, dh + 0.30, 0.78), fid);
        LMK.put(matRoxyCream, box(fTow, pu, v + D * 0.5 + 0.14, y0, 0.92, dh + 0.30, 0.78), fid);
      }
      /* Perimeter vertical piers along West/East faces ONLY (thickness 0.78 m -> NEVER spans full L!) */
      const nV = Math.max(3, Math.round(D / 6.0));
      for (let k = 1; k < nV; k++) {
        const pv = v - D * 0.5 + (k / nV) * D;
        LMK.put(matRoxyCream, box(fTow, u - L * 0.5 - 0.14, pv, y0, 0.78, dh + 0.30, 0.92), fid);
        LMK.put(matRoxyCream, box(fTow, u + L * 0.5 + 0.14, pv, y0, 0.78, dh + 0.30, 0.92), fid);
      }
      /* Stepped Periwinkle & Deep-Teal Upper Crown Parapet + Rooftop Penthouse Core */
      LMK.put(matRoxyPeriwinkle, box(fTow, u, v, H - 1.2, L + 0.95, 1.65, D + 0.95), fid);
      LMK.put(matRoxyDeepTeal,   box(fTow, u, v, H + 0.45, L + 1.15, 0.52, D + 1.15), fid);
      LMK.put(matRoxyRoofDeck,   box(fTow, u, v, H - 0.05, L - 1.2,  0.35, D - 1.2), fid);
      LMK.put(matRoxyCream,      box(fTow, u, v, H + 0.25, L * 0.36, 2.8,  D * 0.36), fid);
    };
    buildLTowerWing(0.0,   -1.0, 22.0, 72.0, H_TOW);        // Wing 1: N-S Center-West Spine (right behind main entrance!)
    buildLTowerWing(18.5,  22.0, 58.0, 21.5, H_TOW - 1.2);  // Wing 2: E-W South-East Wing (100% clear of SE chamfer!)

    /* Signature Curved Silver-Blue Cylindrical Glass Elevator/Stair Bays projecting on Tower Noses (Photo #1!) */
    for (const [bu, bv, bh, br] of [
      [  4.5, -36.8, H_TOW + 1.2, 5.2], // North Nose Curved Bay (exact feature at front of yellow tower in Photo #1!)
      [ 47.5,  22.0, H_TOW,       4.6], // East Wing End Curved Bay (cleanly inside East edge!)
      [-11.0,  33.5, H_TOW + 0.2, 4.4], // SW Corner Bay
    ]) {
      const [bx, bz] = fTow.P(bu, bv);
      LMK.put(matRoxyGlass,      cyl(bx, bz, H_POD + 0.05, bh - H_POD, br, br, 16), fid);
      for (let y = H_POD + 2.2; y < bh - 1.0; y += 3.15) {
        LMK.put(matRoxySkyRing,  cyl(bx, bz, y + 1.48, 0.55, br + 0.24, br + 0.24, 16), fid);
      }
      LMK.put(matRoxyDeepTeal,   cyl(bx, bz, bh, 0.85, br + 0.35, br + 0.35, 16), fid);
    }

    /* TRUE 3D EXTRUDED CROWN LETTERING ON UPPER TOWER — Embedded flush & 100% clear of Wing 1 (u = +11.0..+46.0)! */
    const [twNX, twNZ] = fTow.P(29.2, 10.9);
    LMK.put(matRoxyCream, box(fTow, 29.2, 11.2, H_TOW - 4.6, 29.5, 3.8, 0.72), fid);
    put3DText(mat3DBlue,  'ITC ROXY MAS', twNX, H_TOW - 4.05, twNZ, nOutX, nOutZ, 2.55, 0.62, fid, 0.14);
    const [twSX, twSZ] = fTow.P(18.5, 33.1);
    LMK.put(matRoxyCream, box(fTow, 18.5, 32.8, H_TOW - 4.8, 34.0, 4.2, 0.72), fid);
    put3DText(mat3DBlue,  'ITC ROXY MAS', twSX, H_TOW - 4.2, twSZ, -nOutX, -nOutZ, 2.90, 0.62, fid, 0.16);
    const [twWX, twWZ] = fTow.P(-11.4, -2.0);
    LMK.put(matRoxyCream, box(fTow, -11.1, -2.0, H_TOW - 4.2, 0.72, 4.2, 36.0), fid);
    put3DText(mat3DBlue,  'ITC ROXY MAS', twWX, H_TOW - 3.6, twWZ, -fTow.u[0], -fTow.u[1], 3.00, 0.65, fid, 0.16);

    /* Iconic Red-and-White Lattice Telecom Antenna Mast rising from Tower L-Core (Photo #1!) */
    const [tx, tz] = fTow.P(-2.0, 20.0);
    for (let seg = 0; seg < 6; seg++) {
      const sy = H_TOW + 0.8 + seg * 3.1;
      const r0 = 2.0 - seg * 0.25, r1 = 2.0 - (seg + 1) * 0.25;
      LMK.put(seg % 2 === 0 ? spbuRed : matWhiteClean, cyl(tx, tz, sy, 3.1, r0, r1, 4), fid);
    }
    LMK.put(spireM,  cyl(tx, tz, H_TOW + 19.4, 4.4, 0.14, 0.05, 6), fid);
    LMK.put(spbuRed, cyl(tx, tz, H_TOW + 23.6, 0.48, 0.30, 0.30, 8), fid);

    /* F. ALL 4 AUTHENTIC PODIUM ROOFTOP QUADRANTS (y = H_POD + 0.08 -> on top of warm travertine roof deck!) */
    {
      const yR = H_POD + 0.08;
      /* 1) NE QUADRANT: RESORT KIDNEY SWIMMING POOL + 2 CIRCULAR DARK-SHINGLE GAZEBOS + TROPICAL DECK! */
      for (const [px, pz, rx, rz, ang] of [
        [-2679.5, -1885.5, 7.6, 9.6,  0.22],
        [-2685.5, -1877.0, 7.2, 8.4, -0.35],
        [-2675.5, -1874.5, 6.2, 7.2,  0.15],
      ]) {
        const gCop = new THREE.CylinderGeometry(1, 1, 0.28, 22);
        gCop.scale(rx + 1.05, 1, rz + 1.05); gCop.rotateY(ang); gCop.translate(px, yR + 0.14, pz);
        LMK.put(matWhiteClean, gCop, fid);
        const gWat = new THREE.CylinderGeometry(1, 1, 0.26, 22);
        gWat.scale(rx, 1, rz); gWat.rotateY(ang); gWat.translate(px, yR + 0.22, pz);
        LMK.put(matPoolWater, gWat, fid);
      }
      /* 2 Circular Dark-Shingle Resort Gazebos / Cabanas (100% clear of NE Rotunda r=10.2!) */
      for (const [gx, gz, gr] of [[-2688.5, -1874.0, 4.8], [-2668.5, -1886.0, 3.7]]) {
        LMK.put(matAndesite,   cyl(gx, gz, yR, 0.35, gr + 0.4, gr + 0.5, 14), fid);
        LMK.put(matGazeboRoof, cyl(gx, gz, yR + 3.1, 2.25, gr + 0.85, 0.45, 14), fid);
        LMK.put(lbGlow,        cyl(gx, gz, yR + 2.85, 0.22, gr * 0.42, gr * 0.42, 10), fid);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          LMK.put(woodLM, cyl(gx + Math.cos(a) * (gr - 0.55), gz + Math.sin(a) * (gr - 0.55), yR + 0.35, 2.85, 0.16, 0.14, 6), fid);
        }
      }
      /* Poolside white sun loungers, parasols & rooftop lush garden beds around NE courtyard */
      for (const [lx, lz] of [[-2697, -1892], [-2697, -1885], [-2697, -1866], [-2669, -1868], [-2669, -1861]]) {
        LMK.put(matWhiteClean, box(frame(lx, lz, 0), 0, 0, yR + 0.06, 2.2, 0.38, 1.05), fid);
        LMK.put(woodLM,        cyl(lx + 1.4, lz, yR + 0.06, 2.35, 0.05, 0.04, 6), fid);
        LMK.put(matWhiteClean, cyl(lx + 1.4, lz, yR + 2.25, 0.46, 1.55, 0.16, 10), fid);
      }
      for (const [gx, gz, gw, gd] of [[-2686, -1899, 22, 3.6], [-2663.5, -1871, 4.0, 26], [-2686, -1854, 24, 3.8]]) {
        LMK.put(matAndesite, box(frame(gx, gz, 0), 0, 0, yR, gw, 0.48, gd), fid);
        LMK.put(w1Green,     box(frame(gx, gz, 0), 0, 0, yR + 0.45, gw - 0.7, 0.16, gd - 0.7), fid);
      }
      for (const [px, pz] of [[-2696, -1898], [-2681, -1899], [-2664, -1877], [-2664, -1862], [-2692, -1854], [-2676, -1854]]) {
        putPalm(px, pz, yR + 0.45, 5.2, 2.1, fid);
      }

      /* 2) WEST-NORTH QUADRANT: FENCED ROOFTOP TENNIS COURT (exact red/green court in Photo #2!) */
      const fTen = frame(-2742.5, -1864.0, northAng);
      LMK.put(matTennisRed, box(fTen, 0, 0, yR + 0.04, 21.0, 0.10, 39.0), fid);
      LMK.put(matTennisGrn, box(fTen, 0, 0, yR + 0.12, 13.4, 0.08, 28.0), fid);
      LMK.put(matWhiteClean, box(fTen,  0, -13.9, yR + 0.19, 13.4, 0.04, 0.20), fid);
      LMK.put(matWhiteClean, box(fTen,  0,  13.9, yR + 0.19, 13.4, 0.04, 0.20), fid);
      LMK.put(matWhiteClean, box(fTen, -6.6, 0,   yR + 0.19, 0.20, 0.04, 28.0), fid);
      LMK.put(matWhiteClean, box(fTen,  6.6, 0,   yR + 0.19, 0.20, 0.04, 28.0), fid);
      LMK.put(matWhiteClean, box(fTen,  0,   0,   yR + 0.22, 14.2, 0.98, 0.10), fid);
      for (const sd of [-1, 1]) {
        LMK.put(matRoxyFenceNet, box(fTen, sd * 10.4, 0, yR + 0.14, 0.08, 3.6, 38.8), fid);
        LMK.put(matRoxyFenceNet, box(fTen, 0, sd * 19.4, yR + 0.14, 20.8, 3.6, 0.08), fid);
        for (let dv = -19; dv <= 19; dv += 9.5) LMK.put(matDarkCharc, cyl(...fTen.P(sd * 10.4, dv), yR + 0.14, 3.8, 0.08, 0.07, 6), fid);
      }

      /* 3) SOUTH-WEST QUADRANT: 3 ICONIC CIRCULAR COOLING TOWERS ("O O O" in Photo #2!) */
      const fMech = frame(-2743.5, -1820.5, northAng);
      LMK.put(matAndesite, box(fMech, 0, 0, yR, 21.5, 0.22, 34.0), fid);
      for (const [dv, mr] of [[-10.2, 3.8], [0.0, 3.8], [10.2, 3.8]]) {
        const [mx, mz] = fMech.P(-1.5, dv);
        LMK.put(matWhiteClean, cyl(mx, mz, yR + 0.22, 4.4, mr, mr * 0.94, 18), fid);
        LMK.put(matDarkCharc,  cyl(mx, mz, yR + 4.35, 0.55, mr * 0.68, mr * 0.62, 16), fid);
        LMK.put(matCoolGrey,   cyl(mx, mz, yR + 2.2,  0.38, mr + 0.18, mr + 0.18, 18), fid);
      }
      LMK.put(matCoolGrey, box(fMech, 6.2, 0, yR + 0.22, 4.8, 3.2, 28.0), fid);

      /* 4) SOUTH ROOFTOP GARDEN TERRACE (100% INSIDE the diagonal SE chamfer [-2701.5,-1804] -> [-2658.5,-1837]!) */
      LMK.put(matAndesite, box(frame(-2711.5, -1813.0, northAng), 0, 0, yR, 25.0, 0.45, 9.6), fid);
      LMK.put(w1Green,     box(frame(-2711.5, -1813.0, northAng), 0, 0, yR + 0.42, 23.4, 0.16, 8.0), fid);
      for (const px of [-2720, -2711.5, -2703]) putPalm(px, -1813.0, yR + 0.45, 4.8, 1.95, fid);
    }

    /* G. NORTH FRONT PLAZA, CURVED HEDGE BERM, WHITE PICKET FENCE, MERAH-PUTIH FLAGPOLE,
          YELLOW TENANT PYLON, SILVER MONUMENT TOTEM & SECURITY GATEHOUSES (Photo #1 & #3!) */
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
    const fPlaza = frame(-2710.25, -1918.2, northAng);
    LMK.put(matPlazaStone, box(fPlaza, 0, 0, 0.06, 108.0, 0.14, 20.5), -1);
    /* Curved lush green landscaped berm along North front curb + low blue-white Samsung/OPPO sign wall (Photo #1!) */
    for (const [bu, bw] of [[-33.0, 26.0], [26.0, 28.0]]) {
      LMK.put(matAndesite, box(fPlaza, bu, -7.8, 0.16, bw, 0.46, 3.8), -1);
      LMK.put(w1Green,     box(fPlaza, bu, -7.8, 0.58, bw - 0.6, 0.14, 3.2), -1);
      for (let su = bu - bw * 0.44; su <= bu + bw * 0.44; su += 3.4) {
        const [sx, sz] = fPlaza.P(su, -7.8);
        window.__EXTRA_SHRUBS.push([sx, 0.62, sz, su * 0.4, 2.05, 1.32, 1.95, 0.17, 0.50, 0.19]);
      }
    }
    const matLowWallSign = mkArchSign(1024, 160, 'roxyLowWallBrand', (c, w, h) => {
      c.fillStyle = '#0f3673'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 72px sans-serif';
      c.fillText('SAMSUNG   ·   OPPO   ·   XIAOMI   ·   vivo', w * 0.5, h * 0.52);
    }, 'vec3(0.92, 0.96, 1.0)', 1.45);
    LMK.put(matRoxyCobalt, box(fPlaza, 26.0, -9.8, 0.16, 22.0, 2.15, 0.46), -1);
    putArchSign(matLowWallSign, 21.4, 1.92, fPlaza, 26.0, -10.08, 1.24, Math.PI);

    /* Real Wind-Animated Royal Palms & Angsana Trees lining North Plaza (NO fake box-cross palms!) */
    for (const [pu, sp] of [[-46, 3], [-36, 3], [-24, 3], [14, 3], [24, 3], [36, 11], [46, 3]]) {
      const [wx, wz] = fPlaza.P(pu, -7.8);
      ctx.state.EXTRA_TREES.push([wx, wz, sp, 1.12, 0.70, 2]);
    }

    /* White Iron Picket Security Fence & Terracotta Flower Pots + Indonesian Merah-Putih Flagpole right at Main Entrance (Photo #3!) */
    for (const fu of [-16.5, 9.5]) {
      LMK.put(matWhiteClean, box(fPlaza, fu, -3.5, 0.20, 7.6, 0.14, 0.14), -1);
      LMK.put(matWhiteClean, box(fPlaza, fu, -3.5, 1.45, 7.6, 0.12, 0.12), -1);
      for (let du = -3.6; du <= 3.6; du += 0.6) {
        LMK.put(matWhiteClean, cyl(...fPlaza.P(fu + du, -3.5), 0.22, 1.38, 0.04, 0.04, 5), -1);
      }
      /* Terracotta flower pots flanking entrance sidewalk (Photo #3 foreground!) */
      for (const du of [-2.4, 2.4]) {
        const [tx, tz] = fPlaza.P(fu + du, -4.6);
        LMK.put(matTerra, cyl(tx, tz, 0.18, 0.72, 0.36, 0.48, 10), -1);
        window.__EXTRA_SHRUBS.push([tx, 0.88, tz, du, 1.05, 0.82, 1.05, 0.20, 0.54, 0.22]);
      }
    }
    /* Merah-Putih Flagpole directly in front of arched canopy (exact Photo #3!) */
    const [flX, flZ] = fPlaza.P(entU + 1.5, -5.2);
    LMK.put(matAndesite,   cyl(flX, flZ, 0.18, 0.55, 0.58, 0.48, 8), -1);
    LMK.put(spireM,        cyl(flX, flZ, 0.70, 10.6, 0.09, 0.05, 8), -1);
    LMK.put(spbuRed,       box(frame(flX + 1.15, flZ, 0.22), 0, 0, 9.95, 2.2, 0.78, 0.06), -1);
    LMK.put(matWhiteClean, box(frame(flX + 1.15, flZ, 0.22), 0, 0, 9.17, 2.2, 0.78, 0.06), -1);

    /* Iconic Tall Golden-Yellow & Red Tenant/McDonald's Pylon Pole right beside Entrance (Photo #1!) */
    const [mcX, mcZ] = fPlaza.P(entU + 15.5, -8.8);
    LMK.put(matAndesite,   cyl(mcX, mcZ, 0.14, 0.85, 0.72, 0.62, 10), -1);
    LMK.put(matDarkCharc,  cyl(mcX, mcZ, 0.95, 13.8, 0.34, 0.26, 10), -1);
    LMK.put(matRoxyCrimson, box(frame(mcX, mcZ, northAng), 0, 0, 11.4, 3.8, 1.55, 0.75), -1);
    LMK.put(mat3DGold,     cyl(mcX - 0.65, mcZ, 13.0, 2.6, 0.36, 0.28, 10), -1);
    LMK.put(mat3DGold,     cyl(mcX + 0.65, mcZ, 13.0, 2.6, 0.36, 0.28, 10), -1);
    LMK.put(mat3DGold,     box(frame(mcX, mcZ, northAng), 0, 0, 15.2, 2.6, 0.45, 0.42), -1);

    /* Sleek Brushed-Silver & Blue Cylindrical Vertical Monument Totem (exact Photo #1 foreground-left!) */
    const [pyX, pyZ] = fPlaza.P(43.5, -8.8);
    LMK.put(matAndesite,   cyl(pyX, pyZ, 0.14, 0.95, 1.35, 1.25, 16), -1);
    LMK.put(matCoolGrey,   cyl(pyX, pyZ, 1.05, 10.4, 0.92, 0.88, 16), -1);
    LMK.put(matRoxyCobalt, cyl(pyX, pyZ, 11.45, 1.95, 0.96, 0.96, 16), -1);
    LMK.put(matRoxySkyRing, cyl(pyX, pyZ, 13.4, 0.48, 1.02, 0.82, 16), -1);
    put3DText(mat3DWhite, 'ITC', pyX, 11.85, pyZ - 0.90, 0, -1, 0.78, 0.24, -1, 0.12);

    /* Entry/Exit Parking Security Gatehouses + Red-White Barrier Arms (NW & NE access mouths!) */
    for (const [gx, gz, yaw] of [[-2765.0, -1917.5, 0], [-2653.5, -1917.0, 0]]) {
      const fg = frame(gx, gz, yaw);
      LMK.put(matAndesite,    box(fg, 0, 0, 0.12, 2.4, 0.22, 2.8), -1);
      LMK.put(matWhiteClean,  box(fg, 0, 0, 0.34, 1.9, 2.35, 2.2), -1);
      LMK.put(matRoxyGlass,   box(fg, 0, 0, 1.25, 2.0, 1.05, 1.6), -1);
      LMK.put(matRoxyCobalt,  box(fg, 0, 0, 2.68, 2.8, 0.32, 3.0), -1);
      LMK.put(spbuRed,        box(fg, -2.6, 0, 1.05, 3.6, 0.12, 0.12), -1);
      LMK.put(matWhiteClean,  box(fg, -1.7, 0, 1.05, 0.8, 0.14, 0.14), -1);
      LMK.put(matWhiteClean,  box(fg, -3.5, 0, 1.05, 0.8, 0.14, 0.14), -1);
    }

    /* Plaza benches & warm pedestrian bollards */
    for (const bx of [-30, -19, 19, 30]) {
      const [wx, wz] = fPlaza.P(bx, -2.6);
      putBench(wx, wz, northAng, 0.22);
    }

    ctx.CUSTOM_STERILE_RECTS.push([-2774, -2652, -1929, -1905]);
    ctx.CUSTOM_NO_TREE_RECTS.push([-2774, -2652, -1929, -1905]);
    void cx; void cz;
  });

  /* ============================================================================
     2. KOMPLEKS RUKO NIAGA ITC ROXY MAS (Blok A–E), BANK BRI ROXY & MASJID JAMI AR-RAHMAT
        Authentic Jakarta Roxy gadget-district 4-storey shophouses (NO garish cyan boxes!),
        corporate Bank BRI Jakarta Roxy with 3D "BRI" lettering, & Masjid Jami Ar-Rahmat dome!
     ============================================================================ */
  const RUKO_BRANDS = [
    ['ERAFONE · ROXY MAS',      '#b91c1c', '#ffffff', '#fbbf24'],
    ['XL CENTER · ROXY',        '#1d4ed8', '#ffffff', '#38bdf8'],
    ['SERVICE iBOX · AASP',     '#0f172a', '#ffffff', '#38bdf8'],
    ['TELKOMSEL GRAPARI',       '#c8102e', '#ffffff', '#f8fafc'],
    ['RAKKIPANDA · GADGET',     '#1e293b', '#ffffff', '#f59e0b'],
    ['XIAOMI EXCLUSIVE SVC',    '#ea580c', '#ffffff', '#fef08a'],
    ['BCA KCP ROXY MAS',        '#003d8f', '#ffffff', '#f59e0b'],
    ['OPPO & vivo SERVICE',     '#057a4b', '#ffffff', '#a7f3d0'],
  ];
  const RUKO_WALLS = [matRoxyCream, matWhiteClean, matRoxySand, matCoolGrey];
  const RUKO_AWNS  = [matRoxyDeepTeal, matRoxyCrimson, matBriOrange, matRoxyCobalt];
  ['w498780229', 'w498780255', 'w498780228', 'w498780358', 'w498780394', 'w498735825', 'w498735821', 'w498735818'].forEach((rid, idx) => {
    addDet(rid, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h || 14;
      const wallM = RUKO_WALLS[idx % RUKO_WALLS.length];
      const awnM  = rid === 'w498735825' ? matBriOrange : RUKO_AWNS[idx % RUKO_AWNS.length];
      LMK.put(matAndesite,  ext([scaleR(ring, 1.006)], 0, 0.9), fid);
      LMK.put(wallM,        ext([safeInset(scaleR(ring, 0.998), 0.50)], 0.9, H), fid);
      /* Recessed dark-glass ground retail bays + cantilevered metal shop awning */
      LMK.put(matRoxyGlass, ext([scaleR(ring, 0.998)], 1.0, 3.9), fid);
      LMK.put(awnM,         ext([scaleR(ring, 1.042)], 3.9, 4.55), fid);
      /* Crisp 2F–4F ruko recessed window bands & concrete sun-shades */
      for (let y = 5.3; y < H - 1.2; y += 3.35) {
        LMK.put(w1SkyGlass,    ext([scaleR(ring, 1.001)], y, y + 1.75), fid);
        LMK.put(matWhiteClean, ext([scaleR(ring, 1.016)], y + 1.75, y + 2.08), fid);
      }
      /* Realistic charcoal-slate roof parapet + rooftop water tanks & AC condensers */
      LMK.put(matDarkCharc,  hollowParapet(ring, H - 0.3, H + 0.85, 0.0, 0.65), fid);
      LMK.put(matAndesite,   ext([safeInset(ring, 0.65) || scaleR(ring, 0.92)], H - 0.3, H + 0.05), fid);
      LMK.put(matCoolGrey,   ext([scaleR(ring, 0.42)], H + 0.05, H + 1.35), fid);
      LMK.put(matRoxyCobalt, cyl(cx + 2.2, cz - 1.5, H + 0.1, 1.65, 0.72, 0.72, 10), fid);
      LMK.put(matRoxyCobalt, cyl(cx - 2.2, cz + 1.5, H + 0.1, 1.65, 0.72, 0.72, 10), fid);
      const es = longestEdges(ring, 12);
      for (const e of es.slice(0, 2)) {
        const nU = Math.max(2, Math.floor(e.l / 5.0));
        for (let k = 0; k <= nU; k++) LMK.put(matWhiteClean, box(e.fr, (k / nU) * e.l, -0.32, 0.9, 0.38, H - 0.8, 0.46), fid);
      }
      if (es[0]) {
        const [title, bg, fg, acc] = rid === 'w498735825' ? RUKO_BRANDS[5] : RUKO_BRANDS[idx % RUKO_BRANDS.length];
        const sMat = makeLabelSign(`roxyRukoSign_${idx}`, title, null, bg, fg, acc, 768, 160);
        placeSignOnEdge(es[0], cx, cz, 4.95, Math.min(18, es[0].l * 0.54), 1.95, sMat, 1.18);
      }
    });
  });

  /* 2B. BANK BRI JAKARTA ROXY OFFICE BRANCH (w498735793, x: -2540..-2519, z: -1907.5..-1870.5, h: 22 m)
         Sleek corporate BRI royal-blue glass & silver ACP fin office tower + TRUE 3D "BRI" lettering! */
  addDet('w498735793', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 22.0;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.012)], 0, 1.2), fid);
    LMK.put(matWhiteClean, ext([safeInset(scaleR(ring, 0.998), 0.50)], 1.2, H), fid);
    LMK.put(matRoxyGlass,  ext([scaleR(ring, 0.998)], 1.8, H - 2.2), fid);
    for (let y = 4.8; y < H - 2.4; y += 3.6) {
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.012)], y, y + 0.52), fid);
    }
    /* Signature BRI Royal Blue Crown Band + Orange Accent Stripe */
    LMK.put(matBriBlue,    ext([scaleR(ring, 1.018)], H - 2.6, H + 1.2), fid);
    LMK.put(matBriOrange,  ext([scaleR(ring, 1.022)], H - 2.95, H - 2.55), fid);
    LMK.put(matAndesite,   ext([scaleR(ring, 0.58)], H + 1.2, H + 2.8), fid);
    /* Vertical silver architectural fins on all sides */
    for (const e of edges(ring, 12)) {
      const nB = Math.max(3, Math.floor(e.l / 4.2));
      for (let k = 0; k <= nB; k++) LMK.put(matWhiteClean, box(e.fr, (k / nB) * e.l, -0.32, 1.2, 0.36, H - 3.6, 0.55), fid);
    }
    /* Porte-cochere blue-orange entrance canopy facing North (Jl. KH Hasyim Ashari) + TRUE 3D "BRI" letters! */
    const fBri = frame(cx, -1907.5, 0);
    LMK.put(matBriBlue,    box(fBri, 0, -2.6, 4.6, 12.5, 0.65, 5.2), fid);
    LMK.put(matBriOrange,  box(fBri, 0, -5.2, 4.6, 12.6, 0.24, 0.24), fid);
    for (const sx of [-5.2, 5.2]) LMK.put(matWhiteClean, cyl(cx + sx, -1912.2, 0.1, 4.55, 0.32, 0.30, 8), fid);
    put3DText(mat3DWhite, 'BRI', cx, H - 1.95, -1907.8, 0, -1, 2.35, 0.52, fid, 0.16);
    put3DText(mat3DWhite, 'BRI', cx - 10.6, H - 1.95, cz, -1, 0, 2.20, 0.48, fid, 0.16);
  });

  /* 2C. MASJID JAMI AR-RAHMAT (w492482608, x: -2463..-2445, z: -1870..-1855.5)
         Authentic Jakarta neighborhood mosque: white plastered hall, emerald-green dome, golden crescent finial! */
  addDet('w492482608', ({ fid, ring, scaleR, cx, cz }) => {
    const H = 8.4;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.03)], 0, 0.8), fid);
    LMK.put(matWhiteClean, ext([safeInset(scaleR(ring, 0.998), 0.50)], 0.8, H), fid);
    LMK.put(matSwEmerald,  ext([scaleR(ring, 1.02)], H - 0.8, H + 0.55), fid);
    LMK.put(matRoxyGlass,  ext([scaleR(ring, 0.998)], 2.2, 5.8), fid);
    /* Octagonal Drum + Ribbed Emerald Dome + Golden Finial Spire */
    LMK.put(matWhiteClean, cyl(cx, cz, H + 0.5, 2.2, 5.2, 5.2, 8), fid);
    const gDome = new THREE.SphereGeometry(5.1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
    gDome.translate(cx, H + 2.6, cz);
    LMK.put(matSwEmerald, gDome, fid);
    LMK.put(goldM, cyl(cx, cz, H + 7.6, 2.4, 0.14, 0.04, 8), fid);
    LMK.put(goldM, new THREE.SphereGeometry(0.32, 8, 8).translate(cx, H + 9.2, cz), fid);
  });

  /* ============================================================================
     3. ROXY SQUARE (w494066797) — 1:1 FOTO STREET VIEW (roxy_square.jpg):
        - Teras penahan batu andesit gelap + ramp & pagar perak di sepanjang Jl. Kyai Tapa
        - Fasad lengkung panel ACP krem (46 titik poligon OSM!) + 2 bay louver abu miring
        - Drum sudut kaca biru barat (-3176, -1893) bermahkota cincin pergola baja putih melayang!
        - Atrium spider-glass tengah + kanopi lengkung besar + huruf merah ROXY SQUARE
        - Menara sirip abu bertingkat (6 sirip horizontal) + teras putih bertingkat di atas!
     ============================================================================ */
  addDet('w494066797', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 26;
    /* Teras penahan andesit gelap + pagar tepi perak (persis foto Jl. Kyai Tapa!) */
    LMK.put(matAndesite,    ext([scaleR(ring, 1.016)], 0, 3.4), fid);
    LMK.put(matWhiteClean,  ext([scaleR(ring, 1.022)], 3.4, 3.85), fid);
    /* Badan utama panel ACP krem melengkung (3.8..18.5 m) */
    LMK.put(matRoxySqCream, ext([safeInset(scaleR(ring, 1.004), 0.50)], 3.85, 18.6), fid);
    /* Pita jendela kaca dasar di atas teras + sabuk kaca gelap lantai tengah */
    LMK.put(matRoxyGlass,   ext([scaleR(ring, 1.004)], 4.0, 6.8), fid);
    LMK.put(matDarkCharc,   ext([scaleR(ring, 1.006)], 8.6, 10.2), fid);
    LMK.put(matDarkCharc,   ext([scaleR(ring, 1.006)], 13.8, 15.1), fid);
    LMK.put(w1Champ,        ext([scaleR(ring, 1.018)], 18.4, 19.2), fid);
    /* Teras Lengkung Atas Putih Bertingkat (Lantai 5–7 mundur rapi + mahkota miring!) */
    LMK.put(matWhiteClean,  ext([scaleR(ring, 0.88)], 19.2, 22.8), fid);
    LMK.put(matDarkCharc,   ext([scaleR(ring, 0.886)], 20.2, 21.8), fid);
    LMK.put(matWhiteClean,  ext([scaleR(ring, 0.76)], 22.8, H), fid);
    LMK.put(matDarkCharc,   ext([scaleR(ring, 0.766)], 23.6, 25.0), fid);
    LMK.put(matRoxySqLouver,ext([scaleR(ring, 0.56)], H, H + 2.6), fid);

    /* DRUM SUDUT KACA BIRU BARAT + CINCIN PERGOLA BAJA PUTIH MELAYANG (ciri khas kanan foto roxy_square.jpg!) */
    const dxW = -3176.0, dzW = -1893.5;
    LMK.put(matRoxySqLouver, cyl(dxW, dzW, 3.8, 3.6, 11.8, 11.8, 20), fid);
    LMK.put(matRoxyGlass,    cyl(dxW, dzW, 7.4, 14.4, 11.4, 11.4, 20), fid);
    for (const y of [10.8, 14.4, 18.0, 21.6]) {
      LMK.put(matWhiteClean, cyl(dxW, dzW, y, 0.42, 11.75, 11.75, 20), fid);
    }
    /* Cincin pergola putih melingkar lebar + 8 jari-jari baja di atas drum kaca */
    LMK.put(matWhiteClean,   cyl(dxW, dzW, 22.8, 0.65, 14.2, 14.2, 22), fid);
    LMK.put(matDarkCharc,    cyl(dxW, dzW, 22.85, 0.68, 10.6, 10.6, 20), fid);
    const fDrum = frame(dxW, dzW, 0);
    for (let k = 0; k < 8; k++) {
      const fk = frame(dxW, dzW, (k / 8) * Math.PI);
      LMK.put(matWhiteClean, box(fk, 0, 0, 22.9, 27.6, 0.52, 0.48), fid);
    }
    void fDrum;

    /* ATRIUM SPIDER-GLASS TENGAH + KANOPI LENGKUNG BESAR + MENARA SIRIP ABU BERTINGKAT (tengah foto!) */
    const fSq = frame(-3114.0, -1912.5, 0.14); // menghadap Utara (-v) ke Jl. Kyai Tapa
    /* Dinding kaca spider-curtain dengan grid rangka perak */
    LMK.put(w1SkyGlass,    box(fSq,  8.0, -0.8, 3.8, 22.0, 15.8, 2.6), fid);
    for (let u = -2.0; u <= 18.0; u += 4.0) LMK.put(matWhiteClean, box(fSq, u, -2.15, 3.8, 0.28, 15.8, 0.26), fid);
    for (let y = 6.5; y <= 18.5; y += 3.0)  LMK.put(matWhiteClean, box(fSq, 8.0, -2.15, y, 22.0, 0.26, 0.26), fid);
    /* Kanopi Lengkung Lebar di atas Pintu Utama */
    LMK.put(w1Champ,       box(fSq, 10.0, -5.2, 6.8, 26.0, 0.72, 7.6), fid);
    LMK.put(matCyanGlass,  box(fSq, 10.0, -5.2, 7.52, 24.4, 0.24, 6.8), fid);
    for (const sx of [0, 8, 16, 22]) LMK.put(matRoxySqCream, cyl(...fSq.P(sx, -7.8), 3.4, 3.6, 0.45, 0.45, 8), fid);
    /* Menara Sirip Vertikal Abu Bertingkat (6 sirip horizontal khas Roxy Square!) + Penangkal Petir */
    LMK.put(matRoxySqLouver, box(fSq, -4.5, -1.6, 16.0, 2.2, 16.5, 3.6), fid);
    for (let k = 0; k < 6; k++) {
      LMK.put(matRoxySqLouver, box(fSq, -4.5, -2.0, 19.6 + k * 2.15, 8.2, 0.75, 2.4), fid);
    }
    LMK.put(spireM, cyl(...fSq.P(-4.5, -1.6), 32.5, 6.5, 0.14, 0.05, 6), fid);
    /* Dua Bay Louver Abu Miring di Sisi Barat Atrium */
    for (const lu of [-19.5, -35.5]) {
      LMK.put(matRoxySqLouver, box(fSq, lu, -1.25, 8.2, 8.8, 9.4, 1.4), fid);
      for (let ly = 9.0; ly < 17.2; ly += 1.15) LMK.put(matDarkCharc, box(fSq, lu, -2.0, ly, 8.6, 0.22, 0.28), fid);
    }
    /* TRUE 3D EXTRUDED CRIMSON-RED "ROXY SQUARE" LETTERING (ZERO flat generic billboard boxes, ZERO floating!) */
    const [sqCanX, sqCanZ] = fSq.P(10.0, -9.0);
    const sqNx = -fSq.v[0], sqNz = -fSq.v[1];
    /* Canopy top fascia rail + flush-bolted 3D "ROXY SQUARE" letters */
    LMK.put(matRoxySqCream, box(fSq, 10.0, -8.85, 7.50, 16.4, 2.35, 0.55), fid);
    put3DText(mat3DRed, 'ROXY SQUARE', sqCanX, 7.95, sqCanZ, sqNx, sqNz, 1.48, 0.36, fid, 0.14);
    /* Upper facade 3D "ROXY SQUARE" crimson channel letters anchored flush directly onto white terrace wall (ZERO protruding box!) */
    const [sqTopX, sqTopZ] = fSq.P(-24.0, -0.52);
    LMK.put(matWhiteClean, box(fSq, -24.0, 0.35, 19.3, 24.0, 3.4, 1.75), fid);
    put3DText(mat3DRed, 'ROXY SQUARE', sqTopX, 20.05, sqTopZ, sqNx, sqNz, 2.28, 0.54, fid, 0.15);
    /* Real wind-animated palms & benches along Roxy Square ramp */
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    for (const px of [-44, -26, -8, 26, 40]) {
      const [wx, wz] = fSq.P(px, -6.2);
      ctx.state.EXTRA_TREES.push([wx, wz, 3, 1.04, 0.70, 2]);
    }
    for (const bx of [-16, 2, 18]) {
      const [wx, wz] = fSq.P(bx, -5.2);
      putBench(wx, wz, 0.14, 0.2);
    }

    /* UPGRADE FOTO ROXY SQUARE (roxysq_wm_1.jpg):
       1) Pylon Tenant Bertumpuk 3-Lapis sisi kanan/barat (OLXmobbi / A&W / bank sinarmas)
       2) Teras & Fasad KFC Roxy Square sisi timur-laut (Overpass n6201230688)
       3) Barrier Beton Kuning-Hitam + Guardrail Pipa Ganda + Semak Lereng Ramp depan Jl. Kyai Tapa! */
    const fPylSq = frame(...fSq.P(-50.0, -7.8), 0.14);
    for (const sx of [-1.15, 1.15]) {
      LMK.put(matRoxySqLouver, cyl(...fPylSq.P(sx, 0), 0.15, 11.8, 0.20, 0.22, 8), -1);
    }
    const matSqTen1 = makeLabelSign('sqTenOlx', 'OLXmobbi', 'MOBIL BEKAS BERGARANSI', '#0f2b5b', '#ffffff', '#38bdf8', 512, 192);
    const matSqTen2 = makeLabelSign('sqTenAw',  'A&W', 'RESTAURANT · ROOT BEER', '#6b2d14', '#ffffff', '#f59e0b', 512, 192);
    const matSqTen3 = makeLabelSign('sqTenSinar','bank sinarmas', 'KCP ROXY SQUARE', '#f8fafc', '#b91c1c', '#b91c1c', 512, 192);
    for (const [py, matT, bgM] of [[9.8, matSqTen1, matRoxyCobalt], [7.4, matSqTen2, matMaroon], [5.0, matSqTen3, matWhiteClean]]) {
      LMK.put(bgM, box(fPylSq, 0, 0, py - 0.9, 3.6, 1.85, 0.48), -1);
      putArchSign(matT, 3.4, 1.65, fPylSq, 0, -0.28, py, Math.PI);
      putArchSign(matT, 3.4, 1.65, fPylSq, 0,  0.28, py, 0);
    }
    /* KFC Roxy Square Frontage Bay (sisi timur teras depan, verified Overpass n6201230688!) */
    const matSqKfc = makeLabelSign('sqKfcSign', 'KFC', 'ROXY SQUARE · JAGONNYA AYAM', '#c8102e', '#ffffff', '#ffffff', 640, 192);
    LMK.put(spbuRed,       box(fSq, 33.5, -2.4, 3.85, 14.5, 4.4, 3.2), fid);
    LMK.put(w1SkyGlass,    box(fSq, 33.5, -4.05, 4.1, 11.8, 2.8, 0.25), fid);
    LMK.put(matWhiteClean, box(fSq, 33.5, -4.4, 7.2, 14.8, 0.28, 1.8), fid);
    putArchSign(matSqKfc, 9.2, 1.85, fSq, 33.5, -4.25, 7.65, Math.PI);
    /* Payung teras merah KFC */
    for (const ux of [29.5, 37.5]) {
      const [uxW, uzW] = fSq.P(ux, -6.0);
      LMK.put(matDarkCharc, cyl(uxW, uzW, 3.4, 2.4, 0.06, 0.06, 6), -1);
      LMK.put(spbuRed,      cyl(uxW, uzW, 5.65, 0.42, 0.15, 1.45, 8), -1);
    }
    /* Barrier beton kuning-hitam + guardrail pipa baja ganda + semak lereng depan Roxy Square (terkunci rapi di tepi teras!) */
    for (let bu = -36; bu <= 36; bu += 3.0) {
      const isYel = ((Math.round(bu / 3) & 1) === 0);
      LMK.put(isYel ? spbuYel : matDarkCharc, box(fSq, bu, -9.6, 0.08, 2.95, 0.62, 0.48), -1);
      if (bu % 6 === 0) {
        LMK.put(matRoxySqLouver, cyl(...fSq.P(bu, -9.6), 0.70, 0.72, 0.05, 0.05, 6), -1);
      }
      if (bu % 9 === 0) {
        const [sx, sz] = fSq.P(bu, -7.8);
        const gSh = new THREE.IcosahedronGeometry(0.85, 1); gSh.scale(1.4, 0.65, 0.9); gSh.translate(sx, 1.25, sz);
        LMK.put(isYel ? matLeafL : matLeafD, gSh, -1);
      }
    }
    LMK.put(matRoxySqLouver, box(fSq, 0.0, -9.6, 1.04, 74.0, 0.08, 0.08), -1);
    LMK.put(matRoxySqLouver, box(fSq, 0.0, -9.6, 1.32, 74.0, 0.08, 0.08), -1);

    void cx; void cz;
  });

  /* ============================================================================
     4. RUMAH SAKIT SUMBER WARAS COMPLEX (8 gedung) — 1:1 FOTO (rs_sumber_waras.jpg):
        - Kanopi kantilever putih lebar di atas deretan pilar bundar kuning-krem hangat
        - Atap limasan terakota cerah di paviliun & sayap rawat inap
        - Papan atap hijau zamrud ikonik: RUMAH SAKIT SUMBER WARAS HOSPITAL
        - IGD 24 Jam merah-putih, selasar penghubung teduh, & taman penyembuhan tengah!
     ============================================================================ */
  const matSwRoofSign = mkArchSign(1280, 224, 'rsSumberWarasSign', (c, w, h) => {
    c.fillStyle = '#0f6b3d'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; c.fillRect(42, 48, 44, 128); c.fillRect(0, 90, 128, 44);
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 72px sans-serif'; c.fillText('RUMAH SAKIT SUMBER WARAS', w * 0.54, h * 0.42);
    c.fillStyle = '#bbf7d0'; c.font = '800 40px sans-serif'; c.fillText('HOSPITAL  ·  IGD 24 JAM', w * 0.54, h * 0.78);
  }, 'vec3(0.75, 1.0, 0.85)', 1.75);

  const buildSumberWarasWing = (id, isMain, isLobby, isIgd) => {
    addDet(id, ({ r, fid, ring, scaleR, cx, cz }) => {
      const H = r.h || 14;
      LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 1.0), fid);
      LMK.put(matWhiteClean, ext([safeInset(scaleR(ring, 1.000), 0.50)], 1.0, H), fid);
      /* Pita jendela rumah sakit tenang dengan spandrel krem-kuning lembut */
      for (let y = 3.8; y < H - 1.2; y += 3.5) {
        LMK.put(w1SkyGlass,  ext([scaleR(ring, 1.000)], y, y + 1.85), fid);
        LMK.put(matSwYellow, ext([scaleR(ring, 1.018)], y + 1.85, y + 2.35), fid);
      }
      /* Atap limasan terakota bertingkat (persis foto RS Sumber Waras!) */
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.032)], H - 0.4, H + 0.6), fid);
      LMK.put(matTerra,      ext([scaleR(ring, 1.055)], H + 0.6, H + 1.5), fid);
      LMK.put(matTerra,      ext([scaleR(ring, 0.86)],  H + 1.5, H + 3.0), fid);
      LMK.put(matTerra,      ext([scaleR(ring, 0.62)],  H + 3.0, H + 4.3), fid);

      const es = longestEdges(ring, 14);
      if (isLobby && es[0]) {
        /* Kanopi kantilever putih panjang di atas deretan pilar bundar krem-kuning! */
        const e0 = es[0];
        LMK.put(matWhiteClean, box(e0.fr, e0.l * 0.5, -4.2, 4.4, e0.l * 0.76, 0.95, 7.2), fid);
        LMK.put(matSwEmerald,  box(e0.fr, e0.l * 0.5, -7.75, 4.65, e0.l * 0.76, 0.35, 0.35), fid);
        const nCol = Math.max(4, Math.floor(e0.l / 8.5));
        for (let k = 0; k <= nCol; k++) {
          const [px, pz] = e0.fr.P(e0.l * 0.14 + (k / nCol) * e0.l * 0.72, -6.6);
          LMK.put(matSwYellow, cyl(px, pz, 0, 4.45, 0.44, 0.44, 10), fid);
        }
        placeSignOnEdge(e0, cx, cz, H + 2.5, Math.min(28, e0.l * 0.52), 4.0, matSwRoofSign, 1.4);
      }
      if (isMain && es[0]) {
        LMK.put(matSwEmerald, ext([scaleR(ring, 1.04)], H - 0.8, H + 0.3), fid);
        placeSignOnEdge(es[0], cx, cz, H + 2.4, Math.min(30, es[0].l * 0.48), 4.2, matSwRoofSign, 1.45);
      }
      if (isIgd && es[0]) {
        const e0 = es[0];
        LMK.put(spbuRed,       box(e0.fr, e0.l * 0.5, -3.5, 4.2, 16.0, 0.85, 6.0), fid);
        LMK.put(matWhiteClean, box(e0.fr, e0.l * 0.5, -3.5, 5.05, 16.2, 0.25, 6.2), fid);
        const matIgdSign = makeLabelSign('swIgdSign', 'IGD 24 JAM · RS SUMBER WARAS', null, '#b91c1c', '#ffffff', '#ffffff', 768, 160);
        placeSignOnEdge(e0, cx, cz, 5.6, 14.5, 2.2, matIgdSign, 4.2);
      }
    });
  };
  buildSumberWarasWing('w121716531', true,  false, false);
  buildSumberWarasWing('w519523081', false, true,  false);
  buildSumberWarasWing('w519523080', false, false, true);
  for (const wid of ['w519523085', 'w518483334', 'w519523090', 'w519523105', 'w518483335']) {
    buildSumberWarasWing(wid, false, false, false);
  }
  /* Taman penyembuhan tengah RS Sumber Waras + bangku tunggu */
  {
    const fSwYard = frame(-3268.0, -1664.0, 0);
    LMK.put(matPlazaStone, box(fSwYard, 0, 0, 0.06, 26.0, 0.14, 22.0), -1);
    LMK.put(w1Green,       box(fSwYard, 0, 0, 0.20, 12.0, 0.35, 10.0), -1);
    putPalm(-3268, -1664, 0.4, 7.5, 2.2);
    putBench(-3276, -1664, Math.PI * 0.5, 0.2);
    putBench(-3260, -1664, -Math.PI * 0.5, 0.2);
    putBench(-3268, -1673, 0, 0.2);
  }

  /* ============================================================================
     5. UNIVERSITAS TARUMANAGARA (UNTAR KAMPUS 1):
        Dipindah penuh & direkonstruksi foto-verifikasi tunggal di grogol-trisakti-untar.js
        (Gedung Utama 74m + sayap layar miring + 4 sky-box + 3D UNTAR + Gedung P atap lengkung biru +
         Graha Swara + J&L pediment + Gedung K + Gedung R + 6 skybridge terjangkar + T-Space Plaza)!
     ============================================================================ */

  /* ============================================================================
     6. GRAND TROPIC SUITES HOTEL (w121716554, 88 m) — 1:1 FOTO (grand_tropic.jpg & grand_tropic_pool.jpg):
        - Menara kembar putih murni bertingkat (88 m & 76 m) berprofil oktagonal
        - Teras sky-garden kantilever tiap 3 lantai berlis merah marun + kolom abu + palem tropis rimbun!
        - Pergola atap baja putih miring + kolam renang laguna resort toska di podium + papan emas GRAND TROPIC!
     ============================================================================ */
  addDet('w121716554', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 88;
    /* Podium resort tropis berlapis batu & taman */
    LMK.put(matAndesite,   ext([scaleR(ring, 1.03)], 0, 4.5), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.01)], 4.5, 10.5), fid);
    LMK.put(matGtRedRim,   ext([scaleR(ring, 1.025)], 10.1, 10.8), fid);

    /* Helper menara oktagonal putih Grand Tropic + teras sky-garden kantilever berlis merah + palem! */
    const buildGtTower = (tx, tz, rad, topY, yaw) => {
      const ft = frame(tx, tz, yaw);
      LMK.put(matWhiteClean, cyl(tx, tz, 10.5, topY - 10.5, rad, rad, 8), fid);
      /* Core lift abu vertikal menonjol */
      LMK.put(matRoxySqLouver, box(ft, 0, rad * 0.72, 10.5, 5.2, topY - 8.5, 4.6), fid);
      /* Pita jendela hunian gelap tiap lantai */
      for (let y = 13.0; y < topY - 2.0; y += 3.2) {
        LMK.put(matDarkCharc, cyl(tx, tz, y, 1.45, rad + 0.16, rad + 0.16, 8), fid);
      }
      /* Teras sky-garden kantilever putih berlis merah-marun & penuh palem tropis setiap 3 lantai! */
      for (let tier = 0; tier < 6; tier++) {
        const ty = 16.0 + tier * 10.8;
        if (ty + 4 > topY) break;
        for (let c = 0; c < 4; c++) {
          const a = yaw + (c * 0.5 + (tier % 2) * 0.25) * Math.PI;
          const bx = tx + Math.cos(a) * (rad + 2.4), bz = tz + Math.sin(a) * (rad + 2.4);
          const fc = frame(bx, bz, a);
          LMK.put(matWhiteClean, box(fc, 0, 0, ty, 6.2, 0.95, 7.2), fid);
          LMK.put(matGtRedRim,   box(fc, 0, 0, ty - 0.35, 6.45, 0.42, 7.45), fid);
          LMK.put(w1Green,       box(fc, 0.4, 0, ty + 0.95, 4.6, 0.95, 5.6), fid);
          /* Kolom penopang abu & palem tropis rimbun di dalam sky-garden */
          LMK.put(matRoxySqLouver, cyl(bx + Math.cos(a) * 1.8, bz + Math.sin(a) * 1.8, ty + 0.9, 9.6, 0.38, 0.38, 6), fid);
          putPalm(bx, bz, ty + 1.4, 4.8, 2.05, fid);
          LMK.put(lbGlow, box(fc, -1.2, 0, ty + 1.2, 0.6, 0.35, 2.4), fid);
        }
      }
      /* Mahkota Pergola Baja Putih Miring di Atap */
      LMK.put(matWhiteClean, cyl(tx, tz, topY, 1.4, rad + 0.8, rad + 0.8, 8), fid);
      LMK.put(matGtRedRim,   cyl(tx, tz, topY + 1.4, 0.45, rad + 0.95, rad + 0.95, 8), fid);
      for (let k = 0; k < 4; k++) {
        const fk = frame(tx, tz, yaw + (k / 4) * Math.PI);
        LMK.put(matWhiteClean, box(fk, 0, 0, topY + 3.2, rad * 1.9, 0.42, 0.55), fid);
      }
      LMK.put(matAndesite, cyl(tx, tz, topY + 1.8, 3.2, rad * 0.45, rad * 0.35, 8), fid);
    };

    /* Menara Kembar Grand Tropic tepat di atas footprint 50x50 m */
    buildGtTower(cx - 10.5, cz - 9.5, 13.8, H,      0.22);
    buildGtTower(cx + 11.5, cz + 9.5, 12.6, H - 11, 0.22);

    /* Kolam Renang Laguna Resort Toska di dek podium (w1Pool bangga di atas coping putih!) */
    const fPool = frame(cx + 10.0, cz - 12.0, 0.22);
    LMK.put(matWhiteClean, box(fPool, 0, 0, 10.5, 16.5, 0.55, 11.5), fid);
    LMK.put(w1Pool,        box(fPool, 0, 0, 10.85, 14.5, 0.45, 9.5), fid);
    putPalm(cx + 18.0, cz - 16.0, 10.6, 6.2, 2.1, fid);
    putPalm(cx + 2.0,  cz - 17.5, 10.6, 5.8, 2.0, fid);

    /* Papan Emas Ikonik GRAND TROPIC Suites' Hotel menghadap Jl. S. Parman! */
    const matGtSign = mkArchSign(768, 256, 'grandTropicSign', (c, w, h) => {
      c.fillStyle = '#1b1410'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#fbbf24'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20);
      c.fillStyle = '#fde047'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 88px Georgia, serif'; c.fillText('GRAND TROPIC', w * 0.5, h * 0.40);
      c.fillStyle = '#fef08a'; c.font = '700 44px sans-serif'; c.fillText("Suites' Hotel", w * 0.5, h * 0.76);
    }, 'vec3(1.0, 0.88, 0.42)', 1.95);
    const fGtPyl = frame(cx + 27.5, cz + 2.0, Math.PI * 0.5);
    LMK.put(matDarkCharc, box(fGtPyl, 0, 0, 0, 1.4, 9.2, 1.4), -1);
    putArchSign(matGtSign, 10.5, 3.6, fGtPyl, 0, -0.85, 7.6, Math.PI);
    putArchSign(matGtSign, 10.5, 3.6, fGtPyl, 0,  0.85, 7.6, 0);
  });

  /* ============================================================================
     7. HALTE TRANSJAKARTA GROGOL REFORMASI (w1284871161) — SPLIT TWIN PLATFORMS:
        - Dipecah jadi 2 peron permukaan terpisah (Peron Barat di atas dek beton Kali Sekretaris & Peron Timur sisi Trisakti/UNTAR)
        - NOL dinding/papan melintang memotong 4 dek Tol Dalam Kota!
        - JPO transfer (w762956782, y = 5.1 m) melintas rapi di kolong 4 viaduk tol (+10.8 m)
        - Papan nama FrontSide-only di lis atap masing-masing peron + totem JakLingko, planter, & bangku!
     ============================================================================ */
  addDet('w1284871161', ({ r, fid }) => {
    const matGrogolSign = mkArchSign(1536, 224, 'halteGrogolRefSign', (c, w, h) => {
      c.fillStyle = '#181c22'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#0ea5e9'; c.beginPath(); c.arc(96, h * 0.5, 58, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.font = '800 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('Jak', 96, h * 0.40); c.fillText('Lingko', 96, h * 0.64);
      c.fillStyle = '#1d4ed8'; c.beginPath(); c.arc(230, h * 0.5, 58, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.font = '900 44px sans-serif'; c.fillText('9/20', 230, h * 0.52);
      c.textAlign = 'left'; c.font = '800 100px sans-serif';
      c.fillText('Grogol Reformasi', 325, h * 0.54);
    }, 'vec3(0.95, 0.98, 1.0)', 1.75);
    matGrogolSign.side = THREE.FrontSide;

    const buildPlatform = (cx, cz, ang, len, wid, overCanal) => {
      const fP = frame(cx, cz, ang);
      /* Dek pondasi beton bertulang (khusus Peron Barat menumpu di atas dek box-culvert Kali Sekretaris!) */
      if (overCanal) {
        LMK.put(matPlazaStone, box(fP, 0, 0, 0.16, len + 2.4, 0.54, wid + 2.0), fid);
        for (const uPier of [-len * 0.38, 0, len * 0.38]) {
          for (const sd of [-1, 1]) {
            LMK.put(matAndesite, box(fP, uPier, sd * (wid * 0.38), 0.0, 1.15, 0.72, 1.15), fid);
          }
        }
      } else {
        LMK.put(matPlazaStone, box(fP, 0, 0, 0.18, len + 3.2, 0.16, wid + 2.8), fid);
      }
      /* Badan peron revitalisasi TransJakarta (plinth arang + ACP krem-sage + kaca PSD + atap overhang datar y = 5.45 m!) */
      LMK.put(matBrtCharc,   box(fP, 0, 0, 0.68, len, 0.58, wid), fid);
      LMK.put(matBrtSage,    box(fP, 0, 0, 1.26, len - 0.15, 1.24, wid - 0.10), fid);
      LMK.put(w1SkyGlass,    box(fP, 0, 0, 2.50, len - 0.35, 1.88, wid - 0.28), fid);
      LMK.put(matBrtSage,    box(fP, 0, 0, 4.38, len + 0.35, 0.42, wid + 0.42), fid);
      LMK.put(matBrtCharc,   box(fP, 0, 0, 4.80, len + 1.10, 0.76, wid + 1.15), fid);
      LMK.put(matWhiteClean, box(fP, 0, 0, 5.56, len + 0.90, 0.18, wid + 0.95), fid);

      /* Pilar baja gelap, bumper dermaga bus kuning, & strip LED plafon di kedua sisi */
      const nBay = Math.max(4, Math.floor(len / 5.2));
      for (const sd of [-1, 1]) {
        const vWall = sd * (wid * 0.5 + 0.04);
        for (let k = 0; k <= nBay; k++) {
          const uP = -len * 0.48 + (k / nBay) * (len * 0.96);
          LMK.put(matBrtCharc, box(fP, uP, vWall, 1.20, 0.28, 3.62, 0.28), fid);
        }
        for (let uD = -len * 0.34; uD <= len * 0.34 + 0.1; uD += 7.2) {
          LMK.put(spbuYel, box(fP, uD, sd * (wid * 0.5 + 0.16), 1.32, 2.5, 0.24, 0.28), fid);
        }
        LMK.put(lbGlow, box(fP, 0, sd * (wid * 0.5 + 0.18), 4.74, len * 0.90, 0.16, 0.16), fid);
      }

      /* Papan nama "JakLingko · 9/20 · Grogol Reformasi" terpasang rata di lis atap luar (+v & -v), FrontSide-only! */
      const signW = Math.min(14.6, len * 0.50);
      const vSign = wid * 0.5 + 0.62;
      putArchSign(matGrogolSign, signW, 1.05, fP, 0,  vSign, 5.18, 0);
      putArchSign(matGrogolSign, signW, 1.05, fP, 0, -vSign, 5.18, Math.PI);

      /* Totem pylon JakLingko biru-sian + planter pot komuter di kedua ujung peron */
      for (const uEnd of [-len * 0.5 - 1.35, len * 0.5 + 1.35]) {
        const [tx, tz] = fP.P(uEnd, 0);
        LMK.put(matBrtCharc, box(fP, uEnd, 0, 0.24, 0.52, 3.65, 0.85), -1);
        LMK.put(spbuBlu,     box(fP, uEnd, 0, 2.65, 0.56, 1.15, 0.90), -1);
        LMK.put(lbGlow,      box(fP, uEnd, 0, 3.82, 0.42, 0.14, 0.72), -1);
        /* Pot planter beton + semak hijau di sisi luar totem */
        for (const sd of [-1, 1]) {
          const [px, pz] = fP.P(uEnd, sd * (wid * 0.36));
          LMK.put(matAndesite, box(fP, uEnd, sd * (wid * 0.36), 0.24, 1.15, 0.58, 1.15), -1);
          const gBush = new THREE.IcosahedronGeometry(0.68, 1); gBush.scale(1.1, 0.72, 1.1); gBush.translate(px, 1.08, pz);
          LMK.put(sd > 0 ? matLeafL : matLeafD, gBush, -1);
        }
        void tx; void tz;
      }

      /* 2 Bangku komuter rapi di sisi dalam peron terdaftar di WORLD_ANCHORS.seats */
      for (const uB of [-len * 0.24, len * 0.24]) {
        const [bx, bz] = fP.P(uB, 0);
        putBench(bx, bz, ang, 0.72, -1);
      }
      if (waHalte) waHalte.push({ x: cx, z: cz, r: len * 0.55 });
    };

    /* Peron Barat (di atas pertemuan Kali Grogol & Kali Sekretaris, sejajar sisi barat Tol Dalam Kota) */
    buildPlatform(-4395.0, -1811.6, 1.803, 29.8, 5.6, true);
    /* Peron Timur (sisi Trisakti / UNTAR, sejajar sisi timur Tol Dalam Kota) */
    buildPlatform(-4311.4, -1792.2, 1.791, 30.6, 7.2, false);

    /* Menara BTS Baja Tinggi di Sisi Barat Peron Barat (persis belakang halte di foto!) */
    const fBts = frame(-4401.5, -1822.5, 0);
    LMK.put(matRoxySqLouver, cyl(-4401.5, -1822.5, 0, 22.0, 0.82, 0.26, 6), -1);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      LMK.put(matWhiteClean, box(fBts, Math.cos(a) * 0.92, Math.sin(a) * 0.92, 19.2, 0.34, 2.4, 0.40), -1);
    }

    /* Elemen lingkungan pelengkap sudut Simpang Grogol (plaza pejalan kaki + pot tropis di setback sisi timur UNTAR/Trisakti agar nol zona kosong!) */
    const fCor = frame(-4296.0, -1795.0, 1.79);
    LMK.put(matPlazaStone, box(fCor, 0, 0, 0.22, 22.0, 0.14, 7.5), -1);
    for (const uPl of [-7.5, 0, 7.5]) {
      LMK.put(matAndesite, box(fCor, uPl, -2.4, 0.34, 3.2, 0.56, 1.5), -1);
      const [sx, sz] = fCor.P(uPl, -2.4);
      const gSh = new THREE.IcosahedronGeometry(0.95, 1); gSh.scale(1.45, 0.65, 0.85); gSh.translate(sx, 1.15, sz);
      LMK.put(uPl === 0 ? matLeafL : matLeafD, gSh, -1);
    }
    putBench(...fCor.P(-3.6, 1.2), 1.79, 0.34, -1);
    putBench(...fCor.P( 3.6, 1.2), 1.79, 0.34, -1);
    void r;
  });

  /* ============================================================================
     8. NOTABLE SURROUNDING NW LANDMARKS (Non-Generic, Photo-Accurate Detailing)
     ============================================================================ */

  /* A. Bank BNI 46 KC Kyai Tapa (w156926456, 24 m) — fasad kaca toska + pita korporat BNI + Galeri ATM & Pos Satpam! */
  addDet('w156926456', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 24;
    LMK.put(matWhiteClean, ext([scaleR(ring, 1.012)], 0, 4.4), fid);
    LMK.put(matPullmanTeal, ext([scaleR(ring, 0.996)], 4.4, H - 1.6), fid);
    for (let y = 8.0; y < H - 2.0; y += 3.8) LMK.put(matWhiteClean, ext([scaleR(ring, 1.016)], y, y + 0.52), fid);
    LMK.put(matBniTeal,   hollowParapet(ring, H - 1.8, H + 0.85, 0.24, 1.25), fid);
    LMK.put(matBniOrange, hollowParapet(ring, H + 0.85, H + 1.48, 0.28, 0.85), fid);
    LMK.put(matDarkCharc, ext([safeInset(ring, 1.1)], H - 1.6, H - 0.25), fid);
    LMK.put(matAndesite,  ext([scaleR(ring, 0.46)], H - 0.25, H + 2.4), fid);
    const matBniSign = makeLabelSign('bniKyaiTapaSign', 'BNI  46', 'KC KYAI TAPA · GROGOL', '#005e6a', '#ffffff', '#f15a22', 768, 224);
    const allE = edges(ring, 10);
    const northE = allE.find(e => e.n[1] < -0.55) || longestEdges(ring, 14)[0];
    if (northE) {
      LMK.put(matBniTeal, box(northE.fr, northE.l * 0.5, -2.8, 4.2, 14.0, 0.72, 4.8), fid);
      placeSignOnEdge(northE, cx, cz, H - 0.1, 16.0, 3.4, matBniSign, 1.45);
    }
    /* Forecourt BNI 46 menghadap Utara ke Jl. Kyai Tapa: bilik Galeri ATM 24 Jam, Pos Satpam & Pylon BNI! */
    const fBniF = frame(cx, cz - 28.5, -0.068);
    LMK.put(matPlazaStone, box(fBniF, 0, 0, 0.04, 34.0, 0.10, 12.0), -1);
    /* Bilik ATM 24 Jam BNI sudut timur-laut */
    LMK.put(matWhiteClean, box(fBniF,  12.0, -3.2, 0.14, 3.4, 2.75, 2.4), -1);
    LMK.put(w1SkyGlass,    box(fBniF,  12.0, -4.42, 0.45, 2.6, 2.0, 0.14), -1);
    LMK.put(matBniTeal,    box(fBniF,  12.0, -3.3, 2.89, 3.6, 0.42, 2.7), -1);
    LMK.put(matBniOrange,  box(fBniF,  12.0, -3.3, 3.31, 3.65, 0.22, 2.75), -1);
    /* Pos Satpam + palang parkir barat-laut */
    LMK.put(matWhiteClean, box(fBniF, -12.5, -3.5, 0.14, 1.8, 2.35, 1.6), -1);
    LMK.put(matDarkCharc,  box(fBniF, -12.5, -3.5, 1.35, 1.86, 0.85, 1.66), -1);
    LMK.put(matBniTeal,    box(fBniF, -12.5, -3.5, 2.48, 2.3, 0.20, 2.1), -1);
    LMK.put(spbuYel,       box(fBniF, -9.2, -3.5, 0.95, 4.4, 0.10, 0.10), -1);
    /* Pylon Totem BNI 46 tepi jalan */
    LMK.put(matBniTeal,    box(fBniF,  15.5, -5.0, 0.14, 1.5, 5.6, 0.48), -1);
    LMK.put(matBniOrange,  box(fBniF,  15.5, -5.0, 5.74, 1.56, 0.72, 0.52), -1);
  });

  /* B. Apartemen Gloria / Menara Gloria (w156926483, 56 m) — menara residensial 16 lantai + podium Domino's Pizza (Overpass n6210486386)! */
  addDet('w156926483', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 56;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.015)], 0, 4.2), fid);
    LMK.put(matRoxySand,   ext([safeInset(scaleR(ring, 1.000), 0.50)], 4.2, H), fid);
    for (let y = 7.4; y < H - 1.5; y += 3.35) {
      LMK.put(w1SkyGlass,    ext([scaleR(ring, 1.000)], y, y + 1.75), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.028)], y - 0.35, y + 0.22), fid);
    }
    LMK.put(matTerra,      ext([scaleR(ring, 1.036)], H - 0.5, H + 1.4), fid);
    LMK.put(matRoxySand,   ext([scaleR(ring, 0.65)],  H + 1.4, H + 4.4), fid);
    const matGloriaSign = makeLabelSign('apGloriaSign', 'APARTEMEN GLORIA', null, '#7c2d12', '#fef3c7', '#f59e0b', 768, 160);
    const esG = edges(ring, 14);
    const northG = esG.find(e => e.n[1] < -0.55) || longestEdges(ring, 14)[0];
    if (northG) placeSignOnEdge(northG, cx, cz, H - 1.2, 17.5, 2.9, matGloriaSign, 1.65);

    /* Ground-Floor Domino's Pizza Storefront & Delivery Bay menghadap Utara ke Jl. Kyai Tapa (VERIFIED Overpass n6210486386!) */
    const fDom = frame(cx - 2.0, cz - 21.8, -0.068);
    const matDomSign = makeLabelSign('gloriaDominosSign', "Domino's Pizza", 'DELIVERY · CARRYOUT · KYAI TAPA', '#006491', '#ffffff', '#e31837', 768, 192);
    LMK.put(matRoxyCobalt, box(fDom, -6.0, -0.4, 0.10, 12.6, 4.4, 2.2), fid);
    LMK.put(w1SkyGlass,    box(fDom, -6.0, -1.55, 0.35, 10.6, 2.75, 0.18), fid);
    LMK.put(spbuRed,       box(fDom, -6.0, -1.9, 3.25, 12.8, 0.24, 1.85), fid);
    putArchSign(matDomSign, 9.6, 1.65, fDom, -6.0, -1.68, 3.95, Math.PI);
    /* Lobby porte-cochere & pos satpam Apartemen Gloria di sisi timur */
    LMK.put(matAndesite,   box(fDom,  10.5, -2.5, 4.2, 11.5, 0.55, 5.2), fid);
    for (const sx of [6.0, 15.0]) LMK.put(matWhiteClean, cyl(...fDom.P(sx, -4.6), 0.10, 4.15, 0.34, 0.34, 8), fid);
    LMK.put(matWhiteClean, box(fDom,  18.2, -5.2, 0.10, 1.7, 2.3, 1.5), -1);
    LMK.put(matDarkCharc,  box(fDom,  18.2, -5.2, 1.25, 1.76, 0.82, 1.56), -1);
  });

  /* C. Balai Besar PPEJP / IDDC Kemendag RI (w156926466 + w156926462) kini dikelola penuh di sparman-tomang-zone.js */

  /* D. Kantor Dukcapil Provinsi DKI Jakarta (w518483317, 24 m) */
  addDet('w518483317', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 24;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.014)], 0, 2.2), fid);
    LMK.put(matWhiteClean, ext([safeInset(scaleR(ring, 1.004), 0.50)], 2.2, H), fid);
    for (let y = 5.4; y < H - 1.2; y += 3.6) {
      LMK.put(w1SkyGlass,    ext([scaleR(ring, 1.004)], y, y + 1.8), fid);
      LMK.put(matRoxySqLouver,ext([scaleR(ring, 1.026)], y + 1.8, y + 2.25), fid);
    }
    LMK.put(matRoxyCobalt, hollowParapet(ring, H - 0.5, H + 1.15, 0.22, 1.35), fid);
    LMK.put(matDarkCharc,  ext([safeInset(ring, 1.1)], H - 0.6, H + 0.15), fid);
    const matDukSign = makeLabelSign('dukcapilDkiSign', 'DUKCAPIL DKI JAKARTA', 'DINAS KEPENDUDUKAN & PENCATATAN SIPIL', '#1e3a8a', '#ffffff', '#f97316');
    const es = longestEdges(ring, 14);
    if (es[0]) {
      LMK.put(matWhiteClean, box(es[0].fr, es[0].l * 0.5, -3.2, 4.4, 16.0, 0.8, 5.2), fid);
      placeSignOnEdge(es[0], cx, cz, H - 0.2, 20.0, 3.6, matDukSign, 1.35);
    }
  });

  /* E. Masjid Al-Muhtadin Tomang (w162934217, 15 m) — kubah hijau zamrud beriga + bulan sabit emas + menara azan! */
  addDet('w162934217', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 12.5;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.012)], 0, 1.2), fid);
    LMK.put(matWhiteClean, ext([safeInset(scaleR(ring, 1.002), 0.50)], 1.2, H), fid);
    for (const y of [2.6, 7.2]) LMK.put(w1SkyGlass, ext([scaleR(ring, 1.002)], y, y + 2.6), fid);
    LMK.put(matSwEmerald,  hollowParapet(ring, H - 0.6, H + 0.72, 0.20, 1.15), fid);
    LMK.put(goldM,         hollowParapet(ring, H + 0.70, H + 1.02, 0.22, 0.65), fid);
    LMK.put(matWhiteClean, ext([safeInset(ring, 0.95)], H - 0.4, H + 0.12), fid);
    /* Kubah hijau zamrud bertingkat & kubah kecil sudut + ujung bulan sabit emas */
    LMK.put(matWhiteClean, cyl(cx, cz, H + 0.6, 2.2, 11.2, 11.2, 16), fid);
    LMK.put(matSwEmerald,  cyl(cx, cz, H + 2.8, 3.2, 10.6, 8.2, 16), fid);
    LMK.put(matSwEmerald,  cyl(cx, cz, H + 6.0, 2.6, 8.2, 3.8, 16), fid);
    LMK.put(matSwEmerald,  cyl(cx, cz, H + 8.6, 1.5, 3.8, 0.6, 14), fid);
    LMK.put(goldM,         cyl(cx, cz, H + 10.0, 2.6, 0.22, 0.08, 8), fid);
    /* Menara Azan Putih-Hijau Ramping di Sudut Utara-Timur */
    const mx = cx + 16.5, mz = cz - 15.5;
    LMK.put(matWhiteClean, cyl(mx, mz, 0, 24.0, 1.9, 1.45, 8), fid);
    LMK.put(matSwEmerald,  cyl(mx, mz, 21.5, 1.0, 2.35, 2.35, 8), fid);
    LMK.put(matSwEmerald,  cyl(mx, mz, 24.0, 3.2, 1.45, 0.25, 8), fid);
    LMK.put(goldM,         cyl(mx, mz, 27.2, 2.0, 0.14, 0.06, 6), fid);
  });

  /* F. Stasiun Pompa Cideng Banjir Kanal Barat (w492512050, 11 m) — rumah pompa SDA biru-putih + bak intake pintu air! */
  addDet('w492512050', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 11.0;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.015)], 0, 1.6), fid);
    LMK.put(matWhiteClean, ext([scaleR(ring, 0.994)], 1.6, H), fid);
    LMK.put(matSdaBlue,    ext([scaleR(ring, 1.012)], 1.6, 3.2), fid);
    LMK.put(matSdaBlue,    ext([scaleR(ring, 1.028)], H - 1.2, H + 0.8), fid);
    /* Atap monitor ventilasi industri + cerobong genset + rel gantry crane kuning */
    LMK.put(matCoolGrey,   ext([scaleR(ring, 0.78)], H + 0.8, H + 2.6), fid);
    LMK.put(matSdaBlue,    ext([scaleR(ring, 0.54)], H + 2.6, H + 4.1), fid);
    LMK.put(matDarkCharc,  cyl(cx + 8.0, cz + 12.0, H + 0.8, 5.2, 0.65, 0.55, 8), fid);
    LMK.put(matDarkCharc,  cyl(cx + 4.0, cz + 15.0, H + 0.8, 5.2, 0.65, 0.55, 8), fid);
    /* Bak Intake & 4 Pintu Air Baja Biru + Gantry Kuning di tepi Banjir Kanal Barat */
    const es = longestEdges(ring, 14);
    if (es[0]) {
      const e0 = es[0];
      LMK.put(matAndesite, box(e0.fr, e0.l * 0.5, -5.2, 0.0, e0.l * 0.72, 1.4, 8.2), fid);
      LMK.put(w1Pool,      box(e0.fr, e0.l * 0.5, -5.2, 1.15, e0.l * 0.66, 0.45, 6.8), fid);
      LMK.put(spbuYel,     box(e0.fr, e0.l * 0.5, -5.2, 5.4, e0.l * 0.68, 0.65, 0.85), fid);
      for (const frac of [0.22, 0.40, 0.60, 0.78]) {
        LMK.put(matSdaBlue, box(e0.fr, e0.l * frac, -1.6, 1.4, 2.6, 3.8, 0.9), fid);
        LMK.put(spbuYel,    box(e0.fr, e0.l * frac, -5.2, 1.4, 0.55, 4.2, 0.55), fid);
      }
      const matSdaSign = makeLabelSign('pompaCidengSign', 'STASIUN POMPA CIDENG', 'DINAS SUMBER DAYA AIR · DKI JAKARTA', '#0c4a6e', '#ffffff', '#facc15');
      placeSignOnEdge(e0, cx, cz, H - 0.3, 22.0, 3.2, matSdaSign, 1.3);
    }
  });

  /* G. SMA Negeri 25 Jakarta (w492106148, 14 m) — sekolah negeri 3-4 lantai krem-putih + atap genteng terakota! */
  addDet('w492106148', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 14;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.008)], 0, 0.9), fid);
    LMK.put(matRoxySand,   ext([safeInset(scaleR(ring, 1.002), 0.50)], 0.9, H), fid);
    for (let y = 3.2; y < H - 1.2; y += 3.5) {
      LMK.put(w1SkyGlass,    ext([scaleR(ring, 1.002)], y, y + 1.65), fid);
      LMK.put(matWhiteClean, ext([scaleR(ring, 1.022)], y - 0.35, y + 0.18), fid);
    }
    LMK.put(matTerra,      ext([scaleR(ring, 1.045)], H, H + 1.2), fid);
    LMK.put(matTerra,      ext([scaleR(ring, 0.82)],  H + 1.2, H + 3.0), fid);
    LMK.put(matTerra,      ext([scaleR(ring, 0.52)],  H + 3.0, H + 4.4), fid);
    const matSma25Sign = makeLabelSign('sman25Sign', 'SMA NEGERI 25 JAKARTA', 'JL. A.M. SANGAJI · PETOJO UTARA', '#1e3a8a', '#ffffff', '#f59e0b');
    const es = longestEdges(ring, 14);
    if (es[0]) placeSignOnEdge(es[0], cx, cz, H - 0.6, 18.0, 2.8, matSma25Sign, 1.25);
  });

  /* H. Gereja HKBP Petojo / Grogol (w518483332, 12 m) — atap pelana terakota + menara lonceng salib emas! */
  addDet('w518483332', ({ r, fid, ring, scaleR, cx, cz }) => {
    const H = r.h || 12;
    LMK.put(matAndesite,   ext([scaleR(ring, 1.01)], 0, 1.0), fid);
    LMK.put(matWhiteClean, ext([safeInset(scaleR(ring, 1.002), 0.50)], 1.0, H), fid);
    LMK.put(w1SkyGlass,    ext([scaleR(ring, 1.002)], 3.2, H - 2.0), fid);
    LMK.put(matTerra,      ext([scaleR(ring, 1.045)], H, H + 1.4), fid);
    LMK.put(matTerra,      ext([scaleR(ring, 0.72)],  H + 1.4, H + 3.8), fid);
    LMK.put(matTerra,      ext([scaleR(ring, 0.36)],  H + 3.8, H + 5.8), fid);
    /* Menara salib putih di sisi depan utara */
    const tx = cx, tz = cz - 14.0;
    LMK.put(matWhiteClean, cyl(tx, tz, 0, 18.5, 2.2, 1.8, 4), fid);
    LMK.put(matTerra,      cyl(tx, tz, 18.5, 3.2, 2.1, 0.3, 4), fid);
    const fX = frame(tx, tz, 0);
    LMK.put(goldM, box(fX, 0, 0, 21.6, 0.38, 3.2, 0.38), fid);
    LMK.put(goldM, box(fX, 0, 0, 23.4, 1.85, 0.38, 0.38), fid);
  });

  /* ============================================================================
     9. SITE-SPECIFIC COMPLEX: TERMINAL BUS GROGOL (KT-2, VERIFIED grogol_wm_1.jpg)
        & BOULEVARD STREETSCAPE JL. KYAI TAPA (kt_wm_1.jpg & kt_wm_2.jpg)
     ============================================================================ */
  {
    /* A) TERMINAL BUS GROGOL (X = -3945..-3860, Z = -1935..-1905, 7m utara aspal Jl. Kyai Tapa!) */
    const fTerm = frame(-3903.0, -1920.0, -0.068);
    // Pelataran beton lapuk terminal + kanstin abu-abu
    LMK.put(matPlazaStone, box(fTerm, 0, 0, 0.04, 78.0, 0.12, 26.0), -1);
    LMK.put(matAndesite,   box(fTerm, 0, -12.6, 0.16, 78.0, 0.24, 0.55), -1);
    LMK.put(matAndesite,   box(fTerm, 0,  12.6, 0.16, 78.0, 0.24, 0.55), -1);

    const matTermSign = makeLabelSign('termGrogolSign', 'TERMINAL BUS GROGOL', 'AKAP JAWA TENGAH & TIMUR · TRANSJAKARTA · DAMRI', '#0e5a36', '#ffffff', '#f59e0b', 1024, 200);
    // Dua jalur peron bus AKAP + loket spandek merah + pagar pipa hijau (grogol_wm_1.jpg!)
    for (const [pu, pv, isMain] of [[-12.0, -5.5, true], [18.0, -5.5, false], [-4.0, 6.2, false]]) {
      LMK.put(matAndesite,     box(fTerm, pu, pv, 0.16, 26.0, 0.24, 4.2), -1);
      LMK.put(matRoxySqLouver, box(fTerm, pu, pv, 3.65, 27.2, 0.20, 5.2), -1);
      for (const cx0 of [-11.5, -4.0, 4.0, 11.5]) {
        LMK.put(matSwEmerald, cyl(...fTerm.P(pu + cx0, pv - 1.6), 0.40, 3.30, 0.10, 0.10, 6), -1);
        LMK.put(matSwEmerald, cyl(...fTerm.P(pu + cx0, pv + 1.6), 0.40, 3.20, 0.10, 0.10, 6), -1);
      }
      // Kios loket tiket AKAP berdinding spandek merah khas foto Terminal Grogol!
      LMK.put(matRoxyRed,   box(fTerm, pu - 8.2, pv - 0.3, 0.40, 6.4, 2.75, 2.4), -1);
      LMK.put(w1SkyGlass,   box(fTerm, pu - 8.2, pv + 0.94, 1.35, 4.2, 1.05, 0.12), -1);
      // Pagar pengaman pipa hijau & bangku penumpang
      LMK.put(matSwEmerald, box(fTerm, pu + 3.5, pv - 1.8, 0.95, 14.0, 0.10, 0.08), -1);
      putBench(...fTerm.P(pu + 2.5, pv + 0.3), -0.068, 0.40, -1);
      putBench(...fTerm.P(pu + 8.5, pv + 0.3), -0.068, 0.40, -1);
      if (isMain) {
        putArchSign(matTermSign, 16.5, 2.4, fTerm, pu, pv + 2.65, 4.25, 0);
        putArchSign(matTermSign, 16.5, 2.4, fTerm, pu, pv - 2.65, 4.25, Math.PI);
      }
    }
    // Pos Dishub Terminal Grogol sisi barat
    LMK.put(matWhiteClean, box(fTerm, -35.5, 5.2, 0.16, 4.2, 3.1, 3.6), -1);
    LMK.put(matRoxyCobalt, box(fTerm, -35.5, 5.2, 3.26, 4.8, 0.55, 4.2), -1);
    LMK.put(w1SkyGlass,    box(fTerm, -35.5, 7.02, 1.1, 3.0, 1.4, 0.14), -1);

    // 2 Unit Bus DAMRI / AKAP parkir di peron Terminal Grogol (livery putih-biru-kuning grogol_wm_1.jpg!)
    for (const [bu, bv] of [[-14.0, 0.4], [14.0, 0.4]]) {
      LMK.put(matWhiteClean, box(fTerm, bu, bv, 0.55, 10.6, 2.55, 2.45), -1);
      LMK.put(matDarkCharc,  box(fTerm, bu, bv, 1.65, 9.6, 1.05, 2.50), -1);
      LMK.put(matRoxyCobalt, box(fTerm, bu - 3.6, bv, 0.65, 2.2, 2.35, 2.49), -1);
      LMK.put(spbuYel,       box(fTerm, bu - 1.8, bv, 0.65, 1.4, 2.35, 2.49), -1);
      LMK.put(matWhiteClean, box(fTerm, bu, bv, 3.10, 4.8, 0.32, 1.55), -1); // unit AC atap bus
      for (const wx of [-3.2, 3.1]) for (const wz of [-1.18, 1.18]) {
        LMK.put(matDarkCharc, cyl(...fTerm.P(bu + wx, bv + wz), 0.16, 0.58, 0.46, 0.46, 8), -1);
      }
    }
    ctx.CUSTOM_NO_TREE_RECTS.push([-3942, -3864, -1933, -1907]);
    pushOccRect(-3903, -1920, 38.0, 12.5);

    /* B) BOULEVARD STREETSCAPE JL. KYAI TAPA (kt_wm_1.jpg & kt_wm_2.jpg):
          - Pagar trotoar baja putih (KT-1..KT-3 sisi luar trotoar)
          - Tiang utilitas beton PLN/Telkom + kotak trafo + kabel udara melengkung (KT-4..KT-5 sisi Utara)
          - Rambu hijau KHUSUS BUSWAY di tepi koridor TransJakarta Koridor 3/8/9! */
    const ktRoadZLocal = x => -1852 - (Math.max(0, Math.min(1, (x + 4395) / 1367)) * 94);

    // 1) Pagar trotoar putih (white steel footpath railings, kt_wm_1.jpg) sepanjang KT-1..KT-3
    const railSegs = [
      [-4280, -4220, 1], [-4145, -4035, 1], [-3965, -3865, 1], [-3735, -3610, 1],
      [-4275, -4035, -1], [-3740, -3540, -1],
    ];
    for (const [x0, x1, side] of railSegs) {
      const xm = (x0 + x1) * 0.5, len = x1 - x0;
      const zm = ktRoadZLocal(xm) + side * 19.2;
      const fR = frame(xm, zm, -0.068);
      LMK.put(matWhiteClean, box(fR, 0, 0, 0.88, len, 0.06, 0.06), -1);
      LMK.put(matWhiteClean, box(fR, 0, 0, 0.46, len, 0.05, 0.05), -1);
      for (let u = -len * 0.5; u <= len * 0.5; u += 4.5) {
        LMK.put(matWhiteClean, cyl(...fR.P(u, 0), 0.14, 0.82, 0.04, 0.04, 5), -1);
      }
    }

    // 2) Tiang kabel PLN/Telkom & kabel udara (KT-4..KT-5 sisi Utara, kt_wm_2.jpg!)
    const poleXs = [-3460, -3424, -3388, -3348, -3312, -3272, -3236, -3196, -3156, -3116, -3076];
    let prevPole = null;
    for (const px of poleXs) {
      const pz = ktRoadZLocal(px) - 20.4;
      if (pz < -1982.5) continue;
      const fP = frame(px, pz, -0.068);
      LMK.put(matCoolGrey,  cyl(px, pz, 0.10, 9.2, 0.12, 0.18, 6), -1);
      LMK.put(matDarkCharc, box(fP, 0, 0, 8.75, 0.14, 0.10, 1.55), -1);
      LMK.put(matDarkCharc, box(fP, 0, 0, 7.85, 0.12, 0.09, 1.25), -1);
      LMK.put(matRoxySand,  box(fP, 0, 0.24, 3.1, 0.44, 0.62, 0.32), -1); // kotak sambungan PLN krem
      if (prevPole) {
        const dx = px - prevPole[0], dz = pz - prevPole[1], dL = Math.hypot(dx, dz);
        const mx = (px + prevPole[0]) * 0.5, mz = (pz + prevPole[1]) * 0.5;
        const fW = frame(mx, mz, Math.atan2(dz, dx));
        // Bundel kabel udara hitam (kt_wm_2.jpg!)
        LMK.put(matDarkCharc, box(fW, 0, 0, 8.35, dL, 0.06, 0.06), -1);
        LMK.put(matDarkCharc, box(fW, 0, 0.35, 7.55, dL, 0.07, 0.07), -1);
      }
      prevPole = [px, pz];
    }

    // 3) Rambu Hijau KHUSUS BUSWAY (kt_wm_2.jpg) di 3 titik masuk lajur BRT Jl. Kyai Tapa
    const matBuswaySign = makeLabelSign('khususBuswaySign', 'KHUSUS', 'BUSWAY · KORIDOR 3/8/9', '#0b6e4f', '#ffffff', '#ffffff', 512, 224);
    for (const bx of [-4040, -3560, -3195]) {
      const bz = ktRoadZLocal(bx) - 18.6;
      const fS = frame(bx, bz, -0.068);
      LMK.put(matRoxySqLouver, cyl(bx, bz, 0.10, 5.4, 0.09, 0.11, 6), -1);
      LMK.put(matRoxySqLouver, box(fS, 0, 1.4, 5.2, 0.10, 0.10, 2.9), -1);
      LMK.put(matSwEmerald,    box(fS, 0, 2.3, 4.4, 0.12, 1.25, 2.2), -1);
      putArchSign(matBuswaySign, 2.1, 1.15, fS, 0.09, 2.3, 5.02, Math.PI * 0.5);
      putArchSign(matBuswaySign, 2.1, 1.15, fS, -0.09, 2.3, 5.02, -Math.PI * 0.5);
    }

    /* C) 360-DEGREE COMPLIMENTARY BUILDING GROUNDS, GARDENS, PARKING & PUBLIC PROPS ALONG JL. KYAI TAPA!
          Mengisi seluruh halaman/teras/samping gedung yang tadinya beton polos (Trisakti A, Aston Kartika,
          Apartemen Gloria, BNI 46, HKBP Petojo, FK Trisakti, RS Sumber Waras, Terminal Grogol, Roxy Square)
          dengan taman tropis, semak besar berlapis, bangku, kanopi parkir, mobil/motor parkir, lampu taman,
          tiang bendera, & pagar batas kawasan! */
    if (!window.__EXTRA_SHRUBS) window.__EXTRA_SHRUBS = [];
    ctx.state.EXTRA_TREES = ctx.state.EXTRA_TREES || [];
    const putKtBush = (x, z, sc = 1.6, hSc = 1.05, col = [0.17, 0.49, 0.19], y = 0.22) => {
      window.__EXTRA_SHRUBS.push([x, y, z, (x * 0.31 + z * 0.17) % 6.28, sc, hSc, sc * 0.94, col[0], col[1], col[2]]);
    };
    const putKtProtTree = (x, z, sp = 0, sc = 1.02) => {
      ctx.state.EXTRA_TREES.push([x, z, sp, sc, 0.85, 2]);
    };
    const putKtLampBollard = (x, z, y0 = 0.16) => {
      LMK.put(matDarkCharc, cyl(x, z, y0, 0.88, 0.09, 0.08, 6), -1);
      LMK.put(lbGlow,       cyl(x, z, y0 + 0.84, 0.16, 0.10, 0.10, 6), -1);
    };
    const putKtCar = (x, z, yaw, matBody, y0 = 0.16) => {
      const fc = frame(x, z, yaw);
      LMK.put(matBody,      box(fc, 0, 0, y0 + 0.26, 4.35, 0.72, 1.78), -1);
      LMK.put(matDarkCharc, box(fc, -0.18, 0, y0 + 0.96, 2.35, 0.56, 1.56), -1);
      for (const wx of [-1.35, 1.35]) for (const wz of [-0.88, 0.88]) {
        LMK.put(matDarkCharc, cyl(...fc.P(wx, wz), y0 + 0.02, 0.28, 0.30, 0.30, 6), -1);
      }
    };
    const putKtPlanter = (x, z, w, d, yaw = -0.068, wantPalm = false) => {
      const fp = frame(x, z, yaw);
      LMK.put(matAndesite, box(fp, 0, 0, 0.12, w, 0.48, d), -1);
      LMK.put(w1Green,     box(fp, 0, 0, 0.56, w - 0.36, 0.14, d - 0.36), -1);
      const nB = Math.max(2, Math.round(w / 2.2));
      for (let i = 0; i < nB; i++) {
        const u = -w * 0.38 + (nB === 1 ? 0 : (w * 0.76) * (i / (nB - 1)));
        const [bx, bz] = fp.P(u, 0);
        putKtBush(bx, bz, 1.45, 0.92, i % 3 === 0 ? [0.22, 0.54, 0.20] : [0.16, 0.46, 0.18], 0.58);
      }
      if (wantPalm) putPalm(x, z, 0.55, 7.6, 2.35);
    };
    const carMats = [matWhiteClean, matCoolGrey, matDarkCharc, matRoxyCobalt, matMaroon];

    /* 1 & 2) ASTON KARTIKA GROGOL & KAMPUS A TRISAKTI FORECOURTS:
          Dipindah penuh ke grogol-trisakti-untar.js (ground-grammar terpadu + podium melengkung Idachi Fitness!). */

    /* 3) APARTEMEN GLORIA, BNI 46, PLAZA TOYOTA & HKBP PETOJO (KT-3, -3595..-3448):
          Planter perimeter keliling, semak lebat, parkir mobil tamu/nasabah, taman gereja & lampu taman! */
    {
      // Gloria front/side garden planters & guest parking bays
      putKtPlanter(-3582, -1868, 9.5, 2.4, -0.068, true);
      putKtPlanter(-3550, -1868, 9.5, 2.4, -0.068, true);
      for (let k = 0; k < 4; k++) putKtCar(-3579 + k * 4.8, -1874, 0, carMats[(k + 1) % carMats.length]);
      for (let z = -1860; z <= -1826; z += 7.5) {
        putKtBush(-3592, z, 1.55, 1.02, [0.18, 0.50, 0.20]);
        putKtBush(-3544, z, 1.55, 1.02, [0.16, 0.47, 0.18]);
      }
      // BNI 46 side/front landscaped hedges + customer parked cars + twin flagpoles
      putKtPlanter(-3524, -1878, 8.5, 2.2, -0.068, false);
      for (let k = 0; k < 4; k++) putKtCar(-3522 + k * 4.5, -1873, Math.PI * 0.5, carMats[(k + 2) % carMats.length]);
      for (const fx of [-3506, -3503]) {
        LMK.put(spireM, cyl(fx, -1876, 0.14, 8.2, 0.06, 0.04, 6), -1);
        LMK.put(fx === -3506 ? matBniOrange : spbuRed, box(frame(fx + 0.7, -1876, 0.2), 0, 0, 7.6, 1.35, 0.45, 0.05), -1);
      }
      // Plaza Toyota customer display/service cars in forecourt (-3485, -1868)
      putKtCar(-3488.5, -1867, Math.PI * 0.5, matWhiteClean);
      putKtCar(-3484.5, -1867, Math.PI * 0.5, matCoolGrey);
      putKtCar(-3481.0, -1867, Math.PI * 0.5, spbuRed);
      putKtLampBollard(-3490, -1872);
      putKtLampBollard(-3480, -1872);
      // HKBP Petojo landscaped church front yard, benches & lush bush hedge
      putKtPlanter(-3464, -1872, 16.0, 2.8, -0.068, true);
      putBench(-3470, -1868, 0, 0.18);
      putBench(-3456, -1868, 0, 0.18);
      putKtProtTree(-3474, -1874, 6, 0.96);
      putKtProtTree(-3452, -1874, 4, 0.96);
      // FK Trisakti Kampus B front sidewalk garden strip (-3426..-3356, -1874)
      putKtPlanter(-3392, -1874, 24.0, 2.8, -0.068, true);
      for (const [tx, tz, sp] of [[-3422, -1876, 6], [-3398, -1876, 3], [-3374, -1876, 11]]) putKtProtTree(tx, tz, sp, 1.04);
      putBench(-3404, -1870, 0, 0.18);
      putBench(-3382, -1870, 0, 0.18);
    }

    /* 4) RS SUMBER WARAS & FK TRISAKTI KAMPUS B (KT-4, -3340..-3220, -1905..-1852):
          Mengubah pelataran parkir krem super-kosong depan RS Sumber Waras menjadi taman rumah sakit rindang,
          pulau planter palem & semak besar, parkir mobil pengunjung + ambulans, kanopi tunggu & pagar! */
    {
      // Pulau taman hijau utama depan RS Sumber Waras (-3276, -1880)
      putKtPlanter(-3276, -1886, 28.0, 4.2, -0.068, true);
      putKtPlanter(-3242, -1890, 18.0, 3.6, -0.068, true);
      for (const [tx, tz, sp] of [
        [-3292, -1884, 0], [-3278, -1886, 3], [-3262, -1888, 6], [-3244, -1890, 3], [-3228, -1892, 4],
        [-3346, -1880, 3], [-3362, -1880, 6],
      ]) putKtProtTree(tx, tz, sp, 1.04);
      // Barisan mobil pengunjung + 1 unit ambulans putih-merah RS Sumber Waras di pelataran depan!
      for (let k = 0; k < 8; k++) {
        const px = -3290 + k * 5.2;
        const pz = -1872 - k * 0.35;
        putKtCar(px, pz, Math.PI * 0.5, k === 0 ? matWhiteClean : carMats[k % carMats.length]);
        LMK.put(matWhiteClean, box(frame(px + 2.5, pz, 0), 0, 0, 0.14, 0.10, 0.03, 5.0), -1);
      }
      // Kanopi selasar tunggu pasien & bangku teduh
      const fSwWait = frame(-3268, -1864, -0.068);
      LMK.put(matWhiteClean, box(fSwWait, 0, 0, 3.25, 18.0, 0.24, 3.8), -1);
      LMK.put(matSwEmerald,  box(fSwWait, 0, -1.85, 3.35, 18.2, 0.22, 0.18), -1);
      for (const du of [-7.8, 0, 7.8]) LMK.put(matSwYellow, cyl(...fSwWait.P(du, 0), 0.14, 3.15, 0.16, 0.16, 6), -1);
      putBench(-3273, -1864, 0, 0.18);
      putBench(-3263, -1864, 0, 0.18);
      // Pos jaga gerbang masuk RS Sumber Waras + lampu bollard
      LMK.put(matWhiteClean, box(frame(-3298, -1888, -0.068), 0, 0, 0.14, 2.2, 2.5, 2.0), -1);
      LMK.put(matSwEmerald,  box(frame(-3298, -1888, -0.068), 0, 0, 2.64, 2.7, 0.26, 2.5), -1);
      for (let bx = -3294; bx <= -3232; bx += 12) putKtLampBollard(bx, -1892);
      // Taman Penyembuhan Tengah RS Sumber Waras (mengisi pelataran krem kosong di tengah paviliun -3256..-3204, -1812..-1762!)
      const fSwG = frame(-3230, -1788, 0);
      LMK.put(matAndesite, cyl(-3230, -1788, 0.14, 0.28, 16.5, 16.2, 24), -1);
      LMK.put(w1Green,   cyl(-3230, -1788, 0.38, 0.12, 15.6, 15.6, 24), -1);
      LMK.put(stoneLM,     box(fSwG, 0, 0, 0.44, 34.0, 0.10, 2.8), -1);
      LMK.put(stoneLM,     box(fSwG, 0, 0, 0.44, 2.8, 0.10, 34.0), -1);
      // Gazebo teduh pasien di pusat taman
      LMK.put(matAndesite, cyl(-3230, -1788, 0.46, 0.24, 4.2, 4.0, 8), -1);
      LMK.put(matSwEmerald, cyl(-3230, -1788, 3.45, 1.35, 4.8, 0.4, 8), -1);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        LMK.put(matWhiteClean, cyl(-3230 + Math.cos(a) * 3.4, -1788 + Math.sin(a) * 3.4, 0.68, 2.8, 0.14, 0.12, 6), -1);
        putKtProtTree(-3230 + Math.cos(a + 0.3) * 11.5, -1788 + Math.sin(a + 0.3) * 11.5, k % 2 === 0 ? 6 : 3, 1.06);
        putKtBush(-3230 + Math.cos(a) * 13.5, -1788 + Math.sin(a) * 13.5, 2.2, 1.45, [0.16, 0.49, 0.19]);
        putKtBush(-3230 + Math.cos(a + 0.5) * 9.0, -1788 + Math.sin(a + 0.5) * 9.0, 1.9, 1.25, [0.22, 0.54, 0.20]);
      }
      putBench(-3230, -1781, 0, 0.50);
      putBench(-3230, -1795, Math.PI, 0.50);
      for (const [bx, bz] of [[-3246, -1788], [-3214, -1788], [-3230, -1772], [-3230, -1804]]) putKtLampBollard(bx, bz, 0.42);
    }

    /* 5) SEMAK PENEDUH BESAR KELILING TERMINAL GROGOL, BUS APRON & ROXY SQUARE (KT-2 & KT-5)
          (Area selatan Aston Kartika kini terisi Podium Konferensi/Idachi Fitness & Rooftop Pool di grogol-trisakti-untar.js!) */
    {
      // Terminal Grogol Bus Boarding Apron & 4 Parked TransJakarta/City Buses (-4024..-3962, -1930..-1898!)
      const fTgCan = frame(-3992, -1918, -0.068);
      LMK.put(matAndesite,  box(fTgCan, 0, 0, 0.14, 42.0, 0.24, 5.2), -1);
      LMK.put(matWhiteClean, box(fTgCan, 0, 0, 4.45, 42.6, 0.34, 7.6), -1);
      LMK.put(spbuBlu,      box(fTgCan, 0, 3.65, 4.55, 42.8, 0.38, 0.26), -1);
      for (let du = -18; du <= 18; du += 9) LMK.put(matDarkCharc, cyl(...fTgCan.P(du, 0), 0.36, 4.10, 0.20, 0.18, 6), -1);
      for (let bu = -14; bu <= 14; bu += 9.5) {
        const [bx, bz] = fTgCan.P(bu, 6.2);
        const fBus = frame(bx, bz, -0.068 + 0.32);
        LMK.put(spbuBlu,      box(fBus, 0, 0, 0.42, 10.6, 1.35, 2.48), -1);
        LMK.put(matWhiteClean, box(fBus, 0, 0, 1.75, 10.5, 1.35, 2.44), -1);
        LMK.put(matDarkCharc, box(fBus, 0, 0, 1.80, 9.6, 0.92, 2.50), -1);
        LMK.put(matDarkCharc, box(fBus, 0, 0, 0.14, 9.8, 0.35, 2.32), -1);
      }
      for (let x = -4026; x <= -3962; x += 6.0) {
        putKtBush(x, -1932, 2.4, 1.65, [0.16, 0.48, 0.18]);
        if (Math.round(x) % 12 === 0) putKtProtTree(x, -1934, Math.round(x) % 24 === 0 ? 6 : 1, 1.12);
      }
      putBench(-4004, -1918, 0, 0.36);
      putBench(-3980, -1918, 0, 0.36);

      for (let x = -3944; x <= -3864; x += 6.5) {
        putKtBush(x, -1936, 2.25, 1.55, [0.16, 0.47, 0.18]);
      }
      for (let z = -1934; z <= -1908; z += 5.5) {
        putKtBush(-3946, z, 2.10, 1.42, [0.17, 0.50, 0.19]);
        putKtBush(-3860, z, 2.10, 1.42, [0.17, 0.50, 0.19]);
      }
      for (const [tx, tz, sp] of [[-3948, -1924, 1], [-3948, -1910, 0], [-3858, -1924, 1], [-3858, -1910, 6], [-3920, -1938, 0], [-3886, -1938, 1]]) {
        putKtProtTree(tx, tz, sp, 1.12);
      }
      // Semak & lampu bollard pengapit sisi timur & barat Roxy Square
      for (let z = -1908; z <= -1856; z += 7.5) {
        putKtBush(-3192, z, 2.15, 1.45, [0.18, 0.50, 0.20]);
        putKtBush(-3045, z, 2.15, 1.45, [0.18, 0.50, 0.20]);
      }
    }

    /* ========================================================================
       9D) FULL ITC ROXY MAS PRECINCT, MOTORCYCLE PARKING SEA, RUKO PERTOKOAN
           PARKING LANES, REAL JPO ROXY MAS, BUS SHELTERS & WEST CANAL GREENING!
           (1:1 Match to Satellite Photo #2 & Street View Photos #1 & #3!)
       ======================================================================== */
    {
      const putRoxyMoto = (x, z, yaw, colMat, y0 = 0.14) => {
        const fm = frame(x, z, yaw);
        LMK.put(matDarkCharc, box(fm, 0, 0, y0 + 0.12, 1.72, 0.36, 0.42), -1);
        LMK.put(colMat,       box(fm, 0.15, 0, y0 + 0.48, 0.92, 0.44, 0.48), -1);
        LMK.put(matDarkCharc, box(fm, -0.32, 0, y0 + 0.54, 0.65, 0.18, 0.40), -1);
      };
      const putRoxyBusShelter = (x, z, yaw, key, label) => {
        const fb = frame(x, z, yaw);
        LMK.put(matAndesite,     box(fb, 0, 0, 0.10, 9.2, 0.22, 3.0), -1);
        LMK.put(spbuYel,         box(fb, 0, 1.32, 0.30, 8.8, 0.04, 0.24), -1);
        LMK.put(matBusGlassRoxy, box(fb, -0.6, -1.05, 0.42, 6.2, 2.25, 0.09), -1);
        for (const du of [-4.0, -1.2, 1.6, 4.0]) {
          LMK.put(matDarkCharc,  box(fb, du, -1.05, 0.30, 0.15, 2.75, 0.15), -1);
        }
        LMK.put(matRoxyDeepTeal, box(fb, 0, 0.08, 3.02, 9.4, 0.18, 2.85), -1);
        LMK.put(lbGlow,          box(fb, 0, 0.08, 2.92, 7.8, 0.08, 0.22), -1);
        putBench(...fb.P(-0.8, -0.52), yaw, 0.32);
        const sBus = makeLabelSign(key, 'BUS STOP · ROXY MAS', label, '#0f365c', '#ffffff', '#f0a818', 1024, 180);
        putArchSign(sBus, 5.4, 0.68, fb, -0.2, 1.46, 3.22, 0);
      };
      const motoMats = [matDarkCharc, matRoxyRed, matWhiteClean, matRoxyCobalt, matCoolGrey];

      /* 1) ICONIC ITC ROXY MAS WEST MOTORCYCLE PARKING SEA (52 motorcycles under dark shade canopies along x=-2767..-2762!) */
      for (const [za, zb] of [[-1888, -1856], [-1846, -1808]]) {
        const zm = (za + zb) * 0.5, zl = zb - za;
        LMK.put(matAndesite,  box(frame(-2764.8, zm, 0), 0, 0, 0.10, 5.8, 0.10, zl), -1);
        LMK.put(matDarkCharc, box(frame(-2764.8, zm, 0), 0, 0, 2.65, 5.2, 0.14, zl - 1.2), -1);
        for (let z = za + 2; z <= zb - 2; z += 7.5) {
          LMK.put(matCoolGrey, cyl(-2762.5, z, 0.16, 2.5, 0.08, 0.07, 6), -1);
          LMK.put(matCoolGrey, cyl(-2767.0, z, 0.16, 2.5, 0.08, 0.07, 6), -1);
        }
        let mi = 0;
        for (let z = za + 1.6; z <= zb - 1.6; z += 2.2) {
          putRoxyMoto(-2763.5, z, 0.18,  motoMats[mi % motoMats.length]);
          putRoxyMoto(-2766.0, z, -0.15, motoMats[(mi + 2) % motoMats.length]);
          mi++;
        }
      }
      /* 2 Modern Glass Bus Stop Shelters on Jl. Tanjung Selor (matching the 2 blue bus stop icons in Photo #2!) */
      putRoxyBusShelter(-2787.2, -1886.0, -Math.PI * 0.5, 'busRoxySelorN', 'JL. TANJUNG SELOR · ITC ROXY MAS');
      putRoxyBusShelter(-2782.0, -1812.0, -Math.PI * 0.5, 'busRoxySelorS', 'JL. TANJUNG SELOR · HARI HARI');

      /* 2) ITC ROXY MAS EAST PARKING APRON + LUSH TREE STRIP SEPARATING XIAOMI SERVICE CENTER (Photo #2!) */
      for (let z = -1896, k = 0; z <= -1842; z += 6.2, k++) {
        putKtCar(-2652.2, z, 0.0, carMats[k % carMats.length]);
        LMK.put(matWhiteClean, box(frame(-2652.2, z + 3.0, 0), 0, 0, 0.14, 4.6, 0.02, 0.10), -1);
      }
      /* Dense green tree & bush median strip along x = -2641.2 (clearly visible green stripe east of ITC in Photo #2!) */
      for (let z = -1920, k = 0; z <= -1838; z += 9.5, k++) {
        putKtProtTree(-2641.2, z, k % 2 === 0 ? 6 : 11, 1.08);
        putKtBush(-2641.2, z + 4.2, 2.2, 1.45, [0.16, 0.48, 0.19]);
        if (k % 2 === 0) putKtLampBollard(-2641.2, z - 2.2);
      }
      /* Front North entrance queued visitor cars & East corner parked vans */
      for (const [cx0, cz0, yaw, mi] of [
        [-2732, -1914.5, 0, 0], [-2724, -1914.5, 0, 1], [-2688, -1914.5, 0, 2], [-2680, -1914.5, 0, 3],
        [-2752, -1914.5, 0.15, 4], [-2668, -1914.5, -0.1, 0],
      ]) putKtCar(cx0, cz0, yaw, carMats[mi]);

      /* 3) SOUTH LOADING DOCK & SERVICE APRON (-2745..-2705, -1793) */
      for (let k = 0; k < 3; k++) {
        const fx = -2738 + k * 9.5;
        LMK.put(matWhiteClean, box(frame(fx, -1793.5, 0), 0, 0, 0.45, 5.8, 2.25, 2.35), -1);
        LMK.put(matRoxyCobalt, box(frame(fx + 3.5, -1793.5, 0), 0, 0, 0.45, 1.85, 1.85, 2.20), -1);
        LMK.put(matDarkCharc,  box(frame(fx + 0.5, -1793.5, 0), 0, 0, 0.14, 7.0, 0.35, 2.15), -1);
      }

      /* 4) (JPO Jl. KH Hasyim Ashari timur flyover sudah dirender 1:1 dari OSM asli tepat di x=-2538 depan Bank BRI — nol duplikasi!) */

      /* 5) KOMPLEK RUKO NIAGA ITC ROXY MAS (JL. ROXY MAS PERTOKOAN) — POCKET PARK GROVE,
            BANK BRI FORECOURT, MASJID COURTYARD & 38+ PARKED CARS/MOTORCYCLES ALONG SHOPHOUSE BAYS! */
      /* Signature Lush Green Pocket Park Grove south-east of Xiaomi Exclusive Service Center (-2608, -1788, Photo #2!) */
      LMK.put(matAndesite, cyl(-2608.0, -1788.0, 0.12, 0.30, 10.5, 10.2, 18), -1);
      LMK.put(w1Green,     cyl(-2608.0, -1788.0, 0.38, 0.14, 9.6, 9.6, 18), -1);
      for (const [tx, tz, sp] of [
        [-2613, -1791, 6], [-2604, -1792, 0], [-2609, -1784, 1], [-2602, -1785, 11], [-2614, -1784, 3],
      ]) putKtProtTree(tx, tz, sp, 1.18);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        putKtBush(-2608 + Math.cos(a) * 7.8, -1788 + Math.sin(a) * 7.8, 2.35, 1.55, [0.16, 0.50, 0.19], 0.42);
      }
      putBench(-2608, -1798.5, 0, 0.20);
      putBench(-2618.5, -1788, Math.PI * 0.5, 0.20);

      /* Diagonal Ruko Niaga Parking Bays (cars + motorcycles lining Jl. Roxy Mas Pertokoan, Photo #2!) */
      const rukoParkingRows = [
        /* Along NE Ruko row north of Xiaomi / toward Bank BRI (z = -1913..-1870) */
        [-2618, -1912.5, 0, 5, 6.2, 0],
        [-2618, -1871.5, 0, 6, 6.2, 0],
        [-2552, -1913.0, 0, 4, 6.2, 0], // Bank BRI Roxy front parking
        /* Along diagonal Jl. Roxy Mas Pertokoan alleys south & southeast of ITC Roxy Mas */
        [-2732, -1768.0, -0.56, 6, 6.8, -4.2],
        [-2705, -1722.0, -0.56, 6, 6.8, -4.2],
        [-2638, -1754.0,  0.98, 5, 4.2,  6.2],
        [-2592, -1768.0,  0.98, 5, 4.2,  6.2],
      ];
      let rcIdx = 0;
      for (const [sx, sz, yaw, count, dx, dz] of rukoParkingRows) {
        for (let k = 0; k < count; k++) {
          const px = sx + k * dx, pz = sz + k * dz;
          putKtCar(px, pz, yaw, carMats[rcIdx % carMats.length]);
          if (k % 2 === 1) putRoxyMoto(px + 2.4, pz - 1.4, yaw + 0.3, motoMats[rcIdx % motoMats.length]);
          rcIdx++;
        }
      }
      /* Masjid Jami Ar-Rahmat courtyard greenery & shade trees (-2464..-2444, -1874..-1852) */
      for (const [tx, tz, sp] of [[-2465, -1871, 3], [-2444, -1871, 3], [-2465, -1855, 6], [-2444, -1855, 11]]) {
        putKtProtTree(tx, tz, sp, 1.04);
        putKtBush(tx, tz + 1.8, 1.85, 1.25, [0.16, 0.50, 0.19]);
      }

      /* 6) JL. KH. HASYIM ASHARI & WEST CANAL (KALI DURI / BANJIR KANAL BARAT) LUSH RIPARIAN GREENING! */
      /* South & North sidewalk trees + thick roadside bushes along Jl. KH. Hasyim Ashari (x = -2760..-2455) */
      for (let x = -2634, k = 0; x <= -2455; x += 14, k++) {
        if (Math.abs(x + 2508) < 10) continue; // skip JPO stairs
        putKtProtTree(x, -1926.5, k % 3 === 0 ? 3 : 11, 1.06);
        putKtBush(x + 3.2, -1926.5, 2.35, 1.50, [0.17, 0.50, 0.19]);
        putKtProtTree(x + 4, -1964.0, k % 2 === 0 ? 6 : 11, 1.08);
        putKtBush(x, -1963.5, 2.25, 1.45, [0.16, 0.48, 0.18]);
      }
      /* Kali Duri & Jl. Tanjung Selor West Riparian Embankment (lush trees + bushes + canal railing, z = -1925..-1725!) */
      for (let z = -1924, k = 0; z <= -1728; z += 13, k++) {
        const tC = (z + 1924) / 196;
        const cxD = -2805.0 + tC * 42.0; // tracks Kali Duri bank cleanly
        putKtProtTree(cxD + 7.5, z, k % 2 === 0 ? 6 : 11, 1.12);
        putKtBush(cxD + 7.0, z + 3.8, 2.75, 1.85, [0.15, 0.47, 0.18]);
        putKtBush(cxD - 8.5, z,       2.55, 1.70, [0.17, 0.49, 0.19]);
        if (k % 2 === 0) putKtProtTree(cxD - 9.2, z + 4.0, 1, 1.06);
      }
      /* Banjir Kanal Barat East Embankment (far left of Photo #2: lush green riverfront trees & bushes!) */
      for (let k = 0; k <= 12; k++) {
        const tB = k / 12;
        const bx = -2968.0 + tB * 118.0;
        const bz = -1910.0 + tB * 176.0;
        putKtProtTree(bx, bz, k % 2 === 0 ? 6 : 0, 1.18);
        putKtBush(bx + 3.5, bz - 2.5, 3.2, 2.1, [0.15, 0.46, 0.18]);
      }
    }
  }

  void pushOccRect; void tileM; void matBpGrn; void matMaroon; void w1Bronze;
}
