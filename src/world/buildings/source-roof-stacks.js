import { hostHeight, idSeed } from './host-frame.js';

// OSM w1193274355 v3 (2026-05-01) is building=roof, layer=2.
// Lower sources w1193274348 and w1193274349 share mapped nodes with it.
// The derived compact snapshots omitted layer; the plan overlap is not deletion evidence.
const ROOF = 'w1193274355';
const HOSTS = Object.freeze(['w1193274348', 'w1193274349']);

function sharesVertices(a, b) {
  if (a?.length < 6 || b?.length < 6 || !a || !b) return false;
  const points = new Set();
  for (let i = 0; i < a.length; i += 2) points.add(a[i] + ',' + a[i+1]);
  const shared = new Set();
  for (let i = 0; i < b.length; i += 2) {
    const key = b[i] + ',' + b[i+1];
    if (points.has(key)) shared.add(key);
  }
  return shared.size >= 3;
}

export function resolveSourceRoofStack(buildings) {
  let roof, a, b;
  for (const r of buildings) {
    if (r.id === ROOF) roof = r;
    else if (r.id === HOSTS[0]) a = r;
    else if (r.id === HOSTS[1]) b = r;
    if (roof && a && b) break;
  }
  if (!roof || roof.t !== 'roof' || roof.siteRole || roof.lm || roof._skipOverlap ||
      (roof.layer != null && Number(roof.layer) !== 2)) return null;
  for (const r of [a,b]) {
    if (!r || (r.t && r.t !== 'yes') || r.rf === 2 || r.dome || r.lm || r._skipOverlap ||
        (r.siteRole && r.siteRole !== 'ancillary') || r.mh > 0 ||
        !Number.isFinite(r.h) || r.h < 2 || !sharesVertices(roof.r?.[0], r.r?.[0])) return null;
  }
  return { roof, lower: [a,b], ids: new Set(HOSTS) };
}

export function seatSourceRoofStack({roof, lower}) {
  // Layer orders the volumes but is not a metric height. Use the present
  // inferred supports as the reference, not 'layer * floorHeight'.
  const seat = Math.max(...lower.map(r => hostHeight(r.h, idSeed(r.id)))) + .04;
  const validMeasuredRoof = roof.mh >= seat && roof.h > roof.mh;
  for (const r of lower) {
    r._underSourceRoof = true;
    r.rf = 0;
  }
  if (validMeasuredRoof) { roof.rf = 2; return; }
  Object.assign(roof, { rf: 2, mh: seat, h: seat + .4, hs: 2,
    heightSource: 'estimated_seat_from_osm_layer_2' });
}
