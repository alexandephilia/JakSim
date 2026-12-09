/*
 * Club Olympus deck, Plaza Indonesia podium roof (w538319726, deck y = 27.5 m). Pure data in world metres.
 *
 * Registration: Google satellite, viewport centre (-6.19345, 106.82188) -> world (-624, 1087), 5.62 px/m,
 * horizontally checked against the podium west parapet (OSM x -712) and the Thamrin busway (x -502).
 * The imagery leans north about 0.35 m per metre of height (The Plaza helipad, 208 m, sits ~70 m north of its
 * footprint), so every deck coordinate traced at roof level is moved +9.5 m in z (27.5 m x 0.35). Check: the traced
 * south deck edge lands on the OSM south parapet after the shift.
 *
 * VERIFIED (satellite plan): lap pool with lane lines joined to a free-form lagoon; small round pool west of it;
 *   two beige hip-roof pavilions and one beige square pavilion on the north-west terrace; terracotta hip-roof
 *   pavilion with a dark flat-roof annex north-east of the lagoon plus a smaller terracotta block north of it;
 *   two terracotta gazebos in the south garden; dark winding garden path; tan paving around the pool;
 *   dense tree garden on the west, south and east edges; two N-S tennis courts on a grey apron south of
 *   the Keraton tower and one green E-W court west of them.
 * INFERRED: pavilion wall/column construction, roof pitch, pool depth, court fencing and floodlights.
 * PROPOSED: tree species mix (satellite shows canopy size and palm crowns, not species), loungers, path lights.
 * UNKNOWN: dark grid pattern on the green court surface (not modelled).
 */

export const OLY_Y = 27.5;

/* Paved deck: inside the podium ring with >= 2 m clearance to its parapet; east edge stops short of Grand Hyatt. */
export const OLY_DECK = Object.freeze([
  [-707.4, 1067.5], [-620.0, 1067.5], [-620.0, 1161.2], [-687.5, 1157.6], [-707.6, 1154.2], [-706.6, 1118.0], [-708.0, 1097.5],
]);

/* Lap section corners: A-B is the north-west short edge, A-D the straight west long edge. */
export const OLY_LAP = Object.freeze({
  A: [-687.9, 1107.5], B: [-675.2, 1098.6], C: [-666.2, 1118.9], D: [-678.8, 1127.8], lanes: 4,
});
/* Free-form lagoon traced clockwise in plan from B round to D. */
const LAGOON_TRACE = Object.freeze([
  [-675.2, 1098.6], [-668.7, 1099.9], [-665.6, 1105.8], [-661.0, 1110.2], [-653.5, 1107.5], [-647.3, 1108.8],
  [-645.5, 1114.6], [-647.8, 1120.0], [-653.5, 1122.7], [-659.8, 1126.2], [-669.6, 1128.4], [-678.8, 1127.8],
]);
export const OLY_ROUND_POOL = Object.freeze({ cx: -690.6, cz: 1131.9, r: 2.4 });
/* VERIFIED (z20 satellite step_25_shot_1): sculpted planted stone island inside the lagoon lobe, clear of all 3 lap lanes. */
export const OLY_ISLAND = Object.freeze({ cx: -661.5, cz: 1118.2, r: 2.35 });
export const OLY_COPING = 0.55;

/* kind: pavilion = clubhouse block, gazebo = open garden shelter, annex = flat-roof block. a = plan angle (rad). */
export const OLY_PAVILIONS = Object.freeze([
  { id: 'T1', cx: -695.2, cz: 1092.1, w: 11.6, d: 11.0, a: -0.31, roof: 'beige', kind: 'pavilion', eave: 1.2 },
  { id: 'T2', cx: -680.4, cz: 1089.1, w: 11.8, d: 11.2, a: -0.40, roof: 'beige', kind: 'pavilion', eave: 1.2 },
  { id: 'T3', cx: -673.6, cz: 1074.1, w: 8.6, d: 8.0, a: -0.10, roof: 'beige', kind: 'pavilion', eave: 1.0 },
  { id: 'C1', cx: -632.2, cz: 1088.9, w: 13.6, d: 12.6, a: -0.35, roof: 'terracotta', kind: 'pavilion', eave: 1.3 },
  { id: 'C1a', cx: -642.4, cz: 1096.7, w: 7.6, d: 7.4, a: -0.35, roof: 'flat', kind: 'annex', eave: 0.4 },
  { id: 'C2', cx: -636.0, cz: 1078.3, w: 12.6, d: 6.2, a: -0.35, roof: 'terracotta', kind: 'pavilion', eave: 1.0 },
  { id: 'G1', cx: -687.4, cz: 1139.5, w: 5.0, d: 5.0, a: 0.45, roof: 'terracotta', kind: 'gazebo', eave: 0.9 },
  { id: 'G2', cx: -659.8, cz: 1140.9, w: 5.0, d: 5.4, a: 0.30, roof: 'terracotta', kind: 'gazebo', eave: 0.9 },
]);

/* buildFencedTennisCourt frames: the court's long axis is the frame's v axis. */
export const OLY_COURTS = Object.freeze([
  { id: 'N1', cx: -641.4, cz: 1056.1, a: 0, apronW: 13.4, apronL: 30.6, surface: 'blue' },
  { id: 'N2', cx: -627.6, cz: 1056.1, a: 0, apronW: 13.4, apronL: 30.6, surface: 'blue' },
  { id: 'W1', cx: -668.8, cz: 1050.1, a: -Math.PI / 2, apronW: 19.2, apronL: 34.6, surface: 'green' },
]);

/* Planting beds (raised 0.3 m behind a stone edge). */
export const OLY_BEDS = Object.freeze([
  { id: 'west', ring: [[-706.6, 1101.5], [-700.2, 1101.5], [-699.0, 1113.5], [-697.6, 1123.5], [-699.4, 1130.5], [-706.8, 1130.5]] },
  { id: 'south', ring: [
    [-706.0, 1136.7], [-697.8, 1136.5], [-694.6, 1140.5], [-683.0, 1139.1], [-676.0, 1132.9], [-664.0, 1131.5],
    [-652.0, 1127.7], [-644.0, 1123.5], [-637.0, 1116.1], [-629.0, 1109.7], [-621.2, 1108.9], [-621.2, 1159.9],
    [-687.5, 1156.4], [-706.2, 1153.2],
  ] },
  { id: 'east', ring: [[-640.0, 1105.1], [-632.0, 1101.9], [-621.2, 1099.9], [-621.2, 1106.1], [-630.0, 1106.9], [-638.4, 1110.1]] },
]);

/* Dark granite garden path, traced from the satellite, 1.8 m wide. */
export const OLY_PATH = Object.freeze({
  width: 1.8,
  pts: [[-704.0, 1126.5], [-700.0, 1134.1], [-692.0, 1144.1], [-680.0, 1151.1], [-666.0, 1154.5],
    [-652.0, 1151.3], [-644.6, 1142.5], [-640.0, 1133.5]],
});

/* Lounger pairs on the pool deck, facing the water (+v of each frame points at the pool).
   VERIFIED (z20 satellite step_25_shot_1): perimeter clusters of sun loungers and cream parasols ringing north, west, and south-west pool decks. */
export const OLY_LOUNGERS = Object.freeze([
  { cx: -657.4, cz: 1103.9, a: 0 },
  { cx: -651.6, cz: 1103.5, a: 0 },
  { cx: -669.6, cz: 1094.7, a: -0.12 },
  { cx: -663.2, cz: 1101.8, a: -0.15 },
  { cx: -687.8, cz: 1121.0, a: -1.15 },
  { cx: -692.2, cz: 1114.2, a: -1.15 },
  { cx: -693.6, cz: 1124.2, a: -1.25 },
  { cx: -683.8, cz: 1131.6, a: -2.20 },
  { cx: -666.0, cz: 1091.2, a: -0.25 },
  { cx: -656.8, cz: 1096.2, a: -0.10 },
]);

/* ---------------- geometry helpers (pure) ---------------- */

export const rot = (a) => [Math.cos(a), Math.sin(a)];
export function obb(cx, cz, a, hu, hv) {
  const [c, s] = rot(a);
  return { cx, cz, u: [c, s], v: [-s, c], hu, hv };
}
export function obbCorners(o) {
  const out = [];
  for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    out.push([o.cx + o.u[0] * su * o.hu + o.v[0] * sv * o.hv, o.cz + o.u[1] * su * o.hu + o.v[1] * sv * o.hv]);
  }
  return out;
}
/* Footprint of a pavilion: plinth (ground contact) or roof (eave reach). */
export function pavilionBox(p, part = 'plinth') {
  const pad = part === 'roof' ? p.eave : 0.55;
  return obb(p.cx, p.cz, p.a, p.w / 2 + pad, p.d / 2 + pad);
}
export function courtBox(c) { return obb(c.cx, c.cz, c.a, c.apronW / 2, c.apronL / 2); }
/* Lounger pair + parasol envelope; frame v points toward the pool, backrests sit at -v. */
export function loungerBox(l) {
  const o = obb(l.cx, l.cz, l.a, 1.8, 1.75);
  const [c, s] = rot(l.a);
  o.cx += -s * -0.65; o.cz += c * -0.65;
  return o;
}

export function inPoly(x, z, ring) {
  let ins = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
export function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L2));
  return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
}
export function distToRing(x, z, ring) {
  let d = Infinity;
  for (let i = 0; i < ring.length; i++) d = Math.min(d, segDist(x, z, ring[i], ring[(i + 1) % ring.length]));
  return d;
}
export function distToPolyline(x, z, pts) {
  let d = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) d = Math.min(d, segDist(x, z, pts[i], pts[i + 1]));
  return d;
}
/* Signed distance to an OBB: negative inside. */
export function obbDist(x, z, o) {
  const dx = x - o.cx, dz = z - o.cz;
  const lu = Math.abs(dx * o.u[0] + dz * o.u[1]) - o.hu, lv = Math.abs(dx * o.v[0] + dz * o.v[1]) - o.hv;
  const ou = Math.max(lu, 0), ov = Math.max(lv, 0);
  return Math.hypot(ou, ov) + Math.min(Math.max(lu, lv), 0);
}
export function obbOverlap(a, b) {
  for (const ax of [a.u, a.v, b.u, b.v]) {
    const proj = (o) => Math.abs(o.u[0] * ax[0] + o.u[1] * ax[1]) * o.hu + Math.abs(o.v[0] * ax[0] + o.v[1] * ax[1]) * o.hv;
    const d = Math.abs((b.cx - a.cx) * ax[0] + (b.cz - a.cz) * ax[1]);
    if (d > proj(a) + proj(b)) return false;
  }
  return true;
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
}

/* Pool outline: straight A-B and D-A lap edges, Catmull-Rom through the lagoon trace from B to D. */
export function poolRing(seg = 5) {
  const { A, D } = OLY_LAP;
  const tr = LAGOON_TRACE;
  const out = [A];
  for (let i = 0; i + 1 < tr.length; i++) {
    const p0 = i === 0 ? A : tr[i - 1], p3 = i + 2 < tr.length ? tr[i + 2] : A;
    for (let k = 0; k < seg; k++) out.push(catmull(p0, tr[i], tr[i + 1], p3, k / seg));
  }
  out.push(D);
  return out.map(([x, z]) => [+x.toFixed(3), +z.toFixed(3)]);
}
export function roundPoolRing(r = OLY_ROUND_POOL.r, n = 20) {
  const { cx, cz } = OLY_ROUND_POOL;
  return Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * r, cz + Math.sin((i / n) * Math.PI * 2) * r]);
}

/* Lane lines on the lap basin floor, parallel to A-D. */
export function laneLines() {
  const { A, B, D, lanes } = OLY_LAP;
  const L = [D[0] - A[0], D[1] - A[1]], len = Math.hypot(...L), l = [L[0] / len, L[1] / len];
  const out = [];
  for (let k = 1; k < lanes; k++) {
    const f = k / lanes, s = [A[0] + (B[0] - A[0]) * f + l[0] * 1.6, A[1] + (B[1] - A[1]) * f + l[1] * 1.6];
    out.push({ a: s, b: [s[0] + l[0] * (len - 3.2), s[1] + l[1] * (len - 3.2)] });
  }
  return out;
}

/* ---------------- planting (deterministic) ---------------- */

const CR = [5.0, 7.0, 1.6, 3.0, 3.5, 3.8, 8.0, 4.5, 4.5, 1.8, 10.5, 4.2, 3.4, 3.8, 6.4, 2.3];
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };

/* Per-bed species palette (SPEC index): west = shade trees + bamboo screen, south = mixed garden, east = shade. */
const PALETTE = {
  west: [0, 12, 8, 3, 5, 12],
  south: [0, 3, 5, 8, 4, 11, 3, 13, 9, 15],
  east: [8, 3, 0, 15],
};

export function crownOf(sp, sc) { return CR[sp] * sc; }

function treeClear(x, z, r) {
  if (distToRing(x, z, poolRing()) < r + OLY_COPING + 0.4 || inPoly(x, z, poolRing())) return false;
  const rp = OLY_ROUND_POOL;
  if (Math.hypot(x - rp.cx, z - rp.cz) < rp.r + OLY_COPING + r * 0.7) return false;
  for (const p of OLY_PAVILIONS) if (obbDist(x, z, pavilionBox(p, 'roof')) < r * 0.75 + 0.3) return false;
  for (const c of OLY_COURTS) if (obbDist(x, z, courtBox(c)) < r * 0.8) return false;
  if (distToPolyline(x, z, OLY_PATH.pts) < OLY_PATH.width / 2 + 0.9) return false;
  return true;
}

export function bedTrees() {
  const out = [];
  for (const bed of OLY_BEDS) {
    const pal = PALETTE[bed.id];
    const xs = bed.ring.map((p) => p[0]), zs = bed.ring.map((p) => p[1]);
    const step = 3.4;
    for (let z = Math.min(...zs) + 1.4; z < Math.max(...zs); z += step) {
      for (let x = Math.min(...xs) + 1.4; x < Math.max(...xs); x += step) {
        const h = hash(x, z);
        const jx = x + (h - 0.5) * 1.6, jz = z + (hash(z, x) - 0.5) * 1.6;
        if (!inPoly(jx, jz, bed.ring) || distToRing(jx, jz, bed.ring) < 1.0) continue;
        if (h < 0.34) continue;
        const sp = pal[Math.floor(hash(jx * 1.3, jz * 0.7) * pal.length)];
        const sc = 0.58 + hash(jz, jx * 2.1) * 0.22;
        const r = crownOf(sp, sc);
        if (!treeClear(jx, jz, r)) continue;
        if (out.some((t) => Math.hypot(t.x - jx, t.z - jz) < (t.r + r) * 0.62)) continue;
        out.push({ x: +jx.toFixed(2), z: +jz.toFixed(2), sp, sc: +sc.toFixed(3), r, bed: bed.id });
      }
    }
  }
  return out;
}

/* Tree pits in the paving (palms and frangipani-like ornamentals where the satellite shows single crowns). */
export const OLY_PITS = Object.freeze([
  { x: -664.4, z: 1083.7, sp: 3, sc: 0.70 }, { x: -659.6, z: 1087.5, sp: 3, sc: 0.66 },
  { x: -650.6, z: 1090.3, sp: 15, sc: 0.80 }, { x: -646.4, z: 1105.1, sp: 3, sc: 0.72 },
  { x: -692.4, z: 1104.3, sp: 3, sc: 0.68 }, { x: -687.0, z: 1081.5, sp: 4, sc: 0.62 },
  { x: -657.0, z: 1077.5, sp: 13, sc: 0.62 }, { x: -704.0, z: 1081.5, sp: 3, sc: 0.70 },
]);

/* Low path lights, alternating sides every ~6.5 m. */
export function pathLights() {
  const pts = OLY_PATH.pts, out = [];
  let acc = 0, side = 1;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    const tx = (bx - ax) / L, tz = (bz - az) / L;
    for (let s = 6.5 - acc; s < L; s += 6.5) {
      const off = side * (OLY_PATH.width / 2 + 0.35);
      out.push([ax + tx * s - tz * off, az + tz * s + tx * off]);
      side = -side;
    }
    acc = (acc + L) % 6.5;
  }
  return out;
}
