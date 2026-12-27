import { inGambirAdmin } from '../gambir-admin-scope.js';

// Ground-level entrance=main nodes that are vertices of the identified OSM way
// in the Dec 8 project extract, outside the Gambir authored-access system.
// These are door observations, not proof of sidewalk connectivity or curb cuts.
const MAIN_ENTRANCE = Object.freeze({
  w121129233: ['n4552093751',394.121,3493.829],
  w121129250: ['n12784974337',405.841,3401.422],
  w121129325: ['n4552088494',372.894,3349.773],
  w219060328: ['n11254203553',-880.581,4784.062],
  w219060330: ['n11254203539',-945.712,4685.164],
  w482135326: ['n11254203552',-912.720,4733.297],
  w1467112004: ['n13456500006',81.748,4971.827],
  w1467112007: ['n13456500027',-53.770,5077.072],
});

export function resolveMappedMainEntrance(B, rec) {
  const r=B?.r;
  const row=MAIN_ENTRANCE[r?.id];
  const ring=B?.ring;
  if (!row || !ring?.length || B.mh > .5 || r.lm || r._parcelIsBespoke || r._accessPoints?.length ||
      r.siteRole === 'held' || B.siteFrontage || B.isBespoke || rec?.isBespokeOwned || rec?.isCuratedIdentity ||
      (B.c && inGambirAdmin(...B.c))) return null;
  const [nodeId,x,z]=row;
  let best=null, dBest=.38;
  for(let edge=0;edge<ring.length;edge++){
    const a=ring[edge], b=ring[(edge+1)%ring.length], dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
    if(len<1.6)continue;
    const tx=dx/len,tz=dz/len;
    const doorU=Math.max(0,Math.min(len,(x-a[0])*tx+(z-a[1])*tz));
    const px=a[0]+tx*doorU,pz=a[1]+tz*doorU,d=Math.hypot(x-px,z-pz);
    if(d>=dBest)continue;
    dBest=d;best={nodeId,edge,doorU,door:[px,pz],nx:tz,nz:-tx};
  }
  return best;
}

// The parsed parcel frame already uses every valid compiled edge, including
// low-confidence/longest edges. Low confidence is not permission to invent
// a second entrance on a separate wall when compiling a different subsystem.
export function isUsableParcelFace(ring, rec) {
  return Array.isArray(ring) && Number.isInteger(rec?.frontEdge) && rec.frontEdge >= 0 && rec.frontEdge < ring.length;
}
