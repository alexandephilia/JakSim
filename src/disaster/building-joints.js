import {plateSection} from './physical-piece.js';

// Parallel-axis theorem, subtracting courtyards regardless of winding.
export function buildingSection(rings){
  const outer=plateSection(rings[0]);
  if(!outer)return null;
  let {area,x,z,xx,zz,xz}=outer;
  for(let i=1;i<rings.length;i++){
    const hole=plateSection(rings[i]);
    if(!hole || hole.area>=area)continue;
    const dx=hole.x-x,dz=hole.z-z,next=area-hole.area;
    const k=area*hole.area/next;
    xx=(area*xx-hole.area*hole.xx-k*dx*dx)/next;
    zz=(area*zz-hole.area*hole.zz-k*dz*dz)/next;
    xz=(area*xz-hole.area*hole.xz-k*dx*dz)/next;
    x-=dx*hole.area/next;z-=dz*hole.area/next;area=next;
  }
  return {area,x,z,xx,zz,xz};
}

export function sectionLoad(b,section,r,e){
  const {dx,dz,L,massKg:m}=b;
  const a=(b.px-b.cx)*dx+(b.pz-b.cz)*dz;
  const variance=section && !r.arch?.section?
    Math.max(0,dx*dx*section.xx+2*dx*dz*section.xz+dz*dz*section.zz):b.w*b.w/12;
  b.inertia=m*(variance+a*a+L*L/3);
  b.shift=b.slideSpeed=0;
  if(!e || e.implode || e.thermalFailure || r.excavated || b.persist || r.lean || !section)return;
  let lo=Infinity,hi=-Infinity;
  for(const [x,z] of r.entity.rings[0]){
    const u=x*dz-z*dx;
    lo=Math.min(lo,u);hi=Math.max(hi,u);
  }
  const y=Number.isFinite(e.y)?e.y:b.cut+L*.5;
  const arm=Math.max(0,Math.min(L,y-b.cut));
  const local=e.fid>=0 && e.fid===r.entity.fid || e.secondary || e.stride;
  const exposure=local?1/(1+Math.abs(y-b.cut-arm)/b.pitch):1;
  const impulse=e.quake?m*(r.pressure||0)*1.8*(b.top-b.base)/(r.entity.y1-b.base):
    Math.max(0,r.pressure||0)*exposure*(hi-lo)*L*1650;
  b.slideSpeed=Math.min(14,impulse/m);
  b.omega=Math.min(1.8,b.omega+impulse*(local?arm:L*.5)/b.inertia);
}

// Split at actual floor elevations. Load paths 0..3 are perimeter columns,
// bit 4 is the core. A roof truss or dome separates at its bearing line.
export function failureSeams(r,cut,top,e,slots){
  const arch=r.arch||{},p=r.pitch||3.4,H=top-cut;
  if(slots<2 || !e || e.implode || e._subSlice || r.excavated || r.lean ||
     arch.ground ||
     (r.state<3 && !(r.state===2 && r.graph?.failedAt>=0 && H>5*p)) ||
     !r.graph || H<2.4 || (r.quake==='crown-shed' && H<=2*p))return [];
  const masks=r.graph.masks||[],base=r.entity.y0;
  // Respect the authored joints of landmark geometry. Never slice an
  // unlabelled ensemble through unrelated meshes or a plaza at street level.
  const authored=r.entity.rec?.sliceY;
  const shaft=arch.kind==='monument' || arch.kind==='statue';
  const special=arch.persist || arch.section || arch.ensemble;
  if(special || Array.isArray(authored)){
    const height=r.entity.y1-base;
    const planes=Array.isArray(authored)?authored.filter(Number.isFinite):[];
    if(!planes.length && shaft && H>5){
      // A shaft narrows toward its crown. Omit planes below an earlier break.
      const fractions=arch.kind==='statue'?[.68]:[.16,.62,.91];
      for(const f of fractions)planes.push(base+height*f);
    }
    const joints=[];
    for(const y of planes){
      if(y-cut<=1.2 || top-y<=1.2 || joints.some(j=>Math.abs(j.y-y)<1.2))continue;
      const mask=masks[Math.floor((y-base)*masks.length/height)]??31;
      let live=0;
      for(let m=mask&31;m;m&=m-1)live++;
      const taper=shaft?1-.65*(y-base)/height:1;
      const local=Number.isFinite(e.y)?p/(p+Math.abs(e.y-y)):0;
      joints.push({y,live,score:5-live+local+1-taper,capacityScale:taper*taper});
    }
    if(joints.length || special)return joints.sort((a,b)=>b.score-a.score)
      .slice(0,Math.min(4,slots-1)).sort((a,b)=>a.y-b.y);
  }
  const roof=arch.kind==='longspan'||arch.kind==='dome'||arch.fold;
  const levels=Math.round(H/p);
  const count=Math.min(slots-1,4,Math.max(1,Math.floor(levels/7)));
  const candidates=[];
  if(roof || levels<2){
    const fraction=arch.kind==='dome'?.52:arch.fold?.65:.78;
    candidates.push({y:cut+Math.max(1.21,Math.min(H-1.21,H*fraction)),score:1,live:4});
  }else{
    for(let i=Math.floor((cut-base)/p)+1;i*p+base<top-1.2;i++){
      const y=i*p+base;
      if(y-cut<=1.2)continue;
      const mask=masks[Math.floor((y-base)*masks.length/(r.entity.y1-base))]??31;
      let live=0;
      for(let bits=mask&31;bits;bits&=bits-1)live++;
      const proximity=Number.isFinite(e.y)?p/(p+Math.abs(y-e.y)):0;
      const moment=(y-cut)*(top-y)/(H*H);
      const score=5-live+moment+proximity*(e.thermalFailure?2:.5)+(arch.soft&&i===1?4:0);
      candidates.push({y,score,live});
    }
  }
  const seams=[];
  for(const c of candidates.sort((a,b)=>b.score-a.score)){
    if(c.y-cut<=1.2 || top-c.y<=1.2 || seams.some(s=>Math.abs(s.y-c.y)<Math.max(1.21,p*1.5)))continue;
    seams.push(c);
    if(seams.length===count)break;
  }
  return seams.sort((a,b)=>a.y-b.y);
}

// Relative velocity at the top of the lower section includes rotation.
// A shear impulse changes both linear momenta and the moment at the base.
export function coupleSections(upper,lower,dt){
  const joint=upper.joint;
  if(!joint || joint.broken || !(dt>0))return;
  const arm=lower.L*Math.cos(lower.theta);
  const gap=upper.shift-lower.shift-lower.L*Math.sin(lower.theta);
  const slip=upper.slideSpeed-lower.slideSpeed-arm*lower.omega;
  const relative=upper.omega-lower.omega;
  const reduced=1/(1/upper.massKg+1/lower.massKg+arm*arm/lower.inertia);
  const j=-reduced*(slip+gap*Math.min(12,.2/dt));
  const bending=-(relative+6*(upper.theta-lower.theta))/(1/upper.inertia+1/lower.inertia);
  const demand=Math.abs(j)+Math.abs(bending)/Math.max(1,lower.L);
  const scale=Math.min(1,joint.capacity*dt/Math.max(.001,demand));
  upper.slideSpeed+=j*scale/upper.massKg;
  lower.slideSpeed-=j*scale/lower.massKg;
  upper.omega+=bending*scale/upper.inertia;
  lower.omega-=(bending+j*arm)*scale/lower.inertia;
  joint.damage+=Math.max(0,demand/joint.capacity-dt);
  joint.broken=joint.damage>=.12 || Math.abs(gap)>.35*lower.w || Math.abs(upper.theta-lower.theta)>.42;
}
