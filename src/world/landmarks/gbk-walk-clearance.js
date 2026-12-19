import { createRoadCorridorIndex } from '../road-corridor-intel.js';

const WALK = /^(pedestrian|footway|cycleway|path|steps)$/;
const OPTIONS = Object.freeze({ driveOnly: false, maxDist: 4 });
const bounds = [-3320, -1950, 3170, 4650];

// A fence and a walk on different levels do not conflict. At grade, query the
// actual walk width, including its end caps, not just the nearest motor lane.
export function createGbkWalkClearance(roads, pts2, roadIntel) {
  const local = [], ids = new Set();
  for (const r of roads || []) {
    if (!r?.p || !WALK.test(r.c) || r.underpass || r.bk === 'jpo' || r.bk === 'fly' ||
        r.bk === 'underpass' || Math.abs(r.y || 0) > 0.6) continue;
    const pts = pts2(r.p);
    if (!pts.some((b,i) => {
      if (!i) return false;
      const a = pts[i-1];
      return Math.min(a[0],b[0]) < bounds[1] && Math.max(a[0],b[0]) > bounds[0] &&
        Math.min(a[1],b[1]) < bounds[3] && Math.max(a[1],b[1]) > bounds[2];
    })) continue;
    ids.add(r.id);
    if (!roadIntel?.isOnGroundCarriageway) local.push({...r, pts});
  }
  const index = roadIntel?.isOnGroundCarriageway ? roadIntel : createRoadCorridorIndex(local);
  const opts = { ...OPTIONS, includeIds: ids };
  return (x,z,radius=0) => x > bounds[0] && x < bounds[1] && z > bounds[2] && z < bounds[3] &&
    index.isOnGroundCarriageway(x,z,radius,opts);
}
