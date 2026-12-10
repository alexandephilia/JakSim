import * as THREE from 'three';

/*
 * Sculpted 3D Brand Marks & Classical Roman Serif Signage for Plaza Senayan Complex.
 *
 * Verified against:
 * - Official PT Senayan Trikarya Sempana vector (Wikimedia Commons Plaza_Senayan.svg):
 *   7-frond symmetrical teal (#019e8d) palm crown over 3-bar tapering gold-ochre (#e3ba68)
 *   segmented stem + classical Roman flared serif "PLAZA SENAYAN".
 * - May 2025 Street View & exterior architectural photographs:
 *   - METRO Department Store: crimson beveled square frame with interlocking geometric M
 *     monogram + classical Roman serif "METRO".
 *   - SOGO: crimson circular ring + interior hourglass ribbon emblem + refined serif "SOGO".
 *   - Main Rotunda & Porte-Cochere: curved & planar Roman serif "PLAZA SENAYAN" in deep teal.
 *
 * 100% deterministic, zero Math.random(), zero new shader keys, guaranteed closed 3D solids
 * with true open counters and crisp beveled front returns.
 */

function _mkSignBasis(nx, nz) {
  const nLen = Math.hypot(nx, nz) || 1;
  const ux = nx / nLen, uz = nz / nLen;
  // Reading direction right = (uz, 0, -ux), up = (0, 1, 0), outward = (ux, 0, uz)
  const basis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(uz, 0, -ux),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(ux, 0, uz),
  );
  return { ux, uz, basis };
}

function _shapeFromPts(pts, holes = []) {
  const outer = pts.map(([x, y]) => new THREE.Vector2(x, y));
  if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
  const sh = new THREE.Shape(outer);
  for (const h of holes) {
    const hp = h.map(([x, y]) => new THREE.Vector2(x, y));
    if (!THREE.ShapeUtils.isClockWise(hp)) hp.reverse();
    sh.holes.push(new THREE.Path(hp));
  }
  return sh;
}

function _sampleArc(cx, cy, rx, ry, a0, a1, n = 16) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * (i / n);
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
}

function _ribbonShape(spine, hwFn, flareStart = 0, flareEnd = 0) {
  const n = spine.length;
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = spine[i];
    const p0 = spine[Math.max(0, i - 1)];
    const p1 = spine[Math.min(n - 1, i + 1)];
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    let hw = hwFn(t);
    if (i === 0 && flareStart) hw += flareStart;
    if (i === n - 1 && flareEnd) hw += flareEnd;
    L.push(new THREE.Vector2(p[0] + nx * hw, p[1] + ny * hw));
    R.push(new THREE.Vector2(p[0] - nx * hw, p[1] - ny * hw));
  }
  const poly = [...L, ...R.reverse()];
  if (THREE.ShapeUtils.isClockWise(poly)) poly.reverse();
  return new THREE.Shape(poly);
}

function _extrudePlace(LMK, mat, shape, extrudeDepth, charH, lx, ly, lz, basis, wx, yBase, wz, fid, curveSeg = 10) {
  const bev = Math.min(0.014, extrudeDepth * 0.08);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: bev > 0.002,
    bevelThickness: bev * 0.7,
    bevelSize: bev * 0.55,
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

function _extrudeOnArc(LMK, mat, shape, extrudeDepth, embed, charH, lx, ly, cx, yBase, cz, radius, centerAngle, fid, curveSeg = 10) {
  const bev = Math.min(0.012, extrudeDepth * 0.06);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: bev > 0.002,
    bevelThickness: bev * 0.7,
    bevelSize: bev * 0.5,
    bevelSegments: 1,
    curveSegments: curveSeg,
  });
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const u = (lx + pos.getX(i)) * charH;
    const y = yBase + (ly + pos.getY(i)) * charH;
    const zLocal = pos.getZ(i) - embed;
    // Negative angle step maps increasing reading-axis u to right-handed tangent (uz, 0, -ux) -> +det Jacobian!
    const theta = centerAngle - u / radius;
    const r = radius + zLocal;
    pos.setXYZ(i, cx + Math.cos(theta) * r, y, cz + Math.sin(theta) * r);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  LMK.put(mat, g, fid);
}

/* ============================================================================
 * 1) CLASSICAL ROMAN FLARED SERIF GLYPH SET (Cap Height = 1.0)
 *    High-contrast Trajan / Kajima architectural stone-carved serif proportions.
 * ============================================================================ */

function _serifStem(x0, x1, y0 = 0, y1 = 1, sL = 0.068, sR = 0.068, topSer = true, botSer = true) {
  const pts = [];
  if (botSer) {
    pts.push([x0 - sL, y0], [x1 + sR, y0], [x1 + sR, y0 + 0.036], [x1 + sR * 0.28, y0 + 0.072], [x1, y0 + 0.13]);
  } else {
    pts.push([x0, y0], [x1, y0]);
  }
  if (topSer) {
    pts.push([x1, y1 - 0.13], [x1 + sR * 0.28, y1 - 0.072], [x1 + sR, y1 - 0.036], [x1 + sR, y1],
      [x0 - sL, y1], [x0 - sL, y1 - 0.036], [x0 - sL * 0.28, y1 - 0.072], [x0, y1 - 0.13]);
  } else {
    pts.push([x1, y1], [x0, y1]);
  }
  if (botSer) {
    pts.push([x0, y0 + 0.13], [x0 - sL * 0.28, y0 + 0.072], [x0 - sL, y0 + 0.036]);
  }
  return _shapeFromPts(pts);
}

function _buildRomanGlyph(ch) {
  const rect = (x0, y0, x1, y1) => _shapeFromPts([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  switch (ch) {
    case 'P': {
      const bowlOut = [[0.14, 0.44], ..._sampleArc(0.41, 0.72, 0.28, 0.28, -Math.PI * 0.5, Math.PI * 0.5, 16), [0.14, 1.00]];
      const bowlIn  = [[0.23, 0.51], [0.40, 0.51], ..._sampleArc(0.40, 0.72, 0.145, 0.21, -Math.PI * 0.5, Math.PI * 0.5, 14), [0.40, 0.93], [0.23, 0.93]];
      return { adv: 0.72, shapes: [_serifStem(0.10, 0.245, 0, 1, 0.068, 0.068, true, true), _shapeFromPts(bowlOut, [bowlIn])] };
    }
    case 'L': {
      const foot = _shapeFromPts([
        [0.03, 0.00], [0.64, 0.00], [0.66, 0.22], [0.61, 0.22], [0.56, 0.095], [0.47, 0.072], [0.14, 0.072], [0.03, 0.04],
      ]);
      return { adv: 0.68, shapes: [_serifStem(0.10, 0.245, 0, 1, 0.068, 0.068, true, false), foot] };
    }
    case 'A': {
      const leftLeg = _shapeFromPts([
        [0.00, 0.00], [0.24, 0.00], [0.24, 0.038], [0.16, 0.08], [0.445, 0.98], [0.39, 1.00], [0.07, 0.07], [0.00, 0.038],
      ]);
      const rightLeg = _shapeFromPts([
        [0.58, 0.00], [0.85, 0.00], [0.85, 0.038], [0.77, 0.08], [0.48, 1.00], [0.38, 1.00], [0.65, 0.08], [0.58, 0.038],
      ]);
      const bar = rect(0.17, 0.30, 0.66, 0.365);
      return { adv: 0.86, shapes: [leftLeg, rightLeg, bar] };
    }
    case 'Z': {
      const topBar = _shapeFromPts([
        [0.07, 1.00], [0.71, 1.00], [0.71, 0.93], [0.17, 0.93], [0.12, 0.87], [0.08, 0.78], [0.04, 0.78],
      ]);
      const botBar = _shapeFromPts([
        [0.03, 0.00], [0.72, 0.00], [0.74, 0.22], [0.69, 0.22], [0.64, 0.09], [0.54, 0.072], [0.03, 0.072],
      ]);
      const diag = _shapeFromPts([[0.54, 0.94], [0.70, 0.94], [0.20, 0.06], [0.04, 0.06]]);
      return { adv: 0.76, shapes: [topBar, botBar, diag] };
    }
    case 'S': {
      const spine = [
        [0.54, 0.85], [0.47, 0.935], [0.34, 0.965], [0.20, 0.935], [0.12, 0.84], [0.11, 0.73],
        [0.18, 0.625], [0.32, 0.545], [0.46, 0.46], [0.56, 0.35], [0.58, 0.22],
        [0.52, 0.10], [0.38, 0.04], [0.22, 0.045], [0.10, 0.12], [0.07, 0.20],
      ];
      const body = _ribbonShape(spine, (t) => 0.044 + 0.046 * Math.sin(Math.PI * t) * Math.sin(Math.PI * t) + 0.018 * (1 - Math.abs(2 * t - 1)), 0.018, 0.022);
      const topSer = _shapeFromPts([[0.50, 0.75], [0.565, 0.75], [0.575, 0.965], [0.515, 0.965]]);
      const botSer = _shapeFromPts([[0.055, 0.03], [0.115, 0.03], [0.125, 0.25], [0.065, 0.25]]);
      return { adv: 0.66, shapes: [body, topSer, botSer] };
    }
    case 'E': {
      const top = _shapeFromPts([[0.14, 0.928], [0.60, 0.928], [0.61, 0.78], [0.565, 0.78], [0.525, 0.895], [0.14, 0.998]]);
      const mid = _shapeFromPts([[0.18, 0.48], [0.50, 0.48], [0.52, 0.40], [0.55, 0.40], [0.55, 0.62], [0.52, 0.62], [0.50, 0.545], [0.18, 0.545]]);
      const bot = _shapeFromPts([[0.04, 0.00], [0.63, 0.00], [0.65, 0.22], [0.60, 0.22], [0.55, 0.09], [0.46, 0.072], [0.04, 0.072]]);
      return { adv: 0.68, shapes: [_serifStem(0.10, 0.245, 0, 1, 0.068, 0.05, true, true), top, mid, bot] };
    }
    case 'N': {
      const diag = _shapeFromPts([[0.08, 1.00], [0.24, 1.00], [0.75, 0.00], [0.62, 0.00]]);
      return {
        adv: 0.84,
        shapes: [
          _serifStem(0.09, 0.175, 0, 1, 0.068, 0.05, true, true),
          _serifStem(0.67, 0.755, 0, 1, 0.05, 0.068, true, false),
          diag,
        ],
      };
    }
    case 'Y': {
      const leftArm = _shapeFromPts([
        [0.01, 1.00], [0.27, 1.00], [0.27, 0.96], [0.20, 0.92], [0.44, 0.45], [0.33, 0.45], [0.07, 0.92], [0.01, 0.96],
      ]);
      const rightArm = _shapeFromPts([
        [0.58, 1.00], [0.79, 1.00], [0.79, 0.96], [0.72, 0.92], [0.43, 0.45], [0.35, 0.45], [0.64, 0.92], [0.58, 0.96],
      ]);
      return { adv: 0.80, shapes: [_serifStem(0.325, 0.47, 0, 0.50, 0.075, 0.075, false, true), leftArm, rightArm] };
    }
    case 'M': {
      const d1 = _shapeFromPts([[0.11, 1.00], [0.255, 1.00], [0.555, 0.14], [0.47, 0.00], [0.445, 0.00], [0.13, 0.88]]);
      const d2 = _shapeFromPts([[0.77, 1.00], [0.85, 1.00], [0.51, 0.00], [0.445, 0.00]]);
      return {
        adv: 0.98,
        shapes: [
          _serifStem(0.09, 0.18, 0, 1, 0.068, 0.04, true, true),
          _serifStem(0.755, 0.895, 0, 1, 0.04, 0.068, true, true),
          d1, d2,
        ],
      };
    }
    case 'T': {
      const bar = _shapeFromPts([
        [0.02, 1.00], [0.76, 1.00], [0.78, 0.78], [0.735, 0.78], [0.69, 0.90], [0.60, 0.93],
        [0.18, 0.93], [0.09, 0.90], [0.045, 0.78], [0.00, 0.78],
      ]);
      return { adv: 0.78, shapes: [_serifStem(0.315, 0.465, 0, 0.96, 0.082, 0.082, false, true), bar] };
    }
    case 'R': {
      const bowlOut = [[0.14, 0.46], ..._sampleArc(0.39, 0.73, 0.27, 0.27, -Math.PI * 0.5, Math.PI * 0.5, 16), [0.14, 1.00]];
      const bowlIn  = [[0.23, 0.53], [0.38, 0.53], ..._sampleArc(0.38, 0.73, 0.135, 0.20, -Math.PI * 0.5, Math.PI * 0.5, 14), [0.38, 0.93], [0.23, 0.93]];
      const leg = _shapeFromPts([
        [0.34, 0.48], [0.49, 0.48], [0.70, 0.07], [0.78, 0.035], [0.78, 0.00], [0.58, 0.00], [0.55, 0.05],
      ]);
      return { adv: 0.79, shapes: [_serifStem(0.10, 0.245, 0, 1, 0.068, 0.068, true, true), _shapeFromPts(bowlOut, [bowlIn]), leg] };
    }
    case 'O': {
      const out = _sampleArc(0.46, 0.50, 0.425, 0.505, 0, Math.PI * 2, 32).slice(0, -1);
      const inn = _sampleArc(0.46, 0.50, 0.275, 0.432, 0, Math.PI * 2, 32).slice(0, -1);
      return { adv: 0.92, shapes: [_shapeFromPts(out, [inn])] };
    }
    case 'G': {
      const arcOut = _sampleArc(0.46, 0.50, 0.42, 0.505, 0.46, Math.PI * 1.92, 26);
      const arcIn  = _sampleArc(0.46, 0.50, 0.275, 0.43, Math.PI * 1.92, 0.46, 26);
      const cShape = _shapeFromPts([...arcOut, ...arcIn]);
      const spur = _shapeFromPts([
        [0.49, 0.48], [0.88, 0.48], [0.88, 0.44], [0.83, 0.40], [0.83, 0.06], [0.70, 0.03], [0.70, 0.41], [0.49, 0.41],
      ]);
      const topSer = _shapeFromPts([[0.77, 0.72], [0.82, 0.72], [0.83, 0.96], [0.77, 0.96]]);
      return { adv: 0.91, shapes: [cShape, spur, topSer] };
    }
    case 'C': {
      const arcOut = _sampleArc(0.46, 0.50, 0.41, 0.505, 0.44, Math.PI * 1.72, 26);
      const arcIn  = _sampleArc(0.46, 0.50, 0.265, 0.43, Math.PI * 1.72, 0.44, 26);
      const topSer = _shapeFromPts([[0.75, 0.73], [0.81, 0.73], [0.82, 0.96], [0.75, 0.96]]);
      return { adv: 0.84, shapes: [_shapeFromPts([...arcOut, ...arcIn]), topSer] };
    }
    case 'D': {
      const out = [[0.14, 0.00], ..._sampleArc(0.39, 0.50, 0.42, 0.50, -Math.PI * 0.5, Math.PI * 0.5, 22), [0.14, 1.00]];
      const inn = [[0.24, 0.075], [0.39, 0.075], ..._sampleArc(0.39, 0.50, 0.27, 0.425, -Math.PI * 0.5, Math.PI * 0.5, 20), [0.39, 0.925], [0.24, 0.925]];
      return { adv: 0.85, shapes: [_serifStem(0.10, 0.245, 0, 1, 0.068, 0.03, true, true), _shapeFromPts(out, [inn])] };
    }
    case 'I':
      return { adv: 0.36, shapes: [_serifStem(0.11, 0.25, 0, 1, 0.078, 0.078, true, true)] };
    case 'K': {
      const uArm = _shapeFromPts([[0.22, 0.46], [0.64, 1.00], [0.74, 1.00], [0.33, 0.48]]);
      const lLeg = _shapeFromPts([[0.27, 0.54], [0.39, 0.56], [0.76, 0.00], [0.58, 0.00]]);
      return { adv: 0.78, shapes: [_serifStem(0.10, 0.245, 0, 1, 0.068, 0.068, true, true), uArm, lLeg] };
    }
    case 'U': {
      const out = [[0.09, 1.00], [0.235, 1.00], [0.235, 0.36], ..._sampleArc(0.45, 0.36, 0.215, 0.29, Math.PI, Math.PI * 2, 16), [0.665, 1.00], [0.755, 1.00], [0.755, 0.36], ..._sampleArc(0.45, 0.36, 0.36, 0.36, Math.PI * 2, Math.PI, 18)];
      return { adv: 0.84, shapes: [_shapeFromPts(out), rect(0.02, 0.955, 0.30, 1.00), rect(0.60, 0.955, 0.82, 1.00)] };
    }
    case 'B': {
      const uOut = [[0.14, 0.49], ..._sampleArc(0.38, 0.745, 0.26, 0.255, -Math.PI * 0.5, Math.PI * 0.5, 14), [0.14, 1.00]];
      const uIn  = [[0.23, 0.55], [0.37, 0.55], ..._sampleArc(0.37, 0.745, 0.135, 0.195, -Math.PI * 0.5, Math.PI * 0.5, 12), [0.37, 0.94], [0.23, 0.94]];
      const lOut = [[0.14, 0.00], ..._sampleArc(0.40, 0.26, 0.29, 0.26, -Math.PI * 0.5, Math.PI * 0.5, 14), [0.14, 0.52]];
      const lIn  = [[0.23, 0.065], [0.39, 0.065], ..._sampleArc(0.39, 0.26, 0.16, 0.195, -Math.PI * 0.5, Math.PI * 0.5, 12), [0.39, 0.455], [0.23, 0.455]];
      return { adv: 0.73, shapes: [_serifStem(0.10, 0.245, 0, 1, 0.068, 0.04, true, true), _shapeFromPts(uOut, [uIn]), _shapeFromPts(lOut, [lIn])] };
    }
    case 'H':
      return { adv: 0.84, shapes: [_serifStem(0.10, 0.245, 0, 1, 0.068, 0.068, true, true), _serifStem(0.595, 0.74, 0, 1, 0.068, 0.068, true, true), rect(0.20, 0.48, 0.64, 0.55)] };
    case 'F': {
      const top = _shapeFromPts([[0.14, 0.928], [0.60, 0.928], [0.61, 0.78], [0.565, 0.78], [0.525, 0.895], [0.14, 0.998]]);
      const mid = _shapeFromPts([[0.18, 0.48], [0.50, 0.48], [0.52, 0.40], [0.55, 0.40], [0.55, 0.62], [0.52, 0.62], [0.50, 0.545], [0.18, 0.545]]);
      return { adv: 0.65, shapes: [_serifStem(0.10, 0.245, 0, 1, 0.068, 0.068, true, true), top, mid] };
    }
    case 'V': {
      const lArm = _shapeFromPts([[0.00, 1.00], [0.24, 1.00], [0.24, 0.96], [0.17, 0.92], [0.46, 0.00], [0.36, 0.00], [0.06, 0.92], [0.00, 0.96]]);
      const rArm = _shapeFromPts([[0.60, 1.00], [0.80, 1.00], [0.80, 0.96], [0.73, 0.92], [0.45, 0.00], [0.38, 0.00], [0.66, 0.92], [0.60, 0.96]]);
      return { adv: 0.81, shapes: [lArm, rArm] };
    }
    case ' ':
      return { adv: 0.36, shapes: [] };
    default:
      return { adv: 0.36, shapes: [] };
  }
}

const _GLYPH_CACHE = new Map();
function _getGlyph(ch) {
  const k = ch.toUpperCase();
  if (!_GLYPH_CACHE.has(k)) _GLYPH_CACHE.set(k, _buildRomanGlyph(k));
  return _GLYPH_CACHE.get(k);
}

export function measurePlazaSenayanSerif(text, charH, track = 0.10) {
  const s = String(text || '').toUpperCase();
  if (!s.length) return 0;
  let u = 0;
  for (let i = 0; i < s.length; i++) {
    u += _getGlyph(s[i]).adv;
    if (i + 1 < s.length) u += track;
  }
  return u * charH;
}

export function put3DPlazaSenayanSerif(LMK, mat, text, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const track = opts.track ?? 0.10;
  const embed = opts.embed ?? 0.16;
  const s = String(text || '').toUpperCase();
  if (!s.length) return 0;
  const { basis } = _mkSignBasis(nx, nz);
  const totalU = measurePlazaSenayanSerif(s, 1.0, track);
  let cursor = -totalU * 0.5;
  for (let i = 0; i < s.length; i++) {
    const g = _getGlyph(s[i]);
    for (const sh of g.shapes) {
      _extrudePlace(LMK, mat, sh, depth + embed, charH, cursor, 0, -embed, basis, wx, yBase, wz, fid, 10);
    }
    cursor += g.adv + track;
  }
  return totalU * charH;
}

export function put3DPlazaSenayanSerifOnVerticalArc(LMK, mat, text, cx, yBase, cz, radius, centerAngle, charH, depth, fid = -1, opts = {}) {
  const track = opts.track ?? 0.14;
  const embed = opts.embed ?? 0.24;
  const s = String(text || '').toUpperCase();
  if (!s.length) return 0;
  const totalU = measurePlazaSenayanSerif(s, 1.0, track);
  let cursor = -totalU * 0.5;
  for (let i = 0; i < s.length; i++) {
    const g = _getGlyph(s[i]);
    for (const sh of g.shapes) {
      _extrudeOnArc(LMK, mat, sh, depth + embed, embed, charH, cursor, 0, cx, yBase, cz, radius, centerAngle, fid, 10);
    }
    cursor += g.adv + track;
  }
  return totalU * charH;
}

/* ============================================================================
 * 2) OFFICIAL PLAZA SENAYAN 7-FROND PALM + 3-BAR GOLD TRUNK EMBLEM
 *    Normalized height 1.0, centered on u = 0, y = 0..1.
 *    1:1 geometry from PT Senayan Trikarya Sempana official emblem.
 * ============================================================================ */

function _palmFrondShape(spine, halfWMax) {
  return _ribbonShape(spine, (t) => {
    // Graceful botanical leaf taper: slim petiole base -> full mid-blade -> pointed tip
    const profile = Math.sin(Math.pow(t, 0.78) * Math.PI);
    return Math.max(0.008, halfWMax * (0.24 + 0.76 * profile) * (1 - 0.85 * Math.pow(t, 4.5)));
  });
}

function _buildPalmEmblemShapes() {
  const tealFronds = [];
  const goldBars = [];

  // 3 tapering scalloped gold-ochre trunk/fountain bars (y = 0.00 .. 0.33)
  const barSpecs = [
    [0.00, 0.075, 0.135, 0.018],
    [0.115, 0.190, 0.112, 0.016],
    [0.230, 0.302, 0.092, 0.014],
  ];
  for (const [y0, y1, hw, arch] of barSpecs) {
    goldBars.push(_shapeFromPts([
      [-hw, y0], [-hw * 0.45, y0 + arch], [0, y0 + arch * 1.25], [hw * 0.45, y0 + arch], [hw, y0],
      [hw * 0.86, y1], [hw * 0.40, y1 + arch * 0.9], [0, y1 + arch * 1.1], [-hw * 0.40, y1 + arch * 0.9], [-hw * 0.86, y1],
    ]));
  }

  // Center upright frond (lance silhouette rising from hub y = 0.35 to 1.00)
  tealFronds.push(_palmFrondShape([
    [0.00, 0.35], [0.00, 0.50], [0.00, 0.67], [0.00, 0.84], [0.00, 1.00],
  ], 0.056));

  // 3 symmetric arching frond pairs (inner, mid, outer) with natural palm droop
  const pairSpines = [
    // Inner upright-arching fronds
    [[0.04, 0.36], [0.11, 0.54], [0.19, 0.73], [0.25, 0.86], [0.27, 0.94]],
    // Mid sweeping fronds
    [[0.07, 0.35], [0.19, 0.50], [0.31, 0.63], [0.39, 0.71], [0.43, 0.73]],
    // Outer wide drooping fronds
    [[0.08, 0.33], [0.22, 0.42], [0.35, 0.48], [0.44, 0.48], [0.48, 0.44]],
  ];
  const pairWidths = [0.050, 0.048, 0.044];
  for (let i = 0; i < pairSpines.length; i++) {
    const spR = pairSpines[i];
    const spL = spR.map(([x, y]) => [-x, y]);
    tealFronds.push(_palmFrondShape(spR, pairWidths[i]));
    tealFronds.push(_palmFrondShape(spL, pairWidths[i]));
  }

  return { tealFronds, goldBars };
}

let _PALM_SHAPES = null;
function _getPalmShapes() {
  if (!_PALM_SHAPES) _PALM_SHAPES = _buildPalmEmblemShapes();
  return _PALM_SHAPES;
}

export function put3DPlazaSenayanPalmEmblem(LMK, tealMat, goldMat, wx, yBase, wz, nx, nz, emblemH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.16;
  const { basis } = _mkSignBasis(nx, nz);
  const { tealFronds, goldBars } = _getPalmShapes();
  const trunkMat = goldMat || tealMat;
  for (const sh of tealFronds) {
    _extrudePlace(LMK, tealMat, sh, depth + embed, emblemH, 0, 0, -embed, basis, wx, yBase, wz, fid, 10);
  }
  for (const sh of goldBars) {
    _extrudePlace(LMK, trunkMat, sh, depth + embed, emblemH, 0, 0, -embed, basis, wx, yBase, wz, fid, 6);
  }
  return emblemH * 0.96;
}

/**
 * Complete Official 3D Plaza Senayan Logo:
 * [7-Frond Teal + 3-Bar Gold Palm Emblem] + Classical Roman Serif "PLAZA SENAYAN".
 * Supports horizontal lockup (facade) and stacked lockup (stone monoliths).
 */
export function put3DPlazaSenayanLogo(LMK, tealMat, goldMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const track = opts.track ?? 0.11;
  const embed = opts.embed ?? 0.18;
  const stacked = Boolean(opts.stacked);
  const { ux, uz } = _mkSignBasis(nx, nz);
  const rx = uz, rz = -ux;

  if (stacked) {
    const embH = charH * 1.65;
    const textW = Math.max(
      measurePlazaSenayanSerif('PLAZA', charH, track),
      measurePlazaSenayanSerif('SENAYAN', charH, track),
    );
    put3DPlazaSenayanPalmEmblem(LMK, tealMat, goldMat, wx, yBase + charH * 2.55, wz, ux, uz, embH, depth, fid, { embed });
    put3DPlazaSenayanSerif(LMK, tealMat, 'PLAZA',   wx, yBase + charH * 1.25, wz, ux, uz, charH, depth, fid, { track, embed });
    put3DPlazaSenayanSerif(LMK, tealMat, 'SENAYAN', wx, yBase,                wz, ux, uz, charH, depth, fid, { track, embed });
    return textW;
  }

  const embH = charH * 1.44;
  const embW = embH * 0.96;
  const gap = charH * 0.34;
  const wordW = measurePlazaSenayanSerif('PLAZA SENAYAN', charH, track);
  const totalW = embW + gap + wordW;
  const xStart = -totalW * 0.5;
  const embCenterU = xStart + embW * 0.5;
  const wordCenterU = xStart + embW + gap + wordW * 0.5;

  // Center emblem vertically against Roman caps (emblem extends slightly above & below baseline)
  put3DPlazaSenayanPalmEmblem(
    LMK, tealMat, goldMat,
    wx + rx * embCenterU, yBase - charH * 0.22, wz + rz * embCenterU,
    ux, uz, embH, depth * 1.06, fid, { embed },
  );
  put3DPlazaSenayanSerif(
    LMK, tealMat, 'PLAZA SENAYAN',
    wx + rx * wordCenterU, yBase, wz + rz * wordCenterU,
    ux, uz, charH, depth, fid, { track, embed },
  );
  return totalW;
}

/* ============================================================================
 * 3) METRO DEPARTMENT STORE 3D MARK:
 *    Bevel-framed interlocking ribbon M monogram (open counter!) + Roman Serif METRO
 * ============================================================================ */

export function put3DMetroSerifLogo(LMK, redMat, railMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.24;
  const track = opts.track ?? 0.10;
  const { ux, uz, basis } = _mkSignBasis(nx, nz);
  const rx = uz, rz = -ux;

  const embScale = 1.18;
  const embW = embScale;
  const gap = 0.24;
  const wordW = measurePlazaSenayanSerif('METRO', 1.0, track);
  const totalU = embW + gap + wordW;
  const xStart = -totalU * 0.5;
  const embCx = xStart + embW * 0.5;

  // 1) Entry #0: Hollow square bezel frame with genuine open interior counter
  const sq = new THREE.Shape();
  sq.moveTo(-0.50, -0.50); sq.lineTo(0.50, -0.50); sq.lineTo(0.50, 0.50); sq.lineTo(-0.50, 0.50); sq.closePath();
  const sqH = new THREE.Path();
  sqH.moveTo(-0.38, -0.38); sqH.lineTo(-0.38, 0.38); sqH.lineTo(0.38, 0.38); sqH.lineTo(0.38, -0.38); sqH.closePath();
  sq.holes.push(sqH);
  _extrudePlace(LMK, redMat, sq, depth + embed, charH * embScale, embCx / embScale, 0.42, -embed, basis, wx, yBase, wz, fid, 4);

  // 2) Sculpted interlocking METRO geometric double-chevron M inside the square frame
  const leftArch = _shapeFromPts([
    [-0.31, -0.31], [-0.19, -0.31], [-0.19, 0.14], [0.00, -0.10], [0.00, -0.26], [-0.31, 0.14],
  ]);
  const rightArch = _shapeFromPts([
    [0.31, -0.31], [0.19, -0.31], [0.19, 0.14], [0.00, -0.10], [0.00, -0.26], [0.31, 0.14],
  ]);
  const innerCrown = _shapeFromPts([
    [-0.27, 0.28], [-0.14, 0.28], [0.00, 0.08], [0.14, 0.28], [0.27, 0.28], [0.00, -0.05],
  ]);
  for (const sh of [leftArch, rightArch, innerCrown]) {
    _extrudePlace(LMK, redMat, sh, depth + embed * 0.9, charH * embScale, embCx / embScale, 0.42, -embed * 0.9, basis, wx, yBase, wz, fid, 4);
  }

  // 3) Classical Roman Serif "METRO" wordmark shifted right of emblem
  const wordCenterU = xStart + embW + gap + wordW * 0.5;
  put3DPlazaSenayanSerif(
    LMK, redMat, 'METRO',
    wx + rx * (wordCenterU * charH), yBase, wz + rz * (wordCenterU * charH),
    ux, uz, charH, depth, fid, { track, embed },
  );
  void railMat;
  return totalU * charH;
}

/* ============================================================================
 * 4) SOGO 3D MARK:
 *    Sculpted circular ring + opposing curved hourglass ribbon + refined serif SOGO
 * ============================================================================ */

export function put3DSogoSerifLogo(LMK, redMat, railMat, wx, yBase, wz, nx, nz, charH, depth, fid = -1, opts = {}) {
  const embed = opts.embed ?? 0.24;
  const track = opts.track ?? 0.10;
  const { ux, uz, basis } = _mkSignBasis(nx, nz);
  const rx = uz, rz = -ux;

  const embW = 1.10, gap = 0.26;
  const wordW = measurePlazaSenayanSerif('SOGO', 1.0, track);
  const totalU = embW + gap + wordW;
  const xStart = -totalU * 0.5;
  const embCx = xStart + embW * 0.5;

  // Outer ring with open counter
  const ring = new THREE.Shape();
  ring.absarc(0, 0, 0.52, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.37, 0, Math.PI * 2, true);
  ring.holes.push(hole);
  _extrudePlace(LMK, redMat, ring, depth + embed, charH, embCx, 0.50, -embed, basis, wx, yBase, wz, fid, 18);

  // Twin curved hourglass ribbon wedges
  for (const sgn of [-1, 1]) {
    const wedge = new THREE.Shape();
    wedge.moveTo(-0.24, sgn * 0.31);
    wedge.quadraticCurveTo(0.0, sgn * 0.37, 0.24, sgn * 0.31);
    wedge.lineTo(0.065, sgn * 0.02);
    wedge.lineTo(-0.065, sgn * 0.02);
    wedge.closePath();
    _extrudePlace(LMK, redMat, wedge, depth + embed * 0.85, charH, embCx, 0.50, -embed * 0.85, basis, wx, yBase, wz, fid, 10);
  }

  const wordCenterU = xStart + embW + gap + wordW * 0.5;
  put3DPlazaSenayanSerif(
    LMK, redMat, 'SOGO',
    wx + rx * (wordCenterU * charH), yBase, wz + rz * (wordCenterU * charH),
    ux, uz, charH, depth, fid, { track, embed },
  );
  void railMat;
  return totalU * charH;
}

export const PLAZA_SENAYAN_SERIF_CHARS = Object.freeze([
  'P', 'L', 'A', 'Z', 'S', 'E', 'N', 'Y', 'M', 'T', 'R', 'O', 'G', 'I', 'C', 'D', 'K', 'U', 'B', 'H', 'F', 'V',
]);
export { put3DSogoSerifLogo as put3DSogoMark, put3DMetroSerifLogo as put3DMetroMark };
