// Build-time RDTR match from true ground-plan footprint coverage, not a guessed door or occupancy.
// The only quick yes/no is when no zoning boundary can cross the footprint bounding box.
import { intersection, union, xor } from 'polyclip-ts';
import { rdtrCodeIndex } from '../../src/world/buildings/rdtr-zoning.js';

const CELL = 64;
const EPS = 1e-6;
const FID_MARGIN = 0.10;
const cellKey = (x, z) => `${x},${z}`;

function bbox(rings) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const ring of rings) for (const [x,z] of ring) {
    x0 = Math.min(x0,x); z0 = Math.min(z0,z);
    x1 = Math.max(x1,x); z1 = Math.max(z1,z);
  }
  return [x0,z0,x1,z1];
}
const meets = (a,b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
function inRings(x, z, rings) {
  let inside = false;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi,zi] = ring[i], [xj,zj] = ring[j];
    if (((zi > z) !== (zj > z)) && x < (xj-xi)*(z-zi)/(zj-zi)+xi) inside = !inside;
  }
  return inside;
}
function ringArea(ring) {
  const o = ring[0];
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    a += (ring[j][0]-o[0])*(ring[i][1]-o[1]) - (ring[i][0]-o[0])*(ring[j][1]-o[1]);
  }
  return Math.abs(a)/2;
}
const area = multi => multi.reduce((a, p) => a + ringArea(p[0]) - p.slice(1).reduce((s,r) => s+ringArea(r),0),0);
// Even-odd normalization preserves courtyards and handles multiple disjoint shells in one source row.
function shape(rings) {
  if (!rings.length) return [];
  return rings.length === 1 ? [rings] : xor(...rings.map(ring => [ring]));
}
function localShape(p, bounds) {
  if (p.edges.length <= 100) return p.shape ||= shape(p.rings);
  // Portioned caching for multi-kilometre corridors (e.g. 5,500-point PJ
  // multipart row). Clip once per containing cell, not once per building.
  const x = Math.floor(bounds[0]/CELL), z = Math.floor(bounds[1]/CELL);
  if (bounds[2] > (x+1)*CELL || bounds[3] > (z+1)*CELL)
    return shape(p.parts.filter(part => meets(part.bounds,bounds)).map(part=>part.ring));
  const k = cellKey(x,z);
  p.local ||= new Map();
  if (!p.local.has(k)) {
    const box = [x*CELL,z*CELL,(x+1)*CELL,(z+1)*CELL];
    const [x0,z0,x1,z1] = box;
    const outlines = shape(p.parts.filter(part => meets(part.bounds,box)).map(part=>part.ring));
    p.local.set(k,outlines.length ? intersection(outlines,[[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]]) : []);
  }
  return p.local.get(k);
}

export function createRdtrFootprintIndex(features, [lon0,lat0,kx,kz]) {
  const cells = new Map();
  const stats = { contained:0, footprint:0, uncovered:0, ambiguous:0, geometryError:0, clipped:0 };
  for (const f of features) {
    const code = rdtrCodeIndex(f.z);
    if (!code) continue; // A new source code isn't a known class.
    const rings = f.r.filter(ring => ring.length >= 3).map(ring => ring.map(([lon,lat]) => [(lon-lon0)*kx,(lat0-lat)*kz]));
    if (!rings.length) continue;
    const bounds = bbox(rings); // All rings, including independent outer components.
    const edges = rings.flatMap(ring => ring.map((p,i) => bbox([[p,ring[(i+1)%ring.length]]])));
    const parts = rings.map(ring => ({ring,bounds:bbox([ring])}));
    const zone = { id:f.id, code, kb:f.kb, kdb:f.kdb, rings, bounds, edges, parts, shape:null, local:null };
    for (let x=Math.floor(bounds[0]/CELL); x<=Math.floor(bounds[2]/CELL); x++) {
      for (let z=Math.floor(bounds[1]/CELL); z<=Math.floor(bounds[3]/CELL); z++) {
        const k = cellKey(x,z);
        if (!cells.has(k)) cells.set(k,[]);
        cells.get(k).push(zone);
      }
    }
  }
  function lookup(rings) {
    if (!rings.length || rings[0].length < 3) { stats.uncovered++; return [null,0]; }
    const bounds = bbox(rings);
    const candidates = new Set();
    for (let x=Math.floor(bounds[0]/CELL); x<=Math.floor(bounds[2]/CELL); x++) {
      for (let z=Math.floor(bounds[1]/CELL); z<=Math.floor(bounds[3]/CELL); z++) {
        for (const p of cells.get(cellKey(x,z)) || []) if (meets(p.bounds,bounds)) candidates.add(p);
      }
    }
    const byCode = new Map();
    let fshape, farea;
    try {
      // Building input is OSM polygon geometry: first ring outer, later rings actual holes.
      // Do not XOR malformed outside holes into additional building area.
      fshape = [rings];
      farea = area(fshape);
      if (!(farea > EPS)) { stats.uncovered++; return [null,0]; }
      for (const p of candidates) {
        const wholly = !p.edges.some(edge => meets(edge,bounds));
        let clip = null, coverage = 0;
        if (wholly) {
          if (!inRings(...rings[0][0],p.rings)) continue;
          coverage = farea;
        } else {
          stats.clipped++;
          const outline = localShape(p,bounds);
          if (!outline.length) continue;
          clip = intersection(fshape,outline);
          coverage = area(clip);
          if (!(coverage > EPS)) continue; // Shared vertices/walls are not area.
        }
        let g = byCode.get(p.code);
        if (!g) {
          g = { fits:false, portions:[], pieces:[] };
          byCode.set(p.code,g);
        }
        g.fits ||= wholly;
        if (clip) g.pieces.push(clip);
        g.portions.push({p,coverage});
      }
      const ranked = [...byCode.values()].map(g => ({
        ...g, total: Math.min(farea,g.fits ? farea : g.pieces.length > 1 ? area(union(...g.pieces)) : area(g.pieces[0]))
      })).sort((a,b) => b.total-a.total);
      const best = ranked[0];
      if (!best) { stats.uncovered++; return [null,0]; }
      // No tiny overlaps; do not break ties by feature order or assign labels from a neighboring zone.
      // PJ is handled like any other code, not replaced by a non-road sliver.
      if (best.total <= farea*0.5 + EPS || ranked[1] && best.total - ranked[1].total < farea*FID_MARGIN) {
        stats.ambiguous++; return [null,0];
      }
      const {portions} = best;
      portions.sort((a,b) => b.coverage-a.coverage || a.p.id-b.p.id);
      const chosen = portions[0].p;
      // A code can be established collectively, but conflicting numeric parameters are not a verified parcel limit.
      const certain = key => Number.isFinite(chosen[key]) && portions.every(o => o.p[key] === chosen[key]) ? chosen[key] : null;
      const contained = best.fits && ranked.length === 1;
      stats[contained ? 'contained' : 'footprint']++;
      return [{id:chosen.id,code:chosen.code,kb:certain('kb'),kdb:certain('kdb')},3];
    } catch (error) {
      // Invalid local geometry only: leave the planned class unknown, never invent a replacement type or footprint.
      if (!/sweep|ring|segment|polygon/i.test(String(error?.message))) throw error;
      stats.geometryError++; return [null,0];
    }
  }
  return {lookup,stats};
}
