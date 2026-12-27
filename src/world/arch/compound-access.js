import { difference } from 'polyclip-ts';

// Measured local XZ corrections on the half-metre OSM grid. Match the original
// junction location across ALL incident ways, including approaches from outside.
const corrections = [
  // Extra canonical samples: clear the full 3.5 m swept strip, not just its centre.
  [-69, -1482.5, -68.5, -1481],
  [634, -937, 633.5, -937],
  [724, -1081, 724, -1082],
  [553, -1668.5, 553, -1666.5],
  [-70, -1482, -70, -1481],
  [647, -1016, 646, -1017],
  [618, -978.5, 617, -979],
  [617, -910, 616, -910.5],
  [700.5, -1096.5, 699.5, -1097.5],
  [677.5, -1063, 676.5, -1064],
  [606.5, -960.5, 607.5, -962],
  [637, -942, 638, -943.5],
  [-76.5, -1615, -76.5, -1616],
  [-72, -1614.5, -72, -1615.5],
  [-67.5, -1615.5, -67.5, -1616.5],
  [538.5, -1662.5, 544, -1662.5],
  [574.5, -1678.5, 575.5, -1676.5],
  [470, -1499.5, 471.5, -1500],
  [-2959.5, 3910.5, -2959, 3910.5],
  [-2960.5, 3982, -2960, 3982],
  [-3091.5, 4024.5, -3092.5, 4023.5],
  [-3094, 4025.5, -3094.5, 4024.5],
  [-2296.5, 3726, -2295, 3726],
  [-2468.5, 3690.5, -2469, 3690.5],
  [-2471, 3595.5, -2471.5, 3595],
  [-2720.5, 3324, -2720.5, 3323.5],
  [-2913, 3379, -2913.5, 3378],
  [-2952, 3390, -2952.5, 3388.5],
  [-2908.5, 3377, -2909, 3376],
  [-2889.5, 3518.5, -2889.5, 3521.5],
  [-2798.5, 3520.5, -2798.5, 3523.5],
  [-2348.5, 3599, -2348.5, 3598.5],
];

// Match original segment endpoints, since the canonical atlas can split
// a way at additional junctions. Keep every original node in travel order.
const bends = new Map([
  ['w473476133', [[330.5,-1563,315,-1518.5,315,-1521.5]]],
  ['w717379801', [[-28,-1526.5,-201.5,-1513.5,-88,-1520.5,-148,-1516],
                  [-67,-1523.5,-174,-1515.5,-88,-1520.5,-148,-1516]]],
  ['w557219811', [[780,-1043.5,694,-1101,751,-1064,719,-1085.5]]],
]);

export function prepareCompoundAccess(roads, q) {
  const key = (x,z) => x*65536+z;
  const edits = new Map(corrections.map(([x,z,u,v]) => [key(x/q,z/q),[u/q,v/q]]));
  let changed=0;
  for (const r of roads) {
    if (!r.p || r.y || r.underpass || r.bridge) continue;
    const segments=bends.get(r.id);
    let next;
    for (let i=0;i<r.p.length;i+=2) {
      const x=r.p[i], z=r.p[i+1];
      const move=edits.get(key(x,z));
      const insert=segments?.find(b=>x*q===b[0] && z*q===b[1] &&
        r.p[i+2]*q===b[2] && r.p[i+3]*q===b[3]);
      if (!next && !move && !insert) continue;
      next ??= Array.from(r.p.slice(0,i));
      if (move) next.push(...move);
      else next.push(x,z);
      if (insert) for (let j=4;j<insert.length;j++) next.push(insert[j]/q);
    }
    if (next) {
      r.p=next;
      r._pts=undefined;
      changed++;
    }
  }
  return changed;
}

// w721524211 and w721524213 are covered service drives. The ABC walk
// w1487298446 passes below the C061 roof, off centre towards the west.
const passages = {
  r9627236: [[315,-1518.5,310,-1503,4.2],[359.5,-1403.5,376.5,-1389,4.2]],
  w403720943: [[-2561.5,3461,-2560,3425,2.6]],
};
function strip([x,z,X,Z,w]) {
  const l=Math.hypot(X-x,Z-z), u=(X-x)/l,v=(Z-z)/l;
  const pt=(t,s)=>[x+u*t-v*s,z+v*t+u*s];
  const k=w/2;
  return [[pt(-k,-k),pt(l+k,-k),pt(l+k,k),pt(-k,k),pt(-k,-k)]];
}
const cuts=new Map(Object.entries(passages).map(([id,paths])=>[id,paths.map(strip)]));
export function groundShells(id,rings) {
  const openings=cuts.get(id);
  if (!openings) return [rings];
  return difference(rings,...openings).map(poly=>poly.map(r=>r.slice(0,-1)));
}
