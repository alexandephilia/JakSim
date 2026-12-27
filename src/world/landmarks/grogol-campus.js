import { parkVehicle } from '../../sim/parked-cars.js';
import { pushDynamicObstacleCapsule, OBS_WALL } from '../../sim/local-crowd-nav.js';
import { civicKit } from './civic-kit.js';
import { createJakartaUrbanProps } from './jakarta-urban-props.js';
import * as GP from './grogol-campus-plan.js';
import { regionalInputs } from './regional-inputs.js';
import { runRegionalSlices } from './regional-slices.js';
import { isCleanSlateRoadside } from './street-lots.js';

const MOTO_RGB = [
  [0.485, 0.521, 0.558],
  [0.014, 0.017, 0.021],
  [0.738, 0.753, 0.761],
  [0.195, 0.014, 0.016],
];

/* A row of parked motorbikes (nose faces +f.v, wheels grounded at y = 0.20) */
export function streetKit(ctx) {
  const { frame } = ctx.LK;
  const cleanRoadside = isCleanSlateRoadside(ctx);
  return {
    moto: (x, z, a, n, y = 0.2) => {
      if (cleanRoadside && y < 1.25) return;
      const f = frame(x, z, a), ry = -a - Math.PI / 2;
      for (let i = 0; i < n; i++) {
        const [mx, mz] = f.P(i * 0.85, 0);
        parkVehicle(ctx, mx, mz, ry, y, 'moto', MOTO_RGB[(i * 3) % 4]);
      }
    },
  };
}

export function initGrogolCampus(ctx) {
  return runRegionalSlices(ctx, emitCampus(ctx));
}

function* emitCampus(ctx) {
  const { LMK, box, cyl, ext, stoneLM } = ctx;
  const { frame, offR } = ctx.LK;
  const { asph, brick, hedge, iron, pave, soil, solid, turf, white } = civicKit(ctx);
  const props = createJakartaUrbanProps(ctx), { moto } = streetKit(ctx);
  const grey = solid(0x8b8d8c, 'gcWall', 0.78), rubble = solid(0x5f5a50, 'gcRubble', 0.9), awnings = [solid(0x1f5f9e, 'gcAwnB', 0.6), solid(0xb5302b, 'gcAwnR', 0.6), solid(0xd09a2c, 'gcAwnY', 0.6)];
  const site = (m, g) => LMK.put(m, g, -1);
  const { roads, blds } = yield* regionalInputs(ctx, [GP.GROGOL], { lotTypes: null });
  const { trees, hedges, fences } = GP.planStreets(roads, blds);
  yield;

  for (const W of Object.values(GP.CAMPUS)) site(turf, ext([W], -0.15, GP.TURF_Y));
  for (const [x0, x1, z0, z1] of GP.APRONS) site(pave, box(frame((x0 + x1) / 2, (z0 + z1) / 2, 0), 0, 0, -0.15, x1 - x0, GP.APRON_Y + 0.15, z1 - z0));
  for (const l of blds) {
    const cx = l.reduce((s, p) => s + p[0], 0) / l.length, cz = l.reduce((s, p) => s + p[1], 0) / l.length;
    if (GP.inPoly(GP.CAMPUS.trisakti, cx, cz) || GP.inPoly(GP.CAMPUS.untar, cx, cz)) site(pave, ext([offR(l, 2.4)], -0.15, GP.APRON_Y));
  }
  for (let i = 1; i < GP.LANE.length; i++) { const [a, b] = [GP.LANE[i - 1], GP.LANE[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); site(asph, box(frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0])), 0, 0, -0.1, l + 1, GP.LANE_Y + 0.1 + (i % 2) * 0.004, 8.4)); }

  /* Campus wall: stone planter, grey piers, white louvred openings */
  for (const [a, b] of fences) {
    yield;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0])), n = Math.max(1, Math.round(l / 8)), s = l / n;
    pushDynamicObstacleCapsule(ctx, a[0], a[1], b[0], b[1], 0.28, -0.15, 2.8, OBS_WALL);
    site(grey, box(f, 0, 0, -0.15, l, 1.05, 0.3)); site(grey, box(f, 0, 0, 1.75, l, 0.3, 0.34));
    for (let u = -l / 2 + 0.2; u < l / 2; u += 0.45) site(white, box(f, u, 0, 0.9, 0.2, 0.85, 0.08));
    for (let i = 0; i <= n; i++) { const u = -l / 2 + i * s, w = Math.min(1.5, l / 3); site(grey, box(f, Math.max(-l / 2 + w / 2, Math.min(l / 2 - w / 2, u)), 0, -0.15, w, 2.85, 0.5)); site(stoneLM, box(f, Math.max(-l / 2 + w / 2, Math.min(l / 2 - w / 2, u)), 0, 2.7, w + 0.2, 0.14, 0.66)); }
    site(rubble, box(f, 0, -0.75, -0.15, l, 0.6, 1.1)); site(hedge, box(f, 0, -0.75, 0.45, l - 0.4, 0.4, 0.75));
  }

  /* Street planting beds and furniture */
  if (!isCleanSlateRoadside(ctx)) {
    for (const [x, z, a, i] of hedges) {
      yield;
      const f = frame(x, z, a);
      site(stoneLM, box(f, 0, 0, -0.15, 5.2, 0.5, 1.5)); site(soil, box(f, 0, 0, 0, 5, 0.38, 1.3)); site(hedge, box(f, 0, 0, 0.36, 4.7, 0.55 + (i % 3) * 0.12, 0.95));
      if (i % 2 === 0) site(hedge, box(f, (i % 5) - 2, 0, 0.8, 0.9, 0.5, 0.9));
      if (i % 7 === 3) props.putBenchAndBins(...f.P(0, 1.6), a, 0.22);
      if (i % 23 === 5) props.putStreetDrainageAndUtility(...f.P(0, 2.4), a, { withCctv: i % 2 === 0 });
    }
    for (const [x, z, a] of KIOSKS) {
      const f = frame(x, z, a), m = awnings[Math.abs(Math.round(x)) % 3];
      site(white, box(f, 0, 0, 0.1, 2.6, 0.95, 1.7)); site(m, box(f, 0, 0.86, 0.35, 2.5, 0.55, 0.06)); site(m, box(f, 0, 0.4, 2.25, 3, 0.12, 2.7)); site(white, box(f, 0, -0.78, 1.05, 2.6, 1.2, 0.12));
      for (const u of [-1.35, 1.35]) site(iron, box(f, u, 1.55, 0.1, 0.06, 2.15, 0.06));
      for (const u of [-0.8, 0.1, 0.9]) site(brick, cyl(...f.P(u, 1.9), 0.1, 0.45, 0.2, 0.2, 8));
    }
    for (const m of MOTOS) moto(...m);
  }
  (ctx.state.EXTRA_TREES ||= []).push(...trees.map(([x, z, sp, sc, mode]) => [x, z, sp, sc, 1, mode]));
}

const KIOSKS = [0, 1, 2, 3, 4, 5].map(i => [-4054 - i * 4.2, -1891.5 + i * 0.35, -0.08]);
const MOTOS = [[-4034, -1840.6, -0.08, 9], [-4064, -1837, -0.08, 8], [-4080, -1895, -0.08, 8]];
