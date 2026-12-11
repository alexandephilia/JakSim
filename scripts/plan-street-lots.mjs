/* Picks real OSM buildings that become free-standing shops and eateries, and writes src/data/street-lots.js.
   Named buildings keep their own brand (verified). The rest are unnamed roadside buildings (inferred brand). */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'public/data', f))));
const REC = load('jakpus.json.gz'), OV = load('overture-gapfill.json.gz').buildings;
const { PLACE_PINS } = await import('../src/data/place-pins.js');
const ENR = load('overture-enrichment.json.gz').byId || {};
/* A footprint that Google or Overture already names (Yoshinoya, Elba Electronics...) is a real business, never a lot for an invented brand. */
const placeName = id => (PLACE_PINS[id] && PLACE_PINS[id][0]) || (ENR[id] && (ENR[id].n || ENR[id].br)) || '';
const pts = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] / 2, a[i + 1] / 2]); return o; };
const inPoly = (W, x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) { const [xi, zi] = W[i], [xj, zj] = W[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const area = W => Math.abs(W.reduce((s, p, i) => { const q = W[(i + 1) % W.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const hash = id => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 100003) / 100003; };

/* Ids already built by hand anywhere in the source */
const curated = new Set();
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.js') && e.name !== 'street-lots.js') for (const m of fs.readFileSync(p, 'utf8').matchAll(/['"]((?:w|r|ov_)[0-9a-f]{5,})['"]/g)) curated.add(m[1]); } })(path.join(ROOT, 'src'));

/* Districts whose ground is dressed by hand */
const DRESSED = [[-1100, 560, -1985, 620], [-4330, -3190, -1978, -1545], [-4330, -3440, -1060, -100], [-2560, -1540, 4380, 5200], [-3650, -2450, 2200, 5300], [-700, 300, 620, 2700]];
const CELL = 40, blds = REC.filter(r => r.k === 'b').map(r => ({ id: r.id, n: r.n, pn: placeName(r.id), t: r.t, h: r.h, W: pts(r.r[0]) }));
const all = blds.concat(OV.map(o => ({ id: o.id, W: pts(o.r[0]) })));
const put = (g, x0, x1, z0, z1, v) => { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = i + ',' + j; (g.get(k) || g.set(k, []).get(k)).push(v); } };
const at = (g, x, z) => g.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || [];
const BG = new Map(), RG = new Map();
for (const b of all) { const X = b.W.map(p => p[0]), Z = b.W.map(p => p[1]); put(BG, Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z), b); }
for (const r of REC.filter(r => r.k === 'r' && !r.y && !/footway|steps|path|pedestrian|cycleway|busway|motorway|construction/.test(r.c || ''))) {
  const P = pts(Array.isArray(r.p[0]) ? r.p[0] : r.p);
  for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]]; put(RG, Math.min(a[0], b[0]) - 34, Math.max(a[0], b[0]) + 34, Math.min(a[1], b[1]) - 34, Math.max(a[1], b[1]) + 34, { a, b, w: (r.w || 4) / 2, c: r.c }); }
}
const UP = new Map();
for (const r of REC.filter(r => r.k === 'r' && r.y && r.c !== 'footway')) { const P = pts(Array.isArray(r.p[0]) ? r.p[0] : r.p); for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]]; put(UP, Math.min(a[0], b[0]) - 24, Math.max(a[0], b[0]) + 24, Math.min(a[1], b[1]) - 24, Math.max(a[1], b[1]) + 24, { a, b, w: (r.w || 4) / 2 }); } }
const underDeck = (x, z) => at(UP, x, z).some(s => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - s.a[0] - t * dx, z - s.a[1] - t * dz) - s.w < 22; });
const road = (x, z) => { let d = 99, c = ''; for (const s of at(RG, x, z)) { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (dx * dx + dz * dz || 1))), q = Math.hypot(x - s.a[0] - t * dx, z - s.a[1] - t * dz) - s.w; if (q < d) { d = q; c = s.c; } } return { d, c }; };
const hit = (x, z, self) => at(BG, x, z).some(b => b.id !== self && inPoly(b.W, x, z));

function obb(W) {
  let best = null;
  for (let i = 0; i < W.length; i++) {
    const p = W[i], q = W[(i + 1) % W.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 2) continue;
    const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], v = [-u[1], u[0]], A = W.map(r => r[0] * u[0] + r[1] * u[1]), B = W.map(r => r[0] * v[0] + r[1] * v[1]);
    const a0 = Math.min(...A), a1 = Math.max(...A), b0 = Math.min(...B), b1 = Math.max(...B), s = (a1 - a0) * (b1 - b0);
    if (!best || s < best.s) best = { s, u, v, L: a1 - a0, D: b1 - b0, c: [u[0] * (a0 + a1) / 2 + v[0] * (b0 + b1) / 2, u[1] * (a0 + a1) / 2 + v[1] * (b0 + b1) / 2] };
  }
  return best;
}

/* Street side of a building: nearest road, nothing standing between */
function front(b, minW) {
  const o = obb(b.W); if (!o) return null;
  let best = null;
  for (const [n, w, d] of [[o.u, o.D, o.L], [[-o.u[0], -o.u[1]], o.D, o.L], [o.v, o.L, o.D], [[-o.v[0], -o.v[1]], o.L, o.D]]) {
    if (w < minW) continue;
    const t = [-n[1], n[0]], mx = o.c[0] + n[0] * d / 2, mz = o.c[1] + n[1] * d / 2, r = road(mx, mz), r2 = road(mx + n[0] * 1.5, mz + n[1] * 1.5);
    if (r.d < 1 || r.d > 11 || r2.d > r.d - 1) continue;
    let clear = true;
    for (let e = 0.6; e < r.d && clear; e += 1.2) for (const k of [-0.5, -0.25, 0, 0.25, 0.5]) if (hit(mx + n[0] * e + t[0] * w * k, mz + n[1] * e + t[1] * w * k, b.id)) clear = false;
    if (clear && (!best || r.d < best.gap)) best = { n, w, d, gap: r.d, c: r.c, x: o.c[0], z: o.c[1], fill: area(b.W) / o.s };
  }
  return best;
}

const NAMED = [[/alfamart/i, 'mini', 'alfamart'], [/alfamidi/i, 'mini', 'alfamidi'], [/indomaret/i, 'mini', 'indomaret'], [/kopi kenangan/i, 'cafe', 'kopi-kenangan'], [/^(?!.*\b(sate|soto|rujak|ketupat|katupek)\b).*padang/i, 'padang', ''], [/warteg/i, 'warteg', '']];
const lots = [], R = v => +v.toFixed(2);
const add = (b, f, kind, brand, real) => lots.push({ id: b.id, kind, brand, n: real ? (b.n || b.pn) : '', x: R(f.x), z: R(f.z), nx: +f.n[0].toFixed(4), nz: +f.n[1].toFixed(4), w: R(f.w), d: R(f.d), gap: R(f.gap), c: f.c, real });
for (const b of blds) {
  const m = NAMED.find(([re]) => re.test(b.n || b.pn || '')); if (!m || curated.has(b.id) || b.h > 9) continue;
  const f = front(b, 4); if (f && f.w < 40 && f.d < 40) add(b, f, m[1], m[2], true);
}
const far = (x, z, d, test) => !lots.some(l => test(l) && Math.hypot(l.x - x, l.z - z) < d);
const MAIN = [['mini', 'indomaret'], ['mini', 'alfamart'], ['cafe', 'kopi-kenangan'], ['cafe', 'janji-jiwa'], ['padang', ''], ['cafe', 'tomoro'], ['mini', 'alfamidi'], ['cafe', 'fore'], ['cafe', 'indie'], ['warteg', '']];
const SIDE = [['mini', 'alfamart'], ['cafe', 'kopi-kenangan'], ['warteg', ''], ['mini', 'indomaret'], ['cafe', 'fore'], ['padang', ''], ['cafe', 'janji-jiwa'], ['cafe', 'indie'], ['cafe', 'tomoro']];
const pool = blds.filter(b => !b.n && !b.pn && (!b.t || /commercial|retail|restaurant|cafe|convenience/.test(b.t)) && b.h <= 12 && !curated.has(b.id)).map(b => ({ b, A: area(b.W), k: hash(b.id) })).filter(q => q.A > 150 && q.A < 820).sort((p, q) => p.k - q.k);
for (const pass of [true, false]) for (const { b } of pool) {
  if (lots.length >= 190) break;
  const f = front(b, 10.5); if (!f || f.fill < 0.84 || f.w > 36 || f.d < 12.5 || f.d > 38 || underDeck(f.x + f.n[0] * f.d / 2, f.z + f.n[1] * f.d / 2)) continue;
  if (DRESSED.some(r => f.x > r[0] && f.x < r[1] && f.z > r[2] && f.z < r[3])) continue;
  const main = /primary|secondary|tertiary|trunk/.test(f.c), side = /residential|unclassified|living/.test(f.c);
  if (!(pass ? main : side) || !far(f.x, f.z, main ? 70 : 150, () => true)) continue;
  const list = main ? MAIN : SIDE, start = Math.floor(hash(b.id + 'b') * list.length);
  for (let i = 0; i < list.length; i++) { const [kind, brand] = list[(start + i) % list.length]; if (kind === 'warteg' && f.w * f.d > 320) continue; if (far(f.x, f.z, 420, l => l.kind === kind && l.brand === brand)) { add(b, f, kind, brand, false); break; } }
}
lots.sort((a, b) => a.id < b.id ? -1 : 1);
fs.writeFileSync(path.join(ROOT, 'src/data/street-lots.js'), `/* Generated by scripts/plan-street-lots.mjs. real: brand named in OSM; otherwise the brand is inferred. */\nexport const STREET_LOTS = [\n${lots.map(l => '  ' + JSON.stringify(l)).join(',\n')},\n];\n`);
const count = {}; for (const l of lots) count[l.kind + ' ' + l.brand + (l.real ? ' real' : '')] = (count[l.kind + ' ' + l.brand + (l.real ? ' real' : '')] || 0) + 1;
console.log(lots.length, count);
