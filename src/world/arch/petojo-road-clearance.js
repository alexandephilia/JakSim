// These three west-side rings overlap the mapped four-metre Melintang
// carriageway in both compact extracts. Allow the existing vertex solver
// to retreat only the intruding corners. 0.50 m covers the capped 0.28 m
// eave plus a narrow drip edge; this is not a second public sidewalk.
const WEST_LOTS = new Set(['w501910595', 'w501910597', 'w501928740']);

export function petojoRoadTrimTarget(buildingId, hit) {
  if (!hit || hit.hw !== 2 || !(hit.edgeClearance < 0) || !WEST_LOTS.has(buildingId)) return null;
  if (hit.roadId === 'w749501463' ||
      (hit.roadId === 'w1371209380' && buildingId === 'w501910597')) return 0.50;
  return null;
}

/** The final compiler polygon wins. Only measured Petojo curb corners have an explicit runtime exception. */
export function resolveAtlasGroundRings(record, rings, roads) {
  if (!WEST_LOTS.has(record.id) || !roads || record.siteClip || record.hp || record.lm || (record.mh || 0) !== 0 || (record.h || 6) > 14 || rings.length !== 1 || rings[0].length !== 4) return rings;
  let moved = 0;
  const source = rings[0];
  const adjusted = source.map(p => {
    const hit = roads.queryGroundRoad(p[0], p[1], {driveOnly:true, excludeService:true, maxDist:4});
    const retreat = petojoRoadTrimTarget(record.id, hit);
    if (retreat == null || !(hit.nx < 0)) return p;
    moved++;
    return [hit.projX + (hit.hw + retreat) * hit.nx, hit.projZ + (hit.hw + retreat) * hit.nz];
  });
  if (moved !== 2) return rings;
  const twiceArea = ring => ring.reduce((a,p,i) => { const n=ring[(i+1)%ring.length]; return a+p[0]*n[1]-p[1]*n[0]; }, 0);
  const original=twiceArea(source), next=twiceArea(adjusted);
  if (!(next >= Math.max(28,original*.55) && next<original)) return rings;
  for (let i=0; i<4; i++) {
    const a=adjusted[i], b=adjusted[(i+1)%4], c=adjusted[(i+2)%4];
    if (!((b[0]-a[0])*(c[1]-b[1]) > (b[1]-a[1])*(c[0]-b[0]))) return rings;
  }
  return [adjusted];
}
