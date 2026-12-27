import { BufferGeometry, Float32BufferAttribute } from 'three';
import { MAT_ROLE } from '../arch/material-roles.js';
import { FACADE_GRAMMAR_PILOT } from '../arch/facade-grammar-pilot.js';

// A facade treatment for inferred residential shells, never a replacement building.
// The caller owns eligibility, frontage evidence, shell, roof, portal and parcel.
export const APARTMENT_GRAMMARS = Object.freeze({
  SLAB: 'b-staggered-slab', GALLERY: 'b-open-gallery',
  RUSUN: 'c-stepped-rusun', CORNER: 'c-chamfer-podium',
});
const { SLAB, GALLERY, RUSUN, CORNER } = APARTMENT_GRAMMARS;
const ids = new Set(Object.values(APARTMENT_GRAMMARS));

export function selectApartmentGrammar(c = {}) {
  const r = c.r || {}, h = c.H ?? r.h, w = c.frontLength;
  if (!Number.isFinite(h) || h < 8.4 || h > 54 || !Number.isFinite(w) || w < 8 ||
      !Number.isFinite(c.roadClass) || c.roadClass < 1 || c.roadClass > 5) return null;
  if (r.lm || r.mon || r.hp || r.siteRole || r.siteClip || r._verifiedCivic || r._parcelIsBespoke ||
      r.n || r.retail || (r._parcelCivicKind || 0) > 0) return null;
  if (Number.isFinite(c.frontClearM) && c.frontClearM < 1.10) return null;
  if (c.corner && w >= 9.5) return CORNER;
  // A seeded upstream style name is not evidence of a step; use the actual facade tiers.
  if (c.stepped) return RUSUN;
  if (c.roadClass >= 3 && w >= 12) return SLAB;
  if (w >= 12 && h <= 40) return GALLERY;
  return w >= 8 && h <= 30 ? RUSUN : null;
}

// Hard-edged section profiles baked into existing PBR cell buckets. Indexed quads,
// not hundreds of separate Mesh/BoxGeometry/materials per house or floor.
// Coordinates are [u along the ACTUAL OSM edge, height, outward projection].
const surfaces = {
  slab: ['conc', MAT_ROLE.CONCRETE, [0.65, 0.63, 0.59], .56],
  plaster: ['conc', MAT_ROLE.PLASTER, [0.78, 0.76, 0.69], .56],
  steel: ['metal', MAT_ROLE.PAINTED_STEEL, [0.30, 0.32, 0.31], .62],
  ceramic: ['conc', MAT_ROLE.CERAMIC_TILE, [0.62, 0.45, 0.35], .62],
  glass: ['win', MAT_ROLE.ARCH_GLASS, [0.65, 0.74, 0.73], .60],
};
const root = -.045;
const minus = (a,b) => a.map((v,i) => v-b[i]);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

function sectionSink(p,variant) {
  const {a,tx,tz,nx,nz} = p.edge, bins = new Map();
  const mirrored = tx*nz - tz*nx < 0;
  function face(role, vs, outward) {
    let n = cross(minus(vs[1],vs[0]),minus(vs[2],vs[0]));
    const len = Math.hypot(...n);
    if (len < 1e-7) return;
    const reverse = dot(n,outward)<0;
    n = n.map(v => v*(reverse ? -1 : 1)/len);
    let g = bins.get(role);
    if (!g) { g = {pos:[], normal:[], ix:[]}; bins.set(role,g); }
    const k = g.pos.length/3;
    for (const [u,y,o] of vs) {
      g.pos.push(a[0]+tx*u+nx*o,y,a[1]+tz*u+nz*o);
      g.normal.push(tx*n[0]+nx*n[2],n[1],tz*n[0]+nz*n[2]);
    }
    for (let i=1;i<vs.length-1;i++) {
      if (reverse !== mirrored) g.ix.push(k,k+i+1,k+i);
      else g.ix.push(k,k+i,k+i+1);
    }
  }
  // Convex, possibly chamfered plan, with independent heights: the same section
  // handles a clipped balcony, a bay reveal, or a raking stair stringer.
  function prism(role,plan,lo,hi,lowerPlan=plan) {
    const point=(q,y,i)=>[q[0],Array.isArray(y)?y[i]:y,q[1]];
    const b=lowerPlan.map((q,i)=>point(q,lo,i)), t=plan.map((q,i)=>point(q,hi,i));
    const interior=Array.from({length:3},(_,i)=>b.reduce((s,v,k)=>s+v[i]+t[k][i],0)/(2*b.length));
    const emit=v=>face(role,v,minus(v[0],interior));
    emit(b); emit(t);
    for(let i=0;i<b.length;i++) {
      const j=(i+1)%b.length;
      // Suppress back faces buried in the existing host wall.
      if (b[i][2]<0 && b[j][2]<0) continue;
      emit([b[i],b[j],t[j],t[i]]);
    }
  }
  const rect=(u,v,o,d)=>[[u,o],[v,o],[v,d],[u,d]];
  function box(role,u,v,o,d,lo,hi) {
    if (v>u && d>o && hi>lo) prism(role,rect(u,v,o,d),lo,hi);
  }
  function clipped(role,u,v,o,d,lo,hi,cut) {
    const c=Math.min((v-u)*.24,(d-o)*.62,cut);
    const plan=[[u,o],[v,o],[v,d-c],[v-c,d],[u+c,d],[u,d-c]];
    // Taper old slab noses without moving their deck, guard, foot or footprint.
    const bevel=FACADE_GRAMMAR_PILOT && role==='slab' ? Math.min(.095,(hi-lo)*.43,(d-o-c)*.42) : 0;
    const lower=bevel>0 ? plan.map(([x,z],i)=>[x,i<2?z:z-bevel]) : plan;
    prism(role,plan,lo,hi,lower);
  }
  function finish() {
    const wrote = bins.size>0;
    for (const [role,g] of bins) {
      const [bucket,material,rgb,minZ] = surfaces[role];
      const geo=new BufferGeometry();
      geo.name='residential-apartment:'+variant;
      geo.setAttribute('position',new Float32BufferAttribute(g.pos,3));
      geo.setAttribute('normal',new Float32BufferAttribute(g.normal,3));
      geo.setIndex(g.ix);
      // Use one stable building anchor for damage/LOD, not the moving camera.
      p.bld.addGeometry(bucket,geo,a[0]+tx*p.l*.5,p.y0,a[1]+tz*p.l*.5,minZ,rgb,material,0);
    }
    return wrote;
  }
  return {box,clipped,prism,rect,face,finish};
}

function galleryGuard(s,u,v,y,d,solid) {
  s.box(solid?'ceramic':'steel',u,v,d-.09,d,y,y+(solid?.63:.10));
  const head=y+.94;
  const n=Math.min(8,Math.max(2,Math.ceil((v-u)/3.2)));
  for(let k=0;k<=n;k++){
    const x=u+.045+(v-u-.09)*k/n;
    s.box('steel',x-.04,x+.04,d-.075,d-.025,y+(solid?.60:.075),head);
  }
  s.box('steel',u,v,d-.095,d+.008,head-.025,head+.045);
}

// A folded stair bay, not a painted diagonal. Half-landings connect real
// pitched concrete flights. At this camera size the stringer and a single
// stepped tread ribbon read more clearly than meshes for every rung/rail.
function stair(s,start,end,lo,hi,d,solid,firstLanding) {
  const mid=(hi+lo)*.5, half=(hi-lo)*.5;
  const nose=Math.min(.55,(end-start)*.18), x=start+nose, y=end-nose;
  if(y-x<.6 || d<.64) return;
  const split=d*.51, inside=.055, out=d-.07;
  if(firstLanding) s.box('slab',y,end,root,d,lo-.13,lo+.022);
  s.box('slab',start,x,root,d,mid-.13,mid+.012);
  s.box('slab',y,end,root,d,hi-.13,hi+.022);
  function flight(a,b,o,z,leftY,rightY,outer) {
    const v=[leftY,rightY,rightY,leftY], plan=s.rect(a,b,o,z);
    s.prism('slab',plan,v.map(h=>h-.17),v);
    const rising=rightY>leftY;
    const n=Math.max(4,Math.min(12,Math.round(half/.18))), stepW=(b-a)/n, rise=half/n;
    // Step tops and risers share boundaries, not stacked solid boxes.
    for(let k=0;k<n;k++){
      const p=a+stepW*k,q=p+stepW,top=rising?leftY+rise*(k+1):leftY-rise*k;
      const line=rising?[top-rise,top,top,top-rise]:[top,top-rise,top-rise,top];
      // Triangular tread wedges inset 1 cm above the sloping waist to avoid coplanar faces.
      const sq=s.rect(p,q,o,z);
      const pt=(idx,h)=>[sq[idx][0],h,sq[idx][1]];
      // Emit just tread top + front riser and visible stringer cheek, not the shared bed.
      s.face('slab',sq.map((_,i)=>pt(i,top+.012)),[0,1,0]);
      const e=rising?0:1, f=rising?3:2;
      s.face('slab',[pt(e,top-rise+.012),pt(f,top-rise+.012),pt(f,top+.012),pt(e,top+.012)],[rising?-1:1,0,0]);
      const u=rising?3:2,w=rising?2:3;
      s.face('slab',[pt(u,line[u]),pt(w,top+.012),pt(u,top+.012)],[0,0,1]);
    }
    if (outer) {
      // Raking guard penetrates landing/slab at both ends.
      if(solid) s.prism('ceramic',s.rect(a,b,z-.07,z),v.map(h=>h-.045),v.map(h=>h+.61));
      else for (const k of [0,.5,1]) {
        const u=a+(b-a)*k, yy=leftY+(rightY-leftY)*k;
        s.box('steel',u-.04,u+.04,z-.08,z,yy-.04,yy+.83);
      }
      s.prism('steel',s.rect(a,b,z-.095,z+.007),v.map(h=>h+.8),v.map(h=>h+.86));
    }
  }
  flight(x,y,inside,split,mid,lo,false);
  flight(x,y,split+.018,out,mid,hi,true);
}

export function emitApartmentGrammar(variant,p) {
  if (!ids.has(variant) || !p?.bld?.addGeometry || !p.edge?.a ||
      ![p.edge.tx,p.edge.tz,p.edge.nx,p.edge.nz,p.fl,p.l,p.y0,p.y1,p.mh,p.maxProjection].every(Number.isFinite) ||
      !(p.front || p.isCornerFace) || p.l<6.6 || p.fl<2.5 || p.maxProjection<.58 ||
      p.y1-p.y0<2.25) return false;
  const d=Math.min(1.92,p.maxProjection-.055), {l,fl,y0,y1,mh}=p;
  const cap=y1-.07, low=Math.max(mh,y0), high=Math.min(cap,low+3.6);
  const primary=!!p.front, entrance=!!p.ground && primary && p.isEntry!==false;
  const s=sectionSink(p,variant);
  const end=.34, span=l-end*2;
  // One open, shaded approach. Primary doors are registered upstream at the midpoint;
  // side piers and stair bays never straddle the central 4.8 m walking corridor.
  if(entrance && variant!==CORNER) {
    const half=Math.min(span*.47,Math.max(3.15,l*.24)), mid=l*.5, lintel=low+4.42;
    if(lintel+.22<=cap){
      const wd=variant===SLAB?d:Math.min(d,1.24);
      s.clipped('plaster',mid-half,mid+half,root,wd,lintel,lintel+.20,.40);
      for(const u of [mid-half+.12,mid+half-.12]) {
        s.box('slab',u-.11,u+.11,Math.max(.02,wd-.32),wd-.09,low-.15,lintel+.02);
      }
    }
  }
  const floor0=Math.max(1,Math.ceil((y0-mh+.15)/fl),entrance?Math.ceil(4.90/fl):1);
  const floorEnd=Math.min(Math.floor((cap-mh-1.15)/fl),floor0+16);
  if(variant===SLAB) {
    // Two alternating slab stacks, rather than a continuous horizontal stripe.
    for(let f=floor0;f<=floorEnd;f++){
      const h=mh+f*fl,odd=(f%2)!==0;
      const u=end+span*(odd?.045:.29),v=end+span*(odd?.71:.945);
      s.clipped('slab',u,v,root,d,h-.17,h+.05,.51);
      galleryGuard(s,u+.52,v-.52,h+.05,d-.08,false);
      const c=odd?u+.19:v-.19;
      s.box('plaster',c-.10,c+.10,root,d*.70,h+.035,Math.min(h+fl-.18,cap));
    }
  } else if(variant===GALLERY || variant===RUSUN) {
    const heavy=variant===RUSUN, stairW=Math.min(5.5,l*.30,l*.5-2.9);
    const hasStair=primary && end+stairW < l*.5-2.45 && stairW>=2.8;
    const stairEnd=end+stairW;
    if(hasStair) s.box('plaster',end,end+.18,root,d*.84,low-(p.ground?.15:0),cap);
    const buildingFloors=Math.max(3,(Number.isFinite(p.H)?p.H:y1)/fl);
    for(let f=floor0;f<=floorEnd;f++) {
      const h=mh+fl*f, t=f/buildingFloors;
      const recede=heavy?(t>=.72?.24:t>=.42?.13:.02):0;
      const u=hasStair ? stairEnd-.05 : end+.08, v=l-end-span*recede;
      const apron=d*(heavy?(1-recede*1.05):.99);
      if(v-u>.95) {
        s.clipped('slab',u,v,root,apron,h-.18,h+.025,heavy?.25:.12);
        galleryGuard(s,u+.23,v-.24,h+.025,apron-.07,heavy);
        if(heavy && v-u>3.8) {
          // Outdoor service balcony: thick shielded end, open center to dry laundry.
          const x=v-.43;
          s.box('ceramic',x-.12,x+.12,root,apron-.17,h+.01,Math.min(cap,h+fl*.70));
        }
      }
      if(hasStair) {
        const bottom=h-fl;
        if(bottom>=y0-.01 && h+.06<cap) stair(s,end+.14,stairEnd+.04,bottom,h,d,heavy,f===floor0);
      }
    }
  } else {
    // A canted, two-sided glazed bay sits on a cut-stone shoulder; do not
    // flatten/chamfer a surveyed footprint, create an invented corner entrance,
    // or wrap continuous panels through the neighboring parcel.
    const tipAtStart=p.cornerEnd==='start', bayW=Math.min(7.6,span*.48);
    const u=tipAtStart?end+.13:l-end-bayW-.13, v=u+bayW, c=Math.min(bayW*.20,d*.58);
    const face=d*.90, reveal=FACADE_GRAMMAR_PILOT ? Math.min(.12,d*.13) : 0;
    const glazingFace=face-reveal;
    const plan=[[u,root],[v,root],[v,glazingFace-c],[v-c,glazingFace],[u+c,glazingFace],[u,glazingFace-c]];
    if(p.ground) {
      const h=Math.max(high+.06,low+fl,entrance?low+4.66:low);
      if(h+.12<=cap) s.clipped('ceramic',end,l-end,root,d,h-.26,h+.12,.46);
    }
    for(let f=floor0;f<=floorEnd;f++){
      const h=mh+f*fl, ceil=Math.min(cap,h+fl-.19);
      if(ceil-h<.65) continue;
      s.clipped('slab',u-.10,v+.10,root,d,h-.16,h+.13,c+.12);
      s.prism('glass',plan,h+.14,ceil); // splayed reveals reflect along actual face normals
      for(const x of [u+c+.06,v-c-.06]){
        s.box('steel',x-.055,x+.055,glazingFace-.025,face+.055,h+.12,ceil+.01);
      }
      s.clipped('plaster',u-.05,v+.05,root,face+.07,ceil-.04,Math.min(cap,ceil+.12),c+.04);
    }
  }
  return s.finish();
}
