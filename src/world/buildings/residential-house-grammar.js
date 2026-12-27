// The existing house is the owner of the envelope. This kit replaces its entrance assembly:
// no new footprint, fence line, entry, room, roof tag or occupant. Units: metres from the
// canonical wall, u along the wall, o towards the street, y relative to the host base.
import { BufferGeometry, BufferAttribute } from 'three';
import { FACADE_GRAMMAR_PILOT } from '../arch/facade-grammar-pilot.js';
import { MAT_ROLE } from '../arch/material-roles.js';
import { PLINTH_EMBED_Y } from '../arch/tectonic-kernel.js';

const R = MAT_ROLE;
const PLASTER = [R.PLASTER, [0.79, 0.75, 0.66], 'conc'];
const STONE = [R.CONCRETE, [0.45, 0.45, 0.42], 'conc'];
const TEAK = [R.WOOD, [0.48, 0.34, 0.23], 'conc'];
const STEEL = [R.PAINTED_STEEL, [0.32, 0.35, 0.33], 'metal'];
const TILE = [R.CERAMIC_TILE, [0.64, 0.38, 0.27], 'conc'];
const ZINC = [R.BRUSHED_METAL, [0.57, 0.59, 0.58], 'metal'];
export const HOUSE_GRAMMARS = Object.freeze(['b_screen', 'b_court', 'c_row', 'c_corner']);

function safeSite({r, frame:f, l, houseW:w, maxD, H, mh, allowShallow}) {
  if (!r || !f || f.trustedStreetFront !== true || f.isBespokeOwned || f.isCuratedIdentity ||
      r.lm || r._parcelIsBespoke || r.n || r.retail || r._verifiedCivic || ![l,w,maxD,H,mh,f.frontClearM].every(Number.isFinite) ||
      w < 2.9 || w > l + 0.001 || l < 3.6 || H - mh < 3.02 || mh > 0.5 ||
      typeof f.P !== 'function' || typeof f.isSpanRoadClear !== 'function') return null;
  const x0 = 0.13, x1 = w - 0.13;
  const d = Math.min(3.18, maxD, f.frontClearM - 0.4,
    ...[x0, (x0+x1)/2, x1, Math.min(w,l/2)].map(u => f.maxOAt ? f.maxOAt(u,maxD) :
      (f.clearAtU ? f.clearAtU(u) : f.frontClearM) - 0.4));
  if (!Number.isFinite(d) || d < (allowShallow === true ? 0.55 : 0.90)) return null;
  const [x,z] = f.P((x0+x1)/2,d/2);
  if (!f.isSpanRoadClear(x,z,(x1-x0)/2,d/2,0.20)) return null;
  const walk = Math.max(0.60, Math.min(2.40, l * 0.175)); // same half-width as published building portal
  const door = l/2, path = w/2; // parcel paving may approach via the narrower house (not car) bay
  const allowed = (a,b) => (b <= door-walk || a >= door+walk) && (b <= path-0.66 || a >= path+0.66);
  return {x0,x1,d,allowed, h: H-mh, shallow:d<0.90};
}

// Allocation only while building static cells. No random choice: morphology follows frontage,
// enclosure, corner exposure and the inferred residential type; an unknown row never becomes a row.
export function selectHouseGrammar(p) {
  if (!p || p.eligible !== true) return null;
  const s = safeSite(p); if (!s) return null;
  const f = p.frame, w = p.houseW;
  if (f.isCorner && f.sec && w >= 5.2 && s.d >= 1.28) return 'c_corner';
  if (f.touchRow || f.partyWallL || f.partyWallR) return 'c_row';
  if (w >= 7.2 && s.d >= 1.75 && f.isStandalone !== false) return 'b_court';
  return 'b_screen';
}

// Each prism has four lower heights [back-left,back-right,front-right,front-left] and a
// constant thickness. Every slope used here is planar. This also makes gable cheeks/returns
// actual shaded faces instead of drawing triangles or baking a relief into a texture.
const W = 1, E = 2;
function housePlan(id,p,site) {
  const {x0:a,x1:b,d,h,allowed,shallow} = site, span = b-a;
  const parts = [];
  const put = (mat, u,v, oa,ob, y0,y1,y2,y3, th, omit=0) =>
    parts.push({mat,u,v,oa,ob,y:[y0,y1,y2,y3],th,omit});
  const box = (mat,u,v,oa,ob,ya,yb) => put(mat,u,v,oa,ob,ya,ya,ya,ya,yb-ya);
  const panel = (mat,u,v,oa,ob,yl,yr,t,omit) => put(mat,u,v,oa,ob,yl,yr,yr,yl,t,omit);
  const gable = (u,v,o,ridge,eave,rise) => {
    panel(TILE,u,ridge,-0.035,o,eave,eave+rise,0.115,E);
    panel(TILE,ridge,v,-0.035,o,eave+rise,eave,0.115,W);
  };
  const pier = (u,o,top,hw=0.095) => {
    if (allowed(u-hw,u+hw)) box(STONE,u-hw,u+hw,o-0.09,o+0.09,PLINTH_EMBED_Y,top);
  };
  const top = Math.min(h-0.18,3.05);
  const base = 2.40; // all elements over approaches clear a standing pedestrian.
  const leftSide = allowed(a+0.08,a+0.26);
  const side = leftSide ? a : b, sign = leftSide ? 1 : -1;
  const sideBox = (mat,k0,k1,o0,o1,ya,yb) => {
    const u=side+sign*k0, v=side+sign*k1;
    if (allowed(Math.min(u,v),Math.max(u,v))) box(mat,Math.min(u,v),Math.max(u,v),o0,o1,ya,yb);
  };
  if (id === 'b_screen') {
    const fold = p.r._simZoneLot === true && p.r.provenance === 'simulated' &&
      (p.r.rf == null || p.r.rf === 0) && !(p.r.roofShape || p.r['roof:shape'] || p.r.tags?.['roof:shape']);
    const c = a + span*0.48, high = fold ? Math.min(top-0.11,base+0.46) : base+0.08;
    if (fold) {
      // Rain-catching butterfly canopy only on positively identified synthetic stock, never
      // replace a surveyed main roof. Both outer ends rise; the shared central valley drains.
      panel(ZINC,a,c,-0.035,d,high,base,0.105,E);
      panel(ZINC,c,b,-0.035,d,base,high,0.105,W);
    } else {
      // A rain-shedding single-plane shade jointed to the existing wall at its upper edge.
      put(ZINC,a,b,-0.035,d,high+0.07,high+0.07,base,base,0.105);
    }
    if (shallow) return parts; // Same shade plane, no posts or screen in a tight approach.
    const o1=d-0.08, o0=Math.max(0.1,d*0.17);
    // A porous screen turned *perpendicular* to the street, not a texture pasted over glass.
    // Each fin meets the top + bottom rails; its rhythm is spaced along the depth of the teras.
    const screenTop = fold ? high-0.07 : base;
    sideBox(STEEL,0.10,0.22,o0,o1,PLINTH_EMBED_Y,0.16);
    sideBox(STEEL,0.10,0.22,o0,o1,screenTop-0.10,screenTop+0.05);
    const n = Math.max(3,Math.min(6,Math.floor((o1-o0)/0.32)));
    for (let i=0;i<n;i++) {
      const o=o0+(o1-o0-0.075)*i/(n-1);
      sideBox(TEAK,0.115,0.205,o,o+0.075,0.16,screenTop-0.10);
    }
    pier(side+sign*(span-0.19),d-0.18,fold ? high-0.01 : base+0.02);
  } else if (id === 'b_court') {
    if (span < 6.8 || d < 1.75) return null;
    // Deep opposed veranda wings joined only by a shallow rear gallery. Middle remains an
    // open-to-sky court, never a courtyard cut out of the surveyed host's interior volume.
    const wl = span*0.30, wr = span*0.25, q=d*0.37, rightD=d*0.83;
    const cap = base+0.14;
    box(PLASTER,a,a+wl,-0.035,d,cap,cap+0.17);
    box(PLASTER,b-wr,b,-0.035,rightD,cap-0.12,cap+0.04);
    box(TEAK,a+wl,b-wr,-0.035,q,cap-0.26,cap-0.10);
    // Returns occupy only the sides: legible central void and no wall/fence across the walk.
    for (const [u,o,ht] of [[a+0.28,d-0.19,cap],[b-0.28,rightD-0.19,cap-0.12]]) pier(u,o,ht,0.14);
    sideBox(STONE,0.13,0.31,0,d-0.35,PLINTH_EMBED_Y,0.57);
    sideBox(TEAK,0.15,0.29,0.12,d-0.37,0.57,0.64);
  } else if (id === 'c_row') {
    const divide = a+span*0.56, high = Math.min(0.48,top-base-0.12);
    gable(a,divide,d,a+(divide-a)*0.52,base,high);
    gable(divide,b,d*0.68,divide+(b-divide)*0.47,base+0.10,high*0.63);
    if (shallow) return parts; // Preserve the double gable without supports in the access strip.
    // Small plastered porch cheek with a tile coping, not a second perimeter-fence owner.
    sideBox(PLASTER,0.10,0.27,0,d-0.20,PLINTH_EMBED_Y,0.62);
    sideBox(TILE,0.08,0.29,0.025,d-0.18,0.62,0.70);
    sideBox(TEAK,0.13,0.25,Math.max(0.08,d-0.32),d-0.20,0.70,base+0.03);
    pier(b-0.19,d*0.68-0.13,base+0.12);
  } else if (id === 'c_corner') {
    if (!p.frame.isCorner || !p.frame.sec || span<4.9) return null;
    // Smaller return faces the mapped side street. The entrance remains the canonical front,
    // and the return does NOT turn the corner/outgrow the resolved strip of this same lot.
    const sec=p.frame.sec, t=p.frame.t;
    let leftAnnex=leftSide;
    if (sec.a && sec.b && t) {
      const m=p.frame.P((a+b)/2,0);
      leftAnnex=((sec.a[0]+sec.b[0])/2-m[0])*t[0]+((sec.a[1]+sec.b[1])/2-m[1])*t[1] < 0;
    }
    const joint=leftAnnex ? a+span*0.28 : b-span*0.28;
    const u=leftAnnex ? joint : a, v=leftAnnex ? b : joint;
    const au=leftAnnex ? a : joint, av=leftAnnex ? joint : b;
    const rise=Math.min(0.50,top-base-0.12);
    // Upright cross-gable, recessed side annex and lower sloping visor have three real
    // volumes/ridge levels, without covering the whole host in a speculative fake story.
    const yMain=base+0.02, dg=d*0.71, ridge=u+(v-u)*0.42;
    gable(u,v,dg,ridge,yMain,rise);
    put(TILE,au,av,-0.035,d*0.57,base+0.23,base+0.23,base,base,0.095);
    put(ZINC,u,v,dg-0.035,d,base+0.05,base+0.05,base-0.02,base-0.02,0.086);
    // Sculpt the solid shoulder of the annex only where both access corridors remain clear.
    const annexWall = leftAnnex ? au+0.22 : av-0.22;
    if (allowed(annexWall-0.12,annexWall+0.12)) {
      box(PLASTER,annexWall-0.12,annexWall+0.12,0,d*0.52,PLINTH_EMBED_Y,base);
    }
    pier(leftAnnex ? v-0.18 : u+0.18,dg-0.13,yMain+0.03);
  } else return null;
  return parts;
}

// Quad masks and indexing are shared by every instance; four floats/indices per face corner
// instead of allocating Three boxes/temporary vectors for every slat. Native cell bake owns
// the combined buffers (one upload per existing bucket, not one mesh/material per component).
const FACES = [[0,1,2,3,0],[4,7,6,5,0],[0,4,5,1,0],[3,2,6,7,0],[1,5,6,2,E],[0,3,7,4,W]];
function emitPlan(parts,p,id) {
  const f=p.frame, anchor=f.P(f.l/2,0);
  const origin=f.P(0,0), pu=f.P(1,0), po=f.P(0,1);
  const tx=pu[0]-origin[0], tz=pu[1]-origin[1], nx=po[0]-origin[0], nz=po[1]-origin[1];
  const reverse=tx*nz-tz*nx<0;
  const groups=new Map(), pts=new Float64Array(24);
  for (const part of parts) {
    let q=groups.get(part.mat);
    if (!q) groups.set(part.mat,q={faces:0,n:0});
    q.faces+=6-((part.omit&W)?1:0)-((part.omit&E)?1:0);
  }
  for (const q of groups.values()) {
    q.pos=new Float32Array(q.faces*12); q.nrm=new Float32Array(q.faces*12); q.idx=new Uint16Array(q.faces*6);
  }
  for (const {mat,u,v,oa,ob,y,th,omit} of parts) {
    const q=groups.get(mat);
    // Shape the existing porch nose: top lip and envelope stay fixed, while
    // the lower rim recedes. The mapped main roof has a different owner.
    const bevel=FACADE_GRAMMAR_PILOT && y.every(h=>h>=2.36) && oa<=0.01 && ob-oa>0.45
      ? Math.min(0.085, th*.72) : 0;
    for (let i=0;i<4;i++) {
      const s=(i===1||i===2)?v:u, o=i>=2?ob:oa, j=i*3, inO=i>=2?bevel:0;
      const px=origin[0]+s*tx+o*nx, pz=origin[1]+s*tz+o*nz;
      pts[j+12]=px; pts[j]=px-inO*nx;
      pts[j+14]=pz; pts[j+2]=pz-inO*nz;
      pts[j+1]=p.mh+y[i]+(inO>0 ? (y[3-i]-y[i])*inO/(ob-oa) : 0);
      pts[j+13]=p.mh+y[i]+th;
    }
    for (const face of FACES) {
      if (omit&face[4]) continue;
      const i=face[0]*3, j=face[reverse?3:1]*3, k=face[2]*3, l=face[reverse?1:3]*3;
      const a0=pts[j]-pts[i],a1=pts[j+1]-pts[i+1],a2=pts[j+2]-pts[i+2];
      const b0=pts[k]-pts[i],b1=pts[k+1]-pts[i+1],b2=pts[k+2]-pts[i+2];
      const x=a1*b2-a2*b1,z=a0*b1-a1*b0,nY=a2*b0-a0*b2,s=1/Math.hypot(x,nY,z);
      const off=q.n*4, p0=off*3, ip=q.n++*6;
      for (let h=0;h<4;h++) {
        const dst=p0+h*3, src=h===0?i:h===1?j:h===2?k:l;
        q.pos[dst]=pts[src]; q.pos[dst+1]=pts[src+1]; q.pos[dst+2]=pts[src+2];
        q.nrm[dst]=x*s; q.nrm[dst+1]=nY*s; q.nrm[dst+2]=z*s;
      }
      q.idx[ip]=off; q.idx[ip+1]=off+1; q.idx[ip+2]=off+2;
      q.idx[ip+3]=off; q.idx[ip+4]=off+2; q.idx[ip+5]=off+3;
    }
  }
  for (const [mat,q] of groups) {
    const g=new BufferGeometry();
    g.name='residential-house:'+id;
    g.setAttribute('position',new BufferAttribute(q.pos,3));
    g.setAttribute('normal',new BufferAttribute(q.nrm,3));
    g.setIndex(new BufferAttribute(q.idx,1));
    p.bld.addGeometry(mat[2],g,anchor[0],p.mh,anchor[1],0.55,mat[1],mat[0],0);
  }
}

// Returns consumed depth for the existing parcel composer, zero without side effects on a
// failed clearance. Primary shell, existing physical carport, fence & linked entry route remain owned.
export function emitHouseGrammar(id,p) {
  if (!HOUSE_GRAMMARS.includes(id) || !p || !p.bld?.addGeometry) return 0;
  const site=safeSite(p);
  if (!site) return 0;
  const parts=housePlan(id,p,site);
  if (!parts?.length) return 0;
  // Claim only the ground contacts, not the air above the approach. Validate the whole
  // assembly before writing anything, then publish footprints so later parking/props avoid them.
  const ledger=p.frame.ledger;
  const feet=parts.filter(q=>q.y[0]===PLINTH_EMBED_Y);
  if (ledger?.isFree && feet.some(q=>!ledger.isFree(q.u,q.v,Math.max(0,q.oa),q.ob,0.03))) return 0;
  emitPlan(parts,p,id);
  if (ledger?.reserveForce) for (const q of feet) ledger.reserveForce(q.u,q.v,Math.max(0,q.oa),q.ob,'house_porch_support');
  return site.d;
}
